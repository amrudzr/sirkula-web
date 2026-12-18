import { listAdminRedemptions } from '@/server/services/admin-ops-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const redemptions = await listAdminRedemptions(ctx.adminSupabase);
    return ok(redemptions);
  } catch (err) {
    return handleApiError(err);
  }
}
