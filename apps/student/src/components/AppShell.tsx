import React, {ComponentProps, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, Platform, Pressable, useWindowDimensions, View, ViewStyle} from 'react-native';
import {router, Slot, usePathname} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {hostelName} from '../campus';
import {COLORS as C, DUSK, isActive} from '../model';
import {useApp} from '../state';
import {Icon, T} from '../ui';

const NATIVE_DRIVER = Platform.OS !== 'web';
const DUSK_ROUTES = ['/afterhours', '/tuckshop', '/merchant'];

const WEB_BLUR_LIGHT: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(22px) saturate(160%)',
      WebkitBackdropFilter: 'blur(22px) saturate(160%)',
      boxShadow: '0 8px 28px rgba(20, 23, 28, 0.08)',
    } as unknown as ViewStyle)
  : {};

const WEB_BLUR_DUSK: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(22px) saturate(150%)',
      WebkitBackdropFilter: 'blur(22px) saturate(150%)',
      boxShadow: '0 10px 32px rgba(0, 0, 0, 0.42)',
    } as unknown as ViewStyle)
  : {};

export const ScrollYContext = React.createContext<Animated.Value | null>(null);
export function useScrollY() {
  return useContext(ScrollYContext);
}

const FullBleedSetterContext = React.createContext<((value: boolean) => void) | null>(null);
export function useFullBleedHero(enabled = true) {
  const setFullBleed = useContext(FullBleedSetterContext);
  useEffect(() => {
    if (!setFullBleed) return;
    setFullBleed(enabled);
    return () => setFullBleed(false);
  }, [enabled, setFullBleed]);
}

const links: {path: '/' | '/deliveries' | '/help'; label: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name']}[] = [
  {path: '/', label: 'Deliveries', icon: 'home-variant-outline'},
  {path: '/deliveries', label: 'Active Orders', icon: 'clock-outline'},
  {path: '/help', label: 'Help & History', icon: 'format-list-bulleted'},
];

export function Wordmark({
  light = false,
  small = false,
  subtitle = 'Gate 2 Campus Hub',
  status = 'online',
}: {
  light?: boolean;
  small?: boolean;
  subtitle?: string;
  status?: 'online' | 'offline' | 'preview';
}) {
  const dotColor = status === 'offline' ? C.danger : status === 'preview' ? C.amber : light ? DUSK.emerald : C.teal;
  const titleColor = light ? DUSK.ink : C.ink;
  const subColor = light ? DUSK.muted : C.muted;
  const accent = light ? DUSK.copper : C.orange;
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1}}>
      <View
        style={{
          width: small ? 34 : 38,
          height: small ? 34 : 38,
          borderRadius: 12,
          backgroundColor: light ? '#1B1A17' : '#FFFFFF',
          borderWidth: 1,
          borderColor: light ? '#D4943A66' : '#D4943A55',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <MaterialCommunityIcons name="cube-outline" size={small ? 18 : 20} color={accent} />
      </View>
      <View style={{flexShrink: 1}}>
        <T style={{fontFamily: 'ManropeBold', fontSize: small ? 16 : 18, lineHeight: small ? 20 : 22, color: titleColor, letterSpacing: -0.4}}>
          HostelXpress
        </T>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1}}>
          <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: dotColor}} />
          <T style={{fontFamily: 'DMSansMedium', fontSize: 11, lineHeight: 14, color: subColor}} numberOfLines={1}>
            {subtitle}
          </T>
        </View>
      </View>
    </View>
  );
}

