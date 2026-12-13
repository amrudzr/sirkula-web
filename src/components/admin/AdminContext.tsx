'use client';

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import {
  RvmMachine,
  Transaction,
  RewardRule,
  RewardItem,
  AnomalyEvent,
  AnomalyStatus,
  MaterialBatch,
} from '@/lib/sirkula/types';
import {
  MOCK_MACHINES,
  MOCK_TRANSACTIONS,
  MOCK_REWARD_RULES,
  MOCK_REWARD_ITEMS,
  MOCK_ANOMALIES,
  MOCK_BATCHES,
} from '@/lib/sirkula/mockData';
import {
  getStoredMachines,
  getStoredTransactions,
  getStoredAnomalies,
  getStoredRewardRules,
  getStoredBatches,
  calculateKpis,
  AdminKpi,
} from '@/lib/sirkula/adminStore';

interface ToastMessage {
  id: string;
  title: string;
  description: string;
  type: 'success' | 'warning' | 'info' | 'error';
}

interface AdminContextType {
  machines: RvmMachine[];
  transactions: Transaction[];
  anomalies: AnomalyEvent[];
  rewardRules: RewardRule[];
  rewardItems: RewardItem[];
  batches: MaterialBatch[];
  kpis: AdminKpi;
  theme: 'light' | 'dark';
  toasts: ToastMessage[];
  toggleTheme: () => void;
  simulateLiveTransaction: () => void;
  resolveAnomaly: (id: string, newStatus: AnomalyStatus) => void;
  toggleRewardRule: (id: string) => void;
  updateRewardRulePrice: (id: string, price: number, points: number) => void;
  resetDemoData: () => void;
  dismissToast: (id: string) => void;
  showToast: (title: string, description: string, type?: ToastMessage['type']) => void;
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

export const AdminProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [machines, setMachines] = useState<RvmMachine[]>(MOCK_MACHINES);
  const [transactions, setTransactions] = useState<Transaction[]>(MOCK_TRANSACTIONS);
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>(MOCK_ANOMALIES);
  const [rewardRules, setRewardRules] = useState<RewardRule[]>(MOCK_REWARD_RULES);
  const [rewardItems] = useState<RewardItem[]>(MOCK_REWARD_ITEMS);
  const [batches, setBatches] = useState<MaterialBatch[]>(MOCK_BATCHES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const hasHydratedRef = useRef(false);

  // Hydrate persisted state from localStorage on client mount
  useEffect(() => {
    queueMicrotask(() => {
      setMachines(getStoredMachines());
      setTransactions(getStoredTransactions());
      setAnomalies(getStoredAnomalies());
      setRewardRules(getStoredRewardRules());
      setBatches(getStoredBatches());

      const savedTheme = localStorage.getItem('sirkula_theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      }

      hasHydratedRef.current = true;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (hasHydratedRef.current) {
      localStorage.setItem('sirkula_theme', theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const showToast = (title: string, description: string, type: ToastMessage['type'] = 'info') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4500);
  };

  // Sync to localStorage after hydration
  useEffect(() => {
    if (hasHydratedRef.current) {
      localStorage.setItem('sirkula_admin_machines', JSON.stringify(machines));
    }
  }, [machines]);

  useEffect(() => {
    if (hasHydratedRef.current) {
      localStorage.setItem('sirkula_admin_transactions', JSON.stringify(transactions));
    }
  }, [transactions]);

  useEffect(() => {
    if (hasHydratedRef.current) {
      localStorage.setItem('sirkula_admin_anomalies', JSON.stringify(anomalies));
    }
  }, [anomalies]);

  useEffect(() => {
    if (hasHydratedRef.current) {
      localStorage.setItem('sirkula_admin_reward_rules', JSON.stringify(rewardRules));
    }
  }, [rewardRules]);

  useEffect(() => {
    if (hasHydratedRef.current) {
      localStorage.setItem('sirkula_admin_batches', JSON.stringify(batches));
    }
  }, [batches]);

  const kpis = calculateKpis(machines, transactions);

  // Live transaction simulation
  const simulateLiveTransaction = () => {
    const randomMachine = machines[Math.floor(Math.random() * machines.length)];
    const roll = Math.random();
    const material: 'PET' | 'ALUMINUM' | 'CUP' =
      roll < 0.4 ? 'PET' : roll < 0.75 ? 'ALUMINUM' : 'CUP';
    const isAccepted = Math.random() > 0.08;

    const txId = `SRK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-M01-${Date.now().toString().slice(-6)}`;
    const weightG =
      material === 'PET'
        ? Number((18 + Math.random() * 8).toFixed(1))
        : material === 'ALUMINUM'
          ? Number((14 + Math.random() * 4).toFixed(1))
          : Number((8 + Math.random() * 5).toFixed(1));
    const rewardPoints = isAccepted ? (material === 'PET' ? 10 : material === 'ALUMINUM' ? 20 : 5) : 0;
    const labelMap = {
      PET: 'Botol Plastik PET',
      ALUMINUM: 'Kaleng Aluminium',
      CUP: 'Plastik Cup',
    };

    const newTx: Transaction = {
      id: txId,
      sessionId: `SES-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: `USR-${Math.floor(100 + Math.random() * 900)}`,
      userName: ['Budi Santoso', 'Siti Rahma', 'Ahmad Fauzi', 'Rina Wulandari'][
        Math.floor(Math.random() * 4)
      ],
      machineId: randomMachine.id,
      machineName: randomMachine.name,
      timestamp: new Date().toISOString(),
      material: isAccepted ? material : 'UNKNOWN',
      materialLabel: isAccepted ? labelMap[material] : 'Objek Ditolak (Kontaminasi)',
      weightG,
      weightKg: Number((weightG / 1000).toFixed(4)),
      status: isAccepted ? 'ACCEPTED' : 'REJECTED',
      statusLabel: isAccepted ? 'Diterima & Terverifikasi' : 'Ditolak Sensor',
      rewardPoints,
      aiConfidence: isAccepted ? Number((0.92 + Math.random() * 0.07).toFixed(2)) : 0.42,
      modelVersion: 'SirkulaCV-v1.0',
      idempotencyKey: `IDEMP-${txId}`,
      verificationStages: {
        qrAuthorized: true,
        aiInspected: true,
        weightValidated: isAccepted,
        actuatorConfirmed: true,
        ledgerRecorded: isAccepted,
      },
    };

    setTransactions((prev) => [newTx, ...prev]);

    if (isAccepted) {
      setMachines((prev) =>
        prev.map((m) => {
          if (m.id === randomMachine.id) {
            return {
              ...m,
              petCount: material === 'PET' ? m.petCount + 1 : m.petCount,
              aluCount: material === 'ALUMINUM' ? m.aluCount + 1 : m.aluCount,
              cupCount: material === 'CUP' ? (m.cupCount ?? 0) + 1 : m.cupCount,
              petKg: material === 'PET' ? Number((m.petKg + weightG / 1000).toFixed(2)) : m.petKg,
              aluKg: material === 'ALUMINUM' ? Number((m.aluKg + weightG / 1000).toFixed(2)) : m.aluKg,
              cupKg: material === 'CUP' ? Number(((m.cupKg ?? 0) + weightG / 1000).toFixed(2)) : m.cupKg,
              todayTx: m.todayTx + 1,
              lastSync: 'Baru saja',
            };
          }
          return m;
        })
      );
    }

    showToast(
      isAccepted ? `Setoran Berhasil: +${rewardPoints} Poin` : 'Peringatan Kontaminasi',
      `${newTx.materialLabel} di ${randomMachine.name}`,
      isAccepted ? 'success' : 'warning'
    );
  };

  const resolveAnomaly = (id: string, newStatus: AnomalyStatus) => {
    setAnomalies((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: newStatus,
              resolvedAt: newStatus === 'RESOLVED' ? new Date().toISOString() : undefined,
            }
          : a
      )
    );
    showToast('Status Anomali Diperbarui', `ID: ${id} menjadi "${newStatus}"`, 'info');
  };

  const toggleRewardRule = (id: string) => {
    setRewardRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const updateRewardRulePrice = (id: string, price: number, points: number) => {
    setRewardRules((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, estMarketPricePerKg: price, pointsPerUnit: points } : r
      )
    );
    showToast('Aturan Reward Disimpan', 'Harga dan poin material telah diperbarui.', 'success');
  };

  const resetDemoData = () => {
    localStorage.removeItem('sirkula_admin_machines');
    localStorage.removeItem('sirkula_admin_transactions');
    localStorage.removeItem('sirkula_admin_anomalies');
    localStorage.removeItem('sirkula_admin_reward_rules');
    localStorage.removeItem('sirkula_admin_batches');

    setMachines(MOCK_MACHINES);
    setTransactions(MOCK_TRANSACTIONS);
    setAnomalies(MOCK_ANOMALIES);
    setRewardRules(MOCK_REWARD_RULES);
    setBatches(MOCK_BATCHES);

    showToast(
      'Data Direset',
      'Semua data operasional dikembalikan ke kondisi default prototipe.',
      'info'
    );
  };

  return (
    <AdminContext.Provider
      value={{
        machines,
        transactions,
        anomalies,
        rewardRules,
        rewardItems,
        batches,
        kpis,
        theme,
        toasts,
        toggleTheme,
        simulateLiveTransaction,
        resolveAnomaly,
        toggleRewardRule,
        updateRewardRulePrice,
        resetDemoData,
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
