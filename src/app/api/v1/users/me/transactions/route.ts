import type { NextRequest } from 'next/server';
import { getUserTransactions } from '@/server/services/user-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';
import { userTransactionsQuerySchema } from '@/server/validators';

export async function GET(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const sp = req.nextUrl.searchParams;
    const query = userTransactionsQuerySchema.parse({
      status: sp.get('status') || undefined,
      material: sp.get('material') || undefined,
      page: sp.get('page') || undefined,
      limit: sp.get('limit') || undefined,
    });
    const result = await getUserTransactions(ctx.adminSupabase, ctx.user.id, query);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
