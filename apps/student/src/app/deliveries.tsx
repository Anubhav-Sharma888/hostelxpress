import React, {useState} from 'react';
import {Image, Pressable, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {BookModal} from '../components/BookModal';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatDate, isActive, shortId, STATUS_COPY} from '../model';
import {useApp} from '../state';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, Loading, StatusPill, T} from '../ui';

export default function Deliveries() {
  const {orders, user, session, loading, error, refresh} = useApp();
  const {view} = useLocalSearchParams<{view?: string}>();
  const activeOnly = view === 'active';
  const [tab, setTab] = useState<'all' | 'active' | 'completed'>('all');
  const [booking, setBooking] = useState(false);

  const activeOrders = orders.filter(isActive);
  const completedOrders = orders.filter(order => order.status === 'Completed');
  const visible = activeOnly ? activeOrders : orders.filter(order => tab === 'all' || (tab === 'active' ? isActive(order) : order.status === 'Completed'));

  return (
    <View style={{gap: 18}}>
      <View style={[common.between, {alignItems: 'flex-start', flexWrap: 'wrap', gap: 12}]}>
        <View style={{flex: 1, minWidth: 200, gap: 3}}>
          <Label>Gate 2 Campus Hub</Label>
          <Heading style={{fontSize: 28, lineHeight: 34}}>{activeOnly ? 'Active Orders' : 'Deliveries'}</Heading>
          <T style={{fontSize: 12, color: C.muted}}>
            {user?.hostel_block ? hostelName(user.hostel_block) : 'Six approved campus hostels'}
          </T>
        </View>
        <Button small variant="primary" icon="add-outline" onPress={() => setBooking(true)} accessibilityLabel="Book a delivery">
          Book a delivery
        </Button>
      </View>

      {!activeOnly && <View style={{padding: 4, borderRadius: 16, backgroundColor: C.stone, flexDirection: 'row', gap: 4}}>
        {([
          {key: 'all' as const, label: 'All', count: orders.length, a11y: 'All deliveries'},
          {key: 'active' as const, label: 'Active', count: activeOrders.length, a11y: 'Active deliveries'},
          {key: 'completed' as const, label: 'Past', count: completedOrders.length, a11y: 'Completed deliveries'},
        ]).map(item => {
          const sel = tab === item.key;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.a11y}
              accessibilityState={{selected: sel}}
              aria-selected={sel}
              onPress={() => setTab(item.key)}
              style={{
                flex: 1, minHeight: 42, borderRadius: 12,
                backgroundColor: sel ? C.white : 'transparent',
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
              }}
            >
              <T style={{fontFamily: sel ? 'DMSansBold' : 'DMSansMedium', fontSize: 12, color: sel ? C.ink : C.muted}}>
                {item.label} ({item.count})
              </T>
            </Pressable>
          );
        })}
      </View>}

      {error && <ErrorNotice message={error} retry={() => void refresh()} />}

      {loading && !orders.length ? (
        <Loading />
      ) : visible.length ? (
        <View style={{gap: 14}}>
          {visible.map(order => {
            const active = isActive(order);
            const dest = hostelName(order.destination_hostel_block);
            if (active) {
              const staging = session?.mode === 'real' && order.is_demo;
              return (
                <Card key={order.id} style={{gap: 14, padding: 18}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 14}}>
                    <View style={{width: 82, height: 66, borderRadius: 14, overflow: 'hidden', backgroundColor: C.stone}}>
                      <Image source={require('../../assets/rover-studio/rover-daylight.png')} style={{width: '100%', height: '112%', marginTop: '-4%'}} resizeMode="cover" accessibilityLabel="Delivery rover"/>
                    </View>
                    <View style={{flex: 1, minWidth: 0, gap: 3}}>
                      <T style={{fontSize: 11, fontFamily: 'DMSansBold', color: C.orange}}>
                        {staging ? 'Saved in staging' : STATUS_COPY[order.status].label}
                      </T>
                      <T numberOfLines={1} style={{fontFamily: 'ManropeBold', fontSize: 16, lineHeight: 22}}>{dest}</T>
                      <T numberOfLines={1} style={{fontSize: 12, color: C.muted}}>
                        {shortId(order.id)} · {order.compartment_id ? 'Bay ' + order.compartment_id : 'Bay pending'} · {formatAmount(order.amount)}
                      </T>
                    </View>
                  </View>
                  {order.parcel_label && <T numberOfLines={1} style={{fontSize: 12, color: C.muted}}>Parcel: {order.parcel_label}</T>}
                  <Button
                    variant="primary"
                    icon="arrow-forward-outline"
                    onPress={() => router.push({pathname: '/order/[id]', params: {id: order.id}})}
                    accessibilityLabel={staging ? 'View test booking' : 'Track live delivery'}
                  >
                    {staging ? 'View test booking' : 'Track Live'}
                  </Button>
                </Card>
              );
            }

            const paid = (order.payment_status === 'Captured' || order.payment_status === 'SimPaid') && !order.is_demo;
            return (
              <Pressable
                key={order.id}
                accessibilityRole="button"
                accessibilityLabel={'View delivery ' + shortId(order.id)}
                onPress={() => router.push({pathname: '/order/[id]', params: {id: order.id}})}
                style={({pressed}) => [{
                  borderRadius: 20, backgroundColor: C.white, padding: 16,
                  borderWidth: 1, borderColor: C.line, gap: 10, opacity: pressed ? 0.85 : 1,
                }]}
              >
                <View style={common.between}>
                  <View style={{flex: 1, minWidth: 0, gap: 2}}>
                    <T numberOfLines={1} style={{fontFamily: 'DMSansBold', fontSize: 14, lineHeight: 20}}>
                      {order.parcel_label || 'Campus Delivery'}
                    </T>
                    <T style={{fontSize: 12, color: C.muted}}>
                      {dest} · {formatDate(order.created_at)}
                    </T>
                  </View>
                  <View style={{alignItems: 'flex-end', gap: 4}}>
                    <T style={{fontFamily: 'ManropeBold', fontSize: 15}}>{formatAmount(order.amount)}</T>
                    {paid ? <T style={{fontSize: 10, color: C.teal, fontFamily: 'DMSansBold'}}>Paid</T> : <StatusPill status={order.status} />}
                  </View>
                </View>
                <View style={[common.between, {borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10}]}>
                  <T style={{fontSize: 11, color: C.muted}}>
                    {shortId(order.id)} · {order.compartment_id ? 'Bay ' + order.compartment_id : 'Bay unassigned'}
                  </T>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                    <T style={{fontSize: 11, fontFamily: 'DMSansBold', color: C.ink}}>View details</T>
                    <Icon name="chevron-forward-outline" size={14} color={C.muted} />
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Card style={{paddingVertical: 48, alignItems: 'center', gap: 12}}>
          <View style={{height: 54, width: 54, borderRadius: 18, backgroundColor: C.pale, justifyContent: 'center', alignItems: 'center'}}>
            <Icon name="archive-outline" size={26} color={C.ink} />
          </View>
          <Heading style={{fontSize: 20, lineHeight: 26}}>{activeOnly ? 'No active orders' : 'No deliveries yet'}</Heading>
          <T style={{fontSize: 12, color: C.muted, marginBottom: 4}}>{activeOnly ? 'Your orders in progress will appear here.' : 'Book a rover from Gate 2 to get started.'}</T>
          <Button variant="primary" onPress={() => setBooking(true)}>
            Book a delivery
          </Button>
        </Card>
      )}

      {booking && <BookModal onClose={() => setBooking(false)} />}
    </View>
  );
}
