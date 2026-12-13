import type { NextRequest } from 'next/server';
import { completeSessionByUser } from '@/server/services/session-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';
import { uuidSchema } from '@/server/validators';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireUser();
    const { id } = await context.params;
    const validId = uuidSchema.parse(id);
    const session = await completeSessionByUser(
      ctx.adminSupabase,
      ctx.user.id,
      ctx.profile.role,
      validId
    );
    return ok(session);
  } catch (err) {
    return handleApiError(err);
  }
}
