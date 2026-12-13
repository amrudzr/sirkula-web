import { describe, expect, test } from 'bun:test';
import type { SupabaseClient } from '@supabase/supabase-js';
import { generateQrToken } from '@/server/utils/hmac';
import { handleApiError } from '@/server/utils/api-response';
import {
  claimDynamicSession,
  completeSessionByUser,
  getSessionDetailForUser,
  listPublicMachines,
} from '@/server/services/session-service';
import {
  getUserSummary,
  getUserTransactionDetail,
  registerUser,
} from '@/server/services/user-service';
import { redeemRewardAtomic } from '@/server/services/reward-service';

interface MockRow {
  [key: string]: unknown;
}

class InMemoryTableQuery {
  private filters: Array<(row: MockRow) => boolean> = [];
  private op: 'select' | 'insert' | 'update' | 'upsert' = 'select';
  private payload: unknown = null;
  private limitN: number | null = null;
  private selectCols: string | null = null;

  constructor(
    private readonly table: string,
    private readonly db: Record<string, MockRow[]>,
    private readonly onInsert?: (table: string, row: MockRow) => { error?: unknown } | void
  ) {}

  select(cols = '*') {
    this.selectCols = cols;
    return this;
  }

  insert(payload: MockRow) {
    this.op = 'insert';
    this.payload = payload;
    return this;
  }

  update(payload: MockRow) {
    this.op = 'update';
    this.payload = payload;
    return this;
  }

  upsert(payload: MockRow) {
    this.op = 'upsert';
    this.payload = payload;
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => {
      if (col.includes('.')) {
        const [rel, field] = col.split('.');
        const nested = r[rel] as MockRow | undefined;
        return nested?.[field] === val;
      }
      return r[col] === val;
    });
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  lt(col: string, val: string) {
    this.filters.push((r) => String(r[col] ?? '') < val);
    return this;
  }

  order() {
    return this;
  }

