'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type { UserProfileDto } from '@/types';
import { fetchUserProfile, updateUserProfileApi } from '@/lib/sirkula/api';
import { createBrowserSupabaseClient, isSupabaseBrowserConfigured } from '@/lib/supabase/client';
import { formatNumber, formatWeightKg } from '@/lib/sirkula/formatting';
import { usePwaInstall } from '@/components/pwa/PwaProvider';
import {
  Mail,
  Phone,
  HelpCircle,
  Shield,
  LogOut,
  ChevronRight,
  Moon,
  Sun,
  Check,
  Pencil,
  Download,
} from 'lucide-react';

function subscribeThemeClass(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observer.disconnect();
}

export const ProfilePage: React.FC = () => {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [email, setEmail] = useState<string>('');
  const [editing, setEditing] = useState(false);
  const [fullNameInput, setFullNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const { isInstalled, triggerInstall } = usePwaInstall();

  const isDark = useSyncExternalStore(
    subscribeThemeClass,
    () => document.documentElement.classList.contains('dark'),
    () => false
  );

  useEffect(() => {
    if (!isSupabaseBrowserConfigured()) return;
    const supabase = createBrowserSupabaseClient();
    void Promise.all([fetchUserProfile(), supabase.auth.getUser()])
      .then(([p, authRes]) => {
        setProfile(p);
        setFullNameInput(p.fullName);
        setPhoneInput(p.phone ?? '');
        setEmail(authRes.data.user?.email ?? '');
      })
      .catch(console.error);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('sirkula_theme', next ? 'dark' : 'light');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const updated = await updateUserProfileApi({
        fullName: fullNameInput.trim(),
        phone: phoneInput.trim() || null,
      });
      setProfile(updated);
      setEditing(false);
      setStatusMsg('Profil berhasil diperbarui.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setSaving(false);
    }
  };

  const handleInstallPwa = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'accepted' || outcome === 'already-installed') {
      const msg = 'Aplikasi Sirkula sudah terpasang di perangkat Anda.';
      setStatusMsg(msg);
      toast.success(msg);
    } else if (outcome === 'ios-guide') {
      const msg = 'Di Safari iOS: ketuk ikon Share (⎋) lalu pilih "Add to Home Screen".';
      setStatusMsg(msg);
      toast(msg);
    } else if (outcome === 'in-app-browser') {
      const msg = 'Buka halaman ini di Chrome atau Safari utama untuk memasang aplikasi.';
      setStatusMsg(msg);
      toast(msg);
    } else if (outcome === 'manual-guide') {
      const msg = 'Buka menu browser (⋮) lalu pilih "Install app / Tambahkan ke layar utama".';
      setStatusMsg(msg);
      toast(msg);
    } else {
      const msg = 'Instalasi aplikasi dibatalkan.';
      setStatusMsg(msg);
      toast.error(msg);
    }
  };

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    const toastId = toast.loading('Keluar dari akun...');
    try {
      if (isSupabaseBrowserConfigured()) {
        const supabase = createBrowserSupabaseClient();
        const { error } = await supabase.auth.signOut();
        if (error) {
          toast.error(error.message, { id: toastId });
          setIsSigningOut(false);
          return;
        }
      }
      toast.success('Berhasil keluar dari akun.', { id: toastId });
      router.replace('/login');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal keluar dari akun.', { id: toastId });
      setIsSigningOut(false);
    }
  };

  const displayName = profile?.fullName || 'Pengguna SIRKULA';

  return (
    <div className="space-y-4 p-4">
      {/* Native App Bar */}
      <div className="pt-2 pb-1">
        <h1 className="text-base font-bold text-foreground">Profil Saya</h1>
        <p className="text-xs text-muted-foreground">Informasi akun ekosistem Sirkula.</p>
      </div>

      {/* User Info Card */}
      <div className="mobile-card p-4 flex items-center gap-3.5">
        <div className="w-13 h-13 rounded-full border-2 border-primary/20 bg-primary-soft text-primary flex items-center justify-center font-extrabold text-base shrink-0">
          {displayName.slice(0, 2).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-bold text-foreground truncate">{displayName}</h2>
          <span className="text-[11px] text-muted-foreground font-mono block">
            {profile?.id ? `USR-${profile.id.slice(0, 8).toUpperCase()}` : '...'}
          </span>
          <span className="mobile-badge mobile-badge-success text-[10px] font-mono mt-1">
            {profile?.role === 'ADMIN' ? 'Admin Terverifikasi' : 'Member Terverifikasi'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          className="w-8 h-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"
          title="Edit Profil"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSaveProfile} className="mobile-card p-4 space-y-3 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-foreground block">Nama Lengkap</label>
            <input
              type="text"
              value={fullNameInput}
              onChange={(e) => setFullNameInput(e.target.value)}
              minLength={2}
              required
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold text-foreground block">No. WhatsApp</label>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="flex-1 py-2 rounded-xl border border-border font-semibold text-muted-foreground"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2 rounded-xl mobile-btn-primary font-bold flex items-center justify-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      )}

      {statusMsg && (
        <div className="mobile-card p-3 text-xs text-primary font-medium bg-primary-soft/50 border-primary/20">
          {statusMsg}
        </div>
      )}

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="mobile-card p-3">
          <span className="text-base font-bold font-mono text-foreground block">
            {formatNumber(profile?.pointsBalance ?? 0)}
          </span>
          <span className="text-[10px] text-muted-foreground">Poin Aktif</span>
        </div>
        <div className="mobile-card p-3">
          <span className="text-base font-bold font-mono text-foreground block">
            {profile?.totalTransactions ?? 0}
          </span>
          <span className="text-[10px] text-muted-foreground">Transaksi</span>
        </div>
        <div className="mobile-card p-3">
          <span className="text-base font-bold font-mono text-foreground block">
            {formatWeightKg(profile?.totalWeightKg ?? 0)}
          </span>
          <span className="text-[10px] text-muted-foreground">Terkumpul</span>
        </div>
      </div>

      {/* Contact Details */}
      <div className="mobile-card p-4 space-y-2.5 text-xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Kontak &amp; Identitas
        </h3>
        <div className="space-y-2 text-muted-foreground">
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-primary shrink-0" />
            <span className="text-foreground">{email || '-'}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-primary shrink-0" />
            <span className="text-foreground">{profile?.phone || '-'}</span>
          </div>
        </div>
      </div>

      {/* Menu Settings List */}
      <div className="mobile-card divide-y divide-border text-xs overflow-hidden">
        <Link
          href="/app/bantuan"
          className="p-3.5 flex items-center justify-between hover:bg-muted/40 transition"
        >
          <span className="flex items-center gap-2.5 text-foreground font-medium">
            <HelpCircle className="w-4 h-4 text-muted-foreground" /> Bantuan &amp; FAQ
          </span>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        </Link>

        {/* Theme Switcher Row */}
        <button
          onClick={toggleTheme}
          className="w-full p-3.5 flex items-center justify-between hover:bg-muted/40 transition text-left"
        >
          <span className="flex items-center gap-2.5 text-foreground font-medium">
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4 text-muted-foreground" />
            )}
            Mode Tampilan ({isDark ? 'Gelap' : 'Terang'})
          </span>
          <span className="text-[11px] text-primary font-bold">Ubah</span>
        </button>

        {/* PWA Install Row */}
        {isInstalled ? (
          <div className="p-3.5 flex items-center justify-between text-muted-foreground">
            <span className="flex items-center gap-2.5 font-medium text-foreground">
              <Download className="w-4 h-4 text-primary" /> Aplikasi Mobile (PWA)
            </span>
            <span className="text-[10px] font-mono bg-primary-soft text-primary px-2 py-0.5 rounded-full font-semibold">
              Terpasang
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleInstallPwa}
            className="w-full p-3.5 flex items-center justify-between hover:bg-muted/40 transition text-left"
          >
            <span className="flex items-center gap-2.5 text-foreground font-medium">
              <Download className="w-4 h-4 text-primary" /> Install Aplikasi Mobile (PWA)
            </span>
            <span className="text-[11px] text-primary font-bold">Pasang</span>
          </button>
        )}

        <div className="p-3.5 flex items-center justify-between text-muted-foreground">
          <span className="flex items-center gap-2.5 font-medium">
            <Shield className="w-4 h-4 text-muted-foreground" /> Versi Aplikasi
          </span>
          <span className="text-[10px] font-mono bg-muted px-2 py-0.5 rounded-full border border-border">
            V1 Supabase Live
          </span>
        </div>
      </div>

      {/* Solid Logout Button */}
      <button
        type="button"
        onClick={handleLogout}
        disabled={isSigningOut}
        className="w-full bg-destructive-soft text-destructive hover:bg-destructive/10 font-bold text-xs py-3 rounded-xl border border-destructive/20 transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <LogOut className="w-4 h-4" /> {isSigningOut ? 'Keluar...' : 'Keluar dari Akun'}
      </button>
    </div>
  );
};
