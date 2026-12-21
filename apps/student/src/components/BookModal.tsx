import React, {useEffect, useState} from 'react';
import {AccessibilityInfo, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {newRequestId} from '../api';
import {HOSTELS, hostelName, isCampusHostel} from '../campus';
import {HostelPicker} from './HostelPicker';
import {COLORS as C} from '../model';
import {useApp} from '../state';
import {Wordmark} from './AppShell';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, T} from '../ui';

export function BookModal({onClose,initialHostel}: {onClose:()=>void;initialHostel?:string}) {
  const {user,createOrder} = useApp();
  const {width} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const mobile = width < 720;
  const initialDestination = initialHostel || user?.hostel_block || '';
  const [hostel,setHostel] = useState(isCampusHostel(initialDestination) ? initialDestination : '');
  const [room,setRoom] = useState('');
  const [carrier,setCarrier] = useState('Amazon');
  const [label,setLabel] = useState('');
  const [key] = useState(newRequestId);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState<string|null>(null);
  const [reduceMotion,setReduceMotion] = useState(false);
  const bookingLabel = [carrier,label.trim(),room.trim()].filter(Boolean).join(' · ');
  const valid = isCampusHostel(hostel) && !!label.trim() && !!room.trim() && bookingLabel.length<=80;
  useEffect(()=>{
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(()=>undefined);
  },[]);
  async function submit() {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const order = await createOrder(bookingLabel,hostel,key);
      onClose();
      router.push({pathname:'/order/[id]',params:{id:order.id}});
    } catch(err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <Modal transparent animationType={reduceMotion?'none':'fade'} onRequestClose={()=>{if(!busy)onClose();}}>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
      style={{flex:1,backgroundColor:mobile?C.canvas:'#11131580',alignItems:'center',justifyContent:'center',padding:mobile?0:20}}>
      <View accessibilityViewIsModal style={{width:'100%',maxWidth:mobile?undefined:540,height:mobile?'100%':undefined,maxHeight:'100%',backgroundColor:C.canvas,borderRadius:mobile?0:26,overflow:'hidden',paddingTop:mobile?insets.top:0}}>
        <View style={{minHeight:64,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.canvas,borderBottomWidth:1,borderBottomColor:C.line}}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close booking" disabled={busy} onPress={onClose}
            style={{width:40,height:40,borderRadius:20,backgroundColor:C.white,borderWidth:1,borderColor:C.line,alignItems:'center',justifyContent:'center'}}>
            <Icon name="arrow-back-outline" size={20} color={C.ink}/>
          </Pressable>
          <View style={{flex:1}}><Wordmark small/></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications and alerts" disabled={busy} onPress={()=>{onClose();router.push('/help');}}
            style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}>
            <Icon name="help-circle-outline" color={C.muted} size={22}/>
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:18,gap:16,paddingBottom:28}}>
          <View style={{gap:4}}>
            <Heading style={{fontSize:26,lineHeight:32}}>Where to?</Heading>
            <T style={{fontSize:13,color:C.muted}}>Pickup from Gate 2 Fixed Hub to any of the {HOSTELS.length} campus hostels.</T>
          </View>
          <Card style={{padding:16,gap:10}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
              <View style={{width:8,height:8,borderRadius:4,backgroundColor:C.ink}}/>
              <View style={{flex:1}}><T style={{fontFamily:'DMSansBold',fontSize:13}}>Gate 2 · Fixed Parcel Hub</T><T style={{fontSize:11,color:C.muted}}>Couriers hand off packages to loading bay rovers here</T></View>
            </View>
            <View style={common.divider}/>
            <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
              <View style={{width:8,height:8,borderRadius:2,backgroundColor:C.orange}}/>
              <T style={{fontFamily:'DMSansBold',fontSize:13,color:hostel?C.ink:C.muted}}>{hostel?hostelName(hostel):'Select destination hostel below'}</T>
            </View>
          </Card>
          <Card style={{padding:18,gap:14}}>
            <View style={common.between}><Heading style={{fontSize:17,lineHeight:23}}>Destination Hostel</Heading><Label>Step 1 of 2</Label></View>
            <HostelPicker hostel={hostel} setHostel={setHostel}
              label="Campus hostels" note="Choose your hostel before confirming." />
            <View style={{gap:6}}>
              <T style={{fontFamily:'DMSansBold',fontSize:12,color:C.muted}}>Room &amp; Wing details</T>
              <View style={{justifyContent:'center'}}>
                <TextInput testID="room-input" accessibilityLabel="Room and Wing details" value={room} onChangeText={setRoom} editable={!busy}
                  placeholder="e.g. Room 304, Wing A" placeholderTextColor={C.muted} maxLength={40} style={[common.input,{backgroundColor:C.white}]}/>
                <View pointerEvents="none" style={{position:'absolute',right:14}}><Icon name="keypad-outline" size={18} color={C.muted}/></View>
              </View>
            </View>
          </Card>
          <Card style={{padding:18,gap:14}}>
            <View style={common.between}><Heading style={{fontSize:17,lineHeight:23}}>Parcel Details</Heading><Label>Step 2 of 2</Label></View>
            <View style={{gap:6}}>
              <T style={{fontFamily:'DMSansBold',fontSize:12,color:C.muted}}>Courier Carrier</T>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>
                {['Amazon','Flipkart','Instamart','Bluedart','Other'].map(name=><Pressable key={name} accessibilityRole="button" accessibilityState={{selected:carrier===name}} onPress={()=>setCarrier(name)} disabled={busy}
                  style={{minHeight:42,paddingHorizontal:16,borderRadius:999,backgroundColor:carrier===name?C.ink:C.pale,justifyContent:'center'}}>
                  <T style={{fontFamily:'DMSansBold',fontSize:12,color:carrier===name?C.white:C.ink}}>{name}</T>
                </Pressable>)}
              </ScrollView>
            </View>
            <View style={{gap:6}}>
              <T style={{fontFamily:'DMSansBold',fontSize:12,color:C.muted}}>AWB / Delivery Slip ID</T>
              <View style={{justifyContent:'center'}}>
                <TextInput testID="booking-label" accessibilityLabel="Parcel label" placeholder="Tracking ID or parcel description" placeholderTextColor={C.muted}
                  value={label} onChangeText={setLabel} editable={!busy} maxLength={60} autoCapitalize="characters"
                  style={[common.input,{backgroundColor:C.white,fontFamily:'ManropeBold',fontSize:16}]}/>
                <View pointerEvents="none" style={{position:'absolute',right:14}}><Icon name="barcode-outline" size={18} color={C.muted}/></View>
              </View>
              <T style={{fontSize:11,lineHeight:16,color:bookingLabel.length>80?C.danger:C.muted}}>Saved parcel note ({bookingLabel.length}/80): {bookingLabel||'—'}</T>
              {bookingLabel.length>80 && <T accessibilityRole="alert" style={{color:C.danger,fontSize:12}}>Shorten the room details or tracking ID to 80 characters total.</T>}
            </View>
          </Card>
          <Card style={{padding:18,gap:10}}>
            <View style={common.between}><T style={{fontSize:13,color:C.muted}}>Gate 2 → Hostel autonomous dispatch</T><T style={{fontFamily:'DMSansBold'}}>₹10.00</T></View>
            <View style={common.between}><T style={{fontSize:13,color:C.muted}}>Surge surcharge</T><T style={{fontSize:12,color:C.teal,fontFamily:'DMSansBold'}}>₹0.00</T></View>
            <View style={common.divider}/>
            <View style={common.between}>
              <View><T style={{fontFamily:'DMSansBold',fontSize:15}}>Pay on arrival</T><T style={{fontSize:11,color:C.muted}}>Bay assigned automatically on confirmation</T></View>
              <Heading style={{fontSize:24,lineHeight:30}}>₹10</Heading>
            </View>
          </Card>
          {error && <ErrorNotice message={error}/>}
          <View style={{flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'}}><Icon name="shield-checkmark-outline" color={C.teal} size={17}/><T style={{fontSize:11,color:C.muted,flexShrink:1}}>Wait for confirmed unlock before collecting your parcel.</T></View>
        </ScrollView>
        <View style={{backgroundColor:C.white,padding:16,paddingBottom:16+(mobile?insets.bottom:0),borderTopWidth:1,borderTopColor:C.line,flexDirection:'row',alignItems:'center',gap:14}}>
          <View style={{minWidth:64}}><Label>Total</Label><Heading style={{fontSize:24,lineHeight:30}}>₹10</Heading></View>
          <View style={{flex:1}}><Button icon="arrow-forward-outline" variant="primary" onPress={()=>void submit()} loading={busy} disabled={!valid} testID="booking-submit">Confirm booking</Button></View>
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
