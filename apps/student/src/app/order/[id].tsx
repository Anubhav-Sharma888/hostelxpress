import React, {useEffect, useState} from 'react';
import {Animated, Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ApiError, Order, Payment, PickupOtp2, request, Session} from '../../api';
import {hostelName} from '../../campus';
import {useFullBleedHero, useScrollY} from '../../components/AppShell';
import {CampusMap} from '../../components/CampusMap';
import {OrderHeroHeader} from '../../components/order/OrderHeroHeader';
import {PickupStageRail} from '../../components/order/PickupStageRail';
import {QaPreviewBar} from '../../components/order/QaPreviewBar';
import {RoverCutaway} from '../../components/RoverCutaway';
import {SurfaceGradient} from '../../components/SurfaceGradient';
import {HorizontalProgress, Timeline} from '../../components/Timeline';
import {
  CourierOtpRelay,
  TelemetrySensorStrip,
  UnlockVault,
} from '../../components/UnlockVault';
import {useClock} from '../../hooks/useClock';
import {
  COLORS as C,
  derivePickupState,
  isBotTelemetryStale,
  isExpiresAtExpired,
  nextDemoAction,
  shortId,
  STATUS_COPY,
} from '../../model';
import {COCKPIT, useReducedMotion} from '../../motion';
import {useApp} from '../../state';
import {Button, Card, ErrorNotice, Heading, Icon, Label, Loading, Mono, T} from '../../ui';

// Apply QA preview stage override using a supplied clock timestamp.
function resolveOrderForClock(storedOrder: Order, qa: boolean, previewStage: number | null, now: number): Order {
  if (!qa || previewStage === null) return storedOrder;
  return {
    ...storedOrder,
    status: previewStage === 0 ? 'Arrived' : previewStage === 3 ? 'Completed' : 'Paid',
    compartment_id: storedOrder.compartment_id ?? 2,
    payment_status: previewStage === 0 ? 'Unpaid' : 'SimPaid',
    bot: {
      ...(storedOrder.bot || {
        id: 'qa-preview-rover',
        battery_level: 87,
        current_lat: null,
        current_lng: null,
      }),
      status: previewStage === 2 ? 'UNLOCKED' : 'AT_HOSTEL',
      last_seen_at: new Date(now).toISOString(),
      telemetry_observed_at: new Date(now).toISOString(),
    },
  };
}

// Leaf 1 Hz component for live campus map during pre-handover tracking.
function LiveCampusMapSection({
  storedOrder,
  qa,
  previewStage,
  sessionMode,
  parallaxY,
}: {
  storedOrder: Order;
  qa: boolean;
  previewStage: number | null;
  sessionMode: Session['mode'];
  parallaxY: number | Animated.AnimatedInterpolation<number>;
}) {
  const now = useClock();
  const order = resolveOrderForClock(storedOrder, qa, previewStage, now);
  const stale = isBotTelemetryStale(order.bot, sessionMode, now);
  return (
    <Animated.View style={{transform: [{translateY: parallaxY}]}}>
      <CampusMap
        status={order.status}
        hostel={order.destination_hostel_block}
        rover={order.bot && !stale ? 'ROVER ' + shortId(order.bot.id) : undefined}
        bot={order.bot}
        stale={stale}
        now={now}
        sessionMode={sessionMode}
      />
    </Animated.View>
  );
}

// Leaf 1 Hz component for the pre-handover telemetry sensor strip.
function LiveTelemetrySection({
  storedOrder,
  qa,
  previewStage,
  sessionMode,
}: {
  storedOrder: Order;
  qa: boolean;
  previewStage: number | null;
  sessionMode: Session['mode'];
}) {
  const now = useClock();
  const order = resolveOrderForClock(storedOrder, qa, previewStage, now);
  const stale = isBotTelemetryStale(order.bot, sessionMode, now);
  const pickupState = derivePickupState(order, sessionMode, now);
  return <TelemetrySensorStrip order={order} pickupState={pickupState} stale={stale} qa={qa} />;
}

