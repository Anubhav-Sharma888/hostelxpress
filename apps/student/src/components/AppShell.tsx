import React, {ComponentProps, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, Platform, Pressable, ScrollView, useWindowDimensions, View, ViewStyle} from 'react-native';
import {router, Slot, usePathname} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {COLORS as C, isActive} from '../model';
import {useApp} from '../state';
import {Icon, T} from '../ui';

const NATIVE_DRIVER = Platform.OS !== 'web';
const MONO_FONT = Platform.select({ios: 'Menlo', android: 'monospace', default: 'monospace'});
const WEB_BLUR_16: ViewStyle = Platform.OS === 'web'
  ? ({backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)'} as unknown as ViewStyle)
  : {};
const WEB_BLUR_18: ViewStyle = Platform.OS === 'web'
  ? ({backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)'} as unknown as ViewStyle)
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
  light = true,
  small = false,
  subtitle = 'Gate 2 Campus Hub',
  status = 'online',
}: {
  light?: boolean;
  small?: boolean;
  subtitle?: string;
  status?: 'online' | 'offline' | 'preview';
}) {
  const dotColor = status === 'offline' ? C.danger : status === 'preview' ? C.amber : C.teal;
  const dotGlow = status === 'offline' ? '#EF444444' : status === 'preview' ? '#F59E0B44' : C.glowEmerald;
  const titleColor = light ? C.ink : C.ink;
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1}}>
      <View
        style={{
          width: small ? 34 : 38,
          height: small ? 34 : 38,
          borderRadius: 11,
          backgroundColor: C.surfaceRaised,
          borderWidth: 1,
          borderColor: C.hairline,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: C.orange,
          shadowOffset: {width: 0, height: 0},
          shadowOpacity: 0.22,
          shadowRadius: 8,
        }}>
        <Icon name="cube-outline" color={C.orange} size={small ? 18 : 20} />
      </View>
      <View style={{flexShrink: 1}}>
        <T style={{fontFamily: 'ManropeBold', fontSize: small ? 15 : 18, lineHeight: 20, letterSpacing: -0.5, color: titleColor}}>
          HostelXpress
        </T>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2}}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: dotGlow,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <View style={{width: 5, height: 5, borderRadius: 2.5, backgroundColor: dotColor}} />
          </View>
          <T
            numberOfLines={1}
            style={{
              fontFamily: MONO_FONT,
              fontSize: 10,
              lineHeight: 13,
              letterSpacing: 0.4,
              color: C.muted,
            }}>
            {subtitle}
          </T>
        </View>
      </View>
    </View>
  );
}

