import { NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { ZodError, type z } from 'zod';
import type { ErrorResponse } from '@/types';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, { status: 200, ...init });
}

export function created<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, { status: 201, ...init });
}

export function errorResponse(
  status: number,
  error: string,
  message: string,
  details?: Record<string, unknown>
) {
  const payload: ErrorResponse = {
    error,
    message,
    ...(details ? { details } : {}),
  };
  return NextResponse.json(payload, { status });
}

export async function parseJsonBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError(400, 'BAD_REQUEST', 'Payload JSON tidak valid atau kosong.');
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw parsed.error;
  }
  return parsed.data;
}

const CONFLICT_RPC_CODES = new Set([
  'INSUFFICIENT_POINTS',
  'REWARD_OUT_OF_STOCK',
  'REWARD_UNAVAILABLE',
  'REDEMPTION_NOT_PENDING',
  'INVALID_BATCH_TRANSITION',
  'QR_NONCE_ALREADY_USED',
  'ACTIVE_SESSION_EXISTS',
]);

const NOT_FOUND_RPC_CODES = new Set([
  'MACHINE_NOT_FOUND',
  'SESSION_NOT_FOUND',
  'BATCH_NOT_FOUND',
  'REDEMPTION_NOT_FOUND',
  'USER_NOT_FOUND',
]);

function extractErrorMeta(err: unknown): { code?: string; message?: string } {
  if (typeof err === 'object' && err !== null) {
    const record = err as Record<string, unknown>;
    return {
      code: typeof record.code === 'string' ? record.code : undefined,
      message: typeof record.message === 'string' ? record.message : undefined,
    };
  }
  return {};
}

export function handleApiError(err: unknown) {
  unstable_rethrow(err);

  if (err instanceof ApiError) {
    return errorResponse(err.status, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    return errorResponse(422, 'VALIDATION_ERROR', 'Validasi payload gagal.', {
      issues: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        code: issue.code,
        message: issue.message,
      })),
    });
  }

  const meta = extractErrorMeta(err);
  const pgCode = meta.code;
  const msg = meta.message ?? '';

  if (pgCode === '23505') {
    return errorResponse(409, 'CONFLICT', 'Data konflik dengan catatan yang sudah ada.');
  }

  if (pgCode === '23503') {
    return errorResponse(422, 'FOREIGN_KEY_VIOLATION', 'Referensi relasi data tidak ditemukan.');
  }

  for (const conflictCode of CONFLICT_RPC_CODES) {
    if (msg.includes(conflictCode)) {
      return errorResponse(409, conflictCode, `Konflik state operasi: ${conflictCode}.`);
    }
  }

  if (msg.includes('SESSION_NOT_ACTIVE')) {
    return errorResponse(
      422,
      'SESSION_NOT_ACTIVE',
      'Sesi setor tidak aktif atau sudah berakhir/kadaluarsa.'
    );
  }

  if (msg.includes('INVALID_REDEMPTION_STATUS')) {
    return errorResponse(422, 'INVALID_REDEMPTION_STATUS', 'Status penukaran reward tidak valid.');
  }

  for (const notFoundCode of NOT_FOUND_RPC_CODES) {
    if (msg.includes(notFoundCode)) {
      return errorResponse(404, notFoundCode, `Resource tidak ditemukan (${notFoundCode}).`);
    }
  }

  console.error('[SIRKULA API ERROR]', err);
  return errorResponse(500, 'INTERNAL_ERROR', 'Terjadi kesalahan internal pada server.');
}
