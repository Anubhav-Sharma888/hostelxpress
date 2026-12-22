import React, {useCallback, useEffect, useState} from 'react';
import {router} from 'expo-router';
import {Image, StyleSheet, useWindowDimensions, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {formatAmount} from '../model';
import {getMerchants, PilotMerchant, PilotSchedule} from '../pilot';
import {useApp} from '../state';
import {hostelName} from '../campus';
import {Button, Card as CeramicCard, ErrorNotice, Heading as CeramicHeading, Icon, Label as CeramicLabel, Loading, Mono, PageTitle, Pill, T} from '../ui';

const merchantPhotos = {
  hot_food: require('../../assets/stitch/wraps.jpg'),
  tuck_shop: require('../../assets/stitch/essentials.jpg'),
};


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

export default function AfterHours() {
  const {session} = useApp();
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
      <Card>
        <T>Sign in to browse the After Hours pilot.</T>
      </Card>
    );
  }
  if (session.mode === 'qa-preview') {
    return (
      <Card style={{padding: 22, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <TelemetryOrb status="stale" size={32} />
          <T style={{fontFamily: 'ManropeBold', fontSize: 16, flex: 1}}>
            QA Preview · After Hours unavailable
          </T>
        </View>
        <T style={{fontSize: 13, color: '#B5A69E', lineHeight: 20}}>
          Merchant windows and departures come from the backend, which the offline QA preview does not reach. Exit preview and sign in to browse live After Hours data.
        </T>
      </Card>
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
      {/* Concept B — Chromatic Dusk Glass Magazine Hero */}
      <View style={{width: '100%', height: 228, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: '#D8925C44', backgroundColor: '#19121B', position: 'relative'}}>
        <Image source={require('../../assets/rover-dusk/dusk-rover-hero.jpg')} style={{width: '100%', height: '100%'}} resizeMode="cover" />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="duskHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.38" stopColor="#120D13" stopOpacity="0" />
              <Stop offset="0.75" stopColor="#120D13" stopOpacity="0.68" />
              <Stop offset="1" stopColor="#120D13" stopOpacity="0.94" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#duskHeroFade)" />
        </Svg>
        <View style={{position: 'absolute', left: 18, right: 64, bottom: 16, gap: 2}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.4, color: '#F0B078'}}>CHROMATIC DUSK · AFTER HOURS</T>
          <T style={{fontFamily: 'ManropeBold', fontSize: 21, color: '#F7F3EE'}}>Night rover on standby</T>
        </View>
        <View style={{position: 'absolute', right: 14, top: 18, bottom: 18, justifyContent: 'space-between', alignItems: 'flex-end'}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, color: '#F0B078'}}>01 Hot</T>
          <T style={{fontFamily: 'DMSansSemiBold', fontSize: 10, color: '#D7C8BF'}}>02 Tuck</T>
          <T style={{fontFamily: 'DMSansSemiBold', fontSize: 10, color: '#D7C8BF'}}>03 Live</T>
        </View>
      </View>

      {schedule && (
        <SurfaceGradient
          from="#251A24"
          to="#120D13"
          radialAccent={schedule.open ? COCKPIT.emerald : COCKPIT.orange}
          radialOpacity={0.18}
          borderRadius={22}
          style={{
            borderWidth: 1,
            borderColor: COCKPIT.hairlineStrong,
            padding: 22,
            gap: 18,
          }}
        >
          <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
            <TelemetryOrb
              status={schedule.open ? 'fresh' : 'idle'}
              size={48}
              accentColor={schedule.open ? COCKPIT.emerald : COCKPIT.amber}
            />
            <View style={{flex: 1, minWidth: 0, gap: 4}}>
              <Label style={{color: COCKPIT.muted}}>THE AFTER HOURS WINDOW</Label>
              <Heading style={{fontSize: 24, lineHeight: 30, color: COCKPIT.ink}}>
                {schedule.open ? 'Your night. Delivered.' : "We'll catch you tonight."}
              </Heading>
            </View>
          </View>

          <View style={{flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10}}>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 999,
                backgroundColor: schedule.open ? '#10B9811F' : '#171B22',
                borderWidth: 1,
                borderColor: schedule.open ? '#10B98155' : COCKPIT.hairlineStrong,
                flexDirection: 'row',
                gap: 6,
                alignItems: 'center',
              }}
            >
              <Icon
                name={schedule.open ? 'checkmark-circle-outline' : 'time-outline'}
                size={15}
                color={schedule.open ? COCKPIT.emeraldSoft : COCKPIT.inkSoft}
              />
              <T
                style={{
                  fontFamily: 'DMSansBold',
                  fontSize: 12,
                  color: schedule.open ? COCKPIT.emeraldSoft : COCKPIT.inkSoft,
                }}
              >
                {schedule.open ? 'After Hours window is open' : 'After Hours window is closed'}
              </T>
            </View>
            <Mono style={{fontSize: 11, color: COCKPIT.muted}}>
              {schedule.start_local.slice(0, 5)}–{schedule.end_local.slice(0, 5)} · {schedule.timezone}
            </Mono>
          </View>

          <T style={{fontSize: 13, lineHeight: 20, color: COCKPIT.inkSoft}}>
            Campus kitchens and tuck-shop essentials, delivered in reserved rover compartments. Availability follows each merchant’s departure window.
          </T>

          <View style={{flexDirection: 'row', gap: 12}}>
            {[
              {
                label: 'TUCK SHOP DELIVERY',
                fee: schedule.tuck_fee_paise,
                icon: 'basket-outline' as const,
                accent: COCKPIT.emeraldSoft,
              },
              {
                label: 'HOT FOOD DELIVERY',
                fee: schedule.hot_food_fee_paise,
                icon: 'flame-outline' as const,
                accent: COCKPIT.orangeSoft,
              },
            ].map(item => (
              <View
                key={item.label}
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: COCKPIT.surfaceDeep,
                  borderWidth: 1,
                  borderColor: COCKPIT.hairline,
                  borderRadius: 14,
                  padding: 14,
                  gap: 6,
                }}
              >
                <Icon name={item.icon} color={item.accent} size={18} />
                <Mono style={{fontSize: 25, lineHeight: 31, color: COCKPIT.ink, fontWeight: '700'}}>
                  {formatAmount(item.fee)}
                </Mono>
                <Label style={{fontSize: 9, letterSpacing: 1.1}}>{item.label}</Label>
              </View>
            ))}
          </View>
        </SurfaceGradient>
      )}

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        <Pill icon="fast-food-outline" tone="orange">Hot food delivery</Pill>
        <Pill icon="basket-outline" tone="stone">Tuck shop essentials</Pill>
        <Pill icon="lock-closed-outline" tone="green">Secure compartments</Pill>
      </View>

      <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12}}>
        <View style={{flex: 1, minWidth: 0}}>
          <Heading style={{fontSize: 22, lineHeight: 28}}>Find your next favourite.</Heading>
          <T style={{fontSize: 12, color: '#B5A69E', marginTop: 3}}>
            Campus merchants and their next departures
          </T>
        </View>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: COCKPIT.surfaceRaised,
            borderWidth: 1,
            borderColor: COCKPIT.hairline,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="restaurant-outline" color={COCKPIT.orange} size={20} />
        </View>
      </View>

      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        {merchants.map(merchant => {
          const next = merchant.departures.find(w => w.remaining > 0) || merchant.departures[0];
          const full = Boolean(next && next.remaining === 0);
          const closed = merchant.kind === 'hot_food' && !schedule?.open;
          const capacityPct = next && next.capacity > 0 ? Math.min(100, Math.round((next.remaining / next.capacity) * 100)) : 0;

          return (
            <Card
              key={merchant.merchant_id}
              style={{
                width: width >= 900 ? '48%' : '100%',
                padding: 0,
                overflow: 'hidden',
                borderColor: closed || full ? COCKPIT.hairline : COCKPIT.hairlineStrong,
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
                    borderColor: COCKPIT.hairlineStrong,
                  }}
                />
                <View style={{flex: 1, minWidth: 0, gap: 5}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap'}}>
                    <Label style={{color: merchant.kind === 'hot_food' ? COCKPIT.orangeSoft : COCKPIT.emeraldSoft}}>
                      {merchant.kind === 'hot_food' ? 'HOT KITCHEN' : 'TUCK SHOP'}
                    </Label>
                  </View>
                  <T style={{fontFamily: 'ManropeBold', fontSize: 18, lineHeight: 24, color: COCKPIT.ink}}>
                    {merchant.name}
                  </T>
                  <T style={{fontSize: 12, lineHeight: 17, color: '#B5A69E'}}>
                    {merchant.kind === 'hot_food'
                      ? 'Warm bites for your late-night plans.'
                      : 'Snacks, study fuel and everyday essentials.'}
                  </T>
                  <Mono style={{fontSize: 11, color: COCKPIT.muted}}>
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
                  backgroundColor: COCKPIT.surfaceDeep,
                  borderWidth: 1,
                  borderColor: COCKPIT.hairline,
                  gap: 8,
                }}
              >
                <View style={{flexDirection: 'row', gap: 7, alignItems: 'center'}}>
                  <Icon name="time-outline" size={15} color={COCKPIT.orangeSoft} />
                  <T style={{fontSize: 12, flex: 1, color: COCKPIT.inkSoft}}>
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
                        backgroundColor: COCKPIT.surfaceRaised,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: 4,
                          width: `${capacityPct}%`,
                          borderRadius: 2,
                          backgroundColor: full ? COCKPIT.crimson : COCKPIT.emerald,
                        }}
                      />
                    </View>
                    <Mono style={{fontSize: 11, color: full ? COCKPIT.crimsonSoft : COCKPIT.ink}}>
                      {next.remaining}/{next.capacity} compartments left
                    </Mono>
                  </View>
                )}
              </View>

              <View style={{padding: 18, gap: 12}}>
                {merchant.insulated_bay && (
                  <Pill tone="green" icon="albums-outline">
                    {merchant.insulated_bay + ' · Insulated'}
                  </Pill>
                )}
                <Button
                  variant={merchant.kind === 'hot_food' ? 'copper' : 'emerald'}
                  icon={merchant.kind === 'hot_food' ? 'flame-outline' : 'basket-outline'}
                  disabled={!next || full || closed}
                  onPress={() =>
                    router.push({
                      pathname: '/tuckshop' as never,
                      params: {merchant_id: merchant.merchant_id},
                    })
                  }
                >
                  {closed ? 'Hot food opens after hours' : full ? 'Window full' : 'Browse and order'}
                </Button>
              </View>
            </Card>
          );
        })}
      </View>

      {!merchants.length && (
        <Card style={{alignItems: 'center', gap: 10, padding: 30}}>
          <Icon name="storefront-outline" size={32} color={COCKPIT.muted} />
          <Heading style={{fontSize: 20}}>The counters are quiet.</Heading>
          <T style={{color: '#B5A69E', textAlign: 'center'}}>
            Merchants will appear here when the campus pilot is configured.
          </T>
        </Card>
      )}

      <Card style={{backgroundColor: COCKPIT.surfaceRaised, borderColor: COCKPIT.hairline, padding: 20, gap: 14}}>
        <View style={{flexDirection: 'row', gap: 12, alignItems: 'center'}}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              backgroundColor: COCKPIT.surfaceDeep,
              borderWidth: 1,
              borderColor: COCKPIT.hairline,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="cube-outline" size={21} color={COCKPIT.ink} />
          </View>
          <View style={{flex: 1, minWidth: 0, gap: 2}}>
            <Label>Gate 2 parcels</Label>
            <T style={{fontSize: 13, color: COCKPIT.inkSoft}}>
              Your existing delivery is always one tap away.
            </T>
          </View>
        </View>
        <Button variant="secondary" icon="navigate-outline" onPress={() => router.push('/deliveries')}>
          Parcel tracking
        </Button>
      </Card>

      <Card style={{padding: 20, gap: 12}}>
        <Label>BEHIND THE COUNTER</Label>
        <T style={{fontFamily: 'ManropeBold', fontSize: 18, color: COCKPIT.ink}}>Merchant staff?</T>
        <T style={{fontSize: 12, lineHeight: 19, color: '#B5A69E'}}>
          Manage incoming orders and loading from your merchant queue.
        </T>
        <Button
          variant="secondary"
          icon="storefront-outline"
          onPress={() => router.push('/merchant' as never)}
        >
          Open merchant queue
        </Button>
      </Card>

      <Mono style={{fontSize: 10, color: '#B5A69E', textAlign: 'center'}}>
        Merchant photos are illustrative. Menus, fees and availability come from the server.
      </Mono>
    </View>
  );
}
