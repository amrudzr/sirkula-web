'use client';

import React, { useState } from 'react';
import {
  Truck,
  CalendarPlus,
  Package,
  MapPin,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Scale,
  X,
} from 'lucide-react';
import type { BatchStatus, MaterialBatch } from '@/lib/sirkula/types';
import { useAdmin } from './AdminContext';

export const CollectionPage: React.FC = () => {
  const { machines, priorityMachines, batches, createBatch, updateBatch } = useAdmin();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<MaterialBatch | null>(null);

  const [selectedMachineId, setSelectedMachineId] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState<'PET' | 'ALUMINUM' | 'CUP'>('PET');
  const [destinationPartner, setDestinationPartner] = useState('Bank Sampah Induk Surakarta');
  const [notes, setNotes] = useState('Kemasan terpilah bersih siap kirim baler daur ulang');

  // Verify/Update Batch Modal State
  const [editStatus, setEditStatus] = useState<BatchStatus>('SEALED');
  const [editPhysicalWeightG, setEditPhysicalWeightG] = useState<string>('');
  const [editPartner, setEditPartner] = useState<string>('');
  const [editNotes, setEditNotes] = useState<string>('');

  const totalReadyPetKg = machines.reduce((acc, m) => acc + m.petKg, 0);
  const totalReadyAluKg = machines.reduce((acc, m) => acc + m.aluKg, 0);
  const deliveredBatchesCount = batches.filter((b) => b.status === 'DELIVERED').length;

  const openCreateModal = (machineId?: string) => {
    setSelectedMachineId(machineId || machines[0]?.id || '');
    setModalOpen(true);
  };

  const openEditModal = (batch: MaterialBatch) => {
    setEditingBatch(batch);
    setEditStatus(batch.status === 'OPEN' ? 'SEALED' : batch.status);
    setEditPhysicalWeightG(
      batch.physicalWeightG !== null && batch.physicalWeightG !== undefined
        ? String(batch.physicalWeightG)
        : String(batch.machineTotalWeightG ?? 0)
    );
    setEditPartner(
      batch.destinationPartner && batch.destinationPartner !== 'Belum ditentukan'
        ? batch.destinationPartner
        : 'Bank Sampah Induk Surakarta'
    );
    setEditNotes(batch.notes ?? '');
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const machineId = selectedMachineId || machines[0]?.id;
    if (!machineId) return;

    await createBatch({
      machineId,
      materialType: selectedMaterial,
      destinationPartner,
      notes,
    });
    setModalOpen(false);
  };

  const handleUpdateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBatch) return;

    const parsedWeight = Number.parseFloat(editPhysicalWeightG);
    await updateBatch(editingBatch.id, {
      status: editStatus,
      physicalWeightG: Number.isFinite(parsedWeight) && parsedWeight >= 0 ? parsedWeight : undefined,
      destinationPartner: editPartner.trim() || undefined,
      notes: editNotes.trim() || undefined,
    });
    setEditingBatch(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pengumpulan &amp; Keterlacakan Logistik
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Penjadwalan pengosongan wadah mesin, verifikasi timbangan fisik (&le; 5%), dan rantai pasok ke mitra daur ulang.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal()}
          className="flex items-center gap-1.5 rounded-lg bg-[#0472A2] px-4 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#004DA1]"
        >
          <CalendarPlus className="h-4 w-4" />
          <span>Jadwalkan Pengangkutan</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Wadah Perlu Angkut
            </span>
            <span className="rounded-md bg-amber-50 p-1.5 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
            {priorityMachines.length}{' '}
            <span className="text-xs font-normal text-slate-500">Unit</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Kapasitas terisi &ge; 60%</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Siap Angkut (PET)
            </span>
            <span className="rounded-md bg-[#E6F5F8] p-1.5 text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#0472A2] dark:text-[#72D98D]">
            {totalReadyPetKg.toFixed(2)}{' '}
            <span className="text-xs font-normal text-slate-500">kg</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Botol plastik bersih terpilah</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Siap Angkut (Aluminium)
            </span>
            <span className="rounded-md bg-[#EAF8F2] p-1.5 text-[#2E959F] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[#2E959F] dark:text-[#72D98D]">
            {totalReadyAluKg.toFixed(2)}{' '}
            <span className="text-xs font-normal text-slate-500">kg</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Kaleng siap press baler</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Batch Tersalurkan
            </span>
            <span className="rounded-md bg-[#E6F5F8] p-1.5 text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
              <Truck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {batches.length} <span className="text-xs font-normal text-slate-500">Batch</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {deliveredBatchesCount} terverifikasi timbangan mitra
          </p>
        </div>
      </div>

      {/* Priority Pickup Queue */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Antrean Prioritas Pengosongan Wadah
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Unit RVM dengan kapasitas wadah &ge; 60% yang perlu dijadwalkan pengangkutannya.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {priorityMachines.length === 0 ? (
            <div className="col-span-2 py-8 text-center text-xs text-slate-500">
              Semua wadah mesin dalam kondisi aman (&lt;60% kapasitas).
            </div>
          ) : (
            priorityMachines.map((machine) => {
              const petPct = Math.round((machine.petCount / machine.petCap) * 100);
              const aluPct = Math.round((machine.aluCount / machine.aluCap) * 100);
              const cupPct = Math.round(((machine.cupCount ?? 0) / (machine.cupCap ?? 80)) * 100);

              return (
                <div
                  key={machine.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/30 p-4 transition dark:border-amber-900/40 dark:bg-amber-950/20"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {machine.machineCode ?? machine.id}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          Prioritas Tinggi
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                        {machine.name}
                      </h3>
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3 w-3" />
                        {machine.zone}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCreateModal(machine.id)}
                      className="rounded-lg bg-[#0472A2] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#004DA1]"
                    >
                      Tugaskan Pengosongan
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg border border-amber-200/60 bg-white/70 p-2.5 dark:border-amber-900/30 dark:bg-slate-900/70">
                      <div className="text-slate-500">PET ({petPct}%)</div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-[#0472A2] dark:text-[#72D98D]">
                        {machine.petCount} unit
                      </div>
                    </div>

                    <div className="rounded-lg border border-amber-200/60 bg-white/70 p-2.5 dark:border-amber-900/30 dark:bg-slate-900/70">
                      <div className="text-slate-500">Alu ({aluPct}%)</div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-[#2E959F] dark:text-[#50B799]">
                        {machine.aluCount} unit
                      </div>
                    </div>

                    <div className="rounded-lg border border-amber-200/60 bg-white/70 p-2.5 dark:border-amber-900/30 dark:bg-slate-900/70">
                      <div className="text-slate-500">Cup ({cupPct}%)</div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                        {machine.cupCount ?? 0} unit
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Batch Traceability Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-5 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Riwayat Batch Penyaluran Material
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Klik <strong>Audit Berat &amp; Status</strong> untuk menginput <code>physical_weight_g</code> dan memverifikasi deviasi &le; 5%.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">ID Batch &amp; Jadwal</th>
                <th className="px-5 py-3">Mesin Sumber</th>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3">Berat Mesin vs Fisik</th>
                <th className="px-5 py-3">Mitra Penerima</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {batches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    Belum ada batch tercatat. Batch OPEN terbentuk otomatis saat transaksi masuk atau dijadwalkan di sini.
                  </td>
                </tr>
              ) : (
                batches.map((batch) => (
                  <tr
                    key={batch.id}
                    className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-3.5 font-mono">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {batch.batchCode ?? batch.id}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(batch.createdAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {batch.sourceMachineName}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      {batch.material === 'PET' ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F5F8] px-2 py-0.5 font-medium text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
                          Plastik PET
                        </span>
                      ) : batch.material === 'CUP' ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                          Plastik Cup
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#EAF8F2] px-2 py-0.5 font-medium text-[#2E959F] dark:bg-[#0B2A38] dark:text-[#50B799]">
                          Kaleng Aluminium
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 font-mono font-medium text-slate-900 dark:text-white">
                      <div>
                        Mesin: {batch.machineTotalWeightG ?? 0}g ({batch.containerCount} unit)
                      </div>
                      {batch.physicalWeightG !== null && batch.physicalWeightG !== undefined && (
                        <div className={`text-[10px] ${batch.isAnomaly ? 'text-rose-600 font-bold' : 'text-emerald-600'}`}>
                          Fisik: {batch.physicalWeightG}g (selisih {batch.weightDiffPct?.toFixed(2) ?? 0}%)
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                      {batch.destinationPartner}
                    </td>

                    <td className="px-5 py-3.5">
                      {batch.status === 'DELIVERED' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F8] px-2.5 py-1 text-[11px] font-semibold text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]">
                          <CheckCircle2 className="h-3 w-3" />
                          Tersampaikan
                        </span>
                      )}
                      {batch.status === 'OPEN' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          OPEN
                        </span>
                      )}
                      {batch.status === 'SEALED' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                          <Clock className="h-3 w-3" />
                          Disegel
                        </span>
                      )}
                      {batch.status === 'IN_TRANSIT' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                          <Truck className="h-3 w-3" />
                          Dikirim
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(batch)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Scale className="h-3 w-3" />
                        Audit Berat &amp; Status
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Batch Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-[#0472A2] dark:text-[#72D98D]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Jadwalkan Pengangkutan Wadah
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Pilih Mesin Sumber
                </label>
                <select
                  value={selectedMachineId}
                  onChange={(e) => setSelectedMachineId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-medium text-slate-900 focus:border-[#0472A2] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.machineCode ?? m.id} - {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Kategori Material yang Diambil
                </label>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  {(['PET', 'ALUMINUM', 'CUP'] as const).map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => setSelectedMaterial(mat)}
                      className={`rounded-lg border p-2.5 text-center font-medium transition ${
                        selectedMaterial === mat
                          ? 'border-[#0472A2] bg-[#E6F5F8] text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]'
                          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {mat === 'PET' ? 'Botol PET' : mat === 'ALUMINUM' ? 'Kaleng Alu' : 'Plastik Cup'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Mitra Industri Penerima
                </label>
                <input
                  type="text"
                  value={destinationPartner}
                  onChange={(e) => setDestinationPartner(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-medium text-slate-900 focus:border-[#0472A2] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Catatan Pengiriman / Segel Fisik
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 focus:border-[#0472A2] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0472A2] px-4 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#004DA1]"
                >
                  Simpan Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Physical Weight & Status Modal */}
      {editingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-[#0472A2] dark:text-[#72D98D]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Audit Berat Fisik — {editingBatch.batchCode ?? editingBatch.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingBatch(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateBatch} className="mt-4 space-y-4 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 font-mono text-[11px] dark:bg-slate-800">
                Berat tercatat sensor mesin: <strong>{editingBatch.machineTotalWeightG ?? 0} g</strong> ({editingBatch.containerCount} unit)
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Status Siklus Batch
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as BatchStatus)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="SEALED">SEALED (Disegel)</option>
                  <option value="IN_TRANSIT">IN_TRANSIT (Dalam Perjalanan)</option>
                  <option value="DELIVERED">DELIVERED (Tersampaikan)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Berat Timbangan Fisik (gram) — batas deviasi &le; 5%
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={editPhysicalWeightG}
                  onChange={(e) => setEditPhysicalWeightG(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Mitra Penerima
                </label>
                <input
                  type="text"
                  value={editPartner}
                  onChange={(e) => setEditPartner(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Catatan Audit
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBatch(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0472A2] px-4 py-2 text-xs font-semibold text-white shadow hover:bg-[#004DA1]"
                >
                  Simpan Verifikasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
