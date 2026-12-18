import type {
  AdminAnalyticsDto,
  AdminBatchesDto,
  AdminDashboardDto,
  AnomalyEventDto,
  BatchDto,
  DepositSessionDto,
  MachineDto,
  MaterialCategory,
  PaginatedTransactionsDto,
  PointRuleDto,
  RedemptionItemDto,
  RewardDto,
  TransactionDetailDto,
  TransactionSummaryDto,
  UserProfileDto,
  UserSummaryDto,
} from '@/types';
import type {
  AnomalyEvent,
  MaterialBatch,
  RewardItem,
  RewardRule,
  RvmMachine,
  Transaction,
} from './types';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...init,
    headers,
  });

  if (!res.ok) {
    let code = 'HTTP_ERROR';
    let message = `Permintaan gagal (${res.status}).`;
    let details: Record<string, unknown> | undefined;

    try {
      const payload = (await res.json()) as {
        error?: string;
        message?: string;
        details?: Record<string, unknown>;
      };
      if (payload.error) code = payload.error;
      if (payload.message) message = payload.message;
      if (payload.details) details = payload.details;
    } catch {
      // keep default error text
    }

    throw new ApiClientError(res.status, code, message, details);
  }

  return (await res.json()) as T;
}

const MATERIAL_LABELS: Record<MaterialCategory, string> = {
  PET: 'Botol Plastik PET',
  ALUMINUM: 'Kaleng Aluminium',
  CUP: 'Plastik Cup Minuman',
  UNKNOWN: 'Objek Ditolak / Kontaminasi',
};

const MACHINE_STATUS_LABELS: Record<MachineDto['status'], string> = {
  online: 'Siap Digunakan',
  warning: 'Hampir Penuh',
  offline: 'Offline',
  maintenance: 'Maintenance',
};

const TX_STATUS_LABELS: Record<TransactionSummaryDto['status'], string> = {
  ACCEPTED: 'Diterima & Terverifikasi',
  REJECTED: 'Ditolak Sensor',
  FAILED: 'Gagal Diproses',
  PENDING: 'Menunggu',
  NEEDS_REVIEW: 'Perlu Review',
  CANCELLED: 'Dibatalkan',
};

const BATCH_STATUS_LABELS: Record<BatchDto['status'], string> = {
  OPEN: 'Terbuka (Aktif)',
  SEALED: 'Disegel Siap Angkut',
  IN_TRANSIT: 'Dalam Perjalanan',
  DELIVERED: 'Tersampaikan',
};

export function formatRelativeHeartbeat(iso: string | null | undefined): string {
  if (!iso) return 'Belum ada sinyal';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'Baru saja';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

export function mapMachineDtoToUi(dto: MachineDto): RvmMachine {
  const maxCapPct = Math.max(
    dto.petCapacity > 0 ? (dto.petCount / dto.petCapacity) * 100 : 0,
    dto.aluCapacity > 0 ? (dto.aluCount / dto.aluCapacity) * 100 : 0,
    dto.cupCapacity > 0 ? (dto.cupCount / dto.cupCapacity) * 100 : 0
  );
  const statusLabel =
    dto.status === 'online' && maxCapPct >= 80
      ? `Hampir Penuh (${Math.round(maxCapPct)}%)`
      : MACHINE_STATUS_LABELS[dto.status];

  return {
    id: dto.id,
    machineCode: dto.machineCode,
    name: dto.name,
    zone: dto.zone,
    address: dto.address ?? undefined,
    operatingHours: dto.operatingHours,
    lat: dto.lat,
    lng: dto.lng,
    status: dto.status,
    statusLabel,
    isMvp: dto.machineCode === 'RVM-UNS-01',
    tier: 'V1 AIoT',
    controller: 'NVIDIA Jetson + ESP32 DevKit V1',
    cvModel: dto.cvModel ?? 'SirkulaCV-v1.0',
    sensors: 'Webcam C270 + HX711 + LJ12A3-4-Z/BX',
    wifiRssi: dto.wifiRssi !== null ? `${dto.wifiRssi} dBm` : '-55 dBm',
    lastSync: formatRelativeHeartbeat(dto.lastHeartbeatAt),
    tempC: dto.tempC ?? 32,
    petCount: dto.petCount,
    petCap: dto.petCapacity,
    petKg: dto.petWeightKg,
    aluCount: dto.aluCount,
    aluCap: dto.aluCapacity,
    aluKg: dto.aluWeightKg,
    cupCount: dto.cupCount,
    cupCap: dto.cupCapacity,
    cupKg: dto.cupWeightKg,
    todayTx: dto.petCount + dto.aluCount + dto.cupCount,
    uptimePct: dto.uptimePct ?? 100,
  };
}

export function mapTransactionDtoToUi(
  dto: TransactionSummaryDto | TransactionDetailDto,
  machineNameMap?: Map<string, string>
): Transaction {
  const detail = dto as Partial<TransactionDetailDto>;
  return {
    id: dto.id,
    transactionCode: dto.transactionCode,
    sessionId: dto.sessionId,
    machineId: dto.machineId,
    machineName: machineNameMap?.get(dto.machineId) ?? dto.machineId,
    timestamp: dto.createdAt,
    material: dto.materialType,
    materialLabel: MATERIAL_LABELS[dto.materialType] ?? dto.materialType,
    weightG: dto.weightGrams,
    weightKg: Number((dto.weightGrams / 1000).toFixed(4)),
    status: dto.status,
    statusLabel: TX_STATUS_LABELS[dto.status] ?? dto.status,
    rewardPoints: dto.pointsAwarded,
    aiConfidence: detail.visionConfidence,
    modelVersion: detail.modelVersion,
    idempotencyKey: detail.idempotencyKey,
    rejectReason: detail.rejectReason ?? undefined,
    cycleDurationMs: detail.cycleDurationMs ?? undefined,
    verificationStages: detail.verificationStages,
  };
}

export function mapPointRuleDtoToUi(dto: PointRuleDto): RewardRule {
  return {
    id: dto.id,
    material: dto.materialType,
    name: dto.name,
    pointsPerUnit: dto.pointsPerUnit,
    estMarketPricePerKg: dto.estMarketPricePerKg,
    minWeightG: dto.minWeightG ?? undefined,
    maxWeightG: dto.maxWeightG ?? undefined,
    enabled: dto.isActive,
    effectiveFrom: dto.updatedAt ?? new Date().toISOString(),
  };
}

export function mapRewardDtoToUi(dto: RewardDto): RewardItem {
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description,
    category: dto.category,
    pointsRequired: dto.pointsCost,
    imageUrl: dto.imageUrl ?? undefined,
    stock: dto.stock,
    isAvailable: dto.isActive && dto.stock > 0,
  };
}

