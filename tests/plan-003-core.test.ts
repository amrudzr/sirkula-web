import { describe, expect, test } from 'bun:test';
import { ZodError } from 'zod';
import {
  computeQrHmac,
  generateQrToken,
  parseQrToken,
  verifyQrToken,
} from '@/server/utils/hmac';
import { hashMachineApiKey, verifyMachineKeyAgainstRecord } from '@/server/utils/auth-guard';
import { ApiError, handleApiError } from '@/server/utils/api-response';
import {
  mapAnomalyDto,
  mapBatchDto,
  mapDepositSessionDto,
  mapMachineDto,
} from '@/server/utils/mappers';
import {
  machineTransactionRequestSchema,
  updateBatchRequestSchema,
} from '@/server/validators';

describe('Plan 003 — HMAC QR Verifier', () => {
  const secret = 'test-qr-hmac-secret-rvm-uns-01';
  const lookup = async (candidates: string[]) => {
    if (candidates.includes('RVM-UNS-01') || candidates.includes('M01')) {
      return {
        machineId: '11111111-1111-4111-8111-111111111111',
        machineCode: 'RVM-UNS-01',
        secret,
      };
    }
    return null;
  };

  test('verifies valid dynamic QR token with M01 alias -> RVM-UNS-01', async () => {
    const nowMs = 1_765_000_000_000;
    const token = generateQrToken('M01', secret, nowMs);
    const verified = await verifyQrToken(token, lookup, { nowMs: nowMs + 10_000 });
    expect(verified.machineCode).toBe('RVM-UNS-01');
    expect(verified.mode).toBe('QR');
    expect(verified.qrNonce.startsWith('RVM-UNS-01.')).toBe(true);
  });

  test('verifies valid dynamic manual OTP fallback token (dash format)', async () => {
    const nowMs = 1_765_000_000_000;
    const ts36 = Math.floor(nowMs / 1000).toString(36);
    const sig6 = computeQrHmac('M01', ts36, secret, 6);
    const otp = `M01-${ts36}-${sig6}`;
    const verified = await verifyQrToken(otp, lookup, { nowMs: nowMs + 5_000 });
    expect(verified.mode).toBe('OTP');
    expect(verified.machineCode).toBe('RVM-UNS-01');
  });

  test('rejects static machine code with 422 INVALID_QR_FORMAT', () => {
    expect(() => parseQrToken('RVM-UNS-01')).toThrow(ApiError);
    try {
      parseQrToken('RVM-UNS-01');
    } catch (err) {
      expect((err as ApiError).status).toBe(422);
      expect((err as ApiError).code).toBe('INVALID_QR_FORMAT');
    }
  });

  test('rejects forged signature with 422 INVALID_QR_SIGNATURE', async () => {
    const nowMs = 1_765_000_000_000;
    const ts36 = Math.floor(nowMs / 1000).toString(36);
    await expect(
      verifyQrToken(`M01.${ts36}.deadbeef`, lookup, { nowMs })
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_QR_SIGNATURE' });
  });

  test('rejects expired token (> 150s) with 422 QR_TOKEN_EXPIRED', async () => {
    const issuedMs = 1_765_000_000_000;
    const token = generateQrToken('M01', secret, issuedMs);
    await expect(
      verifyQrToken(token, lookup, { nowMs: issuedMs + 151_000 })
    ).rejects.toMatchObject({ status: 422, code: 'QR_TOKEN_EXPIRED' });
  });
});

describe('Plan 003 — Machine Auth & Error Mapping', () => {
  test('prefers DB api_key_hash and allows env fallback', () => {
    const rawKey = 'super-secret-machine-key';
    const hash = hashMachineApiKey(rawKey);
    expect(verifyMachineKeyAgainstRecord(rawKey, hash, null)).toBe(true);
    expect(verifyMachineKeyAgainstRecord('wrong-key', hash, null)).toBe(false);
    expect(verifyMachineKeyAgainstRecord('env-dev-key', null, 'env-dev-key')).toBe(true);
  });

  test('maps ApiError, ZodError, PG 23505, and RPC errors to HTTP status', async () => {
    const res403 = handleApiError(new ApiError(403, 'FORBIDDEN', 'Admin only'));
    expect(res403.status).toBe(403);

    const res409 = handleApiError({ code: '23505', message: 'duplicate key' });
    expect(res409.status).toBe(409);

    const resRefund409 = handleApiError({ message: 'REDEMPTION_NOT_PENDING' });
    expect(resRefund409.status).toBe(409);

    const resSession422 = handleApiError({ message: 'SESSION_NOT_ACTIVE' });
    expect(resSession422.status).toBe(422);

    const parsed = machineTransactionRequestSchema.safeParse({ sessionId: null });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const resZod = handleApiError(new ZodError(parsed.error.issues));
      expect(resZod.status).toBe(422);
    }
  });
});

