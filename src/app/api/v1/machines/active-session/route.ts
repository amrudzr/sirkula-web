import type { NextRequest } from 'next/server';
import { getActiveSessionForMachine } from '@/server/services/edge-service';
import { handleApiError, ok } from '@/server/utils/api-response';
import { verifyMachineHeaders } from '@/server/utils/auth-guard';

export async function GET(req: NextRequest) {
  try {
    const { machine, adminSupabase } = await verifyMachineHeaders(req);
    const result = await getActiveSessionForMachine(adminSupabase, machine.id);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
