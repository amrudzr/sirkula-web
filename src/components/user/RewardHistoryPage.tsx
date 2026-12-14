'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { RedemptionItemDto } from '@/types';
import { fetchUserRedemptions } from '@/lib/sirkula/api';
import { ArrowLeft, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { formatDateId } from '@/lib/sirkula/formatting';

export const RewardHistoryPage: React.FC = () => {
  const router = useRouter();
  const [redemptions, setRedemptions] = useState<RedemptionItemDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchUserRedemptions()
      .then(setRedemptions)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4 p-4">
      {/* Native App Bar */}
      <div className="flex items-center gap-3 pt-2 pb-1">
        <button
          onClick={() => router.push('/app/reward')}
          className="w-9 h-9 rounded-full bg-card border border-border flex items-center justify-center text-foreground hover:bg-muted transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-base font-bold text-foreground">Riwayat Penukaran Poin</h1>
      </div>

      <div className="space-y-2.5">
        {loading ? (
          <div className="mobile-card p-4 text-center text-xs text-muted-foreground">
            Memuat riwayat penukaran...
          </div>
        ) : redemptions.length === 0 ? (
          <div className="mobile-card p-4 text-center text-xs text-muted-foreground">
            Anda belum pernah menukarkan reward.
          </div>
        ) : (
          redemptions.map((r) => (
            <div key={r.id} className="mobile-card p-4 space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] text-muted-foreground font-mono block">
                    {formatDateId(r.createdAt)}
                  </span>
                  <h3 className="text-xs font-bold text-foreground mt-0.5">
                    {r.rewardTitle ?? `Reward #${r.rewardId.slice(0, 6)}`}
                  </h3>
                </div>
                <span className="mobile-badge mobile-badge-success text-[10px] font-mono font-bold">
                  -{r.pointsSpent} Poin
                </span>
              </div>

              <div className="bg-muted/50 p-2.5 rounded-xl border border-border flex items-center justify-between text-xs">
                <span className="text-muted-foreground text-[11px]">Kode Voucher:</span>
                <span className="font-mono font-bold text-foreground tracking-wider">
                  {r.voucherCode}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] font-medium pt-0.5">
                {r.status === 'COMPLETED' ? (
                  <span className="text-primary flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selesai Ditukarkan
                  </span>
                ) : r.status === 'CANCELLED' ? (
                  <span className="text-destructive flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Dibatalkan (Poin Dikembalikan)
                  </span>
                ) : (
                  <span className="text-amber-600 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Menunggu Verifikasi Kasir
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