export function mapBatchDtoToUi(
  dto: BatchDto,
  machineNameMap?: Map<string, string>
): MaterialBatch {
  return {
    id: dto.id,
    batchCode: dto.batchCode,
    material: dto.materialType,
    totalWeightKg: Number((dto.sensorWeightG / 1000).toFixed(3)),
    machineTotalWeightG: dto.sensorWeightG,
    physicalWeightG: dto.physicalWeightG,
    weightDiffPct: dto.weightDiffPct,
    isAnomaly: dto.isAnomaly,
    containerCount: dto.itemCount,
    sourceMachineId: dto.machineId,
    sourceMachineName: machineNameMap?.get(dto.machineId) ?? dto.machineId,
    destinationPartner: dto.destinationPartner ?? 'Belum ditentukan',
    status: dto.status,
    statusLabel: BATCH_STATUS_LABELS[dto.status] ?? dto.status,
    createdAt: dto.createdAt,
    handedOverAt: dto.deliveredAt ?? undefined,
    notes: dto.notes ?? undefined,
  };
}

export function mapAnomalyDtoToUi(
  dto: AnomalyEventDto,
  machineNameMap?: Map<string, string>
): AnomalyEvent {
  return {
    id: dto.id,
    code: dto.code,
    type: dto.title || dto.type,
    severity: dto.severity,
    machineId: dto.machineId,
    machineName: machineNameMap?.get(dto.machineId) ?? dto.machineId,
    batchId: dto.batchId,
    transactionId: dto.transactionId,
    description: dto.description ?? '',
    occurredAt: dto.createdAt,
    status: dto.status,
    actionStatus:
      dto.status === 'RESOLVED'
        ? 'Selesai'
        : dto.status === 'INVESTIGATING'
          ? 'Diproses'
          : 'Dibuka',
    resolvedAt: dto.resolvedAt ?? undefined,
    notes: dto.notes ?? undefined,
  };
}

