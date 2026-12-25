import React from 'react';
import {Pressable, View} from 'react-native';
import {formatAmount} from '../../model';
import {PilotItem} from '../../pilot';
import {Icon, Mono, T} from '../../ui';
import {NIGHT, NightCard, NightHeading} from './theme';

export function MenuList({
  items,
  cart,
  onAdjustQuantity,
}: {
  items: PilotItem[];
  cart: Record<string, number>;
  onAdjustQuantity: (itemId: string, delta: number) => void;
}) {
  return (
    <View style={{gap: 12}}>
      <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
        <NightHeading style={{fontSize: 22, lineHeight: 28}}>On the menu</NightHeading>
        <Icon name="restaurant-outline" size={20} color={NIGHT.brassBright} />
      </View>
      {items.map(item => {
        const qty = cart[item.item_id] || 0;
        return (
          <NightCard
            key={item.item_id}
            style={{
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              borderColor: qty > 0 ? NIGHT.brassBorder : NIGHT.hairline,
            }}
          >
            <View style={{flex: 1, minWidth: 0, gap: 3}}>
              <T style={{fontFamily: 'DMSansBold', fontSize: 14, color: NIGHT.ink}}>
                {item.name}
              </T>
              <Mono style={{fontSize: 13, color: NIGHT.muted}}>
                {formatAmount(item.price_paise)}
              </Mono>
            </View>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Remove one ' + item.name}
                onPress={() => onAdjustQuantity(item.item_id, -1)}
                style={({pressed}) => ({
                  minHeight: 46,
                  minWidth: 46,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: qty > 0 ? NIGHT.hairlineStrong : NIGHT.hairline,
                  backgroundColor: NIGHT.surfaceDeep,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <Icon name="remove-outline" size={17} color={NIGHT.ink} />
              </Pressable>
              <Mono
                style={{
                  fontSize: 15,
                  fontWeight: '700',
                  minWidth: 24,
                  textAlign: 'center',
                  color: NIGHT.ink,
                }}
              >
                {qty}
              </Mono>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Add one ' + item.name}
                onPress={() => onAdjustQuantity(item.item_id, 1)}
                style={({pressed}) => ({
                  minHeight: 46,
                  minWidth: 46,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: NIGHT.brassBorder,
                  backgroundColor: NIGHT.brass,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.84 : 1,
                })}
              >
                <Icon name="add-outline" size={17} color={NIGHT.brassInk} />
              </Pressable>
            </View>
          </NightCard>
        );
      })}
    </View>
  );
}