// Leaf 1 Hz component for handover: elevates ROVER KEY above RoverCutaway
// (with showBayStrip={false} so bays are never duplicated) while isolating
// the 1 Hz timer from the outer DeliveryContent screen.
function LiveHandoverSection({
  storedOrder,
  qa,
  previewStage,
  sessionMode,
  payment,
  pickupOtp,
  busy,
  otpBusy,
  onPreparePayment,
  onCreatePickupOtp,
  onHelp,
  onHome,
  onHistory,
}: {
  storedOrder: Order;
  qa: boolean;
  previewStage: number | null;
  sessionMode: Session['mode'];
  payment: Payment | null;
  pickupOtp: PickupOtp2 | null;
  busy: boolean;
  otpBusy: boolean;
  onPreparePayment: () => void;
  onCreatePickupOtp: () => void;
  onHelp: () => void;
  onHome: () => void;
  onHistory: () => void;
}) {
  const now = useClock();
  const order = resolveOrderForClock(storedOrder, qa, previewStage, now);
  const stale = isBotTelemetryStale(order.bot, sessionMode, now);
  const pickupState = derivePickupState(order, sessionMode, now);
  const unlocked = pickupState === 'open';
  const pickupStage =
    order.status === 'Completed' ? 3 : unlocked ? 2 : order.status === 'Paid' ? 1 : 0;
  const statusLabel = unlocked
    ? 'Ready to collect'
    : order.status === 'Arrived'
      ? 'Arrived · Awaiting payment'
      : STATUS_COPY[order.status].label;

  return (
    <>
      <PickupStageRail pickupStage={pickupStage} orderStatus={order.status} />

      <UnlockVault
        order={order}
        sessionMode={sessionMode}
        pickupState={pickupState}
        stale={stale}
        now={now}
        payment={payment}
        pickupOtp={pickupOtp}
        busy={busy}
        otpBusy={otpBusy}
        onPreparePayment={onPreparePayment}
        onCreatePickupOtp={onCreatePickupOtp}
        onHelp={onHelp}
        onHome={onHome}
        onHistory={onHistory}
      />

      <RoverCutaway
        compact
        showBayStrip={false}
        compartmentId={order.compartment_id}
        status={order.status}
        pickupState={pickupState}
        stale={stale}
        roverId={order.bot?.id}
        batteryLevel={order.bot?.battery_level}
        stageLabel={statusLabel.toUpperCase()}
        orderCode={shortId(order.id)}
      />
    </>
  );
}

export default function DeliveryDetail() {
  const {id} = useLocalSearchParams<{id: string}>();
  const {session} = useApp();
  return (
    <DeliveryContent
      key={
        id +
        ':' +
        (session
          ? session.mode === 'qa-preview'
            ? 'qa-preview:' + session.user.id
            : session.access_token
          : 'signed-out')
      }
    />
  );
}

