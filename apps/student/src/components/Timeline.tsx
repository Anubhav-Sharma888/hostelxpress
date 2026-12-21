import React from 'react';
import {StyleSheet, View} from 'react-native';
import type {Order} from '../api';
import {FLOW, formatTime} from '../model';
import {MONO_FONT, TABULAR_STYLE} from '../motion';
import {Icon, T} from '../ui';

const OB = {
  bg: '#090B0E',
  surface: '#111419',
  raised: '#171B22',
  hairline: '#252A33',
  hairlineBright: '#2E3542',
  ink: '#F4F6F9',
  muted: '#8B94A3',
  orange: '#FF551F',
  emerald: '#10B981',
  crimson: '#EF4444',
};

const NAMES = ['Reserved', 'Loaded', 'On the way', 'Arrived', 'Paid', 'Collected'];

export type TimelineProps = {
  order: Order;
  compact?: boolean;
};

export function Timeline({order, compact = false}: TimelineProps) {
  const current = FLOW.indexOf(order.status);
  const completed = order.status === 'Completed';
  const failed = order.status === 'Failed';

  return (
    <View style={{gap: compact ? 0 : 2}}>
      {FLOW.map((status, i) => {
        const entry = order.timeline.find(event => event.status === status);
        const done = current > i || (completed && i === FLOW.length - 1);
        const active = current === i && !completed && !failed;
        const reached = done || active;
        const railLit = current > i;
        const nodeColor = done ? OB.emerald : active ? OB.orange : '#252A33';

        return (
          <View key={status} style={[styles.row, {minHeight: compact ? 40 : 52}]}>
            <View style={styles.railCol}>
              <View
                style={[
                  styles.node,
                  {
                    backgroundColor: done
                      ? '#10B98122'
                      : active
                        ? '#FF551F24'
                        : OB.bg,
                    borderColor: nodeColor,
                  },
                ]}
              >
                {done ? (
                  <Icon name="checkmark" size={11} color={OB.emerald} />
                ) : active ? (
                  <View style={styles.activeDot} />
                ) : (
                  <View style={styles.idleDot} />
                )}
              </View>
              {i < FLOW.length - 1 ? (
                <View
                  style={[
                    styles.railLine,
                    {
                      backgroundColor: railLit
                        ? completed
                          ? OB.emerald
                          : OB.orange
                        : OB.hairline,
                    },
                  ]}
                />
              ) : null}
            </View>

            <View
              style={[
                styles.contentRow,
                {paddingBottom: compact ? 12 : 16},
              ]}
            >
              <View style={styles.labelWrap}>
                <T
                  style={[
                    styles.stepIndex,
                    {color: reached ? (active ? OB.orange : OB.emerald) : '#4B5563'},
                  ]}
                >
                  {String(i + 1).padStart(2, '0')}
                </T>
                <T
                  style={[
                    styles.stepLabel,
                    {
                      fontFamily: reached ? 'DMSansBold' : 'DMSans',
                      color: reached ? OB.ink : OB.muted,
                    },
                  ]}
                >
                  {NAMES[i]}
                </T>
              </View>
              <T
                style={[
                  styles.timestamp,
                  {color: entry ? '#CBD5E1' : '#4B5563'},
                ]}
              >
                {entry ? formatTime(entry.at) : '—'}
              </T>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function HorizontalProgress({order}: {order: Order}) {
  const current = FLOW.indexOf(order.status);
  const completed = order.status === 'Completed';
  const failed = order.status === 'Failed';

  return (
    <View style={styles.hRail}>
      {FLOW.map((status, i) => {
        const bg = failed
          ? i <= Math.max(0, current)
            ? OB.crimson
            : '#1D222C'
          : completed
            ? OB.emerald
            : i < current
              ? OB.emerald
              : i === current
                ? OB.orange
                : '#1D222C';
        return <View key={status} style={[styles.hSeg, {backgroundColor: bg}]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  railCol: {
    alignItems: 'center',
    width: 22,
  },
  node: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: OB.orange,
  },
  idleDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#3B4454',
  },
  railLine: {
    width: 1.5,
    flex: 1,
    marginVertical: 3,
    borderRadius: 1,
  },
  contentRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 1,
  },
  labelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  stepIndex: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 15,
    letterSpacing: 0.6,
    ...TABULAR_STYLE,
  },
  stepLabel: {
    fontSize: 13,
    lineHeight: 18,
  },
  timestamp: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 16,
    ...TABULAR_STYLE,
  },
  hRail: {
    flexDirection: 'row',
    gap: 5,
    marginVertical: 12,
  },
  hSeg: {
    height: 4,
    borderRadius: 2,
    flex: 1,
  },
});