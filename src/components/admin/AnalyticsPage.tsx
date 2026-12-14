'use client';

import React, { useState } from 'react';
import {
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Scale,
} from 'lucide-react';
import { useAdmin } from './AdminContext';

export const AnalyticsPage: React.FC = () => {
  const { kpis, machines, dashboardData, analyticsData } = useAdmin();
  const [metricType, setMetricType] = useState<'units' | 'kg'>('units');

  const petStats = analyticsData?.materialStats.find((s) => s.materialType === 'PET');
  const aluStats = analyticsData?.materialStats.find((s) => s.materialType === 'ALUMINUM');
  const cupStats = analyticsData?.materialStats.find((s) => s.materialType === 'CUP');

  const totalPetUnits = petStats?.units ?? kpis.totalPetUnits;
  const totalPetKg = petStats?.kg ?? kpis.totalPetKg;
  const totalAluUnits = aluStats?.units ?? kpis.totalAluUnits;
  const totalAluKg = aluStats?.kg ?? kpis.totalAluKg;
  const totalCupUnits = cupStats?.units ?? (dashboardData?.totalCupUnits ?? 0);
  const totalCupKg = cupStats?.kg ?? (dashboardData?.totalCupKg ?? 0);
  const totalWeightKg = totalPetKg + totalAluKg + totalCupKg;

  const trend = dashboardData?.trend14Days ?? [];
  const maxVal = Math.max(
    1,
    ...trend.map((d) =>
      metricType === 'units' ? d.acceptedCount + d.rejectedCount : d.weightKg
    )
  );

  const rejections = analyticsData?.rejectionBreakdown ?? [];
  const totalRejections = rejections.reduce((s, r) => s + r.count, 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analitik Material &amp; Akurasi Multi-Modal
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Statistik akumulasi fisik terukur (PET, Aluminium, Cup), akurasi AI Vision, dan rincian penolakan sensor.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1 text-xs font-medium dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMetricType('units')}
              className={`rounded-md px-3 py-1.5 transition ${
                metricType === 'units'
                  ? 'bg-[#0472A2] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Jumlah Unit
            </button>
            <button
              type="button"
              onClick={() => setMetricType('kg')}
              className={`rounded-md px-3 py-1.5 transition ${
                metricType === 'kg'
                  ? 'bg-[#0472A2] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Berat Massa (kg)
            </button>
          </div>
        </div>
      </div>

      {/* 4 Analytical KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Botol PET
            </span>
            <span className="rounded-md bg-[#E6F5F8] p-1.5 text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {totalPetUnits.toLocaleString('id-ID')}{' '}
            <span className="text-xs font-normal text-slate-500">unit</span>
          </div>
          <p className="mt-1 text-xs font-medium text-[#0472A2] dark:text-[#72D98D]">
            {totalPetKg.toFixed(2)} kg terpilah
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kaleng Aluminium
            </span>
            <span className="rounded-md bg-[#EAF8F2] p-1.5 text-[#2E959F] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {totalAluUnits.toLocaleString('id-ID')}{' '}
            <span className="text-xs font-normal text-slate-500">unit</span>
          </div>
          <p className="mt-1 text-xs font-medium text-[#2E959F] dark:text-[#72D98D]">
            {totalAluKg.toFixed(2)} kg terpilah
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Plastik Cup
            </span>
            <span className="rounded-md bg-amber-50 p-1.5 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <Scale className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {totalCupUnits.toLocaleString('id-ID')}{' '}
            <span className="text-xs font-normal text-slate-500">unit</span>
          </div>
          <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
            {totalCupKg.toFixed(2)} kg terpilah
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Rata-rata Confidence AI
            </span>
            <span className="rounded-md bg-[#E6F5F8] p-1.5 text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#0472A2] dark:text-[#72D98D]">
            {analyticsData?.cvAccuracyPct ?? 0}%
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Kemurnian bersih: {kpis.cleanRecyclingRatePct}%
          </p>
        </div>
      </div>

      {/* 14-Day Accumulation Trend Chart + Machine Contribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tren Akumulasi 14 Hari Terakhir
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Volume setoran harian tervalidasi dari database Supabase.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="h-2.5 w-2.5 rounded bg-[#0472A2]" />
                Diterima
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <span className="h-2.5 w-2.5 rounded bg-rose-400" />
                Ditolak
              </span>
            </div>
          </div>

          <div className="mt-6 flex h-60 items-end justify-between gap-2 pt-6">
            {trend.map((point) => {
              const acceptedHeight =
                metricType === 'units'
                  ? Math.round((point.acceptedCount / maxVal) * 100)
                  : Math.round((point.weightKg / maxVal) * 100);
              const rejectedHeight =
                metricType === 'units' ? Math.round((point.rejectedCount / maxVal) * 100) : 0;
              const shortLabel = new Date(point.date).getUTCDate();

              return (
                <div
                  key={point.date}
                  className="group relative flex flex-1 flex-col items-center h-full justify-end"
                >
                  <div className="absolute -top-12 z-20 hidden -translate-x-1/2 rounded bg-slate-900 px-2.5 py-1 text-[11px] text-white shadow-lg group-hover:block whitespace-nowrap dark:bg-slate-800">
                    <span className="font-semibold">{point.date}:</span>{' '}
                    {metricType === 'units'
                      ? `${point.acceptedCount} diterima · ${point.rejectedCount} ditolak`
                      : `${point.weightKg.toFixed(2)} kg`}
                  </div>

                  <div className="w-full max-w-[28px] flex flex-col items-stretch justify-end h-full">
                    <div
                      className="w-full rounded-t bg-rose-400 transition-all duration-300"
                      style={{ height: `${rejectedHeight}%` }}
                    />
                    <div
                      className="w-full bg-[#0472A2] transition-all duration-300 group-hover:bg-[#2E959F]"
                      style={{ height: `${acceptedHeight}%` }}
                    />
                  </div>

                  <span className="mt-2 text-[10px] text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200">
                    {shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Kontribusi per Node Mesin
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total massa terpilah dari setiap unit RVM terdaftar.
          </p>

          <div className="mt-5 space-y-4">
            {machines.map((machine) => {
              const machineWeight = Number(
                (machine.petKg + machine.aluKg + (machine.cupKg ?? 0)).toFixed(2)
              );
              const pctOfTotal =
                totalWeightKg > 0 ? Math.min(100, Math.round((machineWeight / totalWeightKg) * 100)) : 0;

              return (
                <div key={machine.id}>
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {machine.machineCode ?? machine.id}
                      </span>{' '}
                      <span className="text-slate-500">· {machine.name}</span>
                    </div>
                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                      {machineWeight} kg ({pctOfTotal}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-[#50B799] to-[#0472A2] transition-all"
                      style={{ width: `${pctOfTotal}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sensor Rejection Breakdown & Measured Physical Totals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Rincian Penolakan Sensor Multi-Modal
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Agregat alasan penolakan aktual yang tercatat di database.
              </p>
            </div>
            <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {totalRejections} Ditolak
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 px-3">Alasan Penolakan</th>
                  <th className="py-2.5 px-3">Jumlah</th>
                  <th className="py-2.5 px-3 text-right">Proporsi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {rejections.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-slate-500">
                      Belum ada transaksi ditolak tercatat.
                    </td>
                  </tr>
                ) : (
                  rejections.map((item) => {
                    const pct =
                      totalRejections > 0
                        ? ((item.count / totalRejections) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <tr key={item.reason}>
                        <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                          {item.reason}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-medium">{item.count} unit</td>
                        <td className="py-2.5 px-3 text-right font-mono text-[#0472A2] dark:text-[#72D98D]">
                          {pct}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Ringkasan Audit Fisik Terukur
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sesuai prinsip YAGNI V1: hanya menampilkan massa &amp; unit fisik tervalidasi sensor tanpa estimasi karbon semu.
          </p>

          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="rounded-lg bg-[#EAF8F2] p-2 text-[#2E959F] dark:bg-[#0B2A38] dark:text-[#72D98D]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="font-mono text-base font-bold text-slate-900 dark:text-white">
                  {totalWeightKg.toFixed(3)} kg
                </div>
                <div className="text-xs text-slate-500">
                  Total massa bersih 3 kategori material (PET + Aluminium + Cup)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="rounded-lg bg-[#E6F5F8] p-2 text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <div className="font-mono text-base font-bold text-slate-900 dark:text-white">
                  SLA &le; 8s · Deviasi &le; 5%
                </div>
                <div className="text-xs text-slate-500">
                  Standar audit siklus mesin dan selisih timbang fisik batch
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
