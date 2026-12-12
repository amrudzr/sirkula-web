import { getAdminAnalytics } from '@/server/services/admin-analytics-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const analytics = await getAdminAnalytics(ctx.adminSupabase);
    return ok(analytics);
  } catch (err) {
    return handleApiError(err);
  }
}
