-- SIRKULA V1 — Migration 003: Security Hardening, Contract Alignment, & Atomic RPC Fixes
-- Plan 002: Column-level RLS on machines, lazy session expiration, batch state guard,
-- WEIGHT_DEVIATION deduplication, update_redemption_status (REWARD_REFUND), & weight/telemetry alignment.

-- 1. Column-Level RLS Hardening on public.machines
-- Prevent anon/authenticated PostgREST clients from reading api_key_hash and qr_hmac_secret_enc
REVOKE SELECT ON public.machines FROM anon, authenticated;
GRANT SELECT (
  id,
  machine_code,
  name,
  zone,
  address,
  operating_hours,
  lat,
  lng,
  status,
  is_mvp,
  tier,
  controller,
  cv_model,
  sensors,
  wifi_rssi,
  temp_c,
  uptime_pct,
  pet_count,
  pet_cap,
  pet_kg,
  alu_count,
  alu_cap,
  alu_kg,
  cup_count,
  cup_cap,
  cup_kg,
  last_heartbeat,
  created_at
) ON public.machines TO anon, authenticated;

GRANT ALL ON public.machines TO service_role;

-- 2. Align column types with docs/openapi.json (without adding an 11th table)
ALTER TABLE public.machines
  ALTER COLUMN wifi_rssi DROP DEFAULT,
  ALTER COLUMN wifi_rssi TYPE INTEGER USING (
    COALESCE(NULLIF(regexp_replace(wifi_rssi, '[^0-9-]', '', 'g'), '')::INTEGER, -55)
  ),
  ALTER COLUMN wifi_rssi SET DEFAULT -55;

ALTER TABLE public.transactions
  ALTER COLUMN weight_grams TYPE DOUBLE PRECISION USING weight_grams::DOUBLE PRECISION;

ALTER TABLE public.batches
  ALTER COLUMN machine_total_weight_g TYPE DOUBLE PRECISION USING machine_total_weight_g::DOUBLE PRECISION,
  ALTER COLUMN physical_weight_g TYPE DOUBLE PRECISION USING physical_weight_g::DOUBLE PRECISION;

ALTER TABLE public.material_point_rules
  ALTER COLUMN min_weight_g TYPE DOUBLE PRECISION USING min_weight_g::DOUBLE PRECISION,
  ALTER COLUMN max_weight_g TYPE DOUBLE PRECISION USING max_weight_g::DOUBLE PRECISION;

-- 3. Analytic & operational indexes (14-day dashboard/analytics & batch lookup)
CREATE INDEX IF NOT EXISTS idx_transactions_analytics_14d
  ON public.transactions (created_at DESC, status, material_type);

CREATE INDEX IF NOT EXISTS idx_batches_machine_status
  ON public.batches (machine_id, status, created_at DESC);

