import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DepositSessionDto,
  MachineDto,
  TransactionSummaryDto,
  UserRole,
} from '@/types';
import { ApiError } from '@/server/utils/api-response';
import { verifyQrToken } from '@/server/utils/hmac';
import {
  type DbMachineRow,
  type DbSessionRow,
  type DbTransactionRow,
  mapDepositSessionDto,
  mapMachineDto,
  mapTransactionSummaryDto,
} from '@/server/utils/mappers';

export const PUBLIC_MACHINE_COLUMNS =
  'id, machine_code, name, zone, address, operating_hours, lat, lng, status, pet_count, pet_cap, pet_kg, alu_count, alu_cap, alu_kg, cup_count, cup_cap, cup_kg, temp_c, wifi_rssi, cv_model, uptime_pct, last_heartbeat';

const SESSION_TTL_MS = 120_000;

export async function expireStaleSessions(
  adminSupabase: SupabaseClient,
  machineId?: string
): Promise<void> {
  const nowIso = new Date().toISOString();
  let query = adminSupabase
    .from('deposit_sessions')
    .update({
      status: 'EXPIRED',
      closed_reason: 'IDLE_TIMEOUT',
      closed_at: nowIso,
    })
    .eq('status', 'ACTIVE')
    .lt('expires_at', nowIso);

  if (machineId) {
    query = query.eq('machine_id', machineId);
  }

  const { error } = await query;
  if (error) throw error;
}

export async function listPublicMachines(adminSupabase: SupabaseClient): Promise<MachineDto[]> {
  const { data, error } = await adminSupabase
    .from('machines')
    .select(PUBLIC_MACHINE_COLUMNS)
    .order('machine_code', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => mapMachineDto(row as DbMachineRow));
}

export async function getPublicMachineById(
  adminSupabase: SupabaseClient,
  machineId: string
): Promise<MachineDto> {
  const { data, error } = await adminSupabase
    .from('machines')
    .select(PUBLIC_MACHINE_COLUMNS)
    .eq('id', machineId)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(404, 'MACHINE_NOT_FOUND', 'Mesin RVM tidak ditemukan.');
  }

  return mapMachineDto(data as DbMachineRow);
}

export async function claimDynamicSession(
  adminSupabase: SupabaseClient,
  userId: string,
  qrToken: string,
  options?: { nowMs?: number }
): Promise<{ session: DepositSessionDto }> {
  let machineStatus: string = 'online';

  const verified = await verifyQrToken(
    qrToken,
    async (candidates) => {
      const { data, error } = await adminSupabase
        .from('machines')
        .select('id, machine_code, status, qr_hmac_secret_enc')
        .in('machine_code', candidates)
        .limit(1);

      if (error) throw error;
      if (!data || data.length === 0) return null;

      const row = data[0] as {
        id: string;
        machine_code: string;
        status: string;
        qr_hmac_secret_enc: string | null;
      };
      machineStatus = row.status;
      return {
        machineId: row.id,
        machineCode: row.machine_code,
        secret: row.qr_hmac_secret_enc,
      };
    },
    { nowMs: options?.nowMs }
  );

  if (machineStatus === 'offline' || machineStatus === 'maintenance') {
    throw new ApiError(
      409,
      'MACHINE_UNAVAILABLE',
      `Mesin ${verified.machineCode} sedang dalam status ${machineStatus}.`
    );
  }

  // Lazy expiration so crashed sessions never lock the machine forever
  await expireStaleSessions(adminSupabase, verified.machineId);

  const { data: existingNonce, error: nonceErr } = await adminSupabase
    .from('deposit_sessions')
    .select('id')
    .eq('qr_nonce', verified.qrNonce)
    .maybeSingle();

  if (nonceErr) throw nonceErr;
  if (existingNonce) {
    throw new ApiError(
      409,
      'QR_NONCE_ALREADY_USED',
      'Token QR dinamis ini sudah pernah digunakan. Silakan pindai QR baru di layar mesin.'
    );
  }

  const nowMs = options?.nowMs ?? Date.now();
  const expiresAtIso = new Date(nowMs + SESSION_TTL_MS).toISOString();

  const { data: inserted, error: insertErr } = await adminSupabase
    .from('deposit_sessions')
    .insert({
      user_id: userId,
      machine_id: verified.machineId,
      qr_nonce: verified.qrNonce,
      status: 'ACTIVE',
      expires_at: expiresAtIso,
    })
    .select('*')
    .single();

  if (insertErr) {
    if (insertErr.code === '23505') {
      throw new ApiError(
        409,
        'ACTIVE_SESSION_EXISTS',
        'Mesin RVM sedang digunakan oleh sesi aktif lain.'
      );
    }
    throw insertErr;
  }

  return { session: mapDepositSessionDto(inserted as DbSessionRow) };
}

