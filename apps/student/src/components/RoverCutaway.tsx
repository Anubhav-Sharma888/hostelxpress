import React from 'react';
import {Image, Platform, StyleSheet, View, ViewStyle} from 'react-native';
import {OrderStatus, PickupState} from '../api';
import {COLORS as C, shortId} from '../model';
import {Pill, T} from '../ui';

const CERAMIC_CLOSED = require('../../assets/horizon-monolith/rover-mist-hero.jpg');
const CERAMIC_OPEN = require('../../assets/horizon-monolith/rover-mist-open.jpg');

export type RoverCutawayProps = {
  compartmentId?: number | null;
  status?: OrderStatus | 'Idle';
  pickupState?: PickupState;
  stale?: boolean;
  roverId?: string | null;
  batteryLevel?: number | null;
  interactive?: boolean;
  compact?: boolean;
  stageLabel?: string;
  orderCode?: string;
};

export function RoverCutaway({
  compartmentId = 2,
  status = 'Idle',
  pickupState = 'not_ready',
  stale = false,
  roverId,
  batteryLevel,
  compact = false,
  stageLabel,
  orderCode,
}: RoverCutawayProps) {
  const isOpen = pickupState === 'open';
  const source = isOpen ? CERAMIC_OPEN : CERAMIC_CLOSED;
  const activeBay = compartmentId ?? 2;

  const badgeTone = isOpen
    ? 'mint'
    : status === 'Arrived'
      ? 'amber'
      : status === 'Transit'
        ? 'orange'
        : 'stone';

  const badgeText =
    stageLabel ??
    (isOpen
      ? `Bay ${activeBay} open · Ready`
      : status === 'Arrived'
        ? `Arrived · Bay ${activeBay} locked`
        : status === 'Transit'
          ? `En route · Bay ${activeBay}`
          : status === 'Completed'
            ? 'Delivery complete'
            : 'Gate 2 · Ready');

  return (
    <View style={[styles.frame, compact && styles.frameCompact]}>
      <Image source={source} style={styles.img} resizeMode="cover" />

      {/* Top floating status pill */}
      <View style={styles.topBar}>
        <Pill tone={badgeTone} dot={isOpen ? C.teal : status === 'Arrived' ? C.amber : status === 'Transit' ? C.orange : C.teal}>
          {badgeText}
        </Pill>
        {orderCode ? (
          <View style={styles.codePill}>
            <T style={styles.codeTxt}>{orderCode}</T>
          </View>
        ) : null}
      </View>

      {/* Subtle clean bay indicator strip along bottom */}
      <View style={styles.bottomBar}>
        <View style={styles.bayPills}>
          {[1, 2, 3].map(bay => {
            const mine = bay === activeBay && status !== 'Idle';
            return (
              <View
                key={bay}
                style={[
                  styles.bayChip,
                  mine && (isOpen ? styles.bayChipOpen : styles.bayChipMine),
                ]}>
                <T
                  style={[
                    styles.bayTxt,
                    mine && (isOpen ? {color: '#065F46'} : {color: '#0B0C0E'}),
                  ]}>
                  {`Bay 0${bay}`}
                </T>
              </View>
            );
          })}
        </View>
        <View style={styles.metaPill}>
          <T style={styles.metaTxt}>
            {roverId ? `${shortId(roverId)} · ` : ''}
            {typeof batteryLevel === 'number' ? `${batteryLevel}%` : stale ? 'Stale' : '₹10 flat'}
          </T>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    height: 288,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#E4E7EB',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    ...(Platform.OS === 'web'
      ? ({boxShadow: '0 14px 36px rgba(20, 23, 28, 0.08)'} as unknown as ViewStyle)
      : {shadowColor: '#14171C', shadowOpacity: 0.09, shadowRadius: 18, shadowOffset: {width: 0, height: 8}, elevation: 3}),
  },
  frameCompact: {
    height: 196,
    borderRadius: 24,
  },
  img: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  topBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  codePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFFE0',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  codeTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 11,
    color: C.ink,
    letterSpacing: 0.4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bayPills: {
    flexDirection: 'row',
    gap: 6,
  },
  bayChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFFCC',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  bayChipMine: {
    backgroundColor: '#D4943A',
    borderColor: '#E8BE72',
  },
  bayChipOpen: {
    backgroundColor: C.mint,
    borderColor: '#8CF0C8',
  },
  bayTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    color: C.muted,
  },
  metaPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFFCC',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  metaTxt: {
    fontFamily: 'DMSansSemiBold',
    fontSize: 11,
    color: C.ink,
  },
});
