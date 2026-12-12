import { listActiveRewards } from '@/server/services/reward-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireUser();
    const rewards = await listActiveRewards(ctx.adminSupabase);
    return ok(rewards);
  } catch (err) {
    return handleApiError(err);
  }
}
