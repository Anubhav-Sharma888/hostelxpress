import React from 'react';
import {View} from 'react-native';
import {Order, PickupState} from '../../api';
import {formatTime, HM, shortId} from '../../model';
import {T} from '../../ui';
import {vaultStyles as styles} from './styles';

export type TelemetrySensorStripProps = {
  order: Order;
  pickupState: PickupState;
  stale: boolean;
  qa?: boolean;
};

export function TelemetrySensorStrip({
  order,
  pickupState,
  stale,
  qa = false,
}: TelemetrySensorStripProps) {
  const lidLabel =
    pickupState === 'open'
      ? 'OPEN'
      : pickupState === 'unlock_pending'
        ? 'ACK WAIT'
        : pickupState === 'reconciliation_required'
          ? 'HOLD'
          : order.status === 'Completed'
            ? 'LATCHED'
            : 'LOCKED';

  return (
    <View style={styles.stripCard}>
      <View style={styles.stripRow}>
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Link</T>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
            <View style={{width: 7, height: 7, borderRadius: 4, backgroundColor: stale ? '#E5A93C' : HM.voltJade}} />
            <T style={[styles.stripVal, {color: stale ? '#9A5108' : '#065F46'}]}>{stale ? 'Stale' : 'Fresh'}</T>
          </View>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Rover</T>
          <T style={[styles.stripVal, {fontSize: 11.5}]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {order.bot?.id ? shortId(order.bot.id) : 'Pending'}
          </T>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Battery</T>
          <T style={styles.stripVal}>
            {typeof order.bot?.battery_level === 'number' ? `${order.bot.battery_level}%` : '—'}
          </T>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Bay {order.compartment_id ?? '—'}</T>
          <T style={[styles.stripVal, pickupState === 'open' && {color: '#065F46'}]}>{lidLabel}</T>
        </View>
      </View>
      <T style={styles.stripFoot}>
        {qa
          ? 'Offline sample preview · Telemetry is simulated locally. '
          : order.bot?.last_seen_at
            ? `Last pulse ${formatTime(order.bot.last_seen_at)} · `
            : ''}
        Arrival ETA will appear when supplied by the backend.
      </T>
    </View>
  );
}
