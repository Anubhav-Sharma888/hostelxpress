# Pre-Live Security & Readiness Runbook (₹10 Live Traffic)

**Date:** 2026-12-25  
**Scope:** User-only secret rotations, database least-privilege cutover, Render Starter upgrade, and Razorpay Live Mode activation before accepting real ₹10 payments.  
**Repo rule:** Never paste, commit, or log any secret, API key, password, or `.env` value. All commands below use placeholders only.

> **Backend audit findings (read-only, 2026-12-25)**
> - **21 tables audited** across `supabase/init.sql` and migrations `0001`–`0005` (11 in `public`, 10 in `hostelxpress_private`). Zero views, zero sequences, zero app RPCs, zero runtime `DELETE`/`TRUNCATE` queries.
> - **Razorpay UPI intent / `short_url`:** `services/api/app/payments.py:70-89` does **NOT** expose `upi://`, `image_content`, or `short_url`. For live/test payments (`is_demo=false`), `qr_payload` is always `null` and only HTTPS `qr_image_url` is returned (withheld if expired or order ≠ `Arrived`).
> - **Migrations required before live boot:** `services/api/app/main.py` refuses to start in production unless all 5 migrations (`0001`–`0005`) are recorded in `hostelxpress_private.schema_migrations` (`docs/reviews/2026-11-24-audit-and-merge.md` noted staging only had `0001`–`0003`).

---

## Step 1 — Rotate Exposed Razorpay Keys & Webhook Secrets

Perform this **first** for both Test Mode and (if previously created/exposed) Live Mode.

1. **Razorpay Dashboard → Account & Settings → API Keys**
   - Switch to **Test Mode**: click **Regenerate Key** → copy the new `rzp_test_...` **Key ID** and **Key Secret** directly into your password manager. Confirm the old secret is immediately deactivated.
   - If **Live Mode** keys exist: switch to **Live Mode** and **Regenerate Key** to invalidate the exposed live secret. Keep Live keys offline until Step 5.
2. **Razorpay Dashboard → Account & Settings → Webhooks**
   - Edit the existing **Test Mode** webhook pointing at `https://<your-api-host>/webhooks/razorpay`.
   - Generate a new random webhook secret (32+ chars):
     ```bash
     python3 -c "import secrets; print(secrets.token_urlsafe(36))"
     ```
   - Paste it into Razorpay's **Secret** field, verify events `payment.captured`, `qr_code.credited`, and `payment.failed` are selected, and save.
   - Repeat separately for the **Live Mode** webhook (distinct secret — never reuse the Test secret).
3. Update `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in **Render → Environment** (or your isolated test service). Do **not** paste them into Git or chat.
4. **Optional read-only Test API sanity check** (runs `GET /v1/payments/qr_codes?count=1` only; creates no QR and moves no money):
   ```bash
   source .tools/env.sh
   RAZORPAY_KEY_ID='rzp_test_...' \
   RAZORPAY_KEY_SECRET='...' \
   RAZORPAY_WEBHOOK_SECRET='...' \
   PYTHONPATH=services/api .venv/bin/python -m app.razorpay_readiness
   ```
   Expected: `"authentication": "qr_read_api_ok"`, `"qr_list_readable": true`, `"live_money_moved": false`.  
   *(If `forbidden_or_product_not_enabled`, QR creation is still gated on merchant product enablement — do not spam create calls.)*

---

## Step 2 — Rotate Exposed Supabase `postgres` Master Password

1. **Supabase Dashboard → Project Settings → Database → Reset database password**
2. Generate a fresh URL-safe password (avoids URI-encoding failures noted in `docs/phase2-plan.md`):
   ```bash
   python3 -c "import secrets; print(secrets.token_urlsafe(36))"
   ```
3. Set the new password in Supabase and save it in your password manager.
4. If you maintain a local operator `.env` or GitHub Actions secret for `SUPABASE_DB_URL` (migrations / `cli.py provision-bot`), update it now with the new password.
   - If your password contains special characters (`@`, `:`, `/`, `?`, `#`, `%`, `+`), percent-encode it before placing it in a `postgresql://` URI.
5. **Confirm old password is dead:** any old `postgres` connection string in Render stops working immediately — proceed right into Step 3 to move Render onto `hostelxpress_api`.

---

## Step 3 — Apply Least-Privilege Role SQL & Switch Render `DATABASE_URL`