// Public & User APIs
export const fetchPublicMachines = () => apiFetch<MachineDto[]>('/api/v1/machines');
export const fetchPublicMachineById = (id: string) => apiFetch<MachineDto>(`/api/v1/machines/${id}`);
export const fetchUserProfile = () => apiFetch<UserProfileDto>('/api/v1/users/me');
export const updateUserProfileApi = (patch: {
  fullName?: string;
  phone?: string | null;
}) =>
  apiFetch<UserProfileDto>('/api/v1/users/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
export const fetchUserSummary = () => apiFetch<UserSummaryDto>('/api/v1/users/me/summary');
export const fetchUserTransactions = (params?: {
  status?: string;
  material?: string;
  page?: number;
  limit?: number;
}) => {
  const sp = new URLSearchParams();
  if (params?.status) sp.set('status', params.status);
  if (params?.material) sp.set('material', params.material);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiFetch<PaginatedTransactionsDto>(`/api/v1/users/me/transactions${qs ? `?${qs}` : ''}`);
};
export const fetchUserTransactionDetail = (id: string) =>
  apiFetch<TransactionDetailDto>(`/api/v1/users/me/transactions/${id}`);
export const fetchUserRedemptions = () => apiFetch<RedemptionItemDto[]>('/api/v1/users/me/redemptions');
export const fetchRewardsCatalog = () => apiFetch<RewardDto[]>('/api/v1/rewards');
export const redeemRewardApi = (rewardId: string) =>
  apiFetch<{ redemption: RedemptionItemDto; remainingBalance: number }>('/api/v1/redemptions', {
    method: 'POST',
    body: JSON.stringify({ rewardId }),
  });

export const claimSessionApi = (qrToken: string) =>
  apiFetch<{ session: DepositSessionDto }>('/api/v1/sessions/claim', {
    method: 'POST',
    body: JSON.stringify({ qrToken }),
  });
export const fetchSessionDetailApi = (sessionId: string) =>
  apiFetch<{
    session: DepositSessionDto;
    transactions: TransactionSummaryDto[];
    totalSessionPoints: number;
  }>(`/api/v1/sessions/${sessionId}`);
export const completeSessionApi = (sessionId: string) =>
  apiFetch<DepositSessionDto>(`/api/v1/sessions/${sessionId}/complete`, {
    method: 'POST',
  });

// Admin APIs
export const fetchAdminDashboard = () => apiFetch<AdminDashboardDto>('/api/v1/admin/dashboard');
export const fetchAdminAnalytics = () => apiFetch<AdminAnalyticsDto>('/api/v1/admin/analytics');
export const fetchAdminMachines = () => apiFetch<MachineDto[]>('/api/v1/admin/machines');
export const patchAdminMachine = (
  id: string,
  body: { status?: 'online' | 'maintenance' | 'offline'; resetBins?: boolean }
) =>
  apiFetch<MachineDto>(`/api/v1/admin/machines/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
export const fetchAdminTransactions = (params?: {
  search?: string;
  status?: string;
  material?: string;
  page?: number;
  limit?: number;
}) => {
  const sp = new URLSearchParams();
  if (params?.search) sp.set('search', params.search);
  if (params?.status) sp.set('status', params.status);
  if (params?.material) sp.set('material', params.material);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiFetch<PaginatedTransactionsDto>(`/api/v1/admin/transactions${qs ? `?${qs}` : ''}`);
};
export const fetchAdminPointRules = () => apiFetch<PointRuleDto[]>('/api/v1/admin/point-rules');
export const putAdminPointRules = (
  items: Array<{
    id: string;
    pointsPerUnit: number;
    estMarketPricePerKg: number;
    minWeightG?: number | null;
    maxWeightG?: number | null;
  }>
) =>
  apiFetch<PointRuleDto[]>('/api/v1/admin/point-rules', {
    method: 'PUT',
    body: JSON.stringify(items),
  });
export const patchAdminPointRuleToggle = (id: string, isActive: boolean) =>
  apiFetch<PointRuleDto>(`/api/v1/admin/point-rules/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
export const fetchAdminRewards = () => apiFetch<RewardDto[]>('/api/v1/admin/rewards');
export const createAdminRewardApi = (body: {
  title: string;
  description: string;
  category: RewardDto['category'];
  pointsCost: number;
  imageUrl?: string | null;
  stock: number;
  isActive: boolean;
}) =>
  apiFetch<RewardDto>('/api/v1/admin/rewards', {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const patchAdminRewardApi = (
  id: string,
  body: {
    title?: string;
    description?: string;
    category?: RewardDto['category'];
    pointsCost?: number;
    imageUrl?: string | null;
    stock?: number;
    isActive?: boolean;
  }
) =>
  apiFetch<RewardDto>(`/api/v1/admin/rewards/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
export const fetchAdminRedemptions = () =>
  apiFetch<RedemptionItemDto[]>('/api/v1/admin/redemptions');
export const patchAdminRedemptionStatusApi = (
  id: string,
  status: 'COMPLETED' | 'CANCELLED'
) =>
  apiFetch<RedemptionItemDto>(`/api/v1/admin/redemptions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
export const fetchAdminBatches = () => apiFetch<AdminBatchesDto>('/api/v1/admin/batches');
export const createAdminBatchApi = (body: {
  machineId: string;
  materialType: 'PET' | 'ALUMINUM' | 'CUP';
  destinationPartner?: string;
  notes?: string;
}) =>
  apiFetch<BatchDto>('/api/v1/admin/batches', {
    method: 'POST',
    body: JSON.stringify(body),
  });
export const patchAdminBatchApi = (
  id: string,
  body: {
    status?: 'OPEN' | 'SEALED' | 'IN_TRANSIT' | 'DELIVERED';
    physicalWeightG?: number;
    destinationPartner?: string;
    notes?: string;
  }
) =>
  apiFetch<BatchDto>(`/api/v1/admin/batches/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
export const fetchAdminAnomalies = () => apiFetch<AnomalyEventDto[]>('/api/v1/admin/anomalies');
export const patchAdminAnomalyApi = (
  id: string,
  body: { status: 'PENDING' | 'INVESTIGATING' | 'RESOLVED'; notes?: string }
) =>
  apiFetch<AnomalyEventDto>(`/api/v1/admin/anomalies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
