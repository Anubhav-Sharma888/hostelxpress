# Checkpoint — 24 December 2026 (Dual-World v1.9.0, Keep-Alive, Render & Supabase Cutover)

## Completed & Merged on `main`

| PR / Release | Commit / Tag | Summary |
| :--- | :--- | :--- |
| **PR #12** | `b039c32` | **v1.9.0 Dual-World UI** (`Daylight Ceramic Spatial` + `Chromatic Dusk Glass`), live-seeded pilot QA polish, `README.md` refresh, and targeted `plist ^5.0.1` override (`GHSA-rwwr-mcmf-whxp` → `0` vulnerabilities). |
| **Release `v1.9.0`** | `dc8f49a` (`qa-release/v1.9.0`) | Published Android Staging pre-release (`HostelXpress-v1.9.0-Staging.apk`, `versionCode: 14`, SHA-256 `cc0e4037a8a3f36a003f6114b24a0a65426b34b67205472daa8f63be4935e83f`, `phoneTested: false`). Built **before** PR #14. |
| **PR #13** | `25b256d` | Added zero-secret GitHub Actions **Supabase Keep-Alive** workflow (`.github/workflows/supabase-keepalive.yml`, runs every 3 days at `06:00 UTC` / `11:30 IST`, calls Render `/health` `SELECT 1`). Verified live via `workflow_dispatch` run `51383920313` (4s PASS). Also added paired `css-select ^7.0.0` + `domutils ^4.1.2` overrides (`0` vulnerabilities). |
| **PR #14** | `6cd64b6` | Fixed missing live Razorpay HTTPS QR `<Image>` render in `apps/student/src/components/UnlockVault.tsx` (`210×210`, white quiet-zone framing, expiry timestamp, fail-closed checks). |
| **PR #15** | `0f1f8a9` | Hardened background `worker()` in `services/api/app/main.py` with safe structured error logging (`error_type` + `sqlstate`, never secrets) and exponential backoff (`1s → 30s`). |

## Live Infrastructure State (Verified 2026-12-24 01:21 IST)

- **Supabase (`lbyayvpaiewkaptxotkq`, `ap-northeast-1`, Postgres `17.11.0.003`):** `ACTIVE_HEALTHY`.
  - Migrations applied: `0001_application_core`, `0002_device_reconciliation`, `0003_after_hours_pilot`, **`0004_pickup_and_courier`**, **`0005_command_authorization`**.
  - `pickup_otp_challenges` and `courier_code_messages` verified `rowsecurity = true`, revoked from `public`/`anon`/`authenticated`, granted to `service_role`.
  - Supabase Auth `/auth/v1/health`: `HTTP 200` (`GoTrue v2.200.0`).
- **Render (`hostelxpress-api-staging`):** Switched from `develop` → **`main`** and deployed **`0f1f8a9`** (`dep-dcm2aimc6qcc73f0emc0`, `Live`, zero `42501` / worker errors).
  - `GET /health`: `HTTP 200` → `{"status":"ok","mode":"production","database":"ready","integrations":{"payments":"configured","mqtt":"disabled"}}`.
  - `POST /webhooks/razorpay` (unsigned `{}`): `HTTP 401` (`{"detail":"Invalid payment webhook signature"}`).
  - Worker reconciliation verified: all 5 expired Nov 22–25 `Pending` orders cleaned up to `Failed (rider_no_show)`.
  - `hostelxpress_health` (read-only role) is no longer connected; Render currently connects as `postgres` via Supavisor Session pooler.
- **Local WSL `.env`:** `scripts/check_razorpay.py` still fails with `HTTP 401` (stale old `rzp_test_` key pair).

## Resume Checklist for Tomorrow

1. **Rotate exposed secrets** (never paste secrets in chat):
   - Rotate `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` (update Render, Razorpay webhook, and local WSL `.env` together).
   - Rotate Supabase `postgres` password (if shown unmasked anywhere).
2. **Least-privilege DB role:** Replace `postgres` in Render `DATABASE_URL` with a dedicated `NOSUPERUSER` role (e.g., `hostelxpress_api`) granted only required schema/table/sequence privileges (including `pickup_otp_challenges` & `courier_code_messages`), keeping `hostelxpress_health` read-only.
3. **Verify real Razorpay Test Mode QR:** After updating local WSL `.env`, run `HOSTELXPRESS_CHECK_RAZORPAY=1 python scripts/check_razorpay.py` to confirm `/payments/qr_codes` returns a real single-use ₹10 UPI QR now that KYC is complete.
4. **Live Mode readiness:** Complete Razorpay Live Mode website/app verification, switch to `rzp_live_` + Live webhook secret + `RAZORPAY_TEST_ONLY=false`, and upgrade Render off Free tier before accepting real payments.
5. **Cut Android APK `v1.9.1` (`versionCode: 15`):** Rebuild from `main` so phones include PR #14's live Razorpay QR `<Image>` fix.
6. **Optional minor lint:** Enable Supabase Auth Leaked Password Protection (`auth_leaked_password_protection` warning).