1. **Verify migrations `0001`–`0005` are applied** on the target production Supabase project (run in Supabase SQL Editor):
   ```sql
   select version, applied_at
   from hostelxpress_private.schema_migrations
   order by version;
   ```
   All 5 must be present: `0001_application_core`, `0002_device_reconciliation`, `0003_after_hours_pilot`, `0004_pickup_and_courier`, `0005_command_authorization`.  
   *(If upgrading an existing DB with `0001`–`0003`, stop command publishers first and apply `0004` then `0005` as documented in `docs/reviews/2026-11-24-audit-and-merge.md`.)*
2. **Generate a separate strong password for `hostelxpress_api`:**
   ```bash
   python3 -c "import secrets; print(secrets.token_urlsafe(36))"
   ```
3. **Run [`supabase/sql/least_privilege_api_role.sql`](../../supabase/sql/least_privilege_api_role.sql)** in **Supabase Dashboard → SQL Editor**:
   - Replace `'CHANGE_ME_STRONG_RANDOM_PASSWORD'` with the new `hostelxpress_api` password (do **not** save the edited password back to Git).
   - Execute the script. It fails safely if the placeholder is left unchanged.
   - **Staging caveat:** Do **not** run the `hostelxpress_health` hardening block against the isolated staging-booking DB while `STAGING_BOOKING_USER_ID` depends on `supabase/staging/booking_permissions.sql`.
4. **Run the verification queries** at the bottom of `least_privilege_api_role.sql`:
   - `rolsuper`, `rolcreatedb`, `rolcreaterole`, `rolbypassrls`, `rolreplication` are ALL `false` for `hostelxpress_api` and `hostelxpress_health`.
   - `can_delete` and `can_truncate` are ALL `false` across all 21 tables.
   - All 8 negative safety checks return `false`.
   - `pg_policies` shows policies on the 13 RLS-enabled tables (`11 public + pickup_otp_challenges + courier_code_messages`).
