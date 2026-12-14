'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { useAdmin } from './AdminContext';
import { AnomalyStatus } from '@/lib/sirkula/types';

export const AnomaliesPage: React.FC = () => {
  const { anomalies, resolveAnomaly } = useAdmin();
  const [filterTab, setFilterTab] = useState<'all' | 'open' | 'resolved'>('all');

  const filteredAnomalies = anomalies.filter((a) => {
    if (filterTab === 'open') return a.status === 'PENDING' || a.status === 'INVESTIGATING';
    if (filterTab === 'resolved') return a.status === 'RESOLVED';
    return true;
  });

  const totalCount = anomalies.length;
  const openCount = anomalies.filter((a) => a.status !== 'RESOLVED').length;
  const resolvedCount = anomalies.filter((a) => a.status === 'RESOLVED').length;

  const handleStatusChange = (id: string, newStatus: AnomalyStatus) => {
    resolveAnomaly(id, newStatus);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Deteksi Anomali &amp; Anti-Fraud
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Log mitigasi manipulasi penyetoran, deteksi cairan berlebih, proteksi ledger reward, dan keandalan sistem.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              filterTab === 'all'
                ? 'bg-[#0472A2] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Semua ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('open')}
            className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              filterTab === 'open'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400'
            }`}
          >
            <AlertTriangle className="h-3 w-3" />
            Perlu Tindakan ({openCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('resolved')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
              filterTab === 'resolved'
                ? 'bg-[#0472A2] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Selesai Ditangani ({resolvedCount})
          </button>
        </div>
      </div>

      {/* 3 Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Kejadian Terdeteksi
            </span>
            <span className="rounded-md bg-slate-100 p-1.5 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              <ShieldAlert className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {totalCount} <span className="text-xs font-normal text-slate-500">Insiden</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Tercatat secara atomik di log sensor</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Butuh Tindakan Segera
            </span>
            <span className="rounded-md bg-amber-50 p-1.5 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
            {openCount} <span className="text-xs font-normal text-slate-500">Menunggu</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Pemeriksaan fisik atau pembersihan bin</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Berhasil Dimitiagasi
            </span>
            <span className="rounded-md bg-[#E6F5F8] p-1.5 text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#0472A2] dark:text-[#72D98D]">
            {resolvedCount} <span className="text-xs font-normal text-slate-500">Selesai</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">100% residu dialihkan ke pintu reject</p>
        </div>
      </div>

      {/* Anomaly Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-5 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Log Mitigasi Risiko &amp; Sensor Proteksi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Penyimpangan fisik dan anomali sinyal yang terdeteksi sebelum proses pencatatan poin dilakukan.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">ID &amp; Waktu</th>
                <th className="px-5 py-3">Tingkat</th>
                <th className="px-5 py-3">Jenis Anomali &amp; Deskripsi</th>
                <th className="px-5 py-3">Mesin Sumber</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Tindakan Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredAnomalies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-slate-500">
                    Tidak ada log anomali untuk filter yang dipilih.
                  </td>
                </tr>
              ) : (
                filteredAnomalies.map((anom) => {
                  return (
                    <tr
                      key={anom.id}
                      className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4 font-mono">
                        <div className="font-semibold text-slate-900 dark:text-white">{anom.code || anom.id}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(anom.occurredAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        {anom.severity === 'CRITICAL' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                            Kritis
                          </span>
                        )}
                        {anom.severity === 'HIGH' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                            Tinggi
                          </span>
                        )}
                        {anom.severity === 'MEDIUM' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                            Sedang
                          </span>
                        )}
                        {anom.severity === 'LOW' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Rendah
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 max-w-sm">
                        <div className="font-semibold text-slate-900 dark:text-white">{anom.type}</div>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                          {anom.description}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {anom.machineName}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">{anom.machineId}</div>
                      </td>

                      <td className="px-5 py-4">
                        {anom.status === 'RESOLVED' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F8] px-2.5 py-1 text-[11px] font-semibold text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
                            <CheckCircle2 className="h-3 w-3" />
                            RESOLVED
                          </span>
                        )}
                        {anom.status === 'INVESTIGATING' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                            <Clock className="h-3 w-3" />
                            INVESTIGATING
                          </span>
                        )}
                        {anom.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                            <AlertTriangle className="h-3 w-3" />
                            PENDING
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {anom.status !== 'RESOLVED' ? (
                            <>
                              {anom.status === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(anom.id, 'INVESTIGATING')}
                                  className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                                >
                                  Investigasi
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleStatusChange(anom.id, 'RESOLVED')}
                                className="rounded-md bg-[#0472A2] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#004DA1]"
                              >
                                Tandai Selesai
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(anom.id, 'PENDING')}
                              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                              Buka Kembali
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
