# HostelXpress — v2 Studio Editorial Redesign

**Figma Source (2 · Studio Editorial):** https://www.figma.com/design/iTGrxATS73FWD67DmjhLOQ?node-id=5-68
**3D Studio Showcase Stage:** https://www.figma.com/design/iTGrxATS73FWD67DmjhLOQ?node-id=8-285

![HostelXpress v2 Studio Editorial 3D Showcase](../preview/v2-studio-editorial/showcase-3d.png)

## Design Direction
- **Daylight Studio Editorial:** Sunlit warm-alabaster surfaces (\#F7F7F5\ / \#FFFFFF\) paired with matte carbon primary actions (\#111315\) and one signature international-orange brand accent (\#E8501A\).
- **Real Industrial Photography & Cartography:** Hasselblad-style daylight studio renders of the autonomous delivery rover resting seamlessly on a warm-stone cyclorama (\#ECEAE4\), paired with Apple Maps 3D daylight campus cartography.
- **High-Contrast Vault Moment:** On arrival, the Pay & Unlock screen transitions into a matte-carbon precision vault (\#131518\) inspired by physical digital key cards for verified Razorpay QR and single-use student pickup OTP2 unlocking.
- **Zero Clutter & Full Feature Parity:** Every existing HostelXpress student app workflow is preserved intact across 6 uncluttered mobile screens.

## Design System Tokens (Figma Variable Collection: \HostelXpress Studio Editorial\)
| Token | Value | Role |
|---|---|---|
| \surface/canvas\ | \#F7F7F5\ | Primary daylight screen background |
| \surface/card\ | \#FFFFFF\ | Elevated editorial sheets and grouped cards |
| \surface/stone\ | \#ECEAE4\ | Seamless studio rover cyclorama stage |
| \ink/primary\ | \#111315\ | Headlines, primary actions, active icons |
| \ink/secondary\ | \#5F656D\ | Body metadata and subtitles |
| \ink/tertiary\ | \#90969E\ | Quiet captions and inactive controls |
| \ccent/terracotta\ | \#E8501A\ | Active route, primary arrow disc, unlock CTA |
| \ccent/forest\ | \#15803D\ | Verified account & payment indicators |
| \line/hairline\ | \#E5E4DF\ | Quiet dividers between grouped rows |

## Screen Inventory

| Screen | Figma Node | Preview |
|---|---|---|
| 01 · Home | :65\ | ![Home](../preview/v2-studio-editorial/01-home.png) |
| 02 · Book Delivery (6 Hostels) | :133\ | ![Book Delivery](../preview/v2-studio-editorial/02-book-delivery.png) |
| 03 · Live Tracking | :184\ | ![Live Tracking](../preview/v2-studio-editorial/03-live-tracking.png) |
| 04 · Pay & Unlock (Razorpay QR + OTP2) | \8:89\ | ![Pay & Unlock](../preview/v2-studio-editorial/04-pay-and-unlock.png) |
| 05 · Deliveries & History | \8:144\ | ![Deliveries](../preview/v2-studio-editorial/05-deliveries-history.png) |
| 06 · Account & Support | \8:211\ | ![Account](../preview/v2-studio-editorial/06-account-support.png) |

## Bundled Studio Assets
- \pps/student/assets/rover-studio/rover-daylight.png\ — Integrated into \pps/student/src/app/index.tsx\ Home hero.
- \pps/student/assets/rover-studio/rover-open-parcel.png\ — Open pneumatic cargo hatch with parcel for Arrival / Pay & Unlock.
- \pps/student/assets/rover-studio/campus-map-daylight.png\ — Daylight 3D campus route map for Live Tracking & Booking.

## Implementation Alignment
- Student app screens updated to **v2 Studio Editorial** (`#F7F7F5` alabaster, `#FFFFFF` elevated cards, `#111315` matte carbon actions, `#E8501A` terracotta accent, `#131518` Pay & Unlock vault) while preserving the factual **₹10** Gate 2 campus tariff and all OTP1/OTP2 + Razorpay safety invariants.
