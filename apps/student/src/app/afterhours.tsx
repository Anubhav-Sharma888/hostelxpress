import React, {useCallback, useEffect, useState} from 'react';
import {router} from 'expo-router';
import {Image, StyleSheet, Text, useWindowDimensions, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {NIGHT, NightCard, NightHeading, NightLabel, NightPill} from '../components/tuckshop/theme';
import {formatAmount, HM} from '../model';
import {getMerchants, PilotMerchant, PilotSchedule} from '../pilot';
import {useApp} from '../state';
import {hostelName} from '../campus';
import {Button, ErrorNotice, Icon, Loading, Mono, PageTitle, T} from '../ui';

const merchantPhotos = {
  hot_food: require('../../assets/stitch/wraps.jpg'),
  tuck_shop: require('../../assets/stitch/essentials.jpg'),
};

export default function AfterHours() {
  const {session, signOut} = useApp();
  const {width} = useWindowDimensions();
  // Preview sessions carry no credential field; an empty token keeps the
  // schedule/merchant effects from attempting any backend call.
  const token = session && session.mode !== 'qa-preview' ? session.access_token : '';
  const [schedule, setSchedule] = useState<PilotSchedule | null>(null);
  const [merchants, setMerchants] = useState<PilotMerchant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    getMerchants(token)
      .then(payload => {
        if (!alive) return;
        setSchedule(payload.schedule);
        setMerchants(payload.merchants);
        setError(null);
      })
      .catch((err: Error) => {
        if (alive) setError(err.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [token]);

  const reload = useCallback(() => {
    setLoading(true);
    getMerchants(token)
      .then(payload => {
        setSchedule(payload.schedule);
        setMerchants(payload.merchants);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (!session) {
    return (
      <NightCard>
        <T style={{color: NIGHT.ink}}>Sign in to browse the After Hours pilot.</T>
      </NightCard>
    );
  }
  if (session.mode === 'qa-preview') {
    return (
      <NightCard style={{padding: 22, gap: 14}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <TelemetryOrb status="stale" size={32} />
          <T style={{fontFamily: 'SpaceGroteskBold', fontSize: 17, flex: 1, color: NIGHT.ink}}>
            QA Preview · After Hours unavailable
          </T>
        </View>
        <T style={{fontSize: 13.5, color: NIGHT.muted, lineHeight: 20}}>
          Merchant windows and departures come from the backend, which the offline QA preview does not reach. Exit preview and sign in to browse live After Hours data.
        </T>
        <View style={{gap: 10, paddingTop: 4}}>
          <Button
            variant="brass"
            icon="log-out-outline"
            onPress={() => {
              signOut();
              router.replace('/sign-in');
            }}
          >
            Exit preview &amp; sign in
          </Button>
          <Button
            variant="secondary"
            icon="arrow-back-outline"
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
          >
            Back to Home
          </Button>
        </View>
      </NightCard>
    );
  }
  if (loading && !schedule) return <Loading label="Checking tonight's windows…" />;

  return (
    <View style={{gap: 20}}>
      <PageTitle
        light
        eyebrow="AFTER HOURS · CAMPUS DELIVERY"
        title="Midnight cravings."
        description="Good food. Late essentials. A little closer to your door."
      />
      {error && <ErrorNotice message={error} retry={reload} />}

      {/* Horizon Monolith Night-Store Hero */}
      <View
        style={{
          width: '100%',
          height: 228,
          borderRadius: 28,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: NIGHT.hairlineStrong,
          backgroundColor: NIGHT.basalt,
          position: 'relative',
        }}
      >
        <Image
          source={require('../../assets/rover-dusk/dusk-rover-hero.jpg')}
          style={{width: '100%', height: '100%'}}
          resizeMode="cover"
        />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="monolithHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.38" stopColor={NIGHT.basalt} stopOpacity="0" />
              <Stop offset="0.75" stopColor={NIGHT.basalt} stopOpacity="0.68" />
              <Stop offset="1" stopColor={NIGHT.basalt} stopOpacity="0.95" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#monolithHeroFade)" />
        </Svg>
        <View style={{position: 'absolute', left: 18, right: 64, bottom: 16, gap: 2}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.4, color: NIGHT.brassBright}}>
            AFTER HOURS · CAMPUS ROVER
          </T>
          <T style={{fontFamily: 'ManropeBold', fontSize: 21, color: NIGHT.ink}}>
            Night rover on standby
          </T>
        </View>
        <View style={{position: 'absolute', right: 14, top: 18, bottom: 18, justifyContent: 'space-between', alignItems: 'flex-end'}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, color: NIGHT.brassBright}}>01 Hot</T>
          <T style={{fontFamily: 'DMSansSemiBold', fontSize: 10, color: NIGHT.inkSoft}}>02 Tuck</T>
          <T style={{fontFamily: 'DMSansSemiBold', fontSize: 10, color: NIGHT.inkSoft}}>03 Live</T>
        </View>
      </View>

      {schedule && (
        <SurfaceGradient
          from={NIGHT.surface}
          to={NIGHT.basalt}
          radialAccent={schedule.open ? NIGHT.jade : NIGHT.brass}
          radialOpacity={0.16}
          borderRadius={22}
          style={{
            borderWidth: 1,
            borderColor: NIGHT.hairlineStrong,
            padding: 22,
            gap: 18,
          }}
        >
          <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
            <TelemetryOrb
              status={schedule.open ? 'fresh' : 'idle'}
              size={48}
              accentColor={schedule.open ? NIGHT.jade : NIGHT.amber}
            />
            <View style={{flex: 1, minWidth: 0, gap: 4}}>
              <NightLabel>THE AFTER HOURS WINDOW</NightLabel>
              <NightHeading style={{fontSize: 24, lineHeight: 30}}>
                {schedule.open ? 'Your night. Delivered.' : "We'll catch you tonight."}
              </NightHeading>
            </View>
          </View>

          <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10}}>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 999,
                backgroundColor: schedule.open ? NIGHT.jadeBg : NIGHT.surfaceDeep,
                borderWidth: 1,
                borderColor: schedule.open ? NIGHT.jadeBorder : NIGHT.hairlineStrong,
                flexDirection: 'row',
                gap: 6,
                alignItems: 'center',
              }}
            >
              <Icon
                name={schedule.open ? 'checkmark-circle-outline' : 'time-outline'}
                size={15}
                color={schedule.open ? NIGHT.jadeSoft : NIGHT.inkSoft}
              />
              <T
                style={{
                  fontFamily: 'DMSansBold',
                  fontSize: 12,
                  color: schedule.open ? NIGHT.jadeSoft : NIGHT.inkSoft,
                }}
              >
                {schedule.open ? 'After Hours window is open' : 'After Hours window is closed'}
              </T>
            </View>
            <Mono style={{fontSize: 11, color: NIGHT.muted}}>
              {schedule.start_local.slice(0, 5)}–{schedule.end_local.slice(0, 5)} · {schedule.timezone}
            </Mono>
          </View>

          <T style={{fontSize: 13, lineHeight: 20, color: NIGHT.inkSoft}}>
            Campus kitchens and tuck-shop essentials, delivered in reserved rover compartments. Availability follows each merchant’s departure window.
          </T>

          <View style={{flexDirection: 'row', gap: 12}}>
            {[
              {
                label: 'TUCK SHOP DELIVERY',
                fee: schedule.tuck_fee_paise,
                icon: 'basket-outline' as const,
                accent: NIGHT.jadeSoft,
              },
              {
                label: 'HOT FOOD DELIVERY',
                fee: schedule.hot_food_fee_paise,
                icon: 'flame-outline' as const,
                accent: NIGHT.brassBright,
              },
            ].map(item => (
              <View
                key={item.label}
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: NIGHT.surfaceDeep,
                  borderWidth: 1,
                  borderColor: NIGHT.hairline,
                  borderRadius: 14,
                  padding: 14,
                  gap: 6,
                }}
              >
                <Icon name={item.icon} size={18} color={item.accent} />
                <Mono style={{fontSize: 24, lineHeight: 31, color: NIGHT.ink, fontWeight: '700'}}>
                  {formatAmount(item.fee)}
                </Mono>
                <NightLabel style={{fontSize: 9, letterSpacing: 1.1}}>{item.label}</NightLabel>
              </View>
            ))}
          </View>
        </SurfaceGradient>
      )}

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        <NightPill icon="fast-food-outline" tone="brass">Hot food delivery</NightPill>
        <NightPill icon="basket-outline" tone="stone">Tuck shop essentials</NightPill>
        <NightPill icon="lock-closed-outline" tone="jade">Secure compartments</NightPill>
      </View>

      <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12}}>
        <View style={{flex: 1, minWidth: 0}}>
          <NightHeading style={{fontSize: 22, lineHeight: 28}}>Find your next favourite.</NightHeading>
          <T style={{fontSize: 12, color: NIGHT.muted, marginTop: 3}}>
            Campus merchants and their next departures
          </T>
        </View>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: NIGHT.surfaceRaised,
            borderWidth: 1,
            borderColor: NIGHT.hairline,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="restaurant-outline" color={NIGHT.brassBright} size={20} />
        </View>
      </View>

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        {merchants.map(merchant => {
          const next = merchant.departures.find(w => w.remaining > 0) || merchant.departures[0];
          const full = Boolean(next && next.remaining === 0);
          const closed = merchant.kind === 'hot_food' && !schedule?.open;
          const capacityPct = next && next.capacity > 0 ? Math.min(100, Math.round((next.remaining / next.capacity) * 100)) : 0;
          const ctaLabel = closed ? 'Hot food opens after hours' : full ? 'Window full' : 'Browse and order';

          return (
            <NightCard
              key={merchant.merchant_id}
              style={{
                width: width >= 900 ? '48%' : '100%',
                padding: 0,
                overflow: 'hidden',
                borderColor: closed || full ? NIGHT.hairline : NIGHT.hairlineStrong,
              }}
            >
              <View style={{padding: 18, flexDirection: 'row', gap: 14, alignItems: 'center'}}>
                <Image
                  source={merchantPhotos[merchant.kind]}
                  accessibilityLabel="Illustrative merchant photo"
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: NIGHT.hairlineStrong,
                  }}
                />
                <View style={{flex: 1, minWidth: 0, gap: 5}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap'}}>
                    <NightLabel style={{color: merchant.kind === 'hot_food' ? NIGHT.brassBright : NIGHT.jadeSoft}}>
                      {merchant.kind === 'hot_food' ? 'HOT KITCHEN' : 'TUCK SHOP'}
                    </NightLabel>
                  </View>
                  <T style={{fontFamily: 'ManropeBold', fontSize: 18, lineHeight: 24, color: NIGHT.ink}}>
                    {merchant.name}
                  </T>
                  <T style={{fontSize: 12, lineHeight: 17, color: NIGHT.muted}}>
                    {merchant.kind === 'hot_food'
                      ? 'Warm bites for your late-night plans.'
                      : 'Snacks, study fuel and everyday essentials.'}
                  </T>
                  <Mono style={{fontSize: 11, color: NIGHT.muted}}>
                    Serving {hostelName(merchant.hostel_block)}
                  </Mono>
                </View>
              </View>

              <View
                style={{
                  marginHorizontal: 18,
                  paddingHorizontal: 13,
                  paddingVertical: 11,
                  borderRadius: 12,
                  backgroundColor: NIGHT.surfaceDeep,
                  borderWidth: 1,
                  borderColor: NIGHT.hairline,
                  gap: 8,
                }}
              >
                <View style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}>
                  <Icon name="time-outline" size={15} color={NIGHT.brassBright} />
                  <T style={{fontSize: 12, flex: 1, color: NIGHT.inkSoft}}>
                    {next
                      ? 'Next departure ' + next.window_start.slice(11, 16) + '–' + next.window_end.slice(11, 16)
                      : 'No departure scheduled'}
                  </T>
                </View>
                {next && (
                  <View style={{gap: 6}}>
                    <View
                      style={{
                        height: 4,
                        borderRadius: 2,
                        backgroundColor: NIGHT.surfaceRaised,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: 4,
                          width: `${capacityPct}%`,
                          borderRadius: 2,
                          backgroundColor: full ? NIGHT.vermilion : NIGHT.jade,
                        }}
                      />
                    </View>
                    <Mono style={{fontSize: 11, color: full ? NIGHT.vermilionSoft : NIGHT.ink}}>
                      {next.remaining}/{next.capacity} compartments left
                    </Mono>
                  </View>
                )}
              </View>

              <View style={{padding: 18, gap: 12}}>
                {merchant.insulated_bay && (
                  <NightPill tone="jade" icon="albums-outline">
                    {merchant.insulated_bay + ' · Insulated'}
                  </NightPill>
                )}
                {merchant.kind === 'hot_food' ? (
                  <Button
                    variant="brass"
                    icon="flame-outline"
                    disabled={!next || full || closed}
                    onPress={() =>
                      router.push({
                        pathname: '/tuckshop' as never,
                        params: {merchant_id: merchant.merchant_id},
                      })
                    }
                  >
                    {ctaLabel}
                  </Button>
                ) : (
                  <Button
                    variant="brass"
                    icon="basket-outline"
                    disabled={!next || full || closed}
                    style={{backgroundColor: HM.voltJade, borderColor: HM.voltJade}}
                    onPress={() =>
                      router.push({
                        pathname: '/tuckshop' as never,
                        params: {merchant_id: merchant.merchant_id},
                      })
                    }
                  >
                    <Text
                      style={{
                        fontFamily: 'DMSansBold',
                        fontSize: 15,
                        lineHeight: 20,
                        color: NIGHT.brassInk,
                        letterSpacing: -0.1,
                      }}
                    >
                      {ctaLabel}
                    </Text>
                  </Button>
                )}
              </View>
            </NightCard>
          );
        })}
      </View>

      {!merchants.length && (
        <NightCard style={{alignItems: 'center', gap: 10, padding: 30}}>
          <Icon name="storefront-outline" size={32} color={NIGHT.muted} />
          <NightHeading style={{fontSize: 20}}>The counters are quiet.</NightHeading>
          <T style={{color: NIGHT.muted, textAlign: 'center'}}>
            Merchants will appear here when the campus pilot is configured.
          </T>
        </NightCard>
      )}

      <NightCard style={{backgroundColor: NIGHT.surfaceRaised, borderColor: NIGHT.hairline, padding: 20, gap: 14}}>
        <View style={{flexDirection: 'row', gap: 12, alignItems: 'center'}}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              backgroundColor: NIGHT.surfaceDeep,
              borderWidth: 1,
              borderColor: NIGHT.hairline,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="cube-outline" size={21} color={NIGHT.ink} />
          </View>
          <View style={{flex: 1, minWidth: 0, gap: 2}}>
            <NightLabel>Gate 2 parcels</NightLabel>
            <T style={{fontSize: 13, color: NIGHT.inkSoft}}>
              Your existing delivery is always one tap away.
            </T>
          </View>
        </View>
        <Button variant="secondary" icon="navigate-outline" onPress={() => router.push('/deliveries')}>
          Parcel tracking
        </Button>
      </NightCard>

      <NightCard style={{padding: 20, gap: 12}}>
        <NightLabel>BEHIND THE COUNTER</NightLabel>
        <T style={{fontFamily: 'ManropeBold', fontSize: 18, color: NIGHT.ink}}>Merchant staff?</T>
        <T style={{fontSize: 12, lineHeight: 19, color: NIGHT.muted}}>
          Manage incoming orders and loading from your merchant queue.
        </T>
        <Button
          variant="secondary"
          icon="storefront-outline"
          onPress={() => router.push('/merchant' as never)}
        >
          Open merchant queue
        </Button>
      </NightCard>

      <Mono style={{fontSize: 10, color: NIGHT.muted, textAlign: 'center'}}>
        Merchant photos are illustrative. Menus, fees and availability come from the server.
      </Mono>
    </View>
  );
}