5. **Switch Render `DATABASE_URL` off `postgres` to `hostelxpress_api` (Session pooler, port `5432`):**
   - Copy the **Session pooler** host from **Supabase Dashboard → Connect → Session pooler** (port **5432**, **NOT** Transaction pooler port `6543` — FastAPI's `psycopg_pool` runs `SET TIME ZONE 'UTC'`, `pg_advisory_xact_lock`, and session-scoped connections).
   - Username format for Supavisor Session pooler is `<role>.<project-ref>`:
     ```text
     postgresql://hostelxpress_api.<PROJECT_REF>:<URL_SAFE_API_PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres?sslmode=require
     ```
   - Save in **Render → Service → Environment → `DATABASE_URL`**.
   - **Keep `APP_ENV=production`, `SUPABASE_URL=https://<PROJECT_REF>.supabase.co`, `TRUSTED_HOSTS`, `CORS_ORIGINS`, `PICKUP_OTP_SECRET` (32+ bytes), and `GATE_OPERATOR_TOKEN` (32+ chars) intact.**
   - Note: operator hardware provisioning (`python -m app.cli provision-bot`) still uses the **owner** `SUPABASE_DB_URL`, never `hostelxpress_api`.

---

## Step 4 — Upgrade Render Free → Starter ($7/month)

Why mandatory before real ₹10 live money:
- Render Free spins down after idle time, causing **23–50s cold starts** that time out Razorpay webhooks (causing dropped/retried capture events and delayed order transitions) and kill the background reconciliation worker + MQTT bridge.
- Render Starter stays **always-on** (0 cold starts) with predictable memory/CPU.

Steps:
1. **Render Dashboard → `<your-api-service>` → Settings → Instance Type**
2. Switch **Free** → **Starter ($7/month)** and confirm billing.
3. Verify **Scaling = 1 instance** (do **not** scale > 1 until distributed locking/leadership exists for the worker and MQTT bridge; see `services/api/README.md`).
4. Verify **Health Check Path** is `/health`.
5. Wait for deploy to complete and check Render logs for clean startup (no `Integration not configured` errors, no DB permission errors, no migration refusal).

---

## Step 5 — Razorpay Live Mode KYC & Live Config Cutover

*(Interactive/owner-only — never faked or skipped for real money.)*

1. **Razorpay Dashboard → Activate Account / KYC Submission**
   - Submit business/individual KYC documents, bank settlement account, and **live website/app URL + policies** (About/Contact, Pricing ₹10 delivery fee, Privacy Policy, Refund & Cancellation Policy, Terms).
   - Confirm **QR Codes (UPI Dynamic QR)** product is explicitly enabled for Live Mode (not just Orders/Checkout).
2. **Create/verify Live Mode webhook**
   - URL: `https://<your-api-host>/webhooks/razorpay`
   - Events: `payment.captured`, `qr_code.credited`, `payment.failed`
   - Secret: fresh 32+ char Live webhook secret (different from Test Mode).
3. **Update Render Environment Variables** (triggers redeploy):
   - `RAZORPAY_TEST_ONLY=false`
   - `RAZORPAY_KEY_ID=rzp_live_<...>`
   - `RAZORPAY_KEY_SECRET=<live_secret>`
   - `RAZORPAY_WEBHOOK_SECRET=<live_webhook_secret>`
   - Confirm `WORKER_ENABLED=true` (when ready for live dispatch) and valid `PICKUP_OTP_SECRET` (32+ bytes) + `GATE_OPERATOR_TOKEN` (32+ chars).
4. **Confirm you are NOT running against a staging database:** `STAGING_BOOKING_USER_ID` must be unset (`config.py` enforces this for live OTP/payments).

---

## Step 6 — Explicit Post-Cutover Verification Commands

Set `API_URL` without trailing slash:
```bash
export API_URL="https://<your-api-host>"
```

1. **Health & DB readiness (must return fast, < 1s on Starter, no cold start):**
   ```bash
   time curl -fsS "$API_URL/health"
   ```
   Expected: HTTP `200`, `{"status":"ok","mode":"production","database":"ready","integrations":{"payments":"configured",...}}`.

2. **Demo login must be disabled in production:**
   ```bash
   curl -i -sS -X POST "$API_URL/auth/demo" \
     -H "Content-Type: application/json" \
     -d '{"name":"Check","hostel_block":"C"}' | head -n 15
   ```
   Expected: HTTP `404`.

3. **Unsigned Razorpay webhook MUST be rejected with `401`:**
   ```bash
   curl -i -sS -X POST "$API_URL/webhooks/razorpay" \
     -H "Content-Type: application/json" \
     -d '{"event":"payment.captured"}' | head -n 15
   ```
   Expected: HTTP `401` (`Invalid payment webhook signature`).

4. **Wrong-signature webhook with event ID MUST also return `401`:**
   ```bash
   curl -i -sS -X POST "$API_URL/webhooks/razorpay" \
     -H "Content-Type: application/json" \
     -H "X-Razorpay-Event-Id: evt_probe_invalid" \
     -H "X-Razorpay-Signature: 0000000000000000000000000000000000000000000000000000000000000000" \
     -d '{"event":"payment.captured"}' | head -n 15
   ```
   Expected: HTTP `401`. *(Stop probing after a few calls — `webhook_throttle` returns `429` after 30 failures/min per IP.)*

5. **Controlled ₹10 Live QR & Webhook Test (requires enrolled rover at `AT_HOSTEL` or approved integration flow):**
   - Call `POST "$API_URL/v1/orders/<ORDER_ID>/payment"` with a real student Bearer JWT:
     ```bash
     curl -fsS -X POST "$API_URL/v1/orders/<ORDER_ID>/payment" \
       -H "Authorization: Bearer <STUDENT_JWT>"
     ```
   - Expected: HTTP `200`, `provider: "razorpay"`, `amount: 1000`, `currency: "INR"`, `status: "pending"`, non-null HTTPS `qr_image_url`, `qr_payload: null`, `is_demo: false`.
   - Scan and pay exactly **₹10** once from a controlled UPI app.
   - Verify:
     1. Razorpay Webhook Dashboard shows HTTP `200` delivery for `qr_code.credited` / `payment.captured`.
     2. `GET "$API_URL/v1/orders/<ORDER_ID>/payment"` returns `"status": "paid"`.
     3. Order transitions to `Paid` with `pickup_state: "otp_required"` (**inner lid does NOT unlock on payment alone** — requires signed rover OTP2 redemption).
     4. `hostelxpress_private.webhook_inbox` contains the `event_id` receipt (and replaying the same signed webhook returns `"duplicate": true`).

6. **Emergency Pause / Rollback (if anything looks wrong):**
   - Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` to empty in Render (API fails closed: returns `503` on payment creation and webhook handling) **or** toggle off the Razorpay Live webhook.
   - Do **not** restore the old compromised `postgres` password or old Razorpay secrets.
   - Preserve `public.transactions`, `hostelxpress_private.webhook_inbox`, `hostelxpress_private.command_outbox`, and `hostelxpress_private.pickup_otp_challenges` for reconciliation before issuing any refund or retry.

---

## Items Explicitly Remaining User-Only / Out of Repo Scope

- Razorpay Live Mode KYC submission, website review, and QR product approval.
- Live `rzp_live_` secret generation, webhook setup, and real ₹10 test scan/settlement.
- Physical rover enrollment (`provision-bot`), MQTT broker live ACL verification, and physical OTP2 unlock QA.
- Real OTP SMS provider (if ever added), real campus hostel names, and public store/APK distribution.
