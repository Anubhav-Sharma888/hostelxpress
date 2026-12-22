import React, {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'expo-router';
import {Image, StyleSheet, TextInput, useWindowDimensions, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {formatAmount} from '../model';
import {getMerchantOrders, merchantAction, PilotOrder} from '../pilot';
import {Button, Card as CeramicCard, ErrorNotice, Heading as CeramicHeading, Icon, Label as CeramicLabel, Mono, PageTitle, Pill, T} from '../ui';

const ACTIONS: {
  action: 'accept' | 'reject' | 'ready' | 'request_rover' | 'confirm_loading';
  label: string;
  icon: string;
  show: (order: PilotOrder) => boolean;
}[] = [
  {action: 'accept', label: 'Accept', icon: 'checkmark-outline', show: order => order.status === 'Placed'},
  {
    action: 'reject',
    label: 'Reject',
    icon: 'close-outline',
    show: order => order.status === 'Placed' || order.status === 'Accepted',
  },
  {action: 'ready', label: 'Mark ready', icon: 'bag-check-outline', show: order => order.status === 'Accepted'},
  {
    action: 'request_rover',
    label: 'Request rover',
    icon: 'car-outline',
    show: order => order.status === 'Ready' && order.payment_status === 'SimPaid' && !order.rover_requested_at,
  },
  {
    action: 'confirm_loading',
    label: 'Confirm loaded',
    icon: 'archive-outline',
    show: order => order.status === 'Ready' && Boolean(order.rover_requested_at),
  },
];

// Merchant staff queue (tablet-first). The staff token scopes every response
// to one merchant, and the backend owns departure and safety decisions.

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

export default function MerchantQueue() {
  const router = useRouter();
  const {width} = useWindowDimensions();
  const [staffToken, setStaffToken] = useState('');
  const [orders, setOrders] = useState<PilotOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback((token: string) => {
    getMerchantOrders(token)
      .then(data => {
        setOrders(data.orders);
        setError(null);
      })
      .catch((err: Error) => {
        setOrders(null);
        setError(err.message);
      });
  }, []);

  useEffect(() => {
    if (!staffToken.trim()) return;
    load(staffToken.trim());
  }, [staffToken, load]);

  const act = useCallback(
    async (
      orderId: string,
      action: 'accept' | 'reject' | 'ready' | 'request_rover' | 'confirm_loading',
    ) => {
      setBusyId(orderId + action);
      try {
        await merchantAction(staffToken.trim(), orderId, action);
        load(staffToken.trim());
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setBusyId(null);
      }
    },
    [staffToken, load],
  );

  return (
    <View style={{gap: 20}}>
      <PageTitle
        light
        eyebrow="Merchant counter"
        title="Tonight's queue."
        description="Accept orders, mark them ready, and call rovers. Departure and safety checks stay with the backend."
        action={
          <Button
            variant="secondary"
            small
            icon="arrow-back-outline"
            onPress={() => router.push('/afterhours' as never)}
          >
            After Hours
          </Button>
        }
      />

      <View style={{width: '100%', height: 120, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#D8925C38', backgroundColor: '#19121B', position: 'relative'}}>
        <Image source={require('../../assets/rover-dusk/dusk-campus-map.jpg')} style={{width: '100%', height: '100%'}} resizeMode="cover" />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="merchHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.22" stopColor="#120D13" stopOpacity="0" />
              <Stop offset="0.68" stopColor="#120D13" stopOpacity="0.65" />
              <Stop offset="1" stopColor="#120D13" stopOpacity="0.92" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#merchHeroFade)" />
        </Svg>
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 16, justifyContent: 'flex-end'}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.4, color: '#F0B078'}}>DUSK DISPATCH QUEUE</T>
          <T style={{fontFamily: 'ManropeBold', fontSize: 18, color: '#F7F3EE'}}>Gate 2 · After Hours Rover Operations</T>
        </View>

      </View>

      <SurfaceGradient
        from="#251A24"
        to="#120D13"
        radialAccent={orders ? COCKPIT.emerald : COCKPIT.orange}
        radialOpacity={0.16}
        borderRadius={22}
        style={{
          borderWidth: 1,
          borderColor: COCKPIT.hairlineStrong,
          padding: 22,
          gap: 14,
        }}
      >
        <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
          <TelemetryOrb
            status={orders ? 'fresh' : 'idle'}
            size={46}
            accentColor={orders ? COCKPIT.emerald : COCKPIT.orange}
          />
          <View style={{flex: 1, minWidth: 0, gap: 4}}>
            <Label style={{color: COCKPIT.muted}}>MERCHANT DISPATCH</Label>
            <Heading style={{fontSize: 23, lineHeight: 30, color: COCKPIT.ink}}>
              From your counter to campus.
            </Heading>
          </View>
        </View>
        <T style={{fontSize: 13, lineHeight: 20, color: COCKPIT.inkSoft}}>
          Your incoming orders, preparation and loading queue in one place.
        </T>
      </SurfaceGradient>

      <Card style={{padding: 20, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Icon name="key-outline" size={16} color={COCKPIT.orangeSoft} />
          <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: COCKPIT.ink}}>Staff token</T>
        </View>
        <T style={{fontSize: 11, color: '#B5A69E', lineHeight: 17}}>
          Provided by the backend operator for your merchant account. It scopes this view to your orders only.
        </T>
        <TextInput
          value={staffToken}
          onChangeText={setStaffToken}
          placeholder="Paste your staff token"
          placeholderTextColor={DUSK_COCKPIT.muted}
          autoComplete="off"
          secureTextEntry
          accessibilityLabel="Merchant staff token"
          style={{
            borderWidth: 1,
            borderColor: COCKPIT.hairlineStrong,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            minHeight: 48,
            fontSize: 14,
            color: COCKPIT.ink,
            backgroundColor: COCKPIT.surfaceDeep,
          }}
        />
      </Card>

      {error && <ErrorNotice message={error} />}
      {!orders && !error && <Mono style={{fontSize: 11, color: '#B5A69E'}}>Waiting for a staff token.</Mono>}

      {orders && !orders.length && (
        <Card style={{padding: 26, alignItems: 'center', gap: 10}}>
          <Icon name="receipt-outline" size={28} color={COCKPIT.muted} />
          <T style={{fontFamily: 'ManropeBold', fontSize: 16, color: COCKPIT.ink}}>
            No orders yet tonight.
          </T>
        </Card>
      )}

      {orders && orders.length > 0 && (
        <View style={{flexDirection: 'row', gap: 10}}>
          {[
            {
              label: 'INCOMING',
              count: orders.filter(order => order.status === 'Placed').length,
              accent: COCKPIT.orange,
            },
            {
              label: 'PREPARING',
              count: orders.filter(order => order.status === 'Accepted' || order.status === 'Ready').length,
              accent: COCKPIT.amber,
            },
            {
              label: 'LOADED',
              count: orders.filter(order => order.status === 'Loaded').length,
              accent: COCKPIT.emerald,
            },
          ].map(stat => (
            <Card key={stat.label} style={{flex: 1, minWidth: 0, padding: 14, gap: 6}}>
              <View
                style={{
                  width: 24,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: stat.accent,
                }}
              />
              <Mono style={{fontSize: 26, lineHeight: 32, color: COCKPIT.ink, fontWeight: '700'}}>
                {stat.count}
              </Mono>
              <Label style={{fontSize: 9, letterSpacing: 1.1}}>{stat.label}</Label>
            </Card>
          ))}
        </View>
      )}

      <View style={{flexDirection: width >= 1000 ? 'row' : 'column', alignItems: 'flex-start', gap: 18}}>
        {[
          {title: 'Incoming orders', statuses: ['Placed']},
          {title: 'In preparation', statuses: ['Accepted', 'Ready']},
          {title: 'Loading & closed', statuses: ['Loaded', 'Rejected']},
        ].map(group => {
          const grouped = (orders || []).filter(order => group.statuses.includes(order.status));
          if (!orders?.length) return null;
          return (
            <View
              key={group.title}
              style={{
                width: width >= 1000 ? undefined : '100%',
                flex: width >= 1000 ? 1 : undefined,
                minWidth: 0,
                gap: 12,
              }}
            >
              <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
                <Heading style={{fontSize: 19, lineHeight: 26}}>{group.title}</Heading>
                <Pill tone="stone">{String(grouped.length)}</Pill>
              </View>
              {!grouped.length && (
                <Card style={{padding: 18}}>
                  <T style={{fontSize: 12, color: '#B5A69E'}}>All clear for now.</T>
                </Card>
              )}
              {grouped.map(order => (
                <Card key={order.order_id} style={{padding: 18, gap: 12}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap'}}>
                    <T style={{fontFamily: 'ManropeBold', fontSize: 15, flex: 1, minWidth: 140, color: COCKPIT.ink}}>
                      {order.items.map(item => item.name + ' × ' + item.quantity).join(', ')}
                    </T>
                    <Pill
                      tone={
                        order.status === 'Rejected'
                          ? 'red'
                          : order.status === 'Placed'
                            ? 'orange'
                            : 'green'
                      }
                    >
                      {order.status}
                    </Pill>
                  </View>
                  <Mono style={{fontSize: 11, color: '#B5A69E', lineHeight: 17}}>
                    {order.hostel_block} block · {formatAmount(order.total_paise)} total (incl.{' '}
                    {formatAmount(order.fee_paise)} fee) · payment {order.payment_status}
                  </Mono>
                  {order.insulated_bay && (
                    <Pill tone="green" icon="albums-outline">
                      {order.insulated_bay + ' · Insulated'}
                    </Pill>
                  )}
                  <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 2}}>
                    {ACTIONS.filter(entry => entry.show(order)).map(entry => (
                      <Button
                        key={entry.action}
                        small
                        variant={
                          entry.action === 'reject'
                            ? 'danger'
                            : entry.action === 'confirm_loading'
                              ? 'emerald'
                              : 'copper'
                        }
                        icon={entry.icon as never}
                        loading={busyId === order.order_id + entry.action}
                        onPress={() => void act(order.order_id, entry.action)}
                      >
                        {entry.label}
                      </Button>
                    ))}
                  </View>
                </Card>
              ))}
            </View>
          );
        })}
      </View>
    </View>
  );
}