  range() {
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  private project(row: MockRow): MockRow {
    if (!this.selectCols || this.selectCols === '*') return { ...row };
    if (this.selectCols.includes('!inner')) return { ...row };
    const cols = this.selectCols.split(',').map((s) => s.trim());
    const out: MockRow = {};
    for (const c of cols) {
      if (c in row) out[c] = row[c];
    }
    return out;
  }

  private exec(): { data: MockRow[]; error: unknown; count?: number } {
    const rows = this.db[this.table] ?? [];
    if (this.op === 'insert') {
      const rec: MockRow = {
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        last_activity_at: new Date().toISOString(),
        closed_at: null,
        closed_reason: null,
        ...(this.payload as MockRow),
      };
      const hookRes = this.onInsert?.(this.table, rec);
      if (hookRes?.error) return { data: [], error: hookRes.error };
      rows.push(rec);
      return { data: [this.project(rec)], error: null };
    }

    if (this.op === 'update') {
      const matched = rows.filter((r) => this.filters.every((f) => f(r)));
      for (const m of matched) {
        Object.assign(m, this.payload as MockRow);
      }
      return { data: matched.map((m) => this.project(m)), error: null };
    }

    if (this.op === 'upsert') {
      const rec = this.payload as MockRow;
      rows.push(rec);
      return { data: [this.project(rec)], error: null };
    }

    let matched = rows.filter((r) => this.filters.every((f) => f(r)));
    if (this.limitN !== null) matched = matched.slice(0, this.limitN);
    return {
      data: matched.map((m) => this.project(m)),
      error: null,
      count: matched.length,
    };
  }

  async maybeSingle() {
    const res = this.exec();
    return { data: res.data[0] ?? null, error: res.error };
  }

  async single() {
    const res = this.exec();
    return { data: res.data[0] ?? null, error: res.error };
  }

  then<TResult1 = unknown, TResult2 = never>(
    onfulfilled?: ((value: { data: MockRow[]; error: unknown; count?: number }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ) {
    return Promise.resolve(this.exec()).then(onfulfilled, onrejected);
  }
}

function createMockSupabase() {
  const machineId = '11111111-1111-4111-8111-111111111111';
  const userA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const userB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const rewardId = 'rrrrrrrr-rrrr-4rrr-8rrr-rrrrrrrrrrrr';
  const secret = 'dev-qr-hmac-secret-rvm-uns-01';

  const db: Record<string, MockRow[]> = {
    profiles: [
      {
        id: userA,
        full_name: 'Budi',
        phone: '081234567890',
        avatar_url: null,
        role: 'USER',
        points_balance: 500,
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    ],
    machines: [
      {
        id: machineId,
        machine_code: 'RVM-UNS-01',
        name: 'SIRKULA Unit 01',
        zone: 'UNS',
        address: 'Jl. Ir. Sutami',
        operating_hours: '06:00 - 21:00 WIB',
        lat: -7.5589,
        lng: 110.8562,
        status: 'online',
        pet_count: 10,
        pet_cap: 80,
        pet_kg: 0.2,
        alu_count: 5,
        alu_cap: 80,
        alu_kg: 0.08,
        cup_count: 4,
        cup_cap: 80,
        cup_kg: 0.04,
        temp_c: 31.2,
        wifi_rssi: -54,
        cv_model: 'SirkulaCV-v1.0',
        uptime_pct: 99.8,
        api_key_hash: 'hidden-hash',
        qr_hmac_secret_enc: secret,
        last_heartbeat: '2026-12-12T00:00:00Z',
      },
    ],
    deposit_sessions: [],
    transactions: [
      {
        id: 'tttttttt-tttt-4ttt-8ttt-tttttttttttt',
        transaction_code: 'SRK-20261212-RVM-UNS-01-000001',
        idempotency_key: 'idem-1',
        machine_id: machineId,
        session_id: 'ssssssss-ssss-4sss-8sss-ssssssssssss',
        material_type: 'CUP',
        status: 'ACCEPTED',
        weight_grams: 12,
        metal_detected: false,
        vision_confidence: 0.96,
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
        machine_timestamp: '2026-12-12T00:10:00Z',
        created_at: '2026-12-12T00:10:00Z',
        deposit_sessions: { user_id: userA },
      },
    ],
    rewards: [
      {
        id: rewardId,
        title: 'Voucher Kantin',
        description: 'Test',
        category: 'Food',
        points_cost: 100,
        stock: 1,
        is_active: true,
      },
    ],
  };

  const registeredEmails = new Set<string>(['existing@uns.ac.id']);
  let redemptionCounter = 0;

  const client = {
    auth: {
      admin: {
        createUser: async (opts: { email: string; user_metadata?: { full_name?: string; phone?: string } }) => {
          if (registeredEmails.has(opts.email)) {
            return { data: { user: null }, error: { message: 'User already registered', status: 422 } };
          }
          registeredEmails.add(opts.email);
          const id = crypto.randomUUID();
          db.profiles.push({
            id,
            full_name: opts.user_metadata?.full_name ?? 'User',
            phone: opts.user_metadata?.phone ?? null,
            avatar_url: null,
            role: 'USER',
            points_balance: 0,
          });
          return { data: { user: { id, email: opts.email } }, error: null };
        },
      },
    },
    from(table: string) {
      return new InMemoryTableQuery(table, db, (tbl, rec) => {
        if (tbl === 'deposit_sessions') {
          const activeExists = db.deposit_sessions.some(
            (s) => s.machine_id === rec.machine_id && s.status === 'ACTIVE'
          );
          if (activeExists) {
            return { error: { code: '23505', message: 'idx_active_session_per_machine' } };
          }
        }
      });
    },
    async rpc(fn: string, args: { p_user_id: string; p_reward_id: string }) {
      if (fn !== 'redeem_reward') throw new Error('Unknown RPC');
      const profile = db.profiles.find((p) => p.id === args.p_user_id);
      const reward = db.rewards.find((r) => r.id === args.p_reward_id);
      if (!profile) return { data: null, error: { message: 'USER_NOT_FOUND' } };
      if (!reward) return { data: null, error: { message: 'REWARD_UNAVAILABLE' } };
      if (Number(reward.stock) <= 0) return { data: null, error: { message: 'REWARD_OUT_OF_STOCK' } };
      if (Number(profile.points_balance) < Number(reward.points_cost)) {
        return { data: null, error: { message: 'INSUFFICIENT_POINTS' } };
      }
      reward.stock = Number(reward.stock) - 1;
      profile.points_balance = Number(profile.points_balance) - Number(reward.points_cost);
      redemptionCounter += 1;
      return {
        data: {
          redemption_id: crypto.randomUUID(),
          voucher_code: `SRK-RWD-${String(redemptionCounter).padStart(6, '0')}`,
          points_spent: Number(reward.points_cost),
          remaining_balance: Number(profile.points_balance),
          status: 'PENDING',
        },
        error: null,
      };
    },
  };

  return {
    client: client as unknown as SupabaseClient,
    db,
    machineId,
    userA,
    userB,
    rewardId,
    secret,
  };
}

describe('Plan 004 — User, Session, & Reward Services', () => {
  test('registers user and returns 409 on duplicate email', async () => {
    const { client } = createMockSupabase();
    const res = await registerUser(client, {
      name: 'Siti Rahma',
      email: 'siti@student.uns.ac.id',
      phone: '081234567899',
      password: 'Password123!',
    });
    expect(res.profile.pointsBalance).toBe(0);
    expect(res.profile.totalCupCount).toBe(0);

    await expect(
      registerUser(client, {
        name: 'Dup',
        email: 'siti@student.uns.ac.id',
        phone: '081234567899',
        password: 'Password123!',
      })
    ).rejects.toMatchObject({ status: 409, code: 'EMAIL_ALREADY_EXISTS' });
  });

  test('lists public machines including CUP metrics without secret columns', async () => {
    const { client } = createMockSupabase();
    const machines = await listPublicMachines(client);
    expect(machines).toHaveLength(1);
    expect(machines[0].cupCount).toBe(4);
    expect(machines[0].cupCapacity).toBe(80);
    expect('api_key_hash' in (machines[0] as unknown as Record<string, unknown>)).toBe(false);
    expect('qr_hmac_secret_enc' in (machines[0] as unknown as Record<string, unknown>)).toBe(false);
  });

  test('claims QR, rejects double-claim & nonce reuse (409), and lazy-expires stale session', async () => {
    const { client, db, userA, userB, secret } = createMockSupabase();
    const nowMs = Date.now();
    const qr1 = generateQrToken('M01', secret, nowMs);
    const qr2 = generateQrToken('M01', secret, nowMs + 1000);

    const claimed = await claimDynamicSession(client, userA, qr1, { nowMs });
    expect(claimed.session.status).toBe('ACTIVE');

    // Parallel / second user claim while ACTIVE -> 409 ACTIVE_SESSION_EXISTS
    await expect(
      claimDynamicSession(client, userB, qr2, { nowMs: nowMs + 2000 })
    ).rejects.toMatchObject({ status: 409, code: 'ACTIVE_SESSION_EXISTS' });

    // Simulate expired session -> lazy expiration frees the machine for a new claim
    db.deposit_sessions[0].expires_at = new Date(nowMs - 5000).toISOString();

    // Reusing exact same qr1 nonce -> 409 QR_NONCE_ALREADY_USED
    await expect(
      claimDynamicSession(client, userA, qr1, { nowMs })
    ).rejects.toMatchObject({ status: 409, code: 'QR_NONCE_ALREADY_USED' });

    // Fresh qr2 succeeds because stale session was lazy-expired
    const claimed2 = await claimDynamicSession(client, userB, qr2, { nowMs: nowMs + 2000 });
    expect(claimed2.session.status).toBe('ACTIVE');

    // Complete by owner -> COMPLETED; other user -> 403
    await expect(
      getSessionDetailForUser(client, userA, 'USER', claimed2.session.id)
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    const completed = await completeSessionByUser(client, userB, 'USER', claimed2.session.id);
    expect(completed.status).toBe('COMPLETED');
    expect(completed.closedReason).toBe('USER_BUTTON');
  });

  test('enforces ownership on transaction detail (403) and computes CUP summary', async () => {
    const { client, db, userA, userB } = createMockSupabase();
    const txId = String(db.transactions[0].id);

    const detail = await getUserTransactionDetail(client, userA, 'USER', txId);
    expect(detail.materialType).toBe('CUP');

    await expect(
      getUserTransactionDetail(client, userB, 'USER', txId)
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });

    const summary = await getUserSummary(client, {
      id: userA,
      full_name: 'Budi',
      phone: null,
      avatar_url: null,
      role: 'USER',
      points_balance: 500,
      created_at: '2026-12-12T00:00:00Z',
      updated_at: '2026-12-12T00:00:00Z',
    });
    expect(summary.categoryCounts.CUP).toBe(1);
    expect(summary.pointsBalance).toBe(500);
  });

  test('parallel redemption on stock=1 yields 1 success and 409 for remaining requests', async () => {
    const { client, userA, rewardId } = createMockSupabase();
    const results = await Promise.allSettled([
      redeemRewardAtomic(client, userA, rewardId),
      redeemRewardAtomic(client, userA, rewardId),
      redeemRewardAtomic(client, userA, rewardId),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(2);

    for (const rej of rejected) {
      if (rej.status === 'rejected') {
        const res = handleApiError(rej.reason);
        expect(res.status).toBe(409);
      }
    }
  });
});
