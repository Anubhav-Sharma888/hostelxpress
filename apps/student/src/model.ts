import type {Bot, DemoAction, Order, OrderStatus, PickupState, Session} from './api';

// HostelXpress v3 Dual-World: Daylight Ceramic Spatial (parcels) + Chromatic Dusk Glass (After Hours).
export const COLORS = {
  // Core semantic tokens (all existing keys preserved — Daylight Ceramic Spatial)
  ink: '#0D1117',
  muted: '#646B75',
  forest: '#0F9D6F',
  dark: '#14171C',
  mint: '#DDF7EC',
  primary: '#EA4E24',
  lime: '#EA4E24',
  onLime: '#FFFFFF',
  lavender: '#E5E8EC',
  orange: '#EA4E24',
  peach: '#FDECE6',
  canvas: '#EDF1F5',
  white: '#FFFFFF',
  line: '#D8DCE2',
  danger: '#DC2626',
  pale: '#F4F5F7',
  teal: '#059669',
  stone: '#E6E9ED',
  // Additive Ceramic Spatial tokens
  surface: '#FFFFFF',
  surfaceRaised: '#F8F9FA',
  surfaceDeep: '#E2E5E9',
  hairline: '#D2D7DE',
  amber: '#C26A0E',
  glowOrange: '#EA4E2428',
  glowEmerald: '#0F9D6F28',
  hudBg: '#FFFFFFCC',
  pureWhite: '#FFFFFF',
};

// Chromatic Dusk Glass palette (Concept B — After Hours, Tuck Shop, Merchant Queue)
// Horizon Monolith v2.0 Hybrid palette
// (Stranding Horizon mist + Arrakis Monolith basalt/brass + Kinetic Prism bone/carbon/vermilion)
export const HM = {
  mist: '#EDF1F5',
  mistTop: '#EEF2F6',
  bone: '#F5F4EF',
  porcelain: '#FFFFFF',
  basalt: '#11100E',
  basaltRaised: '#1B1A17',
  basaltLine: '#2E2B25',
  carbon: '#0B0C0E',
  ink: '#0D1117',
  muted: '#475569',
  brass: '#D4943A',
  brassBright: '#E5B45D',
  brassBorder: '#E8BE72',
  brassInk: '#0B0C0E',
  brassTextDark: '#8A5612',
  vermilion: '#FF3B1F',
  voltJade: '#00C896',
  jadeDark: '#059669',
};

export const DUSK = {
  canvas: '#11100E',
  surface: '#1B1A17',
  surfaceRaised: '#262420',
  surfaceDeep: '#0B080C',
  glass: '#211920D9',
  line: '#2E2B25',
  hairline: '#D8925C38',
  ink: '#F7F3EE',
  muted: '#B5A69E',
  copper: '#D4943A',
  copperBright: '#E5B45D',
  copperSoft: '#D8925C24',
  emerald: '#00C896',
  emeraldSoft: '#0F2E24',
  amber: '#F5B041',
  danger: '#F87171',
  hudBg: '#161017E0',
};

export const STATUS_COPY: Record<OrderStatus, {label: string; title: string; description: string}> = {
  Pending: {label: 'Awaiting rider', title: 'A little closer to your door.', description: 'Your compartment is reserved. Waiting for the rider to load your parcel at Gate 2.'},
  Loaded: {label: 'Getting ready', title: 'Packed. Locked. Almost off.', description: 'Your parcel is safely loaded. The bot departs when full or when its loading window ends.'},
  Transit: {label: 'On the way', title: 'Your parcel is on the move.', description: 'The bot is travelling to your hostel. We will keep your delivery status updated here.'},
  Arrived: {label: 'Ready to collect', title: 'A small trip. A happy arrival.', description: 'Your delivery has arrived. Pay the ₹10 delivery fee to collect your parcel.'},
  Paid: {label: 'Payment confirmed · Waiting for unlock', title: 'Payment confirmed.', description: 'Waiting for a fresh unlock acknowledgement from the bot. Keep this screen open before collection.'},
  Completed: {label: 'Delivery complete', title: 'Delivered. Day made.', description: 'Your parcel was collected and the lid is closed. Thanks for travelling the last stretch with us.'},
  Failed: {label: 'Needs attention', title: 'Let’s get this sorted.', description: 'This delivery needs attention. Please check the details and contact your campus operator.'},
};
export const FLOW: OrderStatus[] = ['Pending', 'Loaded', 'Transit', 'Arrived', 'Paid', 'Completed'];
export const isActive = (order: Order) => !['Completed', 'Failed'].includes(order.status);
export const shortId = (id: string) => 'HX–' + id.slice(0, 6).toUpperCase();
export const formatAmount = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN', {maximumFractionDigits: 2});
export const formatTime = (value?: string | null) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleTimeString('en-IN', {hour: '2-digit', minute: '2-digit'}) : 'Not available';
export const formatDate = (value: string) => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString('en-IN', {day: 'numeric', month: 'short'}) : '—';
export const nextDemoAction = (status: OrderStatus): {action: DemoAction; label: string} | null => ({
  Pending: {action: 'load' as const, label: 'Simulate rider loading'},
  Loaded: {action: 'dispatch' as const, label: 'Advance demo clock & dispatch'},
  Transit: {action: 'arrive' as const, label: 'Simulate hostel arrival'},
  Arrived: {action: 'pay' as const, label: 'Simulate ₹10 payment'},
  Paid: {action: 'close_lid' as const, label: 'Simulate collection & lid closed'},
  Completed: null, Failed: null,
})[status];
export const CLOCK_SKEW_MS = 5_000;
const CONTROL_OR_SPACE_RE = /[\u0000-\u001f\u007f\s\\]/;
const VALID_HOSTNAME_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)*$/;

