import React from 'react';
import {Platform, Pressable, View, ViewStyle} from 'react-native';
import {Order} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, STATUS_COPY, formatAmount, formatDate, shortId} from '../model';
import {Icon, StatusPill, T} from '../ui';
import {HorizontalProgress} from './Timeline';

const CARD_SHADOW_SM: ViewStyle = Platform.OS === 'web'
  ? ({boxShadow: '0 4px 16px rgba(20,23,28,0.05)'} as unknown as ViewStyle)
  : {
      shadowColor: '#14171C',
      shadowOpacity: 0.05,
      shadowRadius: 10,
      shadowOffset: {width: 0, height: 3},
      elevation: 2,
    };

const CARD_SHADOW_MD: ViewStyle = Platform.OS === 'web'
  ? ({boxShadow: '0 10px 28px rgba(20,23,28,0.06)'} as unknown as ViewStyle)
  : {
      shadowColor: '#14171C',
      shadowOpacity: 0.06,
      shadowRadius: 14,
      shadowOffset: {width: 0, height: 6},
      elevation: 2,
    };

export function OrderCard({
  order,
  onPress,
  compact = false,
}: {
  order: Order;
  onPress?: () => void;
  compact?: boolean;
}) {
  const copy = STATUS_COPY[order.status];
  if (compact) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderRadius: 20,
            backgroundColor: '#FFFFFFEB',
            borderWidth: 1,
            borderColor: '#FFFFFF',
          },
          CARD_SHADOW_SM,
        ]}>
        <View style={{flex: 1, minWidth: 0, gap: 4}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
            <StatusPill status={order.status} />
            <T style={{fontFamily: 'IBMPlexMonoBold', fontSize: 11.5, color: C.muted}}>{shortId(order.id)}</T>
            <T style={{fontSize: 12, color: C.muted}}>{formatDate(order.created_at)}</T>
          </View>
          <T style={{fontFamily: 'DMSansBold', fontSize: 15, color: C.ink}}>{order.parcel_label}</T>
          <T style={{fontSize: 12.5, color: C.muted}}>
            {hostelName(order.destination_hostel_block)}
            {order.compartment_id ? ` · Bay ${order.compartment_id}` : ''}
          </T>
        </View>
        <View style={{alignItems: 'flex-end', gap: 4, flexShrink: 0}}>
          <T style={{fontFamily: 'ManropeBold', fontSize: 15, color: C.ink}}>{formatAmount(order.amount)}</T>
          <Icon name="chevron-forward" size={16} color={C.muted} />
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        {
          padding: 18,
          borderRadius: 26,
          backgroundColor: '#FFFFFFEE',
          borderWidth: 1,
          borderColor: '#FFFFFF',
          gap: 12,
        },
        CARD_SHADOW_MD,
      ]}>
      <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10}}>
        <StatusPill status={order.status} />
        <T
          numberOfLines={1}
          style={{fontFamily: 'IBMPlexMonoBold', fontSize: 11.5, color: C.muted, flexShrink: 1}}>
          {shortId(order.id)}
          {order.compartment_id ? ` · Bay 0${order.compartment_id}` : ''}
        </T>
      </View>

      <View style={{gap: 3}}>
        <T style={{fontFamily: 'SpaceGroteskBold', fontSize: 18, lineHeight: 23, color: C.ink}}>
          {order.parcel_label}
        </T>
        <T style={{fontSize: 13, color: C.muted}}>
          {hostelName(order.destination_hostel_block)} · {copy.label}
        </T>
      </View>

      <HorizontalProgress order={order} />

      <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10}}>
        <T
          numberOfLines={1}
          style={{flex: 1, flexShrink: 1, fontFamily: 'DMSansSemiBold', fontSize: 12.5, color: C.muted}}>
          {order.bot ? `Rover ${shortId(order.bot.id)}` : 'Awaiting rover assignment'}
        </T>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 13.5, color: C.orange}}>Open</T>
          <Icon name="arrow-forward" size={14} color={C.orange} />
        </View>
      </View>
    </Pressable>
  );
}
