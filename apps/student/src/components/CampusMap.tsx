import React from 'react';
import {Image, View} from 'react-native';
import type {OrderStatus} from '../api';
import {DEFAULT_HOSTEL, hostelName} from '../campus';
import {COLORS as C} from '../model';
import {Icon, T} from '../ui';

export function CampusMap({status, hostel = DEFAULT_HOSTEL, rover}: {status?: OrderStatus; hostel?: string; rover?: string}) {
  const arrived = status && ['Arrived', 'Paid', 'Completed'].includes(status);
  const stageLabel = arrived ? 'At ' + hostelName(hostel) : status === 'Transit' ? 'En route to ' + hostelName(hostel) : 'Loading at Gate 2 Hub';
  return <View style={{gap: 10}}>
    <View style={{borderRadius: 18, overflow: 'hidden', backgroundColor: C.stone, borderWidth: 1, borderColor: C.line}}>
      <Image
        source={require('../../assets/rover-studio/campus-map-daylight.png')}
        style={{width: '100%', height: 220}}
        resizeMode="cover"
        accessibilityLabel="Illustrative daylight 3D campus route map"
      />
      <View style={{position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFFEB', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999}}>
          <View style={{width: 7, height: 7, borderRadius: 4, backgroundColor: arrived ? C.teal : C.orange}} />
          <T style={{fontFamily: 'DMSansBold', fontSize: 11, color: C.ink}}>{stageLabel}</T>
        </View>
        {rover && <View style={{backgroundColor: '#131518E6', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 10, color: C.white}}>{rover}</T>
        </View>}
      </View>
      <View style={{backgroundColor: C.white, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.line}}>
        <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.ink}}>Gate 2 Hub</T>
        <Icon name="arrow-forward-outline" size={14} color={C.orange} />
        <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.ink}}>{hostelName(hostel)}</T>
      </View>
    </View>
    <View style={{flexDirection: 'row', gap: 7, alignItems: 'flex-start'}}>
      <Icon name="information-circle-outline" size={15} color={C.muted} />
      <T style={{flex: 1, color: C.muted, fontSize: 11, lineHeight: 17}}>
        Illustrative 3D campus map · Stage indicator reflects order status, not live turn-by-turn satellite routing.
      </T>
    </View>
  </View>;
}