function DeliveryContent() {
  useFullBleedHero(true);
  const scrollY = useScrollY();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const desktop = width >= 1000;

  const {id} = useLocalSearchParams<{id: string}>();
  const {orders, loading, session, updatedAt, advance, refresh} = useApp();
  const storedOrder = orders.find(item => item.id === id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [pickupOtp, setPickupOtp] = useState<PickupOtp2 | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [courierCode, setCourierCode] = useState('');
  const [courierQueued, setCourierQueued] = useState(false);
  const [previewStage, setPreviewStage] = useState<number | null>(null);
  const [showPreviewControls, setShowPreviewControls] = useState(false);
  const [mountNow] = useState(() => Date.now());

  const qa = session?.mode === 'qa-preview';
  const demo = session?.mode === 'demo';
  const sessionMode: Session['mode'] = session?.mode ?? 'real';
  const paymentToken = session && session.mode !== 'qa-preview' ? session.access_token : undefined;
  const paymentOrderId = storedOrder?.id;
  const paymentOrderStatus = storedOrder?.status;
  const paymentPickupState = storedOrder?.pickup_state;

  useEffect(() => {
    if (
      !paymentToken ||
      !paymentOrderId ||
      !['Arrived', 'Paid'].includes(paymentOrderStatus || '')
    ) {
      return;
    }
    let active = true;
    void request<Payment>(
      '/v1/orders/' + encodeURIComponent(paymentOrderId) + '/payment',
      paymentToken,
      {timeoutMs: 75000},
    )
      .then(result => {
        if (active) setPayment(result);
      })
      .catch(err => {
        if (active && !(err instanceof ApiError && err.status === 404)) {
          setError((err as Error).message);
        }
      });
    return () => {
      active = false;
    };
  }, [paymentToken, paymentOrderId, paymentOrderStatus]);

  useEffect(() => {
    if (
      session?.mode !== 'real' ||
      !paymentToken ||
      !paymentOrderId ||
      paymentOrderStatus !== 'Paid' ||
      paymentPickupState !== 'otp_required'
    ) {
      return;
    }
    let active = true;
    void request<PickupOtp2>(
      '/v1/orders/' + encodeURIComponent(paymentOrderId) + '/pickup-otp',
      paymentToken,
      {timeoutMs: 35_000},
    )
      .then(result => {
        if (active) setPickupOtp(result);
      })
      .catch(err => {
        if (active && !(err instanceof ApiError && err.status === 404)) {
          setError((err as Error).message);
        }
      });
    return () => {
      active = false;
    };
  }, [paymentToken, paymentOrderId, paymentOrderStatus, paymentPickupState, session?.mode]);

  const topPad = desktop ? insets.top + 74 : insets.top + 68;
  const bottomPad = Math.max(insets.bottom, 44);
  const padX = desktop ? 24 : 16;

  if (!storedOrder) {
    return loading ? (
      <View style={{paddingTop: topPad, paddingBottom: bottomPad}}>
        <Loading />
      </View>
    ) : (
      <View style={{paddingTop: topPad, paddingBottom: bottomPad, paddingHorizontal: padX, gap: 16}}>
        <Heading style={styles.sectionHeading}>Delivery unavailable.</Heading>
        <Button onPress={() => router.replace('/deliveries')}>Back to my deliveries</Button>
      </View>
    );
  }

  if (session?.mode === 'real' && storedOrder.is_demo) {
    return (
      <View style={{paddingTop: topPad, paddingBottom: bottomPad, paddingHorizontal: padX}}>
        <Card style={{gap: 12}}>
          <Label>{shortId(storedOrder.id)}</Label>
          <Heading style={styles.sectionHeading}>Test booking saved</Heading>
          <T style={{color: COCKPIT.ink}}>
            {storedOrder.parcel_label} · {hostelName(storedOrder.destination_hostel_block)}
          </T>
          <T style={{color: C.muted}}>
            Your booking is stored in staging. It has no rover assignment and no charge.
          </T>
          <Button
            variant="secondary"
            onPress={() => router.push({pathname: '/deliveries', params: {view: 'active'}})}
          >
            Back to active orders
          </Button>
        </Card>
      </View>
    );
  }

  // Pure snapshot timestamp anchored to last poll (never drives a 1 Hz root timer).
  const snapshotNow = updatedAt ?? mountNow;
  const order = resolveOrderForClock(storedOrder, qa, previewStage, snapshotNow);
  const pickupState = derivePickupState(order, sessionMode, snapshotNow);
  const unlocked = pickupState === 'open';
  const handover = ['Arrived', 'Paid', 'Completed', 'Failed'].includes(order.status);
  const demoPaymentExpired =
    payment?.status === 'pending' && isExpiresAtExpired(payment.expires_at, snapshotNow, false);
  const next = nextDemoAction(order.status);
  const destination = hostelName(order.destination_hostel_block);
  const status = unlocked
    ? 'Ready to collect'
    : order.status === 'Arrived'
      ? 'Arrived · Awaiting payment'
      : STATUS_COPY[order.status].label;

  const parallaxY =
    !reducedMotion && scrollY
      ? scrollY.interpolate({
          inputRange: [0, 240],
          outputRange: [0, 36],
          extrapolate: 'clamp',
        })
      : 0;

  const advanceDemo = async () => {
    if (!demo || !next || busy) return;
    setBusy(true);
    setError(null);
    try {
      await advance(order.id, next.action);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sendCourierCode = async () => {
    if (!session || session.mode !== 'real' || !storedOrder || otpBusy) return;
    if (!/^[0-9]{4,8}$/.test(courierCode)) {
      setError('Enter the 4–8 digit OTP provided by your delivery company.');
      return;
    }
    setOtpBusy(true);
    setError(null);
    setCourierQueued(false);
    try {
      await request(
        '/v1/orders/' + encodeURIComponent(storedOrder.id) + '/courier-code',
        session.access_token,
        {method: 'POST', body: {code: courierCode}, timeoutMs: 75000},
      );
      setCourierCode('');
      setCourierQueued(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOtpBusy(false);
    }
  };

  const createPickupOtp = async () => {
    if (!session || session.mode !== 'real' || !storedOrder || otpBusy) return;
    setOtpBusy(true);
    setError(null);
    try {
      const issued = await request<PickupOtp2>(
        '/v1/orders/' + encodeURIComponent(storedOrder.id) + '/pickup-otp',
        session.access_token,
        {method: 'POST', timeoutMs: 75000},
      );
      setPickupOtp(issued);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOtpBusy(false);
    }
  };

  const preparePayment = async () => {
    if (!session || session.mode === 'qa-preview' || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await request<Payment>(
        '/v1/orders/' + encodeURIComponent(order.id) + '/payment',
        session.access_token,
        {method: 'POST', timeoutMs: 75000},
      );
      setPayment(result);
      // Refresh order state alongside /payment so captured payments advance
      // immediately without waiting for the next background poll tick.
      void refresh({includeProfile: false});
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const help = () => router.push('/help');

  return (
    <View style={styles.root}>
      <SurfaceGradient
        from="#F7F8FA"
        to={C.canvas}
        radialAccent={
          order.status === 'Failed'
            ? COCKPIT.crimson
            : unlocked || order.status === 'Completed'
              ? COCKPIT.emerald
              : COCKPIT.orange
        }
        radialOpacity={0.05}
        style={[
          styles.heroStage,
          handover && styles.heroStageCompact,
          {paddingTop: topPad, paddingHorizontal: padX},
        ]}
      >
        <OrderHeroHeader
          order={order}
          destination={destination}
          handover={handover}
          unlocked={unlocked}
          qa={qa}
          statusLabel={status}
        />

        {!handover ? (
          <LiveCampusMapSection
            storedOrder={storedOrder}
            qa={qa}
            previewStage={previewStage}
            sessionMode={sessionMode}
            parallaxY={parallaxY}
          />
        ) : null}
      </SurfaceGradient>

      <View style={[styles.commandSheet, {paddingHorizontal: padX, paddingBottom: bottomPad}]}>
        <View style={styles.grabber} />

        {error ? <ErrorNotice message={error} /> : null}
        {qa ? (
          <QaPreviewBar
            previewStage={previewStage}
            expanded={showPreviewControls}
            onToggleExpanded={() => setShowPreviewControls(value => !value)}
            onSelectStage={stage => {
              setPreviewStage(stage);
              setShowPreviewControls(false);
            }}
          />
        ) : null}
        {qa && !handover ? (
          <Button
            variant="secondary"
            icon="wallet-outline"
            onPress={() => setPreviewStage(0)}
            testID="qa-payment-preview"
          >
            Preview payment screen
          </Button>
        ) : null}

        {handover ? (
          <>
            <LiveHandoverSection
              storedOrder={storedOrder}
              qa={qa}
              previewStage={previewStage}
              sessionMode={sessionMode}
              payment={payment}
              pickupOtp={pickupOtp}
              busy={busy}
              otpBusy={otpBusy}
              onPreparePayment={() => void preparePayment()}
              onCreatePickupOtp={() => void createPickupOtp()}
              onHelp={help}
              onHome={() => router.push('/')}
              onHistory={() => router.push('/history')}
            />

            <View style={styles.panel}>
              <Label>Mission log</Label>
              <HorizontalProgress order={order} />
              <Timeline order={order} compact />
            </View>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Get delivery help"
              onPress={help}
              style={({pressed}) => [styles.helpRow, pressed && {opacity: 0.8}]}
            >
              <Icon name="headset-outline" color={COCKPIT.ink} size={18} />
              <T style={styles.helpRowText}>Get help with {shortId(order.id)}</T>
              <Icon name="chevron-forward-outline" color={COCKPIT.muted} size={16} />
            </Pressable>
          </>
        ) : (
          <>
            <CourierOtpRelay
              order={order}
              sessionMode={sessionMode}
              courierCode={courierCode}
              setCourierCode={setCourierCode}
              courierQueued={courierQueued}
              otpBusy={otpBusy}
              onSendCourierCode={() => void sendCourierCode()}
            />

            <LiveTelemetrySection
              storedOrder={storedOrder}
              qa={qa}
              previewStage={previewStage}
              sessionMode={sessionMode}
            />

            <View style={styles.panel}>
              <View style={styles.between}>
                <Heading style={styles.sectionHeading}>Order Progress</Heading>
                <Mono style={styles.bayTag}>
                  {order.compartment_id ? `BAY 0${order.compartment_id}` : 'BAY PENDING'}
                </Mono>
              </View>
              <HorizontalProgress order={order} />
              <Timeline order={order} />
            </View>

            <View style={{gap: 8}}>
              <View style={{flexDirection: 'row', gap: 10, flexWrap: 'wrap'}}>
                <View style={{flex: 1, minWidth: 145}}>
                  <Button icon="headset-outline" variant="secondary" onPress={help}>
                    Need Assistance
                  </Button>
                </View>
                <View style={{flex: 1, minWidth: 145}}>
                  <Button icon="help-circle-outline" variant="secondary" onPress={help}>
                    Order Help
                  </Button>
                </View>
              </View>
              <T style={styles.holdDisclaimer}>
                Remote hold is not available. Contact the campus operator for assistance.
              </T>
            </View>
          </>
        )}

        {demo && next ? (
          <View style={styles.demoPanel}>
            <Label style={{color: COCKPIT.amber}}>Demo controls · Simulation only</Label>
            <Button
              variant="secondary"
              loading={busy}
              disabled={order.status === 'Arrived' && (!payment || demoPaymentExpired)}
              onPress={() => void advanceDemo()}
              testID="demo-next-action"
            >
              {next.label}
            </Button>
          </View>
        ) : null}

        {order.status === 'Failed' ? (
          <ErrorNotice
            message={order.failure_reason || 'This delivery needs operator attention.'}
            retry={() => void refresh()}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COCKPIT.obsidian,
  },
  heroStage: {
    paddingBottom: 32,
    gap: 14,
  },
  heroStageCompact: {
    paddingBottom: 24,
    gap: 8,
  },
  commandSheet: {
    marginTop: -16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#F4F5F7',
    borderTopWidth: 1,
    borderColor: COCKPIT.hairline,
    paddingTop: 12,
    paddingBottom: 44,
    gap: 14,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D2D7DE',
    alignSelf: 'center',
    marginBottom: 2,
  },
  panel: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    padding: 18,
    gap: 10,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionHeading: {
    fontFamily: 'SpaceGroteskBold',
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.4,
    color: COCKPIT.ink,
  },
  bayTag: {
    fontSize: 10,
    lineHeight: 14,
    color: '#C83B15',
    backgroundColor: '#FDECE6',
    borderWidth: 1,
    borderColor: '#EA4E2444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  helpRow: {
    minHeight: 50,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  helpRowText: {
    flex: 1,
    fontFamily: 'DMSansBold',
    fontSize: 13,
    color: COCKPIT.ink,
  },
  holdDisclaimer: {
    fontSize: 11,
    lineHeight: 16,
    color: COCKPIT.muted,
  },
  demoPanel: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F59E0B44',
    padding: 16,
    gap: 10,
  },
});
