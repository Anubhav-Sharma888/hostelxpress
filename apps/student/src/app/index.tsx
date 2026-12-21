import React, {ComponentProps, useState} from 'react';
import {Animated, Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {useFullBleedHero, useScrollY} from '../components/AppShell';
import {BookModal} from '../components/BookModal';
import {RoverCutaway} from '../components/RoverCutaway';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {HorizontalProgress} from '../components/Timeline';
import {hostelName} from '../campus';
import {useClock} from '../hooks/useClock';
import {
  COLORS as C,
  derivePickupState,
  formatAmount,
  isActive,
  isStale,
  shortId,
  STATUS_COPY,
} from '../model';
import {COCKPIT, MONO_FONT, TABULAR_STYLE, useReducedMotion} from '../motion';
import {useApp} from '../state';
import {Button, Card, ErrorNotice, Heading, Icon, Label, Loading, Mono, T} from '../ui';

export default function Overview() {
  useFullBleedHero(true);
  const scrollY = useScrollY();
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const desktop = width >= 1000;
  const now = useClock();

  const {user, session, orders, loading, error, refresh, updatedAt} = useApp();
  const [booking, setBooking] = useState(false);
  const [preview, setPreview] = useState<'idle' | 'active' | null>(null);
  const active = orders.find(isActive);
  const showActive = !!active && preview !== 'idle';
  const sampleMode = session?.mode === 'qa-preview' || session?.mode === 'demo';

  const openDelivery = () => {
    if (active) router.push({pathname: '/order/[id]', params: {id: active.id}});
  };

  if (!session) return <Loading />;

  const activeStale = active ? isStale(active.bot?.last_seen_at, now) : true;
  const activePickupState = active ? derivePickupState(active, session.mode, now) : 'not_ready';
  const parallaxY =
    !reducedMotion && scrollY
      ? scrollY.interpolate({
          inputRange: [0, 260],
          outputRange: [0, 44],
          extrapolate: 'clamp',
        })
      : 0;

  const pastCount = orders.filter(order => !isActive(order)).length;
  const services: {
    title: string;
    subtitle: string;
    tag: string;
    icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
    action: () => void;
    testID?: string;
  }[] = [
    {
      title: 'Night Delivery Window',
      subtitle: 'After Hours food & tuck shop',
      tag: '1:30–6 AM',
      icon: 'moon-waning-crescent',
      action: () => router.push('/afterhours' as never),
      testID: 'afterhours-open',
    },
    {
      title: 'Campus Dropoff Rules',
      subtitle: 'Cargo guidance, payment & collection',
      tag: 'GUIDE',
      icon: 'clipboard-list-outline',
      action: () => router.push('/help'),
    },
    {
      title: 'Delivery history',
      subtitle: 'View ' + pastCount + ' past deliveries',
      tag: String(pastCount).padStart(2, '0'),
      icon: 'receipt-text-outline',
      action: () => router.push('/history'),
    },
  ];

  return (
    <View style={styles.root}>
      {/* Full-Bleed Obsidian Vehicle Companion Stage */}
      <SurfaceGradient
        from="#151B25"
        to={COCKPIT.obsidian}
        radialAccent={showActive && activePickupState === 'open' ? COCKPIT.emerald : COCKPIT.orange}
        radialOpacity={0.18}
        style={[
          styles.heroStage,
          {
            paddingTop: desktop ? 16 : insets.top + 62,
            paddingHorizontal: desktop ? 24 : 16,
          },
        ]}
      >
        {/* Top Floating HUD Beacon Row */}
        <View style={styles.heroHudRow}>
          <View style={styles.beaconPill}>
            <TelemetryOrb
              status={
                showActive && active
                  ? activeStale
                    ? 'stale'
                    : 'fresh'
                  : 'idle'
              }
              size={16}
              accentColor={activePickupState === 'open' ? COCKPIT.emerald : COCKPIT.orange}
            />
            <Mono style={styles.beaconText}>
              {showActive && active
                ? `${STATUS_COPY[active.status].label.toUpperCase()}${active.compartment_id ? ` · BAY 0${active.compartment_id}` : ''}`
                : 'GATE 2 HUB · READY'}
            </Mono>
          </View>
          <View style={styles.farePill}>
            <Mono style={styles.farePillText}>
              {showActive && active ? shortId(active.id) : '₹10 FLAT'}
            </Mono>
          </View>
        </View>

        {/* Parallax 3-Bay Hardware Stage */}
        <Animated.View style={{transform: [{translateY: parallaxY}]}}>
          {showActive && active ? (
            <RoverCutaway
              compartmentId={active.compartment_id}
              status={active.status}
              pickupState={activePickupState}
              stale={activeStale}
              roverId={active.bot?.id}
              batteryLevel={active.bot?.battery_level}
              stageLabel={STATUS_COPY[active.status].label.toUpperCase()}
              orderCode={shortId(active.id)}
              compact={desktop}
            />
          ) : (
            <RoverCutaway
              stale={false}
              stageLabel="GATE 2 HUB · 3-BAY ROVER"
              compact
            />
          )}
        </Animated.View>
      </SurfaceGradient>

      {/* Overlapping Machined Obsidian Command Sheet */}
      <View
        style={[
          styles.commandSheet,
          {paddingHorizontal: desktop ? 24 : 16},
        ]}
      >
        <View style={styles.grabber} />

        {sampleMode ? (
          <View style={styles.sampleWrap}>
            <View style={styles.segmented}>
              {(['idle', 'active'] as const).map(state => {
                const isSel = (preview || (active ? 'active' : 'idle')) === state;
                return (
                  <Pressable
                    key={state}
                    accessibilityRole="button"
                    accessibilityState={{selected: isSel}}
                    onPress={() => setPreview(state)}
                    style={[styles.segBtn, isSel && styles.segBtnActive]}
                  >
                    <T
                      style={{
                        fontFamily: isSel ? 'DMSansBold' : 'DMSansMedium',
                        fontSize: 12,
                        color: isSel ? COCKPIT.ink : COCKPIT.muted,
                      }}
                    >
                      {state === 'idle' ? 'Idle State' : 'Active Delivery'}
                    </T>
                  </Pressable>
                );
              })}
            </View>
            <T style={styles.sampleNote}>
              QA preview · Sample orders only. Payments and rover movement are simulated.
            </T>
          </View>
        ) : null}

        {error ? <ErrorNotice message={error} retry={() => void refresh()} /> : null}

        {session.mode === 'real' && user && !user.hostel_block ? (
          <Card style={{padding: 16, gap: 10}}>
            <T style={{fontFamily: 'DMSansBold', fontSize: 14, color: COCKPIT.ink}}>
              Add your hostel to make booking faster.
            </T>
            <Button
              small
              variant="secondary"
              onPress={() => router.push('/profile?edit=1')}
              testID="profile-complete-cta"
            >
              Complete your profile
            </Button>
          </Card>
        ) : null}

        {loading && !updatedAt ? (
          <Loading />
        ) : (
          <>
            {showActive && active ? (
              <View style={styles.missionPanel}>
                <View style={{gap: 4}}>
                  <Label style={{color: COCKPIT.orange}}>Active delivery</Label>
                  <Heading style={styles.heroHeading}>
                    Delivery to {hostelName(active.destination_hostel_block)}
                  </Heading>
                  <T style={styles.heroSub}>
                    {session.mode === 'real' && active.is_demo
                      ? 'Test booking saved in staging. No rover or payment is assigned.'
                      : STATUS_COPY[active.status].description}
                  </T>
                </View>

                <HorizontalProgress order={active} />

                {/* Compact Tabular Telemetry Strip */}
                <View style={styles.telemetryStrip}>
                  {[
                    {
                      title: 'BAY LOCKER',
                      value: active.compartment_id ? 'Bay #' + active.compartment_id : 'Awaiting',
                    },
                    {
                      title: 'FARE',
                      value:
                        formatAmount(active.amount) +
                        (active.payment_status === 'Captured' ||
                        active.payment_status === 'SimPaid'
                          ? ' Paid'
                          : ' Due'),
                    },
                    {
                      title: 'ROVER',
                      value: active.bot ? shortId(active.bot.id) : 'Awaiting',
                    },
                  ].map(item => (
                    <View key={item.title} style={styles.telemetryCell}>
                      <Mono style={styles.telemetryLabel}>{item.title}</Mono>
                      <Mono numberOfLines={1} style={styles.telemetryValue}>
                        {item.value}
                      </Mono>
                    </View>
                  ))}
                </View>

                <View style={{gap: 10}}>
                  <Button
                    variant="orange"
                    icon="arrow-forward-outline"
                    prominent
                    onPress={openDelivery}
                    accessibilityLabel="Open active delivery"
                  >
                    Track Delivery
                  </Button>
                  <Button
                    variant="secondary"
                    onPress={() => setBooking(true)}
                    testID="booking-open"
                    accessibilityLabel="Book a delivery"
                  >
                    Book Another Delivery (₹10)
                  </Button>
                </View>
              </View>
            ) : (
              <View style={styles.missionPanel}>
                <View style={styles.destChipRow}>
                  <View style={styles.destChip}>
                    <View style={styles.destDot} />
                    <T style={styles.destChipText}>
                      {user?.hostel_block ? hostelName(user.hostel_block) : 'Gate 2 Campus Hub'}
                    </T>
                  </View>
                  <Mono style={styles.specTiny}>6 CAMPUS HOSTELS</Mono>
                </View>

                <View style={{gap: 6}}>
                  <Heading style={styles.idleHeadline}>
                    Gate 2 <T style={{fontSize: 28, color: COCKPIT.orange}}>→</T> Your Hostel.
                  </Heading>
                  <T style={styles.heroSub}>
                    Food parcel, laundry, or courier waiting at Gate 2? Dispatch our autonomous
                    campus rover straight to your hostel porch.
                  </T>
                </View>

                <Button
                  variant="orange"
                  icon="arrow-forward-outline"
                  prominent
                  onPress={() => setBooking(true)}
                  testID="booking-open"
                  accessibilityLabel="Book a delivery"
                >
                  Book a Delivery (₹10)
                </Button>

                {/* Hardware Capability Spec Strip */}
                <View style={styles.specStrip}>
                  {[
                    {k: '03 BAYS', v: 'Sealed cargo'},
                    {k: '₹10 FLAT', v: 'Pay on arrival'},
                    {k: 'OTP 1 + 2', v: 'Dual interlock'},
                  ].map(spec => (
                    <View key={spec.k} style={styles.specCell}>
                      <Mono style={styles.specKey}>{spec.k}</Mono>
                      <T style={styles.specVal}>{spec.v}</T>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {preview === 'active' && !active ? (
              <T style={{color: C.muted, fontSize: 12}}>
                No active sample delivery. Book one to preview the delivery flow.
              </T>
            ) : null}

            {/* Condensed Campus Services Dock */}
            <View style={{gap: 10}}>
              <Label style={{marginLeft: 2}}>Campus Services</Label>
              <View style={styles.dockCard}>
                {services.map((service, index) => (
                  <View key={service.title}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={service.title}
                      onPress={service.action}
                      testID={service.testID}
                      style={({pressed}) => [
                        styles.serviceRow,
                        pressed && {backgroundColor: COCKPIT.surfaceRaised},
                      ]}
                    >
                      <View style={styles.serviceIcon}>
                        <MaterialCommunityIcons
                          name={service.icon}
                          color={index === 0 ? COCKPIT.orange : COCKPIT.ink}
                          size={20}
                        />
                      </View>
                      <View style={{flex: 1, minWidth: 0}}>
                        <T style={styles.serviceTitle}>{service.title}</T>
                        <T style={styles.serviceSub}>{service.subtitle}</T>
                      </View>
                      <View style={styles.serviceTag}>
                        <Mono style={styles.serviceTagText}>{service.tag}</Mono>
                      </View>
                      <Icon name="chevron-forward-outline" color={COCKPIT.muted} size={16} />
                    </Pressable>
                    {index < services.length - 1 ? <View style={styles.serviceDivider} /> : null}
                  </View>
                ))}
              </View>
            </View>

            {/* Gate 2 Drop Address Hint */}
            <View style={styles.infoBanner}>
              <Icon name="information-circle-outline" color={COCKPIT.orange} size={19} />
              <T style={styles.infoBannerText}>
                Ordering via Swiggy, Zomato, or Amazon? Set your drop address to &quot;Gate 2
                HostelXpress Desk&quot; and book a rover for any of the six campus hostels.
              </T>
            </View>
          </>
        )}
      </View>

      {booking ? (
        <BookModal
          initialHostel={user?.hostel_block || undefined}
          onClose={() => setBooking(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COCKPIT.obsidian,
  },
  heroStage: {
    paddingBottom: 24,
    gap: 8,
  },
  heroHudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  beaconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#111419E6',
    borderWidth: 1,
    borderColor: COCKPIT.hairlineStrong,
    flexShrink: 1,
    minWidth: 0,
  },
  beaconText: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.8,
    color: COCKPIT.ink,
    flexShrink: 1,
  },
  farePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FF551F1E',
    borderWidth: 1,
    borderColor: '#FF551F55',
  },
  farePillText: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.8,
    color: COCKPIT.orange,
  },
  commandSheet: {
    marginTop: -16,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#0D1016',
    borderTopWidth: 1,
    borderColor: COCKPIT.hairline,
    paddingTop: 10,
    paddingBottom: 24,
    gap: 12,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2B3240',
    alignSelf: 'center',
    marginBottom: 2,
  },
  sampleWrap: {
    gap: 6,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
  },
  segBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: COCKPIT.hairlineStrong,
  },
  sampleNote: {
    fontSize: 11,
    lineHeight: 16,
    color: COCKPIT.muted,
  },
  missionPanel: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    padding: 15,
    gap: 11,
  },
  destChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  destChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COCKPIT.obsidian,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
  },
  destDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COCKPIT.emerald,
  },
  destChipText: {
    fontFamily: 'DMSansBold',
    fontSize: 11,
    color: COCKPIT.ink,
  },
  specTiny: {
    fontSize: 9.5,
    lineHeight: 13,
    letterSpacing: 0.9,
    color: COCKPIT.muted,
  },
  idleHeadline: {
    fontFamily: 'JakartaExtraBold',
    fontSize: 25,
    lineHeight: 30,
    letterSpacing: -0.8,
    color: COCKPIT.ink,
  },
  heroHeading: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: COCKPIT.ink,
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 19,
    color: COCKPIT.muted,
  },
  telemetryStrip: {
    flexDirection: 'row',
    gap: 8,
  },
  telemetryCell: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COCKPIT.obsidian,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    alignItems: 'center',
    gap: 4,
  },
  telemetryLabel: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.9,
    color: COCKPIT.muted,
  },
  telemetryValue: {
    fontSize: 12,
    lineHeight: 16,
    color: COCKPIT.ink,
    textAlign: 'center',
  },
  specStrip: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 2,
  },
  specCell: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COCKPIT.obsidian,
    borderWidth: 1,
    borderColor: '#1C222D',
    gap: 2,
  },
  specKey: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.7,
    color: COCKPIT.ink,
  },
  specVal: {
    fontSize: 11,
    lineHeight: 15,
    color: COCKPIT.muted,
  },
  dockCard: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    overflow: 'hidden',
  },
  serviceRow: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    minHeight: 64,
  },
  serviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTitle: {
    fontFamily: 'DMSansBold',
    fontSize: 14,
    lineHeight: 19,
    color: COCKPIT.ink,
  },
  serviceSub: {
    fontSize: 12,
    lineHeight: 16,
    color: COCKPIT.muted,
  },
  serviceTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COCKPIT.obsidian,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
  },
  serviceTagText: {
    fontFamily: MONO_FONT,
    fontSize: 9.5,
    lineHeight: 13,
    color: COCKPIT.muted,
    ...TABULAR_STYLE,
  },
  serviceDivider: {
    height: 1,
    backgroundColor: COCKPIT.hairline,
    marginLeft: 68,
  },
  infoBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    flexDirection: 'row',
    gap: 11,
    alignItems: 'center',
  },
  infoBannerText: {
    fontSize: 12,
    lineHeight: 18,
    color: COCKPIT.muted,
    flex: 1,
  },
});