// Strict HTTPS host allowlist for Razorpay-issued QR image URLs.
// Allows ONLY https:// hosts rzp.io, razorpay.com, and *.razorpay.com
// with zero userinfo, custom ports, whitespace, backslashes, or control chars.
export function isSafeRazorpayQrUrl(value?: string | null): boolean {
  if (typeof value !== 'string' || value.length === 0 || CONTROL_OR_SPACE_RE.test(value)) {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username !== '' || parsed.password !== '') return false;
    if (parsed.port !== '') return false;
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !VALID_HOSTNAME_RE.test(hostname)) return false;
    return hostname === 'rzp.io' || hostname === 'razorpay.com' || hostname.endsWith('.razorpay.com');
  } catch {
    return false;
  }
}

// Fail-closed expiry check: in real mode, null/missing/unparseable expires_at
// MUST be treated as expired/invalid so neither QR nor OTP renders as valid.
export function isExpiresAtExpired(expiresAt?: string | null, now = Date.now(), failClosed = true): boolean {
  if (typeof expiresAt !== 'string' || expiresAt.trim().length === 0) {
    return failClosed;
  }
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) {
    return failClosed;
  }
  return ms <= now;
}

export function isStale(lastSeen?: string | null, now = Date.now()) {
  return !lastSeen || !Number.isFinite(Date.parse(lastSeen)) || now - Date.parse(lastSeen) > 15000;
}

// Matches derivePickupState telemetry freshness semantics (including the
// 5s phone clock-skew grace window and required telemetry_observed_at in real mode).
export function isBotTelemetryStale(
  bot: Pick<Bot, 'last_seen_at' | 'telemetry_observed_at'> | null | undefined,
  mode: Session['mode'] = 'real',
  now = Date.now(),
): boolean {
  if (!bot) return true;
  const fresh = (value?: string | null) => {
    if (!value) return false;
    const ms = Date.parse(value);
    return Number.isFinite(ms) && ms <= now + CLOCK_SKEW_MS && now - ms <= 15000;
  };
  if (mode !== 'real') {
    return !fresh(bot.last_seen_at);
  }
  return !fresh(bot.last_seen_at) || !fresh(bot.telemetry_observed_at);
}

export function freshRoverPosition(bot: Bot | null, now = Date.now()) {
  if (!bot || isStale(bot.last_seen_at, now) || isStale(bot.telemetry_observed_at, now)) return null;
  const {current_lat: lat, current_lng: lng} = bot;
  if (typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
      typeof lng !== 'number' || !Number.isFinite(lng) || Math.abs(lng) > 180) return null;
  return {lat, lng};
}

// Real pickup readiness belongs to one order and bay. Rover-wide UNLOCKED
// only drives explicitly simulated sessions; it cannot prove a real bay opened.
export function derivePickupState(order: Pick<Order, 'status' | 'bot' | 'pickup_state'>, mode: Session['mode'], now = Date.now()): PickupState {
  if (order.status !== 'Paid') return 'not_ready';
  const bot = order.bot;
  const fresh = (value?: string | null) => !!value && Number.isFinite(Date.parse(value)) &&
    Date.parse(value) <= now + CLOCK_SKEW_MS && now - Date.parse(value) <= 15000;
  if (mode !== 'real') {
    return bot?.status === 'UNLOCKED' && fresh(bot.last_seen_at) ? 'open' : 'otp_required';
  }
  if (order.pickup_state === 'unlock_pending' || order.pickup_state === 'reconciliation_required') {
    return order.pickup_state;
  }
  if (!bot || bot.status === 'FAULT_MODE' || !fresh(bot.last_seen_at) || !fresh(bot.telemetry_observed_at)) return 'not_ready';
  return order.pickup_state === 'open' || order.pickup_state === 'otp_required' ? order.pickup_state : 'not_ready';
}
