import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminBatchesDto,
  AnomalyEventDto,
  AnomalySeverity,
  AnomalyStatus,
  BatchDto,
  BatchStatus,
  MachineDto,
  MaterialCategory,
  PointRuleDto,
  RedemptionItemDto,
  RewardCategory,
  RewardDto,
} from '@/types';
import { ApiError } from '@/server/utils/api-response';
import {
  type DbAnomalyRow,
  type DbBatchRow,
  type DbMachineRow,
  type DbPointRuleRow,
  type DbRedemptionRow,
  type DbRewardRow,
  mapAnomalyDto,
  mapBatchDto,
  mapMachineDto,
  mapPointRuleDto,
  mapRedemptionDto,
  mapRewardDto,
} from '@/server/utils/mappers';
import { PUBLIC_MACHINE_COLUMNS } from './session-service';

export async function listAdminMachines(
  adminSupabase: SupabaseClient
): Promise<MachineDto[]> {
  const { data, error } = await adminSupabase
    .from('machines')
    .select(PUBLIC_MACHINE_COLUMNS)
    .order('machine_code', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => mapMachineDto(row as DbMachineRow));
}

export async function updateAdminMachine(
  adminSupabase: SupabaseClient,
  machineId: string,
  input: { status?: 'online' | 'maintenance' | 'offline'; resetBins?: boolean }
): Promise<MachineDto> {
  const patch: Record<string, unknown> = {};
  if (input.status !== undefined) {
    patch.status = input.status;
  }
  if (input.resetBins) {
    patch.pet_count = 0;
    patch.pet_kg = 0;
    patch.alu_count = 0;
    patch.alu_kg = 0;
    patch.cup_count = 0;
    patch.cup_kg = 0;
  }

  const { data, error } = await adminSupabase
    .from('machines')
    .update(patch)
    .eq('id', machineId)
    .select(PUBLIC_MACHINE_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(404, 'MACHINE_NOT_FOUND', 'Mesin RVM tidak ditemukan.');
  }

  return mapMachineDto(data as DbMachineRow);
}

export async function listPointRules(
  adminSupabase: SupabaseClient
): Promise<PointRuleDto[]> {
  const { data, error } = await adminSupabase
    .from('material_point_rules')
    .select('*')
    .order('material_type', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => mapPointRuleDto(row as DbPointRuleRow));
}

export async function updatePointRulesBatch(
  adminSupabase: SupabaseClient,
  adminUserId: string,
  items: Array<{
    id: string;
    pointsPerUnit: number;
    estMarketPricePerKg: number;
    minWeightG?: number | null;
    maxWeightG?: number | null;
  }>
): Promise<PointRuleDto[]> {
  const nowIso = new Date().toISOString();
  const updatedRows: PointRuleDto[] = [];

  for (const item of items) {
    if (
      item.minWeightG !== undefined &&
      item.minWeightG !== null &&
      item.maxWeightG !== undefined &&
      item.maxWeightG !== null &&
      item.minWeightG > item.maxWeightG
    ) {
      throw new ApiError(
        422,
        'INVALID_WEIGHT_RANGE',
        'minWeightG tidak boleh lebih besar dari maxWeightG.'
      );
    }

    const patch: Record<string, unknown> = {
      points_per_unit: item.pointsPerUnit,
      est_market_price_per_kg: item.estMarketPricePerKg,
      updated_by: adminUserId,
      updated_at: nowIso,
    };
    if (item.minWeightG !== undefined && item.minWeightG !== null) {
      patch.min_weight_g = item.minWeightG;
    }
    if (item.maxWeightG !== undefined && item.maxWeightG !== null) {
      patch.max_weight_g = item.maxWeightG;
    }

    const { data, error } = await adminSupabase
      .from('material_point_rules')
      .update(patch)
      .eq('id', item.id)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new ApiError(404, 'POINT_RULE_NOT_FOUND', `Rule poin ${item.id} tidak ditemukan.`);
    }

    updatedRows.push(mapPointRuleDto(data as DbPointRuleRow));
  }

  return updatedRows;
}

export async function togglePointRule(
  adminSupabase: SupabaseClient,
  ruleId: string,
  isActive: boolean,
  adminUserId: string
): Promise<PointRuleDto> {
  const { data, error } = await adminSupabase
    .from('material_point_rules')
    .update({
      is_active: isActive,
      updated_by: adminUserId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', ruleId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(404, 'POINT_RULE_NOT_FOUND', 'Rule poin tidak ditemukan.');
  }

  return mapPointRuleDto(data as DbPointRuleRow);
}

export async function listAdminRewards(
  adminSupabase: SupabaseClient
): Promise<RewardDto[]> {
  const { data, error } = await adminSupabase
    .from('rewards')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => mapRewardDto(row as DbRewardRow));
}

