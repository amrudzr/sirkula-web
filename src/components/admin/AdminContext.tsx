'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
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

type AdminToastType = 'success' | 'warning' | 'info' | 'error';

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
  showToast: (title: string, description: string, type?: AdminToastType) => void;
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
    fetchAdminDashboard({ toast: false }),
    fetchAdminAnalytics({ toast: false }),
    fetchAdminMachines({ toast: false }),
    fetchAdminTransactions({ limit: 100 }, { toast: false }),
    fetchAdminAnomalies({ toast: false }),
    fetchAdminPointRules({ toast: false }),
    fetchAdminRewards({ toast: false }),
    fetchAdminRedemptions({ toast: false }),
    fetchAdminBatches({ toast: false }),
    fetchUserProfile({ toast: false }).catch(() => null),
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
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const hasHydratedThemeRef = useRef(false);

  const showToast = useCallback(
    (title: string, description: string, type: AdminToastType = 'info') => {
      const message = description ? `${title}: ${description}` : title;
      if (type === 'error') {
        toast.error(message);
      } else if (type === 'success') {
        toast.success(message);
      } else {
        toast(message);
      }
    },
    []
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
    } catch {
      // error toast handled by apiFetch
    }
  };

  const toggleRewardRule = async (id: string) => {
    const current = rewardRules.find((r) => r.id === id);
    if (!current) return;
    try {
      const updated = await patchAdminPointRuleToggle(id, !current.enabled);
      setRewardRules((prev) => prev.map((r) => (r.id === id ? mapPointRuleDtoToUi(updated) : r)));
    } catch {
      // error toast handled by apiFetch
    }
  };

  const updateRewardRulePrice = async (id: string, price: number, points: number) => {
    try {
      const updatedList = await putAdminPointRules([
        { id, pointsPerUnit: points, estMarketPricePerKg: price },
      ]);
      const updatedMap = new Map(updatedList.map((r) => [r.id, mapPointRuleDtoToUi(r)]));
      setRewardRules((prev) => prev.map((r) => updatedMap.get(r.id) ?? r));
    } catch {
      // error toast handled by apiFetch
    }
  };

  const saveAllRewardRules = async (
    items: Array<{ id: string; pointsPerUnit: number; estMarketPricePerKg: number }>
  ) => {
    try {
      const updatedList = await putAdminPointRules(items);
      const updatedMap = new Map(updatedList.map((r) => [r.id, mapPointRuleDtoToUi(r)]));
      setRewardRules((prev) => prev.map((r) => updatedMap.get(r.id) ?? r));
    } catch {
      // error toast handled by apiFetch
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
    } catch {
      // error toast handled by apiFetch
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
    } catch {
      // error toast handled by apiFetch
    }
  };

  const updateRedemptionStatus = async (id: string, status: 'COMPLETED' | 'CANCELLED') => {
    try {
      const updated = await patchAdminRedemptionStatusApi(id, status);
      setAdminRedemptions((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: updated.status } : r))
      );
      await refreshAll();
    } catch {
      // error toast handled by apiFetch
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
      await refreshAll();
    } catch {
      // error toast handled by apiFetch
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
      await refreshAll();
    } catch {
      // error toast handled by apiFetch
    }
  };

  const updateMachine = async (
    id: string,
    patch: { status?: 'online' | 'maintenance' | 'offline'; resetBins?: boolean }
  ) => {
    try {
      const updated = await patchAdminMachine(id, patch);
      setMachines((prev) => prev.map((m) => (m.id === id ? mapMachineDtoToUi(updated) : m)));
    } catch {
      // error toast handled by apiFetch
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
