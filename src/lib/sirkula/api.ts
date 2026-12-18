import toast from 'react-hot-toast';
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

export interface ApiToastOptions<T = unknown> {
  silent?: boolean;
  loading?: string;
  success?: string | ((data: T) => string);
  error?: string | ((err: ApiClientError) => string);
  id?: string;
}

export interface ApiRequestInit<T = unknown> extends RequestInit {
  toast?: boolean | ApiToastOptions<T>;
}

function resolveToastMessage<T>(
  value: string | ((arg: T) => string) | undefined,
  arg: T,
  fallback: string
): string {
  if (typeof value === 'function') return value(arg);
  return value ?? fallback;
}

export async function apiFetch<T>(path: string, init?: ApiRequestInit<T>): Promise<T> {
  const { toast: toastConfig, ...fetchInit } = init ?? {};
  const headers = new Headers(fetchInit.headers);
  if (fetchInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (fetchInit.method ?? 'GET').toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD';
  const isBrowser = typeof window !== 'undefined';
  const isSilent =
    !isBrowser ||
    toastConfig === false ||
    (typeof toastConfig === 'object' && Boolean(toastConfig.silent));
  const toastOpts: ApiToastOptions<T> =
    typeof toastConfig === 'object' && toastConfig !== null ? toastConfig : {};

  let loadingToastId: string | undefined;
  if (!isSilent && (isMutation || Boolean(toastOpts.loading))) {
    loadingToastId = toast.loading(
      toastOpts.loading ?? 'Memproses permintaan...',
      toastOpts.id ? { id: toastOpts.id } : undefined
    );
  }

  let res: Response;
  try {
    res = await fetch(path, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...fetchInit,
      headers,
    });
  } catch (err) {
    const netMessage =
      err instanceof Error && err.message
        ? err.message
        : 'Koneksi jaringan terputus. Periksa internet Anda.';
    const apiErr = new ApiClientError(0, 'NETWORK_ERROR', netMessage);
    if (!isSilent) {
      const errorText = resolveToastMessage(toastOpts.error, apiErr, apiErr.message);
      toast.error(
        errorText,
        loadingToastId
          ? { id: loadingToastId }
          : { id: toastOpts.id ?? `api-err:${path}` }
      );
    }
    throw apiErr;
  }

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

    const apiErr = new ApiClientError(res.status, code, message, details);
    if (!isSilent) {
      const errorText = resolveToastMessage(toastOpts.error, apiErr, apiErr.message);
      toast.error(
        errorText,
        loadingToastId
          ? { id: loadingToastId }
          : { id: toastOpts.id ?? `api-err:${path}` }
      );
    }
    throw apiErr;
  }

  const data = (await res.json()) as T;
  if (!isSilent && (isMutation || Boolean(toastOpts.success) || Boolean(loadingToastId))) {
    const successText = resolveToastMessage(toastOpts.success, data, 'Berhasil diproses.');
    toast.success(
      successText,
      loadingToastId
        ? { id: loadingToastId }
        : toastOpts.id
          ? { id: toastOpts.id }
          : undefined
    );
  }

  return data;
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
export const fetchPublicMachines = (init?: ApiRequestInit<MachineDto[]>) =>
  apiFetch<MachineDto[]>('/api/v1/machines', init);
export const fetchPublicMachineById = (id: string, init?: ApiRequestInit<MachineDto>) =>
  apiFetch<MachineDto>(`/api/v1/machines/${id}`, init);
export const fetchUserProfile = (init?: ApiRequestInit<UserProfileDto>) =>
  apiFetch<UserProfileDto>('/api/v1/users/me', init);
export const updateUserProfileApi = (patch: {
  fullName?: string;
  phone?: string | null;
}) =>
  apiFetch<UserProfileDto>('/api/v1/users/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
    toast: {
      loading: 'Menyimpan perubahan profil...',
      success: 'Profil berhasil diperbarui.',
    },
  });
