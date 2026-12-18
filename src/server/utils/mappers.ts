import type {
  AnomalyEventDto,
  AnomalySeverity,
  AnomalyStatus,
  BatchDto,
  BatchStatus,
  DepositSessionDto,
  MachineDto,
  MachineStatus,
  MaterialCategory,
  PointRuleDto,
  RedemptionItemDto,
  RedemptionStatus,
  RewardCategory,
  RewardDto,
  SessionClosedReason,
  SessionStatus,
  TransactionDetailDto,
  TransactionStatus,
  TransactionSummaryDto,
  UserProfileDto,
  UserRole,
  VerificationStages,
} from '@/types';

export interface DbMachineRow {
  id: string;
  machine_code: string;
  name: string;
  zone: string;
  address?: string | null;
  operating_hours?: string | null;
  lat: number;
  lng: number;
  status: MachineStatus;
  pet_count: number;
  pet_cap: number;
  pet_kg: number;
  alu_count: number;
  alu_cap: number;
  alu_kg: number;
  cup_count: number;
  cup_cap: number;
  cup_kg: number;
  temp_c?: number | null;
  wifi_rssi?: number | string | null;
  cv_model?: string | null;
  uptime_pct?: number | null;
  last_heartbeat?: string | null;
}

export function parseWifiRssi(raw: number | string | null | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  if (typeof raw === 'string') {
    const match = /-?\d+/.exec(raw);
    if (match) return Number.parseInt(match[0], 10);
  }
  return null;
}

export function mapMachineDto(row: DbMachineRow): MachineDto {
  return {
    id: row.id,
    machineCode: row.machine_code,
    name: row.name,
    zone: row.zone,
    address: row.address ?? null,
    lat: Number(row.lat),
    lng: Number(row.lng),
    status: row.status,
    petCount: Number(row.pet_count ?? 0),
    petCapacity: Number(row.pet_cap ?? 80),
    petWeightKg: Number(Number(row.pet_kg ?? 0).toFixed(4)),
    aluCount: Number(row.alu_count ?? 0),
    aluCapacity: Number(row.alu_cap ?? 80),
    aluWeightKg: Number(Number(row.alu_kg ?? 0).toFixed(4)),
    cupCount: Number(row.cup_count ?? 0),
    cupCapacity: Number(row.cup_cap ?? 80),
    cupWeightKg: Number(Number(row.cup_kg ?? 0).toFixed(4)),
    operatingHours: row.operating_hours ?? '06:00 - 21:00 WIB',
    tempC: row.temp_c !== null && row.temp_c !== undefined ? Number(row.temp_c) : null,
    wifiRssi: parseWifiRssi(row.wifi_rssi),
    cvModel: row.cv_model ?? null,
    uptimePct:
      row.uptime_pct !== null && row.uptime_pct !== undefined ? Number(row.uptime_pct) : null,
    lastHeartbeatAt: row.last_heartbeat ?? null,
  };
}

export interface DbSessionRow {
  id: string;
  machine_id: string;
  user_id: string;
  status: SessionStatus;
  closed_reason: SessionClosedReason | null;
  created_at: string;
  last_activity_at: string;
  closed_at: string | null;
}

export function mapDepositSessionDto(row: DbSessionRow): DepositSessionDto {
  return {
    id: row.id,
    machineId: row.machine_id,
    userId: row.user_id,
    status: row.status,
    closedReason: row.closed_reason ?? null,
    startedAt: row.created_at,
    lastActivityAt: row.last_activity_at,
    endedAt: row.closed_at ?? null,
  };
}

export interface DbTransactionRow {
  id: string;
  transaction_code: string;
  idempotency_key: string;
  machine_id: string;
  session_id: string;
  batch_id?: string | null;
  material_type: MaterialCategory;
  status: TransactionStatus;
  weight_grams: number;
  metal_detected: boolean;
  vision_confidence: number;
  model_version: string;
  verification_stages: VerificationStages;
  cycle_duration_ms: number | null;
  points_awarded: number;
  reject_reason: string | null;
  machine_timestamp: string;
  created_at: string;
}

export function mapTransactionSummaryDto(row: DbTransactionRow): TransactionSummaryDto {
  return {
    id: row.id,
    transactionCode: row.transaction_code,
    materialType: row.material_type,
    status: row.status,
    weightGrams: Number(row.weight_grams ?? 0),
    pointsAwarded: Number(row.points_awarded ?? 0),
    machineId: row.machine_id,
    sessionId: row.session_id,
    createdAt: row.created_at,
  };
}

export function mapTransactionDetailDto(row: DbTransactionRow): TransactionDetailDto {
  return {
    ...mapTransactionSummaryDto(row),
    idempotencyKey: row.idempotency_key,
    verificationStages: row.verification_stages ?? {
      qrAuthorized: true,
      aiInspected: false,
      weightValidated: false,
      actuatorConfirmed: false,
      ledgerRecorded: false,
    },
    modelVersion: row.model_version,
    visionConfidence: Number(row.vision_confidence ?? 0),
    metalDetected: Boolean(row.metal_detected),
    cycleDurationMs: row.cycle_duration_ms !== null ? Number(row.cycle_duration_ms) : null,
    rejectReason: row.reject_reason ?? null,
    machineTimestamp: row.machine_timestamp,
  };
}

export interface DbBatchRow {
  id: string;
  batch_code: string;
  machine_id: string;
  material_type: Exclude<MaterialCategory, 'UNKNOWN'>;
  status: BatchStatus;
  machine_total_weight_g: number;
  physical_weight_g: number | null;
  weight_diff_pct: number | null;
  is_anomaly: boolean;
  container_count: number;
  destination_partner: string | null;
  notes: string | null;
  created_at: string;
  closed_at: string | null;
  handed_over_at: string | null;
}

