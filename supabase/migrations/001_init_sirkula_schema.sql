-- SIRKULA V1 — Initial Relational Schema (10 Core Tables)
-- Aligned with ARCHITECTURE.md Section 6 & BRD-SIRKULA.md

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Sequences for human-readable unique codes
CREATE SEQUENCE IF NOT EXISTS tx_daily_seq START 1;
CREATE SEQUENCE IF NOT EXISTS batch_seq START 1;
CREATE SEQUENCE IF NOT EXISTS anomaly_seq START 1;
CREATE SEQUENCE IF NOT EXISTS redemption_seq START 1;

-- 1. PROFILES (1-to-1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Pengguna SIRKULA',
  phone TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
  points_balance INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. MACHINES (RVM units with telemetry & bin capacities)
CREATE TABLE IF NOT EXISTS public.machines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  zone TEXT NOT NULL,
  address TEXT,
  operating_hours TEXT DEFAULT '06:00 - 21:00 WIB',
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  status TEXT NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'warning', 'offline', 'maintenance')),
  is_mvp BOOLEAN NOT NULL DEFAULT FALSE,
  tier TEXT NOT NULL DEFAULT 'V1 AIoT',
  controller TEXT NOT NULL DEFAULT 'NVIDIA Jetson + ESP32 DevKit V1',
  cv_model TEXT NOT NULL DEFAULT 'SirkulaCV-v1.0',
  sensors TEXT NOT NULL DEFAULT 'Webcam C270 + HX711 + LJ12A3-4-Z/BX',
  wifi_rssi TEXT NOT NULL DEFAULT '-55 dBm',
  temp_c DOUBLE PRECISION NOT NULL DEFAULT 32.0,
  uptime_pct DOUBLE PRECISION NOT NULL DEFAULT 100.0,
  pet_count INTEGER NOT NULL DEFAULT 0 CHECK (pet_count >= 0),
  pet_cap INTEGER NOT NULL DEFAULT 80 CHECK (pet_cap > 0),
  pet_kg DOUBLE PRECISION NOT NULL DEFAULT 0,
  alu_count INTEGER NOT NULL DEFAULT 0 CHECK (alu_count >= 0),
  alu_cap INTEGER NOT NULL DEFAULT 80 CHECK (alu_cap > 0),
  alu_kg DOUBLE PRECISION NOT NULL DEFAULT 0,
  cup_count INTEGER NOT NULL DEFAULT 0 CHECK (cup_count >= 0),
  cup_cap INTEGER NOT NULL DEFAULT 80 CHECK (cup_cap > 0),
  cup_kg DOUBLE PRECISION NOT NULL DEFAULT 0,
  api_key_hash TEXT NOT NULL,
  qr_hmac_secret_enc TEXT NOT NULL,
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. MATERIAL_POINT_RULES (Dynamic point tariffs & market valuation managed in Admin Panel)
CREATE TABLE IF NOT EXISTS public.material_point_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_type TEXT NOT NULL UNIQUE CHECK (material_type IN ('PET', 'ALUMINUM', 'CUP', 'UNKNOWN')),
  name TEXT NOT NULL,
  points_per_unit INTEGER NOT NULL DEFAULT 0 CHECK (points_per_unit >= 0),
  est_market_price_per_kg INTEGER NOT NULL DEFAULT 0 CHECK (est_market_price_per_kg >= 0),
  min_weight_g INTEGER NOT NULL DEFAULT 0 CHECK (min_weight_g >= 0),
  max_weight_g INTEGER NOT NULL DEFAULT 150 CHECK (max_weight_g >= min_weight_g),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DEPOSIT_SESSIONS (Signed Dynamic QR claim + single-active-session lock)
CREATE TABLE IF NOT EXISTS public.deposit_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  machine_id UUID NOT NULL REFERENCES public.machines(id) ON DELETE CASCADE,
  qr_nonce TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'EXPIRED')),
  closed_reason TEXT CHECK (closed_reason IN ('USER_BUTTON', 'MACHINE_BUTTON', 'IDLE_TIMEOUT', 'ADMIN_FORCE')),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guarantee only 1 ACTIVE session per machine at any time
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_session_per_machine
  ON public.deposit_sessions (machine_id)
  WHERE status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_deposit_sessions_user_id
  ON public.deposit_sessions (user_id, created_at DESC);

