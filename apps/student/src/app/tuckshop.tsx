import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useLocalSearchParams, useRouter} from 'expo-router';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {formatAmount} from '../model';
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
import {Button, Card as CeramicCard, ErrorNotice, Heading as CeramicHeading, Icon, Label as CeramicLabel, Loading, Mono, PageTitle, Pill, T} from '../ui';

const QUOTE_VALID_MS = 10 * 60 * 1000; // the server rejects orders on expired quotes

// Tuck Shop / hot food ordering: browse, cart, checkout. Prices and fees come
// only from the server quote; the client never computes what a student pays.

const DUSK_COCKPIT = {
  obsidian: '#120D13',
  canvas: '#120D13',
  surface: '#1F1720',
  surfaceRaised: '#2A202B',
  raised: '#2A202B',
  surfaceDeep: '#0D090E',
  deep: '#0D090E',
  hairline: '#3A2C34',
  hairlineStrong: '#D8925C55',
  ink: '#F7F3EE',
  inkSoft: '#E2D8D1',
  muted: '#B5A69E',
  dim: '#7E706A',
  orange: '#D8925C',
  orangeSoft: '#F0B078',
  emerald: '#34D399',
  emeraldSoft: '#6EE7B7',
  amber: '#F5B041',
  amberSoft: '#FCD34D',
  crimson: '#F87171',
  crimsonSoft: '#FCA5A5',
  hudBg: '#161017E0',
  white: '#FFFFFF',
} as const;

const COCKPIT = DUSK_COCKPIT;

function Label({children, style}: React.ComponentProps<typeof CeramicLabel>) {
  return (
    <CeramicLabel style={[{color: DUSK_COCKPIT.muted}, style]}>
      {children}
    </CeramicLabel>
  );
}

function Heading({children, style}: React.ComponentProps<typeof CeramicHeading>) {
  return (
    <CeramicHeading style={[{color: DUSK_COCKPIT.ink}, style]}>
      {children}
    </CeramicHeading>
  );
}

