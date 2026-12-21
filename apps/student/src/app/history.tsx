import React from 'react';
import {Pressable, View} from 'react-native';
import {router} from 'expo-router';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatDate, isActive, shortId} from '../model';
import {useApp} from '../state';
import {Card, common, ErrorNotice, Heading, Icon, Loading, Mono, PageTitle, StatusPill, T} from '../ui';

export default function History() {
  const {orders, loading, error, refresh} = useApp();
  const history = orders.filter(order => !isActive(order));
  const completedCount = history.filter(order => order.status === 'Completed').length;
  const failedCount = history.filter(order => order.status === 'Failed').length;

  return (
    <View style={{gap: 16}}>
      <PageTitle
        eyebrow="Past orders"
        title="Delivery history"
        description="Review completed and failed deliveries."
      />
      {error && <ErrorNotice message={error} retry={() => void refresh()} />}

      {history.length > 0 && (
        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            backgroundColor: C.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: C.line,
            padding: 12,
          }}
        >
          {[
            {label: 'LOGGED', value: String(history.length), color: C.ink},
            {label: 'COMPLETED', value: String(completedCount), color: C.teal},
            {label: 'ATTENTION', value: String(failedCount), color: failedCount > 0 ? C.danger : C.muted},
          ].map(item => (
            <View
              key={item.label}
              style={{
                flex: 1,
                backgroundColor: C.surfaceDeep,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: C.line,
                paddingVertical: 9,
                paddingHorizontal: 8,
                alignItems: 'center',
                gap: 2,
              }}
            >
              <Mono style={{fontSize: 17, fontWeight: '700', color: item.color}}>{item.value}</Mono>
              <Mono style={{fontSize: 9, letterSpacing: 1, color: C.muted}}>{item.label}</Mono>
            </View>
          ))}
        </View>
      )}

      {loading && !orders.length ? (
        <Loading label="Loading delivery history…" />
      ) : history.length === 0 ? (
        <Card style={{alignItems: 'center', padding: 32, gap: 10, backgroundColor: C.surface, borderColor: C.line}}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              backgroundColor: C.surfaceRaised,
              borderWidth: 1,
              borderColor: C.hairline,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="receipt-outline" size={24} color={C.muted} />
          </View>
          <Heading style={{fontSize: 18, color: C.ink}}>No past deliveries yet</Heading>
          <T style={{color: C.muted, textAlign: 'center', fontSize: 13}}>
            Completed and failed deliveries will appear here.
          </T>
        </Card>
      ) : (
        <Card style={{padding: 0, overflow: 'hidden', backgroundColor: C.surface, borderColor: C.line}}>
          {history.map((order, idx) => {
            const paid = (order.payment_status === 'Captured' || order.payment_status === 'SimPaid') && !order.is_demo;
            const ledColor = order.status === 'Failed' ? C.danger : C.teal;
            return (
              <View key={order.id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={'View past delivery ' + shortId(order.id)}
                  onPress={() => router.push({pathname: '/order/[id]', params: {id: order.id}})}
                  style={({pressed}) => ({
                    padding: 18,
                    gap: 9,
                    backgroundColor: pressed ? C.surfaceRaised : 'transparent',
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <View style={[common.between, {gap: 10, alignItems: 'flex-start'}]}>
                    <View style={{flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 9}}>
                      <View style={{width: 7, height: 7, borderRadius: 3.5, backgroundColor: ledColor}} />
                      <T style={{flex: 1, fontFamily: 'ManropeBold', fontSize: 15, lineHeight: 21, color: C.ink}}>
                        {order.parcel_label || 'Campus delivery'}
                      </T>
                    </View>
                    <StatusPill status={order.status} />
                  </View>

                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingLeft: 16}}>
                    <T style={{color: C.muted, fontSize: 12}}>
                      {hostelName(order.destination_hostel_block)}
                    </T>
                    <Mono style={{color: C.muted, fontSize: 11}}>
                      · {formatDate(order.created_at)}
                    </Mono>
                    {order.compartment_id != null && (
                      <View
                        style={{
                          paddingHorizontal: 7,
                          paddingVertical: 2,
                          borderRadius: 6,
                          backgroundColor: C.surfaceDeep,
                          borderWidth: 1,
                          borderColor: C.line,
                        }}
                      >
                        <Mono style={{fontSize: 10, color: C.ink}}>
                          BAY 0{order.compartment_id}
                        </Mono>
                      </View>
                    )}
                  </View>

                  <View style={[common.between, {paddingLeft: 16}]}>
                    <Mono style={{color: C.muted, fontSize: 11}}>
                      {shortId(order.id)}
                      {paid ? ' · Paid ' + formatAmount(order.amount) : ''}
                    </Mono>
                    <Icon name="chevron-forward-outline" size={16} color={C.muted} />
                  </View>
                </Pressable>
                {idx < history.length - 1 && <View style={{height: 1, backgroundColor: C.line}} />}
              </View>
            );
          })}
        </Card>
      )}
    </View>
  );
}
