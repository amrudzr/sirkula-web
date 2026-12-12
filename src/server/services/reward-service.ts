import type { SupabaseClient } from '@supabase/supabase-js';
import type { RedemptionStatus, RewardDto } from '@/types';
import { type DbRewardRow, mapRewardDto } from '@/server/utils/mappers';

export interface RedeemRewardRpcResult {
  redemption_id: string;
  voucher_code: string;
  points_spent: number;
  remaining_balance: number;
  status: RedemptionStatus;
}

export async function listActiveRewards(adminSupabase: SupabaseClient): Promise<RewardDto[]> {
  const { data, error } = await adminSupabase
    .from('rewards')
    .select('*')
    .eq('is_active', true)
    .order('points_cost', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => mapRewardDto(row as DbRewardRow));
}

export async function redeemRewardAtomic(
  adminSupabase: SupabaseClient,
  userId: string,
  rewardId: string
): Promise<RedeemRewardRpcResult> {
  const { data, error } = await adminSupabase.rpc('redeem_reward', {
    p_user_id: userId,
    p_reward_id: rewardId,
  });

  if (error) throw error;
  return data as RedeemRewardRpcResult;
}
