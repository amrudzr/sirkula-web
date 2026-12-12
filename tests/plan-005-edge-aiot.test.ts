import { describe, expect, test } from 'bun:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { MachineRow } from '@/server/utils/auth-guard';
import { handleApiError } from '@/server/utils/api-response';
import {
  completeSessionByMachine,
  getActiveSessionForMachine,
  recordMachineDeposit,
  recordMachineHeartbeat,
} from '@/server/services/edge-service';

interface MockRow {
  [key: string]: unknown;
}

function createEdgeMock() {
  const machineId = '11111111-1111-4111-8111-111111111111';
  const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const sessionId = '22222222-2222-4222-8222-222222222222';
  const machine: MachineRow = {
    id: machineId,
    machine_code: 'RVM-UNS-01',
    name: 'SIRKULA Unit 01',
    zone: 'UNS',
    address: 'Jl. Ir. Sutami',
    operating_hours: '06:00 - 21:00 WIB',
    lat: -7.5589,
    lng: 110.8562,
    status: 'online',
    is_mvp: true,
    tier: 'V1 AIoT',
    controller: 'NVIDIA Jetson + ESP32 DevKit V1',
    cv_model: 'SirkulaCV-v1.0',
    sensors: 'C270 + HX711 + LJ12A3',
    wifi_rssi: -54,
    temp_c: 32,
    uptime_pct: 99.9,
    pet_count: 0,
    pet_cap: 80,
    pet_kg: 0,
    alu_count: 0,
    alu_cap: 80,
    alu_kg: 0,
    cup_count: 0,
    cup_cap: 80,
    cup_kg: 0,
    api_key_hash: 'hash',
    qr_hmac_secret_enc: 'sec',
    last_heartbeat: '2026-12-12T00:00:00Z',
    created_at: '2026-12-12T00:00:00Z',
  };

  const db: Record<string, MockRow[]> = {
    machines: [machine as unknown as MockRow],
    deposit_sessions: [
      {
        id: sessionId,
        machine_id: machineId,
        user_id: userId,
        qr_nonce: 'RVM-UNS-01.abc.12345678',
        status: 'ACTIVE',
        closed_reason: null,
        expires_at: new Date(Date.now() + 120_000).toISOString(),
        last_activity_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        closed_at: null,
      },
    ],
    transactions: [],
    point_ledger: [],
  };

  let txSeq = 0;

  const client = {
    from(table: string) {
      const filters: Array<(r: MockRow) => boolean> = [];
      let op: 'select' | 'update' = 'select';
      let patch: MockRow = {};

      const q = {
        select() {
          return q;
        },
        update(data: MockRow) {
          op = 'update';
          patch = data;
          return q;
        },
        eq(col: string, val: unknown) {
          filters.push((r) => r[col] === val);
          return q;
        },
        lt(col: string, val: string) {
          filters.push((r) => String(r[col] ?? '') < val);
          return q;
        },
        order() {
          return q;
        },
        limit() {
          return q;
        },
        async maybeSingle() {
          const rows = db[table] ?? [];
          const matched = rows.filter((r) => filters.every((f) => f(r)));
          if (op === 'update') {
            for (const m of matched) Object.assign(m, patch);
          }
          return { data: matched[0] ?? null, error: null };
        },
        async single() {
          const rows = db[table] ?? [];
          const matched = rows.filter((r) => filters.every((f) => f(r)));
          if (op === 'update') {
            for (const m of matched) Object.assign(m, patch);
          }
          return { data: matched[0] ?? null, error: null };
        },
        then<TResult1 = unknown>(
          onfulfilled?: ((value: { data: MockRow[]; error: null }) => TResult1) | null
        ) {
          const rows = db[table] ?? [];
          const matched = rows.filter((r) => filters.every((f) => f(r)));
          if (op === 'update') {
            for (const m of matched) Object.assign(m, patch);
          }
          return Promise.resolve({ data: matched, error: null }).then(onfulfilled);
        },
      };
      return q;
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      if (fn !== 'record_machine_deposit') throw new Error('Unknown RPC');
      const existing = db.transactions.find(
        (t) => t.idempotency_key === args.p_idempotency_key
      );
      if (existing) {
        return {
          data: {
            idempotent_replay: true,
            transaction_id: existing.id,
            transaction_code: existing.transaction_code,
            points_awarded: existing.points_awarded,
            status: existing.status,
            batch_id: existing.batch_id,
          },
          error: null,
        };
      }

      const session = db.deposit_sessions.find((s) => s.id === args.p_session_id);
      if (!session) return { data: null, error: { message: 'SESSION_NOT_FOUND' } };
      if (session.status !== 'ACTIVE') {
        return { data: null, error: { message: 'SESSION_NOT_ACTIVE' } };
      }

      txSeq += 1;
      const pointsMap: Record<string, number> = { PET: 10, ALUMINUM: 20, CUP: 5, UNKNOWN: 0 };
      const mat = String(args.p_material_type);
      const finalStatus = mat === 'UNKNOWN' ? 'REJECTED' : String(args.p_status);
      const pts = finalStatus === 'ACCEPTED' ? (pointsMap[mat] ?? 0) : 0;
      const txCode = `SRK-20261212-RVM-UNS-01-${String(txSeq).padStart(6, '0')}`;
      const txId = crypto.randomUUID();
      const batchId = finalStatus === 'ACCEPTED' ? 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' : null;

      db.transactions.push({
        id: txId,
        transaction_code: txCode,
        idempotency_key: args.p_idempotency_key,
        material_type: mat,
        status: finalStatus,
        points_awarded: pts,
        batch_id: batchId,
      });

      if (pts > 0) {
        db.point_ledger.push({ user_id: session.user_id, delta_points: pts, transaction_id: txId });
      }

      return {
        data: {
          idempotent_replay: false,
          transaction_id: txId,
          transaction_code: txCode,
          points_awarded: pts,
          status: finalStatus,
          batch_id: batchId,
        },
        error: null,
      };
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    machine,
    sessionId,
    db,
  };
}

describe('Plan 005 — Edge AIoT Ingestion & Machine Services', () => {
  test('processes 20 consecutive items (including CUP), 5x idempotency retry = 1 credit, and rejects post-COMPLETED with 422', async () => {
    const { client, machine, sessionId, db } = createEdgeMock();
    const materials = ['PET', 'ALUMINUM', 'CUP', 'UNKNOWN'] as const;

    const active = await getActiveSessionForMachine(client, machine.id);
    expect(active.session?.id).toBe(sessionId);

    for (let i = 0; i < 20; i++) {
      const mat = materials[i % materials.length];
      const res = await recordMachineDeposit(client, machine, {
        sessionId,
        idempotencyKey: `idem-batch-${i}`,
        materialType: mat,
        status: mat === 'UNKNOWN' ? 'REJECTED' : 'ACCEPTED',
        weightGrams: mat === 'UNKNOWN' ? 160 : 12.5,
        metalDetected: mat === 'ALUMINUM',
        visionConfidence: mat === 'UNKNOWN' ? 0.35 : 0.96,
        modelVersion: 'SirkulaCV-v1.0',
        cycleDurationMs: 4100,
        verificationStages: {
          qrAuthorized: true,
          aiInspected: true,
          weightValidated: mat !== 'UNKNOWN',
          actuatorConfirmed: true,
          ledgerRecorded: mat !== 'UNKNOWN',
        },
        machineTimestamp: '2026-12-12T01:00:00Z',
      });
      expect(res.idempotent_replay).toBe(false);
      expect(res.transaction_code.startsWith('SRK-')).toBe(true);
    }

    expect(db.transactions).toHaveLength(20);
    const ledgerCountBeforeRetry = db.point_ledger.length;

    // 5x identical idempotencyKey retry for CUP -> exactly 1 transaction / 1 ledger credit
    const retryKey = 'idem-cup-retry-unique';
    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await recordMachineDeposit(client, machine, {
        sessionId,
        idempotencyKey: retryKey,
        materialType: 'CUP',
        status: 'ACCEPTED',
        weightGrams: 8.5,
        metalDetected: false,
        visionConfidence: 0.94,
        modelVersion: 'SirkulaCV-v1.0',
        cycleDurationMs: 3900,
        verificationStages: {
          qrAuthorized: true,
          aiInspected: true,
          weightValidated: true,
          actuatorConfirmed: true,
          ledgerRecorded: true,
        },
        machineTimestamp: '2026-12-12T01:01:00Z',
      });
      expect(res.idempotent_replay).toBe(attempt > 0);
      expect(res.points_awarded).toBe(5);
    }
    expect(db.transactions).toHaveLength(21);
    expect(db.point_ledger).toHaveLength(ledgerCountBeforeRetry + 1);

    // Complete session from machine BTN-1 -> post-COMPLETED transaction rejected with 422
    const closed = await completeSessionByMachine(
      client,
      machine.id,
      sessionId,
      'MACHINE_BUTTON'
    );
    expect(closed.status).toBe('COMPLETED');

    try {
      await recordMachineDeposit(client, machine, {
        sessionId,
        idempotencyKey: 'idem-after-complete',
        materialType: 'PET',
        status: 'ACCEPTED',
        weightGrams: 18,
        metalDetected: false,
        visionConfidence: 0.97,
        modelVersion: 'SirkulaCV-v1.0',
        cycleDurationMs: 3500,
        verificationStages: {
          qrAuthorized: true,
          aiInspected: true,
          weightValidated: true,
          actuatorConfirmed: true,
          ledgerRecorded: true,
        },
        machineTimestamp: '2026-12-12T01:02:00Z',
      });
      throw new Error('Expected SESSION_NOT_ACTIVE error');
    } catch (err) {
      const res = handleApiError(err);
      expect(res.status).toBe(422);
    }
  });

  test('updates heartbeat telemetry and returns public MachineDto', async () => {
    const { client, machine } = createEdgeMock();
    const updated = await recordMachineHeartbeat(client, machine, {
      status: 'online',
      tempC: 33.5,
      wifiRssi: -51,
      cvModel: 'SirkulaCV-v1.1',
      uptimePct: 99.9,
      sensorDiagnostics: { hx711: 'OK' },
    });
    expect(updated.tempC).toBe(33.5);
    expect(updated.wifiRssi).toBe(-51);
    expect(updated.cvModel).toBe('SirkulaCV-v1.1');
  });
});
