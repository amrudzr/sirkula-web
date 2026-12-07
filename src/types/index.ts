import { MaterialCategory } from './material';

export type MachineStatus = 'online' | 'warning' | 'offline' | 'maintenance';

export interface RvmMachine {
  id: string;
  machineCode: string;
  name: string;
  zone: string;
  address?: string;
  operatingHours?: string;
  lat: number;
  lng: number;
  status: MachineStatus;
  isMvp: boolean;
  tier: string;
  controller: string;
  cvModel: string;
  sensors: string;
  wifiRssi: string;
  tempC: number;
  uptimePct: number;
  petCount: number;
  petCap: number;
  petKg: number;
  aluCount: number;
  aluCap: number;
  aluKg: number;
  cupCount: number;
  cupCap: number;
  cupKg: number;
  lastHeartbeat: string;
}

export type SessionStatus = 'ACTIVE' | 'COMPLETED' | 'EXPIRED';
export type SessionClosedReason = 'USER_BUTTON' | 'MACHINE_BUTTON' | 'IDLE_TIMEOUT' | 'ADMIN_FORCE';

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

export type TransactionStatus =
  | 'ACCEPTED'
  | 'REJECTED'
  | 'FAILED'
  | 'PENDING'
  | 'NEEDS_REVIEW'
  | 'CANCELLED';

export interface VerificationStages {
  qrAuthorized: boolean;
  aiInspected: boolean;
  weightValidated: boolean;
  actuatorConfirmed: boolean;
  ledgerRecorded: boolean;
}

export interface TransactionRecord {
  id: string;
  transactionCode: string;
  idempotencyKey: string;
  machineId: string;
  sessionId: string;
  batchId?: string | null;
  materialType: MaterialCategory;
  status: TransactionStatus;
  weightGrams: number;
  metalDetected: boolean;
  visionConfidence: number;
  modelVersion: string;
  verificationStages: VerificationStages;
  cycleDurationMs: number;
  pointsAwarded: number;
  rejectReason?: string | null;
  machineTimestamp: string;
}

export type BatchStatus = 'OPEN' | 'SEALED' | 'IN_TRANSIT' | 'DELIVERED';

export interface MaterialBatch {
  id: string;
  batchCode: string;
  machineId: string;
  materialType: Exclude<MaterialCategory, 'UNKNOWN'>;
  status: BatchStatus;
  destinationPartner?: string | null;
  containerCount: number;
  machineTotalWeightG: number;
  physicalWeightG?: number | null;
  weightDiffPct?: number | null;
  isAnomaly: boolean;
  notes?: string | null;
  handedOverAt?: string | null;
  createdAt: string;
  closedAt?: string | null;
}

export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AnomalyStatus = 'PENDING' | 'INVESTIGATING' | 'RESOLVED';

export interface AnomalyEvent {
  id: string;
  code: string;
  type: string;
  severity: AnomalySeverity;
  machineId: string;
  transactionId?: string | null;
  batchId?: string | null;
  description: string;
  status: AnomalyStatus;
  notes?: string | null;
  occurredAt: string;
  resolvedAt?: string | null;
}

export interface MaterialPointRule {
  id: string;
  materialType: MaterialCategory;
  name: string;
  pointsPerUnit: number;
  estMarketPricePerKg: number;
  minWeightG: number;
  maxWeightG: number;
  isActive: boolean;
  updatedAt: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  category: 'Voucher' | 'Food' | 'Merchandise' | 'E-Wallet';
  pointsCost: number;
  imageUrl?: string | null;
  stock: number;
  isActive: boolean;
}

export interface UserProfileSummary {
  id: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: 'USER' | 'ADMIN';
  pointsBalance: number;
  totalTransactions: number;
  totalPetCount: number;
  totalAluCount: number;
  totalCupCount: number;
  totalWeightKg: number;
}
