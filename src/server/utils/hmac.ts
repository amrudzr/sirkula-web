import crypto from 'node:crypto';
import { ApiError } from './api-response';

export const DEFAULT_QR_TTL_SECONDS = 120;
export const DEFAULT_QR_CLOCK_SKEW_SECONDS = 30;

const MACHINE_CODE_ALIASES: Record<string, string> = {
  M01: 'RVM-UNS-01',
  M02: 'RVM-UNS-02',
  M03: 'RVM-UNS-03',
  M04: 'RVM-UNS-04',
  'RVM-UNS-01': 'M01',
  'RVM-UNS-02': 'M02',
  'RVM-UNS-03': 'M03',
  'RVM-UNS-04': 'M04',
};

export function resolveMachineCodeCandidates(code: string): string[] {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return [];
  const alias = MACHINE_CODE_ALIASES[normalized];
  return alias ? [normalized, alias] : [normalized];
}

export function parseSecretMap(rawEnv: string | undefined): Record<string, string> {
  if (!rawEnv) return {};
  try {
    const parsed = JSON.parse(rawEnv) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.length > 0 && !v.startsWith('replace-with-')) {
        result[k.toUpperCase()] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function resolveSecretFromMap(
  secretMap: Record<string, string>,
  candidates: string[]
): string | null {
  for (const candidate of candidates) {
    const found = secretMap[candidate.toUpperCase()];
    if (found) return found;
  }
  return null;
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function computeQrHmac(
  codePart: string,
  ts36: string,
  secret: string,
  hexLength = 8
): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${codePart}.${ts36}`)
    .digest('hex')
    .slice(0, hexLength);
}

export function generateQrToken(
  machineCode: string,
  secret: string,
  nowMs = Date.now()
): string {
  const ts36 = Math.floor(nowMs / 1000).toString(36);
  const sig = computeQrHmac(machineCode, ts36, secret, 8);
  return `${machineCode}.${ts36}.${sig}`;
}

export interface ParsedQrToken {
  codePart: string;
  ts36: string;
  tsSeconds: number;
  signature: string;
  mode: 'QR' | 'OTP';
}

/**
 * Parses either dynamic QR token (`M01.<ts36>.<hmac8>` / `RVM-UNS-01.<ts36>.<hmac8>`)
 * or dynamic manual OTP fallback (`M01-<ts36>-<hmac6..8>`).
 * Rejects static machine codes per ADR-0002.
 */
export function parseQrToken(rawToken: string): ParsedQrToken {
  const trimmed = rawToken.trim();
  const dotMatch = /^([A-Za-z0-9_-]+)\.([0-9a-z]+)\.([0-9a-fA-F]{8})$/.exec(trimmed);
  const dashMatch = !dotMatch
    ? /^([A-Za-z0-9_]+)-([0-9a-z]+)-([0-9a-fA-F]{6,8})$/.exec(trimmed)
    : null;

  const match = dotMatch ?? dashMatch;
  if (!match) {
    throw new ApiError(
      422,
      'INVALID_QR_FORMAT',
      'Format token QR atau OTP dinamis tidak valid. Gunakan token bertanda tangan HMAC.'
    );
  }

  const codePart = match[1].toUpperCase();
  const ts36 = match[2].toLowerCase();
  const signature = match[3].toLowerCase();

  const tsSeconds = Number.parseInt(ts36, 36);
  if (!Number.isFinite(tsSeconds) || tsSeconds <= 0 || tsSeconds.toString(36) !== ts36) {
    throw new ApiError(422, 'INVALID_QR_FORMAT', 'Timestamp token QR tidak valid.');
  }

  return {
    codePart,
    ts36,
    tsSeconds,
    signature,
    mode: dotMatch ? 'QR' : 'OTP',
  };
}

export interface VerifiedMachineSecret {
  machineId: string;
  machineCode: string;
  secret: string | null;
}

export interface VerifiedQrClaim {
  machineId: string;
  machineCode: string;
  qrNonce: string;
  mode: 'QR' | 'OTP';
  issuedAtIso: string;
}

export async function verifyQrToken(
  rawToken: string,
  lookupMachine: (candidates: string[]) => Promise<VerifiedMachineSecret | null>,
  options?: {
    nowMs?: number;
    ttlSeconds?: number;
    clockSkewSeconds?: number;
    envSecretsRaw?: string;
  }
): Promise<VerifiedQrClaim> {
  const parsed = parseQrToken(rawToken);
  const nowSec = Math.floor((options?.nowMs ?? Date.now()) / 1000);
  const ttlSeconds = options?.ttlSeconds ?? DEFAULT_QR_TTL_SECONDS;
  const clockSkewSeconds = options?.clockSkewSeconds ?? DEFAULT_QR_CLOCK_SKEW_SECONDS;

  if (nowSec - parsed.tsSeconds > ttlSeconds + clockSkewSeconds) {
    throw new ApiError(422, 'QR_TOKEN_EXPIRED', 'Token QR atau kode OTP dinamis sudah kadaluarsa.');
  }

  if (parsed.tsSeconds - nowSec > clockSkewSeconds) {
    throw new ApiError(
      422,
      'QR_TOKEN_FUTURE',
      'Timestamp token QR berada di masa depan melebihi batas toleransi NTP.'
    );
  }

  const candidates = resolveMachineCodeCandidates(parsed.codePart);
  const machine = await lookupMachine(candidates);
  if (!machine) {
    throw new ApiError(422, 'UNKNOWN_MACHINE_QR', 'Kode mesin pada token QR tidak terdaftar.');
  }

  const envMap = parseSecretMap(options?.envSecretsRaw ?? process.env.QR_HMAC_SECRETS);
  const envSecret = resolveSecretFromMap(envMap, [
    ...candidates,
    machine.machineCode,
  ]);
  const effectiveSecret =
    machine.secret && !machine.secret.startsWith('replace-with-') ? machine.secret : envSecret;

  if (!effectiveSecret) {
    throw new ApiError(
      500,
      'QR_SECRET_UNCONFIGURED',
      'Secret HMAC mesin belum dikonfigurasi pada server.'
    );
  }

  const sigLen = parsed.signature.length;
  const expectedForTokenCode = computeQrHmac(parsed.codePart, parsed.ts36, effectiveSecret, sigLen);
  const expectedForCanonical = computeQrHmac(
    machine.machineCode.toUpperCase(),
    parsed.ts36,
    effectiveSecret,
    sigLen
  );

  // Also check fallback env secret if DB secret differed in dev bootstrap
  let matches =
    constantTimeEqual(parsed.signature, expectedForTokenCode) ||
    constantTimeEqual(parsed.signature, expectedForCanonical);

  if (!matches && envSecret && envSecret !== effectiveSecret) {
    const envExpectedToken = computeQrHmac(parsed.codePart, parsed.ts36, envSecret, sigLen);
    const envExpectedCanonical = computeQrHmac(
      machine.machineCode.toUpperCase(),
      parsed.ts36,
      envSecret,
      sigLen
    );
    matches =
      constantTimeEqual(parsed.signature, envExpectedToken) ||
      constantTimeEqual(parsed.signature, envExpectedCanonical);
  }

  if (!matches) {
    throw new ApiError(422, 'INVALID_QR_SIGNATURE', 'Signature HMAC QR tidak valid.');
  }

  return {
    machineId: machine.machineId,
    machineCode: machine.machineCode,
    qrNonce: `${machine.machineCode}.${parsed.ts36}.${parsed.signature}`,
    mode: parsed.mode,
    issuedAtIso: new Date(parsed.tsSeconds * 1000).toISOString(),
  };
}
