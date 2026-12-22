import React from 'react';
import {Pressable, View} from 'react-native';
import {HOSTELS} from '../campus';
import {COLORS as C} from '../model';
import {T} from '../ui';

export function HostelPicker({
  value,
  onChange,
  hostel,
  setHostel,
  note,
  compact = false,
}: {
  value?: string;
  onChange?: (hostelId: string) => void;
  hostel?: string;
  setHostel?: (hostelId: string) => void;
  note?: string;
  compact?: boolean;
}) {
  const current = value ?? hostel ?? '';
  const handleSelect = (id: string) => {
    onChange?.(id);
    setHostel?.(id);
  };
  return (
    <View style={{gap: 8}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {HOSTELS.map(h => {
          const selected = current === h.id || current === h.name;
          return (
            <Pressable
              key={h.id}
              accessibilityRole="radio"
              accessibilityLabel={h.name}
              accessibilityState={{checked: selected}}
              onPress={() => handleSelect(h.id)}
              style={{
                flexGrow: 1,
                minWidth: compact ? '45%' : '46%',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 13,
                paddingVertical: compact ? 10 : 12,
                borderRadius: 16,
                backgroundColor: selected ? C.ink : '#FFFFFF',
                borderWidth: 1,
                borderColor: selected ? C.ink : C.line,
              }}>
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: selected ? C.orange : '#CFD5DC',
                }}
              />
              <T
                style={{
                  flex: 1,
                  fontFamily: selected ? 'DMSansBold' : 'DMSansMedium',
                  fontSize: 13,
                  color: selected ? '#FFFFFF' : C.ink,
                }}
                numberOfLines={1}>
                {h.name}
              </T>
            </Pressable>
          );
        })}
      </View>
      {note ? <T style={{fontSize: 12, lineHeight: 17, color: C.muted}}>{note}</T> : null}
    </View>
  );
}