export async function createAdminReward(
  adminSupabase: SupabaseClient,
  input: {
    title: string;
    description: string;
    category: RewardCategory;
    pointsCost: number;
    imageUrl?: string | null;
    stock: number;
    isActive: boolean;
  }
): Promise<RewardDto> {
  const { data, error } = await adminSupabase
    .from('rewards')
    .insert({
      title: input.title,
      description: input.description,
      category: input.category,
      points_cost: input.pointsCost,
      image_url: input.imageUrl ?? null,
      stock: input.stock,
      is_active: input.isActive,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRewardDto(data as DbRewardRow);
}

export async function updateAdminReward(
  adminSupabase: SupabaseClient,
  rewardId: string,
  input: {
    title?: string;
    description?: string;
    category?: RewardCategory;
    pointsCost?: number;
    imageUrl?: string | null;
    stock?: number;
    isActive?: boolean;
  }
): Promise<RewardDto> {
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.category !== undefined) patch.category = input.category;
  if (input.pointsCost !== undefined) patch.points_cost = input.pointsCost;
  if (input.imageUrl !== undefined) patch.image_url = input.imageUrl;
  if (input.stock !== undefined) patch.stock = input.stock;
  if (input.isActive !== undefined) patch.is_active = input.isActive;

  const { data, error } = await adminSupabase
    .from('rewards')
    .update(patch)
    .eq('id', rewardId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(404, 'REWARD_NOT_FOUND', 'Item reward tidak ditemukan.');
  }
  return mapRewardDto(data as DbRewardRow);
}

export async function listAdminRedemptions(
  adminSupabase: SupabaseClient
): Promise<RedemptionItemDto[]> {
  const { data, error } = await adminSupabase
    .from('reward_redemptions')
    .select('id, user_id, reward_id, voucher_code, points_spent, status, created_at, rewards(title), profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;
  return (data ?? []).map((row) => mapRedemptionDto(row as DbRedemptionRow));
}

export async function updateRedemptionStatusAdmin(
  adminSupabase: SupabaseClient,
  redemptionId: string,
  status: 'COMPLETED' | 'CANCELLED'
): Promise<RedemptionItemDto> {
  const { data, error } = await adminSupabase.rpc('update_redemption_status', {
    p_redemption_id: redemptionId,
    p_status: status,
  });

  if (error) throw error;
  return mapRedemptionDto(data as DbRedemptionRow);
}

export async function listAdminBatches(
  adminSupabase: SupabaseClient
): Promise<AdminBatchesDto> {
  const [batchesRes, machinesRes] = await Promise.all([
    adminSupabase
      .from('batches')
      .select('*')
      .order('created_at', { ascending: false }),
    adminSupabase
      .from('machines')
      .select(PUBLIC_MACHINE_COLUMNS)
      .order('machine_code', { ascending: true }),
  ]);

  if (batchesRes.error) throw batchesRes.error;
  if (machinesRes.error) throw machinesRes.error;

  const machines = (machinesRes.data ?? []).map((row) =>
    mapMachineDto(row as DbMachineRow)
  );
  const priorityMachines = machines.filter((m) => {
    const petPct = m.petCapacity > 0 ? (m.petCount / m.petCapacity) * 100 : 0;
    const aluPct = m.aluCapacity > 0 ? (m.aluCount / m.aluCapacity) * 100 : 0;
    const cupPct = m.cupCapacity > 0 ? (m.cupCount / m.cupCapacity) * 100 : 0;
    return petPct >= 60 || aluPct >= 60 || cupPct >= 60;
  });

  return {
    batches: (batchesRes.data ?? []).map((row) => mapBatchDto(row as DbBatchRow)),
    priorityMachines,
  };
}

export async function createAdminBatch(
  adminSupabase: SupabaseClient,
  input: {
    machineId: string;
    materialType: Exclude<MaterialCategory, 'UNKNOWN'>;
    destinationPartner?: string;
    notes?: string;
  }
): Promise<BatchDto> {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const batchCode = `BATCH-${datePart}-${input.materialType}-${suffix}`;

  const { data, error } = await adminSupabase
    .from('batches')
    .insert({
      batch_code: batchCode,
      machine_id: input.machineId,
      material_type: input.materialType,
      status: 'OPEN',
      destination_partner: input.destinationPartner ?? null,
      notes: input.notes ?? null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapBatchDto(data as DbBatchRow);
}

export async function updateAdminBatch(
  adminSupabase: SupabaseClient,
  batchId: string,
  input: {
    status?: BatchStatus;
    physicalWeightG?: number;
    destinationPartner?: string;
    notes?: string;
  }
): Promise<BatchDto> {
  const { data, error } = await adminSupabase.rpc('close_and_verify_batch', {
    p_batch_id: batchId,
    p_status: input.status ?? null,
    p_physical_weight_g: input.physicalWeightG ?? null,
    p_destination_partner: input.destinationPartner ?? null,
    p_notes: input.notes ?? null,
  });

  if (error) throw error;
  return mapBatchDto(data as DbBatchRow);
}

export async function listAdminAnomalies(
  adminSupabase: SupabaseClient,
  query: { status?: AnomalyStatus; severity?: AnomalySeverity }
): Promise<AnomalyEventDto[]> {
  let req = adminSupabase
    .from('anomaly_events')
    .select('*')
    .order('occurred_at', { ascending: false });

  if (query.status) req = req.eq('status', query.status);
  if (query.severity) req = req.eq('severity', query.severity);

  const { data, error } = await req;
  if (error) throw error;
  return (data ?? []).map((row) => mapAnomalyDto(row as DbAnomalyRow));
}

export async function updateAdminAnomaly(
  adminSupabase: SupabaseClient,
  anomalyId: string,
  input: { status: AnomalyStatus; notes?: string }
): Promise<AnomalyEventDto> {
  const patch: Record<string, unknown> = {
    status: input.status,
    resolved_at: input.status === 'RESOLVED' ? new Date().toISOString() : null,
  };
  if (input.notes !== undefined) {
    patch.notes = input.notes;
  }

  const { data, error } = await adminSupabase
    .from('anomaly_events')
    .update(patch)
    .eq('id', anomalyId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new ApiError(404, 'ANOMALY_NOT_FOUND', 'Log anomali tidak ditemukan.');
  }

  return mapAnomalyDto(data as DbAnomalyRow);
}
