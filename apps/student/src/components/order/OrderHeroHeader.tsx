import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Order} from '../../api';
import {shortId, STATUS_COPY} from '../../model';
import {COCKPIT} from '../../motion';
import {Heading, Mono, T} from '../../ui';

export type OrderHeroHeaderProps = {
  order: Order;
  destination: string;
  handover: boolean;
  unlocked: boolean;
  qa: boolean;
  statusLabel: string;
};

export function OrderHeroHeader({
  order,
  destination,
  handover,
  unlocked,
  qa,
  statusLabel,
}: OrderHeroHeaderProps) {
  const isFailure = order.status === 'Failed';
  const isSuccess = unlocked || order.status === 'Completed';

  return (
    <View style={styles.heroHeader}>
      <View style={styles.heroTopBadges}>
        <View
          style={[
            styles.liveTag,
            {
              borderColor: isFailure ? '#EF444466' : isSuccess ? '#10B98166' : '#FF551F66',
              backgroundColor: isFailure ? '#EF44441F' : isSuccess ? '#10B9811F' : '#FF551F1F',
            },
          ]}
        >
          <Mono
            style={[
              styles.liveTagText,
              {
                color: isFailure ? '#B91C1C' : isSuccess ? '#0C6F50' : '#C83B15',
              },
            ]}
          >
            {qa
              ? 'QA SAMPLE DELIVERY'
              : order.status === 'Transit'
                ? 'LIVE EN ROUTE'
                : statusLabel.toUpperCase()}
          </Mono>
        </View>
        <View style={styles.idBadge}>
          <Mono style={styles.idBadgeText}>{shortId(order.id)}</Mono>
        </View>
      </View>

      <Heading style={styles.heroTitle}>
        {order.status === 'Transit'
          ? 'Arriving at ' + destination
          : handover
            ? destination + ' entrance'
            : STATUS_COPY[order.status].title}
      </Heading>
      <T style={styles.heroSubtitle}>
        {handover
          ? qa
            ? 'QA sample rover · ' + (order.compartment_id ? 'Bay ' + order.compartment_id : 'Bay pending')
            : (order.bot ? 'Rover Bot ' + shortId(order.bot.id) : 'Campus rover') +
              (order.compartment_id ? ' · Bay ' + order.compartment_id : '')
          : `Meet rover at ${destination} porch on arrival.` +
            (!qa && ['Pending', 'Loaded', 'Transit'].includes(order.status)
              ? ' Payment opens when the rover arrives.'
              : '')}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  heroHeader: {
    gap: 6,
  },
  heroTopBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  liveTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveTagText: {
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.8,
  },
  idBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairlineStrong,
  },
  idBadgeText: {
    fontSize: 10,
    lineHeight: 14,
    color: COCKPIT.ink,
  },
  heroTitle: {
    fontFamily: 'SpaceGroteskBold',
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.5,
    color: COCKPIT.ink,
  },
  heroSubtitle: {
    fontFamily: 'SpaceGroteskMedium',
    fontSize: 12.5,
    lineHeight: 18,
    color: COCKPIT.muted,
  },
});
