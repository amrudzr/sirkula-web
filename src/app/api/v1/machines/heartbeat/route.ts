import type { NextRequest } from 'next/server';
import { recordMachineHeartbeat } from '@/server/services/edge-service';
import { handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { verifyMachineHeaders } from '@/server/utils/auth-guard';
import { machineHeartbeatRequestSchema } from '@/server/validators';

export async function POST(req: NextRequest) {
  try {
    const { machine, adminSupabase } = await verifyMachineHeaders(req);
    const body = await parseJsonBody(req, machineHeartbeatRequestSchema);
    const updated = await recordMachineHeartbeat(adminSupabase, machine, body);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