export const fetchUserSummary = (init?: ApiRequestInit<UserSummaryDto>) =>
  apiFetch<UserSummaryDto>('/api/v1/users/me/summary', init);
export const fetchUserTransactions = (
  params?: {
    status?: string;
    material?: string;
    page?: number;
    limit?: number;
  },
  init?: ApiRequestInit<PaginatedTransactionsDto>
) => {
  const sp = new URLSearchParams();
  if (params?.status) sp.set('status', params.status);
  if (params?.material) sp.set('material', params.material);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiFetch<PaginatedTransactionsDto>(
    `/api/v1/users/me/transactions${qs ? `?${qs}` : ''}`,
    init
  );
};
export const fetchUserTransactionDetail = (
  id: string,
  init?: ApiRequestInit<TransactionDetailDto>
) => apiFetch<TransactionDetailDto>(`/api/v1/users/me/transactions/${id}`, init);
export const fetchUserRedemptions = (init?: ApiRequestInit<RedemptionItemDto[]>) =>
  apiFetch<RedemptionItemDto[]>('/api/v1/users/me/redemptions', init);
export const fetchRewardsCatalog = (init?: ApiRequestInit<RewardDto[]>) =>
  apiFetch<RewardDto[]>('/api/v1/rewards', init);
export const redeemRewardApi = (rewardId: string) =>
  apiFetch<{ redemption: RedemptionItemDto; remainingBalance: number }>('/api/v1/redemptions', {
    method: 'POST',
    body: JSON.stringify({ rewardId }),
    toast: {
      loading: 'Menukarkan poin reward...',
      success: (res) => `Penukaran berhasil! Kode voucher: ${res.redemption.voucherCode}`,
    },
  });

export const claimSessionApi = (qrToken: string) =>
  apiFetch<{ session: DepositSessionDto }>('/api/v1/sessions/claim', {
    method: 'POST',
    body: JSON.stringify({ qrToken }),
    toast: {
      loading: 'Menghubungkan ke mesin RVM...',
      success: 'Terhubung ke mesin RVM! Silakan masukkan kemasan.',
    },
  });
export const fetchSessionDetailApi = (
  sessionId: string,
  init?: ApiRequestInit<{
    session: DepositSessionDto;
    transactions: TransactionSummaryDto[];
    totalSessionPoints: number;
  }>
) =>
  apiFetch<{
    session: DepositSessionDto;
    transactions: TransactionSummaryDto[];
    totalSessionPoints: number;
  }>(`/api/v1/sessions/${sessionId}`, init);
export const completeSessionApi = (sessionId: string) =>
  apiFetch<DepositSessionDto>(`/api/v1/sessions/${sessionId}/complete`, {
    method: 'POST',
    toast: {
      loading: 'Menutup sesi setor & mengunci pintu mesin...',
      success: 'Sesi setor selesai dan poin tercatat.',
    },
  });

// Admin APIs
export const fetchAdminDashboard = (init?: ApiRequestInit<AdminDashboardDto>) =>
  apiFetch<AdminDashboardDto>('/api/v1/admin/dashboard', init);
export const fetchAdminAnalytics = (init?: ApiRequestInit<AdminAnalyticsDto>) =>
  apiFetch<AdminAnalyticsDto>('/api/v1/admin/analytics', init);
export const fetchAdminMachines = (init?: ApiRequestInit<MachineDto[]>) =>
  apiFetch<MachineDto[]>('/api/v1/admin/machines', init);
