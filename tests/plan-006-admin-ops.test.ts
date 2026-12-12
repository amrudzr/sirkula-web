import { describe, expect, test } from 'bun:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ApiError, handleApiError } from '@/server/utils/api-response';
import {
  escapeCsvCell,
  exportAdminTransactionsCsv,
  getAdminAnalytics,
  getAdminDashboard,
} from '@/server/services/admin-analytics-service';
import {
  listAdminBatches,
  updateAdminBatch,
  updateAdminMachine,
  updateRedemptionStatusAdmin,
} from '@/server/services/admin-ops-service';

interface MockRow {
  [key: string]: unknown;
}

function createAdminMock() {
  const machineId = '11111111-1111-4111-8111-111111111111';
  const batchId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const redemptionId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const nowIso = new Date().toISOString();

  const db: Record<string, MockRow[]> = {
    machines: [
      {
        id: machineId,
        machine_code: 'RVM-UNS-01',
        name: 'SIRKULA Unit 01',
        zone: 'UNS',
        lat: -7.5589,
        lng: 110.8562,
        status: 'online',
        pet_count: 50,
        pet_cap: 80,
        pet_kg: 1.0,
        alu_count: 20,
        alu_cap: 80,
        alu_kg: 0.3,
        cup_count: 48,
        cup_cap: 80,
        cup_kg: 0.48,
        temp_c: 32,
        wifi_rssi: -54,
        cv_model: 'SirkulaCV-v1.0',
        uptime_pct: 99.9,
        last_heartbeat: nowIso,
      },
    ],
    transactions: [
      {
        id: 't1',
        transaction_code: 'SRK-20261212-RVM-UNS-01-000001',
        idempotency_key: 'idem-1',
        machine_id: machineId,
        session_id: 's1',
        material_type: 'CUP',
        status: 'ACCEPTED',
        weight_grams: 10,
        metal_detected: false,
        vision_confidence: 0.94,
        model_version: 'SirkulaCV-v1.0',
        verification_stages: {
          qrAuthorized: true,
          aiInspected: true,
          weightValidated: true,
          actuatorConfirmed: true,
          ledgerRecorded: true,
        },
        cycle_duration_ms: 4100,
        points_awarded: 5,
        reject_reason: null,
        machine_timestamp: nowIso,
        created_at: nowIso,
        machines: { machine_code: 'RVM-UNS-01' },
      },
      {
        id: 't2',
        transaction_code: 'SRK-20261212-RVM-UNS-01-000002',
        idempotency_key: 'idem-2',
        machine_id: machineId,
        session_id: 's1',
        material_type: 'UNKNOWN',
        status: 'REJECTED',
        weight_grams: 170,
        metal_detected: false,
        vision_confidence: 0.38,
        model_version: 'SirkulaCV-v1.0',
        verification_stages: {
          qrAuthorized: true,
          aiInspected: true,
          weightValidated: false,
          actuatorConfirmed: true,
          ledgerRecorded: false,
        },
        cycle_duration_ms: 4500,
        points_awarded: 0,
        reject_reason: 'Sisa cairan',
        machine_timestamp: nowIso,
        created_at: nowIso,
        machines: { machine_code: 'RVM-UNS-01' },
      },
    ],
    batches: [
      {
        id: batchId,
        batch_code: 'BATCH-20261212-CUP-0001',
        machine_id: machineId,
        material_type: 'CUP',
        status: 'OPEN',
        machine_total_weight_g: 1000,
        physical_weight_g: null,
        weight_diff_pct: null,
        is_anomaly: false,
        container_count: 100,
        destination_partner: null,
        notes: null,
        created_at: nowIso,
        closed_at: null,
        handed_over_at: null,
      },
    ],
    anomaly_events: [],
    reward_redemptions: [
      {
        id: redemptionId,
        user_id: 'u1',
        reward_id: 'r1',
        points_spent: 100,
        voucher_code: 'SRK-RWD-000001',
        status: 'PENDING',
        created_at: nowIso,
      },
    ],
  };

  const client = {
    from(table: string) {
      const filters: Array<(r: MockRow) => boolean> = [];
      let op: 'select' | 'update' = 'select';
      let patch: MockRow = {};
      let limitN: number | null = null;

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
        order() {
          return q;
        },
        limit(n: number) {
          limitN = n;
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
        then<TResult1 = unknown>(
          onfulfilled?: ((value: { data: MockRow[]; error: null }) => TResult1) | null
        ) {
          const rows = db[table] ?? [];
          let matched = rows.filter((r) => filters.every((f) => f(r)));
          if (op === 'update') {
            for (const m of matched) Object.assign(m, patch);
          }
          if (limitN !== null) matched = matched.slice(0, limitN);
          return Promise.resolve({ data: matched, error: null }).then(onfulfilled);
        },
      };
      return q;
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      if (fn === 'close_and_verify_batch') {
        const batch = db.batches.find((b) => b.id === args.p_batch_id);
        if (!batch) return { data: null, error: { message: 'BATCH_NOT_FOUND' } };
        const nextStatus = (args.p_status as string | null) ?? String(batch.status);
        if (batch.status === 'DELIVERED' && nextStatus !== 'DELIVERED') {
          return { data: null, error: { message: 'INVALID_BATCH_TRANSITION' } };
        }
        if (args.p_physical_weight_g !== null && args.p_physical_weight_g !== undefined) {
          const phys = Number(args.p_physical_weight_g);
          const sensor = Number(batch.machine_total_weight_g);
          const diffPct = Number(((Math.abs(phys - sensor) / sensor) * 100).toFixed(2));
          batch.physical_weight_g = phys;
          batch.weight_diff_pct = diffPct;
          batch.is_anomaly = diffPct > 5.0;
          if (batch.is_anomaly) {
            const existing = db.anomaly_events.find(
              (a) => a.batch_id === batch.id && a.type === 'WEIGHT_DEVIATION'
            );
            if (!existing) {
              db.anomaly_events.push({
                id: crypto.randomUUID(),
                type: 'WEIGHT_DEVIATION',
                batch_id: batch.id,
              });
            }
          }
        }
        batch.status = nextStatus;
        return { data: batch, error: null };
      }

      if (fn === 'update_redemption_status') {
        const red = db.reward_redemptions.find((r) => r.id === args.p_redemption_id);
        if (!red) return { data: null, error: { message: 'REDEMPTION_NOT_FOUND' } };
        if (red.status !== 'PENDING') {
          return { data: null, error: { message: 'REDEMPTION_NOT_PENDING' } };
        }
        red.status = args.p_status;
        return { data: red, error: null };
      }

      throw new Error('Unknown RPC');
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    db,
    machineId,
    batchId,
    redemptionId,
  };
}

describe('Plan 006 — Admin Operations, Batch Verification, & CSV Export', () => {
  test('computes dashboard & sensor-real analytics including CUP without CO2e/kWh', async () => {
    const { client } = createAdminMock();
    const dash = await getAdminDashboard(client);
    expect(dash.totalCupUnits).toBe(1);
    expect(dash.totalCupKg).toBe(0.01);
    expect(dash.materialSplit.CUP).toBe(1);
    expect(dash.trend14Days).toHaveLength(14);
    expect(dash.cleanRecyclingRatePct).toBe(50);

    const analytics = await getAdminAnalytics(client);
    expect(analytics.materialStats.find((s) => s.materialType === 'CUP')?.units).toBe(1);
    expect(analytics.rejectionBreakdown[0]?.reason).toBe('Sisa cairan');
  });

  test('resets PET, ALUMINUM, and CUP bins cleanly on PATCH admin/machines/[id]', async () => {
    const { client, machineId } = createAdminMock();
    const beforeBatches = await listAdminBatches(client);
    expect(beforeBatches.priorityMachines).toHaveLength(1); // pet 50/80=62.5%, cup 48/80=60%

    const updated = await updateAdminMachine(client, machineId, { resetBins: true });
    expect(updated.petCount).toBe(0);
    expect(updated.aluCount).toBe(0);
    expect(updated.cupCount).toBe(0);
  });

  test('verifies batch physicalWeightG at 4.9% (no anomaly) vs 5.1% (WEIGHT_DEVIATION, deduplicated)', async () => {
    const { client, db, batchId } = createAdminMock();

    const passBatch = await updateAdminBatch(client, batchId, {
      status: 'SEALED',
      physicalWeightG: 1049,
    });
    expect(passBatch.weightDiffPct).toBe(4.9);
    expect(passBatch.isAnomaly).toBe(false);
    expect(db.anomaly_events).toHaveLength(0);

    const failBatch = await updateAdminBatch(client, batchId, {
      status: 'DELIVERED',
      physicalWeightG: 1051,
    });
    expect(failBatch.weightDiffPct).toBe(5.1);
    expect(failBatch.isAnomaly).toBe(true);
    expect(db.anomaly_events).toHaveLength(1);

    // Backward transition DELIVERED -> OPEN throws INVALID_BATCH_TRANSITION -> 409
    try {
      await updateAdminBatch(client, batchId, { status: 'OPEN' });
      throw new Error('Expected INVALID_BATCH_TRANSITION');
    } catch (err) {
      expect(handleApiError(err).status).toBe(409);
    }
  });

  test('guards update_redemption_status against double-refund (409)', async () => {
    const { client, redemptionId } = createAdminMock();
    const cancelled = await updateRedemptionStatusAdmin(client, redemptionId, 'CANCELLED');
    expect(cancelled.status).toBe('CANCELLED');

    try {
      await updateRedemptionStatusAdmin(client, redemptionId, 'CANCELLED');
      throw new Error('Expected REDEMPTION_NOT_PENDING');
    } catch (err) {
      expect(handleApiError(err).status).toBe(409);
    }
  });

  test('exports valid CSV for TKT 3b/4 and sanitizes formula cells', async () => {
    const { client } = createAdminMock();
    const csv = await exportAdminTransactionsCsv(client);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('transaction_code,material_type,status,weight_grams');
    expect(lines[1]).toContain('SRK-20261212-RVM-UNS-01-000001');
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
  });

  test('maps USER role forbidden error to 403', () => {
    const res = handleApiError(new ApiError(403, 'FORBIDDEN', 'Admin only'));
    expect(res.status).toBe(403);
  });
});
