import React, {ComponentProps, useState} from 'react';
import {Image, Pressable, View} from 'react-native';
import {router} from 'expo-router';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {BookModal} from '../components/BookModal';
import {hostelName} from '../campus';
import {COLORS as C, FLOW, formatAmount, isActive, shortId, STATUS_COPY} from '../model';
import {useApp} from '../state';
import {Button, Card, ErrorNotice, Heading, Icon, Label, Loading, T} from '../ui';

export default function Overview() {
  const {user,session,orders,loading,error,refresh,updatedAt} = useApp();
  const [booking,setBooking] = useState(false);
  const [preview,setPreview] = useState<'idle'|'active'|null>(null);
  const active = orders.find(isActive);
  const showActive = !!active && preview !== 'idle';
  const sampleMode = session?.mode === 'qa-preview' || session?.mode === 'demo';
  const openDelivery = () => {
    if (active) router.push({pathname:'/order/[id]',params:{id:active.id}});
  };
  if (!session) return <Loading/>;
  const services: {title:string; subtitle:string; icon:ComponentProps<typeof MaterialCommunityIcons>['name']; action:()=>void; testID?:string}[] = [
    {title:'Night Delivery Window',subtitle:'After Hours food & tuck shop',icon:'moon-waning-crescent',action:()=>router.push('/afterhours' as never),testID:'afterhours-open'},
    {title:'Campus Dropoff Rules',subtitle:'Cargo guidance, payment & collection',icon:'clipboard-list-outline',action:()=>router.push('/help')},
    {title:'Delivery history',subtitle:'View '+orders.filter(order=>!isActive(order)).length+' past deliveries',icon:'receipt-text-outline',action:()=>router.push('/history')},
  ];
  return <View style={{gap:18}}>
    {sampleMode && <View style={{gap:6}}>
      <View style={{flexDirection:'row',padding:4,borderRadius:16,backgroundColor:C.stone}}>
        {(['idle','active'] as const).map(state=>{
          const isSel = (preview || (active?'active':'idle'))===state;
          return <Pressable key={state} accessibilityRole="button"
            accessibilityState={{selected:isSel}}
            onPress={()=>setPreview(state)} style={{flex:1,minHeight:44,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:isSel?C.white:'transparent'}}>
            <T style={{fontFamily:isSel?'DMSansBold':'DMSansMedium',fontSize:12,color:isSel?C.ink:C.muted}}>{state==='idle'?'Idle State':'Active Delivery'}</T>
          </Pressable>;
        })}
      </View>
      <T style={{fontSize:11,lineHeight:16,color:C.muted}}>QA preview · Sample orders only. Payments and rover movement are simulated.</T>
    </View>}
    {error && <ErrorNotice message={error} retry={()=>void refresh()}/>}
    {session.mode==='real' && user && !user.hostel_block && <Card style={{padding:18,gap:10}}>
      <T style={{fontFamily:'DMSansBold',fontSize:14}}>Add your hostel to make booking faster.</T>
      <Button small variant="secondary" onPress={()=>router.push('/profile?edit=1')} testID="profile-complete-cta">Complete your profile</Button>
    </Card>}
    {loading && !updatedAt ? <Loading/> : <>
      {showActive && active ? <>
        <Card style={{padding:0,overflow:'hidden'}}>
          <View style={{backgroundColor:C.stone,height:172,overflow:'hidden'}}>
            <Image source={require('../../assets/rover-studio/rover-daylight.png')} style={{width:'100%',height:'114%',marginTop:'-4%'}} resizeMode="cover" accessibilityLabel="Autonomous HostelXpress delivery rover"/>
            <View style={{position:'absolute',top:12,left:14,backgroundColor:'#FFFFFFEE',paddingHorizontal:11,paddingVertical:5,borderRadius:999,flexDirection:'row',alignItems:'center',gap:6}}>
              <View style={{width:7,height:7,borderRadius:4,backgroundColor:C.orange}}/>
              <T style={{fontFamily:'DMSansBold',fontSize:11,color:C.ink}}>{STATUS_COPY[active.status].label}</T>
            </View>
            <View style={{position:'absolute',top:12,right:14,backgroundColor:'#131518E6',paddingHorizontal:10,paddingVertical:5,borderRadius:999}}>
              <T style={{fontFamily:'DMSansBold',fontSize:10,color:C.white}}>{shortId(active.id)}</T>
            </View>
          </View>
          <View style={{padding:20,gap:14}}>
            <View style={{gap:4}}>
              <Label style={{color:C.orange}}>Active delivery</Label>
              <Heading style={{fontSize:22,lineHeight:28}}>Delivery to {hostelName(active.destination_hostel_block)}</Heading>
              <T style={{color:C.muted,fontSize:12,lineHeight:18}}>{session.mode==='real' && active.is_demo ? 'Test booking saved in staging. No rover or payment is assigned.' : STATUS_COPY[active.status].description}</T>
            </View>
            <View style={{height:5,borderRadius:99,backgroundColor:C.pale,overflow:'hidden'}}>
              <View style={{height:5,borderRadius:99,backgroundColor:C.orange,width:`${Math.max(1,FLOW.indexOf(active.status)+1)/FLOW.length*100}%`}}/>
            </View>
            <View style={{flexDirection:'row',padding:12,borderRadius:14,backgroundColor:C.pale}}>
              {[{title:'Bay Locker',value:active.compartment_id?'Bay #'+active.compartment_id:'Awaiting'},
                {title:'Fare',value:formatAmount(active.amount)+(active.payment_status==='Captured'||active.payment_status==='SimPaid'?' Paid':' Due')},
                {title:'Rover',value:active.bot?.id.slice(0,8)||'Awaiting'}].map(item=><View key={item.title} style={{flex:1,alignItems:'center',gap:3}}>
                <T style={{fontSize:10,color:C.muted}}>{item.title}</T><T style={{fontSize:12,fontFamily:'DMSansBold',textAlign:'center'}}>{item.value}</T>
              </View>)}
            </View>
            <Button icon="arrow-forward-outline" prominent onPress={openDelivery} accessibilityLabel="Open active delivery">Track Delivery</Button>
          </View>
        </Card>
        <Card style={{padding:18,gap:10}}>
          <Heading style={{fontSize:16,lineHeight:22}}>Rover Pod Hatch</Heading>
          {[1,2,3].map(bay=><View key={bay} style={{padding:13,borderRadius:14,backgroundColor:active.compartment_id===bay?C.peach:C.pale,flexDirection:'row',alignItems:'center',gap:10}}>
            <Icon name={active.compartment_id===bay?'radio-button-on-outline':'lock-closed-outline'} color={active.compartment_id===bay?C.orange:C.muted} size={18}/>
            <T style={{flex:1,fontSize:13,fontFamily:'DMSansBold'}}>Bay {bay} ({['Upper','Center','Lower'][bay-1]} Hatch)</T>
            <T style={{fontSize:11,color:active.compartment_id===bay?C.orange:C.muted}}>{active.compartment_id===bay?'Your parcel':'Private bay'}</T>
          </View>)}
        </Card>
        <Button variant="secondary" onPress={()=>setBooking(true)} testID="booking-open" accessibilityLabel="Book a delivery">Book Another Delivery (₹10)</Button>
      </> : <Card style={{padding:0,overflow:'hidden'}}>
        <View style={{height:224,backgroundColor:C.stone,overflow:'hidden'}}>
          <Image source={require('../../assets/rover-studio/rover-daylight.png')} style={{width:'100%',height:'114%',marginTop:'-5%'}} resizeMode="cover" accessibilityLabel="Hyper-realistic daylight studio HostelXpress campus delivery rover"/>
          <View style={{position:'absolute',top:14,left:14,right:14,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
            <View style={{backgroundColor:'#FFFFFFEE',borderRadius:999,paddingHorizontal:11,paddingVertical:6,flexDirection:'row',gap:6,alignItems:'center'}}>
              <View style={{width:7,height:7,borderRadius:4,backgroundColor:C.teal}}/>
              <T style={{fontSize:11,fontFamily:'DMSansBold',color:C.ink}}>{user?.hostel_block ? hostelName(user.hostel_block) : 'Gate 2 Campus Hub'}</T>
            </View>
            <View style={{backgroundColor:'#FFFFFFEE',borderRadius:999,paddingHorizontal:10,paddingVertical:6}}>
              <T style={{fontSize:11,fontFamily:'DMSansBold',color:C.muted}}>₹10 flat</T>
            </View>
          </View>
        </View>
        <View style={{padding:22,gap:14,backgroundColor:C.white}}>
          <View style={{gap:5}}>
            <Heading style={{fontFamily:'JakartaExtraBold',fontSize:28,lineHeight:34,letterSpacing:-.8}}>Gate 2 <T style={{fontSize:28,color:C.orange}}>→</T> Your Hostel.</Heading>
            <T style={{fontSize:13,lineHeight:20,color:C.muted}}>Food parcel, laundry, or courier waiting at Gate 2? Dispatch our autonomous campus rover straight to your hostel porch.</T>
          </View>
          <Button icon="arrow-forward-outline" prominent onPress={()=>setBooking(true)} testID="booking-open" accessibilityLabel="Book a delivery">Book a Delivery (₹10)</Button>
        </View>
      </Card>}
      {preview==='active' && !active && <T style={{color:C.muted,fontSize:12}}>No active sample delivery. Book one to preview the delivery flow.</T>}
      <View style={{gap:10}}>
        <Label style={{marginLeft:4}}>Campus Services</Label>
        <Card style={{padding:0,overflow:'hidden'}}>
          {services.map((service,index)=><View key={service.title}>
            <Pressable accessibilityRole="button" accessibilityLabel={service.title} onPress={service.action} testID={service.testID}
              style={({pressed})=>({paddingHorizontal:18,paddingVertical:15,flexDirection:'row',gap:14,alignItems:'center',minHeight:68,opacity:pressed?0.75:1})}>
              <View style={{width:42,height:42,borderRadius:13,backgroundColor:C.pale,alignItems:'center',justifyContent:'center'}}>
                <MaterialCommunityIcons name={service.icon} color={C.ink} size={21}/>
              </View>
              <View style={{flex:1}}><T style={{fontFamily:'DMSansBold',fontSize:14,lineHeight:20}}>{service.title}</T><T style={{fontSize:12,lineHeight:17,color:C.muted}}>{service.subtitle}</T></View>
              <Icon name="chevron-forward-outline" color={C.muted} size={17}/>
            </Pressable>
            {index<services.length-1 && <View style={{height:1,backgroundColor:C.line,marginLeft:74}}/>}
          </View>)}
        </Card>
      </View>
      <View style={{padding:16,borderRadius:18,backgroundColor:C.pale,flexDirection:'row',gap:12,alignItems:'center',borderWidth:1,borderColor:C.line}}>
        <Icon name="information-circle-outline" color={C.ink} size={20}/>
        <T style={{fontSize:12,lineHeight:18,color:C.muted,flex:1}}>Ordering via Swiggy, Zomato, or Amazon? Set your drop address to &quot;Gate 2 HostelXpress Desk&quot; and book a rover for any of the six campus hostels.</T>
      </View>
    </>}
    {booking && <BookModal initialHostel={user?.hostel_block||undefined} onClose={()=>setBooking(false)}/>}
  </View>;
}
