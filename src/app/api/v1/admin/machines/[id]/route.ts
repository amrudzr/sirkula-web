import type { NextRequest } from 'next/server';
import { updateAdminMachine } from '@/server/services/admin-ops-service';
import { handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { requireAdmin } from '@/server/utils/auth-guard';
import { adminUpdateMachineRequestSchema, uuidSchema } from '@/server/validators';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAdmin();
    const { id } = await context.params;
    const validId = uuidSchema.parse(id);
    const body = await parseJsonBody(req, adminUpdateMachineRequestSchema);
    const updated = await updateAdminMachine(ctx.adminSupabase, validId, body);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