export function AppShell({fullBleedHero = false}: {fullBleedHero?: boolean}) {
  const {session, orders, signOut} = useApp();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const wide = width >= 980;
  const isDusk = DUSK_ROUTES.some(r => pathname.startsWith(r));
  const [childFullBleed, setChildFullBleed] = useState(false);
  const bleed = fullBleedHero || childFullBleed;
  const [scrollY] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<any>(null);

  useEffect(() => {
    scrollY.setValue(0);
    scrollRef.current?.scrollTo?.({y: 0, animated: false});
  }, [pathname, scrollY]);

  useEffect(() => {
    if (!session && pathname !== '/sign-in') router.replace('/sign-in');
    if (session && pathname === '/sign-in') router.replace('/');
  }, [session, pathname]);

  const activeCount = orders.filter(isActive).length;
  const isOrderDetail = pathname.startsWith('/order/');
  const currentOrder = useMemo(() => {
    if (!isOrderDetail) return undefined;
    const id = pathname.split('/')[2];
    return orders.find(o => o.id === id);
  }, [isOrderDetail, pathname, orders]);

  const isHandoverOrder = !!currentOrder && ['Arrived', 'Paid', 'Completed'].includes(currentOrder.status);
  const routeTitle = isOrderDetail
    ? isHandoverOrder
      ? 'Rover Key Pickup'
      : 'Rover Live Tracking'
    : pathname === '/deliveries'
      ? 'Active Orders'
      : pathname === '/help'
        ? 'Help & History'
        : pathname === '/history'
          ? 'Delivery History'
          : pathname === '/profile'
            ? 'My Profile'
            : pathname === '/afterhours'
              ? 'After Hours'
              : pathname === '/tuckshop'
                ? 'Midnight Menu'
                : pathname === '/merchant'
                  ? 'Merchant Queue'
                  : 'HostelXpress';

  const bg = isDusk ? DUSK.canvas : C.canvas;
  const hudBg = isDusk ? DUSK.hudBg : '#FFFFFFD4';
  const hudBorder = isDusk ? DUSK.hairline : '#FFFFFF';
  const textInk = isDusk ? DUSK.ink : C.ink;
  const textMuted = isDusk ? DUSK.muted : C.muted;
  const accent = isDusk ? DUSK.copper : C.orange;
  const glassStyle = isDusk ? WEB_BLUR_DUSK : WEB_BLUR_LIGHT;
  const modeStatus: 'online' | 'offline' | 'preview' = session?.mode === 'qa-preview' ? 'preview' : 'online';

  if (pathname === '/sign-in' || !session) {
    return (
      <FullBleedSetterContext.Provider value={setChildFullBleed}>
        <ScrollYContext.Provider value={scrollY}>
          <View style={{flex: 1, backgroundColor: bg}}>
            <Slot />
          </View>
        </ScrollYContext.Provider>
      </FullBleedSetterContext.Provider>
    );
  }

  const go = (path: '/' | '/deliveries' | '/help' | '/profile') => {
    router.push(path);
  };

  const initials = (session.user.name || 'S')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');

  const showMobileDock = !wide && pathname !== '/tuckshop' && pathname !== '/merchant' && !pathname.startsWith('/order/');

  return (
    <FullBleedSetterContext.Provider value={setChildFullBleed}>
      <ScrollYContext.Provider value={scrollY}>
        <View style={{flex: 1, flexDirection: wide ? 'row' : 'column', backgroundColor: bg}}>
          {/* Desktop Sidebar (Ceramic Light on Parcel Routes, Dusk Plum on After Hours) */}
          {wide ? (
            <View
              style={{
                width: 248,
                paddingTop: Math.max(insets.top, 24),
                paddingBottom: 24,
                paddingHorizontal: 18,
                backgroundColor: isDusk ? '#11100E' : '#F5F4EF',
                borderRightWidth: 1,
                borderRightColor: isDusk ? DUSK.line : '#DFE3E8',
                justifyContent: 'space-between',
                gap: 20,
              }}>
              <View style={{gap: 26}}>
                <Pressable accessibilityRole="link" accessibilityLabel="HostelXpress Home" onPress={() => go('/')}>
                  <Wordmark light={isDusk} subtitle={isDusk ? 'After Hours · Dusk' : 'Gate 2 Campus Hub'} status={modeStatus} />
                </Pressable>

                <View style={{gap: 6}}>
                  <T style={{fontFamily: 'DMSansBold', fontSize: 10.5, letterSpacing: 1.4, color: textMuted, paddingHorizontal: 12, marginBottom: 4}}>
                    {isDusk ? 'NIGHT WINDOW' : 'NAVIGATION'}
                  </T>
                  {links.map(link => {
                    const active =
                      link.path === '/'
                        ? pathname === '/'
                        : link.path === '/deliveries'
                          ? pathname === '/deliveries' || pathname.startsWith('/order/')
                          : pathname === '/help' || pathname === '/history';
                    return (
                      <Pressable
                        key={link.path}
                        accessibilityRole="link"
                        accessibilityLabel={link.label}
                        accessibilityState={{selected: active}}
                        onPress={() => go(link.path)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          borderRadius: 16,
                          backgroundColor: active ? (isDusk ? '#1B1A17' : '#FFFFFF') : 'transparent',
                          borderWidth: active ? 1 : 0,
                          borderColor: active ? (isDusk ? DUSK.hairline : '#DFE3E8') : 'transparent',
                        }}>
                        <View style={{flexDirection: 'row', alignItems: 'center', gap: 11}}>
                          <MaterialCommunityIcons
                            name={link.icon}
                            size={19}
                            color={active ? accent : textMuted}
                          />
                          <T style={{fontFamily: active ? 'DMSansBold' : 'DMSansMedium', fontSize: 14.5, color: active ? textInk : textMuted}}>
                            {link.label}
                          </T>
                        </View>
                        {link.path === '/deliveries' && activeCount > 0 ? (
                          <View style={{minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: accent, alignItems: 'center', justifyContent: 'center'}}>
                            <T style={{fontFamily: 'DMSansBold', fontSize: 11, color: '#FFFFFF'}}>{activeCount}</T>
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{gap: 10}}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="View student account"
                  onPress={() => go('/profile')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 12,
                    borderRadius: 16,
                    backgroundColor: isDusk ? '#241B25' : '#FFFFFF',
                    borderWidth: 1,
                    borderColor: isDusk ? DUSK.line : '#E2E5EA',
                  }}>
                  <View style={{width: 34, height: 34, borderRadius: 17, backgroundColor: isDusk ? DUSK.copper : C.ink, alignItems: 'center', justifyContent: 'center'}}>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: isDusk ? '#160E09' : '#FFFFFF'}}>{initials || 'S'}</T>
                  </View>
                  <View style={{flex: 1}}>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 13.5, color: textInk}} numberOfLines={1}>
                      {session.user.name}
                    </T>
                    <T style={{fontSize: 11.5, color: textMuted}} numberOfLines={1}>
                      {hostelName(session.user.hostel_block)}
                    </T>
                  </View>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign out"
                                    onPress={() => {
                    void signOut();
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    paddingVertical: 11,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: isDusk ? DUSK.line : '#DFE3E8',
                    backgroundColor: 'transparent',
                  }}>
                  <Icon name="log-out-outline" size={16} color={textMuted} />
                  <T style={{fontFamily: 'DMSansSemiBold', fontSize: 13.5, color: textMuted}}>Sign out</T>
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* Main Content Area */}
          <View style={{flex: 1, backgroundColor: bg}}>
            {/* Floating Frosted HUD Header (hidden on `/` where Home renders its own clean Horizon Monolith header) */}
            {pathname === '/' ? null : (
            <View
              style={{
                position: bleed ? 'absolute' : 'relative',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 30,
                paddingTop: Math.max(insets.top, 10) + (wide ? 6 : 2),
                paddingBottom: 10,
                paddingHorizontal: wide ? 28 : 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                backgroundColor: bleed ? 'transparent' : bg,
              }}>
              <View
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingLeft: isOrderDetail || pathname === '/tuckshop' || pathname === '/merchant' ? 4 : 14,
                    paddingRight: 14,
                    paddingVertical: isOrderDetail || pathname === '/tuckshop' || pathname === '/merchant' ? 2 : 7,
                    borderRadius: 999,
                    backgroundColor: hudBg,
                    borderWidth: 1,
                    borderColor: hudBorder,
                    maxWidth: '72%',
                  },
                  glassStyle,
                ]}>
                {isOrderDetail || pathname === '/tuckshop' || pathname === '/merchant' ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    onPress={() => {
                      if (router.canGoBack()) router.back();
                      else go('/');
                    }}
                    style={{width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'}}>
                    <Icon name="chevron-back" size={18} color={textInk} />
                  </Pressable>
                ) : (
                  <View style={{width: 7, height: 7, borderRadius: 4, backgroundColor: activeCount > 0 ? accent : isDusk ? DUSK.emerald : C.teal}} />
                )}
                <T
                  style={{fontFamily: 'ManropeBold', fontSize: 14.5, lineHeight: 18, color: textInk, letterSpacing: -0.2}}
                  numberOfLines={1}>
                  {routeTitle}
                </T>
              </View>

              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                {!wide ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open my profile"
                    onPress={() => go('/profile')}
                    style={[
                      {
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: hudBg,
                        borderWidth: 1,
                        borderColor: hudBorder,
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                      glassStyle,
                    ]}>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 12.5, color: textInk}}>{initials || 'S'}</T>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open my profile"
                    onPress={() => go('/profile')}
                    style={[
                      {
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: hudBg,
                        borderWidth: 1,
                        borderColor: hudBorder,
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                      glassStyle,
                    ]}>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 12.5, color: textInk}}>{initials || 'S'}</T>
                  </Pressable>
                )}
              </View>
            </View>
            )}

            <Animated.ScrollView
              ref={scrollRef}
              style={{flex: 1, backgroundColor: bg}}
              contentContainerStyle={{
                paddingTop: bleed ? 0 : 6,
                paddingBottom: (showMobileDock ? 102 : 28) + insets.bottom,
                paddingHorizontal: bleed ? 0 : wide ? 28 : 16,
                flexGrow: 1,
              }}
              scrollEventThrottle={16}
              onScroll={Animated.event([{nativeEvent: {contentOffset: {y: scrollY}}}], {useNativeDriver: NATIVE_DRIVER})}>
              <View style={{width: '100%', maxWidth: bleed ? undefined : 920, alignSelf: 'center', flex: 1}}>
                <Slot />
              </View>
            </Animated.ScrollView>

            {/* Minimal Floating Glass Mobile Bottom Pill (hidden on detail/checkout routes!) */}
            {showMobileDock ? (
              <View
                pointerEvents="box-none"
                style={{
                  position: 'absolute',
                  left: 20,
                  right: 20,
                  bottom: Math.max(insets.bottom, 14),
                  alignItems: 'center',
                  zIndex: 40,
                }}>
                <View
                  style={[
                    {
                      width: '100%',
                      maxWidth: 380,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-around',
                      paddingVertical: 8,
                      paddingHorizontal: 10,
                      borderRadius: 999,
                      backgroundColor: '#0B0C0EF0',
                      borderWidth: 1,
                      borderColor: '#D4943A40',
                    },
                    glassStyle,
                  ]}>
                  {links.map(link => {
                    const active =
                      link.path === '/'
                        ? pathname === '/'
                        : link.path === '/deliveries'
                          ? pathname === '/deliveries'
                          : pathname === '/help' || pathname === '/history';
                    return (
                      <Pressable
                        key={link.path}
                        accessibilityRole="link"
                        accessibilityLabel={link.label}
                        accessibilityState={{selected: active}}
                        onPress={() => go(link.path)}
                        style={{
                          flex: 1,
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingVertical: 6,
                          borderRadius: 999,
                          minHeight: 44,
                          backgroundColor: active ? '#D4943A' : 'transparent',
                          gap: 2,
                        }}>
                        <MaterialCommunityIcons
                          name={link.icon}
                          size={20}
                          color={active ? '#0B0C0E' : '#B8C0CE'}
                        />
                        <T
                          style={{
                            fontFamily: active ? 'DMSansBold' : 'DMSansMedium',
                            fontSize: 10.5,
                            lineHeight: 13,
                            color: active ? '#0B0C0E' : '#B8C0CE',
                          }}
                          numberOfLines={1}>
                          {link.label === 'Active Orders' ? 'Orders' : link.label === 'Help & History' ? 'Help' : 'Home'}
                        </T>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollYContext.Provider>
    </FullBleedSetterContext.Provider>
  );
}
