# HostelXpress

**Autonomous last-mile campus delivery — from Gate 2 straight to your hostel porch.**

HostelXpress is a full-stack campus rover delivery platform built for university residents. Students receive food parcels, courier deliveries (Amazon, Flipkart, Swiggy, Zomato, Instamart, Bluedart), and late-night tuck shop / After Hours orders via a 3-compartment autonomous delivery rover — eliminating long walks to the main gate, especially during late-night curfew hours.

> **Repository scope:** This repository owns the **student mobile & web application**, **FastAPI backend**, **authentication**, **Razorpay UPI QR payments**, **PostgreSQL/Supabase schema & RLS**, and the **authenticated hardware/server/app communication layer (`hostelxpress_link`)**. Gazebo, SLAM, route planning, motor control, firmware, and physical hardware assembly belong to the robotics team.

---

## Visual Showcase — `v2.2.0` Horizon Monolith UI (Android 16 Device Captures)

All screenshots below are **real physical device captures** from `HostelXpress v2.2.0` (`arm64-v8a` APK, `14.59 MB` / `13.91 MiB`) running on **Android 16 (`LAVA LXX518`, `1200×2652` @ `520 dpi`)** in Offline QA Preview mode.

For full color tokens, typography, spacing, motion springs, assets, and UX safety rules, see **[DESIGN.md](DESIGN.md)**.

### Core Parcel Flow (Sign-In · Home · Booking · Live Tracking)

| Sign-In & QA Preview | Home · `GATE 2` Mist Hero | Book Delivery Modal (6 Hostels) | Live Tracking · Isometric 3D Map |
| :---: | :---: | :---: | :---: |
| ![v2.2.0 Sign-In](docs/preview/v2.2-horizon-monolith/01-sign-in.png) | ![v2.2.0 Home](docs/preview/v2.2-horizon-monolith/02-home.png) | ![v2.2.0 Book Modal](docs/preview/v2.2-horizon-monolith/03-book-modal.png) | ![v2.2.0 Live Tracking](docs/preview/v2.2-horizon-monolith/04-tracking-map.png) |

### Pickup Vault, Open Bay, After Hours, Orders & Help

| `ROVER KEY` Vault (Pay · `OTP 2`) | Open Bay · `READY TO COLLECT` | After Hours (Dark Basalt) | Active Orders | Help & History |
| :---: | :---: | :---: | :---: | :---: |
| ![v2.2.0 Pickup Vault](docs/preview/v2.2-horizon-monolith/05-vault-arrived.png) | ![v2.2.0 Open Bay Rover](docs/preview/v2.2-horizon-monolith/06-vault-open-rover.png) | ![v2.2.0 After Hours](docs/preview/v2.2-horizon-monolith/07-afterhours.png) | ![v2.2.0 Orders](docs/preview/v2.2-horizon-monolith/08-orders.png) | ![v2.2.0 Help & History](docs/preview/v2.2-horizon-monolith/09-help.png) |

