import { listAdminMachines } from '@/server/services/admin-ops-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const machines = await listAdminMachines(ctx.adminSupabase);
    return ok(machines);
  } catch (err) {
    return handleApiError(err);
  }
}
