import React, {useState} from 'react';
import {Pressable, View} from 'react-native';
import {router} from 'expo-router';
import {BookModal} from '../components/BookModal';
import {OrderCard} from '../components/OrderCard';
import {RoverCutaway} from '../components/RoverCutaway';
import {COLORS as C, isActive} from '../model';
import {useApp} from '../state';
import {Button, Card, ErrorNotice, Heading, Icon, Loading, PageTitle, T} from '../ui';

export default function Deliveries() {
  const {orders, loading, error, refresh} = useApp();
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const [bookingOpen, setBookingOpen] = useState(false);

  if (loading) return <Loading label="Loading orders…" />;

  const active = orders.filter(isActive);
  const past = orders.filter(o => !isActive(o));
  const list = tab === 'active' ? active : past;

  return (
    <View style={{gap: 18, paddingTop: 10}}>
      <PageTitle
        eyebrow="CAMPUS MISSIONS"
        title="Active orders"
        subtitle="Track live deliveries or inspect completed receipts."
        action={
          <Button testID="booking-open" variant="orange" icon="add" onPress={() => setBookingOpen(true)}>
            New delivery
          </Button>
        }
      />

      {error ? <ErrorNotice message={error} retry={refresh} /> : null}

      {/* Clean segmented pill */}
      <View
        style={{
          flexDirection: 'row',
          padding: 4,
          borderRadius: 999,
          backgroundColor: '#E1E5EA',
          gap: 4,
        }}>
        {([
          ['active', `Active (${active.length})`],
          ['past', `Past (${past.length})`],
        ] as const).map(([key, label]) => {
          const sel = tab === key;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{selected: sel}}
              onPress={() => setTab(key)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 999,
                alignItems: 'center',
                backgroundColor: sel ? '#FFFFFF' : 'transparent',
              }}>
              <T style={{fontFamily: sel ? 'DMSansBold' : 'DMSansMedium', fontSize: 13.5, color: sel ? C.ink : C.muted}}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>

      {list.length === 0 ? (
        <Card style={{gap: 14, alignItems: 'center'}}>
          <RoverCutaway compact status="Idle" />
          <Heading style={{fontSize: 21, textAlign: 'center'}}>
            {tab === 'active' ? 'No active rover trips.' : 'No past deliveries yet.'}
          </Heading>
          <T style={{color: C.muted, textAlign: 'center', maxWidth: 320}}>
            {tab === 'active'
              ? 'Book a Gate 2 rover bay for ₹10 flat and track every step right here.'
              : 'Completed deliveries and receipts appear here after collection.'}
          </T>
          {tab === 'active' ? (
            <Button variant="primary" onPress={() => setBookingOpen(true)}>
              Book a Delivery (₹10)
            </Button>
          ) : null}
        </Card>
      ) : (
        <View style={{gap: 12}}>
          {list.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              compact={tab === 'past'}
              onPress={() => router.push(`/order/${order.id}`)}
            />
          ))}
        </View>
      )}

      {/* Delivery history link preserved for E2E */}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Delivery history"
        onPress={() => router.push('/history')}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 18,
          paddingVertical: 15,
          borderRadius: 20,
          backgroundColor: '#FFFFFFEB',
          borderWidth: 1,
          borderColor: '#FFFFFF',
        }}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <Icon name="receipt-outline" size={18} color={C.ink} />
          <T style={{fontFamily: 'DMSansBold', fontSize: 14.5, color: C.ink}}>Delivery history</T>
        </View>
        <Icon name="chevron-forward" size={18} color={C.muted} />
      </Pressable>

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
