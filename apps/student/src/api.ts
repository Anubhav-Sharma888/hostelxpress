import * as Crypto from 'expo-crypto';
import {createClient, type SupabaseClient} from '@supabase/supabase-js';

export type OrderStatus = 'Pending' | 'Loaded' | 'Transit' | 'Arrived' | 'Paid' | 'Completed' | 'Failed';
export type User = { id: string; name: string; hostel_block: string | null };
export type Bot = { id: string; status: string; battery_level: number | null; current_lat: number | null; current_lng: number | null; last_seen_at: string | null; telemetry_observed_at?: string | null; load_deadline_at?: string | null };
export type PickupState = 'not_ready' | 'otp_required' | 'unlock_pending' | 'open' | 'reconciliation_required';
export type Order = {
  id: string; status: OrderStatus; destination_hostel_block: string; parcel_label: string | null;
  amount: number; currency: string; created_at: string; rider_due_at: string;
  compartment_id: number | null; bot: Bot | null; timeline: {status: string; at: string}[];
  payment_status: string | null; pickup_state?: PickupState; failure_reason?: string | null; is_demo?: boolean;
};
export type DemoAction = 'load' | 'dispatch' | 'arrive' | 'pay' | 'close_lid';
// Real and demo sessions carry a server-issued bearer token. The offline QA
// preview session carries no credential-shaped field at all: nothing on that
// path can authenticate, so nothing there can reach a backend.
export type AuthedSession = { mode: 'real' | 'demo'; access_token: string; token_type: string; expires_in: number; user: User };
export type PreviewSession = { mode: 'qa-preview'; user: User };
export type Session = AuthedSession | PreviewSession;
export type Payment = { order_id: string; amount: number; currency: string; provider: 'demo' | 'razorpay'; status: 'pending' | 'paid' | 'refunded' | 'failed' | 'reconciling'; qr_image_url: string | null; qr_payload: string | null; expires_at: string | null };
export type PickupOtp2 = { order_id: string; code: string; expires_at: string; compartment: number; otp_type: 'student_pickup_otp2' };

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const AUTH_MODE: 'real' | 'demo' = SUPABASE_URL && SUPABASE_KEY ? 'real' : 'demo';
let supabaseClient: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!supabaseClient) supabaseClient = createClient(SUPABASE_URL as string, SUPABASE_KEY as string, {auth: {persistSession: false, autoRefreshToken: true}});
  return supabaseClient;
}
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) { super(message); this.name = 'ApiError'; this.status = status; }
}

// Raised from 12s to 35s to absorb Render Free cold starts (19.9-23s).
export const DEFAULT_TIMEOUT_MS = 35_000;
export const MAX_GET_RETRIES = 2;
const RETRYABLE_HTTP_STATUSES = new Set([502, 503, 504]);

export type RequestOptions = {
  method?: string;
  body?: unknown;
  idempotencyKey?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  retryBaseDelayMs?: number;
};

function isRetryableStatus(status: number): boolean {
  return status === 0 || RETRYABLE_HTTP_STATUSES.has(status);
}

function jitteredBackoffMs(attempt: number, baseDelayMs: number): number {
  const jitter = Math.floor(Math.random() * Math.max(1, Math.round(baseDelayMs * 0.5)));
  return Math.round(baseDelayMs * (attempt + 1)) + jitter;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function performRequest<T>(path: string, token: string | undefined, options: RequestOptions, method: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(API_URL + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? {'Content-Type': 'application/json'} : {}),
        ...(token ? {Authorization: 'Bearer ' + token} : {}),
        ...(options.idempotencyKey ? {'Idempotency-Key': options.idempotencyKey} : {}),
        ...(options.headers || {}),
      },
      ...(options.body !== undefined ? {body: JSON.stringify(options.body)} : {}),
      signal: controller.signal,
    });
    let body: unknown;
    try { body = await response.json(); } catch (error) {
      if (controller.signal.aborted) throw error;
      body = null;
    }
    if (!response.ok) {
      const detail = (body as {detail?: unknown} | null)?.detail;
      const message = typeof detail === 'string' ? detail : response.status === 401 ? 'Your session expired. Please sign in again.' : 'We could not complete this request. Please try again.';
      throw new ApiError(message, response.status);
    }
    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted || (error as Error).name === 'AbortError') {
      throw new ApiError('The server took too long to respond. Please try again.', 0);
    }
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  } finally { clearTimeout(timeout); }
}

export async function request<T>(path: string, token?: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  // Only idempotent GET requests are ever retried automatically.
  // Non-idempotent mutations (POST/PATCH/PUT/DELETE) must never be retried blindly.
  const maxRetries = method === 'GET' ? Math.max(0, Math.min(options.retries ?? MAX_GET_RETRIES, MAX_GET_RETRIES)) : 0;
  const baseDelayMs = Math.max(0, options.retryBaseDelayMs ?? 500);

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await performRequest<T>(path, token, options, method);
    } catch (error) {
      lastError = error;
      const status = error instanceof ApiError ? error.status : 0;
      if (attempt >= maxRetries || !isRetryableStatus(status)) {
        throw error;
      }
      if (baseDelayMs > 0) {
        await sleep(jitteredBackoffMs(attempt, baseDelayMs));
      }
    }
  }
  throw lastError;
}

export const newRequestId = () => Crypto.randomUUID();
