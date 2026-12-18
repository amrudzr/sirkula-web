'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { AdminAnalyticsDto, AdminDashboardDto, RedemptionItemDto, RewardCategory } from '@/types';
import {
  RvmMachine,
  Transaction,
  RewardRule,
  RewardItem,
  AnomalyEvent,
  AnomalyStatus,
  MaterialBatch,
} from '@/lib/sirkula/types';
import type { AdminKpi } from '@/lib/sirkula/adminStore';
import {
  createAdminBatchApi,
  createAdminRewardApi,
  fetchAdminAnalytics,
  fetchAdminAnomalies,
  fetchAdminBatches,
  fetchAdminDashboard,
  fetchAdminMachines,
  fetchAdminPointRules,
  fetchAdminRedemptions,
  fetchAdminRewards,
  fetchAdminTransactions,
  fetchUserProfile,
  mapAnomalyDtoToUi,
  mapBatchDtoToUi,
  mapMachineDtoToUi,
  mapPointRuleDtoToUi,
  mapRewardDtoToUi,
  mapTransactionDtoToUi,
  patchAdminAnomalyApi,
  patchAdminBatchApi,
  patchAdminMachine,
  patchAdminPointRuleToggle,
  patchAdminRedemptionStatusApi,
  patchAdminRewardApi,
  putAdminPointRules,
} from '@/lib/sirkula/api';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

interface ToastMessage {
  id: string;
  title: string;
  description: string;
  type: 'success' | 'warning' | 'info' | 'error';
}

interface AdminIdentity {
  fullName: string;
  email: string;
}

interface AdminContextType {
  machines: RvmMachine[];
  priorityMachines: RvmMachine[];
  transactions: Transaction[];
  anomalies: AnomalyEvent[];
  rewardRules: RewardRule[];
  rewardItems: RewardItem[];
  adminRedemptions: RedemptionItemDto[];
  adminIdentity: AdminIdentity | null;
  batches: MaterialBatch[];
  dashboardData: AdminDashboardDto | null;
  analyticsData: AdminAnalyticsDto | null;
  kpis: AdminKpi;
  loading: boolean;
  theme: 'light' | 'dark';
  toasts: ToastMessage[];
  toggleTheme: () => void;
  refreshAll: () => Promise<void>;
  resolveAnomaly: (id: string, newStatus: AnomalyStatus, notes?: string) => Promise<void>;
  toggleRewardRule: (id: string) => Promise<void>;
  updateRewardRulePrice: (id: string, price: number, points: number) => Promise<void>;
  saveAllRewardRules: (
    items: Array<{ id: string; pointsPerUnit: number; estMarketPricePerKg: number }>
  ) => Promise<void>;
  createReward: (input: {
    title: string;
    description: string;
    category: RewardCategory;
    pointsCost: number;
    stock: number;
    isActive: boolean;
  }) => Promise<void>;
  updateReward: (
    id: string,
    patch: {
      title?: string;
      description?: string;
      category?: RewardCategory;
      pointsCost?: number;
      stock?: number;
      isActive?: boolean;
    }
  ) => Promise<void>;
  updateRedemptionStatus: (id: string, status: 'COMPLETED' | 'CANCELLED') => Promise<void>;
  createBatch: (input: {
    machineId: string;
    materialType: 'PET' | 'ALUMINUM' | 'CUP';
    destinationPartner?: string;
    notes?: string;
  }) => Promise<void>;
  updateBatch: (
    id: string,
    patch: {
      status?: 'OPEN' | 'SEALED' | 'IN_TRANSIT' | 'DELIVERED';
      physicalWeightG?: number;
      destinationPartner?: string;
      notes?: string;
    }
  ) => Promise<void>;
  updateMachine: (
    id: string,
    patch: { status?: 'online' | 'maintenance' | 'offline'; resetBins?: boolean }
  ) => Promise<void>;
  dismissToast: (id: string) => void;
  showToast: (title: string, description: string, type?: ToastMessage['type']) => void;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

async function loadAdminBundleData() {
  const supabase = createBrowserSupabaseClient();
  const [
    dash,
    analytics,
    machineDtos,
    txPage,
    anomalyDtos,
    ruleDtos,
    rewardDtos,
    redemptionDtos,
    batchBundle,
    profileDto,
    authRes,
  ] = await Promise.all([
    fetchAdminDashboard(),
    fetchAdminAnalytics(),
    fetchAdminMachines(),
    fetchAdminTransactions({ limit: 100 }),
    fetchAdminAnomalies(),
    fetchAdminPointRules(),
    fetchAdminRewards(),
    fetchAdminRedemptions(),
    fetchAdminBatches(),
    fetchUserProfile().catch(() => null),
    supabase.auth.getUser().catch(() => ({ data: { user: null } })),
  ]);

  const machineNameMap = new Map(machineDtos.map((m) => [m.id, m.name]));

  return {
    dash,
    analytics,
    machines: machineDtos.map(mapMachineDtoToUi),
    priorityMachines: batchBundle.priorityMachines.map(mapMachineDtoToUi),
    transactions: txPage.items.map((tx) => mapTransactionDtoToUi(tx, machineNameMap)),
    anomalies: anomalyDtos.map((a) => mapAnomalyDtoToUi(a, machineNameMap)),
    rewardRules: ruleDtos.map(mapPointRuleDtoToUi),
    rewardItems: rewardDtos.map(mapRewardDtoToUi),
    adminRedemptions: redemptionDtos,
    adminIdentity: profileDto
      ? {
          fullName: profileDto.fullName,
          email: authRes.data.user?.email ?? 'operator@sirkula.id',
        }
      : null,
    batches: batchBundle.batches.map((b) => mapBatchDtoToUi(b, machineNameMap)),
  };
}

export const AdminProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const pathname = usePathname() || '';
  const isLoginRoute = pathname === '/admin/login';

