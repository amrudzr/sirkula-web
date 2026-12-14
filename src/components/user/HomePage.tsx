'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { UserProfileDto, UserSummaryDto } from '@/types';
import type { Transaction } from '@/lib/sirkula/types';
import {
  fetchPublicMachines,
  fetchUserProfile,
  fetchUserSummary,
  mapTransactionDtoToUi,
} from '@/lib/sirkula/api';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { formatNumber, formatWeightKg, formatDateId } from '@/lib/sirkula/formatting';
import {
  QrCode,
  Gift,
  History,
  Coins,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Info,
  Bell,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [summary, setSummary] = useState<UserSummaryDto | null>(null);
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [me, sum, machines] = await Promise.all([
        fetchUserProfile(),
        fetchUserSummary(),
        fetchPublicMachines(),
      ]);
      const machineMap = new Map(machines.map((m) => [m.id, m.name]));
      setProfile(me);
      setSummary(sum);
      setRecentTx(sum.recentTransactions.map((tx) => mapTransactionDtoToUi(tx, machineMap)));
    } catch (err) {
      console.error('Failed to load user home data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchUserProfile(), fetchUserSummary(), fetchPublicMachines()])
      .then(([me, sum, machines]) => {
        if (cancelled) return;
        const machineMap = new Map(machines.map((m) => [m.id, m.name]));
        setProfile(me);
        setSummary(sum);
        setRecentTx(sum.recentTransactions.map((tx) => mapTransactionDtoToUi(tx, machineMap)));
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to load user home data:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel(`home-ledger-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'point_ledger',
          filter: `user_id=eq.${profile.id}`,
        },
        () => {
          void loadData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [profile?.id, loadData]);

  const displayName = profile?.fullName || 'Pengguna';
  const pointsBalance = summary?.pointsBalance ?? profile?.pointsBalance ?? 0;
  const petCount = summary?.categoryCounts.PET ?? profile?.totalPetCount ?? 0;
  const aluCount = summary?.categoryCounts.ALUMINUM ?? profile?.totalAluCount ?? 0;
  const cupCount = summary?.categoryCounts.CUP ?? profile?.totalCupCount ?? 0;
  const totalWeightKg = profile?.totalWeightKg ?? 0;

  return (
    <div className="space-y-4 p-4">
      {/* 1. Mobile App Top Greeting (No web navbar) */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full border-2 border-primary/20 bg-primary-soft text-primary flex items-center justify-center font-extrabold text-sm">
            {displayName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm font-bold text-foreground">
                Halo, {displayName.split(' ')[0]}!
              </h1>
              <span className="text-[10px] font-semibold bg-primary-soft text-primary px-1.5 py-0.5 rounded-full">
                {profile?.role === 'ADMIN' ? 'Admin' : 'Member'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">Siap memulihkan kemasan hari ini?</p>
          </div>
        </div>

        <Link
          href="/app/bantuan"
          className="w-9 h-9 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground shadow-card"
          title="Bantuan & Notifikasi"
        >
          <Bell className="w-4 h-4" />
        </Link>
      </div>

      {/* 2. Branded Points Wallet Card (Sirkula Cool Gradient) */}
      <div className="bg-gradient-to-br from-[#2E959F] via-[#0472A2] to-[#004DA1] text-white rounded-2xl p-4 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#D2F4EA] flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#72D98D]" /> Saldo Poin Sirkula
          </span>
          <span className="text-[10px] bg-[#063B5B]/60 text-[#72D98D] px-2 py-0.5 rounded-full font-mono border border-[#72D98D]/25">
            {profile?.id ? `USR-${profile.id.slice(0, 6).toUpperCase()}` : 'LOADING'}
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black font-mono tracking-tight text-white">
            {loading ? '...' : formatNumber(pointsBalance)}
          </span>
          <span className="text-xs font-semibold text-[#D2F4EA]">Poin Aktif</span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/15">
          <Link
            href="/app/reward"
            className="bg-white text-[#063B5B] hover:bg-[#E6F5F8] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-98 transition"
          >
            <Gift className="w-4 h-4 text-[#0472A2]" />
            <span>Tukar Reward</span>
          </Link>
          <Link
            href="/app/riwayat"
            className="bg-[#063B5B]/60 hover:bg-[#063B5B] text-white py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-98 transition"
          >
            <History className="w-4 h-4" />
            <span>Riwayat Poin</span>
          </Link>
        </div>
      </div>

      {/* 3. Primary Mobile Action: Setor Kemasan CTA */}
      <div className="mobile-card p-4 flex items-center justify-between gap-3 border-[#2E959F]/30 dark:border-[#2E959F]/25 bg-card">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
            Aksi Penyetoran
          </span>
          <h2 className="text-sm font-bold text-foreground">Setor di Mesin RVM</h2>
          <p className="text-[11px] text-muted-foreground leading-tight">
            Pindai QR pada layar Smart RVM untuk inisiasi sesi setor botol, kaleng, &amp; cup.
          </p>
        </div>
        <Link
          href="/app/scan"
          className="mobile-btn-primary px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-bold shadow-sm shrink-0"
        >
          <QrCode className="w-4 h-4" />
          <span>Scan QR</span>
        </Link>
      </div>

      {/* 4. Stat Grid: Pemulihan Kemasan */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Kontribusi Anda
          </h3>
          <Link href="/app/impact" className="text-xs font-semibold text-primary flex items-center gap-0.5">
            Lihat Dampak <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div className="mobile-card p-2.5 text-center">
            <span className="text-base font-black font-mono text-foreground block">{petCount}</span>
            <span className="text-[10px] text-muted-foreground font-medium">PET</span>
          </div>
          <div className="mobile-card p-2.5 text-center">
            <span className="text-base font-black font-mono text-foreground block">{aluCount}</span>
            <span className="text-[10px] text-muted-foreground font-medium">Alu</span>
          </div>
          <div className="mobile-card p-2.5 text-center">
            <span className="text-base font-black font-mono text-foreground block">{cupCount}</span>
            <span className="text-[10px] text-muted-foreground font-medium">Cup</span>
          </div>
          <div className="mobile-card p-2.5 text-center">
            <span className="text-base font-black font-mono text-foreground block">
              {formatWeightKg(totalWeightKg)}
            </span>
            <span className="text-[10px] text-muted-foreground font-medium">Berat</span>
          </div>
        </div>
      </div>

      {/* 5. Recent Activity List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Aktivitas Terakhir
          </h3>
          <Link href="/app/riwayat" className="text-xs font-semibold text-primary">
            Semua
          </Link>
        </div>

        <div className="space-y-2">
          {!loading && recentTx.length === 0 ? (
            <div className="mobile-card p-4 text-center text-xs text-muted-foreground">
              Belum ada aktivitas penyetoran. Pindai QR di Smart RVM untuk memulai!
            </div>
          ) : (
            recentTx.map((tx) => (
              <Link
                key={tx.id}
                href={`/app/transaction/${tx.id}`}
                className="mobile-card p-3 flex items-center justify-between hover:border-primary/40 active:scale-99 transition"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold font-mono text-xs ${
                      tx.status === 'ACCEPTED'
                        ? 'bg-primary-soft text-primary'
                        : 'bg-destructive-soft text-destructive'
                    }`}
                  >
                    {tx.material === 'PET'
                      ? 'PET'
                      : tx.material === 'ALUMINUM'
                        ? 'ALU'
                        : tx.material === 'CUP'
                          ? 'CUP'
                          : 'UNK'}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">{tx.materialLabel}</h4>
                    <span className="text-[10px] text-muted-foreground block">
                      {tx.machineName} · {formatDateId(tx.timestamp)}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`text-xs font-bold font-mono block ${
                      tx.rewardPoints > 0 ? 'text-primary' : 'text-muted-foreground'
                    }`}
                  >
                    {tx.rewardPoints > 0 ? `+${tx.rewardPoints} Poin` : '0 Poin'}
                  </span>
                  <span className="text-[10px] text-muted-foreground flex items-center justify-end gap-1">
                    {tx.status === 'ACCEPTED' ? (
                      <CheckCircle2 className="w-3 h-3 text-primary inline" />
                    ) : (
                      <XCircle className="w-3 h-3 text-destructive inline" />
                    )}
                    {tx.status === 'ACCEPTED' ? 'Diterima' : 'Ditolak'}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* 6. User-friendly Tip Card */}
      <div className="mobile-card p-3 bg-muted/40 border border-border flex items-start gap-2.5">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          <strong>Tips Setor:</strong> Pastikan kemasan kosong dari sisa air. Sensor timbangan RVM otomatis menolak kemasan yang masih terisi cairan.
        </p>
      </div>
    </div>
  );
};
