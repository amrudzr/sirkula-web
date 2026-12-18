'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { createBrowserSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';

export const LoginPage: React.FC = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);
    setIsSubmitting(true);
    const toastId = toast.loading('Memproses masuk ke akun...');
    let isNavigating = false;

    try {
      if (!isSupabaseBrowserConfigured()) {
        isNavigating = true;
        toast.success('Masuk berhasil (mode pratinjau lokal).', { id: toastId });
        router.replace('/app');
        return;
      }

      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        const lower = error.message.toLowerCase();
        const msg = lower.includes('invalid login credentials')
          ? 'Email atau kata sandi tidak cocok. Periksa kembali akun Anda.'
          : error.message;
        setErrorMessage(msg);
        toast.error(msg, { id: toastId });
        return;
      }

      isNavigating = true;
      toast.success('Berhasil masuk! Membuka aplikasi...', { id: toastId });
      router.replace('/app');
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk ke akun. Coba beberapa saat lagi.';
      setErrorMessage(msg);
      toast.error(msg, { id: toastId });
    } finally {
      if (!isNavigating) {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6 max-w-md mx-auto">
      {/* Top Brand Area (Native App Header) */}
      <div className="pt-6 space-y-3">
        <div className="flex items-center gap-3">
          <img
            src="/logo/logo%20sirkula%20-%201x1.svg"
            alt="Sirkula Logo"
            className="w-10 h-10 rounded-xl bg-white p-0.5 shadow-sm object-contain"
          />
          <div>
            <h1 className="font-extrabold text-base tracking-tight text-foreground">SIRKULA</h1>
            <span className="text-[10px] font-bold font-mono text-primary uppercase block -mt-0.5">
              Material Intelligence User App
            </span>
          </div>
        </div>

        <div className="pt-4 space-y-1">
          <h2 className="text-xl font-black text-foreground">Selamat Datang 👋</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Masuk untuk menyetor botol PET, kaleng aluminium, &amp; plastik cup di Smart RVM Sirkula.
          </p>
        </div>
      </div>

      {/* Main Solid Form (No glassmorphism) */}
      <div className="my-auto py-6">
        <form onSubmit={handleLogin} className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="bg-destructive-soft border border-destructive/30 p-3 rounded-xl text-xs text-destructive flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="user-login-email" className="text-xs font-semibold text-foreground block">
              Alamat Email Terdaftar
            </label>
            <input
              id="user-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@student.uns.ac.id"
              autoComplete="email"
              disabled={isSubmitting}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="user-login-password"
                className="text-xs font-semibold text-foreground block"
              >
                Kata Sandi
              </label>
            </div>
            <input
              id="user-login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              autoComplete="current-password"
              disabled={isSubmitting}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mobile-btn-primary py-3.5 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Memproses...
              </>
            ) : (
              <>
                Masuk ke Aplikasi <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-4 text-xs text-muted-foreground">
          Belum memiliki akun?{' '}
          <Link href="/register" className="font-bold text-primary hover:underline">
            Daftar Sekarang
          </Link>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center text-[10px] text-muted-foreground pb-2 font-mono">
        Sirkula Intelligence · AIoT Circular Ecosystem
      </div>
    </div>
  );
};