  const [machines, setMachines] = useState<RvmMachine[]>([]);
  const [priorityMachines, setPriorityMachines] = useState<RvmMachine[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([]);
  const [rewardRules, setRewardRules] = useState<RewardRule[]>([]);
  const [rewardItems, setRewardItems] = useState<RewardItem[]>([]);
  const [adminRedemptions, setAdminRedemptions] = useState<RedemptionItemDto[]>([]);
  const [adminIdentity, setAdminIdentity] = useState<AdminIdentity | null>(null);
  const [batches, setBatches] = useState<MaterialBatch[]>([]);
  const [dashboardData, setDashboardData] = useState<AdminDashboardDto | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AdminAnalyticsDto | null>(null);
  const [loading, setLoading] = useState(!isLoginRoute);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const hasHydratedThemeRef = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description: string, type: ToastMessage['type'] = 'info') => {
      const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
      setToasts((prev) => [...prev, { id, title, description, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  // Hydrate theme preference
  useEffect(() => {
    queueMicrotask(() => {
      const savedTheme = localStorage.getItem('sirkula_theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      }
      hasHydratedThemeRef.current = true;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    if (hasHydratedThemeRef.current) {
      localStorage.setItem('sirkula_theme', theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const applyAdminBundle = useCallback((bundle: Awaited<ReturnType<typeof loadAdminBundleData>>) => {
    setDashboardData(bundle.dash);
    setAnalyticsData(bundle.analytics);
    setMachines(bundle.machines);
    setPriorityMachines(bundle.priorityMachines);
    setTransactions(bundle.transactions);
    setAnomalies(bundle.anomalies);
    setRewardRules(bundle.rewardRules);
    setRewardItems(bundle.rewardItems);
    setAdminRedemptions(bundle.adminRedemptions);
    setAdminIdentity(bundle.adminIdentity);
    setBatches(bundle.batches);
  }, []);

  const refreshAll = useCallback(async () => {
    if (isLoginRoute) return;
    setLoading(true);
    try {
      const bundle = await loadAdminBundleData();
      applyAdminBundle(bundle);
    } catch (err) {
      console.error('Failed to load admin data:', err);
      showToast(
        'Gagal Memuat Data Admin',
        err instanceof Error ? err.message : 'Pastikan sesi admin aktif dan terhubung ke Supabase.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [isLoginRoute, applyAdminBundle, showToast]);

  useEffect(() => {
    if (isLoginRoute) return;
    let cancelled = false;
    loadAdminBundleData()
      .then((bundle) => {
        if (cancelled) return;
        setDashboardData(bundle.dash);
        setAnalyticsData(bundle.analytics);
        setMachines(bundle.machines);
        setPriorityMachines(bundle.priorityMachines);
        setTransactions(bundle.transactions);
        setAnomalies(bundle.anomalies);
        setRewardRules(bundle.rewardRules);
        setRewardItems(bundle.rewardItems);
        setAdminRedemptions(bundle.adminRedemptions);
        setAdminIdentity(bundle.adminIdentity);
        setBatches(bundle.batches);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load admin data:', err);
        showToast(
          'Gagal Memuat Data Admin',
          err instanceof Error ? err.message : 'Pastikan sesi admin aktif dan terhubung ke Supabase.',
          'error'
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoginRoute, showToast]);

  // Realtime listener for new transactions and anomalies
  useEffect(() => {
    if (isLoginRoute) return;
    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel('admin-live-events')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'anomaly_events' }, () => {
        void refreshAll();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transactions' }, () => {
        void refreshAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reward_redemptions' }, () => {
        void refreshAll();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [isLoginRoute, refreshAll]);

  const resolveAnomaly = async (id: string, newStatus: AnomalyStatus, notes?: string) => {
    try {
      const updated = await patchAdminAnomalyApi(id, { status: newStatus, notes });
      const machineMap = new Map(machines.map((m) => [m.id, m.name]));
      setAnomalies((prev) =>
        prev.map((a) => (a.id === id ? mapAnomalyDtoToUi(updated, machineMap) : a))
      );
      showToast('Status Anomali Diperbarui', `${updated.code} diubah menjadi ${newStatus}`, 'info');
    } catch (err) {
      showToast(
        'Gagal Memperbarui Anomali',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const toggleRewardRule = async (id: string) => {
    const current = rewardRules.find((r) => r.id === id);
    if (!current) return;
    try {
      const updated = await patchAdminPointRuleToggle(id, !current.enabled);
      setRewardRules((prev) => prev.map((r) => (r.id === id ? mapPointRuleDtoToUi(updated) : r)));
      showToast(
        'Status Aturan Diperbarui',
        `${updated.name} kini ${updated.isActive ? 'Aktif' : 'Nonaktif'}.`,
        'success'
      );
    } catch (err) {
      showToast(
        'Gagal Mengubah Aturan',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const updateRewardRulePrice = async (id: string, price: number, points: number) => {
    try {
      const updatedList = await putAdminPointRules([
        { id, pointsPerUnit: points, estMarketPricePerKg: price },
      ]);
      const updatedMap = new Map(updatedList.map((r) => [r.id, mapPointRuleDtoToUi(r)]));
      setRewardRules((prev) => prev.map((r) => updatedMap.get(r.id) ?? r));
      showToast('Aturan Reward Disimpan', 'Harga dan poin material telah diperbarui di DB.', 'success');
    } catch (err) {
      showToast(
        'Gagal Menyimpan Aturan',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const saveAllRewardRules = async (
    items: Array<{ id: string; pointsPerUnit: number; estMarketPricePerKg: number }>
  ) => {
    try {
      const updatedList = await putAdminPointRules(items);
      const updatedMap = new Map(updatedList.map((r) => [r.id, mapPointRuleDtoToUi(r)]));
      setRewardRules((prev) => prev.map((r) => updatedMap.get(r.id) ?? r));
      showToast(
        'Konfigurasi Disimpan',
        'Seluruh aturan harga pasar dan poin reward berhasil diperbarui di Supabase.',
        'success'
      );
    } catch (err) {
      showToast(
        'Gagal Menyimpan Konfigurasi',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const createReward = async (input: {
    title: string;
    description: string;
    category: RewardCategory;
    pointsCost: number;
    stock: number;
    isActive: boolean;
  }) => {
    try {
      const created = await createAdminRewardApi(input);
      setRewardItems((prev) => [mapRewardDtoToUi(created), ...prev]);
      showToast('Reward Ditambahkan', `${created.title} kini tersedia di katalog.`, 'success');
    } catch (err) {
      showToast(
        'Gagal Menambah Reward',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const updateReward = async (
    id: string,
    patch: {
      title?: string;
      description?: string;
      category?: RewardCategory;
      pointsCost?: number;
      stock?: number;
      isActive?: boolean;
    }
  ) => {
    try {
      const updated = await patchAdminRewardApi(id, patch);
      setRewardItems((prev) => prev.map((r) => (r.id === id ? mapRewardDtoToUi(updated) : r)));
      showToast('Reward Diperbarui', `${updated.title} berhasil diperbarui.`, 'success');
    } catch (err) {
      showToast(
        'Gagal Memperbarui Reward',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const updateRedemptionStatus = async (id: string, status: 'COMPLETED' | 'CANCELLED') => {
    try {
      const updated = await patchAdminRedemptionStatusApi(id, status);
      setAdminRedemptions((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: updated.status } : r))
      );
      showToast(
        status === 'COMPLETED' ? 'Voucher Diselesaikan' : 'Voucher Dibatalkan & Poin Dikembalikan',
        `Kode ${updated.voucherCode} kini berstatus ${updated.status}.`,
        status === 'COMPLETED' ? 'success' : 'info'
      );
      await refreshAll();
    } catch (err) {
      showToast(
        'Gagal Memperbarui Voucher',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const createBatch = async (input: {
    machineId: string;
    materialType: 'PET' | 'ALUMINUM' | 'CUP';
    destinationPartner?: string;
    notes?: string;
  }) => {
    try {
      const created = await createAdminBatchApi(input);
      const machineMap = new Map(machines.map((m) => [m.id, m.name]));
      setBatches((prev) => [mapBatchDtoToUi(created, machineMap), ...prev]);
      showToast('Batch Dibuat', `Tiket ${created.batchCode} berhasil disimpan ke Supabase.`, 'success');
      await refreshAll();
    } catch (err) {
      showToast(
        'Gagal Membuat Batch',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const updateBatch = async (
    id: string,
    patch: {
      status?: 'OPEN' | 'SEALED' | 'IN_TRANSIT' | 'DELIVERED';
      physicalWeightG?: number;
      destinationPartner?: string;
      notes?: string;
    }
  ) => {
    try {
      const updated = await patchAdminBatchApi(id, patch);
      const machineMap = new Map(machines.map((m) => [m.id, m.name]));
      setBatches((prev) => prev.map((b) => (b.id === id ? mapBatchDtoToUi(updated, machineMap) : b)));
      showToast(
        updated.isAnomaly ? 'Deviasi Berat > 5% Terdeteksi' : 'Batch Diperbarui',
        updated.isAnomaly
          ? `Batch ${updated.batchCode} tercatat anomali (selisih ${updated.weightDiffPct?.toFixed(2)}%).`
          : `Batch ${updated.batchCode} berstatus ${updated.status}.`,
        updated.isAnomaly ? 'warning' : 'success'
      );
      await refreshAll();
    } catch (err) {
      showToast(
        'Gagal Memperbarui Batch',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const updateMachine = async (
    id: string,
    patch: { status?: 'online' | 'maintenance' | 'offline'; resetBins?: boolean }
  ) => {
    try {
      const updated = await patchAdminMachine(id, patch);
      setMachines((prev) => prev.map((m) => (m.id === id ? mapMachineDtoToUi(updated) : m)));
      showToast('Unit Mesin Diperbarui', `${updated.machineCode} berhasil diperbarui.`, 'success');
    } catch (err) {
      showToast(
        'Gagal Memperbarui Mesin',
        err instanceof Error ? err.message : 'Terjadi kesalahan server.',
        'error'
      );
    }
  };

  const kpis: AdminKpi = {
    totalPetKg: dashboardData?.totalPetKg ?? 0,
    totalPetUnits: dashboardData?.totalPetUnits ?? 0,
    totalAluKg: dashboardData?.totalAluKg ?? 0,
    totalAluUnits: dashboardData?.totalAluUnits ?? 0,
    totalPointsIssued: transactions
      .filter((t) => t.status === 'ACCEPTED')
      .reduce((acc, t) => acc + t.rewardPoints, 0),
    activeMachinesCount: machines.filter((m) => m.status !== 'offline').length,
    totalMachinesCount: machines.length,
    cleanRecyclingRatePct: dashboardData?.cleanRecyclingRatePct ?? 0,
  };

  return (
    <AdminContext.Provider
      value={{
        machines,
        priorityMachines,
        transactions,
        anomalies,
        rewardRules,
        rewardItems,
        adminRedemptions,
        adminIdentity,
        batches,
        dashboardData,
        analyticsData,
        kpis,
        loading,
        theme,
        toasts,
        toggleTheme,
        refreshAll,
        resolveAnomaly,
        toggleRewardRule,
        updateRewardRulePrice,
        saveAllRewardRules,
        createReward,
        updateReward,
        updateRedemptionStatus,
        createBatch,
        updateBatch,
        updateMachine,
        dismissToast,
        showToast,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider');
  }
  return context;
};
