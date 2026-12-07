-- SIRKULA V1 — Initial Seed Data (Prototype Machine RVM-UNS-01, Dynamic Point Rules, Initial Rewards)
-- Catatan: Nilai default point rules dan katalog reward dapat langsung diubah melalui Admin Dashboard (/admin/reward).

-- 1. Prototype Machine RVM-UNS-01 (Sekolah Vokasi / Pusat Kampus UNS)
-- api_key_hash = sha256('dev-machine-key-rvm-uns-01'), qr_hmac_secret_enc = 'dev-qr-hmac-secret-rvm-uns-01'
INSERT INTO public.machines (
  machine_code, name, zone, address, lat, lng, status, is_mvp,
  pet_cap, alu_cap, cup_cap, api_key_hash, qr_hmac_secret_enc
)
VALUES (
  'RVM-UNS-01',
  'SIRKULA Unit 01 — Kantin Pusat UNS',
  'Kampus Kentingan UNS, Surakarta',
  'Jl. Ir. Sutami No. 36A, Jebres, Surakarta',
  -7.55890,
  110.85620,
  'online',
  TRUE,
  80,
  80,
  80,
  encode(digest('dev-machine-key-rvm-uns-01', 'sha256'), 'hex'),
  'dev-qr-hmac-secret-rvm-uns-01'
)
ON CONFLICT (machine_code) DO NOTHING;

-- 2. Initial Dynamic Point Rules (PET, ALUMINUM, CUP, UNKNOWN)
INSERT INTO public.material_point_rules (
  material_type, name, points_per_unit, est_market_price_per_kg, min_weight_g, max_weight_g, is_active
)
VALUES
  ('PET', 'Botol Plastik PET', 10, 3800, 12, 45, TRUE),
  ('ALUMINUM', 'Kaleng Aluminium', 20, 14500, 10, 30, TRUE),
  ('CUP', 'Plastik Cup Minuman', 5, 2500, 4, 25, TRUE),
  ('UNKNOWN', 'Objek Ditolak / Kontaminasi', 0, 0, 0, 5000, TRUE)
ON CONFLICT (material_type) DO NOTHING;

-- 3. Initial Demo Reward Catalog
INSERT INTO public.rewards (title, description, category, points_cost, stock, is_active)
VALUES
  ('Voucher Kantin UNS Rp10.000', 'Berlaku untuk pembelian makanan dan minuman di tenant Kantin Pusat UNS.', 'Food', 100, 50, TRUE),
  ('Voucher Fotokopi & Print Rp5.000', 'Voucher cetak dokumen di Koperasi Mahasiswa UNS.', 'Voucher', 50, 100, TRUE),
  ('Tumbler Sirkula Edisi Terbatas', 'Tumbler stainless ramah lingkungan dari program pilot UNS.', 'Merchandise', 250, 20, TRUE)
ON CONFLICT DO NOTHING;