describe('Plan 003 — Validators & DTO Mappers', () => {
  test('requires non-null UUID sessionId and accepts CUP material', () => {
    const valid = machineTransactionRequestSchema.safeParse({
      sessionId: '11111111-1111-4111-8111-111111111111',
      idempotencyKey: 'idem-key-001',
      materialType: 'CUP',
      status: 'ACCEPTED',
      weightGrams: 12.4,
      metalDetected: false,
      visionConfidence: 0.95,
      modelVersion: 'SirkulaCV-v1.0',
      cycleDurationMs: 4200,
      verificationStages: {
        qrAuthorized: true,
        aiInspected: true,
        weightValidated: true,
        actuatorConfirmed: true,
        ledgerRecorded: true,
      },
      machineTimestamp: '2026-12-12T01:00:00Z',
    });
    expect(valid.success).toBe(true);

    const batchValid = updateBatchRequestSchema.safeParse({
      status: 'DELIVERED',
      physicalWeightG: 1045.5,
    });
    expect(batchValid.success).toBe(true);
  });

  test('maps DB rows to OpenAPI DTOs cleanly', () => {
    const machineDto = mapMachineDto({
      id: 'm1',
      machine_code: 'RVM-UNS-01',
      name: 'Unit 01',
      zone: 'UNS',
      lat: -7.55,
      lng: 110.85,
      status: 'online',
      pet_count: 10,
      pet_cap: 80,
      pet_kg: 0.2,
      alu_count: 5,
      alu_cap: 80,
      alu_kg: 0.08,
      cup_count: 3,
      cup_cap: 80,
      cup_kg: 0.03,
      wifi_rssi: '-54 dBm',
      last_heartbeat: '2026-12-12T00:00:00Z',
    });
    expect(machineDto.petCapacity).toBe(80);
    expect(machineDto.cupWeightKg).toBe(0.03);
    expect(machineDto.wifiRssi).toBe(-54);

    const sessionDto = mapDepositSessionDto({
      id: 's1',
      machine_id: 'm1',
      user_id: 'u1',
      status: 'ACTIVE',
      closed_reason: null,
      created_at: '2026-12-12T00:00:00Z',
      last_activity_at: '2026-12-12T00:01:00Z',
      closed_at: null,
    });
    expect(sessionDto.startedAt).toBe('2026-12-12T00:00:00Z');
    expect(sessionDto.endedAt).toBeNull();

    const batchDto = mapBatchDto({
      id: 'b1',
      batch_code: 'BATCH-1',
      machine_id: 'm1',
      material_type: 'CUP',
      status: 'SEALED',
      machine_total_weight_g: 1000,
      physical_weight_g: 1040,
      weight_diff_pct: 4.0,
      is_anomaly: false,
      container_count: 50,
      destination_partner: 'Bank Sampah',
      notes: null,
      created_at: '2026-12-12T00:00:00Z',
      closed_at: '2026-12-12T01:00:00Z',
      handed_over_at: null,
    });
    expect(batchDto.sensorWeightG).toBe(1000);
    expect(batchDto.itemCount).toBe(50);
    expect(batchDto.sealedAt).toBe('2026-12-12T01:00:00Z');

    const anomalyDto = mapAnomalyDto({
      id: 'a1',
      code: 'ANM-00001',
      type: 'WEIGHT_DEVIATION',
      severity: 'HIGH',
      machine_id: 'm1',
      transaction_id: null,
      batch_id: 'b1',
      description: 'Selisih > 5%',
      status: 'PENDING',
      notes: null,
      occurred_at: '2026-12-12T01:00:00Z',
      resolved_at: null,
    });
    expect(anomalyDto.title).toContain('Deviasi');
    expect(anomalyDto.createdAt).toBe('2026-12-12T01:00:00Z');
  });
});
