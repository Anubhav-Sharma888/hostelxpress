import React, {useState} from 'react';
import {Linking, Pressable, View} from 'react-native';
import {router} from 'expo-router';
import {AUTH_MODE} from '../api';
import {COLORS as C} from '../model';
import {Card, Heading, Icon, Label, PageTitle, T} from '../ui';

const supportPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE?.trim() ?? '';
const hasSupportPhone = /^\+[1-9]\d{7,14}$/.test(supportPhone);

const items: {q: string; a: string; aReal?: string; tag: string}[] = [
  {
    q: 'Rover arrived but compartment latch hasn’t released?',
    tag: 'HARDWARE LOCK',
    a: 'Keep the compartment closed. Payment confirmation and physical latch release are separate hardware events. The rover acknowledges unlock over optical/hall-effect sensors. If the lid does not pop open within 15 seconds of confirmed payment, call HostelXpress support.',
    aReal: 'Keep the compartment closed. Payment confirmation and physical latch release are separate events. Wait for the order screen to confirm that your bay is open. If it stays closed, call HostelXpress support.',
  },
  {
    q: 'When do I pay the ₹10 fee?',
    tag: 'PAYMENT',
    a: 'Pay only after the parcel arrives. In the current demo the QR is nonpayable, and the explicitly labelled simulation records a test payment. A live delivery must use a verified Razorpay payment before the backend requests an unlock.',
    aReal: 'Pay only after the parcel arrives. Your Razorpay payment and HostelXpress pickup OTP 2 must both be verified before the backend authorizes your assigned inner lid.',
  },
  {
    q: 'Why does tracking say “Telemetry stale”?',
    tag: 'TELEMETRY',
    a: 'The app marks rover telemetry stale after 15 seconds without an MQTT pulse. It preserves the last received status and never invents fake GPS coordinates or ETAs. The campus schematic provides stage progress, not live satellite routing.',
  },
  {
    q: 'What if my rider misses the 5-minute loading window?',
    tag: 'DISPATCH',
    a: 'The server automatically releases the reserved compartment if loading is not completed within 5 minutes at Gate 2. Once loaded, departure occurs when all three bays are full or the dispatch countdown expires.',
  },
  {
    q: 'What are the Night Delivery Curfew Rules (1:30 AM - 6:00 AM)?',
    tag: 'CURFEW',
    a: 'Autonomous rovers operate 24/7 during campus curfew. Parcels and late-night tuck shop orders are dropped exclusively at designated hostel security porches. Roaming outside hostel gates during curfew is strictly avoided.',
  },
  {
    q: 'What happens to incident security camera footage?',
    tag: 'SAFETY & RETENTION',
    a: 'Rover cameras record a rolling buffer during transit. Confirmed lid re-closure after safe retrieval permits buffer deletion. A forced lid, collision, or uncollected bay preserves the last 2 minutes for authorized campus security review.',
    aReal: 'Cameras record a rolling buffer until collection is confirmed. Tamper or collision triggers retain footage for operator review.',
  },
];

export default function Help() {
  const [open, setOpen] = useState<number | null>(0);
  const [dialError, setDialError] = useState(false);

  return (
    <View style={{gap: 18}}>
      <PageTitle
        eyebrow="HostelXpress support"
        title="Help & History"
        description="Call campus support, review past deliveries, or check common answers."
      />

      <View style={{flexDirection: 'row', gap: 12, flexWrap: 'wrap'}}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Call HostelXpress support"
          accessibilityState={{disabled: !hasSupportPhone}}
          disabled={!hasSupportPhone}
          onPress={() => {
            setDialError(false);
            void Linking.openURL('tel:' + supportPhone).catch(() => setDialError(true));
          }}
          style={({pressed}) => ({
            flex: 1, minWidth: 230, borderRadius: 22, backgroundColor: C.dark,
            padding: 20, gap: 12, opacity: pressed ? 0.85 : 1,
          })}
        >
          <View style={{width: 40, height: 40, borderRadius: 12, backgroundColor: '#1E2126', alignItems: 'center', justifyContent: 'center'}}>
            <Icon name="call" size={20} color={C.orange} />
          </View>
          <View>
            <Heading style={{fontSize: 17, lineHeight: 23, color: C.white}}>HostelXpress support</Heading>
            <T style={{fontSize: 12, color: '#9CA3AF', marginTop: 2}}>
              {hasSupportPhone ? supportPhone : 'Support phone unavailable in this build'}
            </T>
            {dialError && <T accessibilityRole="alert" style={{fontSize: 12, color: '#FDBA74'}}>Open your phone app to call this number.</T>}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/history')}
          style={({pressed}) => ({
            flex: 1, minWidth: 230, borderRadius: 22, backgroundColor: C.white, borderWidth: 1, borderColor: C.line,
            padding: 20, gap: 12, opacity: pressed ? 0.85 : 1,
          })}
        >
          <View style={{width: 40, height: 40, borderRadius: 12, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center'}}>
            <Icon name="receipt-outline" size={20} color={C.ink} />
          </View>
          <View>
            <Heading style={{fontSize: 17, lineHeight: 23}}>Delivery history</Heading>
            <T style={{fontSize: 12, color: C.muted, marginTop: 2}}>Review completed and failed deliveries.</T>
          </View>
        </Pressable>
      </View>

      <View style={{gap: 10}}>
        <Label style={{marginLeft: 4}}>Troubleshooting Guide</Label>
        <Card style={{padding: 0, overflow: 'hidden'}}>
          {items.map((item, i) => (
            <View key={item.q}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{expanded: open === i}}
                aria-expanded={open === i}
                accessibilityLabel={item.q}
                onPress={() => setOpen(open === i ? null : i)}
                style={{padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 54}}
              >
                <View style={{flex: 1, minWidth: 0, gap: 4}}>
                  <Label style={{fontSize: 9, color: C.orange}}>{item.tag}</Label>
                  <T style={{fontFamily: 'DMSansBold', fontSize: 14, lineHeight: 20}}>{item.q}</T>
                </View>
                <Icon name={open === i ? 'chevron-up-outline' : 'chevron-down-outline'} size={18} color={C.muted} />
              </Pressable>
              {open === i && (
                <View style={{paddingHorizontal: 18, paddingBottom: 18}}>
                  <T style={{color: C.muted, fontSize: 13, lineHeight: 21}}>
                    {AUTH_MODE === 'real' && item.aReal ? item.aReal : item.a}
                  </T>
                </View>
              )}
              {i < items.length - 1 && <View style={{height: 1, backgroundColor: C.line, marginLeft: 18}} />}
            </View>
          ))}
        </Card>
      </View>
    </View>
  );
}
