import React from 'react';
import {Pressable, View} from 'react-native';
import {router} from 'expo-router';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatDate, isActive, shortId} from '../model';
import {useApp} from '../state';
import {Card, common, ErrorNotice, Heading, Icon, Loading, PageTitle, StatusPill, T} from '../ui';

export default function History() {
  const {orders, loading, error, refresh} = useApp();
  const history = orders.filter(order => !isActive(order));

  return (
    <View style={{gap: 16}}>
      <PageTitle eyebrow="Past orders" title="Delivery history" description="Review completed and failed deliveries." />
      {error && <ErrorNotice message={error} retry={() => void refresh()} />}
      {loading && !orders.length ? <Loading label="Loading delivery history…" /> : history.length === 0 ? (
        <Card style={{alignItems: 'center', padding: 32, gap: 10}}>
          <Icon name="receipt-outline" size={28} color={C.ink} />
          <Heading style={{fontSize: 18}}>No past deliveries yet</Heading>
          <T style={{color: C.muted, textAlign: 'center', fontSize: 13}}>Completed and failed deliveries will appear here.</T>
        </Card>
      ) : <Card style={{padding: 0, overflow: 'hidden'}}>
        {history.map((order, idx) => (
          <View key={order.id}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'View past delivery ' + shortId(order.id)}
              onPress={() => router.push({pathname: '/order/[id]', params: {id: order.id}})}
              style={({pressed}) => ({padding: 18, gap: 8, opacity: pressed ? 0.75 : 1})}
            >
              <View style={[common.between, {gap: 10}]}>
                <T numberOfLines={1} style={{flex: 1, fontFamily: 'ManropeBold', fontSize: 15}}>{order.parcel_label || 'Campus delivery'}</T>
                <StatusPill status={order.status} />
              </View>
              <T style={{color: C.muted, fontSize: 12}}>{hostelName(order.destination_hostel_block)} · {formatDate(order.created_at)}</T>
              <View style={common.between}>
                <T style={{color: C.muted, fontSize: 12}}>{shortId(order.id)}{(order.payment_status === 'Captured' || order.payment_status === 'SimPaid') && !order.is_demo ? ' · Paid ' + formatAmount(order.amount) : ''}</T>
                <Icon name="chevron-forward-outline" size={16} color={C.muted} />
              </View>
            </Pressable>
            {idx < history.length - 1 && <View style={{height: 1, backgroundColor: C.line, marginLeft: 18}} />}
          </View>
        ))}
      </Card>}
    </View>
  );
}
