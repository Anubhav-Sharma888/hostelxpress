import React, {useState} from 'react';
import {Image, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, ViewStyle} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {hostelName} from '../campus';
import {useFullBleedHero} from '../components/AppShell';
import {BookModal} from '../components/BookModal';
import {HorizontalProgress} from '../components/Timeline';
import {COLORS as C, HM, isActive, shortId, STATUS_COPY} from '../model';
import {useApp} from '../state';
import {ErrorNotice, Icon, Loading, Pill, T} from '../ui';

const HORIZON_ROVER = require('../../assets/horizon-monolith/rover-mist-hero.jpg');

const WEB_GLASS: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(22px) saturate(155%)',
      WebkitBackdropFilter: 'blur(22px) saturate(155%)',
      boxShadow: '0 10px 28px rgba(13, 17, 23, 0.12)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#0D1117',
      shadowOpacity: 0.12,
      shadowRadius: 16,
      shadowOffset: {width: 0, height: 6},
      elevation: 4,
    };

const WEB_BRASS: ViewStyle = Platform.OS === 'web'
  ? ({
      boxShadow: '0 12px 28px rgba(212, 148, 58, 0.34), inset 0 1px 0 rgba(255, 240, 200, 0.6)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#D4943A',
      shadowOpacity: 0.35,
      shadowRadius: 14,
      shadowOffset: {width: 0, height: 6},
      elevation: 5,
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
  const heroHeight = desktop ? Math.max(700, Math.min(820, height - 28)) : Math.max(720, height - 16);

  return (
    <View style={[styles.root, desktop && styles.rootDesktop]}>
      {/* === SCREEN 01: HORIZON MONOLITH HYBRID OPENING STAGE === */}
      <View style={[styles.heroStage, desktop && styles.heroStageDesktop, {minHeight: heroHeight}]}>
        {/* Stranding Horizon Morning Mist Backdrop + Redesigned Flagship Rover */}
        <View pointerEvents="none" style={styles.photoWrap}>
          <Image source={HORIZON_ROVER} style={styles.heroImg} resizeMode="cover" />
        </View>

        {/* Top seamless sky blend for airy editorial header legibility */}
        <View pointerEvents="none" style={styles.topVeil}>
          <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="homeTopVeil" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#EEF2F6" stopOpacity="0.92" />
                <Stop offset="65%" stopColor="#EEF2F6" stopOpacity="0.52" />
                <Stop offset="100%" stopColor="#EEF2F6" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#homeTopVeil)" />
          </Svg>
        </View>
        {/* Bottom multi-stop fade into basalt action dock (eliminates razor seam) */}
        <View pointerEvents="none" style={styles.bottomVeil}>
          <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="homeBottomVeil" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#0D1117" stopOpacity="0" />
                <Stop offset="26%" stopColor="#0D1117" stopOpacity="0.48" />
                <Stop offset="48%" stopColor="#0D1117" stopOpacity="0.9" />
                <Stop offset="62%" stopColor="#0D1117" stopOpacity="1" />
                <Stop offset="100%" stopColor="#0D1117" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#homeBottomVeil)" />
          </Svg>
        </View>

        {/* === TOP OPTICAL-GLASS HEADER (Stranding Horizon) === */}
        <View style={[styles.topHeader, {marginTop: desktop ? 18 : Math.max(insets.top, 10) + 8}]}>
          <View style={styles.eyebrowRow}>
            <View style={[styles.brandChip, WEB_GLASS]}>
              <T style={styles.brandChipTxt}>HOSTELXPRESS · HX-01</T>
            </View>
            {qa ? (
              <Pill tone="amber" dot={C.amber}>Offline Preview</Pill>
            ) : primaryActive ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open active delivery"
                onPress={() => router.push(`/order/${primaryActive.id}`)}
                style={[styles.activePill, WEB_GLASS]}>
                <View style={[styles.statusDot, {backgroundColor: HM.voltJade}]} />
                <T style={styles.activePillTxt}>{shortId(primaryActive.id)}</T>
                <Icon name="arrow-forward" size={13} color={HM.bone} />
              </Pressable>
            ) : (
              <Pill tone="mint" dot={HM.jadeDark}>₹10 flat</Pill>
            )}
          </View>

          <Text style={[styles.heroTitle, desktop && {fontSize: 48, lineHeight: 50}]}>GATE 2</Text>
          <T style={styles.heroSub}>Autonomous 3-bay parcel dispatch · Pay only after arrival</T>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open my profile"
            onPress={() => router.push('/profile')}
            style={[styles.hostelPill, WEB_GLASS]}>
            <View style={[styles.statusDot, {backgroundColor: primaryActive ? HM.vermilion : HM.jadeDark}]} />
            <T style={styles.hostelTxt} numberOfLines={1}>{defaultHostel}</T>
            <Icon name="create-outline" size={15} color={HM.muted} />
          </Pressable>
        </View>

        {/* Offline / API Error Notice (exact text preserved for E2E!) */}
        {error ? (
          <View style={{paddingHorizontal: 18, marginTop: 10, zIndex: 20}}>
            <ErrorNotice message={error} retry={refresh} />
          </View>
        ) : null}

        {/* === BOTTOM ARRAKIS BRASS ACTION STACK === */}
        <View style={[styles.bottomZone, {paddingBottom: desktop ? 18 : 88 + insets.bottom}]}>
          {primaryActive ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open active delivery"
              onPress={() => router.push(`/order/${primaryActive.id}`)}
              style={styles.activeMiniCard}>
              <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                <View style={{flex: 1, flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 8}}>
                  <View style={[styles.statusDot, {backgroundColor: HM.voltJade, flexShrink: 0}]} />
                  <T style={styles.miniTitle} numberOfLines={1}>
                    {STATUS_COPY[primaryActive.status].label} · {primaryActive.parcel_label}
                  </T>
                </View>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 0}}>
                  <T style={{fontFamily: 'DMSansBold', fontSize: 11.5, color: HM.brassBright}}>Track</T>
                  <Icon name="arrow-forward" size={12} color={HM.brassBright} />
                </View>
              </View>
              <HorizontalProgress order={primaryActive} />
            </Pressable>
          ) : null}

          <View style={styles.roverStatusBar}>
            <T style={styles.roverBarTxt}>ROVER HX-01 · 3 SEALED BAYS</T>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
              <View style={[styles.statusDot, {backgroundColor: HM.voltJade}]} />
              <T style={[styles.roverBarTxt, {color: HM.voltJade}]}>READY</T>
            </View>
          </View>

          <Pressable
            testID="booking-open"
            accessibilityRole="button"
            accessibilityLabel="Book a Delivery (₹10)"
            onPress={() => setBookingOpen(true)}
            style={({pressed}) => [styles.brassCta, WEB_BRASS, pressed && {opacity: 0.9, transform: [{scale: 0.985}]}]}>
            <Icon name="navigate" size={18} color={HM.brassInk} />
            <T style={styles.brassCtaTxt}>DISPATCH · ₹10</T>
            <Icon name="arrow-forward" size={18} color={HM.brassInk} />
          </Pressable>

          <View style={styles.quickRow}>
            <Pressable
              testID="afterhours-open"
              accessibilityRole="button"
              accessibilityLabel="After Hours night delivery"
              onPress={() => router.push('/afterhours')}
              style={styles.quickPill}>
              <Icon name="moon-outline" size={15} color={HM.brassBright} />
              <T style={styles.quickPillTxt}>After Hours</T>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open active deliveries"
              onPress={() => router.push('/deliveries')}
              style={styles.quickPill}>
              <Icon name="map-outline" size={15} color={HM.bone} />
              <T style={styles.quickPillTxt}>Track Live</T>
            </Pressable>
          </View>
        </View>
      </View>

      {/* === DESKTOP RIGHT RAIL / MOBILE BELOW-FOLD: HORIZON MONOLITH BRIEF === */}
      <View style={[styles.detailsPane, desktop && styles.detailsPaneDesktop]}>
        <View style={styles.infoCard}>
          <T style={styles.infoEyebrow}>GATE 2 · CAMPUS ROVER</T>
          <Text style={styles.infoTitle}>Gate 2 to your hostel.</Text>
          <T style={styles.infoSub}>
            Redesigned satin-obsidian &amp; champagne-titanium rover with 3 sealed bays. Track on the stage-based campus map, pay ₹10 flat via live Razorpay UPI on arrival, and unlock with OTP 2 on the rover keypad.
          </T>

          <View style={styles.serviceRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/afterhours')}
              style={styles.duskTeaser}>
              <View style={{flex: 1, gap: 3}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.2, color: HM.brassBright}}>LATE-NIGHT WINDOW</T>
                <T style={{fontFamily: 'ManropeBold', fontSize: 16, color: HM.bone}}>After Hours Delivery</T>
                <T style={{fontSize: 12, color: '#B5A69E'}}>11 PM – 2 AM · Tuck ₹10 · Hot ₹20</T>
              </View>
              <View style={{width: 38, height: 38, borderRadius: 19, backgroundColor: HM.brass, alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="moon" size={17} color={HM.carbon} />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/help')}
              style={styles.lightTile}>
              <Icon name="shield-checkmark-outline" size={20} color={HM.jadeDark} />
              <View style={{flex: 1, gap: 2}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 14, color: HM.ink}}>Two-stage OTP safety</T>
                <T style={{fontSize: 12, color: HM.muted}}>OTP 1 display-only · OTP 2 keypad unlock</T>
              </View>
              <Icon name="chevron-forward" size={16} color={HM.muted} />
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
    backgroundColor: HM.mist,
  },
  rootDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    padding: 20,
    paddingTop: 24,
    gap: 22,
  },
  heroStage: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: HM.mistTop,
    justifyContent: 'space-between',
  },
  heroStageDesktop: {
    flex: 1.25,
    maxWidth: 620,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    ...(Platform.OS === 'web'
      ? ({boxShadow: '0 24px 60px rgba(13, 17, 23, 0.14)'} as unknown as ViewStyle)
      : {shadowColor: '#0D1117', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: {width: 0, height: 10}, elevation: 6}),
  },
  photoWrap: {
    position: 'absolute',
    left: -12,
    right: -12,
    top: 38,
    bottom: 235,
    justifyContent: 'center',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  topVeil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 165,
  },
  bottomVeil: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 330,
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingRight: 18,
    alignItems: 'center',
    gap: 8,
    zIndex: 10,
  },
  eyebrowRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFFD8',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  brandChipTxt: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 10,
    letterSpacing: 1.1,
    color: HM.ink,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#0B0C0EE8',
    borderWidth: 1,
    borderColor: '#D4943A55',
  },
  activePillTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 11.5,
    color: HM.bone,
  },
  heroTitle: {
    fontFamily: 'SpaceGroteskBold',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.4,
    color: HM.ink,
    marginTop: 4,
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 18,
    color: '#334155',
    textAlign: 'center',
  },
  hostelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#FFFFFFE8',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    maxWidth: '92%',
    marginTop: 2,
  },
  hostelTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 13.5,
    color: HM.ink,
    flexShrink: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  bottomZone: {
    paddingHorizontal: 18,
    gap: 10,
    alignItems: 'center',
    zIndex: 10,
    marginTop: 'auto',
  },
  activeMiniCard: {
    width: '100%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: '#1B1A17',
    borderWidth: 1,
    borderColor: '#D4943A55',
    gap: 6,
  },
  miniEyebrow: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    color: HM.brassBright,
  },
  miniTitle: {
    flex: 1,
    flexShrink: 1,
    fontFamily: 'DMSansBold',
    fontSize: 14.5,
    color: HM.bone,
  },
  roverStatusBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#0B0C0ED8',
    borderWidth: 1,
    borderColor: '#D4943A48',
  },
  roverBarTxt: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 10,
    letterSpacing: 0.9,
    color: HM.bone,
  },
  brassCta: {
    width: '100%',
    minHeight: 54,
    borderRadius: 18,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: HM.brass,
    borderWidth: 1.5,
    borderColor: HM.brassBorder,
  },
  brassCtaTxt: {
    fontFamily: 'SpaceGroteskBold',
    fontSize: 16,
    letterSpacing: 0.8,
    color: HM.brassInk,
  },
  quickRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  quickPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    backgroundColor: '#1B1A17E0',
    borderWidth: 1,
    borderColor: '#FFFFFF24',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  quickPillTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 12.5,
    color: HM.bone,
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
    borderRadius: 28,
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE3EC',
    gap: 14,
  },
  infoEyebrow: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 10,
    letterSpacing: 1.3,
    color: HM.brassTextDark,
  },
  infoTitle: {
    fontFamily: 'SpaceGroteskBold',
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.8,
    color: HM.ink,
  },
  infoSub: {
    fontSize: 14,
    lineHeight: 21,
    color: HM.muted,
  },
  serviceRow: {
    gap: 10,
    marginTop: 4,
  },
  duskTeaser: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: HM.basalt,
    borderWidth: 1,
    borderColor: '#D4943A55',
  },
  lightTile: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: HM.bone,
    borderWidth: 1,
    borderColor: '#E2E0D8',
  },
});
