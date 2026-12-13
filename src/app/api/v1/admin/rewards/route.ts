import type { NextRequest } from 'next/server';
import { createAdminReward, listAdminRewards } from '@/server/services/admin-ops-service';
import { created, handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';
import { createRewardRequestSchema } from '@/server/validators';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const rewards = await listAdminRewards(ctx.adminSupabase);
    return ok(rewards);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const body = await parseJsonBody(req, createRewardRequestSchema);
    const reward = await createAdminReward(ctx.adminSupabase, body);
    return created(reward);
  } catch (err) {
    return handleApiError(err);
  }
}
