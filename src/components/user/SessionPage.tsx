'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { DepositSessionDto, MachineDto, MaterialCategory, TransactionSummaryDto } from '@/types';
import type { SessionStep } from '@/lib/sirkula/types';
import {
  completeSessionApi,
  fetchPublicMachineById,
  fetchSessionDetailApi,
} from '@/lib/sirkula/api';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Loader2,
  Cpu,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  LogOut,
} from 'lucide-react';

interface BroadcastStagePayload {
  step?: SessionStep;
  material?: MaterialCategory;
  weightG?: number;
  confidence?: number;
  pointsAwarded?: number;
  rejectReason?: string;
}

export const SessionPage: React.FC = () => {
  const params = useParams<{ id: string }>();
  const sessionId = params?.id ?? '';
  const router = useRouter();

  const [session, setSession] = useState<DepositSessionDto | null>(null);
  const [machine, setMachine] = useState<MachineDto | null>(null);
  const [transactions, setTransactions] = useState<TransactionSummaryDto[]>([]);
  const [totalSessionPoints, setTotalSessionPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live 5-stage indicator driven by Supabase Realtime Broadcast (`session:<id>`)
  const [step, setStep] = useState<SessionStep>('WAITING_INSERT');
  const [liveMaterial, setLiveMaterial] = useState<MaterialCategory>('PET');
  const [liveWeightG, setLiveWeightG] = useState<number>(0);
  const [liveConfidence, setLiveConfidence] = useState<number>(0);

  const loadSession = useCallback(async () => {
    if (!sessionId) return;
    try {
      const data = await fetchSessionDetailApi(sessionId, { toast: false });
      setSession(data.session);
      setTransactions(data.transactions);
      setTotalSessionPoints(data.totalSessionPoints);

      if (!machine && data.session.machineId) {
        const m = await fetchPublicMachineById(data.session.machineId, { toast: false }).catch(
          () => null
        );
        if (m) setMachine(m);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat sesi setor.');
    } finally {
      setLoading(false);
    }
  }, [sessionId, machine]);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    fetchSessionDetailApi(sessionId)
      .then(async (data) => {
        if (cancelled) return;
        setSession(data.session);
        setTransactions(data.transactions);
        setTotalSessionPoints(data.totalSessionPoints);

        if (data.session.machineId) {
          const m = await fetchPublicMachineById(data.session.machineId).catch(() => null);
          if (!cancelled && m) setMachine(m);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat sesi setor.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  // Fallback polling while session is ACTIVE (SLA <= 10s even if WSS blocked)
  useEffect(() => {
    if (!sessionId || session?.status !== 'ACTIVE') return;
    const interval = setInterval(() => {
      void loadSession();
    }, 3000);
    return () => clearInterval(interval);
  }, [sessionId, session?.status, loadSession]);

  // Supabase Realtime: Broadcast 5-stage + Postgres Changes on deposit_sessions & transactions
  useEffect(() => {
    if (!sessionId) return;
    const supabase = createBrowserSupabaseClient();

    const channel = supabase
      .channel(`session:${sessionId}`)
      .on('broadcast', { event: 'stage' }, ({ payload }: { payload: BroadcastStagePayload }) => {
        if (payload?.step) setStep(payload.step);
        if (payload?.material) setLiveMaterial(payload.material);
        if (typeof payload?.weightG === 'number') setLiveWeightG(payload.weightG);
        if (typeof payload?.confidence === 'number') setLiveConfidence(payload.confidence);
        if (payload?.step === 'COMPLETED' || payload?.step === 'REJECTED') {
          void loadSession();
        }
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'deposit_sessions',
          filter: `id=eq.${sessionId}`,
        },
        () => {
          void loadSession();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'transactions',
          filter: `session_id=eq.${sessionId}`,
        },
        () => {
          setStep('WAITING_INSERT');
          void loadSession();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sessionId, loadSession]);

  const handleCompleteSession = async () => {
    if (!sessionId || completing) return;
    setCompleting(true);
    setErrorMsg(null);
    try {
      const updated = await completeSessionApi(sessionId);
      setSession(updated);
      await loadSession();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menutup sesi.');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="mobile-card p-6 text-center text-xs text-muted-foreground">
          Menghubungkan ke sesi mesin RVM...
        </div>
      </div>
    );
  }

  if (errorMsg && !session) {
    return (
      <div className="p-4 space-y-3">
        <div className="mobile-card p-6 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-xs text-destructive">{errorMsg}</p>
          <Link href="/app/scan" className="mobile-btn-primary px-4 py-2 rounded-xl text-xs font-bold inline-block">
            Kembali ke Scanner
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = session?.status === 'COMPLETED' || session?.status === 'EXPIRED';
  const latestTx = transactions[transactions.length - 1] ?? null;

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
        <div>
          <h1 className="text-base font-bold text-foreground">Sesi Setor RVM</h1>
          <span className="text-[10px] text-muted-foreground font-mono">
            {sessionId ? `SES-${sessionId.slice(0, 8).toUpperCase()}` : '-'}
          </span>
        </div>
      </div>

      {/* Machine Status Card */}
      <div className="mobile-card p-4 space-y-1">
        <div className="flex items-center justify-between">
          <span
            className={`mobile-badge text-[10px] font-mono ${
              isClosed ? 'bg-muted text-muted-foreground' : 'mobile-badge-success'
            }`}
          >
            {isClosed ? `SESI ${session?.status}` : 'SESI TERHUBUNG (AKTIF)'}
          </span>
          <span className="text-[11px] text-muted-foreground font-mono">
            {machine?.machineCode ?? session?.machineId.slice(0, 8)}
          </span>
        </div>
        <h2 className="text-sm font-bold text-foreground">
          {machine?.name ?? 'Unit Smart RVM SIRKULA'}
        </h2>
        <p className="text-xs text-muted-foreground">{machine?.zone ?? 'Kampus UNS'}</p>
      </div>

      {/* Session Live Counter */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="mobile-card p-3.5 text-center">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
            Total Item Sesi
          </span>
          <span className="text-2xl font-black font-mono text-foreground">
            {transactions.length}
          </span>
        </div>
        <div className="mobile-card p-3.5 text-center">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
            Poin Terkumpul
          </span>
          <span className="text-2xl font-black font-mono text-primary">
            +{totalSessionPoints}
          </span>
        </div>
      </div>

      {/* Main Stage Card */}
      <div className="mobile-card p-5 text-center space-y-4">
        {isClosed ? (
          <div className="space-y-3 py-2">
            <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto border border-primary/20">
              <CheckCircle2 className="w-8 h-8 text-primary" />
            </div>
            <div>
              <span className="mobile-badge mobile-badge-success text-[10px] uppercase font-bold">
                Sesi Selesai ({session?.closedReason ?? 'COMPLETED'})
              </span>
              <h2 className="text-2xl font-black font-mono text-foreground mt-1">
                +{totalSessionPoints} Poin
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {transactions.length} kemasan tercatat dalam sesi ini. Pintu mesin telah dikunci kembali.
              </p>
            </div>
            <div className="flex gap-2 pt-1">
              <Link
                href="/app/riwayat"
                className="flex-1 mobile-btn-secondary py-3 rounded-xl text-xs font-bold text-center"
              >
                Riwayat
              </Link>
              <Link
                href="/app"
                className="flex-1 mobile-btn-primary py-3 rounded-xl text-xs font-bold text-center"
              >
                Beranda
              </Link>
            </div>
          </div>
        ) : step === 'WAITING_INSERT' ? (
          <div className="space-y-3 py-4">
            <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto border border-primary/20 animate-pulse">
              <Cpu className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Menunggu Kemasan Dimasukkan</h3>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto mt-1">
                Pintu RVM terbuka. Masukkan botol PET, kaleng aluminium, atau plastik cup kosong ke lubang RVM.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-3">
            <div className="w-14 h-14 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto border border-primary/20">
              <Loader2 className="w-7 h-7 animate-spin text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {step === 'OBJECT_DETECTED' && 'Objek Terdeteksi di Ruang Inspeksi'}
                {step === 'AI_INSPECTING' && 'AI Memeriksa Visual Kemasan...'}
                {step === 'WEIGHT_MEASURING' && 'Sensor Load Cell Membaca Berat...'}
                {step === 'VALIDATING' && 'Memvalidasi Multi-Modal...'}
                {step === 'SORTING_ACTUATING' && 'Servo Diverter Mengarahkan Wadah...'}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Memproses verifikasi otomatis...</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-left bg-muted/50 p-3 rounded-xl border border-border text-xs">
              <div>
                <span className="text-[10px] text-muted-foreground block font-medium">
                  Prediksi AI (Vision)
                </span>
                <strong className="text-foreground font-mono">
                  {liveConfidence > 0
                    ? `${liveMaterial} (${Math.round(liveConfidence * 100)}%)`
                    : 'Scanning...'}
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground block font-medium">
                  Sensor HX711
                </span>
                <strong className="text-foreground font-mono">
                  {liveWeightG > 0 ? `${liveWeightG.toFixed(1)}g` : 'Menimbang...'}
                </strong>
              </div>
            </div>
          </div>
        )}

        {!isClosed && (
          <button
            type="button"
            onClick={handleCompleteSession}
            disabled={completing}
            className="w-full mobile-btn-primary py-3 rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {completing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            <span>{completing ? 'Menutup Sesi...' : 'Selesai Setor & Tutup Pintu'}</span>
          </button>
        )}

        {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}
      </div>

      {/* Multi-item list recorded in this session */}
      <div className="mobile-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-primary" /> Daftar Kemasan Sesi Ini
          </span>
          {latestTx && (
            <Link
              href={`/app/transaction/${latestTx.id}`}
              className="text-[11px] font-semibold text-primary flex items-center gap-0.5"
            >
              Terbaru <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>

        {transactions.length === 0 ? (
          <p className="text-[11px] text-muted-foreground">
            Belum ada kemasan masuk pada sesi ini. Setiap item yang dipilah akan tampil real-time di sini.
          </p>
        ) : (
          <div className="space-y-2">
            {transactions.map((tx) => (
              <Link
                key={tx.id}
                href={`/app/transaction/${tx.id}`}
                className="flex items-center justify-between p-2.5 rounded-xl bg-muted/40 border border-border text-xs hover:border-primary/40 transition"
              >
                <div className="flex items-center gap-2.5">
                  {tx.status === 'ACCEPTED' ? (
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-destructive shrink-0" />
                  )}
                  <div>
                    <span className="font-bold text-foreground block">{tx.materialType}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {tx.transactionCode} · {tx.weightGrams}g
                    </span>
                  </div>
                </div>
                <span
                  className={`font-mono font-bold ${
                    tx.pointsAwarded > 0 ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {tx.pointsAwarded > 0 ? `+${tx.pointsAwarded} Poin` : '0 Poin'}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
