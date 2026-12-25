import React, {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';
import {ApiError, AUTH_MODE, DemoAction, Order, request, Session, supabase, User} from './api';
import {isActive} from './model';
import {fetchProfileWithOnboarding, signUpWithProfile} from './signup';
import {makeLocalBooking, QA_ORDERS, QA_SESSION, QA_USER} from './qa';

const ACTIVE_POLL_MS = 5_000;
const IDLE_POLL_MS = 45_000;
const MAX_BACKOFF_MS = 120_000;

export type RefreshOptions = {includeProfile?: boolean};

type AppStateValue = {
  session: Session | null; user: User | null; orders: Order[]; loading: boolean; error: string | null; updatedAt: number | null;
  signIn: (email: string, password: string) => Promise<void>; signUp: (email: string, password: string, name: string, hostel: string) => Promise<void>;
  updateProfile: (patch: {name?: string; hostel_block: string}) => Promise<User>;
  signOut: () => void;
  enterQaPreview: () => void;
  refresh: (options?: RefreshOptions) => Promise<void>; createOrder: (label: string, hostel: string, key: string) => Promise<Order>;
  advance: (id: string, action: DemoAction) => Promise<Order>;
};
const Context = createContext<AppStateValue | null>(null);
export function AppProvider({children}: {children: React.ReactNode}) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const alive = useRef(true);
  const generation = useRef(0);
  const refreshing = useRef(false);
  const hasActiveOrderRef = useRef(false);
  const consecutiveErrorsRef = useRef(0);
  const appStateRef = useRef<string | null | undefined>(AppState.currentState);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    hasActiveOrderRef.current = orders.some(isActive);
  }, [orders]);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (AUTH_MODE !== 'real') return;
    const {data} = supabase().auth.onAuthStateChange((event, authSession) => {
      if ((event !== 'TOKEN_REFRESHED' && event !== 'SIGNED_IN') || !authSession) return;
      setSession(current => current && current.mode === 'real' && current.access_token !== authSession.access_token ? {...current, access_token: authSession.access_token} : current);
    });
    return () => { data.subscription.unsubscribe(); };
  }, []);
  const clearPollTimer = useCallback(() => {
    if (pollTimerRef.current !== null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);
  const signOut = useCallback(() => {
    clearPollTimer();
    if (AUTH_MODE === 'real') void supabase().auth.signOut().catch(() => undefined);
    generation.current += 1; refreshing.current = false; consecutiveErrorsRef.current = 0;
    setSession(null); setUser(null); setOrders([]); setError(null); setUpdatedAt(null); setLoading(false);
  }, [clearPollTimer]);
  // QA preview (build-time flag): an in-memory session with sample data.
  // refresh() is a no-op in this mode, so nothing ever touches the network.
  const enterQaPreview = useCallback(() => {
    clearPollTimer();
    generation.current += 1; refreshing.current = false; consecutiveErrorsRef.current = 0;
    setSession({...QA_SESSION});
    setUser(QA_USER); setOrders(QA_ORDERS); setError(null); setUpdatedAt(null); setLoading(false);
  }, [clearPollTimer]);
  const refresh = useCallback(async (options: RefreshOptions = {}) => {
    if (!session || session.mode === 'qa-preview' || refreshing.current) return;
    const includeProfile = options.includeProfile ?? true;
    const current = generation.current;
    refreshing.current = true;
    try {
      if (includeProfile) {
        const [profile, result] = await Promise.all([
          request<User>('/v1/me', session.access_token),
          request<{items: Order[]}>('/v1/orders', session.access_token),
        ]);
        if (alive.current && current === generation.current) {
          consecutiveErrorsRef.current = 0;
          hasActiveOrderRef.current = result.items.some(isActive);
          setUser(profile); setOrders(result.items); setError(null); setUpdatedAt(Date.now());
        }
      } else {
        const result = await request<{items: Order[]}>('/v1/orders', session.access_token);
        if (alive.current && current === generation.current) {
          consecutiveErrorsRef.current = 0;
          hasActiveOrderRef.current = result.items.some(isActive);
          setOrders(result.items); setError(null); setUpdatedAt(Date.now());
        }
      }
    } catch (err) {
      if (current === generation.current) {
        consecutiveErrorsRef.current += 1;
        if (err instanceof ApiError && err.status === 401) signOut();
        else setError((err as Error).message);
      }
    } finally { if (current === generation.current) {refreshing.current = false; setLoading(false);} }
  }, [session, signOut]);
  useEffect(() => {
    if (!session || session.mode === 'qa-preview') {
      clearPollTimer();
      return;
    }
    let cancelled = false;
    const scheduleNext = () => {
      clearPollTimer();
      if (cancelled || !alive.current) return;
      const baseMs = hasActiveOrderRef.current ? ACTIVE_POLL_MS : IDLE_POLL_MS;
      const errCount = consecutiveErrorsRef.current;
      const delayMs = errCount > 0 ? Math.min(MAX_BACKOFF_MS, baseMs * Math.pow(2, Math.min(errCount, 4))) : baseMs;
      pollTimerRef.current = setTimeout(() => {
        if (cancelled || !alive.current) return;
        if (AppState.currentState === 'active') {
          void refresh({includeProfile: false}).finally(scheduleNext);
        } else {
          scheduleNext();
        }
      }, delayMs);
    };

    // Fetch orders immediately on session start without redundantly re-fetching
    // /v1/me (sign-in/sign-up already loaded profile); schedule adaptive polling.
    const initial = setTimeout(() => {
      void refresh({includeProfile: false}).finally(scheduleNext);
    }, 0);

    // Immediately refresh profile + orders when returning from GPay/PhonePe.
    const appStateSub = AppState.addEventListener('change', nextState => {
      const wasActive = appStateRef.current === 'active';
      appStateRef.current = nextState;
      if (!wasActive && nextState === 'active' && !cancelled && alive.current) {
        consecutiveErrorsRef.current = 0;
        clearPollTimer();
        void refresh({includeProfile: true}).finally(scheduleNext);
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(initial);
      clearPollTimer();
      appStateSub.remove();
    };
  }, [session, refresh, clearPollTimer]);
  const signIn = async (email: string, password: string) => {
    const current = ++generation.current;
    consecutiveErrorsRef.current = 0;
    if (AUTH_MODE === 'real') {
      const {data, error} = await supabase().auth.signInWithPassword({email, password});
      if (error || !data.session) throw new Error(error?.message || 'We could not sign you in. Please check your email and password.');
      if (!alive.current || current !== generation.current) throw new Error('The session changed. Please sign in again.');
      setLoading(true);
      const profile = await fetchProfileWithOnboarding(
        {request, isCurrent: () => alive.current && current === generation.current},
        data.session.access_token, data.session.user?.user_metadata,
      );
      if (!alive.current || current !== generation.current) throw new Error('The session changed. Please sign in again.');
      setSession({access_token: data.session.access_token, token_type: 'bearer', expires_in: 3600, mode: 'real', user: profile});
      setUser(profile); setOrders([]); setError(null);
      return;
    }
    const response = await request<Session>('/auth/demo', undefined, {method: 'POST', body: {name: email.trim(), hostel_block: password}});
    if (!alive.current || current !== generation.current) throw new Error('The session changed. Please sign in again.');
    setLoading(true); setSession(response); setUser(response.user); setOrders([]); setError(null);
  };
  const signUp = async (email: string, password: string, name: string, hostel: string) => {
    if (AUTH_MODE !== 'real') throw new Error('Account creation is not available in this environment.');
    const current = ++generation.current;
    consecutiveErrorsRef.current = 0;
    const result = await signUpWithProfile(
      {auth: supabase().auth, request, isCurrent: () => alive.current && current === generation.current},
      {email, password, name, hostel},
    );
    if (result.outcome === 'await-confirmation') {
      throw new Error('Check your email and confirm your account, then sign in. Your signup details were saved. You can review or change them in Profile.');
    }
    if (!alive.current || current !== generation.current) throw new Error('The session changed. Please sign in again.');
    setLoading(true);
    setSession({access_token: result.token, token_type: 'bearer', expires_in: 3600, mode: 'real', user: result.user});
    setUser(result.user); setOrders([]); setError(null);
  };
  const updateProfile = async (patch: {name?: string; hostel_block: string}) => {
    if (!session) throw new Error('Please sign in first.');
    // Preview sessions carry no credential field; profile changes are a
    // backend call and stay out of the offline preview entirely.
    if (session.mode === 'qa-preview') throw new Error('Profile changes are not available in the offline QA preview.');
    const current = generation.current;
    const profile = await request<User>('/v1/me', session.access_token, {method: 'PATCH', body: patch});
    if (!alive.current || current !== generation.current) throw new Error('The session changed. Please reopen your profile.');
    setUser(profile); setSession(latest => latest ? {...latest, user: profile} : latest);
    return profile;
  };
  const upsert = (order: Order) => setOrders(current => {
    const next = [order, ...current.filter(item => item.id !== order.id)].sort((a, b) => b.created_at.localeCompare(a.created_at));
    hasActiveOrderRef.current = next.some(isActive);
    return next;
  });
  const createOrder = async (label: string, hostel: string, key: string) => {
    if (!session) throw new Error('Please sign in first.');
    // QA preview: the sample booking is created in memory only - no API call.
    if (session.mode === 'qa-preview') {
      const order = makeLocalBooking(label, hostel, ['qa', 'booking', key].join('-'));
      upsert(order);
      return order;
    }
    const current = generation.current;
    const order = await request<Order>('/v1/orders', session.access_token, {
      method: 'POST', body: {parcel_label: label.trim(), destination_hostel_block: hostel}, idempotencyKey: key, timeoutMs: 75000,
    });
    if (!alive.current || current !== generation.current) throw new Error('The session changed. Please reopen your deliveries.');
    upsert(order); void refresh({includeProfile: false}); return order;
  };
  const advance = async (id: string, action: DemoAction) => {
    if (!session || session.mode !== 'demo') throw new Error('Simulation is available in the demo environment only.');
    const current = generation.current;
    const order = await request<Order>('/v1/demo/orders/' + encodeURIComponent(id) + '/advance', session.access_token, {method: 'POST', body: {action}});
    if (!alive.current || current !== generation.current) throw new Error('The session changed. Please reopen your deliveries.');
    upsert(order); void refresh({includeProfile: false}); return order;
  };
  return <Context.Provider value={{session,user,orders,loading,error,updatedAt,signIn,signUp,updateProfile,signOut,enterQaPreview,refresh,createOrder,advance}}>{children}</Context.Provider>;
}
export function useApp() {const value = useContext(Context); if (!value) throw new Error('AppProvider is required.'); return value;}
