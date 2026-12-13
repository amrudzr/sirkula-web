import type { NextRequest } from 'next/server';
import { createAdminSupabaseClient } from '@/server/supabase/admin';
import { registerUser } from '@/server/services/user-service';
import { created, handleApiError, parseJsonBody } from '@/server/utils/api-response';
import { registerRequestSchema } from '@/server/validators';

export async function POST(req: NextRequest) {
  try {
    const body = await parseJsonBody(req, registerRequestSchema);
    const adminSupabase = createAdminSupabaseClient();
    const result = await registerUser(adminSupabase, body);
    return created(result);
  } catch (err) {
    return handleApiError(err);
  }
}
