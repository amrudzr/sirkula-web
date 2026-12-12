import type { NextRequest } from 'next/server';
import { createAdminSupabaseClient } from '@/server/supabase/admin';
import { getPublicMachineById } from '@/server/services/session-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { uuidSchema } from '@/server/validators';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const validId = uuidSchema.parse(id);
    const adminSupabase = createAdminSupabaseClient();
    const machine = await getPublicMachineById(adminSupabase, validId);
    return ok(machine);
  } catch (err) {
    return handleApiError(err);
  }
}
