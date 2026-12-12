import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminAnalyticsDto,
  AdminDashboardDto,
  MaterialCategory,
  PaginatedTransactionsDto,
  TransactionStatus,
} from '@/types';
import {
  type DbTransactionRow,
  mapTransactionDetailDto,
  mapTransactionSummaryDto,
} from '@/server/utils/mappers';

function toUtcDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  return d.toISOString().slice(0, 10);
}

function buildLast14DateKeys(now = new Date()): string[] {
  const keys: string[] = [];
  for (let offset = 13; offset >= 0; offset--) {
    const d = new Date(now.getTime() - offset * 86_400_000);
    keys.push(toUtcDateKey(d));
  }
  return keys;
}

export async function getAdminDashboard(
  adminSupabase: SupabaseClient
): Promise<AdminDashboardDto> {
  const sinceIso = new Date(Date.now() - 14 * 86_400_000).toISOString();

  const [allTxRes, recentRes] = await Promise.all([
    adminSupabase
      .from('transactions')
      .select('material_type, status, weight_grams, created_at')
      .order('created_at', { ascending: false }),
    adminSupabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  if (allTxRes.error) throw allTxRes.error;
  if (recentRes.error) throw recentRes.error;

  let totalPetUnits = 0;
  let totalPetGrams = 0;
  let totalAluUnits = 0;
  let totalAluGrams = 0;
  let totalCupUnits = 0;
  let totalCupGrams = 0;
  let acceptedTotal = 0;
  let totalCount = 0;

  const dateKeys = buildLast14DateKeys();
  const trendMap = new Map<
    string,
    { date: string; acceptedCount: number; rejectedCount: number; weightKg: number }
  >();
  for (const key of dateKeys) {
    trendMap.set(key, { date: key, acceptedCount: 0, rejectedCount: 0, weightKg: 0 });
  }

  for (const row of allTxRes.data ?? []) {
    totalCount += 1;
    const isAccepted = row.status === 'ACCEPTED';
    const grams = Number(row.weight_grams ?? 0);

    if (isAccepted) {
      acceptedTotal += 1;
      if (row.material_type === 'PET') {
        totalPetUnits += 1;
        totalPetGrams += grams;
      } else if (row.material_type === 'ALUMINUM') {
        totalAluUnits += 1;
        totalAluGrams += grams;
      } else if (row.material_type === 'CUP') {
        totalCupUnits += 1;
        totalCupGrams += grams;
      }
    }

    if (String(row.created_at) >= sinceIso) {
      const bucket = trendMap.get(toUtcDateKey(String(row.created_at)));
      if (bucket) {
        if (isAccepted) {
          bucket.acceptedCount += 1;
          bucket.weightKg = Number((bucket.weightKg + grams / 1000).toFixed(4));
        } else if (row.status === 'REJECTED') {
          bucket.rejectedCount += 1;
        }
      }
    }
  }

  const cleanRecyclingRatePct =
    totalCount > 0 ? Number(((acceptedTotal / totalCount) * 100).toFixed(1)) : 0;

  return {
    totalPetKg: Number((totalPetGrams / 1000).toFixed(2)),
    totalPetUnits,
    totalAluKg: Number((totalAluGrams / 1000).toFixed(2)),
    totalAluUnits,
    totalCupKg: Number((totalCupGrams / 1000).toFixed(2)),
    totalCupUnits,
    cleanRecyclingRatePct,
    trend14Days: dateKeys.map((k) => trendMap.get(k)!),
    materialSplit: {
      PET: totalPetUnits,
      ALUMINUM: totalAluUnits,
      CUP: totalCupUnits,
    },
    recentTransactions: (recentRes.data ?? []).map((row) =>
      mapTransactionSummaryDto(row as DbTransactionRow)
    ),
  };
}

export async function getAdminAnalytics(
  adminSupabase: SupabaseClient
): Promise<AdminAnalyticsDto> {
  const { data, error } = await adminSupabase
    .from('transactions')
    .select('material_type, status, weight_grams, vision_confidence, reject_reason');

  if (error) throw error;

  const statsMap: Record<'PET' | 'ALUMINUM' | 'CUP', { units: number; grams: number }> = {
    PET: { units: 0, grams: 0 },
    ALUMINUM: { units: 0, grams: 0 },
    CUP: { units: 0, grams: 0 },
  };
  const rejectCounts = new Map<string, number>();

  let confSum = 0;
  let confCount = 0;

  for (const row of data ?? []) {
    if (typeof row.vision_confidence === 'number') {
      confSum += row.vision_confidence;
      confCount += 1;
    }

    if (
      row.status === 'ACCEPTED' &&
      (row.material_type === 'PET' ||
        row.material_type === 'ALUMINUM' ||
        row.material_type === 'CUP')
    ) {
      const mat = row.material_type as 'PET' | 'ALUMINUM' | 'CUP';
      statsMap[mat].units += 1;
      statsMap[mat].grams += Number(row.weight_grams ?? 0);
    } else if (row.status === 'REJECTED') {
      const reason =
        (typeof row.reject_reason === 'string' && row.reject_reason.trim()) ||
        'Kontaminasi / Objek Tidak Dikenali';
      rejectCounts.set(reason, (rejectCounts.get(reason) ?? 0) + 1);
    }
  }

  return {
    materialStats: (['PET', 'ALUMINUM', 'CUP'] as const).map((mat) => ({
      materialType: mat,
      units: statsMap[mat].units,
      kg: Number((statsMap[mat].grams / 1000).toFixed(3)),
    })),
    cvAccuracyPct:
      confCount > 0 ? Number(((confSum / confCount) * 100).toFixed(1)) : 0,
    rejectionBreakdown: Array.from(rejectCounts.entries()).map(([reason, count]) => ({
      reason,
      count,
    })),
  };
}

export async function listAdminTransactions(
  adminSupabase: SupabaseClient,
  query: {
    search?: string;
    status?: TransactionStatus;
    material?: MaterialCategory;
    page: number;
    limit: number;
  }
): Promise<PaginatedTransactionsDto> {
  const from = (query.page - 1) * query.limit;
  const to = from + query.limit - 1;

  let req = adminSupabase
    .from('transactions')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (query.status) req = req.eq('status', query.status);
  if (query.material) req = req.eq('material_type', query.material);
  if (query.search) {
    const safe = query.search.replace(/[%_,]/g, '');
    if (safe) {
      req = req.or(
        `transaction_code.ilike.%${safe}%,idempotency_key.ilike.%${safe}%,reject_reason.ilike.%${safe}%`
      );
    }
  }

  const { data, count, error } = await req;
  if (error) throw error;

  return {
    items: (data ?? []).map((row) => mapTransactionDetailDto(row as DbTransactionRow)),
    page: query.page,
    limit: query.limit,
    total: Number(count ?? 0),
  };
}

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportAdminTransactionsCsv(
  adminSupabase: SupabaseClient
): Promise<string> {
  const { data, error } = await adminSupabase
    .from('transactions')
    .select('*, machines(machine_code)')
    .order('created_at', { ascending: false });

  if (error) throw error;

  const headers = [
    'transaction_code',
    'material_type',
    'status',
    'weight_grams',
    'points_awarded',
    'vision_confidence',
    'metal_detected',
    'cycle_duration_ms',
    'model_version',
    'machine_code',
    'session_id',
    'idempotency_key',
    'reject_reason',
    'machine_timestamp',
    'created_at',
  ];

  const lines = [headers.join(',')];
  for (const raw of data ?? []) {
    const row = raw as DbTransactionRow & {
      machines?: { machine_code?: string } | Array<{ machine_code?: string }> | null;
    };
    const machineCode = Array.isArray(row.machines)
      ? row.machines[0]?.machine_code ?? row.machine_id
      : row.machines?.machine_code ?? row.machine_id;

    const cells = [
      row.transaction_code,
      row.material_type,
      row.status,
      row.weight_grams,
      row.points_awarded,
      row.vision_confidence,
      row.metal_detected,
      row.cycle_duration_ms ?? '',
      row.model_version,
      machineCode,
      row.session_id,
      row.idempotency_key,
      row.reject_reason ?? '',
      row.machine_timestamp,
      row.created_at,
    ].map(escapeCsvCell);

    lines.push(cells.join(','));
  }

  return lines.join('\n');
}
