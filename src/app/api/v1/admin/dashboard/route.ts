import { getAdminDashboard } from '@/server/services/admin-analytics-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const dashboard = await getAdminDashboard(ctx.adminSupabase);
    return ok(dashboard);
  } catch (err) {
    return handleApiError(err);
  }
}
