'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, UserPlus } from 'lucide-react';
import { createBrowserSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';

export const RegisterPage: React.FC = () => {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage('Kata sandi minimal 8 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!isSupabaseBrowserConfigured()) {
        router.push('/app');
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: normalizedEmail,
          phone: phone.trim(),
          password,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setErrorMessage(payload.message ?? 'Gagal mendaftarkan akun baru.');
        return;
      }

      const supabase = createBrowserSupabaseClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (signInError) {
        router.push('/login');
        return;
      }

      router.refresh();
      router.push('/app');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mendaftar. Coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6 max-w-md mx-auto">
      {/* Top Header */}
      <div className="pt-2 space-y-3">
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="w-9 h-9 rounded-xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="font-extrabold text-base tracking-tight text-foreground">Daftar Akun Baru</h1>
            <span className="text-[10px] font-bold font-mono text-primary uppercase block -mt-0.5">
              Sirkula Ecosystem
            </span>
          </div>
        </div>

        <div className="pt-4 space-y-1">
          <h2 className="text-xl font-black text-foreground">Bergabung dengan Sirkula 🌿</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Mulai langkah pemulihan kemasan sirkular dan kumpulkan reward di Smart RVM.
          </p>
        </div>
      </div>

      {/* Main Form */}
      <div className="my-auto py-4">
        <form onSubmit={handleRegister} className="space-y-3.5">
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
            <label htmlFor="register-name" className="text-xs font-semibold text-foreground block">
              Nama Lengkap
            </label>
            <input
              id="register-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Budi Santoso"
              autoComplete="name"
              minLength={2}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-email" className="text-xs font-semibold text-foreground block">
              Alamat Email Aktif
            </label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@student.uns.ac.id"
              autoComplete="email"
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-phone" className="text-xs font-semibold text-foreground block">
              Nomor WhatsApp Aktif
            </label>
            <input
              id="register-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
              autoComplete="tel"
              minLength={6}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="register-password" className="text-xs font-semibold text-foreground block">
              Kata Sandi
            </label>
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              minLength={8}
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mobile-btn-primary py-3.5 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Mendaftarkan...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Daftar Sekarang <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-4 text-xs text-muted-foreground">
          Sudah memiliki akun?{' '}
          <Link href="/login" className="font-bold text-primary hover:underline">
            Masuk Sekarang
          </Link>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-[10px] text-muted-foreground pb-2 font-mono">
        Sirkula Intelligence · AIoT Circular Ecosystem
      </div>
    </div>
  );
};
