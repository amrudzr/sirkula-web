import { getUserSummary } from '@/server/services/user-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireUser();
    const summary = await getUserSummary(ctx.adminSupabase, ctx.profile);
    return ok(summary);
  } catch (err) {
    return handleApiError(err);
  }
}
