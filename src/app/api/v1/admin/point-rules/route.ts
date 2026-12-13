import type { NextRequest } from 'next/server';
import { listPointRules, updatePointRulesBatch } from '@/server/services/admin-ops-service';
import { handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';
import { updatePointRulesRequestSchema } from '@/server/validators';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const rules = await listPointRules(ctx.adminSupabase);
    return ok(rules);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const items = await parseJsonBody(req, updatePointRulesRequestSchema);
    const updated = await updatePointRulesBatch(ctx.adminSupabase, ctx.user.id, items);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