-- 5. BATCHES (20L container batches + physical weight verification <= 5%)
CREATE TABLE IF NOT EXISTS public.batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code TEXT NOT NULL UNIQUE,
  machine_id UUID NOT NULL REFERENCES public.machines(id) ON DELETE CASCADE,
  material_type TEXT NOT NULL CHECK (material_type IN ('PET', 'ALUMINUM', 'CUP')),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'SEALED', 'IN_TRANSIT', 'DELIVERED')),
  destination_partner TEXT,
  container_count INTEGER NOT NULL DEFAULT 0 CHECK (container_count >= 0),
  machine_total_weight_g INTEGER NOT NULL DEFAULT 0 CHECK (machine_total_weight_g >= 0),
  physical_weight_g INTEGER CHECK (physical_weight_g >= 0),
  weight_diff_pct DOUBLE PRECISION,
  is_anomaly BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  handed_over_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

-- Only 1 OPEN batch per (machine_id, material_type)
CREATE UNIQUE INDEX IF NOT EXISTS idx_open_batch_per_machine_material
  ON public.batches (machine_id, material_type)
  WHERE status = 'OPEN';

-- 6. TRANSACTIONS (100% unique ID SRK-YYYYMMDD-MXX-SEQ + idempotency + 5-stage audit)
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  machine_id UUID NOT NULL REFERENCES public.machines(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.deposit_sessions(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
  material_type TEXT NOT NULL CHECK (material_type IN ('PET', 'ALUMINUM', 'CUP', 'UNKNOWN')),
  status TEXT NOT NULL CHECK (status IN ('ACCEPTED', 'REJECTED', 'FAILED', 'PENDING', 'NEEDS_REVIEW', 'CANCELLED')),
  weight_grams INTEGER NOT NULL DEFAULT 0 CHECK (weight_grams >= 0),
  metal_detected BOOLEAN NOT NULL DEFAULT FALSE,
  vision_confidence DOUBLE PRECISION NOT NULL DEFAULT 0,
  model_version TEXT NOT NULL DEFAULT 'SirkulaCV-v1.0',
  verification_stages JSONB NOT NULL DEFAULT '{"qrAuthorized":true,"aiInspected":false,"weightValidated":false,"actuatorConfirmed":false,"ledgerRecorded":false}'::jsonb,
  cycle_duration_ms INTEGER NOT NULL DEFAULT 0 CHECK (cycle_duration_ms >= 0),
  points_awarded INTEGER NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
  reject_reason TEXT,
  machine_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_session_id ON public.transactions (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_machine_id ON public.transactions (machine_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON public.transactions (created_at DESC);

-- 7. POINT_LEDGER (Immutable point credit/debit ledger)
CREATE TABLE IF NOT EXISTS public.point_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  transaction_id UUID UNIQUE REFERENCES public.transactions(id) ON DELETE SET NULL,
  delta_points INTEGER NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('DEPOSIT_CREDIT', 'REWARD_REDEEM', 'REWARD_REFUND', 'ADMIN_ADJUSTMENT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_point_ledger_user_id ON public.point_ledger (user_id, created_at DESC);

-- 8. ANOMALY_EVENTS (Sensor, cycle > 8s, fraud, & batch weight deviation > 5%)
CREATE TABLE IF NOT EXISTS public.anomaly_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  machine_id UUID NOT NULL REFERENCES public.machines(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE SET NULL,
  batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'INVESTIGATING', 'RESOLVED')),
  notes TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_anomaly_events_status ON public.anomaly_events (status, occurred_at DESC);

-- 9. REWARDS (Dynamic reward catalog)
CREATE TABLE IF NOT EXISTS public.rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('Voucher', 'Food', 'Merchandise', 'E-Wallet')),
  points_cost INTEGER NOT NULL CHECK (points_cost > 0),
  image_url TEXT,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. REWARD_REDEMPTIONS (Atomic voucher claims)
CREATE TABLE IF NOT EXISTS public.reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES public.rewards(id) ON DELETE RESTRICT,
  points_spent INTEGER NOT NULL CHECK (points_spent > 0),
  voucher_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reward_redemptions_user_id ON public.reward_redemptions (user_id, created_at DESC);