export function AppShell({fullBleedHero}: {fullBleedHero?: boolean} = {}) {
  const {width} = useWindowDimensions();
  const desktop = width >= 1000;
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [scrollY] = useState(() => new Animated.Value(0));
  const [routeFullBleed, setRouteFullBleed] = useState(false);

  const isFullBleed = typeof fullBleedHero === 'boolean' ? fullBleedHero : routeFullBleed;

  useEffect(() => {
    scrollRef.current?.scrollTo?.({y: 0, animated: false});
    scrollY.setValue(0);
  }, [path, scrollY]);

  const {session, user, signOut, orders, error} = useApp();
  useEffect(() => {
    if (!session && path !== '/sign-in') router.replace('/sign-in');
    if (session && path === '/sign-in') router.replace('/');
  }, [session, path]);

  const onScroll = useMemo(
    () =>
      Animated.event([{nativeEvent: {contentOffset: {y: scrollY}}}], {
        useNativeDriver: NATIVE_DRIVER,
      }),
    [scrollY],
  );

  if (path === '/sign-in' || !session) {
    return (
      <View style={{flex: 1, backgroundColor: C.canvas}}>
        <Slot />
      </View>
    );
  }

  const segments = path.split('/').filter(Boolean);
  const shownOrder =
    segments[0] === 'order' && segments[1]
      ? orders.find(item => item.id === decodeURIComponent(segments[1]))
      : undefined;
  const handover = !!shownOrder && ['Arrived', 'Paid', 'Completed'].includes(shownOrder.status);
  const orderTitle =
    session.mode === 'real' && shownOrder?.is_demo
      ? 'Test booking'
      : handover
        ? 'Locker Pin Pickup'
        : 'Rover Live Tracking';
  const historyOrder = !!shownOrder && !isActive(shownOrder);
  const activeCount = orders.filter(isActive).length;
  const telemetryStatus: 'online' | 'offline' | 'preview' = error
    ? 'offline'
    : session.mode === 'qa-preview'
      ? 'preview'
      : 'online';
  const ledColor =
    telemetryStatus === 'offline' ? C.danger : telemetryStatus === 'preview' ? C.amber : C.teal;
  const ledGlow =
    telemetryStatus === 'offline' ? '#EF444444' : telemetryStatus === 'preview' ? '#F59E0B44' : C.glowEmerald;
  const telemetryLabel =
    telemetryStatus === 'offline'
      ? 'LINK DEGRADED'
      : telemetryStatus === 'preview'
        ? 'QA PREVIEW'
        : activeCount > 0
          ? `${activeCount} ACTIVE MISSION${activeCount > 1 ? 'S' : ''}`
          : 'GATE 2 · STANDBY';

  const selected = (target: string) => {
    if (target === '/deliveries') return path === '/deliveries' || (segments[0] === 'order' && !historyOrder);
    if (target === '/help') return path === '/help' || path === '/history' || historyOrder;
    return path === '/';
  };

  function navigate(target: (typeof links)[number]['path']) {
    if (target === '/deliveries') {
      const order = orders.find(isActive);
      if (order) router.push({pathname: '/order/[id]', params: {id: order.id}});
      else router.push({pathname: '/deliveries', params: {view: 'active'}});
    } else {
      router.push(target);
    }
  }

  const hudTopBar = (
    <View
      style={[
        {
          minHeight: (desktop ? 62 : 60) + (desktop ? 0 : insets.top),
          paddingTop: desktop ? 0 : insets.top,
          paddingHorizontal: desktop ? 24 : 16,
          backgroundColor: C.hudBg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          borderBottomWidth: 1,
          borderBottomColor: '#2A303B',
          zIndex: 30,
        },
        isFullBleed && !desktop ? {position: 'absolute', top: 0, left: 0, right: 0} : null,
        WEB_BLUR_16,
      ]}>
      {segments[0] === 'order' ? (
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1}}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={historyOrder ? 'Back to delivery history' : 'Back to active orders'}
            onPress={() => router.push(historyOrder ? '/history' : {pathname: '/deliveries', params: {view: 'active'}})}
            style={({pressed}) => ({
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: C.surfaceRaised,
              borderWidth: 1,
              borderColor: C.hairline,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.8 : 1,
            })}>
            <Icon name="arrow-back-outline" size={19} color={C.ink} />
          </Pressable>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1}}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: ledGlow,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{width: 5, height: 5, borderRadius: 2.5, backgroundColor: ledColor}} />
            </View>
            <T
              numberOfLines={1}
              style={{fontFamily: 'ManropeBold', fontSize: 17, lineHeight: 22, letterSpacing: -0.4, color: C.ink}}>
              {orderTitle}
            </T>
          </View>
        </View>
      ) : desktop ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: C.surfaceDeep,
            borderWidth: 1,
            borderColor: C.line,
          }}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: ledGlow,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <View style={{width: 5, height: 5, borderRadius: 2.5, backgroundColor: ledColor}} />
          </View>
          <T
            style={{
              fontFamily: MONO_FONT,
              fontSize: 11,
              letterSpacing: 0.9,
              color: C.ink,
              fontVariant: ['tabular-nums'],
            }}>
            {telemetryLabel}
          </T>
        </View>
      ) : (
        <Wordmark small status={telemetryStatus} />
      )}

      <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications and alerts"
          onPress={() => router.push('/deliveries')}
          style={({pressed}) => ({
            minWidth: 42,
            minHeight: 42,
            borderRadius: 21,
            backgroundColor: C.surfaceRaised,
            borderWidth: 1,
            borderColor: C.line,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
          })}>
          <Icon name="notifications-outline" color={C.ink} size={19} />
          {activeCount > 0 && (
            <View
              style={{
                position: 'absolute',
                top: 9,
                right: 10,
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: C.orange,
              }}
            />
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open my profile"
          onPress={() => router.push('/profile')}
          style={({pressed}) => ({
            minWidth: 42,
            minHeight: 42,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.82 : 1,
          })}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: C.surfaceRaised,
              borderWidth: 1.5,
              borderColor: path === '/profile' ? C.orange : C.hairline,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <T style={{color: C.ink, fontSize: 12, fontFamily: 'DMSansBold'}}>
              {user?.name.slice(0, 1).toUpperCase() || 'S'}
            </T>
          </View>
        </Pressable>
      </View>
    </View>
  );

  const mainViewport = (
    <View style={{flex: 1, minWidth: 0, backgroundColor: C.canvas}}>
      {hudTopBar}
      <ScrollYContext.Provider value={scrollY}>
        <FullBleedSetterContext.Provider value={setRouteFullBleed}>
          <Animated.ScrollView
            ref={scrollRef}
            style={{flex: 1, backgroundColor: C.canvas}}
            scrollEventThrottle={16}
            onScroll={onScroll}
            contentContainerStyle={{
              paddingHorizontal: isFullBleed ? 0 : desktop ? 28 : 16,
              paddingTop: isFullBleed ? 0 : 18,
              paddingBottom: desktop ? 40 : 114 + insets.bottom,
              alignItems: 'center',
              flexGrow: 1,
            }}
            keyboardShouldPersistTaps="handled">
            <View
              style={{
                width: '100%',
                maxWidth: isFullBleed ? (desktop ? 1040 : undefined) : desktop ? 940 : 640,
              }}>
              <Slot />
            </View>
          </Animated.ScrollView>
        </FullBleedSetterContext.Provider>
      </ScrollYContext.Provider>

      {!desktop && (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: Math.max(insets.bottom, 10) + 8,
            alignItems: 'center',
            zIndex: 40,
          }}>
          <View
            style={[
              {
                width: '100%',
                maxWidth: 420,
                borderRadius: 28,
                backgroundColor: '#111419F2',
                borderWidth: 1,
                borderColor: '#2E3542',
                paddingHorizontal: 8,
                paddingVertical: 6,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                shadowColor: '#000000',
                shadowOffset: {width: 0, height: 12},
                shadowOpacity: 0.5,
                shadowRadius: 24,
                elevation: 12,
              },
              WEB_BLUR_18,
            ]}>
            {links.map(item => {
              const isSel = selected(item.path);
              return (
                <Pressable
                  key={item.path}
                  accessibilityRole="link"
                  accessibilityLabel={item.label}
                  accessibilityState={{selected: isSel}}
                  onPress={() => navigate(item.path)}
                  style={({pressed}) => ({
                    flex: 1,
                    minHeight: 54,
                    borderRadius: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    backgroundColor: isSel ? C.surfaceRaised : 'transparent',
                    borderWidth: 1,
                    borderColor: isSel ? '#2A303B' : 'transparent',
                    opacity: pressed ? 0.85 : 1,
                  })}>
                  <MaterialCommunityIcons
                    name={item.icon}
                    color={isSel ? C.ink : C.muted}
                    size={21}
                  />
                  <T
                    numberOfLines={1}
                    style={{
                      fontSize: 10,
                      lineHeight: 13,
                      color: isSel ? C.ink : C.muted,
                      fontFamily: isSel ? 'DMSansBold' : 'DMSansMedium',
                    }}>
                    {item.label}
                  </T>
                  <View
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: 2.5,
                      backgroundColor: isSel ? C.orange : 'transparent',
                      shadowColor: C.orange,
                      shadowOffset: {width: 0, height: 0},
                      shadowOpacity: isSel ? 0.9 : 0,
                      shadowRadius: 4,
                    }}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );

  if (desktop) {
    return (
      <View style={{flex: 1, flexDirection: 'row', backgroundColor: C.canvas}}>
        <View
          style={{
            width: 248,
            backgroundColor: C.surfaceDeep,
            borderRightWidth: 1,
            borderRightColor: C.line,
            paddingTop: Math.max(insets.top, 20),
            paddingBottom: Math.max(insets.bottom, 18),
            paddingHorizontal: 14,
            justifyContent: 'space-between',
          }}>
          <View style={{gap: 22}}>
            <View style={{paddingHorizontal: 6}}>
              <Wordmark status={telemetryStatus} />
            </View>
            <View style={{height: 1, backgroundColor: C.line}} />
            <View style={{gap: 6}}>
              <T
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: 10,
                  letterSpacing: 1.4,
                  color: C.muted,
                  paddingHorizontal: 10,
                  marginBottom: 4,
                }}>
                COCKPIT NAV
              </T>
              {links.map(item => {
                const isSel = selected(item.path);
                return (
                  <Pressable
                    key={item.path}
                    accessibilityRole="link"
                    accessibilityLabel={item.label}
                    accessibilityState={{selected: isSel}}
                    onPress={() => navigate(item.path)}
                    style={({pressed}) => ({
                      minHeight: 46,
                      paddingHorizontal: 12,
                      borderRadius: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 11,
                      backgroundColor: isSel ? C.surfaceRaised : 'transparent',
                      borderWidth: 1,
                      borderColor: isSel ? C.hairline : 'transparent',
                      opacity: pressed ? 0.85 : 1,
                    })}>
                    <View
                      style={{
                        width: 3,
                        height: 18,
                        borderRadius: 2,
                        backgroundColor: isSel ? C.orange : 'transparent',
                      }}
                    />
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={19}
                      color={isSel ? C.ink : C.muted}
                    />
                    <T
                      style={{
                        flex: 1,
                        fontFamily: isSel ? 'DMSansBold' : 'DMSansMedium',
                        fontSize: 13,
                        color: isSel ? C.ink : C.muted,
                      }}>
                      {item.label}
                    </T>
                    {isSel && (
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: C.orange,
                        }}
                      />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{gap: 10}}>
            <View
              style={{
                padding: 12,
                borderRadius: 14,
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                gap: 6,
              }}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 7}}>
                <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: ledColor}} />
                <T style={{fontFamily: MONO_FONT, fontSize: 10, letterSpacing: 0.9, color: C.ink}}>
                  {telemetryLabel}
                </T>
              </View>
              <T style={{fontSize: 11, lineHeight: 15, color: C.muted}}>
                Autonomous Campus Delivery
              </T>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              onPress={signOut}
              style={({pressed}) => ({
                minHeight: 44,
                paddingHorizontal: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: C.line,
                backgroundColor: C.surface,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                opacity: pressed ? 0.8 : 1,
              })}>
              <Icon name="log-out-outline" size={16} color={C.muted} />
              <T style={{fontSize: 12, fontFamily: 'DMSansBold', color: C.ink}}>Sign out</T>
            </Pressable>
          </View>
        </View>
        {mainViewport}
      </View>
    );
  }

  return mainViewport;
}
