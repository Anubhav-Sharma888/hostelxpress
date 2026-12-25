import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View, ViewStyle} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AUTH_MODE} from '../api';
import {DEFAULT_HOSTEL, HOSTELS, hostelName} from '../campus';
import {QA_PREVIEW} from '../qa';
import {HostelPicker} from '../components/HostelPicker';
import {RoverCutaway} from '../components/RoverCutaway';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {Wordmark} from '../components/AppShell';
import {HM} from '../model';
import {useApp} from '../state';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, Mono, T} from '../ui';

const WEB_BLUR_16: ViewStyle = Platform.OS === 'web'
  ? ({backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)'} as unknown as ViewStyle)
  : {shadowColor: '#0D1117', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: {width: 0, height: 3}, elevation: 2};

const SIGNIN = {
  border: '#D6DCE3',
  inputBg: '#F4F6F8',
  inputBorder: '#CBD5E1',
  hudBg: '#FFFFFFDC',
  brassTint: `${HM.brass}1C`,
  brassBorder: `${HM.brass}55`,
  carbonTint: `${HM.carbon}0B`,
} as const;

function DemoForm({hostel, setHostel}: {hostel: string; setHostel: (value: string) => void}) {
  const {signIn} = useApp();
  const [name, setName] = useState('Anubhav');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(targetName = name, targetHostel = hostel, nextRoute: '/' | '/merchant' = '/') {
    if (busy || !targetName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(targetName.trim(), targetHostel);
      router.replace(nextRoute as never);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{gap: 16}}>
      <View>
        <Label style={{color: HM.muted}}>Student Name</Label>
        <TextInput
          testID="name-input"
          accessibilityLabel="Your name"
          autoComplete="name"
          textContentType="givenName"
          value={name}
          onChangeText={setName}
          placeholderTextColor={HM.muted}
          maxLength={80}
          returnKeyType="next"
          style={[
            common.input,
            {
              marginTop: 6,
              backgroundColor: SIGNIN.inputBg,
              borderColor: SIGNIN.inputBorder,
              color: HM.ink,
            },
          ]}
        />
      </View>
      <HostelPicker hostel={hostel} setHostel={setHostel} note="Choose your hostel drop-off point." />
      {error && <ErrorNotice message={error} />}
      <Button
        variant="primary"
        icon="arrow-forward-outline"
        onPress={() => void submit()}
        loading={busy}
        disabled={!name.trim()}
        testID="sign-in-submit"
        accessibilityLabel="Sign in to Mission Console"
      >
        Continue to HostelXpress
      </Button>

      <View
        style={{
          marginTop: 4,
          padding: 14,
          borderRadius: 16,
          backgroundColor: SIGNIN.inputBg,
          borderWidth: 1,
          borderColor: SIGNIN.border,
          gap: 10,
        }}
      >
        <View style={common.between}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: HM.ink}}>Quick Demo Access</T>
          <Mono style={{fontSize: 10, letterSpacing: 1, color: HM.brassTextDark}}>LOCAL DEMO</Mono>
        </View>
        <View style={{gap: 8}}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fast track as Student Alex"
            disabled={busy}
            onPress={() => void submit('Alex Rivers', 'ratan-tata', '/')}
            style={({pressed}) => ({
              minHeight: 50,
              padding: 12,
              borderRadius: 12,
              backgroundColor: HM.porcelain,
              borderWidth: 1,
              borderColor: SIGNIN.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: SIGNIN.carbonTint,
                  borderWidth: 1,
                  borderColor: SIGNIN.inputBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="person-outline" size={16} color={HM.ink} />
              </View>
              <View>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: HM.ink}}>Student Demo</T>
                <T style={{fontSize: 11, color: HM.muted}}>Alex · {hostelName('ratan-tata')}</T>
              </View>
            </View>
            <Icon name="chevron-forward-outline" size={16} color={HM.muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fast track as Merchant Domino's"
            disabled={busy}
            onPress={() => void submit('Merchant Staff', 'ratan-tata', '/merchant')}
            style={({pressed}) => ({
              minHeight: 50,
              padding: 12,
              borderRadius: 12,
              backgroundColor: HM.porcelain,
              borderWidth: 1,
              borderColor: SIGNIN.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: SIGNIN.brassTint,
                  borderWidth: 1,
                  borderColor: SIGNIN.brassBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="storefront-outline" size={16} color={HM.brassTextDark} />
              </View>
              <View>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: HM.ink}}>Merchant Staff</T>
                <T style={{fontSize: 11, color: HM.muted}}>Open Campus Merchant Queue</T>
              </View>
            </View>
            <Icon name="chevron-forward-outline" size={16} color={HM.muted} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function RealForm({hostel, setHostel}: {hostel: string; setHostel: (value: string) => void}) {
  const {signIn, signUp} = useApp();
  const [create, setCreate] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy || !email.trim() || !password || (create && !name.trim())) return;
    setBusy(true);
    setError(null);
    try {
      if (create) await signUp(email.trim(), password, name, hostel);
      else await signIn(email.trim(), password);
      router.replace('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{gap: 12}}>
      {create && (
        <View>
          <Label style={{color: HM.muted}}>Your name</Label>
          <TextInput
            testID="name-input"
            accessibilityLabel="Your name"
            autoComplete="name"
            textContentType="name"
            value={name}
            onChangeText={setName}
            placeholderTextColor={HM.muted}
            maxLength={80}
            returnKeyType="next"
            style={[
              common.input,
              {
                marginTop: 6,
                backgroundColor: SIGNIN.inputBg,
                borderColor: SIGNIN.inputBorder,
                color: HM.ink,
              },
            ]}
          />
        </View>
      )}
      <View>
        <Label style={{color: HM.muted}}>Campus Email</Label>
        <TextInput
          testID="email-input"
          accessibilityLabel="Email"
          autoComplete="email"
          keyboardType="email-address"
          autoCapitalize="none"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
          maxLength={254}
          returnKeyType="next"
          placeholder="name@campus.edu"
          placeholderTextColor={HM.muted}
          style={[
            common.input,
            {
              marginTop: 6,
              backgroundColor: SIGNIN.inputBg,
              borderColor: SIGNIN.inputBorder,
              color: HM.ink,
            },
          ]}
        />
      </View>
      <View>
        <Label style={{color: HM.muted}}>Password</Label>
        <TextInput
          testID="password-input"
          accessibilityLabel="Password"
          secureTextEntry
          autoComplete={create ? 'new-password' : 'current-password'}
          textContentType={create ? 'newPassword' : 'password'}
          value={password}
          onChangeText={setPassword}
          placeholderTextColor={HM.muted}
          maxLength={72}
          returnKeyType="go"
          returnKeyLabel={create ? 'Create account' : 'Sign in'}
          onSubmitEditing={() => void submit()}
          style={[
            common.input,
            {
              marginTop: 6,
              backgroundColor: SIGNIN.inputBg,
              borderColor: SIGNIN.inputBorder,
              color: HM.ink,
            },
          ]}
        />
      </View>
      {create && <HostelPicker hostel={hostel} setHostel={setHostel} note="Choose one of the six campus hostels." />}
      {error && <ErrorNotice message={error} />}
      <Button
        variant="primary"
        icon="arrow-forward-outline"
        onPress={() => void submit()}
        loading={busy}
        disabled={!email.trim() || !password || (create && !name.trim())}
        testID={create ? 'sign-up-submit' : 'sign-in-submit'}
        accessibilityLabel={create ? 'Create account' : busy ? 'Signing in' : 'Sign in'}
      >
        {create ? 'Create Account' : busy ? 'Signing in…' : 'Sign In'}
      </Button>
      <Pressable
        accessibilityRole="link"
        testID="mode-toggle"
        accessibilityLabel={create ? 'Sign in instead' : 'Create an account'}
        onPress={() => {
          setCreate(!create);
          setError(null);
        }}
        style={{alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center'}}
      >
        <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: HM.ink}}>
          {create ? 'Already registered? Sign in' : 'New student? Create an account'}
        </T>
      </Pressable>
    </View>
  );
}

export default function SignIn() {
  const {enterQaPreview} = useApp();
  const insets = useSafeAreaInsets();
  const {height, width} = useWindowDimensions();
  const compactPhone = width < 440 || height < 880;
  const [hostel, setHostel] = useState<string>(DEFAULT_HOSTEL);

  return (
    <KeyboardAvoidingView behavior="padding" style={{flex: 1, backgroundColor: HM.mist}}>
      <SurfaceGradient from={HM.mistTop} to={HM.mist} radialAccent={HM.brass} radialOpacity={0.1} style={{flex: 1}}>
        <View
          style={[
            {
              paddingTop: Math.max(insets.top, 6),
              minHeight: (compactPhone ? 52 : 62) + Math.max(insets.top, 6),
              paddingHorizontal: compactPhone ? 14 : 18,
              backgroundColor: SIGNIN.hudBg,
              borderBottomWidth: 1,
              borderBottomColor: SIGNIN.border,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            WEB_BLUR_16,
          ]}
        >
          <Wordmark
            status={AUTH_MODE === 'real' ? 'online' : 'preview'}
          />
          <View
            style={{
              backgroundColor: SIGNIN.inputBg,
              borderRadius: 999,
              paddingVertical: 5,
              paddingHorizontal: 11,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: SIGNIN.border,
            }}
          >
            <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: HM.jadeDark}} />
            <Mono style={{fontSize: 10, letterSpacing: 0.8, color: HM.ink}}>
              {HOSTELS.length} HOSTELS · ₹10
            </Mono>
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            padding: compactPhone ? 12 : 18,
            paddingBottom: Platform.OS === 'android' ? Math.max(insets.bottom, 48) : 34 + insets.bottom,
            alignItems: 'center',
          }}
        >
          <View style={{width: '100%', maxWidth: 464, gap: compactPhone ? 10 : 16}}>
            <View
              style={{
                backgroundColor: HM.porcelain,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: SIGNIN.border,
                overflow: 'hidden',
              }}
            >
              <RoverCutaway
                compact
                showBayStrip={!compactPhone}
                interactive={false}
                stale={false}
                stageLabel="GATE 2 HUB · STANDBY"
                style={compactPhone ? {height: 112, borderRadius: 0, borderWidth: 0} : undefined}
              />
              <View style={{paddingHorizontal: compactPhone ? 14 : 20, paddingBottom: compactPhone ? 10 : 18, paddingTop: compactPhone ? 8 : 10, gap: 2, borderTopWidth: 1, borderTopColor: SIGNIN.border}}>
                <Mono bold style={{fontSize: 9.5, letterSpacing: 1.2, color: HM.brassTextDark}}>
                  AUTONOMOUS CAMPUS ROVER
                </Mono>
                <Heading style={{fontFamily: 'SpaceGroteskBold', fontSize: compactPhone ? 20 : 24, lineHeight: compactPhone ? 24 : 30, color: HM.ink}}>
                  Gate 2 to your hostel.
                </Heading>
                {compactPhone ? null : (
                  <T style={{fontSize: 13, lineHeight: 19, color: HM.muted}}>
                    {AUTH_MODE === 'demo'
                      ? 'Sign in with a name or use quick demo access below.'
                      : 'Sign in with your campus account to book and track rover deliveries.'}
                  </T>
                )}
              </View>
            </View>

            <Card style={{gap: compactPhone ? 12 : 18, padding: compactPhone ? 14 : 18, backgroundColor: HM.porcelain, borderColor: SIGNIN.border}}>
              {QA_PREVIEW && (
                <View
                  style={{
                    padding: compactPhone ? 10 : 16,
                    borderRadius: 14,
                    backgroundColor: SIGNIN.inputBg,
                    borderWidth: 1,
                    borderColor: SIGNIN.brassBorder,
                    gap: compactPhone ? 6 : 10,
                  }}
                >
                  <View style={[common.between, {flexWrap: 'wrap', rowGap: 4}]}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 7}}>
                      <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: HM.brass}} />
                      <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: HM.ink}}>QA Preview Mode</T>
                    </View>
                    <Mono numberOfLines={1} style={{fontSize: 10, color: HM.muted}}>Offline · Local only</Mono>
                  </View>
                  {compactPhone ? null : (
                    <T style={{fontSize: 12, lineHeight: 17, color: HM.muted}}>
                      Explore the app with local sample orders without signing in.
                    </T>
                  )}
                  <Button
                    variant="brass"
                    small
                    icon="play-skip-forward-outline"
                    onPress={() => {
                      enterQaPreview();
                      router.replace('/');
                    }}
                    testID="qa-skip-sign-in"
                    accessibilityLabel="Skip sign-in for testing"
                  >
                    Skip sign-in for testing
                  </Button>
                </View>
              )}
              {AUTH_MODE === 'real' ? <RealForm hostel={hostel} setHostel={setHostel} /> : <DemoForm hostel={hostel} setHostel={setHostel} />}
            </Card>

            <View
              style={{
                alignSelf: 'center',
                backgroundColor: HM.porcelain,
                borderWidth: 1,
                borderColor: SIGNIN.border,
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Icon name="moon-outline" color={HM.brassTextDark} size={15} />
              <T style={{fontSize: 11, color: HM.muted}}>
                Curfew porch drop-off policy <T style={{fontFamily: 'DMSansBold', color: HM.ink}}>(1:30 AM – 6:00 AM)</T>
              </T>
            </View>
          </View>
        </ScrollView>
      </SurfaceGradient>
    </KeyboardAvoidingView>
  );
}
