import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {router} from 'expo-router';
import type {Order} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatDate, isActive, shortId, STATUS_COPY} from '../model';
import {COCKPIT, MONO_FONT, TABULAR_STYLE} from '../motion';
import {Button, Heading, Icon, Label, Mono, StatusPill, T} from '../ui';
import {HorizontalProgress} from './Timeline';

export function OrderCard({order, compact = false}: {order: Order; compact?: boolean}) {
  const open = () => router.push({pathname: '/order/[id]', params: {id: order.id}});
  const dest = hostelName(order.destination_hostel_block);
  const active = isActive(order);
  const accent =
    order.status === 'Failed'
      ? COCKPIT.crimson
      : order.status === 'Completed'
        ? COCKPIT.emerald
        : active
          ? COCKPIT.orange
          : COCKPIT.hairlineStrong;

  if (compact) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'View delivery ' + shortId(order.id)}
        onPress={open}
        style={({pressed}) => [styles.compactRow, pressed && {opacity: 0.78}]}
      >
        <View style={[styles.compactAccent, {backgroundColor: accent}]} />
        <View style={styles.compactIcon}>
          <Icon
            name={active ? 'navigate-outline' : 'cube-outline'}
            size={17}
            color={active ? COCKPIT.orange : COCKPIT.ink}
          />
        </View>
        <View style={{flex: 1, minWidth: 0, gap: 3}}>
          <T numberOfLines={1} style={styles.compactTitle}>
            {order.parcel_label || 'Campus delivery'}
          </T>
          <View style={styles.compactMetaRow}>
            <Mono style={styles.metaMono}>{shortId(order.id)}</Mono>
            <T style={styles.metaSep}>·</T>
            <T numberOfLines={1} style={styles.metaText}>
              {dest} · {formatDate(order.created_at)}
            </T>
          </View>
        </View>
        <View style={styles.compactRight}>
          <StatusPill status={order.status} />
          <Icon name="chevron-forward-outline" size={15} color={COCKPIT.muted} />
        </View>
      </Pressable>
    );
  }

  const paid =
    (order.payment_status === 'Captured' || order.payment_status === 'SimPaid') && !order.is_demo;

  return (
    <View style={styles.card}>
      <View style={[styles.topAccentBar, {backgroundColor: accent}]} />
      <View style={styles.cardBody}>
        <View style={styles.between}>
          <View style={styles.idCluster}>
            <View style={[styles.statusLed, {backgroundColor: accent}]} />
            <Mono style={styles.orderCode}>{shortId(order.id)}</Mono>
            <View style={styles.bayPill}>
              <Mono style={styles.bayPillText}>
                {order.compartment_id ? `BAY 0${order.compartment_id}` : 'BAY PENDING'}
              </Mono>
            </View>
          </View>
          <StatusPill status={order.status} />
        </View>

        <View style={styles.mainRow}>
          <View style={styles.iconFrame}>
            <Icon
              name={order.status === 'Arrived' || order.status === 'Paid' ? 'lock-open-outline' : 'cube-outline'}
              size={20}
              color={active ? COCKPIT.orange : COCKPIT.emerald}
            />
          </View>
          <View style={{flex: 1, minWidth: 0, gap: 2}}>
            <Heading style={styles.parcelHeading}>
              {order.parcel_label || 'Your campus delivery'}
            </Heading>
            <T numberOfLines={1} style={styles.routeLine}>
              Gate 2 → {dest}
            </T>
          </View>
        </View>

        <HorizontalProgress order={order} />

        <T style={styles.descText}>{STATUS_COPY[order.status].description}</T>

        <View style={styles.footer}>
          <View style={{gap: 2}}>
            <Label>Delivery fee</Label>
            <View style={styles.fareRow}>
              <Mono style={styles.fareValue}>{formatAmount(order.amount)}</Mono>
              {paid ? <Mono style={styles.paidChip}>PAID</Mono> : null}
            </View>
          </View>
          <Button
            small
            variant={order.status === 'Arrived' || order.status === 'Paid' ? 'orange' : 'primary'}
            onPress={open}
            icon="arrow-forward-outline"
            accessibilityLabel={
              order.status === 'Arrived'
                ? 'Pay and collect ' + shortId(order.id)
                : active
                  ? 'Track live delivery'
                  : 'View delivery ' + shortId(order.id)
            }
          >
            {order.status === 'Arrived'
              ? 'Pay & collect'
              : active
                ? 'Track Live'
                : 'View details'}
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    overflow: 'hidden',
  },
  topAccentBar: {
    height: 2,
    width: '100%',
    opacity: 0.9,
  },
  cardBody: {
    padding: 18,
    gap: 12,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  idCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  statusLed: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  orderCode: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.7,
    color: COCKPIT.ink,
  },
  bayPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: COCKPIT.obsidian,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
  },
  bayPillText: {
    fontSize: 9.5,
    lineHeight: 13,
    letterSpacing: 0.7,
    color: COCKPIT.muted,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconFrame: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: COCKPIT.hairlineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  parcelHeading: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.4,
    color: COCKPIT.ink,
  },
  routeLine: {
    fontSize: 12,
    lineHeight: 17,
    color: COCKPIT.muted,
  },
  descText: {
    fontSize: 12,
    lineHeight: 18,
    color: COCKPIT.muted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COCKPIT.hairline,
    paddingTop: 14,
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  fareValue: {
    fontSize: 19,
    lineHeight: 24,
    color: COCKPIT.ink,
  },
  paidChip: {
    fontSize: 9,
    lineHeight: 13,
    color: COCKPIT.emerald,
    backgroundColor: '#10B9811A',
    borderWidth: 1,
    borderColor: '#10B98140',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    backgroundColor: COCKPIT.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
  },
  compactAccent: {
    width: 3,
    height: 30,
    borderRadius: 2,
  },
  compactIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactTitle: {
    fontFamily: 'DMSansBold',
    fontSize: 13,
    lineHeight: 18,
    color: C.ink,
  },
  compactMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minWidth: 0,
  },
  metaMono: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
    lineHeight: 14,
    color: COCKPIT.ink,
    ...TABULAR_STYLE,
  },
  metaSep: {
    fontSize: 11,
    color: COCKPIT.muted,
  },
  metaText: {
    fontSize: 11,
    lineHeight: 15,
    color: COCKPIT.muted,
    flexShrink: 1,
  },
  compactRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});