export function mapBatchDto(row: DbBatchRow): BatchDto {
  return {
    id: row.id,
    batchCode: row.batch_code,
    machineId: row.machine_id,
    materialType: row.material_type,
    status: row.status,
    sensorWeightG: Number(row.machine_total_weight_g ?? 0),
    physicalWeightG:
      row.physical_weight_g !== null && row.physical_weight_g !== undefined
        ? Number(row.physical_weight_g)
        : null,
    weightDiffPct:
      row.weight_diff_pct !== null && row.weight_diff_pct !== undefined
        ? Number(row.weight_diff_pct)
        : null,
    isAnomaly: Boolean(row.is_anomaly),
    itemCount: Number(row.container_count ?? 0),
    destinationPartner: row.destination_partner ?? null,
    notes: row.notes ?? null,
    createdAt: row.created_at,
    sealedAt: row.closed_at ?? null,
    deliveredAt: row.handed_over_at ?? null,
  };
}

export interface DbAnomalyRow {
  id: string;
  code: string;
  type: string;
  severity: AnomalySeverity;
  machine_id: string;
  transaction_id: string | null;
  batch_id: string | null;
  description: string;
  status: AnomalyStatus;
  notes: string | null;
  occurred_at: string;
  resolved_at: string | null;
}

const ANOMALY_TYPE_TITLES: Record<string, string> = {
  CYCLE_SLA_EXCEEDED: 'Siklus Mesin Melebihi SLA 8 Detik',
  CONTAMINATION_OR_REJECT: 'Kemasan Ditolak / Indikasi Kontaminasi',
  WEIGHT_DEVIATION: 'Deviasi Berat Fisik Batch (> 5%)',
};

export function mapAnomalyDto(row: DbAnomalyRow): AnomalyEventDto {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    machineId: row.machine_id,
    batchId: row.batch_id ?? null,
    transactionId: row.transaction_id ?? null,
    severity: row.severity,
    status: row.status,
    title: ANOMALY_TYPE_TITLES[row.type] ?? row.type,
    description: row.description ?? null,
    notes: row.notes ?? null,
    createdAt: row.occurred_at,
    resolvedAt: row.resolved_at ?? null,
  };
}

export interface DbPointRuleRow {
  id: string;
  material_type: MaterialCategory;
  name: string;
  points_per_unit: number;
  est_market_price_per_kg: number;
  min_weight_g: number | null;
  max_weight_g: number | null;
  is_active: boolean;
  updated_at?: string;
}

export function mapPointRuleDto(row: DbPointRuleRow): PointRuleDto {
  return {
    id: row.id,
    materialType: row.material_type,
    name: row.name,
    pointsPerUnit: Number(row.points_per_unit ?? 0),
    estMarketPricePerKg: Number(row.est_market_price_per_kg ?? 0),
    minWeightG: row.min_weight_g !== null ? Number(row.min_weight_g) : null,
    maxWeightG: row.max_weight_g !== null ? Number(row.max_weight_g) : null,
    isActive: Boolean(row.is_active),
    updatedAt: row.updated_at,
  };
}

export interface DbRewardRow {
  id: string;
  title: string;
  description: string;
  category: RewardCategory;
  points_cost: number;
  image_url?: string | null;
  stock: number;
  is_active: boolean;
}

export function mapRewardDto(row: DbRewardRow): RewardDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    category: row.category,
    pointsCost: Number(row.points_cost),
    imageUrl: row.image_url ?? null,
    stock: Number(row.stock ?? 0),
    isActive: Boolean(row.is_active),
  };
}

export interface DbRedemptionRow {
  id: string;
  user_id?: string;
  reward_id: string;
  voucher_code: string;
  points_spent: number;
  status: RedemptionStatus;
  created_at: string;
  rewards?: { title?: string } | Array<{ title?: string }> | null;
  profiles?: { full_name?: string } | Array<{ full_name?: string }> | null;
}

export function mapRedemptionDto(row: DbRedemptionRow): RedemptionItemDto {
  const joinedTitle = Array.isArray(row.rewards)
    ? row.rewards[0]?.title
    : row.rewards?.title;
  const joinedUserName = Array.isArray(row.profiles)
    ? row.profiles[0]?.full_name
    : row.profiles?.full_name;

  return {
    id: row.id,
    rewardId: row.reward_id,
    ...(joinedTitle ? { rewardTitle: joinedTitle } : {}),
    ...(row.user_id ? { userId: row.user_id } : {}),
    ...(joinedUserName ? { userName: joinedUserName } : {}),
    voucherCode: row.voucher_code,
    pointsSpent: Number(row.points_spent),
    status: row.status,
    createdAt: row.created_at,
  };
}

export interface DbProfileAggregate {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  points_balance: number;
}

export function mapUserProfileDto(
  profile: DbProfileAggregate,
  aggregates: {
    totalTransactions: number;
    totalPetCount: number;
    totalAluCount: number;
    totalCupCount: number;
    totalWeightKg: number;
  }
): UserProfileDto {
  return {
    id: profile.id,
    fullName: profile.full_name,
    phone: profile.phone ?? null,
    avatarUrl: profile.avatar_url ?? null,
    role: profile.role,
    pointsBalance: Number(profile.points_balance ?? 0),
    totalTransactions: aggregates.totalTransactions,
    totalPetCount: aggregates.totalPetCount,
    totalAluCount: aggregates.totalAluCount,
    totalCupCount: aggregates.totalCupCount,
    totalWeightKg: Number(aggregates.totalWeightKg.toFixed(4)),
  };
}
