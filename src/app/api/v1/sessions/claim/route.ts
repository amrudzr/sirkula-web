import type { NextRequest } from 'next/server';
import { claimDynamicSession } from '@/server/services/session-service';
import { created, handleApiError, parseJsonBody } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';
import { claimSessionRequestSchema } from '@/server/validators';

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await parseJsonBody(req, claimSessionRequestSchema);
    const result = await claimDynamicSession(ctx.adminSupabase, ctx.user.id, body.qrToken);
    return created(result);
  } catch (err) {
    return handleApiError(err);
  }
}
