import crypto from 'node:crypto';
import type { User } from '@supabase/supabase-js';
import type { UserRole } from '@/types';
import { createAdminSupabaseClient } from '@/server/supabase/admin';
import { createServerSupabaseClient } from '@/server/supabase/server';
import { ApiError } from './api-response';
import {
  constantTimeEqual,
  parseSecretMap,
  resolveMachineCodeCandidates,
  resolveSecretFromMap,
} from './hmac';

export interface ProfileRow {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  points_balance: number;
  created_at: string;
  updated_at: string;
}

export interface MachineRow {
  id: string;
  machine_code: string;
  name: string;
  zone: string;
  address: string | null;
  operating_hours: string | null;
  lat: number;
  lng: number;
  status: 'online' | 'warning' | 'offline' | 'maintenance';
  is_mvp: boolean;
  tier: string;
  controller: string;
  cv_model: string;
  sensors: string;
  wifi_rssi: number | string | null;
  temp_c: number;
  uptime_pct: number;
  pet_count: number;
  pet_cap: number;
  pet_kg: number;
  alu_count: number;
  alu_cap: number;
  alu_kg: number;
  cup_count: number;
  cup_cap: number;
  cup_kg: number;
  api_key_hash: string;
  qr_hmac_secret_enc: string;
  last_heartbeat: string | null;
  created_at: string;
}

export interface AuthenticatedContext {
  user: User;
  profile: ProfileRow;
  adminSupabase: ReturnType<typeof createAdminSupabaseClient>;
}

export interface AuthenticatedMachineContext {
  machine: MachineRow;
  adminSupabase: ReturnType<typeof createAdminSupabaseClient>;
}

export function hashMachineApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey, 'utf8').digest('hex');
}

/**
 * Verifies X-Machine-Key with DB `machines.api_key_hash` as primary authority,
 * falling back to `MACHINE_API_KEYS` env map only when DB hash is unset or for dev bootstrap.
 */
export function verifyMachineKeyAgainstRecord(
  providedKey: string,
  dbApiKeyHash: string | null | undefined,
  envSecret: string | null | undefined
): boolean {
  if (!providedKey) return false;
  const providedHash = hashMachineApiKey(providedKey);

  if (dbApiKeyHash && dbApiKeyHash.trim().length > 0) {
    if (constantTimeEqual(providedHash, dbApiKeyHash.trim().toLowerCase())) {
      return true;
    }
  }

  if (envSecret && envSecret.trim().length > 0 && !envSecret.startsWith('replace-with-')) {
    const trimmedEnv = envSecret.trim();
    if (
      constantTimeEqual(providedKey, trimmedEnv) ||
      constantTimeEqual(providedHash, trimmedEnv.toLowerCase())
    ) {
      return true;
    }
  }

  return false;
}

export async function requireUser(): Promise<AuthenticatedContext> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sesi login pengguna tidak valid atau sudah berakhir.');
  }

  const adminSupabase = createAdminSupabaseClient();
  const { data: profile, error: profileError } = await adminSupabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Profil pengguna tidak ditemukan.');
  }

  return {
    user,
    profile: profile as ProfileRow,
    adminSupabase,
  };
}

export async function requireAdmin(): Promise<AuthenticatedContext> {
  const ctx = await requireUser();
  if (ctx.profile.role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Akses ditolak. Endpoint ini khusus role ADMIN.');
  }
  return ctx;
}

export async function verifyMachineHeaders(req: Request): Promise<AuthenticatedMachineContext> {
  const machineCodeHeader = req.headers.get('x-machine-code')?.trim();
  const machineKeyHeader = req.headers.get('x-machine-key')?.trim();

  if (!machineCodeHeader || !machineKeyHeader) {
    throw new ApiError(
      401,
      'UNAUTHORIZED',
      'Header X-Machine-Code dan X-Machine-Key wajib disertakan.'
    );
  }

  const candidates = resolveMachineCodeCandidates(machineCodeHeader);
  const adminSupabase = createAdminSupabaseClient();

  const { data: machines, error } = await adminSupabase
    .from('machines')
    .select('*')
    .in('machine_code', candidates);

  if (error || !machines || machines.length === 0) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Kredensial mesin RVM tidak valid.');
  }

  const machine = machines[0] as MachineRow;
  const envMap = parseSecretMap(process.env.MACHINE_API_KEYS);
  const envSecret = resolveSecretFromMap(envMap, [...candidates, machine.machine_code]);

  const isAuthorized = verifyMachineKeyAgainstRecord(
    machineKeyHeader,
    machine.api_key_hash,
    envSecret
  );

  if (!isAuthorized) {
    throw new ApiError(401, 'UNAUTHORIZED', 'API Key mesin RVM tidak valid.');
  }

  return {
    machine,
    adminSupabase,
  };
}
