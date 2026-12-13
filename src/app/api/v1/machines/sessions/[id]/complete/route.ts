import type { NextRequest } from 'next/server';
import { completeSessionByMachine } from '@/server/services/edge-service';
import { handleApiError, ok, parseJsonBody } from '@/server/utils/api-response';
import { verifyMachineHeaders } from '@/server/utils/auth-guard';
import { machineCompleteSessionRequestSchema, uuidSchema } from '@/server/validators';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { machine, adminSupabase } = await verifyMachineHeaders(req);
    const { id } = await context.params;
    const validSessionId = uuidSchema.parse(id);
    const body = await parseJsonBody(req, machineCompleteSessionRequestSchema);
    const session = await completeSessionByMachine(
      adminSupabase,
      machine.id,
      validSessionId,
      body.closedReason
    );
    return ok(session);
  } catch (err) {
    return handleApiError(err);
  }
}
