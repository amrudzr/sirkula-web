'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UserProfileDto } from '@/types';
import { fetchUserProfile } from '@/lib/sirkula/api';
import { formatWeightKg } from '@/lib/sirkula/formatting';
import { ArrowLeft, Leaf, Recycle, Info } from 'lucide-react';

export const ImpactPage: React.FC = () => {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfileDto | null>(null);

  useEffect(() => {
    void fetchUserProfile().then(setProfile).catch(console.error);
  }, []);

  return (
    <div className="space-y-4 p-4">
      {/* Native App Bar */}
      <div className="flex items-center gap-3 pt-2 pb-1">
        <button
          onClick={() => router.push('/app')}
          className="w-9 h-9 rounded-full bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-bold text-foreground">Dampak Sirkularitas</h1>
      </div>

      {/* Main Branded Metric Card */}
      <div className="bg-gradient-to-br from-[#2E959F] via-[#0472A2] to-[#004DA1] text-white rounded-2xl p-5 shadow-card space-y-2">
        <div className="flex items-center gap-2 text-[#D2F4EA] text-xs font-bold uppercase tracking-wider">
          <Leaf className="w-4 h-4 text-[#72D98D]" /> Kontribusi Terukur
        </div>
        <h2 className="text-3xl font-black font-mono text-white">
          {formatWeightKg(profile?.totalWeightKg ?? 0)}
        </h2>
        <p className="text-xs text-[#E6F5F8] leading-relaxed">
          Total kemasan bernilai tinggi yang berhasil Anda kembalikan ke rantai pemulihan bersih Kampus UNS.
        </p>
      </div>

      {/* Breakdown Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="mobile-card p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-bold font-mono text-primary bg-primary-soft px-2 py-0.5 rounded-full inline-block">
            PET
          </span>
          <span className="text-2xl font-black font-mono text-foreground block">
            {profile?.totalPetCount ?? 0}
          </span>
          <span className="text-[11px] text-muted-foreground">Botol Plastik</span>
        </div>

        <div className="mobile-card p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-bold font-mono text-primary bg-primary-soft px-2 py-0.5 rounded-full inline-block">
            Aluminium
          </span>
          <span className="text-2xl font-black font-mono text-foreground block">
            {profile?.totalAluCount ?? 0}
          </span>
          <span className="text-[11px] text-muted-foreground">Kaleng Minuman</span>
        </div>

        <div className="mobile-card p-3.5 space-y-1">
          <span className="text-[10px] uppercase font-bold font-mono text-primary bg-primary-soft px-2 py-0.5 rounded-full inline-block">
            Cup
          </span>
          <span className="text-2xl font-black font-mono text-foreground block">
            {profile?.totalCupCount ?? 0}
          </span>
          <span className="text-[11px] text-muted-foreground">Plastik Cup</span>
        </div>
      </div>

      {/* Traceability Explanation */}
      <div className="mobile-card p-4 space-y-2.5 text-xs text-foreground bg-muted/40">
        <div className="flex items-center gap-2 font-bold text-foreground">
          <Recycle className="w-4 h-4 text-primary" />
          <span>Keterlacakan (Traceability) Batch Material</span>
        </div>
        <p className="leading-relaxed text-muted-foreground">
          Setiap kemasan yang Anda setorkan diagregasikan ke dalam identitas <strong>Batch Material</strong> di sistem pengelola sebelum diserahkan ke mitra daur ulang resmi.
        </p>

        <div className="bg-card p-3 rounded-xl border border-border flex items-start gap-2 text-[11px] text-muted-foreground mt-2">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <span>
            Sirkula berkomitmen hanya menampilkan metrik fisik yang terukur (jumlah unit &amp; berat kilogram) tanpa estimasi reduksi karbon semu yang belum tersertifikasi.
          </span>
        </div>
      </div>
    </div>
  );
};
