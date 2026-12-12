import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  MaterialCategory,
  PaginatedTransactionsDto,
  RedemptionItemDto,
  TransactionDetailDto,
  TransactionStatus,
  UserProfileDto,
  UserRole,
  UserSummaryDto,
} from '@/types';
import type { ProfileRow } from '@/server/utils/auth-guard';
import { ApiError } from '@/server/utils/api-response';
import {
  type DbRedemptionRow,
  type DbTransactionRow,
  mapRedemptionDto,
  mapTransactionDetailDto,
  mapTransactionSummaryDto,
  mapUserProfileDto,
} from '@/server/utils/mappers';

export async function registerUser(
  adminSupabase: SupabaseClient,
  input: { name: string; email: string; phone: string; password: string }
): Promise<{ user: { id: string; email: string }; profile: UserProfileDto }> {
  const { data, error } = await adminSupabase.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.name,
      phone: input.phone,
    },
  });

  if (error) {
    const lower = error.message.toLowerCase();
    if (
      lower.includes('already') ||
      lower.includes('exists') ||
      lower.includes('registered') ||
      error.status === 422
    ) {
      throw new ApiError(409, 'EMAIL_ALREADY_EXISTS', 'Email sudah terdaftar.');
    }
    throw error;
  }

  const createdUser = data.user;
  if (!createdUser || !createdUser.email) {
    throw new ApiError(500, 'AUTH_CREATE_FAILED', 'Gagal membuat akun pengguna.');
  }

  let { data: profile } = await adminSupabase
    .from('profiles')
    .select('*')
    .eq('id', createdUser.id)
    .maybeSingle();

  if (!profile) {
    const { data: upserted, error: upsertError } = await adminSupabase
      .from('profiles')
      .upsert(
        {
          id: createdUser.id,
          full_name: input.name,
          phone: input.phone,
          role: 'USER',
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (upsertError) throw upsertError;
    profile = upserted;
  }

  return {
    user: { id: createdUser.id, email: createdUser.email },
    profile: mapUserProfileDto(profile as ProfileRow, {
      totalTransactions: 0,
      totalPetCount: 0,
      totalAluCount: 0,
      totalCupCount: 0,
      totalWeightKg: 0,
    }),
  };
}

export async function computeUserImpact(
  adminSupabase: SupabaseClient,
  userId: string
): Promise<{
  totalTransactions: number;
  totalPetCount: number;
  totalAluCount: number;
  totalCupCount: number;
  totalWeightKg: number;
}> {
  const { data, error } = await adminSupabase
    .from('transactions')
    .select('material_type, status, weight_grams, deposit_sessions!inner(user_id)')
    .eq('deposit_sessions.user_id', userId)
    .eq('status', 'ACCEPTED');

  if (error) throw error;

  let totalTransactions = 0;
  let totalPetCount = 0;
  let totalAluCount = 0;
  let totalCupCount = 0;
  let totalWeightGrams = 0;

  for (const row of data ?? []) {
    totalTransactions += 1;
    totalWeightGrams += Number(row.weight_grams ?? 0);
    if (row.material_type === 'PET') totalPetCount += 1;
    else if (row.material_type === 'ALUMINUM') totalAluCount += 1;
    else if (row.material_type === 'CUP') totalCupCount += 1;
  }

  return {
    totalTransactions,
    totalPetCount,
    totalAluCount,
    totalCupCount,
    totalWeightKg: totalWeightGrams / 1000,
  };
}

export async function getUserProfileWithImpact(
  adminSupabase: SupabaseClient,
  profile: ProfileRow
): Promise<UserProfileDto> {
  const impact = await computeUserImpact(adminSupabase, profile.id);
  return mapUserProfileDto(profile, impact);
}

export async function updateUserProfile(
  adminSupabase: SupabaseClient,
  profile: ProfileRow,
  input: { fullName?: string; phone?: string | null; avatarUrl?: string | null }
): Promise<UserProfileDto> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.fullName !== undefined) patch.full_name = input.fullName;
  if (input.phone !== undefined) patch.phone = input.phone;
  if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl;

  const { data: updated, error } = await adminSupabase
    .from('profiles')
    .update(patch)
    .eq('id', profile.id)
    .select('*')
    .single();

  if (error) throw error;
  return getUserProfileWithImpact(adminSupabase, updated as ProfileRow);
}

export async function getUserSummary(
  adminSupabase: SupabaseClient,
  profile: ProfileRow
): Promise<UserSummaryDto> {
  const [impact, recentRes] = await Promise.all([
    computeUserImpact(adminSupabase, profile.id),
    adminSupabase
      .from('transactions')
      .select('*, deposit_sessions!inner(user_id)')
      .eq('deposit_sessions.user_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  if (recentRes.error) throw recentRes.error;

  return {
    pointsBalance: Number(profile.points_balance ?? 0),
    categoryCounts: {
      PET: impact.totalPetCount,
      ALUMINUM: impact.totalAluCount,
      CUP: impact.totalCupCount,
    },
    recentTransactions: (recentRes.data ?? []).map((row) =>
      mapTransactionSummaryDto(row as DbTransactionRow)
    ),
  };
}

export async function getUserTransactions(
  adminSupabase: SupabaseClient,
  userId: string,
  query: {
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
    .select('*, deposit_sessions!inner(user_id)', { count: 'exact' })
    .eq('deposit_sessions.user_id', userId)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (query.status) req = req.eq('status', query.status);
  if (query.material) req = req.eq('material_type', query.material);

  const { data, count, error } = await req;
  if (error) throw error;

  return {
    items: (data ?? []).map((row) => mapTransactionDetailDto(row as DbTransactionRow)),
    page: query.page,
    limit: query.limit,
    total: Number(count ?? 0),
  };
}

export async function getUserTransactionDetail(
  adminSupabase: SupabaseClient,
  userId: string,
  role: UserRole,
  transactionId: string
): Promise<TransactionDetailDto> {
  const { data, error } = await adminSupabase
    .from('transactions')
    .select('*, deposit_sessions!inner(user_id)')
    .eq('id', transactionId)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(404, 'TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan.');
  }

  const sessionRel = data.deposit_sessions as
    | { user_id: string }
    | Array<{ user_id: string }>
    | null;
  const ownerId = Array.isArray(sessionRel) ? sessionRel[0]?.user_id : sessionRel?.user_id;

  if (ownerId !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Anda tidak berhak mengakses transaksi pengguna lain.');
  }

  return mapTransactionDetailDto(data as DbTransactionRow);
}

export async function getUserRedemptions(
  adminSupabase: SupabaseClient,
  userId: string
): Promise<RedemptionItemDto[]> {
  const { data, error } = await adminSupabase
    .from('reward_redemptions')
    .select('id, reward_id, voucher_code, points_spent, status, created_at, rewards(title)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => mapRedemptionDto(row as DbRedemptionRow));
}
