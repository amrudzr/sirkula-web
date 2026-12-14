'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

export const LoginPage: React.FC = () => {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        setErrorMsg(
          error.message.toLowerCase().includes('invalid')
            ? 'Email atau kata sandi salah. Silakan periksa kembali.'
            : error.message
        );
        return;
      }

      router.push('/app');
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal terhubung ke layanan autentikasi.');
    } finally {
      setLoading(false);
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
            Masuk untuk menyetor botol PET, kaleng aluminium, &amp; cup plastik di Smart RVM Sirkula.
          </p>
        </div>
      </div>

      {/* Main Solid Form (No glassmorphism) */}
      <div className="my-auto py-6">
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block">
              Email Terdaftar
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@student.uns.ac.id"
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground block">Kata Sandi</label>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full bg-card border border-border rounded-xl px-4 py-3 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary font-mono shadow-xs"
              required
              disabled={loading}
            />
          </div>

          {errorMsg && (
            <div className="bg-destructive-soft border border-destructive/20 p-3 rounded-xl text-[11px] text-destructive flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Supabase Auth Info Pill */}
          <div className="bg-primary-soft/50 border border-primary/20 p-3 rounded-xl text-[11px] text-primary flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Belum punya akun? Gunakan Daftar Sekarang untuk langsung terhubung ke Supabase.</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mobile-btn-primary py-3.5 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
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