-- 4. Shared Lazy Expiration Helper for stale ACTIVE sessions
CREATE OR REPLACE FUNCTION public.expire_stale_sessions(
  p_machine_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count INTEGER := 0;
BEGIN
  UPDATE public.deposit_sessions
    SET status = 'EXPIRED',
        closed_reason = COALESCE(closed_reason, 'IDLE_TIMEOUT'),
        closed_at = COALESCE(closed_at, NOW())
    WHERE status = 'ACTIVE'
      AND expires_at < NOW()
      AND (p_machine_id IS NULL OR machine_id = p_machine_id);

  GET DIAGNOSTICS v_expired_count = ROW_COUNT;
  RETURN v_expired_count;
END;
$$;

-- 5. Updated Atomic RPC #1: record_machine_deposit (DOUBLE PRECISION + lazy expiration + batch_id on replay)
DROP FUNCTION IF EXISTS public.record_machine_deposit(
  TEXT, UUID, TEXT, TEXT, TEXT, INTEGER, BOOLEAN, DOUBLE PRECISION, TEXT, JSONB, INTEGER, TEXT, TIMESTAMPTZ
);

CREATE OR REPLACE FUNCTION public.record_machine_deposit(
  p_machine_code TEXT,
  p_session_id UUID,
  p_idempotency_key TEXT,
  p_material_type TEXT,
  p_status TEXT,
  p_weight_grams DOUBLE PRECISION,
  p_metal_detected BOOLEAN,
  p_vision_confidence DOUBLE PRECISION,
  p_model_version TEXT,
  p_verification_stages JSONB,
  p_cycle_duration_ms INTEGER,
  p_reject_reason TEXT DEFAULT NULL,
  p_machine_timestamp TIMESTAMPTZ DEFAULT NOW()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing RECORD;
  v_machine RECORD;
  v_session RECORD;
  v_rule RECORD;
  v_batch_id UUID;
  v_tx_id UUID;
  v_tx_code TEXT;
  v_batch_code TEXT;
  v_anomaly_code TEXT;
  v_points INTEGER := 0;
  v_final_status TEXT := p_status;
  v_final_reject TEXT := p_reject_reason;
  v_seq BIGINT;
BEGIN
  -- 1. Idempotency check
  SELECT id, transaction_code, points_awarded, status, batch_id
    INTO v_existing
    FROM public.transactions
    WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'idempotent_replay', TRUE,
      'transaction_id', v_existing.id,
      'transaction_code', v_existing.transaction_code,
      'points_awarded', v_existing.points_awarded,
      'status', v_existing.status,
      'batch_id', v_existing.batch_id
    );
  END IF;

  -- 2. Validate machine
  SELECT * INTO v_machine FROM public.machines WHERE machine_code = p_machine_code;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MACHINE_NOT_FOUND';
  END IF;

  -- 3. Validate ACTIVE session locked on this machine (with lazy expiration)
  SELECT * INTO v_session
    FROM public.deposit_sessions
    WHERE id = p_session_id AND machine_id = v_machine.id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SESSION_NOT_FOUND';
  END IF;

  IF v_session.status = 'ACTIVE' AND v_session.expires_at < NOW() THEN
    UPDATE public.deposit_sessions
      SET status = 'EXPIRED',
          closed_reason = COALESCE(closed_reason, 'IDLE_TIMEOUT'),
          closed_at = COALESCE(closed_at, NOW())
      WHERE id = v_session.id;
    RAISE EXCEPTION 'SESSION_NOT_ACTIVE';
  END IF;

  IF v_session.status <> 'ACTIVE' THEN
    RAISE EXCEPTION 'SESSION_NOT_ACTIVE';
  END IF;

  -- 4. Load active point rule snapshot
  SELECT * INTO v_rule
    FROM public.material_point_rules
    WHERE material_type = p_material_type AND is_active = TRUE;

  IF v_final_status = 'ACCEPTED' THEN
    IF NOT FOUND OR p_material_type = 'UNKNOWN' THEN
      v_final_status := 'REJECTED';
      v_final_reject := COALESCE(v_final_reject, 'Kategori material tidak aktif atau tidak dikenali.');
      v_points := 0;
    ELSIF p_weight_grams < v_rule.min_weight_g OR p_weight_grams > v_rule.max_weight_g THEN
      v_final_status := 'REJECTED';
      v_final_reject := COALESCE(v_final_reject, 'Berat kemasan di luar rentang kosong yang diizinkan.');
      v_points := 0;
    ELSE
      v_points := v_rule.points_per_unit;
    END IF;
  ELSE
    v_points := 0;
  END IF;

  -- 5. Assign/Create OPEN batch for ACCEPTED valid materials
  IF v_final_status = 'ACCEPTED' AND p_material_type IN ('PET', 'ALUMINUM', 'CUP') THEN
    SELECT id INTO v_batch_id
      FROM public.batches
      WHERE machine_id = v_machine.id AND material_type = p_material_type AND status = 'OPEN'
      FOR UPDATE;

    IF NOT FOUND THEN
      v_batch_code := 'BATCH-' || to_char(NOW() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD') || '-' || p_material_type || '-' || lpad(nextval('batch_seq')::TEXT, 4, '0');
      INSERT INTO public.batches (batch_code, machine_id, material_type, status, container_count, machine_total_weight_g)
      VALUES (v_batch_code, v_machine.id, p_material_type, 'OPEN', 0, 0)
      RETURNING id INTO v_batch_id;
    END IF;

    UPDATE public.batches
      SET container_count = container_count + 1,
          machine_total_weight_g = ROUND((machine_total_weight_g + p_weight_grams)::NUMERIC, 2)::DOUBLE PRECISION
      WHERE id = v_batch_id;

    -- Update machine container counters
    IF p_material_type = 'PET' THEN
      UPDATE public.machines
        SET pet_count = pet_count + 1,
            pet_kg = ROUND((pet_kg + (p_weight_grams / 1000.0))::NUMERIC, 4)::DOUBLE PRECISION
        WHERE id = v_machine.id;
    ELSIF p_material_type = 'ALUMINUM' THEN
      UPDATE public.machines
        SET alu_count = alu_count + 1,
            alu_kg = ROUND((alu_kg + (p_weight_grams / 1000.0))::NUMERIC, 4)::DOUBLE PRECISION
        WHERE id = v_machine.id;
    ELSIF p_material_type = 'CUP' THEN
      UPDATE public.machines
        SET cup_count = cup_count + 1,
            cup_kg = ROUND((cup_kg + (p_weight_grams / 1000.0))::NUMERIC, 4)::DOUBLE PRECISION
        WHERE id = v_machine.id;
    END IF;
  END IF;

  -- 6. Generate unique transaction code SRK-YYYYMMDD-MXX-SEQ
  v_seq := nextval('tx_daily_seq');
  v_tx_code := 'SRK-' || to_char(NOW() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD') || '-' || p_machine_code || '-' || lpad(v_seq::TEXT, 6, '0');

  INSERT INTO public.transactions (
    transaction_code, idempotency_key, machine_id, session_id, batch_id,
    material_type, status, weight_grams, metal_detected, vision_confidence,
    model_version, verification_stages, cycle_duration_ms, points_awarded,
    reject_reason, machine_timestamp
  )
  VALUES (
    v_tx_code, p_idempotency_key, v_machine.id, v_session.id, v_batch_id,
    p_material_type, v_final_status, p_weight_grams, p_metal_detected, p_vision_confidence,
    p_model_version, p_verification_stages, p_cycle_duration_ms, v_points,
    v_final_reject, p_machine_timestamp
  )
  RETURNING id INTO v_tx_id;

  -- 7. Credit point_ledger & profiles atomically
  IF v_final_status = 'ACCEPTED' AND v_points > 0 THEN
    INSERT INTO public.point_ledger (user_id, transaction_id, delta_points, entry_type)
    VALUES (v_session.user_id, v_tx_id, v_points, 'DEPOSIT_CREDIT');

    UPDATE public.profiles
      SET points_balance = points_balance + v_points,
          updated_at = NOW()
      WHERE id = v_session.user_id;
  END IF;

  -- 8. Extend session activity timestamp
  UPDATE public.deposit_sessions
    SET last_activity_at = NOW(),
        expires_at = GREATEST(expires_at, NOW() + INTERVAL '120 seconds')
    WHERE id = v_session.id;

  -- 9. Auto-log anomalies (cycle > 8000ms or rejected liquid/foreign object)
  IF p_cycle_duration_ms > 8000 THEN
    v_anomaly_code := 'ANM-' || lpad(nextval('anomaly_seq')::TEXT, 5, '0');
    INSERT INTO public.anomaly_events (code, type, severity, machine_id, transaction_id, description)
    VALUES (
      v_anomaly_code,
      'CYCLE_SLA_EXCEEDED',
      'MEDIUM',
      v_machine.id,
      v_tx_id,
      'Durasi siklus mesin (' || p_cycle_duration_ms || ' ms) melebihi batas SLA 8000 ms.'
    );
  END IF;

  IF v_final_status = 'REJECTED' THEN
    v_anomaly_code := 'ANM-' || lpad(nextval('anomaly_seq')::TEXT, 5, '0');
    INSERT INTO public.anomaly_events (code, type, severity, machine_id, transaction_id, description)
    VALUES (
      v_anomaly_code,
      'CONTAMINATION_OR_REJECT',
      'LOW',
      v_machine.id,
      v_tx_id,
      COALESCE(v_final_reject, 'Kemasan ditolak menuju wadah ke-4.')
    );
  END IF;

  RETURN jsonb_build_object(
    'idempotent_replay', FALSE,
    'transaction_id', v_tx_id,
    'transaction_code', v_tx_code,
    'points_awarded', v_points,
    'status', v_final_status,
    'batch_id', v_batch_id
  );
END;
$$;

-- 6. Updated Atomic RPC #2: close_and_verify_batch (transition guard + WEIGHT_DEVIATION deduplication)
DROP FUNCTION IF EXISTS public.close_and_verify_batch(UUID, TEXT, INTEGER, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.close_and_verify_batch(
  p_batch_id UUID,
  p_status TEXT DEFAULT NULL,
  p_physical_weight_g DOUBLE PRECISION DEFAULT NULL,
  p_destination_partner TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_batch RECORD;
  v_diff_pct DOUBLE PRECISION;
  v_is_anomaly BOOLEAN;
  v_next_status TEXT;
  v_anomaly_code TEXT;
  v_existing_anomaly_id UUID;
BEGIN
  SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'BATCH_NOT_FOUND';
  END IF;

  v_next_status := COALESCE(p_status, v_batch.status);

  -- Enforce monotonic status transition: OPEN -> SEALED -> IN_TRANSIT -> DELIVERED
  IF v_next_status NOT IN ('OPEN', 'SEALED', 'IN_TRANSIT', 'DELIVERED') THEN
    RAISE EXCEPTION 'INVALID_BATCH_TRANSITION';
  END IF;

  IF v_next_status <> v_batch.status THEN
    IF v_batch.status = 'DELIVERED' THEN
      RAISE EXCEPTION 'INVALID_BATCH_TRANSITION';
    ELSIF v_batch.status = 'IN_TRANSIT' AND v_next_status <> 'DELIVERED' THEN
      RAISE EXCEPTION 'INVALID_BATCH_TRANSITION';
    ELSIF v_batch.status = 'SEALED' AND v_next_status = 'OPEN' THEN
      RAISE EXCEPTION 'INVALID_BATCH_TRANSITION';
    END IF;
  END IF;

  v_diff_pct := v_batch.weight_diff_pct;
  v_is_anomaly := v_batch.is_anomaly;

  IF p_physical_weight_g IS NOT NULL THEN
    IF v_batch.machine_total_weight_g > 0 THEN
      v_diff_pct := ROUND((ABS(p_physical_weight_g - v_batch.machine_total_weight_g)::NUMERIC / v_batch.machine_total_weight_g::NUMERIC) * 100.0, 2)::DOUBLE PRECISION;
    ELSE
      v_diff_pct := CASE WHEN p_physical_weight_g = 0 THEN 0 ELSE 100 END;
    END IF;

    v_is_anomaly := (v_diff_pct > 5.0);

    SELECT id INTO v_existing_anomaly_id
      FROM public.anomaly_events
      WHERE batch_id = v_batch.id
        AND type = 'WEIGHT_DEVIATION'
        AND status <> 'RESOLVED'
      ORDER BY occurred_at DESC
      LIMIT 1;

    IF v_is_anomaly THEN
      IF v_existing_anomaly_id IS NOT NULL THEN
        UPDATE public.anomaly_events
          SET description = 'Selisih berat fisik (' || p_physical_weight_g || 'g) vs log mesin (' || v_batch.machine_total_weight_g || 'g) mencapai ' || v_diff_pct || '% (> 5%).',
              occurred_at = NOW()
          WHERE id = v_existing_anomaly_id;
      ELSE
        v_anomaly_code := 'ANM-' || lpad(nextval('anomaly_seq')::TEXT, 5, '0');
        INSERT INTO public.anomaly_events (code, type, severity, machine_id, batch_id, description)
        VALUES (
          v_anomaly_code,
          'WEIGHT_DEVIATION',
          'HIGH',
          v_batch.machine_id,
          v_batch.id,
          'Selisih berat fisik (' || p_physical_weight_g || 'g) vs log mesin (' || v_batch.machine_total_weight_g || 'g) mencapai ' || v_diff_pct || '% (> 5%).'
        );
      END IF;
    ELSIF v_existing_anomaly_id IS NOT NULL THEN
      UPDATE public.anomaly_events
        SET status = 'RESOLVED',
            resolved_at = NOW(),
            notes = COALESCE(notes, 'Deviasi berat terkoreksi <= 5% saat input ulang physical_weight_g.')
        WHERE id = v_existing_anomaly_id;
    END IF;
  END IF;

  UPDATE public.batches
    SET status = v_next_status,
        physical_weight_g = COALESCE(p_physical_weight_g, physical_weight_g),
        weight_diff_pct = v_diff_pct,
        is_anomaly = v_is_anomaly,
        destination_partner = COALESCE(p_destination_partner, destination_partner),
        notes = COALESCE(p_notes, notes),
        closed_at = CASE WHEN v_next_status <> 'OPEN' AND closed_at IS NULL THEN NOW() ELSE closed_at END,
        handed_over_at = CASE WHEN v_next_status = 'DELIVERED' AND handed_over_at IS NULL THEN NOW() ELSE handed_over_at END
    WHERE id = p_batch_id
    RETURNING * INTO v_batch;

  RETURN to_jsonb(v_batch);
END;
$$;

-- 7. New Atomic RPC #4: update_redemption_status (guard WHERE status = 'PENDING', refund stock & points)
CREATE OR REPLACE FUNCTION public.update_redemption_status(
  p_redemption_id UUID,
  p_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_redemption RECORD;
  v_updated RECORD;
BEGIN
  IF p_status NOT IN ('COMPLETED', 'CANCELLED') THEN
    RAISE EXCEPTION 'INVALID_REDEMPTION_STATUS';
  END IF;

  SELECT * INTO v_redemption
    FROM public.reward_redemptions
    WHERE id = p_redemption_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REDEMPTION_NOT_FOUND';
  END IF;

  IF v_redemption.status <> 'PENDING' THEN
    RAISE EXCEPTION 'REDEMPTION_NOT_PENDING';
  END IF;

  UPDATE public.reward_redemptions
    SET status = p_status,
        updated_at = NOW()
    WHERE id = p_redemption_id
      AND status = 'PENDING'
    RETURNING * INTO v_updated;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REDEMPTION_NOT_PENDING';
  END IF;

  IF p_status = 'CANCELLED' THEN
    UPDATE public.rewards
      SET stock = stock + 1,
          updated_at = NOW()
      WHERE id = v_redemption.reward_id;

    UPDATE public.profiles
      SET points_balance = points_balance + v_redemption.points_spent,
          updated_at = NOW()
      WHERE id = v_redemption.user_id;

    INSERT INTO public.point_ledger (user_id, transaction_id, delta_points, entry_type)
    VALUES (v_redemption.user_id, NULL, v_redemption.points_spent, 'REWARD_REFUND');
  END IF;

  RETURN to_jsonb(v_updated);
END;
$$;

-- Lock RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.expire_stale_sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_machine_deposit FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.close_and_verify_batch FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_redemption_status FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.expire_stale_sessions TO service_role;
GRANT EXECUTE ON FUNCTION public.record_machine_deposit TO service_role;
GRANT EXECUTE ON FUNCTION public.close_and_verify_batch TO service_role;
GRANT EXECUTE ON FUNCTION public.update_redemption_status TO service_role;
