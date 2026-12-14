'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import {
  Scan,
  ShieldCheck,
  Coins,
  Truck,
  ArrowRight,
  Sun,
  Moon,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { createBrowserSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';

const subscribeNoop = () => () => {};

export const LoginPage: React.FC = () => {
  const router = useRouter();
  const { theme, toggleTheme, showToast } = useAdmin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [zone, setZone] = useState('uns');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isForbiddenRedirect = useSyncExternalStore(
    subscribeNoop,
    () => new URLSearchParams(window.location.search).get('error') === 'forbidden',
    () => false
  );

  const displayedError =
    errorMessage ??
    (isForbiddenRedirect
      ? 'Akses ditolak. Akun yang digunakan tidak memiliki hak akses ADMIN.'
      : null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (!isSupabaseBrowserConfigured()) {
        showToast('Masuk Berhasil', 'Mode pratinjau lokal (Supabase belum terkonfigurasi).', 'success');
        router.push('/admin/dashboard');
        return;
      }

      const supabase = createBrowserSupabaseClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (authError) {
        setErrorMessage('Email atau kata sandi operator salah.');
        showToast('Gagal Masuk', 'Email atau kata sandi operator tidak valid.', 'error');
        return;
      }

      const meRes = await fetch('/api/v1/users/me', { cache: 'no-store' });
      const meData = (await meRes.json().catch(() => null)) as {
        role?: string;
        fullName?: string;
      } | null;

      if (!meRes.ok || meData?.role !== 'ADMIN') {
        await supabase.auth.signOut();
        setErrorMessage('Akun ini tidak memiliki role ADMIN.');
        showToast('Akses Ditolak', 'Hanya akun operator ADMIN yang diizinkan.', 'error');
        return;
      }

      showToast(
        'Masuk Berhasil',
        `Selamat datang${meData.fullName ? `, ${meData.fullName}` : ' di Panel Sirkula Intelligence'}.`,
        'success'
      );
      router.refresh();
      router.push('/admin/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk ke dashboard admin.';
      setErrorMessage(msg);
      showToast('Terjadi Kesalahan', msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      {/* Left Column: Product Thesis & Material Intelligence */}
      <aside className="login-showcase">
        <div className="showcase-top row-between">
          <div className="row-gap-sm">
            <img
              src="/logo/logo%20sirkula%20-%201x1.svg"
              alt="Sirkula Intelligence"
              className="brand-logo bg-white p-0.5 object-contain"
              style={{ width: '36px', height: '36px' }}
            />
            <div>
              <div className="brand-name" style={{ fontSize: '1rem' }}>
                Sirkula Intelligence
              </div>
              <div className="brand-sub">Smart Beverage Container Recovery Ecosystem</div>
            </div>
          </div>
          <span className="badge badge-success">UNS Innovation Hackathon 2026</span>
        </div>

        <div className="showcase-mid">
          <span className="badge badge-outline">Material Intelligence Platform</span>
          <h1 className="showcase-headline">
            Mengubah kemasan minuman bekas menjadi material ekonomi yang terlacak.
          </h1>
          <p className="showcase-lead">
            Panel kendali terpadu untuk memantau unit Smart Reverse Vending Machine (RVM),
            memverifikasi penerimaan botol PET, kaleng aluminium, &amp; plastik cup berbasis AI +
            sensor fisik, serta mengelola keterlacakan penyaluran material.
          </p>

          <div className="pillar-grid">
            <div className="pillar-item">
              <div className="pillar-title">
                <Scan size={14} /> Multi-Modal Verification
              </div>
              <div className="pillar-desc">
                Klasifikasi computer vision dipadukan pemeriksaan berat load cell &amp; sensor objek.
              </div>
            </div>
            <div className="pillar-item">
              <div className="pillar-title">
                <ShieldCheck size={14} /> Konfirmasi Anti-Ganda
              </div>
              <div className="pillar-desc">
                Saldo virtual hanya cair setelah aktuator pemilah mengonfirmasi ID transaksi unik.
              </div>
            </div>
            <div className="pillar-item">
              <div className="pillar-title">
                <Coins size={14} /> Valuasi Terukur
              </div>
              <div className="pillar-desc">
                Aturan insentif PET, Aluminium, &amp; Cup yang diselaraskan terhadap margin
                operasional.
              </div>
            </div>
            <div className="pillar-item">
              <div className="pillar-title">
                <Truck size={14} /> Keterlacakan Batch
              </div>
              <div className="pillar-desc">
                Pencatatan digital dari mesin kampus hingga penyaluran ke mitra daur ulang.
              </div>
            </div>
          </div>
        </div>

        <div className="showcase-bottom row-between text-xs text-muted">
          <span>Fokus Prototipe V1: Botol PET, Kaleng Aluminium &amp; Plastik Cup</span>
          <span className="mono">v1.0-production</span>
        </div>
      </aside>

      {/* Right Column: Admin Sign-In Form */}
      <main className="login-panel">
        <div className="login-topbar">
          <button
            type="button"
            className="btn btn-outline btn-icon"
            id="login-theme-btn"
            title="Ganti tema Terang / Gelap"
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        <div className="card login-card">
          <div className="card-header" style={{ paddingBottom: '0.5rem' }}>
            <div>
              <h2 className="card-title" style={{ fontSize: '1.25rem' }}>
                Masuk ke Panel Pengelola
              </h2>
              <p className="card-description">
                Gunakan akun operator Sirkula ber-role ADMIN untuk mengakses dashboard pemantauan
                mesin dan transaksi.
              </p>
            </div>
          </div>

          <div className="card-content pt">
            <form onSubmit={handleLogin} className="stack">
              {displayedError && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                    padding: '0.75rem',
                    borderRadius: '0.5rem',
                    backgroundColor: 'hsl(var(--destructive) / 0.1)',
                    border: '1px solid hsl(var(--destructive) / 0.3)',
                    color: 'hsl(var(--destructive))',
                    fontSize: '0.75rem',
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                  <span>{displayedError}</span>
                </div>
              )}

              <div className="field">
                <label className="label" htmlFor="email">
                  Email Operator
                </label>
                <input
                  className="input"
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@sirkula.id"
                  autoComplete="email"
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="field">
                <div className="row-between">
                  <label className="label" htmlFor="password">
                    Kata Sandi
                  </label>
                  <span className="text-xs text-muted">Supabase Auth Role ADMIN</span>
                </div>
                <input
                  className="input"
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="field">
                <label className="label" htmlFor="zone">
                  Wilayah Operasional
                </label>
                <select
                  className="select"
                  id="zone"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                >
                  <option value="uns">Klaster Kampus UNS Kentingan (V1)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '0.25rem' }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk ke Dashboard</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="card-footer" style={{ justifyContent: 'center', textAlign: 'center' }}>
            <span>Terautentikasi melalui Supabase Auth (HttpOnly Cookie Session).</span>
          </div>
        </div>
      </main>
    </div>
  );
};
