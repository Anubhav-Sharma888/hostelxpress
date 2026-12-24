# HostelXpress

**Autonomous last-mile campus delivery — from Gate 2 straight to your hostel porch.**

HostelXpress is a full-stack campus rover delivery platform built for university residents. Students receive food parcels, courier deliveries (Amazon, Flipkart, Swiggy, Zomato, Instamart, Bluedart), and late-night tuck shop / After Hours orders via a 3-compartment autonomous delivery rover — eliminating long walks to the main gate, especially during late-night curfew hours.

> **Repository scope:** This repository owns the **student mobile & web application**, **FastAPI backend**, **authentication**, **Razorpay UPI QR payments**, **PostgreSQL/Supabase schema & RLS**, and the **authenticated hardware/server/app communication layer (`hostelxpress_link`)**. Gazebo, SLAM, route planning, motor control, firmware, and physical hardware assembly belong to the robotics team.

---

## Visual Showcase — v1.9.1 Dual-World UI (Daylight Ceramic Spatial + Chromatic Dusk Glass)

All screenshots below are **live rendered captures** from the implemented Expo Web / React Native application (`main`, `v1.9.1` — including `44×44px` touch targets, WCAG AA contrast upgrades, and PR #14's live Razorpay HTTPS QR image render).

### Daylight Ceramic Spatial (Parcel Routes)

![HostelXpress v1.9.1 Desktop Home — Daylight Ceramic Spatial](docs/preview/desktop-home.png)

| Desktop · Tilted 3D Campus Diorama | Desktop · Rover Key & ₹10 QR Pass |
| :---: | :---: |
| ![Desktop Live Tracking](docs/preview/desktop-tracking.png) | ![Desktop Pay & Unlock](docs/preview/desktop-payment.png) |

| Mobile · GATE 2 & RadialArcDock | Mobile · Live Tracking Strip | Mobile · Rover Key QR | Tablet · Daylight Ceramic |
| :---: | :---: | :---: | :---: |
| ![Mobile Home](docs/preview/mobile-home.png) | ![Mobile Tracking](docs/preview/mobile-tracking.png) | ![Mobile Payment](docs/preview/mobile-payment.png) | ![Tablet Home](docs/preview/tablet-home.png) |

### Chromatic Dusk Glass (After Hours · Tuck Shop · Merchant Queue)

| Desktop · After Hours (Open Window) | Desktop · Tuck Shop (Locked ₹280 Quote) | Desktop · Merchant Queue (Bay 01 · Insulated) |
| :---: | :---: | :---: |
| ![Desktop After Hours](docs/preview/desktop-afterhours-open.png) | ![Desktop Tuck Shop Quote](docs/preview/desktop-tuckshop-quote.png) | ![Desktop Merchant Queue](docs/preview/desktop-merchant.png) |

| Mobile · After Hours Hero | Mobile · Locked ₹280 Quote | Mobile · Merchant Queue |
| :---: | :---: | :---: |
| ![Mobile After Hours](docs/preview/mobile-afterhours-open.png) | ![Mobile Tuck Shop Quote](docs/preview/mobile-tuckshop-quote.png) | ![Mobile Merchant Queue](docs/preview/mobile-merchant.png) |

*Previous design archives:* [v1.8.0 Machined Obsidian Cockpit](docs/preview/v1.8-obsidian-cockpit/) · [Figma — v2 Studio Editorial](https://www.figma.com/design/iTGrxATS73FWD67DmjhLOQ?node-id=5-68) · [Design Spec](docs/design/v2-studio-editorial.md)

---

## Download the Android App

* **Latest Release (`v1.9.1` — Dual-World Live QR + A11y Polish):** [v1.9.1 Release](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.9.1) · [All Releases](https://github.com/Anubhav-Sharma888/hostelxpress/releases) · [Actions Build Status](https://github.com/Anubhav-Sharma888/hostelxpress/actions)
* **Previous Releases:** [v1.9.0 (Dual-World Ceramic & Dusk)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.9.0) · [v1.8.0 (Machined Obsidian Cockpit)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.8.0) · [v1.7.0 (Studio Editorial)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.7.0) · [v1.6.0 (Six Campus Hostels)](https://github.com/Anubhav-Sharma888/hostelxpress/releases/tag/v1.6.0)

> **Testing build notice:** Android APKs published on GitHub Releases are standalone debug-signed staging/QA builds (they bundle JavaScript and require no Metro server). They are tester artifacts, not Play Store production builds. Always verify the `.sha256` checksum attached to each release before installing.

---

## What the Application Does

* **Gate 2 → Hostel Parcel Dispatch (`₹10` flat, zero surge):** Book an autonomous rover bay from the Campus Gate 2 Fixed Hub to any of the **6 confirmed campus hostels**:
  * **Boys Hostels:** Bhagat Singh Hostel, Ratan Tata Hostel, APJ Abdul Kalam Hostel, Vikram Sarabhai Hostel
  * **Girls Hostels:** Kalpana Chawla Hostel, Gargi Hostel
* **Two-Factor Physical Security (`OTP 1` vs `OTP 2`):**
  * **`OTP 1` (Courier Loading):** Optional delivery-company OTP forwarded once to the rover display at Gate 2 for courier handoff. `OTP 1` never opens a student compartment.
  * **`OTP 2` (Student Pickup Vault):** Generated only after verified `₹10` payment capture on arrival. Both captured payment **and** a consumed order-bound `OTP 2` are required before the backend authorizes the assigned inner compartment lid to open.
* **Live Order Tracking & Honest Telemetry:** Displays stage-based campus route progress, rover identity, battery level, and assigned bay. Telemetry is marked stale after 15 seconds without a fresh pulse — the app never fabricates fake GPS coordinates or ETAs.
* **After Hours & Tuckshop Express:** Late-night campus snacks and hot food pilot with server-confirmed departure windows, compartment capacity, quote locking, and a dedicated Merchant Staff queue (`/merchant`).
* **Offline QA Preview Mode:** Explore the complete UI with sample orders right from the sign-in screen without needing a live backend or credentials.

---

## User Instructions (How to Use HostelXpress)

### 1. Installing on Android
1. Open the [Releases page](https://github.com/Anubhav-Sharma888/hostelxpress/releases) on your Android device and download the latest `HostelXpress-v*-Staging.apk`.
2. If prompted by Android, allow installation from your browser or Files app (*Install unknown apps*).
3. Tap the APK to install (updates preserve existing app data when signed with the same QA key).

### 2. Exploring Offline (QA Preview)
1. Open **HostelXpress**.
2. On the Sign-In screen, tap **Skip sign-in for testing** inside the **QA Preview Mode** card.
3. Browse Home, Active Delivery tracking, Booking, and Payment/Unlock preview states locally (no backend, payment, or rover calls are made).

### 3. Booking & Collecting a Parcel
1. **Sign In & Set Your Hostel:** Sign in with your campus account (or demo session locally) and select your default hostel under **Profile**.
2. **Send Your Package to Gate 2:** When ordering on Amazon, Flipkart, Swiggy, or Zomato, set the drop address to **"Gate 2 HostelXpress Desk"**.
3. **Book a Rover (`₹10`):**
   * Tap **₹10 DISPATCH** on the Home screen radial dial (or **SEND**).
   * Confirm your **Destination Hostel**, enter your **Room & Wing**, pick the **Courier Carrier**, and enter the **AWB / Delivery Slip ID**.
   * Tap **Confirm booking**. A compartment bay is reserved automatically.
4. **Courier Loading (`OTP 1`):** If your courier requires a delivery OTP at Gate 2, enter it in the **Courier OTP · OTP 1** card on your active order screen so the rover displays it once to the rider.
5. **Track Across Campus:** Watch your order progress (`Pending → Loaded → Transit → Arrived`) on the **Rover Live Tracking** screen.
6. **Pay & Unlock on Arrival (`OTP 2`):**
   * Meet the rover at your hostel entrance porch when status changes to **Arrived**.
   * Tap **Show ₹10 UPI QR** and complete payment using any UPI app.
   * Once payment is verified, tap **Generate pickup OTP 2** and enter the 6-digit code on the rover display.
   * Wait for **Ready to Collect · Bay #** confirmation, collect your parcel, and **close the lid firmly** so the rover confirms closure.

### 4. Ordering Late-Night Snacks (After Hours / Tuckshop)
1. From Home, tap **NIGHT** on the radial dial (or the **After Hours Delivery** card on desktop).
2. Pick an open campus merchant and departure window, add items to your cart, and tap **Get quote**.
3. Review the server-locked total and tap **Confirm This Order**.

### 5. Need Help or Stuck Lid?
* Never force a compartment lid open. Open **Help & History** from the bottom bar (or **Get help** on any order) to check the Troubleshooting Guide, review past deliveries, or contact HostelXpress campus support.

---

## Version Development History

| Version | Date | Key Milestones |
| :--- | :--- | :--- |
| **Phase 0 & Phase 1** | Oct 2026 | Ubuntu 22.04 toolchain, PostgreSQL/Supabase schema + RLS (`init.sql`), MQTT wire contract & TLS 1.3 proof, FastAPI backend, Expo student app, `hostelxpress_link` device connector, and Playwright E2E suite. |
| **Phase 2 – Phase 4** | Oct – Nov 2026 | Real Supabase sign-in & onboarding, accessibility/screen coverage, After Hours & Tuckshop pilot, and deterministic Phase 4 hardware adapter acceptance harness (9 safety/idempotency guarantees). |
| **`v1.1.0`** | 17 Nov 2026 | First standalone Android QA APK with Stitch 4-screen redesign (Home, Booking, Tracking, Pickup) and Offline QA Preview mode. |
| **`v1.2.0` – `v1.4.0`** | 19 – 20 Nov 2026 | Reproducible Android bundle-env plugin (`withAndroidBundleEnv.cjs`), backend/rover tracking & QR payment wiring, After Hours RLS hardening (`0003`), and Supabase TLS CA verification. |
| **`v1.5.0` – `v1.5.2`** | 20 – 21 Nov 2026 | Automated GitHub Actions Android Staging pipeline, cold-start staging sign-in resilience, dedicated Delivery History screen (`/history`), and support dialer integration. |
| **`v1.6.0`** | 21 – 24 Nov 2026 | Six confirmed campus hostels, strict `OTP 1` (courier display) vs `OTP 2` (paid student pickup) architecture (`0004` & `0005` migrations), read-only Razorpay payment recovery, audit remediation, and zero-vulnerability dependency lockfile. |
| **`v1.7.0`** | Dec 2026 | Complete **v2 · Studio Editorial** UI redesign across all screens in Figma and `apps/student` with daylight studio 3D rover photography, 3D campus map, matte-carbon Pay & Unlock vault, full codebase flaw audit fixes (hostel names, factual profile/delivery states, modal navigation, demo merchant fast-track, refreshed TypeScript router types), and automated `v1.7.0` Android Staging release workflow. |
| **`v1.8.0`** | Dec 2026 | **Machined Obsidian Cockpit (Direction B)** full dark spatial redesign across all 25 student & pilot app files (`PR #10`): illuminated wireframe **3-Bay `RoverCutaway`**, dark vector **`CampusMap`** schematic, unified Two-Stage **`UnlockVault`**, floating carbon HUD/dock, zero new npm dependencies, and signed `v1.8.0` Android Staging APK (`versionCode: 13`, `phoneTested: false`). |
| **`v1.9.0`** | 22 Dec 2026 | **Dual-World UI Redesign** (`Daylight Ceramic Spatial` + `Chromatic Dusk Glass`), live-seeded pilot QA polish, targeted `plist ^5.0.1` override (`0` vulnerabilities), and `v1.9.0` Android Staging APK (`versionCode: 14`, `phoneTested: false`). |
| **`v1.9.1`** *(Current)* | 25 Dec 2026 | **Live Razorpay QR, Accessibility & Backend Reliability Update:** restored real Razorpay HTTPS QR `<Image>` inside `UnlockVault.tsx` (`PR #14`, verified by APK bundle assertion), enforced **`44×44px` minimum touch targets** and **WCAG AA contrast** across both Dual-World themes (`PR #16`, verified at `360×800` & `390×844` with `0` overflow / `0` small controls), added zero-secret GitHub Actions **Supabase Keep-Alive** workflow + paired `css-select`/`domutils` overrides (`PR #13`), added background `worker()` error-type/`sqlstate` logging and exponential backoff (`PR #15`), applied migrations `0004`/`0005` on Supabase and cut Render over from `develop` → `main`, refreshed live `v1.9.1` screenshots, and cut `v1.9.1` Android Staging APK (`versionCode: 15`, `phoneTested: false`). |

---

## Repository Architecture

| Path | Purpose |
| :--- | :--- |
| `apps/student/` | Expo SDK 58 React Native + Web student application (`v1.9.1`, Dual-World Ceramic & Dusk UI, WCAG AA + live Razorpay QR) |
| `services/api/` | FastAPI backend: authenticated student API, reservations, timers, Razorpay QR/webhooks, OTP1/OTP2 store, device ingest, MQTT bridge/worker |
| `integrations/device_connector/` | Drop-in Python connector (`hostelxpress_link`) for the robotics team: TLS MQTT, signed HTTP, durable ledger, local safety guards |
| `supabase/` | Database schema (`init.sql`), migrations (`0001`–`0005`), and disposable PostgreSQL RLS/concurrency tests |
| `contracts/mqtt/` | Versioned MQTT JSON payload schemas (`wire.schema.json`) |
| `docs/` | Architecture, MQTT contract, hardware handoff, OTP1/OTP2 design, live `v1.9.1` Dual-World screenshots plus `v1.8.0` & `v2` archives, and phase/audit review records |
| `scripts/` | Ubuntu setup, Phase 0 checks, local demo stack (`run_demo.sh` / `stop_demo.sh`), and local Android APK build script |
| `tests/` | Contract tests, Playwright E2E journeys, and loopback adapter/MQTT TLS acceptance harnesses |
| `.github/workflows/` | CI pipelines (`phase0.yml`, `phase1.yml`), zero-secret `supabase-keepalive.yml`, and verified Android Staging release workflows |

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

# Student app typecheck, lint, unit tests (41 tests), and web bundle export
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

* Local PostgreSQL, demo, and QA Preview checks do **not** claim live Supabase Auth/API behavior, live HiveMQ ACLs, real Razorpay money movement, or physical robot actuation — each requires its own separately authorized integration acceptance.
* Never commit backend, database, MQTT, or payment secrets to the repository or bundle them in `apps/student`.
* For detailed historical audit records and deployment gates (migrations `0004`/`0005` are now applied on staging Supabase; rotate exposed credentials and switch Render off the `postgres` owner role to a least-privilege role before live payments), see [docs/progress.md](docs/progress.md), [docs/reviews/2026-11-24-audit-and-merge.md](docs/reviews/2026-11-24-audit-and-merge.md), and [docs/hardware-handoff.md](docs/hardware-handoff.md).