*Design system & archives:* **[DESIGN.md](DESIGN.md)** · [Figma — Horizon Monolith (`KYLBAs09cxB7tJCBbuG8PC`)](https://www.figma.com/design/KYLBAs09cxB7tJCBbuG8PC) · [v1.9.1 Dual-World Web Captures](docs/preview/) · [v1.8.0 Machined Obsidian Cockpit](docs/preview/v1.8-obsidian-cockpit/) · [v2 Studio Editorial Spec](docs/design/v2-studio-editorial.md)

---

## Download the Android App

* **Latest Release (`v2.2.0` — Production Hardening, `arm64-v8a`):** [v2.2.0 Release](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v2.2.0) — **`14,587,455` bytes (`13.91 MiB`)**
  * APK download size progression: **`103.7 MB` (`v2.0.0`) → `35.0 MB` (`v2.1.0`, `arm64-v8a`) → `14.6 MB` (`v2.2.0`, compressed `.so` + Hermes + dropped dead assets/fonts)**
* **All Releases:** [GitHub Releases](https://github.com/Anubhav-Sharma888/hostelxpress/releases) · [Actions Build Status](https://github.com/Anubhav-Sharma888/hostelxpress/actions)
* **Previous Releases:** [v2.1.0 (Hardening & Polish)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v2.1.0) · [v2.0.0 (Horizon Monolith Hybrid 3D UI)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v2.0.0) · [v1.9.1 (Dual-World Live QR + A11y Polish)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.9.1) · [v1.9.0 (Dual-World Ceramic & Dusk)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.9.0) · [v1.8.0 (Machined Obsidian Cockpit)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.8.0)

> **Testing build notice:** Android APKs published on GitHub Releases are standalone debug-signed staging/QA builds (they bundle JavaScript and require no Metro server). They are tester artifacts, not Play Store production builds. Always verify the `.sha256` checksum attached to each release before installing.

---

## What the Application Does

* **Gate 2 → Hostel Parcel Dispatch (`₹10` flat, zero surge):** Book an autonomous rover bay from the Campus Gate 2 Fixed Hub to any of the **6 confirmed campus hostels**:
  * **Boys Hostels:** Bhagat Singh Hostel, Ratan Tata Hostel, APJ Abdul Kalam Hostel, Vikram Sarabhai Hostel
  * **Girls Hostels:** Kalpana Chawla Hostel, Gargi Hostel
* **Two-Factor Physical Security (`OTP 1` vs `OTP 2`):**
  * **`OTP 1` (Courier Loading):** Optional delivery-company OTP forwarded once to the rover display at Gate 2 for courier handoff. `OTP 1` never opens a student compartment.
  * **`OTP 2` (Student Pickup Vault):** Generated only after verified `₹10` payment capture on arrival. Both captured payment **and** a consumed order-bound `OTP 2` are required before the backend authorizes the assigned inner compartment lid to open.
* **Live Order Tracking & Honest Telemetry:** Displays stage-based campus route progress, rover identity, battery level, and assigned bay. Telemetry is marked stale (`STALE >15S`) after 15 seconds without a fresh pulse — the app never fabricates fake GPS coordinates or ETAs.
* **After Hours & Tuckshop Express:** Late-night campus snacks and hot food pilot with server-confirmed departure windows, compartment capacity, quote locking, and a dedicated Merchant Staff queue (`/merchant`).
* **Offline QA Preview Mode:** Explore the complete UI with sample orders right from the sign-in screen without needing a live backend or credentials.

---

## User Instructions (How to Use HostelXpress)

### 1. Installing on Android
1. Open the [Releases page](https://github.com/Anubhav-Sharma888/hostelxpress/releases) on your Android device and download `HostelXpress-v2.2.0-Staging-arm64-v8a.apk` (verify the `.sha256` file if desired).
2. If prompted by Android, allow installation from your browser or Files app (*Install unknown apps*).
3. Tap the APK to install (updates preserve existing app data when signed with the same QA key).

### 2. Exploring Offline (QA Preview)
1. Open **HostelXpress**.
2. On the Sign-In screen, tap **Skip sign-in for testing** inside the **QA Preview Mode** card.
3. Browse Home, Active Delivery tracking, Booking, Pickup Vault (`1. Pay → 2. OTP 2 → 3. Collect → 4. Done`), Orders, and Help locally (no backend, payment, or rover calls are made).

### 3. Booking & Collecting a Parcel
1. **Sign In & Set Your Hostel:** Sign in with your campus account (or demo session locally) and select your default hostel under **Profile**.
2. **Send Your Package to Gate 2:** When ordering on Amazon, Flipkart, Swiggy, or Zomato, set the drop address to **"Gate 2 HostelXpress Desk"**.
3. **Book a Rover (`₹10`):**
   * Tap **DISPATCH · ₹10** on the Home screen.
   * Choose your destination hostel, carrier, room/wing, and parcel note / delivery slip ID.
   * Tap **Confirm booking**. A compartment bay is reserved automatically.
4. **Courier Loading (`OTP 1`):** If your courier requires a delivery OTP at Gate 2, enter it in the **Courier OTP · OTP 1** card on your active order screen so the rover displays it once to the rider.
5. **Track Across Campus:** Watch your order progress (`Pending → Loaded → Transit → Arrived`) on the **Rover Live Tracking** screen.
6. **Pay & Unlock on Arrival (`OTP 2`):**
   * Meet the rover at your hostel entrance porch when status changes to **Arrived**.
   * View the Razorpay UPI QR on the **ROVER KEY** vault (or tap **Open QR image in browser** to save and scan from a UPI app gallery on a single phone).
   * Once payment is verified, tap **Generate pickup OTP 2** and enter the 6-digit code on the rover display.
   * Wait for **READY TO COLLECT · Bay #** confirmation, collect your parcel, and **close the lid firmly** so the rover confirms closure.

### 4. Ordering Late-Night Snacks (After Hours / Tuckshop)
1. From Home, tap **After Hours**.
2. Pick an open campus merchant and departure window, add items to your cart, and tap **Get quote**.
3. Review the server-locked total and tap **Confirm This Order**.

### 5. Need Help or Stuck Lid?
* Never force a compartment lid open. Open **Help** from the bottom bar to check the Troubleshooting Guide, open **Delivery history**, or call HostelXpress campus support (when configured for the build).

---

## Version Development History

| Version | Date | Key Milestones |
| :--- | :--- | :--- |
| **Phase 0 & Phase 1** | Oct 2026 | Ubuntu 22.04 toolchain, PostgreSQL/Supabase schema + RLS (`init.sql`), MQTT wire contract & TLS 1.3 proof, FastAPI backend, Expo student app, `hostelxpress_link` device connector, and Playwright E2E suite. |
| **Phase 2 – Phase 4** | Oct – Nov 2026 | Real Supabase sign-in & onboarding, accessibility/screen coverage, After Hours & Tuckshop pilot, and deterministic Phase 4 hardware adapter acceptance harness (9 safety/idempotency guarantees). |
| **`v1.1.0` – `v1.6.0`** | Nov 2026 | Standalone Android QA APKs, Stitch redesign, reproducible `withAndroidBundleEnv.cjs`, After Hours RLS (`0003`), six confirmed campus hostels, strict `OTP 1` / `OTP 2` separation (`0004` & `0005`), and read-only Razorpay payment recovery. |
| **`v1.7.0` – `v1.8.0`** | Dec 2026 | **v2 Studio Editorial** redesign, followed by **Machined Obsidian Cockpit** full dark spatial redesign (`PR #10`). |
| **`v1.9.0` – `v1.9.1`** | 22 – 25 Dec 2026 | **Dual-World UI** (`Daylight Ceramic Spatial` + `Chromatic Dusk Glass`), live Razorpay HTTPS QR `<Image>` (`PR #14`), `44×44px` touch targets & WCAG AA contrast (`PR #16`), worker backoff & SQLSTATE logging (`PR #15`), and Supabase Keep-Alive workflow (`PR #13`). |
| **`v2.0.0`** | 25 Dec 2026 | **Horizon Monolith Hybrid 3D UI** (`PR #18`): Figma 4-page design system (`KYLBAs09cxB7tJCBbuG8PC`), Stranding Horizon mist sky, redesigned satin-obsidian & champagne-titanium 3-bay rover, Arrakis Monolith basalt/brass `ROVER KEY` vault, and Kinetic Prism isometric 3D campus map (`103.7 MB` universal APK). |
| **`v2.1.0`** | 25 Dec 2026 | **Hardening & Polish** (`PR #19`): single-phone QR actions, hidden bottom dock on `/order/[id]`, split `UnlockVault`/`order/[id]`/`tuckshop`, open-bay rover plate (`rover-mist-open.jpg`), `least_privilege_api_role.sql` + security runbook, `arm64-v8a` ABI split + Gradle cache (`35.0 MB` APK), and first physical Android 16 QA pass. |
| **`v2.2.0`** *(Current)* | 25 – 29 Dec 2026 | **Production Hardening, Android Polish & Compression** (`PR #20`, `PR #21`, `PR #22`): non-bricking `payment.failed` retries, `refund.processed` webhook + `NOT Refunded` guards, `SimPaid` gated to `is_demo`, Razorpay HTTPS host allowlist + fail-closed expiry, batched `serialize_orders` (`<= 4` SQL queries), pooled `httpx.Client`, `hmac.compare_digest` + `FOR UPDATE` row locks, production `/docs` disabled + HSTS, `35s` client timeout + jittered `GET` retries + `AppState` foreground refresh, all 9 static TTFs wired (`0` dead fonts), `MaterialCommunityIcons` → `Ionicons`, 13 dead assets deleted, `withSideloadOptimization.cjs` (**`14.6 MB` APK**), `Supabase Keep-Alive` `HTTP 429` retry-storm fix (`PR #21`), `node-forge` `1.5.0` (`PR #22`), and physical Android 16 `LAVA LXX518` verification. |

---

## Repository Architecture

| Path | Purpose |
| :--- | :--- |
| `DESIGN.md` | Authoritative **Horizon Monolith (`v2.2.0`)** design system (colors, typography, motion, assets, UX safety rules) |
| `apps/student/` | Expo SDK 58 React Native + Web student application (`v2.2.0`, `versionCode: 18`, 52 unit tests, `withSideloadOptimization.cjs`) |
| `services/api/` | FastAPI backend: authenticated student API, reservations, timers, Razorpay QR/webhooks/refunds, OTP1/OTP2 store, device ingest, MQTT bridge/worker |
| `integrations/device_connector/` | Drop-in Python connector (`hostelxpress_link`) for the robotics team: TLS MQTT, signed HTTP, durable ledger, local safety guards |
| `supabase/` | Database schema (`init.sql`), migrations (`0001`–`0005`), `sql/least_privilege_api_role.sql`, and disposable PostgreSQL RLS/concurrency tests |
| `contracts/mqtt/` | Versioned MQTT JSON payload schemas (`wire.schema.json`) |
| `docs/` | Architecture, MQTT contract, hardware handoff, OTP1/OTP2 design, security runbook, physical `v2.2.0` device captures, and historical archives |
| `scripts/` | Ubuntu setup, Phase 0 checks, local demo stack (`run_demo.sh` / `stop_demo.sh`), and local Android APK build script (`--build-cache`) |
| `tests/` | Contract tests, Playwright E2E journeys, and loopback adapter/MQTT TLS acceptance harnesses |
| `.github/workflows/` | CI pipelines (`phase0.yml`, `phase1.yml` on `ubuntu-24.04`), zero-secret `supabase-keepalive.yml`, and Node 24 Android Staging release workflows |

---

## Developer Setup (Canonical Linux Workspace)

All application development, dependency installation, builds, and tests run in **Ubuntu 22.04 LTS on WSL 2** at the authoritative checkout:

```text
/home/anubhav_sharma_888/src/hostelxpress
```

> The Windows folder `C:\Anubhav Sharma\Projects\HoestelXpress` is a review mirror only. Always edit and run commands inside Ubuntu Linux, then mirror source deliverables back for Windows review.

### Quick Start in Ubuntu

```bash
cd /home/anubhav_sharma_888/src/hostelxpress
source .tools/env.sh
```

### Run Verification Checks

```bash
# Phase 0 MQTT contract checks
bash scripts/check_phase0.sh

# Student app typecheck, lint, unit tests (52 tests), and web bundle export
cd apps/student
npm run typecheck
npm run lint
npm test
npx expo export --platform web

# Device connector & non-DB API unit suites
cd /home/anubhav_sharma_888/src/hostelxpress
pytest -q integrations/device_connector/tests/
(cd services/api && PYTHONPATH=. pytest -q tests/ -k 'not postgres and not db')
```

### One-Command Local Demo

```bash
bash scripts/run_demo.sh
# Stops cleanly with:
bash scripts/stop_demo.sh
```

### Disposable Database Tests (Opt-In Only)

Never run `supabase/tests/bootstrap_local_auth.sql` against a real Supabase database. Against an empty disposable PostgreSQL 15+ instance:

```bash
psql -X --set ON_ERROR_STOP=1 --file supabase/tests/bootstrap_local_auth.sql
psql -X --set ON_ERROR_STOP=1 --file supabase/init.sql
HOSTELXPRESS_TEST_DATABASE=disposable bash scripts/check_phase0.sh --database
```

---

## Security & Verification Boundaries

* **What has been verified in `v2.2.0`:** Automated CI checks (`foundation`, `backend`, `student`), `203` backend + device connector pytest checks against disposable PostgreSQL 17 with mocked Razorpay responses, `52/52` student unit tests, `17/17` contract checks, `14,587,455`-byte `arm64-v8a` APK release build, and physical **Android 16 (`LAVA LXX518`)** Offline QA Preview UI inspection with zero logcat errors.
* **What is NOT yet live / verified (external owner-only items):**
  1. **Razorpay Live Mode:** Live KYC/Dynamic QR approval, `rzp_live_` keys, and registering the `refund.processed` webhook (no real `₹10` live payment has been tested on a phone yet).
  2. **Supabase & Secrets Cutover:** Applying `supabase/sql/least_privilege_api_role.sql` on live Supabase, switching Render `DATABASE_URL` off the `postgres` owner role, and rotating any previously exposed Postgres/Razorpay credentials.
  3. **Render Always-On Tier:** Upgrading off Free tier to eliminate ~20s cold starts and `hibernate-rate-limited` responses.
  4. **Hardware & MQTT:** Enrolling physical rover hardware with live HiveMQ ACLs and physical actuation acceptance.
  5. **Production App Signing:** Replacing the staging keystore and package ID (`com.anonymous.hostelxpressstudent`) before any Play Store / public release.
* Never commit backend, database, MQTT, or payment secrets to the repository or bundle them in `apps/student`.
* For detailed runbooks and audit history, see [docs/security/2026-12-25-pre-live-security-runbook.md](docs/security/2026-12-25-pre-live-security-runbook.md), [docs/progress.md](docs/progress.md), and [docs/hardware-handoff.md](docs/hardware-handoff.md).
