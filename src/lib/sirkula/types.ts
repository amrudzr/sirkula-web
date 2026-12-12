import type {
  MaterialCategory,
  MachineStatus,
  TransactionStatus,
  BatchStatus,
  AnomalySeverity,
  AnomalyStatus,
  SessionStep,
  VerificationStages,
  RewardCategory,
  RedemptionStatus,
} from '@/types';

export type {
  MaterialCategory,
  MachineStatus,
  TransactionStatus,
  BatchStatus,
  AnomalySeverity,
  AnomalyStatus,
  SessionStep,
  VerificationStages,
  RewardCategory,
  RedemptionStatus,
};

export interface MaterialInfo {
  category: MaterialCategory;
  name: string;
  description: string;
  color: string;
  iconName: string;
}

export interface RvmMachine {
  id: string;
  machineCode?: string;
  name: string;
  zone: string;
  lat: number;
  lng: number;
  status: MachineStatus;
  statusLabel: string;
  isMvp: boolean;
  tier: string;
  controller: string;
  cvModel: string;
  sensors: string;
  wifiRssi: string;
  lastSync: string;
  tempC: number;
  petCount: number;
  petCap: number;
  petKg: number;
  aluCount: number;
  aluCap: number;
  aluKg: number;
  cupCount?: number;
  cupCap?: number;
  cupKg?: number;
  todayTx: number;
  uptimePct: number;
  address?: string;
  operatingHours?: string;
}

export interface Transaction {
  id: string;
  transactionCode?: string;
  sessionId: string;
  userId?: string;
  userName?: string;
  machineId: string;
  machineName?: string;
  timestamp: string;
  material: MaterialCategory;
  materialLabel: string;
  weightG: number;
  weightKg: number;
  status: TransactionStatus;
  statusLabel: string;
  rewardPoints: number;
  aiConfidence?: number;
  modelVersion?: string;
  idempotencyKey?: string;
  rejectReason?: string;
  cycleDurationMs?: number;
  verificationStages?: VerificationStages;
}

export interface RewardRule {
  id: string;
  material: MaterialCategory;
  name: string;
  pointsPerUnit: number;
  estMarketPricePerKg: number;
  minWeightG?: number;
  maxWeightG?: number;
  enabled: boolean;
  effectiveFrom: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  category: RewardCategory;
  pointsRequired: number;
  imageUrl?: string;
  stock: number;
  isAvailable: boolean;
}

export interface RedemptionRecord {
  id: string;
  userId: string;
  rewardId: string;
  rewardTitle: string;
  pointsSpent: number;
  status: RedemptionStatus;
  code?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  pointsBalance: number;
  totalTransactions: number;
  totalPetCount: number;
  totalAluCount: number;
  totalCupCount?: number;
  totalWeightKg: number;
  avatarUrl?: string;
  joinedAt: string;
}

export interface DepositSession {
  id: string;
  userId: string;
  machineId: string;
  machineName: string;
  startedAt: string;
  currentStep: SessionStep;
  predictedMaterial?: MaterialCategory;
  aiConfidence?: number;
  measuredWeightG?: number;
  transaction?: Transaction;
  errorMessage?: string;
}

export interface MaterialBatch {
  id: string;
  batchCode?: string;
  material: MaterialCategory;
  totalWeightKg: number;
  machineTotalWeightG?: number;
  physicalWeightG?: number | null;
  weightDiffPct?: number | null;
  isAnomaly?: boolean;
  containerCount: number;
  sourceMachineId: string;
  sourceMachineName: string;
  destinationPartner: string;
  status: BatchStatus;
  statusLabel: string;
  createdAt: string;
  handedOverAt?: string;
  notes?: string;
}

export interface AnomalyEvent {
  id: string;
  code: string;
  type: string;
  severity: AnomalySeverity;
  machineId: string;
  machineName: string;
  batchId?: string | null;
  transactionId?: string | null;
  description: string;
  occurredAt: string;
  status: AnomalyStatus;
  actionStatus?: 'Dibuka' | 'Diproses' | 'Selesai';
  resolvedAt?: string;
  notes?: string;
}
