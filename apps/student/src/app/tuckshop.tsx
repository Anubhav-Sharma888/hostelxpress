import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {MenuList} from '../components/tuckshop/MenuList';
import {OrderPlacedCard, QuoteSummaryCard} from '../components/tuckshop/QuoteSummaryCard';
import {NIGHT, NightCard, NightHeading, NightLabel, NightPill} from '../components/tuckshop/theme';
import {
  getItems,
  getMerchants,
  payOrder,
  placeOrder,
  postQuote,
  PilotItem,
  PilotMerchant,
  PilotQuote,
  PilotSchedule,
} from '../pilot';
import {useApp} from '../state';
import {hostelName} from '../campus';
import {ErrorNotice, Loading, Mono, PageTitle, T} from '../ui';

const QUOTE_VALID_MS = 10 * 60 * 1000; // the server rejects orders on expired quotes

// Tuck Shop / hot food ordering: browse, cart, checkout. Prices and fees come
// only from the server quote; the client never computes what a student pays.
export default function TuckShop() {
  const {session} = useApp();
  // Preview sessions carry no credential field; the QA-preview notice renders
  // below and an empty token keeps every effect offline.
  const token = session && session.mode !== 'qa-preview' ? session.access_token : '';
  const router = useRouter();
  const params = useLocalSearchParams<{merchant_id?: string}>();
  const [schedule, setSchedule] = useState<PilotSchedule | null>(null);
  const [merchant, setMerchant] = useState<PilotMerchant | null>(null);
  const [items, setItems] = useState<PilotItem[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [quote, setQuote] = useState<PilotQuote | null>(null);
  const [quoteTick, setQuoteTick] = useState(0);
  const [tick, setTick] = useState(0);
  const [placedId, setPlacedId] = useState<string | null>(null);
  const [paidFor, setPaidFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    getMerchants(token)
      .then(data => {
        setSchedule(data.schedule);
        const target =
          data.merchants.find(entry => entry.merchant_id === params.merchant_id) || data.merchants[0];
        setMerchant(target);
        if (target) {
          getItems(token, target.merchant_id)
            .then(catalogue => setItems(catalogue.items))
            .catch((err: Error) => setError(err.message));
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token, params.merchant_id]);

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => setTick(value => value + 1), 1000);
    load();
    return () => clearInterval(timer);
  }, [token, load]);

  const adjustQuantity = useCallback((itemId: string, delta: number) => {
    setCart(current => ({
      ...current,
      [itemId]: Math.min(Math.max((current[itemId] || 0) + delta, 0), 5),
    }));
  }, []);

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, quantity]) => quantity > 0)
        .map(([item_id, quantity]) => ({item_id, quantity})),
    [cart],
  );

  // A stored quote only matches the exact cart it was quoted for: any cart
  // (or merchant/departure) change invalidates it and requires a new quote.
  const cartFingerprint =
    JSON.stringify(cartLines) +
    '|' +
    (merchant?.merchant_id ?? '') +
    '|' +
    (merchant?.departures[0]?.departure_id ?? '');
  const [quotedFingerprint, setQuotedFingerprint] = useState<string | null>(null);
  // Staleness is derived, not stored: a changed cart fingerprint invalidates
  // the stored quote on the next render without an effect.
  const quoteAge = quoteTick ? (tick - quoteTick) * 1000 : 0;
  const quoteExpired = Boolean(quote) && quoteAge > QUOTE_VALID_MS;
  const quoteValid = Boolean(quote) && quotedFingerprint === cartFingerprint && !quoteExpired;
  const itemsTotal = cartLines.reduce((sum, line) => {
    const item = items.find(entry => entry.item_id === line.item_id);
    return sum + (item ? item.price_paise * line.quantity : 0);
  }, 0);
  const feePreview =
    merchant?.kind === 'hot_food' ? schedule?.hot_food_fee_paise : schedule?.tuck_fee_paise;

  // Step one: request a quote. This NEVER places an order — it only shows the
  // server's exact fee, total, and expiry for explicit confirmation.
  const requestQuote = useCallback(async () => {
    if (!merchant || !cartLines.length) return;
    setBusy(true);
    try {
      const fresh = await postQuote(token, {
        merchant_id: merchant.merchant_id,
        departure_id: merchant.departures[0].departure_id,
        items: cartLines,
      });
      setQuote(fresh);
      setQuotedFingerprint(cartFingerprint);
      setQuoteTick(tick);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }, [merchant, cartLines, cartFingerprint, tick, token]);

  // Step two: confirm the displayed quote. An expired or stale quote is
  // refused here and a fresh quote must be shown and confirmed again.
  const confirmOrder = useCallback(async () => {
    if (!merchant || !quote || !quoteValid) return;
    setBusy(true);
    try {
      const placed = await placeOrder(token, quote.quote_id);
      setPlacedId(placed.order_id);
    } catch (err) {
      setError((err as Error).message);
      setQuote(null);
      setQuotedFingerprint(null);
    } finally {
      setBusy(false);
    }
  }, [merchant, quote, quoteValid, token]);

  const simulatePayment = useCallback(() => {
    if (!placedId) return;
    setBusy(true);
    payOrder(token, placedId)
      .then(() => setPaidFor(placedId))
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  }, [placedId, token]);

  if (!session) {
    return (
      <NightCard style={{padding: 22}}>
        <T style={{color: NIGHT.ink}}>Sign in to order from the After Hours pilot.</T>
      </NightCard>
    );
  }
  if (session.mode === 'qa-preview') {
    return (
      <NightCard style={{padding: 22, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <TelemetryOrb status="stale" size={32} />
          <T style={{fontFamily: 'ManropeBold', fontSize: 16, flex: 1, color: NIGHT.ink}}>
            QA Preview · ordering unavailable
          </T>
        </View>
        <T style={{fontSize: 13, color: NIGHT.muted, lineHeight: 20}}>
          Tuck Shop quotes and departures come from the backend, which the offline QA preview does not reach. Exit preview and sign in to order for real.
        </T>
      </NightCard>
    );
  }
  if (loading) return <Loading label="Opening the shop…" />;
  if (!merchant) {
    return (
      <ErrorNotice
        message="No merchant is configured for this pilot yet."
        retry={() => void load()}
      />
    );
  }

  const departure = merchant.departures[0];

  return (
    <View style={{gap: 20}}>
      <PageTitle
        light
        eyebrow={merchant.kind === 'hot_food' ? 'After-hours hot food' : 'Tuck Shop Express'}
        title={merchant.name}
        description={`Batched delivery to ${hostelName(departure?.hostel_block ?? merchant.hostel_block)}.`}
        action={
          merchant.insulated_bay ? (
            <NightPill tone="jade" icon="albums-outline">
              {merchant.insulated_bay + ' · Insulated'}
            </NightPill>
          ) : undefined
        }
      />

      <View
        style={{
          width: '100%',
          height: 144,
          borderRadius: 24,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: NIGHT.hairlineStrong,
          backgroundColor: NIGHT.basalt,
          position: 'relative',
        }}
      >
        <Image
          source={require('../../assets/rover-dusk/dusk-open-hatch.jpg')}
          style={{width: '100%', height: '100%'}}
          resizeMode="cover"
        />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="tuckHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.32" stopColor={NIGHT.basalt} stopOpacity="0" />
              <Stop offset="0.72" stopColor={NIGHT.basalt} stopOpacity="0.62" />
              <Stop offset="1" stopColor={NIGHT.basalt} stopOpacity="0.94" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#tuckHeroFade)" />
        </Svg>
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 16, justifyContent: 'flex-end'}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.4, color: NIGHT.brassBright}}>
            INSULATED BAY · NIGHT STORE
          </T>
          <T style={{fontFamily: 'ManropeBold', fontSize: 19, color: NIGHT.ink}}>
            Fresh from campus kitchens
          </T>
        </View>
      </View>

      <SurfaceGradient
        from={NIGHT.surface}
        to={NIGHT.basalt}
        radialAccent={merchant.kind === 'hot_food' ? NIGHT.brass : NIGHT.jade}
        radialOpacity={0.16}
        borderRadius={20}
        style={{
          borderWidth: 1,
          borderColor: NIGHT.hairlineStrong,
          padding: 20,
        }}
      >
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
          <View style={{flex: 1, minWidth: 0, gap: 8}}>
            <NightLabel>YOUR CAMPUS COUNTER</NightLabel>
            <NightHeading style={{fontSize: 23, lineHeight: 30}}>
              {merchant.kind === 'hot_food'
                ? 'Something warm.\nSomewhere close.'
                : 'Your late-night\nstudy essentials.'}
            </NightHeading>
            <T style={{fontSize: 12, lineHeight: 19, color: NIGHT.inkSoft}}>
              Browse, get your quote, then confirm your order.
            </T>
          </View>
          <Image
            source={
              merchant.kind === 'hot_food'
                ? require('../../assets/stitch/wraps.jpg')
                : require('../../assets/stitch/essentials.jpg')
            }
            accessibilityLabel="Illustrative shop photo"
            style={{
              width: 88,
              height: 118,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: NIGHT.hairlineStrong,
            }}
          />
        </View>
      </SurfaceGradient>

      {error && <ErrorNotice message={error} retry={() => setError(null)} />}

      {placedId ? (
        <OrderPlacedCard
          departureStart={departure?.window_start}
          isPaid={paidFor === placedId}
          busy={busy}
          onSimulatePayment={simulatePayment}
          onAfterHoursHome={() => router.push('/afterhours' as never)}
          onOrderAgain={() => {
            setPlacedId(null);
            setCart({});
            setQuote(null);
          }}
        />
      ) : (
        <>
          {departure && (
            <NightCard style={{padding: 18, gap: 12}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <TelemetryOrb
                  status={departure.remaining > 0 ? 'fresh' : 'alert'}
                  size={30}
                  accentColor={departure.remaining > 0 ? NIGHT.jade : NIGHT.vermilion}
                />
                <T style={{fontFamily: 'DMSansBold', fontSize: 13, flex: 1, color: NIGHT.ink}}>
                  Departure {departure.window_start.slice(11, 16)}–{departure.window_end.slice(11, 16)} to{' '}
                  {hostelName(departure.hostel_block)}
                </T>
              </View>
              <View style={{flexDirection: 'row', gap: 10}}>
                <View
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: 13,
                    borderRadius: 12,
                    backgroundColor: NIGHT.surfaceDeep,
                    borderWidth: 1,
                    borderColor: NIGHT.hairline,
                    gap: 5,
                  }}
                >
                  <NightLabel>DEPARTURE WINDOW</NightLabel>
                  <Mono style={{fontSize: 20, lineHeight: 26, color: NIGHT.ink, fontWeight: '700'}}>
                    {departure.window_start.slice(11, 16)}
                  </Mono>
                  <Mono style={{fontSize: 10, color: NIGHT.muted}}>
                    Closes {departure.window_end.slice(11, 16)}
                  </Mono>
                </View>
                <View
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: 13,
                    borderRadius: 12,
                    backgroundColor: NIGHT.surfaceDeep,
                    borderWidth: 1,
                    borderColor: NIGHT.hairline,
                    gap: 5,
                  }}
                >
                  <NightLabel>AVAILABLE SLOTS</NightLabel>
                  <Mono style={{fontSize: 20, lineHeight: 26, color: NIGHT.jadeSoft, fontWeight: '700'}}>
                    {departure.remaining} / {departure.capacity}
                  </Mono>
                  <T style={{fontSize: 10, color: NIGHT.muted}}>Server-confirmed capacity</T>
                </View>
              </View>
              <T style={{fontSize: 12, color: NIGHT.muted}}>
                {departure.remaining}/{departure.capacity} compartments left in this window. Cutoff closes when the window is full.
              </T>
            </NightCard>
          )}

          <MenuList items={items} cart={cart} onAdjustQuantity={adjustQuantity} />

          <QuoteSummaryCard
            items={items}
            cartLines={cartLines}
            quote={quote}
            quoteValid={quoteValid}
            quoteExpired={quoteExpired}
            quoteValidMs={QUOTE_VALID_MS}
            quoteAge={quoteAge}
            itemsTotal={itemsTotal}
            feePreview={feePreview}
            busy={busy}
            onRequestQuote={() => void requestQuote()}
            onConfirmOrder={() => void confirmOrder()}
          />
        </>
      )}
    </View>
  );
}
