# HostelXpress Design System — Horizon Monolith (`v2.2.0`)

This document is the authoritative design-system reference for the **HostelXpress** student and pilot application in [`apps/student/`](apps/student/). Every color token, font mapping, motion spring, asset path, and screen rule below matches the live `v2.2.0` codebase on `main`.

- **Figma Design System:** [HostelXpress — Horizon Monolith (`KYLBAs09cxB7tJCBbuG8PC`)](https://www.figma.com/design/KYLBAs09cxB7tJCBbuG8PC) (4 pages: `00 · Concept Previews`, `01 · Foundations & Tokens`, `02 · Component Library`, `03 · Horizon Monolith 3D Screens`)
- **Historical Archives:** [v2 Studio Editorial Spec](docs/design/v2-studio-editorial.md) · [v1.8 Machined Obsidian Cockpit](docs/preview/v1.8-obsidian-cockpit/) · [v1.9.1 Dual-World Captures](docs/preview/)
- **Latest Physical Device Captures:** [`docs/preview/v2.2-horizon-monolith/`](docs/preview/v2.2-horizon-monolith/) (Android 16, `LAVA LXX518`, `1200×2652` @ `520 dpi`)

---

## 1. Visual Direction

**Horizon Monolith** is a hybrid spatial language combining three visual worlds so every phase of a delivery has distinct atmosphere and instant glanceability:

1. **Stranding Horizon Mist (Entry & Home):** Pale atmospheric sky (`#EDF1F5` → `#EEF2F6`), architectural campus backdrop, and a satin-obsidian & brushed champagne-titanium 3-bay autonomous rover (`HX-01`).
2. **Kinetic Prism Spatial (Tracking & Lists):** High-contrast bone/porcelain cards (`#F5F4EF` / `#FFFFFF`), isometric 3D campus diorama (`campus-map-kinetic.jpg`), vermilion route trace (`#FF3B1F`), and crisp `IBMPlexMono` status pills.
3. **Arrakis Monolith Vault (Payment, `OTP 2` & After Hours):** Deep basalt (`#11100E` / `#1B1A17`) accented with **Solar Brass** (`#D4943A` / `#E5B45D`) for paid dispatch actions and the two-stage `ROVER KEY` vault, shifting to **Volt Jade** (`#00C896`) only once the assigned compartment bay is physically open.

Route theming is controlled centrally in [`apps/student/src/app/_layout.tsx`](apps/student/src/app/_layout.tsx):
- **Light routes (`COLORS` / `HM`):** `/`, `/sign-in`, `/deliveries`, `/history`, `/help`, `/profile`, `/order/[id]`
- **Dark basalt routes (`DUSK` / `HM`):** `/afterhours`, `/tuckshop`, `/merchant`

---

## 2. Color Tokens

### Horizon Monolith Hybrid Palette (`HM` — `apps/student/src/model.ts`)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `HM.mist` | `#EDF1F5` | Primary light canvas behind mist hero and list screens |
| `HM.mistTop` | `#EEF2F6` | Top safe-area / gradient stop matching the rover sky |
| `HM.bone` | `#F5F4EF` | Warm recessed card / inset surface |
| `HM.porcelain` | `#FFFFFF` | Elevated light card surface |
| `HM.basalt` | `#11100E` | Primary dark surface (Vault, bottom dock, After Hours canvas) |
| `HM.basaltRaised` | `#1B1A17` | Secondary raised dark card / control |
| `HM.basaltLine` | `#2E2B25` | Hairline border on dark surfaces |
| `HM.carbon` | `#0B0C0E` | Deepest dark ink / pill background |
| `HM.ink` | `#0D1117` | Primary text on light surfaces |
| `HM.muted` | `#475569` | Secondary readable text on light surfaces (WCAG AA) |
| `HM.brass` | `#D4943A` | Primary paid action CTA (`DISPATCH · ₹10`, `Confirm booking`, active dock pill) |
| `HM.brassBright` | `#E5B45D` | Highlighted brass accent / icon / label on basalt |
| `HM.brassBorder` | `#E8BE72` | Subtle brass outline on dark interactive controls |
| `HM.brassInk` | `#0B0C0E` | Dark text placed on solid `HM.brass` buttons |
| `HM.brassTextDark` | `#8A5612` | High-contrast brass text on light surfaces |
| `HM.vermilion` | `#FF3B1F` | Route line, active hub marker, alert dot |
| `HM.voltJade` | `#00C896` | Unlocked bay confirmation, fresh telemetry dot, ready state |
| `HM.jadeDark` | `#059669` | Accessible emerald text / checkmark on light surfaces |

### Semantic Light Tokens (`COLORS` — `apps/student/src/model.ts`)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `COLORS.canvas` | `#EDF1F5` | Screen background |
| `COLORS.surface` / `white` | `#FFFFFF` | Primary card fill |
| `COLORS.surfaceRaised` | `#F8F9FA` | Subtle nested tile |
| `COLORS.surfaceDeep` | `#E2E5E9` | Recessed chip / track |
| `COLORS.line` / `hairline` | `#D8DCE2` / `#D2D7DE` | Light card borders |
| `COLORS.ink` | `#0D1117` | Primary light-mode copy |
| `COLORS.muted` | `#646B75` | Captions and metadata |
| `COLORS.primary` / `orange` | `#EA4E24` | Parcel dispatch accent / `New delivery` CTA |
| `COLORS.peach` | `#FDECE6` | Soft orange pill background |
| `COLORS.forest` | `#0F9D6F` | Positive status indicator |
| `COLORS.mint` | `#DDF7EC` | Soft success pill background |
| `COLORS.amber` | `#C26A0E` | Stale / warning status |
| `COLORS.danger` | `#DC2626` | Error / failed state |
| `COLORS.hudBg` | `#FFFFFFCC` | Translucent floating light header pill |

### Dark Pilot Route Tokens (`DUSK` — `apps/student/src/model.ts`)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `DUSK.canvas` | `#11100E` | Background for `/afterhours`, `/tuckshop`, `/merchant` |
| `DUSK.surface` | `#1B1A17` | Primary dark card |
| `DUSK.surfaceRaised` | `#262420` | Elevated dark tile |
| `DUSK.surfaceDeep` | `#0B080C` | Deep inset container |
| `DUSK.glass` | `#211920D9` | Frosted overlay panel |
| `DUSK.line` | `#2E2B25` | Card border |
| `DUSK.hairline` | `#D8925C38` | Warm brass-tinted divider |
| `DUSK.ink` | `#F7F3EE` | Primary light text on basalt |
| `DUSK.muted` | `#B5A69E` | Secondary text on basalt |
| `DUSK.copper` / `copperBright` | `#D4943A` / `#E5B45D` | Warm Solar Brass accent |
| `DUSK.emerald` / `emeraldSoft` | `#00C896` / `#0F2E24` | Open/ready bay indicator |
| `DUSK.amber` | `#F5B041` | Caution / pending window |
| `DUSK.danger` | `#F87171` | Destructive / error text on dark |
| `DUSK.hudBg` | `#161017E0` | Floating dark header background |

---

## 3. Typography

All **9 static TTFs** in `apps/student/assets/fonts/` are actively registered in `useFonts()` inside [`apps/student/src/app/_layout.tsx`](apps/student/src/app/_layout.tsx) (`0` unused font files):

| Registered Family | Source File | Usage |
| :--- | :--- | :--- |
| `DMSans` | `PlusJakartaSans-Regular.ttf` | Default body text (`15px / 22px`) |
| `DMSansMedium` | `PlusJakartaSans-Medium.ttf` | Secondary UI labels and form values |
| `DMSansSemiBold` / `DMSansBold` | `PlusJakartaSans-Bold.ttf` | Buttons, status pills, card headings, uppercase `Label` (`10.5px`, tracking `1.2`) |
| `ManropeBold` | `PlusJakartaSans-ExtraBold.ttf` | Screen `Heading` (`28px / 33px`, tracking `-0.7`), `GATE 2` hero |
| `SpaceGroteskMedium` / `SpaceGroteskBold` | `SpaceGrotesk-Medium.ttf`, `SpaceGrotesk-Bold.ttf` | Technical display numerals, bay selectors, hero metrics |
| `InstrumentSerif` | `InstrumentSerif-Regular.ttf` | Editorial vault title (`ROVER KEY`) |
| `IBMPlexMonoMedium` / `IBMPlexMonoBold` | `IBMPlexMono-Medium.ttf`, `IBMPlexMono-Bold.ttf` | Order IDs (`HX–…`), telemetry readouts, timers, `OTP 1` / `OTP 2` digits (`tabular-nums`) |

> Numeric counters, timers, battery percentages, and order codes always apply `TABULAR_STYLE` (`fontVariant: ['tabular-nums']`) so updates never jitter layout width.

---

## 4. Iconography & Visual Assets

- **Icons:** Exclusively **`@expo/vector-icons/Ionicons`** via the `<Icon />` wrapper in `apps/student/src/ui.tsx`. Unused `MaterialCommunityIcons.ttf` (`1.31 MB` raw) was removed in `v2.2.0`.
- **Rover & Campus Plates** (`apps/student/assets/horizon-monolith/`, `~464 KB` total):
  - `rover-mist-hero.jpg` — Closed 3-bay satin-obsidian & brushed champagne-titanium rover in morning mist (Home & Sign-In)
  - `rover-mist-open.jpg` — Matching open-bay rover plate shown only when `pickupState === 'open'` (`READY TO COLLECT`)
  - `campus-map-kinetic.jpg` — Isometric 3D campus diorama used by `CampusMap.tsx`
- **After Hours Plates** (`apps/student/assets/rover-dusk/`, `~312 KB` total):
  - `dusk-rover-hero.jpg`, `dusk-open-hatch.jpg`, `dusk-campus-map.jpg`
- **Asset Hygiene:** Dead assets from earlier design explorations were deleted (`-847 KB` in `v2.2.0`, `-4.47 MB` in `v2.1.0`). Zero unused fonts or images remain in the Android bundle.

---

## 5. Layout, Spacing, Touch Targets & Motion

- **Radii:** Cards `20–24dp`, modals/sheets `24–28dp` top radius, buttons/pills `999dp` (full capsule) or `14–16dp` (inputs/tiles).
- **Touch Targets:** Minimum `44×44dp` (hostel selector pills in `HostelPicker` `>= 48dp`).
- **Navigation Shell (`AppShell.tsx`):**
  - Floating basalt bottom dock (`Home`, `Orders`, `Help`) with active `HM.brass` pill on top-level tabs.
  - Bottom dock is **hidden on `/order/[id]`** so the `ROVER KEY` vault, QR payment panel, and `OTP 2` keypad get maximum vertical room without scrolling past navigation chrome.
  - Top route headers use opaque backgrounds matching the active canvas (`HM.mist` or `DUSK.canvas`) so scrolled content never bleeds behind titles.
- **Modals & Keyboard Handling:** `BookModal` and `sign-in.tsx` wrap forms in `KeyboardAvoidingView` with bottom Android navigation-bar clearance and inline validation notices.
- **Motion (`apps/student/src/motion.ts`):**
  - `SPRING_CRISP`: `{tension: 210, friction: 24}` for buttons, pills, and tactile transitions (`useNativeDriver: Platform.OS !== 'web'`).
  - `SPRING_SHEET`: `{tension: 170, friction: 22}` for bottom sheets and vault drawers.
  - Respects OS reduced-motion setting via `useReducedMotion()`.
  - Subtle `10ms` haptic tick on Android via `hapticTick()`.

---

## 6. Key Screens (`v2.2.0` Real Android 16 Captures)

| Screen | File | Purpose & Design Rules |
| :--- | :--- | :--- |
| **Sign-In / QA Entry** | `01-sign-in.png` | Mist banner, `QA Preview Mode` card above the fold, email/password form, curfew policy strip |
| **Home (`GATE 2`)** | `02-home.png` | Hero mist rover plate, hostel selector pill, live active-order strip with `Track →`, status bar, brass `DISPATCH · ₹10` CTA, `After Hours` & `Track Live` pills |
| **Book Delivery Modal** | `03-book-modal.png` | 2-column picker for all **6 confirmed hostels**, courier chips, persisted Room & Wing input, parcel note, fixed bottom `₹10 · Confirm booking` bar |
| **Live Tracking Map** | `04-tracking-map.png` | Isometric 3D campus map, vermilion route, dynamic pin, `STALE >15S` telemetry pill when fresh GPS is absent, 4-stage rail (`01 GATE 2` → `04 ARRIVED`) |
| **Pickup Vault (`Arrived`)** | `05-vault-arrived.png` | Single-line `1. Pay / 2. OTP 2 / 3. Collect / 4. Done` stepper, basalt/brass `ROVER KEY` (`InstrumentSerif`), single-line `BAY 01–03` selector, QR payment card |
| **Pickup Vault (`Open`)** | `06-vault-open-rover.png` | Volt Jade `Bay 2 is open` confirmation, telemetry strip, matching `rover-mist-open.jpg` plate, chronological `MISSION LOG` |
| **After Hours** | `07-afterhours.png` | Dark basalt (`DUSK`) theme, clear offline QA unavailability notice with `Exit preview & sign in` and `Back to Home` exits |
| **Orders List** | `08-orders.png` | Segmented `Active / Past` switcher, `shortId()` (`HX–…`) badges, unclipped `Open →` action, `Delivery history` row |
| **Help & History** | `09-help.png` | High-contrast light cards, support card (`CONFIG PENDING` when unconfigured), `Delivery history` link, expandable FAQ accordions |

---

## 7. Honesty, Accessibility & Safety UX Rules

1. **No Fake Telemetry or GPS:** `CampusMap` is explicitly captioned as a *stage-based campus map*, not turn-by-turn satellite navigation. Telemetry older than `15s` (with `5s` clock-skew grace) displays an explicit `STALE >15S` indicator.
2. **Honest Single-Phone UPI Flow:** Because the backend currently returns only HTTPS `qr_image_url` (no `upi://` intent), the QR action is labeled **`Open QR image in browser`** with gallery-import instructions — never a misleading native intent button.
3. **Fail-Closed QR URL Validation:** The client validates Razorpay QR HTTPS hosts and expiry (`isSafeRazorpayQrUrl`) before rendering or opening any payment link.
4. **Strict Two-Factor Pickup Separation:** `OTP 1` (courier display at Gate 2) and `OTP 2` (paid student pickup vault) are visually distinct stages. `OTP 2` unlocks only after verified payment capture on the backend.
5. **Isolated 1 Hz Timers:** Countdown displays run inside an isolated `useClock()` hook so ticking seconds never trigger full-screen re-renders.
6. **Honest Empty / Unconfigured States:** Support phone numbers, ETA fields, and live After Hours endpoints show explicit unconfigured / offline notices rather than placeholder data.
