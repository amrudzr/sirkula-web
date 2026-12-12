import type { NextRequest } from 'next/server';
import { getSessionDetailForUser } from '@/server/services/session-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';
import { uuidSchema } from '@/server/validators';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireUser();
    const { id } = await context.params;
    const validId = uuidSchema.parse(id);
    const detail = await getSessionDetailForUser(
      ctx.adminSupabase,
      ctx.user.id,
      ctx.profile.role,
      validId
    );
    return ok(detail);
  } catch (err) {
    return handleApiError(err);
  }
}
