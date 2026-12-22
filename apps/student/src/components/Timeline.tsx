import React from 'react';
import {View} from 'react-native';
import {Order} from '../api';
import {COLORS as C, FLOW, formatTime} from '../model';
import {Icon, T} from '../ui';

const LABELS: Record<string, string> = {
  Pending: 'Reserved',
  Loaded: 'Loaded',
  Transit: 'On the way',
  Arrived: 'Arrived',
  Paid: 'Payment verified',
  Completed: 'Delivered',
};

export function HorizontalProgress({order}: {order: Order}) {
  const idx = Math.max(0, FLOW.indexOf(order.status));
  return (
    <View style={{flexDirection: 'row', gap: 5, width: '100%'}}>
      {FLOW.map((stage, i) => {
        const done = i < idx || order.status === 'Completed';
        const cur = i === idx && order.status !== 'Completed';
        return (
          <View
            key={stage}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor: done ? C.teal : cur ? C.orange : '#DDE1E7',
            }}
          />
        );
      })}
    </View>
  );
}

export function Timeline({order, compact = false}: {order: Order; compact?: boolean}) {
  const idx = Math.max(0, FLOW.indexOf(order.status));
  const timeByStatus = new Map<string, string>();
  for (const item of order.timeline ?? []) {
    if (item.status && item.at && !timeByStatus.has(item.status)) {
      timeByStatus.set(item.status, formatTime(item.at));
    }
  }

  return (
    <View style={{gap: compact ? 8 : 10}}>
      {FLOW.map((stage, i) => {
        const done = i < idx || order.status === 'Completed';
        const cur = i === idx && order.status !== 'Completed';
        const at = timeByStatus.get(stage) ?? '—';
        return (
          <View key={stage} style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
            <View style={{width: 22, alignItems: 'center'}}>
              <View
                style={{
                  width: cur ? 18 : 14,
                  height: cur ? 18 : 14,
                  borderRadius: 9,
                  backgroundColor: done ? C.teal : cur ? C.orange : '#E2E5EA',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: cur ? 3 : 0,
                  borderColor: '#FDECE6',
                }}>
                {done ? <Icon name="checkmark" size={10} color="#FFFFFF" /> : null}
              </View>
            </View>
            <T
              style={{
                flex: 1,
                fontFamily: cur || done ? 'DMSansBold' : 'DMSansMedium',
                fontSize: compact ? 13.5 : 14.5,
                color: cur || done ? C.ink : C.muted,
              }}>
              {LABELS[stage] ?? stage}
            </T>
            <T style={{fontFamily: 'DMSansMedium', fontSize: 12, color: C.muted}}>{at}</T>
          </View>
        );
      })}
    </View>
  );
}
