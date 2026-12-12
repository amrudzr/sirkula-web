import type { NextRequest } from 'next/server';
import { listAdminTransactions } from '@/server/services/admin-analytics-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';
import { adminTransactionsQuerySchema } from '@/server/validators';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const query = adminTransactionsQuerySchema.parse({
      search: sp.get('search') || undefined,
      status: sp.get('status') || undefined,
      material: sp.get('material') || undefined,
      page: sp.get('page') || undefined,
      limit: sp.get('limit') || undefined,
    });
    const result = await listAdminTransactions(ctx.adminSupabase, query);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
