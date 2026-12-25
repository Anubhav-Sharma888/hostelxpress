import React, {useCallback, useEffect, useState} from 'react';
import {useRouter} from 'expo-router';
import {Image, StyleSheet, Text, TextInput, useWindowDimensions, View} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {NIGHT, NightCard, NightHeading, NightLabel, NightPill} from '../components/tuckshop/theme';
import {formatAmount, HM} from '../model';
import {getMerchantOrders, merchantAction, PilotOrder} from '../pilot';
import {Button, ErrorNotice, Icon, Mono, PageTitle, T} from '../ui';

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
    const trimmed = staffToken.trim();
    if (!trimmed) return;
    let alive = true;
    const timer = setTimeout(() => {
      getMerchantOrders(trimmed)
        .then(data => {
          if (!alive) return;
          setOrders(data.orders);
          setError(null);
        })
        .catch((err: Error) => {
          if (!alive) return;
          setOrders(null);
          setError(err.message);
        });
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [staffToken]);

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

      <View
        style={{
          width: '100%',
          height: 120,
          borderRadius: 22,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: NIGHT.hairlineStrong,
          backgroundColor: NIGHT.basalt,
          position: 'relative',
        }}
      >
        <Image
          source={require('../../assets/rover-dusk/dusk-campus-map.jpg')}
          style={{width: '100%', height: '100%'}}
          resizeMode="cover"
        />
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="merchHeroFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.22" stopColor={NIGHT.basalt} stopOpacity="0" />
              <Stop offset="0.68" stopColor={NIGHT.basalt} stopOpacity="0.65" />
              <Stop offset="1" stopColor={NIGHT.basalt} stopOpacity="0.94" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill="url(#merchHeroFade)" />
        </Svg>
        <View style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 16, justifyContent: 'flex-end'}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, letterSpacing: 1.4, color: NIGHT.brassBright}}>
            NIGHT DISPATCH QUEUE
          </T>
          <T style={{fontFamily: 'ManropeBold', fontSize: 18, color: NIGHT.ink}}>
            Gate 2 · After Hours Rover Operations
          </T>
        </View>
      </View>

      <SurfaceGradient
        from={NIGHT.surface}
        to={NIGHT.basalt}
        radialAccent={orders ? NIGHT.jade : NIGHT.brass}
        radialOpacity={0.16}
        borderRadius={22}
        style={{
          borderWidth: 1,
          borderColor: NIGHT.hairlineStrong,
          padding: 22,
          gap: 14,
        }}
      >
        <View style={{flexDirection: 'row', gap: 14, alignItems: 'center'}}>
          <TelemetryOrb
            status={orders ? 'fresh' : 'idle'}
            size={46}
            accentColor={orders ? NIGHT.jade : NIGHT.brass}
          />
          <View style={{flex: 1, minWidth: 0, gap: 4}}>
            <NightLabel>MERCHANT DISPATCH</NightLabel>
            <NightHeading style={{fontSize: 23, lineHeight: 30}}>
              From your counter to campus.
            </NightHeading>
          </View>
        </View>
        <T style={{fontSize: 13, lineHeight: 20, color: NIGHT.inkSoft}}>
          Your incoming orders, preparation and loading queue in one place.
        </T>
      </SurfaceGradient>

      <NightCard style={{padding: 20, gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
          <Icon name="key-outline" size={16} color={NIGHT.brassBright} />
          <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: NIGHT.ink}}>Staff token</T>
        </View>
        <T style={{fontSize: 11, color: NIGHT.muted, lineHeight: 17}}>
          Provided by the backend operator for your merchant account. It scopes this view to your orders only.
        </T>
        <TextInput
          value={staffToken}
          onChangeText={val => {
            setStaffToken(val);
            if (!val.trim()) {
              setOrders(null);
              setError(null);
            }
          }}
          placeholder="Paste your staff token"
          placeholderTextColor={NIGHT.muted}
          autoComplete="off"
          secureTextEntry
          accessibilityLabel="Merchant staff token"
          style={{
            borderWidth: 1,
            borderColor: NIGHT.hairlineStrong,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            minHeight: 48,
            fontSize: 14,
            color: NIGHT.ink,
            backgroundColor: NIGHT.surfaceDeep,
          }}
        />
      </NightCard>

      {error && <ErrorNotice message={error} />}
      {!orders && !error && <Mono style={{fontSize: 11, color: NIGHT.muted}}>Waiting for a staff token.</Mono>}

      {orders && !orders.length && (
        <NightCard style={{padding: 26, alignItems: 'center', gap: 10}}>
          <Icon name="receipt-outline" size={28} color={NIGHT.muted} />
          <T style={{fontFamily: 'ManropeBold', fontSize: 16, color: NIGHT.ink}}>
            No orders yet tonight.
          </T>
        </NightCard>
      )}

      {orders && orders.length > 0 && (
        <View style={{flexDirection: 'row', gap: 10}}>
          {[
            {
              label: 'INCOMING',
              count: orders.filter(order => order.status === 'Placed').length,
              accent: NIGHT.brass,
            },
            {
              label: 'PREPARING',
              count: orders.filter(order => order.status === 'Accepted' || order.status === 'Ready').length,
              accent: NIGHT.amber,
            },
            {
              label: 'LOADED',
              count: orders.filter(order => order.status === 'Loaded').length,
              accent: NIGHT.jade,
            },
          ].map(stat => (
            <NightCard key={stat.label} style={{flex: 1, minWidth: 0, padding: 14, gap: 6}}>
              <View
                style={{
                  width: 24,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: stat.accent,
                }}
              />
              <Mono style={{fontSize: 26, lineHeight: 32, color: NIGHT.ink, fontWeight: '700'}}>
                {stat.count}
              </Mono>
              <NightLabel style={{fontSize: 9, letterSpacing: 1.1}}>{stat.label}</NightLabel>
            </NightCard>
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
                <NightHeading style={{fontSize: 19, lineHeight: 26}}>{group.title}</NightHeading>
                <NightPill tone="stone">{String(grouped.length)}</NightPill>
              </View>
              {!grouped.length && (
                <NightCard style={{padding: 18}}>
                  <T style={{fontSize: 12, color: NIGHT.muted}}>All clear for now.</T>
                </NightCard>
              )}
              {grouped.map(order => (
                <NightCard key={order.order_id} style={{padding: 18, gap: 12}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap'}}>
                    <T style={{fontFamily: 'ManropeBold', fontSize: 15, flex: 1, minWidth: 140, color: NIGHT.ink}}>
                      {order.items.map(item => item.name + ' × ' + item.quantity).join(', ')}
                    </T>
                    <NightPill
                      tone={
                        order.status === 'Rejected'
                          ? 'vermilion'
                          : order.status === 'Placed'
                            ? 'brass'
                            : 'jade'
                      }
                    >
                      {order.status}
                    </NightPill>
                  </View>
                  <Mono style={{fontSize: 11, color: NIGHT.muted, lineHeight: 17}}>
                    {order.hostel_block} block · {formatAmount(order.total_paise)} total (incl.{' '}
                    {formatAmount(order.fee_paise)} fee) · payment {order.payment_status}
                  </Mono>
                  {order.insulated_bay && (
                    <NightPill tone="jade" icon="albums-outline">
                      {order.insulated_bay + ' · Insulated'}
                    </NightPill>
                  )}
                  <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 2}}>
                    {ACTIONS.filter(entry => entry.show(order)).map(entry => {
                      const isBusy = busyId === order.order_id + entry.action;
                      if (entry.action === 'reject') {
                        return (
                          <Button
                            key={entry.action}
                            small
                            variant="danger"
                            icon={entry.icon as never}
                            loading={isBusy}
                            onPress={() => void act(order.order_id, entry.action)}
                          >
                            <Text
                              style={{
                                fontFamily: 'DMSansBold',
                                fontSize: 15,
                                lineHeight: 20,
                                color: '#991B1B',
                                letterSpacing: -0.1,
                              }}
                            >
                              {entry.label}
                            </Text>
                          </Button>
                        );
                      }
                      if (entry.action === 'confirm_loading') {
                        return (
                          <Button
                            key={entry.action}
                            small
                            variant="brass"
                            icon={entry.icon as never}
                            loading={isBusy}
                            style={{backgroundColor: HM.voltJade, borderColor: HM.voltJade}}
                            onPress={() => void act(order.order_id, entry.action)}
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
                              {entry.label}
                            </Text>
                          </Button>
                        );
                      }
                      return (
                        <Button
                          key={entry.action}
                          small
                          variant="brass"
                          icon={entry.icon as never}
                          loading={isBusy}
                          onPress={() => void act(order.order_id, entry.action)}
                        >
                          {entry.label}
                        </Button>
                      );
                    })}
                  </View>
                </NightCard>
              ))}
            </View>
          );
        })}
      </View>
    </View>
  );
}
