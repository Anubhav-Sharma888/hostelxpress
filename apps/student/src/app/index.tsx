import React, {useState} from 'react';
import {Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, ViewStyle} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {hostelName} from '../campus';
import {useFullBleedHero} from '../components/AppShell';
import {BookModal} from '../components/BookModal';
import {RadialArcDock} from '../components/RadialArcDock';
import {HorizontalProgress} from '../components/Timeline';
import {COLORS as C, isActive, shortId, STATUS_COPY} from '../model';
import {useApp} from '../state';
import {ErrorNotice, Icon, Loading, Pill, T} from '../ui';

const CERAMIC_HERO = require('../../assets/rover-ceramic/ceramic-rover-day.jpg');

const WEB_GLASS: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(20px) saturate(160%)',
      WebkitBackdropFilter: 'blur(20px) saturate(160%)',
      boxShadow: '0 8px 26px rgba(20, 23, 28, 0.08)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#14171C',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: {width: 0, height: 4},
      elevation: 3,
    };

export default function Overview() {
  useFullBleedHero(true);
  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions();
  const desktop = width >= 980;
  const {session, orders, loading, error, refresh} = useApp();
  const [bookingOpen, setBookingOpen] = useState(false);

  if (!session || loading) {
    return <Loading label="Checking your deliveries…" />;
  }

  const activeOrders = orders.filter(isActive);
  const primaryActive = activeOrders[0] ?? null;
  const qa = session.mode === 'qa-preview';
  const defaultHostel = hostelName(session.user.hostel_block);
  const heroHeight = desktop ? Math.max(660, Math.min(820, height - 24)) : Math.max(650, height - 24);

  return (
    <View style={[styles.root, desktop && styles.rootDesktop]}>
      {/* === FULL-BLEED DAYLIGHT CERAMIC HERO STAGE === */}
      <View style={[styles.heroStage, desktop && styles.heroStageDesktop, {minHeight: heroHeight}]}>
        <Image source={CERAMIC_HERO} style={styles.heroImg} resizeMode="cover" />

        {/* Architectural Monument Type layered cleanly in the sunlit concrete band */}
        <View pointerEvents="none" style={[styles.monumentWrap, {top: desktop ? 52 : Math.max(insets.top, 12) + 86}]}>
          <Text style={[styles.monumentTxt, desktop && {fontSize: 98, lineHeight: 98}]}>GATE 2</Text>
        </View>

        {/* Subtle sunlit scrim along top and bottom for crisp glass readability */}
        <View pointerEvents="none" style={styles.topFade} />
        <View pointerEvents="none" style={styles.bottomFade} />

        {/* Top floating functional anchors: hostel selector pill + active/QA badge */}
        <View style={[styles.topAnchors, {marginTop: desktop ? 18 : Math.max(insets.top, 10) + 56}]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open my profile"
            onPress={() => router.push('/profile')}
            style={[styles.hostelPill, WEB_GLASS]}>
            <View style={[styles.statusDot, {backgroundColor: primaryActive ? C.orange : C.teal}]} />
            <T style={styles.hostelTxt} numberOfLines={1}>{defaultHostel}</T>
            <Icon name="chevron-down" size={14} color={C.muted} />
          </Pressable>

          {qa ? (
            <Pill tone="amber" dot={C.amber}>Offline Preview</Pill>
          ) : primaryActive ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open active delivery"
              onPress={() => router.push(`/order/${primaryActive.id}`)}
              style={[styles.activePill, WEB_GLASS]}>
              <View style={[styles.statusDot, {backgroundColor: C.teal}]} />
              <T style={styles.activePillTxt}>{shortId(primaryActive.id)}</T>
              <Icon name="arrow-forward" size={13} color={C.ink} />
            </Pressable>
          ) : (
            <Pill tone="mint" dot={C.teal}>₹10 flat</Pill>
          )}
        </View>

        {/* Offline / API Error Notice (exact text preserved for E2E!) */}
        {error ? (
          <View style={{paddingHorizontal: 18, marginTop: 10, zIndex: 20}}>
            <ErrorNotice message={error} retry={refresh} />
          </View>
        ) : null}

        {/* Bottom Spatial Control Zone: Signature Curved Radial Arc Dial */}
        <View style={[styles.bottomZone, {paddingBottom: desktop ? 24 : 96 + insets.bottom}]}>
          {primaryActive ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open active delivery"
              onPress={() => router.push(`/order/${primaryActive.id}`)}
              style={[styles.activeMiniCard, WEB_GLASS]}>
              <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10}}>
                <View style={{flex: 1, gap: 2}}>
                  <T style={styles.miniEyebrow}>{STATUS_COPY[primaryActive.status].label.toUpperCase()}</T>
                  <T style={styles.miniTitle} numberOfLines={1}>{primaryActive.parcel_label}</T>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                  <T style={{fontFamily: 'DMSansBold', fontSize: 12.5, color: C.orange}}>Track</T>
                  <Icon name="arrow-forward" size={13} color={C.orange} />
                </View>
              </View>
              <HorizontalProgress order={primaryActive} />
            </Pressable>
          ) : null}

          <RadialArcDock
            hasActiveOrder={!!primaryActive}
            onDispatch={() => setBookingOpen(true)}
            onTrackLive={primaryActive ? () => router.push(`/order/${primaryActive.id}`) : undefined}
            onOpenNight={() => router.push('/afterhours')}
          />
        </View>
      </View>

      {/* === DESKTOP RIGHT RAIL / MOBILE BELOW-FOLD: CLEAN CERAMIC SUMMARY === */}
      <View style={[styles.detailsPane, desktop && styles.detailsPaneDesktop]}>
        <View style={[styles.infoCard, WEB_GLASS]}>
          <T style={styles.infoEyebrow}>DAYLIGHT CERAMIC · GATE 2 HUB</T>
          <Text style={styles.infoTitle}>Gate 2 to your hostel.</Text>
          <T style={styles.infoSub}>
            Autonomous campus rover with 3 sealed bays. Pay ₹10 flat via UPI only after arrival, then enter OTP 2 on the rover keypad.
          </T>

          <View style={styles.serviceRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/afterhours')}
              style={styles.duskTeaser}>
              <View style={{flex: 1, gap: 3}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.2, color: '#D8925C'}}>CHROMATIC DUSK</T>
                <T style={{fontFamily: 'ManropeBold', fontSize: 16, color: '#F7F3EE'}}>After Hours Delivery</T>
                <T style={{fontSize: 12, color: '#B5A69E'}}>11 PM – 2 AM · Tuck ₹10 · Hot ₹20</T>
              </View>
              <View style={{width: 34, height: 34, borderRadius: 17, backgroundColor: '#D8925C', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="moon" size={16} color="#160E09" />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/help')}
              style={styles.lightTile}>
              <Icon name="shield-checkmark-outline" size={20} color={C.teal} />
              <View style={{flex: 1, gap: 2}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 14, color: C.ink}}>Two-stage OTP safety</T>
                <T style={{fontSize: 12, color: C.muted}}>OTP 1 display-only · OTP 2 keypad unlock</T>
              </View>
              <Icon name="chevron-forward" size={16} color={C.muted} />
            </Pressable>
          </View>
        </View>
      </View>

      <BookModal
        visible={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onBooked={orderId => {
          setBookingOpen(false);
          router.push(`/order/${orderId}`);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.canvas,
  },
  rootDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 20,
    paddingTop: 72,
    gap: 20,
  },
  heroStage: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#DDE0E4',
    justifyContent: 'space-between',
  },
  heroStageDesktop: {
    flex: 1.25,
    maxWidth: 640,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    ...(Platform.OS === 'web'
      ? ({boxShadow: '0 22px 54px rgba(20, 23, 28, 0.12)'} as unknown as ViewStyle)
      : {}),
  },
  heroImg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  monumentWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 2,
  },
  monumentTxt: {
    fontFamily: 'ManropeBold',
    fontSize: 78,
    lineHeight: 80,
    letterSpacing: -3,
    color: 'rgba(20, 23, 28, 0.17)',
  },
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 110,
    backgroundColor: 'rgba(236, 238, 240, 0.25)',
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 220,
    backgroundColor: 'rgba(236, 238, 240, 0.24)',
  },
  topAnchors: {
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    zIndex: 10,
  },
  hostelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFFDC',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    maxWidth: '64%',
  },
  hostelTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 12.5,
    color: C.ink,
    flexShrink: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFFE4',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  activePillTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 11.5,
    color: C.ink,
  },
  bottomZone: {
    paddingHorizontal: 16,
    gap: 12,
    alignItems: 'center',
    zIndex: 10,
    marginTop: 'auto',
  },
  activeMiniCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFFE0',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    gap: 8,
  },
  miniEyebrow: {
    fontFamily: 'DMSansBold',
    fontSize: 10,
    letterSpacing: 1.1,
    color: C.muted,
  },
  miniTitle: {
    fontFamily: 'DMSansBold',
    fontSize: 14.5,
    color: C.ink,
  },
  detailsPane: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
  },
  detailsPaneDesktop: {
    flex: 1,
    paddingHorizontal: 0,
    paddingTop: 0,
    justifyContent: 'center',
  },
  infoCard: {
    borderRadius: 30,
    padding: 24,
    backgroundColor: '#FFFFFFE8',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    gap: 14,
  },
  infoEyebrow: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: C.orange,
  },
  infoTitle: {
    fontFamily: 'ManropeBold',
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.8,
    color: C.ink,
  },
  infoSub: {
    fontSize: 14.5,
    lineHeight: 21,
    color: C.muted,
  },
  serviceRow: {
    gap: 10,
    marginTop: 4,
  },
  duskTeaser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: '#19121B',
    borderWidth: 1,
    borderColor: '#D8925C44',
  },
  lightTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: C.line,
  },
});
