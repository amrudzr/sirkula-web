import type { NextRequest } from 'next/server';
import { getUserProfileWithImpact, updateUserProfile } from '@/server/services/user-service';
import { handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { requireUser } from '@/server/utils/auth-guard';
import { updateProfileRequestSchema } from '@/server/validators';

export async function GET() {
  try {
    const ctx = await requireUser();
    const profile = await getUserProfileWithImpact(ctx.adminSupabase, ctx.profile);
    return ok(profile);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireUser();
    const body = await parseJsonBody(req, updateProfileRequestSchema);
    const updated = await updateUserProfile(ctx.adminSupabase, ctx.profile, body);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
