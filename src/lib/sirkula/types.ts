export type MaterialCategory = 'PET' | 'ALUMINUM' | 'UNKNOWN';

export interface MaterialInfo {
  category: MaterialCategory;
  name: string;
  description: string;
  color: string;
  iconName: string;
}

export type MachineStatus = 'online' | 'warning' | 'offline' | 'maintenance';

export interface RvmMachine {
  id: string;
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
  todayTx: number;
  uptimePct: number;
  address?: string;
  operatingHours?: string;
}

export type TransactionStatus =
  | 'ACCEPTED'
  | 'REJECTED'
  | 'FAILED'
  | 'PENDING'
  | 'NEEDS_REVIEW'
  | 'CANCELLED';

export interface Transaction {
  id: string;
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
  verificationStages?: {
    qrAuthorized: boolean;
    aiInspected: boolean;
    weightValidated: boolean;
    actuatorConfirmed: boolean;
    ledgerRecorded: boolean;
  };
}

export interface RewardRule {
  id: string;
  material: MaterialCategory;
  name: string;
  pointsPerUnit: number;
  estMarketPricePerKg: number;
  enabled: boolean;
  effectiveFrom: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  category: 'Voucher' | 'Food' | 'Merchandise' | 'E-Wallet';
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
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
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
  totalWeightKg: number;
  avatarUrl?: string;
  joinedAt: string;
}

export type SessionStep =
  | 'WAITING_INSERT'
  | 'OBJECT_DETECTED'
  | 'AI_INSPECTING'
  | 'WEIGHT_MEASURING'
  | 'VALIDATING'
  | 'SORTING_ACTUATING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'FAILED';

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

export type BatchStatus = 'OPEN' | 'SEALED' | 'IN_TRANSIT' | 'DELIVERED';

export interface MaterialBatch {
  id: string;
  material: MaterialCategory;
  totalWeightKg: number;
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

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface AnomalyEvent {
  id: string;
  code: string;
  type: string;
  severity: AnomalySeverity;
  machineId: string;
  machineName: string;
  description: string;
  occurredAt: string;
  status: 'PENDING' | 'INVESTIGATING' | 'RESOLVED';
  actionStatus?: 'Dibuka' | 'Diproses' | 'Selesai';
  resolvedAt?: string;
  notes?: string;
}
