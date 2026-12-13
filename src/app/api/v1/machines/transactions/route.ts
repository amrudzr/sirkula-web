import type { NextRequest } from 'next/server';
import { recordMachineDeposit } from '@/server/services/edge-service';
import {
  ApiError,
  created,
  handleApiError,
  parseJsonBody,
} from '@/server/utils/api-response';
import { verifyMachineHeaders } from '@/server/utils/auth-guard';
import { machineTransactionRequestSchema } from '@/server/validators';

export async function POST(req: NextRequest) {
  try {
    const { machine, adminSupabase } = await verifyMachineHeaders(req);
    const body = await parseJsonBody(req, machineTransactionRequestSchema);

    const headerIdempotencyKey = req.headers.get('idempotency-key')?.trim();
    if (headerIdempotencyKey && headerIdempotencyKey !== body.idempotencyKey) {
      throw new ApiError(
        422,
        'IDEMPOTENCY_KEY_MISMATCH',
        'Header Idempotency-Key tidak cocok dengan field idempotencyKey pada payload.'
      );
    }

    const result = await recordMachineDeposit(adminSupabase, machine, body);
    return created(result);
  } catch (err) {
    return handleApiError(err);
  }
}
