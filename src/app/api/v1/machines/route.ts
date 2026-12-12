import { createAdminSupabaseClient } from '@/server/supabase/admin';
import { listPublicMachines } from '@/server/services/session-service';
import { handleApiError, ok } from '@/server/utils/api-response';

export async function GET() {
  try {
    const adminSupabase = createAdminSupabaseClient();
    const machines = await listPublicMachines(adminSupabase);
    return ok(machines);
  } catch (err) {
    return handleApiError(err);
  }
}
