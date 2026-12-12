#!/usr/bin/env python3
"""
SIRKULA V1 — Mock NVIDIA Jetson Edge AIoT Sender & Simulator
Supports:
- Dynamic HMAC QR token (`M01.<ts36>.<hmac8>`) + OTP fallback (`M01-<ts36>-<hmac6>`)
- Local SQLite write-ahead queue (`pending_transactions`) with UUID v4 `idempotency_key`
- 5-stage Broadcast events (`OBJECT_DETECTED`..`SORTING_ACTUATING`) via Supabase Realtime Broadcast API
- Fallback polling to `GET /api/v1/machines/active-session`
- Batch simulation (`PET`, `ALUMINUM`, `CUP`, `UNKNOWN`) + 5x idempotency retry test
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import os
import random
import sqlite3
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from typing import Any

STAGES_5 = [
    "OBJECT_DETECTED",
    "AI_INSPECTING",
    "WEIGHT_MEASURING",
    "VALIDATING",
    "SORTING_ACTUATING",
]

SAMPLE_ITEMS = [
    {"materialType": "PET", "status": "ACCEPTED", "weightGrams": 19.4, "metalDetected": False, "visionConfidence": 0.96, "rejectReason": None},
    {"materialType": "ALUMINUM", "status": "ACCEPTED", "weightGrams": 14.8, "metalDetected": True, "visionConfidence": 0.95, "rejectReason": None},
    {"materialType": "CUP", "status": "ACCEPTED", "weightGrams": 9.6, "metalDetected": False, "visionConfidence": 0.93, "rejectReason": None},
    {"materialType": "UNKNOWN", "status": "REJECTED", "weightGrams": 185.0, "metalDetected": False, "visionConfidence": 0.41, "rejectReason": "Kemasan berisi cairan atau objek asing."},
]


def to_base36(num: int) -> str:
    if num == 0:
        return "0"
    alphabet = "0123456789abcdefghijklmnopqrstuvwxyz"
    digits: list[str] = []
    n = abs(num)
    while n > 0:
        n, rem = divmod(n, 36)
        digits.append(alphabet[rem])
    return "".join(reversed(digits))


def generate_qr_and_otp(machine_prefix: str, secret: str, now_sec: int | None = None) -> tuple[str, str]:
    ts = int(time.time()) if now_sec is None else now_sec
    ts36 = to_base36(ts)
    digest = hmac.new(
        secret.encode("utf-8"),
        f"{machine_prefix}.{ts36}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"{machine_prefix}.{ts36}.{digest[:8]}", f"{machine_prefix}-{ts36}-{digest[:6]}"


def init_sqlite(db_path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS pending_transactions (
            idempotency_key TEXT PRIMARY KEY,
            session_id TEXT NOT NULL,
            payload_json TEXT NOT NULL,
            synced INTEGER NOT NULL DEFAULT 0,
            attempts INTEGER NOT NULL DEFAULT 0,
            last_error TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def enqueue_transaction(conn: sqlite3.Connection, session_id: str, payload: dict[str, Any]) -> str:
    idem = str(payload["idempotencyKey"])
    conn.execute(
        """
        INSERT OR IGNORE INTO pending_transactions (idempotency_key, session_id, payload_json, synced, attempts, created_at)
        VALUES (?, ?, ?, 0, 0, ?)
        """,
        (idem, session_id, json.dumps(payload), datetime.now(timezone.utc).isoformat()),
    )
    conn.commit()
    return idem


def http_json(
    url: str,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    body: dict[str, Any] | None = None,
    timeout: float = 10.0,
) -> tuple[int, Any]:
    req_headers = {"Content-Type": "application/json", **(headers or {})}
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as err:
        raw = err.read().decode("utf-8")
        try:
            parsed = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            parsed = {"raw": raw}
        return err.code, parsed


def emit_realtime_broadcast(
    supabase_url: str | None,
    supabase_anon_key: str | None,
    session_id: str,
    event_name: str,
    payload: dict[str, Any],
) -> None:
    if not supabase_url or not supabase_anon_key or "your-project-ref" in supabase_url:
        return
    endpoint = f"{supabase_url.rstrip('/')}/realtime/v1/api/broadcast"
    body = {
        "messages": [
            {
                "topic": f"session:{session_id}",
                "event": event_name,
                "payload": payload,
            }
        ]
    }
    try:
        http_json(
            endpoint,
            method="POST",
            headers={"apikey": supabase_anon_key, "Authorization": f"Bearer {supabase_anon_key}"},
            body=body,
            timeout=3.0,
        )
    except Exception:
        # Non-blocking telemetry broadcast
        pass


def build_transaction_payload(session_id: str, sample: dict[str, Any], cycle_ms: int | None = None) -> dict[str, Any]:
    is_accepted = sample["status"] == "ACCEPTED"
    return {
        "sessionId": session_id,
        "idempotencyKey": str(uuid.uuid4()),
        "materialType": sample["materialType"],
        "status": sample["status"],
        "weightGrams": sample["weightGrams"],
        "metalDetected": sample["metalDetected"],
        "visionConfidence": sample["visionConfidence"],
        "modelVersion": "SirkulaCV-v1.0",
        "cycleDurationMs": cycle_ms if cycle_ms is not None else random.randint(2800, 6200),
        "verificationStages": {
            "qrAuthorized": True,
            "aiInspected": True,
            "weightValidated": is_accepted,
            "actuatorConfirmed": True,
            "ledgerRecorded": is_accepted,
        },
        "rejectReason": sample["rejectReason"],
        "machineTimestamp": datetime.now(timezone.utc).isoformat(),
    }


def flush_sqlite_queue(
    conn: sqlite3.Connection,
    base_url: str,
    machine_headers: dict[str, str],
) -> tuple[int, int]:
    rows = conn.execute(
        "SELECT idempotency_key, payload_json FROM pending_transactions WHERE synced = 0 ORDER BY created_at ASC"
    ).fetchall()
    ok_count = 0
    fail_count = 0
    for idem, payload_json in rows:
        payload = json.loads(payload_json)
        status, resp = http_json(
            f"{base_url.rstrip('/')}/api/v1/machines/transactions",
            method="POST",
            headers={**machine_headers, "Idempotency-Key": idem},
            body=payload,
        )
        if status in (200, 201):
            conn.execute(
                "UPDATE pending_transactions SET synced = 1, attempts = attempts + 1, last_error = NULL WHERE idempotency_key = ?",
                (idem,),
            )
            ok_count += 1
        else:
            conn.execute(
                "UPDATE pending_transactions SET attempts = attempts + 1, last_error = ? WHERE idempotency_key = ?",
                (json.dumps(resp), idem),
            )
            fail_count += 1
    conn.commit()
    return ok_count, fail_count


def run_self_test() -> int:
    secret = os.environ.get("QR_TEST_SECRET", "dev-qr-hmac-secret-rvm-uns-01")
    qr, otp = generate_qr_and_otp("M01", secret, 1765000000)
    assert qr.startswith("M01.") and len(qr.split(".")) == 3, f"Invalid QR: {qr}"
    assert otp.startswith("M01-") and len(otp.split("-")) == 3, f"Invalid OTP: {otp}"

    conn = init_sqlite(":memory:")
    sid = str(uuid.uuid4())
    for i in range(20):
        sample = SAMPLE_ITEMS[i % len(SAMPLE_ITEMS)]
        payload = build_transaction_payload(sid, sample, cycle_ms=3500 + i * 50)
        enqueue_transaction(conn, sid, payload)

    count = conn.execute("SELECT COUNT(*) FROM pending_transactions WHERE synced = 0").fetchone()[0]
    assert count == 20, f"Expected 20 queued rows, got {count}"
    materials = {
        json.loads(r[0])["materialType"]
        for r in conn.execute("SELECT payload_json FROM pending_transactions").fetchall()
    }
    assert materials == {"PET", "ALUMINUM", "CUP", "UNKNOWN"}, f"Unexpected materials: {materials}"
    print(json.dumps({"ok": True, "qr": qr, "otp": otp, "queued": count, "materials": sorted(materials)}))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="SIRKULA Mock NVIDIA Jetson Edge AIoT Sender")
    parser.add_argument("--base-url", default="http://localhost:3000")
    parser.add_argument("--machine-code", default="RVM-UNS-01")
    parser.add_argument("--qr-prefix", default="M01")
    parser.add_argument("--machine-key", default=os.environ.get("MACHINE_KEY", "dev-machine-key-rvm-uns-01"))
    parser.add_argument("--qr-secret", default=os.environ.get("QR_SECRET", "dev-qr-hmac-secret-rvm-uns-01"))
    parser.add_argument("--db-path", default="mock_jetson_queue.sqlite3")
    parser.add_argument("--session-id", default=None)
    parser.add_argument("--count", type=int, default=4)
    parser.add_argument("--simulate-batch", action="store_true")
    parser.add_argument("--test-retry", action="store_true")
    parser.add_argument("--heartbeat", action="store_true")
    parser.add_argument("--listen", action="store_true")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()

    if args.self_test:
        return run_self_test()

    machine_headers = {
        "X-Machine-Code": args.machine_code,
        "X-Machine-Key": args.machine_key,
    }
    supabase_url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    supabase_anon_key = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")

    if args.heartbeat:
        status, resp = http_json(
            f"{args.base_url.rstrip('/')}/api/v1/machines/heartbeat",
            method="POST",
            headers=machine_headers,
            body={
                "status": "online",
                "tempC": 32.4,
                "wifiRssi": -54,
                "cvModel": "SirkulaCV-v1.0",
                "uptimePct": 99.6,
                "sensorDiagnostics": {"hx711": "OK", "lj12a3": "OK", "c270": "OK"},
            },
        )
        print("Heartbeat:", status, resp)

    if args.simulate_batch:
        session_id = args.session_id
        if not session_id:
            status, active_resp = http_json(
                f"{args.base_url.rstrip('/')}/api/v1/machines/active-session",
                method="GET",
                headers=machine_headers,
            )
            if status == 200 and active_resp.get("session"):
                session_id = active_resp["session"]["id"]
            else:
                print("No ACTIVE session found. Pass --session-id or claim QR first.", file=sys.stderr)
                return 1

        conn = init_sqlite(args.db_path)
        for i in range(args.count):
            sample = SAMPLE_ITEMS[i % len(SAMPLE_ITEMS)]
            for stage in STAGES_5:
                emit_realtime_broadcast(
                    supabase_url,
                    supabase_anon_key,
                    session_id,
                    stage,
                    {"material": sample["materialType"], "index": i + 1},
                )
            payload = build_transaction_payload(session_id, sample)
            enqueue_transaction(conn, session_id, payload)
        ok_n, fail_n = flush_sqlite_queue(conn, args.base_url, machine_headers)
        print(f"Batch flush finished: ok={ok_n}, fail={fail_n}")

        if args.test_retry:
            retry_payload = build_transaction_payload(session_id, SAMPLE_ITEMS[2])  # CUP
            for attempt in range(5):
                st, rp = http_json(
                    f"{args.base_url.rstrip('/')}/api/v1/machines/transactions",
                    method="POST",
                    headers={**machine_headers, "Idempotency-Key": retry_payload["idempotencyKey"]},
                    body=retry_payload,
                )
                print(f"Retry #{attempt + 1}: status={st} replay={rp.get('idempotent_replay')} tx={rp.get('transaction_code')}")
        return 0 if fail_n == 0 else 1

    if args.listen:
        last_qr_at = 0.0
        conn = init_sqlite(args.db_path)
        print(f"[Jetson Mock] Listening for active session on {args.machine_code}...")
        while True:
            now = time.time()
            if now - last_qr_at >= 120:
                qr, otp = generate_qr_and_otp(args.qr_prefix, args.qr_secret)
                last_qr_at = now
                print(f"[TFT LCD ILI9341] QR={qr} | OTP={otp}")
            status, resp = http_json(
                f"{args.base_url.rstrip('/')}/api/v1/machines/active-session",
                method="GET",
                headers=machine_headers,
            )
            if status == 200 and resp.get("session"):
                print(f"[SESSION ACTIVE] id={resp['session']['id']} user={resp['session']['userId']}")
            flush_sqlite_queue(conn, args.base_url, machine_headers)
            time.sleep(5)

    qr, otp = generate_qr_and_otp(args.qr_prefix, args.qr_secret)
    print(f"QR={qr}\nOTP={otp}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