function Card({children, style}: React.ComponentProps<typeof CeramicCard>) {
  return (
    <CeramicCard style={[{backgroundColor: '#1F1720EB', borderColor: '#3A2C34'}, style]}>
      {children}
    </CeramicCard>
  );
}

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

  if (!session) {
    return (
      <Card style={{padding: 22}}>
        <T>Sign in to order from the After Hours pilot.</T>
      </Card>
    );
  }
  if (session.mode === 'qa-preview') {
    return (
      <Card style={{padding: 22, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <TelemetryOrb status="stale" size={32} />
          <T style={{fontFamily: 'ManropeBold', fontSize: 16, flex: 1}}>
            QA Preview · ordering unavailable
          </T>
        </View>
        <T style={{fontSize: 13, color: '#B5A69E', lineHeight: 20}}>
          Tuck Shop quotes and departures come from the backend, which the offline QA preview does not reach. Exit preview and sign in to order for real.
        </T>
      </Card>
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
            <Pill tone="green" icon="albums-outline">
              {merchant.insulated_bay + ' · Insulated'}
            </Pill>
          ) : undefined
        }
      />

      <View style={{width: '100%', height: 144, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: '#D8925C38', backgroundColor: '#19121B', position: 'relative'}}>
        <Image source={require('../../assets/rover-dusk/dusk-open-hatch.jpg')} style={{width: '100%', height: '100%'}} resizeMode="cover" />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="tuckHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.32" stopColor="#120D13" stopOpacity="0" />
              <Stop offset="0.72" stopColor="#120D13" stopOpacity="0.62" />
              <Stop offset="1" stopColor="#120D13" stopOpacity="0.92" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#tuckHeroFade)" />
        </Svg>
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 16, justifyContent: 'flex-end'}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.4, color: '#F0B078'}}>INSULATED BAY · CHROMATIC DUSK</T>
          <T style={{fontFamily: 'ManropeBold', fontSize: 19, color: '#F7F3EE'}}>Fresh from campus kitchens</T>
        </View>

      </View>

      <SurfaceGradient
        from="#251A24"
        to="#120D13"
        radialAccent={merchant.kind === 'hot_food' ? COCKPIT.orange : COCKPIT.emerald}
        radialOpacity={0.16}
        borderRadius={20}
        style={{
          borderWidth: 1,
          borderColor: COCKPIT.hairlineStrong,
          padding: 20,
        }}
      >
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
          <View style={{flex: 1, minWidth: 0, gap: 8}}>
            <Label style={{color: COCKPIT.muted}}>YOUR CAMPUS COUNTER</Label>
            <Heading style={{fontSize: 23, lineHeight: 30, color: COCKPIT.ink}}>
              {merchant.kind === 'hot_food'
                ? 'Something warm.\nSomewhere close.'
                : 'Your late-night\\nstudy essentials.'}
            </Heading>
            <T style={{fontSize: 12, lineHeight: 19, color: COCKPIT.inkSoft}}>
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
              borderColor: COCKPIT.hairlineStrong,
            }}
          />
        </View>
      </SurfaceGradient>

      {error && <ErrorNotice message={error} retry={() => setError(null)} />}

      {placedId ? (
        <SurfaceGradient
          from="#10211A"
          to="#0C1015"
          radialAccent={COCKPIT.emerald}
          radialOpacity={0.2}
          borderRadius={22}
          style={{
            borderWidth: 1,
            borderColor: '#10B98155',
            padding: 24,
            gap: 14,
            alignItems: 'center',
          }}
        >
          <TelemetryOrb status="fresh" size={56} accentColor={COCKPIT.emerald} />
          <Heading style={{fontSize: 22, lineHeight: 28, textAlign: 'center'}}>
            Order placed.
          </Heading>
          <T style={{fontSize: 13, color: COCKPIT.inkSoft, textAlign: 'center', lineHeight: 20}}>
            The merchant will accept it for the {departure?.window_start.slice(11, 16)} departure. Track it from After Hours.
          </T>
          {paidFor === placedId ? (
            <View
              style={{
                backgroundColor: '#0F2E24',
                borderWidth: 1,
                borderColor: '#10B98155',
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 10,
                width: '100%',
                alignItems: 'center',
              }}
            >
              <T style={{fontSize: 13, color: COCKPIT.emeraldSoft, fontFamily: 'DMSansBold', textAlign: 'center'}}>
                Payment confirmed · waiting for the merchant.
              </T>
            </View>
          ) : (
            <View style={{width: '100%'}}>
              <Button
                variant="copper"
                icon="card-outline"
                loading={busy}
                onPress={() => {
                  setBusy(true);
                  payOrder(token, placedId)
                    .then(() => setPaidFor(placedId))
                    .catch((err: Error) => setError(err.message))
                    .finally(() => setBusy(false));
                }}
              >
                Simulate payment
              </Button>
            </View>
          )}
          <View style={{width: '100%', gap: 10}}>
            <Button
              variant="secondary"
              icon="moon-outline"
              onPress={() => router.push('/afterhours' as never)}
            >
              After Hours home
            </Button>
            <Button
              variant="secondary"
              onPress={() => {
                setPlacedId(null);
                setCart({});
                setQuote(null);
              }}
            >
              Order something else
            </Button>
          </View>
        </SurfaceGradient>
      ) : (
        <>
          {departure && (
            <Card style={{padding: 18, gap: 12}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                <TelemetryOrb
                  status={departure.remaining > 0 ? 'fresh' : 'alert'}
                  size={30}
                  accentColor={departure.remaining > 0 ? COCKPIT.emerald : COCKPIT.crimson}
                />
                <T style={{fontFamily: 'DMSansBold', fontSize: 13, flex: 1, color: COCKPIT.ink}}>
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
                    backgroundColor: COCKPIT.surfaceDeep,
                    borderWidth: 1,
                    borderColor: COCKPIT.hairline,
                    gap: 5,
                  }}
                >
                  <Label>DEPARTURE WINDOW</Label>
                  <Mono style={{fontSize: 20, lineHeight: 26, color: COCKPIT.ink, fontWeight: '700'}}>
                    {departure.window_start.slice(11, 16)}
                  </Mono>
                  <Mono style={{fontSize: 10, color: '#B5A69E'}}>
                    Closes {departure.window_end.slice(11, 16)}
                  </Mono>
                </View>
                <View
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: 13,
                    borderRadius: 12,
                    backgroundColor: COCKPIT.surfaceDeep,
                    borderWidth: 1,
                    borderColor: COCKPIT.hairline,
                    gap: 5,
                  }}
                >
                  <Label>AVAILABLE SLOTS</Label>
                  <Mono style={{fontSize: 20, lineHeight: 26, color: COCKPIT.emeraldSoft, fontWeight: '700'}}>
                    {departure.remaining} / {departure.capacity}
                  </Mono>
                  <T style={{fontSize: 10, color: '#B5A69E'}}>Server-confirmed capacity</T>
                </View>
              </View>
              <T style={{fontSize: 12, color: '#B5A69E'}}>
                {departure.remaining}/{departure.capacity} compartments left in this window. Cutoff closes when the window is full.
              </T>
            </Card>
          )}

          <View style={{gap: 12}}>
            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
              <Heading style={{fontSize: 22, lineHeight: 28}}>On the menu</Heading>
              <Icon name="restaurant-outline" size={20} color={COCKPIT.orangeSoft} />
            </View>
            {items.map(item => {
              const qty = cart[item.item_id] || 0;
              return (
                <Card
                  key={item.item_id}
                  style={{
                    padding: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    borderColor: qty > 0 ? '#D8925C88' : COCKPIT.hairline,
                  }}
                >
                  <View style={{flex: 1, minWidth: 0, gap: 3}}>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 14, color: COCKPIT.ink}}>
                      {item.name}
                    </T>
                    <Mono style={{fontSize: 13, color: COCKPIT.muted}}>
                      {formatAmount(item.price_paise)}
                    </Mono>
                  </View>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={'Remove one ' + item.name}
                      onPress={() =>
                        setCart(current => ({
                          ...current,
                          [item.item_id]: Math.max((current[item.item_id] || 0) - 1, 0),
                        }))
                      }
                      style={({pressed}) => ({
                        minHeight: 46,
                        minWidth: 46,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: COCKPIT.hairlineStrong,
                        backgroundColor: COCKPIT.surfaceDeep,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: pressed ? 0.78 : 1,
                      })}
                    >
                      <Icon name="remove-outline" size={17} color={COCKPIT.ink} />
                    </Pressable>
                    <Mono style={{fontSize: 15, fontWeight: '700', minWidth: 24, textAlign: 'center', color: COCKPIT.ink}}>
                      {qty}
                    </Mono>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={'Add one ' + item.name}
                      onPress={() =>
                        setCart(current => ({
                          ...current,
                          [item.item_id]: Math.min((current[item.item_id] || 0) + 1, 5),
                        }))
                      }
                      style={({pressed}) => ({
                        minHeight: 46,
                        minWidth: 46,
                        borderRadius: 12,
                        backgroundColor: COCKPIT.orange,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: pressed ? 0.84 : 1,
                      })}
                    >
                      <Icon name="add-outline" size={17} color="#FFFFFF" />
                    </Pressable>
                  </View>
                </Card>
              );
            })}
          </View>

          <SurfaceGradient
            from="#251A24"
            to="#120D13"
            radialAccent={quoteValid ? COCKPIT.emerald : COCKPIT.orange}
            radialOpacity={0.12}
            borderRadius={20}
            style={{
              borderWidth: 1,
              borderColor: quoteValid ? '#10B98155' : COCKPIT.hairlineStrong,
              padding: 20,
              gap: 14,
            }}
          >
            <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: COCKPIT.surfaceDeep,
                  borderWidth: 1,
                  borderColor: COCKPIT.hairline,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="receipt-outline" size={19} color={COCKPIT.orangeSoft} />
              </View>
              <Heading style={{fontSize: 21, lineHeight: 27}}>Order Summary</Heading>
            </View>

            {cartLines.length ? (
              <>
                {(quoteValid
                  ? quote!.items
                  : cartLines.map(line => {
                      const item = items.find(entry => entry.item_id === line.item_id);
                      return {
                        item_id: line.item_id,
                        name: item?.name ?? 'Item',
                        quantity: line.quantity,
                        price_paise: item?.price_paise ?? 0,
                      };
                    })
                ).map(line => (
                  <View
                    key={line.item_id}
                    style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'}}
                  >
                    <T style={{fontSize: 13, flex: 1, color: COCKPIT.inkSoft}}>
                      {line.name} × {line.quantity}
                    </T>
                    <Mono style={{fontSize: 13, color: COCKPIT.ink}}>
                      {formatAmount(line.price_paise * line.quantity)}
                    </Mono>
                  </View>
                ))}

                <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'}}>
                  <T style={{fontSize: 13, color: '#B5A69E'}}>Items</T>
                  <Mono style={{fontSize: 13, color: COCKPIT.inkSoft}}>
                    {formatAmount(quoteValid ? quote!.total_paise - quote!.fee_paise : itemsTotal)}
                  </Mono>
                </View>

                <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'}}>
                  <T style={{fontSize: 13, color: '#B5A69E'}}>Delivery fee</T>
                  <Mono style={{fontSize: 13, color: COCKPIT.inkSoft}}>
                    {formatAmount(quoteValid ? quote!.fee_paise : (feePreview ?? 0))}
                  </Mono>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderTopWidth: 1,
                    borderTopColor: COCKPIT.hairline,
                    paddingTop: 12,
                  }}
                >
                  <T style={{fontFamily: 'DMSansBold', fontSize: 15, color: COCKPIT.ink}}>
                    {quoteValid ? 'Total payable' : 'Estimated total'}
                  </T>
                  <Mono style={{fontSize: 24, lineHeight: 30, color: COCKPIT.ink, fontWeight: '700'}}>
                    {formatAmount(quoteValid ? quote!.total_paise : itemsTotal + (feePreview ?? 0))}
                  </Mono>
                </View>

                {quoteValid && quote && (
                  <View
                    style={{
                      backgroundColor: '#0F2E24',
                      borderWidth: 1,
                      borderColor: '#10B98155',
                      padding: 13,
                      borderRadius: 14,
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <T style={{fontFamily: 'DMSansBold', color: COCKPIT.emeraldSoft}}>
                        Step 1: Quote verified
                      </T>
                      <Pill tone="green">
                        {'Expires in ' + Math.max(0, Math.ceil((QUOTE_VALID_MS - quoteAge) / 1000)) + 's'}
                      </Pill>
                    </View>
                    <T style={{fontSize: 12, color: COCKPIT.inkSoft}}>
                      Quote locked for this cart. Total: {formatAmount(quote.total_paise)}
                    </T>
                  </View>
                )}

                {quote && !quoteValid && (
                  <View
                    style={{
                      backgroundColor: '#2E2010',
                      borderWidth: 1,
                      borderColor: '#F59E0B55',
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <T style={{fontSize: 12, color: COCKPIT.amberSoft, lineHeight: 18}}>
                      {quoteExpired ? 'Your quote expired.' : 'Your cart changed.'} Request a new quote, then confirm.
                    </T>
                  </View>
                )}

                {quoteValid && quote ? (
                  <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
                    <Button
                      variant="secondary"
                      onPress={() => void requestQuote()}
                      disabled={busy}
                    >
                      Get a new quote
                    </Button>
                    <Button
                      variant="copper"
                      icon="lock-closed-outline"
                      onPress={() => void confirmOrder()}
                      loading={busy}
                      accessibilityLabel="Confirm this order"
                    >
                      {'Confirm This Order (' + formatAmount(quote.total_paise) + ')'}
                    </Button>
                  </View>
                ) : (
                  <Button
                    variant="copper"
                    icon="receipt-outline"
                    onPress={() => void requestQuote()}
                    loading={busy}
                    disabled={busy || !cartLines.length}
                    accessibilityLabel="Get quote"
                  >
                    {quote ? 'Get a new quote' : 'Get quote'}
                  </Button>
                )}

                <Mono style={{fontSize: 10, color: '#B5A69E'}}>
                  Simulated checkout — no real money moves. Payment is confirmed separately from loading.
                </Mono>
              </>
            ) : (
              <T style={{fontSize: 13, color: '#B5A69E'}}>
                Add something from the catalogue to see fees and the total before confirming.
              </T>
            )}
          </SurfaceGradient>
        </>
      )}
    </View>
  );
}
