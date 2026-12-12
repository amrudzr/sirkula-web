import type { NextRequest } from 'next/server';
import { listAdminAnomalies } from '@/server/services/admin-ops-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';
import { adminAnomaliesQuerySchema } from '@/server/validators';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const query = adminAnomaliesQuerySchema.parse({
      status: sp.get('status') || undefined,
      severity: sp.get('severity') || undefined,
    });
    const items = await listAdminAnomalies(ctx.adminSupabase, query);
    return ok(items);
  } catch (err) {
    return handleApiError(err);
  }
}
