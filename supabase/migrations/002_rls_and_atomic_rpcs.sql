-- SIRKULA V1 — Zero-Trust RLS Policies, Auth Trigger, Realtime, & Atomic RPCs

-- 1. Automatic Profile Creation on Supabase Auth Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data ->> 'phone',
    'USER'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper: Check if current authenticated user is ADMIN
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'ADMIN'
  );
$$;

-- 2. Enable Zero-Trust RLS on all 10 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_point_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposit_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anomaly_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;

-- Profiles: user reads own profile, admin reads all
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

-- Machines: public/authenticated read (non-secret columns handled at API; RLS allows read)
CREATE POLICY "machines_select_all"
  ON public.machines FOR SELECT
  USING (TRUE);

-- Material Point Rules: active rules readable by authenticated, all readable by admin
CREATE POLICY "rules_select_active_or_admin"
  ON public.material_point_rules FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

-- Deposit Sessions: owner or admin reads
CREATE POLICY "sessions_select_own_or_admin"
  ON public.deposit_sessions FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Transactions: session owner or admin reads
CREATE POLICY "transactions_select_own_or_admin"
  ON public.transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.deposit_sessions ds
      WHERE ds.id = transactions.session_id AND ds.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Point Ledger: owner or admin reads
CREATE POLICY "point_ledger_select_own_or_admin"
  ON public.point_ledger FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Batches & Anomalies: admin read only
CREATE POLICY "batches_select_admin"
  ON public.batches FOR SELECT
  USING (public.is_admin());

CREATE POLICY "anomalies_select_admin"
  ON public.anomaly_events FOR SELECT
  USING (public.is_admin());

-- Rewards: active rewards readable by all, all readable by admin
CREATE POLICY "rewards_select_active_or_admin"
  ON public.rewards FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

-- Reward Redemptions: owner or admin reads
CREATE POLICY "redemptions_select_own_or_admin"
  ON public.reward_redemptions FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Note: NO INSERT/UPDATE/DELETE policies for anon/authenticated on any table!
-- All mutations MUST run server-side through Next.js Route Handlers with SUPABASE_SERVICE_ROLE_KEY.

-- 3. Enable Supabase Realtime Publications
ALTER PUBLICATION supabase_realtime ADD TABLE public.deposit_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.point_ledger;
ALTER PUBLICATION supabase_realtime ADD TABLE public.anomaly_events;

-- 4. Atomic RPC #1: record_machine_deposit
CREATE OR REPLACE FUNCTION public.record_machine_deposit(
  p_machine_code TEXT,
  p_session_id UUID,
  p_idempotency_key TEXT,
  p_material_type TEXT,
  p_status TEXT,
  p_weight_grams INTEGER,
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
      'status', v_existing.status
    );
  END IF;

  -- 2. Validate machine
  SELECT * INTO v_machine FROM public.machines WHERE machine_code = p_machine_code;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MACHINE_NOT_FOUND';
  END IF;

  -- 3. Validate ACTIVE session locked on this machine
  SELECT * INTO v_session
    FROM public.deposit_sessions
    WHERE id = p_session_id AND machine_id = v_machine.id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SESSION_NOT_FOUND';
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
          machine_total_weight_g = machine_total_weight_g + p_weight_grams
      WHERE id = v_batch_id;

    -- Update machine container counters
    IF p_material_type = 'PET' THEN
      UPDATE public.machines SET pet_count = pet_count + 1, pet_kg = pet_kg + (p_weight_grams / 1000.0) WHERE id = v_machine.id;
    ELSIF p_material_type = 'ALUMINUM' THEN
      UPDATE public.machines SET alu_count = alu_count + 1, alu_kg = alu_kg + (p_weight_grams / 1000.0) WHERE id = v_machine.id;
    ELSIF p_material_type = 'CUP' THEN
      UPDATE public.machines SET cup_count = cup_count + 1, cup_kg = cup_kg + (p_weight_grams / 1000.0) WHERE id = v_machine.id;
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

-- 5. Atomic RPC #2: close_and_verify_batch (checks <= 5% deviation)
CREATE OR REPLACE FUNCTION public.close_and_verify_batch(
  p_batch_id UUID,
  p_status TEXT DEFAULT NULL,
  p_physical_weight_g INTEGER DEFAULT NULL,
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
BEGIN
  SELECT * INTO v_batch FROM public.batches WHERE id = p_batch_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'BATCH_NOT_FOUND';
  END IF;

  v_next_status := COALESCE(p_status, v_batch.status);
  v_diff_pct := v_batch.weight_diff_pct;
  v_is_anomaly := v_batch.is_anomaly;

  IF p_physical_weight_g IS NOT NULL THEN
    IF v_batch.machine_total_weight_g > 0 THEN
      v_diff_pct := ROUND((ABS(p_physical_weight_g - v_batch.machine_total_weight_g)::NUMERIC / v_batch.machine_total_weight_g::NUMERIC) * 100.0, 2)::DOUBLE PRECISION;
    ELSE
      v_diff_pct := CASE WHEN p_physical_weight_g = 0 THEN 0 ELSE 100 END;
    END IF;

    v_is_anomaly := (v_diff_pct > 5.0);

    IF v_is_anomaly THEN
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

-- 6. Atomic RPC #3: redeem_reward (SELECT ... FOR UPDATE race protection)
CREATE OR REPLACE FUNCTION public.redeem_reward(
  p_user_id UUID,
  p_reward_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile RECORD;
  v_reward RECORD;
  v_voucher TEXT;
  v_redemption_id UUID;
  v_remaining INTEGER;
BEGIN
  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = p_reward_id FOR UPDATE;
  IF NOT FOUND OR v_reward.is_active = FALSE THEN
    RAISE EXCEPTION 'REWARD_UNAVAILABLE';
  END IF;

  IF v_reward.stock <= 0 THEN
    RAISE EXCEPTION 'REWARD_OUT_OF_STOCK';
  END IF;

  IF v_profile.points_balance < v_reward.points_cost THEN
    RAISE EXCEPTION 'INSUFFICIENT_POINTS';
  END IF;

  v_voucher := 'SRK-RWD-' || lpad(nextval('redemption_seq')::TEXT, 6, '0');
  v_remaining := v_profile.points_balance - v_reward.points_cost;

  UPDATE public.profiles
    SET points_balance = v_remaining,
        updated_at = NOW()
    WHERE id = p_user_id;

  UPDATE public.rewards
    SET stock = stock - 1,
        updated_at = NOW()
    WHERE id = p_reward_id;

  INSERT INTO public.point_ledger (user_id, transaction_id, delta_points, entry_type)
  VALUES (p_user_id, NULL, -v_reward.points_cost, 'REWARD_REDEEM');

  INSERT INTO public.reward_redemptions (user_id, reward_id, points_spent, voucher_code, status)
  VALUES (p_user_id, p_reward_id, v_reward.points_cost, v_voucher, 'PENDING')
  RETURNING id INTO v_redemption_id;

  RETURN jsonb_build_object(
    'redemption_id', v_redemption_id,
    'voucher_code', v_voucher,
    'points_spent', v_reward.points_cost,
    'remaining_balance', v_remaining,
    'status', 'PENDING'
  );
END;
$$;

-- Lock RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.record_machine_deposit FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.close_and_verify_batch FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.redeem_reward FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.record_machine_deposit TO service_role;
GRANT EXECUTE ON FUNCTION public.close_and_verify_batch TO service_role;
GRANT EXECUTE ON FUNCTION public.redeem_reward TO service_role;
