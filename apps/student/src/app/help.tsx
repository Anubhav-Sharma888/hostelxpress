import React, {useState} from 'react';
import {Linking, Pressable, useWindowDimensions, View} from 'react-native';
import {router} from 'expo-router';
import {AUTH_MODE} from '../api';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {COLORS as C} from '../model';
import {Card, Heading, Icon, Mono, PageTitle, T} from '../ui';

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
  const {width} = useWindowDimensions();
  const stacked = width < 600;
  const [open, setOpen] = useState<number | null>(0);
  const [dialError, setDialError] = useState(false);

  return (
    <View style={{gap: 18}}>
      <PageTitle
        eyebrow="HostelXpress support"
        title="Help & History"
        description="Call campus support, review past deliveries, or check common answers."
      />

      <View style={{flexDirection: stacked ? 'column' : 'row', gap: 12}}>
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
            ...(stacked ? {width: '100%' as const} : {flex: 1}),
            borderRadius: 20,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: C.hairline,
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <SurfaceGradient
            from="#FFF6F0"
            to={C.surface}
            radialAccent={C.orange}
            radialOpacity={0.09}
            style={{padding: 20, gap: 14, ...(stacked ? {} : {flex: 1})}}
          >
            <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap'}}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 13,
                  backgroundColor: C.peach,
                  borderWidth: 1,
                  borderColor: '#EA4E2444',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="call" size={20} color={C.orange} />
              </View>
              <Mono bold style={{fontSize: 9.5, letterSpacing: 0.9, color: hasSupportPhone ? '#0B6E4F' : '#475569', flexShrink: 1}}>
                {hasSupportPhone ? 'DIRECT LINE' : 'CONFIG PENDING'}
              </Mono>
            </View>
            <View style={{gap: 4}}>
              <Heading style={{fontFamily: 'SpaceGroteskBold', fontSize: 17, lineHeight: 23, color: C.ink}}>
                HostelXpress support
              </Heading>
              <Mono style={{fontSize: 11.5, color: '#334155'}}>
                {hasSupportPhone ? supportPhone : 'Support phone unavailable in this build'}
              </Mono>
              {dialError && (
                <T accessibilityRole="alert" style={{fontSize: 12, color: '#9A5108', marginTop: 4}}>
                  Open your phone app to call this number.
                </T>
              )}
            </View>
          </SurfaceGradient>
        </Pressable>

        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/history')}
          style={({pressed}) => ({
            ...(stacked ? {width: '100%' as const} : {flex: 1}),
            borderRadius: 20,
            backgroundColor: C.surface,
            borderWidth: 1,
            borderColor: C.line,
            padding: 20,
            gap: 14,
            opacity: pressed ? 0.88 : 1,
          })}
        >
          <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                backgroundColor: C.surfaceRaised,
                borderWidth: 1,
                borderColor: C.hairline,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="receipt-outline" size={20} color={C.ink} />
            </View>
            <Icon name="arrow-forward-outline" size={18} color={C.muted} />
          </View>
          <View style={{gap: 4}}>
            <Heading style={{fontFamily: 'SpaceGroteskBold', fontSize: 17, lineHeight: 23, color: C.ink}}>Delivery history</Heading>
            <T style={{fontSize: 12, color: C.muted}}>Review completed and failed deliveries.</T>
          </View>
        </Pressable>
      </View>

      <View style={{gap: 10}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4}}>
          <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: C.orange}} />
          <Mono style={{fontSize: 10, letterSpacing: 1.3, color: C.muted}}>
            COMMON QUESTIONS
          </Mono>
        </View>
        <Card style={{padding: 0, overflow: 'hidden', backgroundColor: C.surface, borderColor: C.line}}>
          {items.map((item, i) => {
            const expanded = open === i;
            return (
              <View key={item.q}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{expanded}}
                  aria-expanded={expanded}
                  accessibilityLabel={item.q}
                  onPress={() => setOpen(expanded ? null : i)}
                  style={({pressed}) => ({
                    padding: 18,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    minHeight: 58,
                    backgroundColor: expanded ? C.surfaceRaised : 'transparent',
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <View style={{flex: 1, minWidth: 0, gap: 4}}>
                    <Mono style={{fontSize: 9, letterSpacing: 1.2, color: C.orange}}>{item.tag}</Mono>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 14, lineHeight: 20, color: C.ink}}>
                      {item.q}
                    </T>
                  </View>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: C.surfaceDeep,
                      borderWidth: 1,
                      borderColor: expanded ? C.orange : C.line,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon
                      name={expanded ? 'chevron-up-outline' : 'chevron-down-outline'}
                      size={16}
                      color={expanded ? C.orange : C.muted}
                    />
                  </View>
                </Pressable>
                {expanded && (
                  <View style={{paddingHorizontal: 18, paddingBottom: 18, paddingTop: 4, backgroundColor: C.surfaceRaised}}>
                    <View
                      style={{
                        backgroundColor: C.surfaceDeep,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: C.line,
                        borderLeftWidth: 2,
                        borderLeftColor: C.orange,
                        padding: 14,
                      }}
                    >
                      <T style={{color: '#334155', fontSize: 13, lineHeight: 21}}>
                        {AUTH_MODE === 'real' && item.aReal ? item.aReal : item.a}
                      </T>
                    </View>
                  </View>
                )}
                {i < items.length - 1 && <View style={{height: 1, backgroundColor: C.line}} />}
              </View>
            );
          })}
        </Card>
      </View>
    </View>
  );
}
