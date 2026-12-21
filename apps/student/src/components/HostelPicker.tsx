import React from 'react';
import {Platform, Pressable, View} from 'react-native';
import {HOSTELS, isCampusHostel} from '../campus';
import {COLORS as C} from '../model';
import {Label, T} from '../ui';

const MONO_FONT = Platform.select({ios: 'Menlo', android: 'monospace', default: 'monospace'});

export function HostelPicker({
  hostel,
  setHostel,
  note,
  label = 'Your hostel',
}: {
  hostel: string;
  setHostel: (value: string) => void;
  note: string;
  label?: string;
}) {
  return (
    <View style={{gap: 12}}>
      <Label>{label}</Label>
      {(['Boys', 'Girls'] as const).map(group => (
        <View key={group} style={{gap: 8}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <T style={{fontFamily: MONO_FONT, fontSize: 10, letterSpacing: 1.1, color: C.muted, textTransform: 'uppercase'}}>
              {group} hostels
            </T>
            <View style={{flex: 1, height: 1, backgroundColor: C.line}} />
          </View>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
            {HOSTELS.filter(item => item.residents === group).map(item => {
              const active = hostel === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{checked: active}}
                  aria-checked={active}
                  accessibilityLabel={item.name + ', ' + group}
                  onPress={() => setHostel(item.id)}
                  style={({pressed}) => ({
                    minHeight: 50,
                    flexGrow: 1,
                    minWidth: '46%',
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    borderRadius: 14,
                    borderWidth: active ? 1.5 : 1,
                    borderColor: active ? C.orange : C.line,
                    backgroundColor: active ? '#1D1411' : C.pale,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    shadowColor: active ? C.orange : 'transparent',
                    shadowOffset: {width: 0, height: 0},
                    shadowOpacity: active ? 0.3 : 0,
                    shadowRadius: active ? 10 : 0,
                    transform: [{scale: pressed ? 0.985 : 1}],
                    opacity: pressed ? 0.9 : 1,
                  })}>
                  <T
                    numberOfLines={1}
                    style={{
                      fontFamily: 'DMSansBold',
                      fontSize: 13,
                      color: C.ink,
                      flexShrink: 1,
                    }}>
                    {item.name}
                  </T>
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      borderWidth: 1.5,
                      borderColor: active ? C.orange : C.hairline,
                      backgroundColor: active ? C.glowOrange : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    {active && (
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: C.orange,
                        }}
                      />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <T style={{fontSize: 11, lineHeight: 16, color: C.muted}}>
        {hostel && !isCampusHostel(hostel)
          ? 'Your saved hostel needs updating. Choose your current hostel from the list.'
          : note}
      </T>
    </View>
  );
}
