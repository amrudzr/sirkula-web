import { MaterialCategory } from './material';

export type { MaterialCategory, MaterialInfo } from './material';
export { MATERIAL_LABELS } from './material';

export type MachineStatus = 'online' | 'warning' | 'offline' | 'maintenance';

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

export type BatchStatus = 'OPEN' | 'SEALED' | 'IN_TRANSIT' | 'DELIVERED';
export type AnomalySeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type AnomalyStatus = 'PENDING' | 'INVESTIGATING' | 'RESOLVED';
export type RewardCategory = 'Voucher' | 'Food' | 'Merchandise' | 'E-Wallet';
export type RedemptionStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';
export type UserRole = 'USER' | 'ADMIN';

export interface VerificationStages {
  qrAuthorized: boolean;
  aiInspected: boolean;
  weightValidated: boolean;
  actuatorConfirmed: boolean;
  ledgerRecorded: boolean;
}

export interface ErrorResponse {
  error: string;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * OpenAPI Machine DTO (`docs/openapi.json` #/components/schemas/Machine)
 */
export interface MachineDto {
  id: string;
  machineCode: string;
  name: string;
  zone: string;
  address?: string | null;
  lat: number;
  lng: number;
  status: MachineStatus;
  petCount: number;
  petCapacity: number;
  petWeightKg: number;
  aluCount: number;
  aluCapacity: number;
  aluWeightKg: number;
  cupCount: number;
  cupCapacity: number;
  cupWeightKg: number;
  operatingHours: string;
  tempC: number | null;
  wifiRssi: number | null;
  cvModel: string | null;
  uptimePct: number | null;
  lastHeartbeatAt: string | null;
}

/** @deprecated Use `MachineDto` */
export interface RvmMachine extends MachineDto {
  isMvp?: boolean;
  tier?: string;
  controller?: string;
  sensors?: string;
  petCap: number;
  petKg: number;
  aluCap: number;
  aluKg: number;
  cupCap: number;
  cupKg: number;
  lastHeartbeat: string;
}

export interface DepositSessionDto {
  id: string;
  machineId: string;
  userId: string;
  status: SessionStatus;
  closedReason?: SessionClosedReason | null;
  startedAt: string;
  lastActivityAt: string;
  endedAt?: string | null;
}

export interface TransactionSummaryDto {
  id: string;
  transactionCode: string;
  materialType: MaterialCategory;
  status: TransactionStatus;
  weightGrams: number;
  pointsAwarded: number;
  machineId: string;
  sessionId: string;
  createdAt: string;
}

export interface TransactionDetailDto extends TransactionSummaryDto {
  idempotencyKey?: string;
  verificationStages: VerificationStages;
  modelVersion: string;
  visionConfidence: number;
  metalDetected: boolean;
  cycleDurationMs: number | null;
  rejectReason?: string | null;
  machineTimestamp: string;
}

export interface PaginatedTransactionsDto {
  items: TransactionDetailDto[];
  page: number;
  limit: number;
  total: number;
}

export interface BatchDto {
  id: string;
  batchCode: string;
  machineId: string;
  materialType: Exclude<MaterialCategory, 'UNKNOWN'>;
  status: BatchStatus;
  sensorWeightG: number;
  physicalWeightG: number | null;
  weightDiffPct: number | null;
  isAnomaly: boolean;
  itemCount: number;
  destinationPartner: string | null;
  notes: string | null;
  createdAt: string;
  sealedAt: string | null;
  deliveredAt: string | null;
}

export interface AnomalyEventDto {
  id: string;
  code: string;
  type: string;
  machineId: string;
  batchId: string | null;
  transactionId: string | null;
  severity: AnomalySeverity;
  status: AnomalyStatus;
  title: string;
  description: string | null;
  notes: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface PointRuleDto {
  id: string;
  materialType: MaterialCategory;
  name: string;
  pointsPerUnit: number;
  estMarketPricePerKg: number;
  minWeightG: number | null;
  maxWeightG: number | null;
  isActive: boolean;
  updatedAt?: string;
}

export interface RewardDto {
  id: string;
  title: string;
  description: string;
  category: RewardCategory;
  pointsCost: number;
  imageUrl?: string | null;
  stock: number;
  isActive: boolean;
}

export interface RedemptionItemDto {
  id: string;
  rewardId: string;
  rewardTitle?: string;
  userId?: string;
  userName?: string;
  voucherCode: string;
  pointsSpent: number;
  status: RedemptionStatus;
  createdAt: string;
}

export interface UserProfileDto {
  id: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  pointsBalance: number;
  totalTransactions: number;
  totalPetCount: number;
  totalAluCount: number;
  totalCupCount: number;
  totalWeightKg: number;
}

export interface UserSummaryDto {
  pointsBalance: number;
  categoryCounts: {
    PET: number;
    ALUMINUM: number;
    CUP: number;
  };
  recentTransactions: TransactionSummaryDto[];
}

export interface AdminDashboardDto {
  totalPetKg: number;
  totalPetUnits: number;
  totalAluKg: number;
  totalAluUnits: number;
  totalCupKg: number;
  totalCupUnits: number;
  cleanRecyclingRatePct: number;
  trend14Days: Array<{
    date: string;
    acceptedCount: number;
    rejectedCount: number;
    weightKg: number;
  }>;
  materialSplit: {
    PET: number;
    ALUMINUM: number;
    CUP: number;
  };
  recentTransactions: TransactionSummaryDto[];
}

export interface AdminAnalyticsDto {
  materialStats: Array<{
    materialType: MaterialCategory;
    units: number;
    kg: number;
  }>;
  cvAccuracyPct: number;
  rejectionBreakdown: Array<{
    reason: string;
    count: number;
  }>;
}

export interface AdminBatchesDto {
  batches: BatchDto[];
  priorityMachines: MachineDto[];
}

// Legacy aliases preserved for backward compatibility
export type MaterialBatch = BatchDto;
export type AnomalyEvent = AnomalyEventDto;
export type MaterialPointRule = PointRuleDto;
export type RewardItem = RewardDto;
export type UserProfileSummary = UserProfileDto;
