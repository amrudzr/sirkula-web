'use client';

import React, { useState } from 'react';
import {
  Save,
  Sliders,
  TrendingUp,
  CheckCircle2,
  Plus,
  Pencil,
  X,
  TicketCheck,
  XCircle,
  Clock,
} from 'lucide-react';
import type { RewardCategory } from '@/types';
import type { RewardItem } from '@/lib/sirkula/types';
import { useAdmin } from './AdminContext';

export const RewardsPage: React.FC = () => {
  const {
    rewardRules,
    rewardItems,
    adminRedemptions,
    updateRewardRulePrice,
    saveAllRewardRules,
    toggleRewardRule,
    createReward,
    updateReward,
    updateRedemptionStatus,
  } = useAdmin();

  const [rewardModalOpen, setRewardModalOpen] = useState(false);
  const [editingReward, setEditingReward] = useState<RewardItem | null>(null);
  const [rwTitle, setRwTitle] = useState('');
  const [rwDescription, setRwDescription] = useState('');
  const [rwCategory, setRwCategory] = useState<RewardCategory>('Voucher');
  const [rwPointsCost, setRwPointsCost] = useState<number>(50);
  const [rwStock, setRwStock] = useState<number>(20);
  const [rwIsActive, setRwIsActive] = useState<boolean>(true);
  const [redemptionFilter, setRedemptionFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED' | 'CANCELLED'>('ALL');

  const openCreateRewardModal = () => {
    setEditingReward(null);
    setRwTitle('');
    setRwDescription('');
    setRwCategory('Voucher');
    setRwPointsCost(50);
    setRwStock(20);
    setRwIsActive(true);
    setRewardModalOpen(true);
  };

  const openEditRewardModal = (item: RewardItem) => {
    setEditingReward(item);
    setRwTitle(item.title);
    setRwDescription(item.description);
    setRwCategory(item.category);
    setRwPointsCost(item.pointsRequired);
    setRwStock(item.stock);
    setRwIsActive(item.isAvailable || item.stock === 0);
    setRewardModalOpen(true);
  };

  const handleSubmitReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingReward) {
      await updateReward(editingReward.id, {
        title: rwTitle.trim(),
        description: rwDescription.trim(),
        category: rwCategory,
        pointsCost: Math.max(1, rwPointsCost),
        stock: Math.max(0, rwStock),
        isActive: rwIsActive,
      });
    } else {
      await createReward({
        title: rwTitle.trim(),
        description: rwDescription.trim(),
        category: rwCategory,
        pointsCost: Math.max(1, rwPointsCost),
        stock: Math.max(0, rwStock),
        isActive: rwIsActive,
      });
    }
    setRewardModalOpen(false);
  };

  const filteredRedemptions = adminRedemptions.filter((r) =>
    redemptionFilter === 'ALL' ? true : r.status === redemptionFilter
  );

  const [editableRules, setEditableRules] = useState<{
    [id: string]: { price: number; points: number };
  }>({});

  const [simPetUnits, setSimPetUnits] = useState<number>(6000);
  const [simAluUnits, setSimAluUnits] = useState<number>(3200);
  const [simOpsCost, setSimOpsCost] = useState<number>(350000);
  const [simCsrSupport, setSimCsrSupport] = useState<number>(500000);

  const petRule = rewardRules.find((r) => r.material === 'PET');
  const aluRule = rewardRules.find((r) => r.material === 'ALUMINUM');
  const petPricePerKg = (petRule ? editableRules[petRule.id]?.price : undefined) ?? 3800;
  const aluPricePerKg = (aluRule ? editableRules[aluRule.id]?.price : undefined) ?? 14500;
  const petPointsPerUnit = (petRule ? editableRules[petRule.id]?.points : undefined) ?? 10;
  const aluPointsPerUnit = (aluRule ? editableRules[aluRule.id]?.points : undefined) ?? 20;
  const pointNominalValueRp = 10;

  const estPetKg = simPetUnits * 0.02;
  const estAluKg = simAluUnits * 0.015;

  const revenueScrapPet = estPetKg * petPricePerKg;
  const revenueScrapAlu = estAluKg * aluPricePerKg;
  const totalScrapRevenue = revenueScrapPet + revenueScrapAlu;

  const totalPointsIssued = simPetUnits * petPointsPerUnit + simAluUnits * aluPointsPerUnit;
  const totalUserRewardPayoutRp = totalPointsIssued * pointNominalValueRp;

  const totalRevenue = totalScrapRevenue + simCsrSupport;
  const totalCost = totalUserRewardPayoutRp + simOpsCost;
  const netOperatingMargin = totalRevenue - totalCost;
  const marginPercentage =
    totalRevenue > 0 ? Math.round((netOperatingMargin / totalRevenue) * 100) : 0;

  const handleSaveRule = (ruleId: string) => {
    const rule = rewardRules.find((r) => r.id === ruleId);
    const updated = editableRules[ruleId] ?? (rule
      ? { price: rule.estMarketPricePerKg, points: rule.pointsPerUnit }
      : undefined);
    if (updated) {
      void updateRewardRulePrice(ruleId, updated.price, updated.points);
    }
  };

  const handleSaveAll = () => {
    const items = rewardRules.map((rule) => {
      const updated = editableRules[rule.id] ?? {
        price: rule.estMarketPricePerKg,
        points: rule.pointsPerUnit,
      };
      return {
        id: rule.id,
        pointsPerUnit: updated.points,
        estMarketPricePerKg: updated.price,
      };
    });
    if (items.length > 0) {
      void saveAllRewardRules(items);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Manajemen Reward &amp; Valuasi Ekonomi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Konfigurasi rasio insentif pengguna, harga jual mitra daur ulang, dan kalkulator margin operasional mandiri.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          className="flex items-center gap-1.5 rounded-lg bg-[#0472A2] px-4 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#004DA1]"
        >
          <Save className="h-4 w-4" />
          <span>Simpan Konfigurasi</span>
        </button>
      </div>

      {/* Reward Rules Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-5 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Aturan Nilai Reward &amp; Kriteria Fisik Material
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ambang toleransi sensor load cell HX711 dan perolehan poin per jenis kemasan yang divalidasi.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Kategori Kemasan</th>
                <th className="px-5 py-3">Rentang Berat Valid</th>
                <th className="px-5 py-3">Harga Jual Mitra (/kg)</th>
                <th className="px-5 py-3">Reward Pengguna (/unit)</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {rewardRules.map((rule) => {
                const currentEdit = editableRules[rule.id] || {
                  price: rule.estMarketPricePerKg,
                  points: rule.pointsPerUnit,
                };

                return (
                  <tr
                    key={rule.id}
                    className="transition hover:bg-slate-50/50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => toggleRewardRule(rule.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                          rule.enabled
                            ? 'bg-[#E6F5F8] text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            rule.enabled ? 'bg-[#50B799]' : 'bg-slate-400'
                          }`}
                        />
                        {rule.enabled ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{rule.name}</div>
                      <div className="font-mono text-[10px] text-slate-400">{rule.material}</div>
                    </td>

                    <td className="px-5 py-4 font-mono text-slate-600 dark:text-slate-300">
                      {rule.minWeightG !== undefined && rule.maxWeightG !== undefined
                        ? `${rule.minWeightG}g – ${rule.maxWeightG}g`
                        : rule.material === 'PET'
                          ? '12g – 45g'
                          : rule.material === 'ALUMINUM'
                            ? '10g – 30g'
                            : rule.material === 'CUP'
                              ? '4g – 25g'
                              : '0g – 5000g'}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 font-mono">
                        <span className="text-slate-400">Rp</span>
                        <input
                          type="number"
                          value={currentEdit.price}
                          onChange={(e) =>
                            setEditableRules((prev) => ({
                              ...prev,
                              [rule.id]: {
                                ...currentEdit,
                                price: Math.max(0, parseInt(e.target.value) || 0),
                              },
                            }))
                          }
                          className="w-24 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#0472A2] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <span className="text-slate-400">/kg</span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 font-mono">
                        <input
                          type="number"
                          value={currentEdit.points}
                          onChange={(e) =>
                            setEditableRules((prev) => ({
                              ...prev,
                              [rule.id]: {
                                ...currentEdit,
                                points: Math.max(0, parseInt(e.target.value) || 0),
                              },
                            }))
                          }
                          className="w-20 rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-[#0472A2] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <span className="text-[#0472A2] font-semibold dark:text-[#72D98D]">
                          poin
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleSaveRule(rule.id)}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        Simpan Baris
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operational Margin Simulator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Sliders className="h-4 w-4 text-[#0472A2] dark:text-[#72D98D]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Simulator Margin Sirkularitas
            </h2>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Uji kelayakan unit ekonomi operasional bulanan berdasarkan target volume setoran.
          </p>

          <div className="mt-5 space-y-4 text-xs">
            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Target Setoran Botol PET (unit/bulan)
              </label>
              <input
                type="number"
                step="500"
                value={simPetUnits}
                onChange={(e) => setSimPetUnits(Math.max(0, parseInt(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2 font-mono text-xs font-semibold text-slate-900 focus:border-[#0472A2] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">~{estPetKg} kg massa terkumpul</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Target Setoran Kaleng Aluminium (unit/bulan)
              </label>
              <input
                type="number"
                step="500"
                value={simAluUnits}
                onChange={(e) => setSimAluUnits(Math.max(0, parseInt(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2 font-mono text-xs font-semibold text-slate-900 focus:border-[#0472A2] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">~{estAluKg} kg massa terkumpul</span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Biaya Operasional &amp; Listrik Mesin (Rp/bulan)
              </label>
              <input
                type="number"
                step="50000"
                value={simOpsCost}
                onChange={(e) => setSimOpsCost(Math.max(0, parseInt(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2 font-mono text-xs font-semibold text-slate-900 focus:border-[#0472A2] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">
                Daya listrik ~120W per unit + kuota IoT
              </span>
            </div>

            <div>
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Sponsorship CSR / Mitra Sirkular (Rp/bulan)
              </label>
              <input
                type="number"
                step="100000"
                value={simCsrSupport}
                onChange={(e) => setSimCsrSupport(Math.max(0, parseInt(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50/50 p-2 font-mono text-xs font-semibold text-slate-900 focus:border-[#0472A2] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <span className="text-[11px] text-slate-400">Dukungan dana program keberlanjutan</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Proyeksi Neraca Ekonomi Sirkular
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  netOperatingMargin >= 0
                    ? 'bg-[#E6F5F8] text-[#0472A2] dark:bg-[#0B2A38] dark:text-[#72D98D]'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {netOperatingMargin >= 0 ? `Surplus +${marginPercentage}%` : `Defisit ${marginPercentage}%`}
              </span>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Pemasukan Operasional:
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">
                  Penjualan PET ({estPetKg} kg @ Rp{petPricePerKg})
                </span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  Rp {revenueScrapPet.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">
                  Penjualan Aluminium ({estAluKg} kg @ Rp{aluPricePerKg})
                </span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  Rp {revenueScrapAlu.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">
                  Dukungan Mitra CSR Sirkularitas
                </span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  Rp {simCsrSupport.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#0472A2] dark:text-[#72D98D] pt-1">
                <span>Total Arus Kas Masuk</span>
                <span className="font-mono">Rp {totalRevenue.toLocaleString('id-ID')}</span>
              </div>

              <div className="mt-4 pt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Beban Liabilitas &amp; Operasional:
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">
                  Liabilitas Poin Reward ({totalPointsIssued.toLocaleString('id-ID')} pts @ Rp10)
                </span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  (Rp {totalUserRewardPayoutRp.toLocaleString('id-ID')})
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-400">
                  Beban Listrik, Kompresor &amp; Kuota IoT
                </span>
                <span className="font-mono font-medium text-slate-900 dark:text-white">
                  (Rp {simOpsCost.toLocaleString('id-ID')})
                </span>
              </div>
              <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300 pt-1">
                <span>Total Beban Operasional</span>
                <span className="font-mono">(Rp {totalCost.toLocaleString('id-ID')})</span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-[#2E959F]/35 bg-gradient-to-r from-[#EAF8F2] to-[#E6F5F8] p-4 dark:border-[#2E959F]/40 dark:from-[#0B2A38]/80 dark:to-[#081F33]/80">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#063B5B] dark:text-[#72D98D]">
                  Net Operating Margin Mandiri:
                </span>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0472A2] dark:text-[#72D98D]">
                  Rp {netOperatingMargin.toLocaleString('id-ID')}{' '}
                  <span className="text-xs font-normal">/bulan</span>
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2E959F] to-[#0472A2] text-white shadow">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-[#063B5B]/80 dark:text-slate-300">
              Sistem memiliki cadangan kas positif untuk reinvestasi armada RVM baru dan perawatan berkala.
            </p>
          </div>
        </div>
      </div>

      {/* Reward Items Catalog */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Katalog Reward Penukaran Poin Pengguna
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Item reward yang tampil di aplikasi pengguna untuk ditukarkan dengan poin hasil setoran.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              {rewardItems.length} Item Tersedia
            </span>
            <button
              type="button"
              onClick={openCreateRewardModal}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0472A2] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#004DA1]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Reward
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rewardItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-[#2E959F] dark:border-slate-800 dark:bg-slate-800/30"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    {item.category}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#0472A2] dark:text-[#72D98D]">
                    {item.pointsRequired} Poin
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Stok: <strong className="text-slate-800 dark:text-slate-200">{item.stock} unit</strong>
                </span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2E959F] dark:text-[#72D98D]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {item.isAvailable ? 'Aktif' : 'Stok 0 / Off'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditRewardModal(item)}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Voucher Redemption Verification Queue */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TicketCheck className="h-4 w-4 text-[#0472A2] dark:text-[#72D98D]" />
              Verifikasi Klaim Voucher Pengguna
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Selesaikan klaim voucher atau batalkan untuk mengembalikan poin &amp; stok secara atomik.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {(['ALL', 'PENDING', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRedemptionFilter(tab)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  redemptionFilter === tab
                    ? 'bg-[#0472A2] text-white'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {tab === 'ALL' ? `Semua (${adminRedemptions.length})` : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3">Kode Voucher</th>
                <th className="px-5 py-3">Pengguna</th>
                <th className="px-5 py-3">Item Reward</th>
                <th className="px-5 py-3">Poin</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredRedemptions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Belum ada klaim voucher untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredRedemptions.map((rdm) => (
                  <tr key={rdm.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900 dark:text-white">
                      {rdm.voucherCode}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">
                      {rdm.userName ?? rdm.userId?.slice(0, 8) ?? '-'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-200">
                      {rdm.rewardTitle ?? rdm.rewardId.slice(0, 8)}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#0472A2] dark:text-[#72D98D]">
                      -{rdm.pointsSpent} pts
                    </td>
                    <td className="px-5 py-3.5">
                      {rdm.status === 'COMPLETED' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0472A2]">
                          <CheckCircle2 className="h-3 w-3" /> COMPLETED
                        </span>
                      )}
                      {rdm.status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                          <Clock className="h-3 w-3" /> PENDING
                        </span>
                      )}
                      {rdm.status === 'CANCELLED' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          <XCircle className="h-3 w-3" /> CANCELLED
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {rdm.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void updateRedemptionStatus(rdm.id, 'COMPLETED')}
                            className="rounded-md bg-[#0472A2] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#004DA1]"
                          >
                            Selesaikan
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateRedemptionStatus(rdm.id, 'CANCELLED')}
                            className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            Batalkan &amp; Refund
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Terkunci</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Reward Modal */}
      {rewardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {editingReward ? 'Edit Item Reward' : 'Tambah Item Reward Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setRewardModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReward} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Judul Reward</label>
                <input
                  type="text"
                  value={rwTitle}
                  onChange={(e) => setRwTitle(e.target.value)}
                  minLength={2}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300">Deskripsi</label>
                <textarea
                  rows={2}
                  value={rwDescription}
                  onChange={(e) => setRwDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Kategori</label>
                  <select
                    value={rwCategory}
                    onChange={(e) => setRwCategory(e.target.value as RewardCategory)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="Voucher">Voucher</option>
                    <option value="Food">Food</option>
                    <option value="Merchandise">Merchandise</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Biaya Poin</label>
                  <input
                    type="number"
                    min={1}
                    value={rwPointsCost}
                    onChange={(e) => setRwPointsCost(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Stok</label>
                  <input
                    type="number"
                    min={0}
                    value={rwStock}
                    onChange={(e) => setRwStock(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={rwIsActive}
                  onChange={(e) => setRwIsActive(e.target.checked)}
                />
                Tampilkan aktif di Katalog Pengguna
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRewardModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0472A2] px-4 py-2 font-semibold text-white hover:bg-[#004DA1]"
                >
                  {editingReward ? 'Simpan Perubahan' : 'Buat Reward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
