import type { NextRequest } from 'next/server';
import { createAdminBatch, listAdminBatches } from '@/server/services/admin-ops-service';
import { created, handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';
import { createBatchRequestSchema } from '@/server/validators';

export async function GET() {
  try {
    const ctx = await requireAdmin();
    const result = await listAdminBatches(ctx.adminSupabase);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireAdmin();
    const body = await parseJsonBody(req, createBatchRequestSchema);
    const batch = await createAdminBatch(ctx.adminSupabase, body);
    return created(batch);
  } catch (err) {
    return handleApiError(err);
  }
}
