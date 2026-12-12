import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  DepositSessionDto,
  MachineDto,
  MachineStatus,
  MaterialCategory,
  TransactionStatus,
  VerificationStages,
} from '@/types';
import { ApiError } from '@/server/utils/api-response';
import type { MachineRow } from '@/server/utils/auth-guard';
import {
  type DbMachineRow,
  type DbSessionRow,
  mapDepositSessionDto,
  mapMachineDto,
} from '@/server/utils/mappers';
import { expireStaleSessions, PUBLIC_MACHINE_COLUMNS } from './session-service';

export interface MachineDepositRpcResult {
  idempotent_replay: boolean;
  transaction_id: string;
  transaction_code: string;
  points_awarded: number;
  status: TransactionStatus;
  batch_id: string | null;
}

export async function getActiveSessionForMachine(
  adminSupabase: SupabaseClient,
  machineId: string
): Promise<{ session: DepositSessionDto | null }> {
  await expireStaleSessions(adminSupabase, machineId);

  const { data, error } = await adminSupabase
    .from('deposit_sessions')
    .select('*')
    .eq('machine_id', machineId)
    .eq('status', 'ACTIVE')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return {
    session: data ? mapDepositSessionDto(data as DbSessionRow) : null,
  };
}

export async function completeSessionByMachine(
  adminSupabase: SupabaseClient,
  machineId: string,
  sessionId: string,
  closedReason: 'MACHINE_BUTTON' | 'IDLE_TIMEOUT' | 'ADMIN_FORCE'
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

  if (sessionRow.machine_id !== machineId) {
    throw new ApiError(
      403,
      'FORBIDDEN',
      'Sesi ini bukan milik unit mesin yang mengirim permintaan.'
    );
  }

  if (sessionRow.status !== 'ACTIVE') {
    throw new ApiError(409, 'SESSION_ALREADY_CLOSED', 'Sesi sudah tidak berstatus ACTIVE.');
  }

  const { data: updated, error: updateErr } = await adminSupabase
    .from('deposit_sessions')
    .update({
      status: 'COMPLETED',
      closed_reason: closedReason,
      closed_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('machine_id', machineId)
    .eq('status', 'ACTIVE')
    .select('*')
    .maybeSingle();

  if (updateErr) throw updateErr;
  if (!updated) {
    throw new ApiError(409, 'SESSION_ALREADY_CLOSED', 'Sesi sudah ditutup.');
  }

  return mapDepositSessionDto(updated as DbSessionRow);
}

export async function recordMachineDeposit(
  adminSupabase: SupabaseClient,
  machine: MachineRow,
  input: {
    sessionId: string;
    idempotencyKey: string;
    materialType: MaterialCategory;
    status: TransactionStatus;
    weightGrams: number;
    metalDetected: boolean;
    visionConfidence: number;
    modelVersion: string;
    cycleDurationMs: number;
    verificationStages: VerificationStages;
    rejectReason?: string | null;
    machineTimestamp: string;
  }
): Promise<MachineDepositRpcResult> {
  const { data, error } = await adminSupabase.rpc('record_machine_deposit', {
    p_machine_code: machine.machine_code,
    p_session_id: input.sessionId,
    p_idempotency_key: input.idempotencyKey,
    p_material_type: input.materialType,
    p_status: input.status,
    p_weight_grams: input.weightGrams,
    p_metal_detected: input.metalDetected,
    p_vision_confidence: input.visionConfidence,
    p_model_version: input.modelVersion,
    p_verification_stages: input.verificationStages,
    p_cycle_duration_ms: input.cycleDurationMs,
    p_reject_reason: input.rejectReason ?? null,
    p_machine_timestamp: input.machineTimestamp,
  });

  if (error) throw error;
  return data as MachineDepositRpcResult;
}

export async function recordMachineHeartbeat(
  adminSupabase: SupabaseClient,
  machine: MachineRow,
  input: {
    status: MachineStatus;
    tempC: number;
    wifiRssi: number;
    cvModel: string;
    uptimePct: number;
    sensorDiagnostics?: Record<string, unknown>;
  }
): Promise<MachineDto> {
  const nowIso = new Date().toISOString();

  const { data, error } = await adminSupabase
    .from('machines')
    .update({
      status: input.status,
      temp_c: input.tempC,
      wifi_rssi: input.wifiRssi,
      cv_model: input.cvModel,
      uptime_pct: input.uptimePct,
      last_heartbeat: nowIso,
    })
    .eq('id', machine.id)
    .select(PUBLIC_MACHINE_COLUMNS)
    .single();

  if (error) throw error;

  if (input.sensorDiagnostics) {
    console.info(
      JSON.stringify({
        event: 'MACHINE_HEARTBEAT_DIAGNOSTICS',
        machineCode: machine.machine_code,
        timestamp: nowIso,
        sensorDiagnostics: input.sensorDiagnostics,
      })
    );
  }

  return mapMachineDto(data as DbMachineRow);
}
