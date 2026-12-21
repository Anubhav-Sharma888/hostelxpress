import React from 'react';
import {Pressable, View} from 'react-native';
import {router} from 'expo-router';
import type {Order} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatDate, shortId, STATUS_COPY} from '../model';
import {Button, Card, common, Heading, Icon, Label, StatusPill, T} from '../ui';
import {HorizontalProgress} from './Timeline';

export function OrderCard({order, compact = false}: {order: Order; compact?: boolean}) {
  const open = () => router.push({pathname:'/order/[id]',params:{id:order.id}});
  const dest = hostelName(order.destination_hostel_block);
  if (compact) return <Pressable accessibilityRole="button" accessibilityLabel={'View delivery '+shortId(order.id)} onPress={open} style={{flexDirection:'row',alignItems:'center',gap:13,paddingVertical:15,borderBottomWidth:1,borderBottomColor:C.line}}>
    <View style={{width:40,height:40,borderRadius:12,backgroundColor:C.pale,justifyContent:'center',alignItems:'center'}}><Icon name="bag-handle-outline" size={19} color={C.ink}/></View>
    <View style={{flex:1,gap:2}}><T style={{fontFamily:'DMSansBold',fontSize:13}}>{order.parcel_label||'Campus delivery'}</T><T style={{fontSize:11,color:C.muted}}>{shortId(order.id)} · {dest} · {formatDate(order.created_at)}</T></View>
    <StatusPill status={order.status}/><Icon name="chevron-forward-outline" size={15} color={C.muted}/>
  </Pressable>;
  return <Card style={{gap:16}}>
    <View style={common.between}><Label>{shortId(order.id)}</Label><StatusPill status={order.status}/></View>
    <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
      <View style={{height:44,width:44,borderRadius:14,backgroundColor:C.pale,justifyContent:'center',alignItems:'center'}}><Icon name="bag-handle-outline" size={21} color={C.ink}/></View>
      <View style={{flex:1}}><Heading style={{fontSize:19,lineHeight:25,letterSpacing:-.4}}>{order.parcel_label||'Your campus delivery'}</Heading><T style={{fontSize:12,color:C.muted,marginTop:2}}>Gate 2 → {dest}</T></View>
    </View>
    <HorizontalProgress order={order}/>
    <T style={{fontSize:12,color:C.muted,lineHeight:19}}>{STATUS_COPY[order.status].description}</T>
    <View style={[common.between,{borderTopWidth:1,borderTopColor:C.line,paddingTop:14}]}>
      <View><Label>Delivery fee</Label><T style={{fontFamily:'ManropeBold',fontSize:20,lineHeight:26}}>{formatAmount(order.amount)}</T></View>
      <Button small onPress={open} icon="arrow-forward-outline">{order.status==='Arrived'?'Pay & collect':'View delivery'}</Button>
    </View>
  </Card>;
}
