import type { NextRequest } from 'next/server';
import { redeemRewardAtomic } from '@/server/services/reward-service';
import { created, handleApiError, parseJsonBody } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';
import { createRedemptionRequestSchema } from '@/server/validators';

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await parseJsonBody(req, createRedemptionRequestSchema);
    const result = await redeemRewardAtomic(ctx.adminSupabase, ctx.user.id, body.rewardId);
    return created(result);
  } catch (err) {
    return handleApiError(err);
  }
}
