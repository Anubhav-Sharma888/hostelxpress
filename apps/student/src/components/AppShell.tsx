import React, {ComponentProps, useEffect, useRef} from 'react';
import {Pressable, ScrollView, useWindowDimensions, View} from 'react-native';
import {router, Slot, usePathname} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {COLORS as C, isActive} from '../model';
import {useApp} from '../state';
import {Icon, T} from '../ui';

const links: {path:'/'|'/deliveries'|'/help';label:string;icon:ComponentProps<typeof MaterialCommunityIcons>['name']}[] = [
  {path:'/',label:'Deliveries',icon:'home-variant-outline'},
  {path:'/deliveries',label:'Active Orders',icon:'clock-outline'},
  {path:'/help',label:'Help & History',icon:'format-list-bulleted'},
];
export function Wordmark({light=false,small=false,subtitle='Gate 2 Campus Hub'}:{light?:boolean;small?:boolean;subtitle?:string}) {
  return <View style={{flexDirection:'row',alignItems:'center',gap:10,flexShrink:1}}>
    <View style={{width:small?34:40,height:small?34:40,borderRadius:12,backgroundColor:light?C.orange:C.ink,alignItems:'center',justifyContent:'center'}}>
      <Icon name="cube-outline" color={C.white} size={small?18:22}/>
    </View>
    <View style={{flexShrink:1}}>
      <T style={{fontFamily:'ManropeBold',fontSize:small?16:20,lineHeight:22,letterSpacing:-.5,color:light?C.white:C.ink}}>HostelXpress</T>
      <View style={{flexDirection:'row',alignItems:'center',gap:5,marginTop:1}}>
        <View style={{width:6,height:6,borderRadius:3,backgroundColor:C.teal}}/>
        <T style={{fontFamily:'DMSansMedium',fontSize:11,lineHeight:14,color:light?'#A1A7B0':C.muted}}>{subtitle}</T>
      </View>
    </View>
  </View>;
}
export function AppShell() {
  const {width} = useWindowDimensions();
  const desktop = width>=1000;
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {scrollRef.current?.scrollTo({y: 0, animated: false});}, [path]);
  const {session,user,signOut,orders} = useApp();
  useEffect(()=>{
    if (!session && path!=='/sign-in') router.replace('/sign-in');
    if (session && path==='/sign-in') router.replace('/');
  },[session,path]);
  if (path==='/sign-in' || !session) return <Slot/>;
  const segments = path.split('/').filter(Boolean);
  const shownOrder = segments[0]==='order' && segments[1] ? orders.find(item=>item.id===decodeURIComponent(segments[1])) : undefined;
  const handover = !!shownOrder && ['Arrived','Paid','Completed'].includes(shownOrder.status);
  const orderTitle = session.mode==='real' && shownOrder?.is_demo ? 'Test booking' : handover ? 'Locker Pin Pickup' : 'Rover Live Tracking';
  const historyOrder = !!shownOrder && !isActive(shownOrder);
  const selected = (target:string) => {
    if (target==='/deliveries') return path==='/deliveries'||(segments[0]==='order'&&!historyOrder);
    if (target==='/help') return path==='/help'||path==='/history'||historyOrder;
    return path==='/';
  };
  function navigate(target:typeof links[number]['path']) {
    if (target==='/deliveries') {
      const order=orders.find(isActive);
      if (order) router.push({pathname:'/order/[id]',params:{id:order.id}});
      else router.push({pathname:'/deliveries',params:{view:'active'}});
    } else router.push(target);
  }
  return <View style={{flex:1,backgroundColor:C.canvas}}>
    <View style={{minHeight:64+insets.top,paddingTop:insets.top,paddingHorizontal:18,backgroundColor:C.canvas,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,borderBottomWidth:1,borderBottomColor:C.line}}>
      {segments[0]==='order' ? <View style={{flexDirection:'row',alignItems:'center',gap:8,flexShrink:1}}>
        <Pressable accessibilityRole="button" accessibilityLabel={historyOrder?'Back to delivery history':'Back to active orders'} onPress={()=>router.push(historyOrder?'/history':{pathname:'/deliveries',params:{view:'active'}})}
          style={{width:40,height:40,borderRadius:20,backgroundColor:C.white,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center'}}>
          <Icon name="arrow-back-outline" size={20} color={C.ink}/>
        </Pressable>
        <T style={{fontFamily:'ManropeBold',fontSize:18,lineHeight:24,letterSpacing:-.4,color:C.ink}}>{orderTitle}</T>
      </View> : <Wordmark small={!desktop}/>}
      {desktop && <View style={{flexDirection:'row',gap:8}}>{links.map(item=><Pressable key={item.path} accessibilityRole="link" onPress={()=>navigate(item.path)}
        style={{minHeight:42,justifyContent:'center',paddingHorizontal:16,borderRadius:999,backgroundColor:selected(item.path)?C.white:'transparent',borderWidth:selected(item.path)?1:0,borderColor:C.line}}>
        <T style={{fontFamily:'DMSansBold',fontSize:13,color:selected(item.path)?C.ink:C.muted}}>{item.label}</T>
      </Pressable>)}</View>}
      <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
        <Pressable accessibilityRole="button" accessibilityLabel="Notifications and alerts" onPress={()=>router.push('/deliveries')} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}>
          <Icon name="notifications-outline" color={C.muted} size={21}/>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Open my profile" onPress={()=>router.push('/profile')} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}>
          <View style={{width:34,height:34,borderRadius:17,backgroundColor:C.ink,alignItems:'center',justifyContent:'center'}}>
            <T style={{color:C.white,fontSize:12,fontFamily:'DMSansBold'}}>{user?.name.slice(0,1).toUpperCase()||'S'}</T>
          </View>
        </Pressable>
      </View>
    </View>
    <ScrollView ref={scrollRef} style={{flex:1}} contentContainerStyle={{paddingHorizontal:18,paddingTop:18,paddingBottom:28,alignItems:'center'}} keyboardShouldPersistTaps="handled">
      <View style={{width:'100%',maxWidth:desktop?920:640}}><Slot/></View>
      {desktop && <View style={{width:'100%',maxWidth:920,marginTop:32,paddingTop:16,borderTopWidth:1,borderTopColor:C.line,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <T style={{fontSize:12,color:C.muted}}>HostelXpress · Autonomous Campus Delivery</T>
        <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={signOut} style={{minHeight:44,justifyContent:'center',paddingHorizontal:12}}>
          <T style={{fontSize:12,fontFamily:'DMSansBold',color:C.ink}}>Sign out</T>
        </Pressable>
      </View>}
    </ScrollView>
    {!desktop && <View style={{flexDirection:'row',paddingBottom:insets.bottom,minHeight:64+insets.bottom,backgroundColor:C.white,borderTopWidth:1,borderTopColor:C.line}}>
      {links.map(item=>{
        const isSel = selected(item.path);
        return <Pressable key={item.path} accessibilityRole="link" accessibilityLabel={item.label} accessibilityState={{selected:isSel}} onPress={()=>navigate(item.path)}
          style={{flex:1,minHeight:64,alignItems:'center',justifyContent:'center',gap:4}}>
          <MaterialCommunityIcons name={item.icon} color={isSel?C.ink:'#8E949D'} size={22}/>
          <T style={{fontSize:10,lineHeight:14,color:isSel?C.ink:'#8E949D',fontFamily:isSel?'DMSansBold':'DMSansMedium'}}>{item.label}</T>
        </Pressable>;
      })}
    </View>}
  </View>;
}
