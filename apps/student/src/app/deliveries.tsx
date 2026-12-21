import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {BookModal} from '../components/BookModal';
import {OrderCard} from '../components/OrderCard';
import {RoverCutaway} from '../components/RoverCutaway';
import {hostelName} from '../campus';
import {isActive} from '../model';
import {COCKPIT} from '../motion';
import {useApp} from '../state';
import {Button, ErrorNotice, Heading, Icon, Label, Loading, Mono, T} from '../ui';

export default function Deliveries() {
  const {orders, user, loading, error, refresh} = useApp();
  const {view} = useLocalSearchParams<{view?: string}>();
  const activeOnly = view === 'active';
  const [tab, setTab] = useState<'all' | 'active' | 'completed'>('all');
  const [booking, setBooking] = useState(false);

  const activeOrders = orders.filter(isActive);
  const completedOrders = orders.filter(order => order.status === 'Completed');
  const visible = activeOnly
    ? activeOrders
    : orders.filter(
        order =>
          tab === 'all' || (tab === 'active' ? isActive(order) : order.status === 'Completed'),
      );

  return (
    <View style={{gap: 18}}>
      <View style={styles.headerRow}>
        <View style={{flex: 1, minWidth: 190, gap: 4}}>
          <Label>Gate 2 Campus Hub</Label>
          <Heading style={styles.pageTitle}>{activeOnly ? 'Active Orders' : 'Deliveries'}</Heading>
          <T style={styles.pageSub}>
            {user?.hostel_block ? hostelName(user.hostel_block) : 'Six approved campus hostels'}
          </T>
        </View>
        <Button
          small
          variant="orange"
          icon="add-outline"
          onPress={() => setBooking(true)}
          testID="booking-open"
          accessibilityLabel="Book a delivery"
        >
          Book a delivery
        </Button>
      </View>

      {!activeOnly ? (
        <View style={styles.tabBar}>
          {(
            [
              {key: 'all' as const, label: 'All', count: orders.length, a11y: 'All deliveries'},
              {
                key: 'active' as const,
                label: 'Active',
                count: activeOrders.length,
                a11y: 'Active deliveries',
              },
              {
                key: 'completed' as const,
                label: 'Past',
                count: completedOrders.length,
                a11y: 'Completed deliveries',
              },
            ] as const
          ).map(item => {
            const sel = tab === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityLabel={item.a11y}
                accessibilityState={{selected: sel}}
                aria-selected={sel}
                onPress={() => setTab(item.key)}
                style={[styles.tabBtn, sel && styles.tabBtnSelected]}
              >
                <T
                  style={{
                    fontFamily: sel ? 'DMSansBold' : 'DMSansMedium',
                    fontSize: 12,
                    color: sel ? COCKPIT.ink : COCKPIT.muted,
                  }}
                >
                  {item.label} ({item.count})
                </T>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {error ? <ErrorNotice message={error} retry={() => void refresh()} /> : null}

      {loading && !orders.length ? (
        <Loading />
      ) : visible.length ? (
        <View style={{gap: 14}}>
          {visible.map(order => (
            <OrderCard key={order.id} order={order} compact={!isActive(order)} />
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <RoverCutaway compact stale={false} stageLabel="GATE 2 HUB · STANDBY" />
          <View style={styles.emptyBody}>
            <Heading style={styles.emptyTitle}>
              {activeOnly ? 'No active orders' : 'No deliveries yet'}
            </Heading>
            <T style={styles.emptySub}>
              {activeOnly
                ? 'Your orders in progress will appear here.'
                : 'Book a rover from Gate 2 to get started.'}
            </T>
            <Button variant="orange" icon="arrow-forward-outline" onPress={() => setBooking(true)}>
              Book a delivery
            </Button>
          </View>
        </View>
      )}

      {/* Quick link to full Delivery History archive */}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Delivery history"
        onPress={() => router.push('/history')}
        style={({pressed}) => [styles.historyLink, pressed && {opacity: 0.8}]}
      >
        <View style={styles.historyIcon}>
          <Icon name="time-outline" size={18} color={COCKPIT.ink} />
        </View>
        <View style={{flex: 1, minWidth: 0}}>
          <T style={styles.historyTitle}>Delivery history</T>
          <T style={styles.historySub}>
            Archive of {completedOrders.length} completed campus deliveries
          </T>
        </View>
        <Mono style={styles.historyCount}>{String(completedOrders.length).padStart(2, '0')}</Mono>
        <Icon name="chevron-forward-outline" size={16} color={COCKPIT.muted} />
      </Pressable>

      {booking ? <BookModal onClose={() => setBooking(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  pageTitle: {
    fontSize: 28,
    lineHeight: 34,
    color: COCKPIT.ink,
  },
  pageSub: {
    fontSize: 12,
    color: COCKPIT.muted,
  },
  tabBar: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    flexDirection: 'row',
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tabBtnSelected: {
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: COCKPIT.hairlineStrong,
  },
  emptyCard: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    overflow: 'hidden',
  },
  emptyBody: {
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 20,
    lineHeight: 26,
    color: COCKPIT.ink,
  },
  emptySub: {
    fontSize: 12,
    color: COCKPIT.muted,
    textAlign: 'center',
    marginBottom: 4,
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
  },
  historyIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: {
    fontFamily: 'DMSansBold',
    fontSize: 13,
    color: COCKPIT.ink,
  },
  historySub: {
    fontSize: 11.5,
    color: COCKPIT.muted,
  },
  historyCount: {
    fontSize: 11,
    color: COCKPIT.muted,
    backgroundColor: COCKPIT.obsidian,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
});