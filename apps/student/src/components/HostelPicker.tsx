import React from 'react';
import {Pressable, View} from 'react-native';
import {HOSTELS, isCampusHostel} from '../campus';
import {COLORS as C} from '../model';
import {Label, T} from '../ui';

export function HostelPicker({hostel, setHostel, note, label = 'Your hostel'}: {
  hostel: string; setHostel: (value: string) => void; note: string; label?: string;
}) {
  return <View style={{gap: 12}}>
    <Label>{label}</Label>
    {(['Boys', 'Girls'] as const).map(group => <View key={group} style={{gap: 8}}>
      <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.muted}}>{group} hostels</T>
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {HOSTELS.filter(item => item.residents === group).map(item => {
          const active = hostel === item.id;
          return <Pressable
            key={item.id} accessibilityRole="radio" accessibilityState={{checked: active}}
            aria-checked={active} accessibilityLabel={item.name + ', ' + group}
            onPress={() => setHostel(item.id)}
            style={({pressed}) => ({
              minHeight: 48, flexGrow: 1, minWidth: '46%', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14,
              borderWidth: 1, borderColor: active ? C.ink : C.line,
              backgroundColor: active ? C.ink : C.white, justifyContent: 'center', opacity: pressed ? 0.85 : 1,
            })}>
            <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: active ? C.white : C.ink}}>
              {item.name}
            </T>
          </Pressable>;
        })}
      </View>
    </View>)}
    <T style={{fontSize: 11, color: C.muted}}>
      {hostel && !isCampusHostel(hostel)
        ? 'Your saved hostel needs updating. Choose your current hostel from the list.'
        : note}
    </T>
  </View>;
}