export const patchAdminMachine = (
  id: string,
  body: { status?: 'online' | 'maintenance' | 'offline'; resetBins?: boolean }
) =>
  apiFetch<MachineDto>(`/api/v1/admin/machines/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    toast: {
      loading: 'Memperbarui status unit mesin...',
      success: (m) => `Unit ${m.machineCode} berhasil diperbarui.`,
    },
  });
export const fetchAdminTransactions = (
  params?: {
    search?: string;
    status?: string;
    material?: string;
    page?: number;
    limit?: number;
  },
  init?: ApiRequestInit<PaginatedTransactionsDto>
) => {
  const sp = new URLSearchParams();
  if (params?.search) sp.set('search', params.search);
  if (params?.status) sp.set('status', params.status);
  if (params?.material) sp.set('material', params.material);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return apiFetch<PaginatedTransactionsDto>(
    `/api/v1/admin/transactions${qs ? `?${qs}` : ''}`,
    init
  );
};
export const fetchAdminPointRules = (init?: ApiRequestInit<PointRuleDto[]>) =>
  apiFetch<PointRuleDto[]>('/api/v1/admin/point-rules', init);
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
    toast: {
      loading: 'Menyimpan aturan harga & poin...',
      success: 'Aturan harga pasar dan poin reward berhasil disimpan.',
    },
  });
export const patchAdminPointRuleToggle = (id: string, isActive: boolean) =>
  apiFetch<PointRuleDto>(`/api/v1/admin/point-rules/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
    toast: {
      loading: 'Mengubah status aturan material...',
      success: (r) => `${r.name} kini ${r.isActive ? 'Aktif' : 'Nonaktif'}.`,
    },
  });
export const fetchAdminRewards = (init?: ApiRequestInit<RewardDto[]>) =>
  apiFetch<RewardDto[]>('/api/v1/admin/rewards', init);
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
    toast: {
      loading: 'Menambahkan reward baru...',
      success: (r) => `Reward "${r.title}" berhasil ditambahkan ke katalog.`,
    },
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
    toast: {
      loading: 'Memperbarui reward...',
      success: (r) => `Reward "${r.title}" berhasil diperbarui.`,
    },
  });
export const fetchAdminRedemptions = (init?: ApiRequestInit<RedemptionItemDto[]>) =>
  apiFetch<RedemptionItemDto[]>('/api/v1/admin/redemptions', init);
export const patchAdminRedemptionStatusApi = (
  id: string,
  status: 'COMPLETED' | 'CANCELLED'
) =>
  apiFetch<RedemptionItemDto>(`/api/v1/admin/redemptions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    toast: {
      loading: 'Memperbarui status klaim voucher...',
      success: (r) =>
        r.status === 'COMPLETED'
          ? `Voucher ${r.voucherCode} diselesaikan.`
          : `Voucher ${r.voucherCode} dibatalkan & poin dikembalikan.`,
    },
  });
export const fetchAdminBatches = (init?: ApiRequestInit<AdminBatchesDto>) =>
  apiFetch<AdminBatchesDto>('/api/v1/admin/batches', init);
export const createAdminBatchApi = (body: {
  machineId: string;
  materialType: 'PET' | 'ALUMINUM' | 'CUP';
  destinationPartner?: string;
  notes?: string;
}) =>
  apiFetch<BatchDto>('/api/v1/admin/batches', {
    method: 'POST',
    body: JSON.stringify(body),
    toast: {
      loading: 'Membuat tiket batch material...',
      success: (b) => `Batch ${b.batchCode} berhasil disimpan.`,
    },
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
    toast: {
      loading: 'Memperbarui status batch...',
      success: (b) =>
        b.isAnomaly
          ? `Batch ${b.batchCode} tercatat anomali (selisih ${b.weightDiffPct?.toFixed(2)}%).`
          : `Batch ${b.batchCode} diperbarui (${b.status}).`,
    },
  });
export const fetchAdminAnomalies = (init?: ApiRequestInit<AnomalyEventDto[]>) =>
  apiFetch<AnomalyEventDto[]>('/api/v1/admin/anomalies', init);
export const patchAdminAnomalyApi = (
  id: string,
  body: { status: 'PENDING' | 'INVESTIGATING' | 'RESOLVED'; notes?: string }
) =>
  apiFetch<AnomalyEventDto>(`/api/v1/admin/anomalies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    toast: {
      loading: 'Memperbarui status anomali...',
      success: (a) => `Anomali ${a.code} diubah menjadi ${a.status}.`,
    },
  });