export async function getSessionDetailForUser(
  adminSupabase: SupabaseClient,
  userId: string,
  role: UserRole,
  sessionId: string
): Promise<{
  session: DepositSessionDto;
  transactions: TransactionSummaryDto[];
  totalSessionPoints: number;
}> {
  const { data: sessionRow, error: sessionErr } = await adminSupabase
    .from('deposit_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();

  if (sessionErr) throw sessionErr;
  if (!sessionRow) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Sesi setor tidak ditemukan.');
  }

  if (sessionRow.user_id !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Anda tidak berhak mengakses sesi pengguna lain.');
  }

  let effectiveSession = sessionRow as DbSessionRow & { expires_at?: string };
  if (
    effectiveSession.status === 'ACTIVE' &&
    effectiveSession.expires_at &&
    new Date(effectiveSession.expires_at).getTime() < Date.now()
  ) {
    const { data: expiredRow, error: expErr } = await adminSupabase
      .from('deposit_sessions')
      .update({
        status: 'EXPIRED',
        closed_reason: 'IDLE_TIMEOUT',
        closed_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .eq('status', 'ACTIVE')
      .select('*')
      .maybeSingle();

    if (expErr) throw expErr;
    if (expiredRow) effectiveSession = expiredRow as DbSessionRow;
  }

  const { data: txRows, error: txErr } = await adminSupabase
    .from('transactions')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (txErr) throw txErr;

  const transactions = (txRows ?? []).map((row) =>
    mapTransactionSummaryDto(row as DbTransactionRow)
  );
  const totalSessionPoints = transactions.reduce(
    (sum, item) => sum + item.pointsAwarded,
    0
  );

  return {
    session: mapDepositSessionDto(effectiveSession),
    transactions,
    totalSessionPoints,
  };
}

export async function completeSessionByUser(
  adminSupabase: SupabaseClient,
  userId: string,
  role: UserRole,
  sessionId: string
): Promise<DepositSessionDto> {
  const { data: sessionRow, error: sessionErr } = await adminSupabase
    .from('deposit_sessions')
    .select('*')
    .eq('id', sessionId)
    .maybeSingle();

  if (sessionErr) throw sessionErr;
  if (!sessionRow) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'Sesi setor tidak ditemukan.');
  }

  if (sessionRow.user_id !== userId && role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Anda tidak berhak menutup sesi pengguna lain.');
  }

  if (sessionRow.status !== 'ACTIVE') {
    throw new ApiError(409, 'SESSION_ALREADY_CLOSED', 'Sesi setor sudah tidak aktif.');
  }

  const { data: updated, error: updateErr } = await adminSupabase
    .from('deposit_sessions')
    .update({
      status: 'COMPLETED',
      closed_reason: 'USER_BUTTON',
      closed_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('status', 'ACTIVE')
    .select('*')
    .maybeSingle();

  if (updateErr) throw updateErr;
  if (!updated) {
    throw new ApiError(409, 'SESSION_ALREADY_CLOSED', 'Sesi setor sudah ditutup.');
  }

  return mapDepositSessionDto(updated as DbSessionRow);
}
