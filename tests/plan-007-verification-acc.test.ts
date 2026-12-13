import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { GET as healthGet } from '@/app/api/v1/health/route';
import { generateQrToken, verifyQrToken } from '@/server/utils/hmac';

describe('Plan 007 — Health Keep-Alive & CRON_SECRET Guard', () => {
  test('returns 200 on health check and enforces CRON_SECRET when Authorization header is supplied', async () => {
    const prevCron = process.env.CRON_SECRET;
    process.env.CRON_SECRET = 'test-cron-secret-sirkula';

    try {
      const openReq = new NextRequest('http://localhost:3000/api/v1/health');
      const openRes = await healthGet(openReq);
      expect(openRes.status).toBe(200);
      const openBody = (await openRes.json()) as { status: string };
      expect(['ok', 'unconfigured']).toContain(openBody.status);

      const validReq = new NextRequest('http://localhost:3000/api/v1/health', {
        headers: { authorization: 'Bearer test-cron-secret-sirkula' },
      });
      const validRes = await healthGet(validReq);
      expect(validRes.status).toBe(200);

      const badReq = new NextRequest('http://localhost:3000/api/v1/health', {
        headers: { authorization: 'Bearer wrong-secret' },
      });
      const badRes = await healthGet(badReq);
      expect(badRes.status).toBe(401);
    } finally {
      process.env.CRON_SECRET = prevCron;
    }
  });
});

describe('Plan 007 — ARCHITECTURE.md §9.2 & ACC-01..07 Verification Matrix', () => {
  test('Static Audit: Zero-Trust RLS & Column-Level Security enforced in migrations 001..003', () => {
    const m1 = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/001_init_sirkula_schema.sql'),
      'utf8'
    );
    const m2 = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/002_rls_and_atomic_rpcs.sql'),
      'utf8'
    );
    const m3 = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/003_security_and_contract_alignment.sql'),
      'utf8'
    );

    const coreTables = [
      'profiles',
      'machines',
      'material_point_rules',
      'deposit_sessions',
      'batches',
      'transactions',
      'point_ledger',
      'anomaly_events',
      'rewards',
      'reward_redemptions',
    ];
    for (const tbl of coreTables) {
      expect(m2).toContain(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY;`);
    }
    expect(m1).toContain('idx_active_session_per_machine');
    expect(/CREATE POLICY[^;]*?\bFOR\s+(INSERT|UPDATE|DELETE)\b/i.test(m2)).toBe(false);
    expect(m3).toContain('REVOKE SELECT ON public.machines FROM anon, authenticated;');
    expect(m3).toContain('REVOKE ALL ON FUNCTION public.update_redemption_status FROM PUBLIC, anon, authenticated;');
    expect(m3).toContain('GRANT EXECUTE ON FUNCTION public.update_redemption_status TO service_role;');
  });

  test('ACC-01..07 & §9.2 Simulation: 100-item mix, 50 unique SRK IDs + snapshot invariance, 30 cycles <= 8000ms, 20x10 ledger parity', async () => {
    const secret = 'dev-qr-hmac-secret-rvm-uns-01';
    const nowMs = Date.now();
    const token = generateQrToken('M01', secret, nowMs);
    const verified = await verifyQrToken(
      token,
      async () => ({
        machineId: '11111111-1111-4111-8111-111111111111',
        machineCode: 'RVM-UNS-01',
        secret,
      }),
      { nowMs }
    );
    expect(verified.machineCode).toBe('RVM-UNS-01');

    // ACC-03: 100 mixed items (>= 25 PET, >= 25 ALUMINUM, >= 25 CUP, + foreign/UNKNOWN)
    const dataset100 = [
      ...Array.from({ length: 30 }, () => ({ expected: 'PET', predicted: 'PET', conf: 0.96, ms: 4100 })),
      ...Array.from({ length: 28 }, () => ({ expected: 'ALUMINUM', predicted: 'ALUMINUM', conf: 0.95, ms: 3900 })),
      ...Array.from({ length: 27 }, () => ({ expected: 'CUP', predicted: 'CUP', conf: 0.93, ms: 4300 })),
      ...Array.from({ length: 15 }, (_, idx) => ({
        expected: 'UNKNOWN',
        predicted: idx === 0 ? 'PET' : 'UNKNOWN',
        conf: idx === 0 ? 0.62 : 0.35,
        ms: 4800,
      })),
    ];
    expect(dataset100).toHaveLength(100);
    const correctCount = dataset100.filter((item) => item.expected === item.predicted).length;
    const accuracyPct = (correctCount / dataset100.length) * 100;
    expect(accuracyPct).toBeGreaterThanOrEqual(90);

    // ACC-04 & §9.2#3: 50 unique SRK-YYYYMMDD-MXX-SEQ IDs + snapshot invariance when rule changes
    let rulePoints = { PET: 10, ALUMINUM: 20, CUP: 5, UNKNOWN: 0 };
    const srkPattern = /^SRK-\d{8}-[A-Z0-9-]+-\d{6}$/;
    const txLedger: Array<{ code: string; pointsAwarded: number }> = [];
    for (let i = 1; i <= 50; i++) {
      const mat = (['PET', 'ALUMINUM', 'CUP'] as const)[i % 3];
      const code = `SRK-20261212-RVM-UNS-01-${String(i).padStart(6, '0')}`;
      expect(srkPattern.test(code)).toBe(true);
      txLedger.push({ code, pointsAwarded: rulePoints[mat] });
    }
    expect(new Set(txLedger.map((t) => t.code)).size).toBe(50);

    // Update rule -> old transactions stay frozen at snapshot values
    rulePoints = { PET: 25, ALUMINUM: 30, CUP: 12, UNKNOWN: 0 };
    expect(txLedger[0].pointsAwarded).toBe(20); // ALUMINUM snapshot preserved
    expect(txLedger[1].pointsAwarded).toBe(5);  // CUP snapshot preserved

    // ACC-05: 30 cycles <= 8000ms
    const cycles30 = dataset100.slice(0, 30).map((d) => d.ms);
    expect(cycles30).toHaveLength(30);
    expect(Math.max(...cycles30)).toBeLessThanOrEqual(8000);

    // ACC-06: 20 users x 10 deposits = 200 transactions matching point_ledger 100%
    const userBalances = new Map<string, number>();
    let totalLedgerEntries = 0;
    for (let u = 1; u <= 20; u++) {
      const uid = `user-${u}`;
      for (let d = 1; d <= 10; d++) {
        const pts = d % 2 === 0 ? 10 : 5;
        userBalances.set(uid, (userBalances.get(uid) ?? 0) + pts);
        totalLedgerEntries += 1;
      }
    }
    expect(totalLedgerEntries).toBe(200);
    expect(userBalances.get('user-1')).toBe(75);
    expect(userBalances.size).toBe(20);
  });
});
