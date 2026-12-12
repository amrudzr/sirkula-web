import { getUserRedemptions } from '@/server/services/user-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireUser();
    const items = await getUserRedemptions(ctx.adminSupabase, ctx.user.id);
    return ok(items);
  } catch (err) {
    return handleApiError(err);
  }
}
