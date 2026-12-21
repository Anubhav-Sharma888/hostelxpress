import React, {useState} from 'react';
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, ViewStyle} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AUTH_MODE} from '../api';
import {DEFAULT_HOSTEL, HOSTELS, hostelName} from '../campus';
import {QA_PREVIEW} from '../qa';
import {HostelPicker} from '../components/HostelPicker';
import {RoverCutaway} from '../components/RoverCutaway';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {Wordmark} from '../components/AppShell';
import {COLORS as C} from '../model';
import {useApp} from '../state';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, Mono, T} from '../ui';

const WEB_BLUR_16: ViewStyle = Platform.OS === 'web'
  ? ({backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)'} as unknown as ViewStyle)
  : {};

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
        <Label>Student Name</Label>
        <TextInput
          testID="name-input"
          accessibilityLabel="Your name"
          autoComplete="name"
          textContentType="givenName"
          value={name}
          onChangeText={setName}
          placeholderTextColor={C.muted}
          maxLength={80}
          returnKeyType="next"
          style={[
            common.input,
            {
              marginTop: 6,
              backgroundColor: C.surfaceDeep,
              borderColor: C.hairline,
              color: C.ink,
            },
          ]}
        />
      </View>
      <HostelPicker hostel={hostel} setHostel={setHostel} note="Choose your hostel drop-off point." />
      {error && <ErrorNotice message={error} />}
      <Button
        variant="orange"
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
          backgroundColor: C.surfaceDeep,
          borderWidth: 1,
          borderColor: C.line,
          gap: 10,
        }}
      >
        <View style={common.between}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink}}>Quick Demo Access</T>
          <Mono style={{fontSize: 10, letterSpacing: 1, color: C.orange}}>LOCAL DEMO</Mono>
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
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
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
                  backgroundColor: C.surfaceRaised,
                  borderWidth: 1,
                  borderColor: C.hairline,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="person-outline" size={16} color={C.ink} />
              </View>
              <View>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.ink}}>Student Demo</T>
                <T style={{fontSize: 11, color: C.muted}}>Alex · {hostelName('ratan-tata')}</T>
              </View>
            </View>
            <Icon name="chevron-forward-outline" size={16} color={C.muted} />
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
              backgroundColor: C.surface,
              borderWidth: 1,
              borderColor: C.line,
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
                  backgroundColor: C.peach,
                  borderWidth: 1,
                  borderColor: '#FF551F44',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="storefront-outline" size={16} color={C.orange} />
              </View>
              <View>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.ink}}>Merchant Staff</T>
                <T style={{fontSize: 11, color: C.muted}}>Open Campus Merchant Queue</T>
              </View>
            </View>
            <Icon name="chevron-forward-outline" size={16} color={C.muted} />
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
    <View style={{gap: 16}}>
      {create && (
        <View>
          <Label>Your name</Label>
          <TextInput
            testID="name-input"
            accessibilityLabel="Your name"
            autoComplete="name"
            textContentType="name"
            value={name}
            onChangeText={setName}
            placeholderTextColor={C.muted}
            maxLength={80}
            returnKeyType="next"
            style={[
              common.input,
              {
                marginTop: 6,
                backgroundColor: C.surfaceDeep,
                borderColor: C.hairline,
                color: C.ink,
              },
            ]}
          />
        </View>
      )}
      <View>
        <Label>Campus Email</Label>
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
          placeholderTextColor={C.muted}
          style={[
            common.input,
            {
              marginTop: 6,
              backgroundColor: C.surfaceDeep,
              borderColor: C.hairline,
              color: C.ink,
            },
          ]}
        />
      </View>
      <View>
        <Label>Password</Label>
        <TextInput
          testID="password-input"
          accessibilityLabel="Password"
          secureTextEntry
          autoComplete={create ? 'new-password' : 'current-password'}
          textContentType={create ? 'newPassword' : 'password'}
          value={password}
          onChangeText={setPassword}
          placeholderTextColor={C.muted}
          maxLength={72}
          returnKeyType="go"
          returnKeyLabel={create ? 'Create account' : 'Sign in'}
          onSubmitEditing={() => void submit()}
          style={[
            common.input,
            {
              marginTop: 6,
              backgroundColor: C.surfaceDeep,
              borderColor: C.hairline,
              color: C.ink,
            },
          ]}
        />
      </View>
      {create && <HostelPicker hostel={hostel} setHostel={setHostel} note="Choose one of the six campus hostels." />}
      {error && <ErrorNotice message={error} />}
      <Button
        variant="orange"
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
        <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink}}>
          {create ? 'Already registered? Sign in' : 'New student? Create an account'}
        </T>
      </Pressable>
    </View>
  );
}

export default function SignIn() {
  const {enterQaPreview} = useApp();
  const insets = useSafeAreaInsets();
  const [hostel, setHostel] = useState<string>(DEFAULT_HOSTEL);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{flex: 1, backgroundColor: C.canvas}}>
      <SurfaceGradient from="#131822" to={C.canvas} radialAccent={C.orange} radialOpacity={0.14} style={{flex: 1}}>
        <View
          style={[
            {
              paddingTop: insets.top,
              minHeight: 62 + insets.top,
              paddingHorizontal: 18,
              backgroundColor: C.hudBg,
              borderBottomWidth: 1,
              borderBottomColor: '#2A303B',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            WEB_BLUR_16,
          ]}
        >
          <Wordmark
            small
            subtitle="Gate 2 Campus Hub"
            status={AUTH_MODE === 'real' ? 'online' : 'preview'}
          />
          <View
            style={{
              backgroundColor: C.surfaceDeep,
              borderRadius: 999,
              paddingVertical: 5,
              paddingHorizontal: 11,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: C.line,
            }}
          >
            <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: C.teal}} />
            <Mono style={{fontSize: 10, letterSpacing: 0.8, color: C.ink}}>
              {HOSTELS.length} HOSTELS · ₹10
            </Mono>
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            padding: 18,
            paddingBottom: 34 + insets.bottom,
            alignItems: 'center',
          }}
        >
          <View style={{width: '100%', maxWidth: 464, gap: 16}}>
            <View
              style={{
                backgroundColor: C.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: C.hairline,
                overflow: 'hidden',
              }}
            >
              <RoverCutaway
                compact
                interactive={false}
                stale={false}
                stageLabel="GATE 2 HUB · STANDBY"
              />
              <View style={{paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10, gap: 5, borderTopWidth: 1, borderTopColor: C.line}}>
                <Mono style={{fontSize: 10, letterSpacing: 1.3, color: C.orange}}>
                  AUTONOMOUS CAMPUS ROVER
                </Mono>
                <Heading style={{fontSize: 24, lineHeight: 30, color: C.ink}}>
                  Gate 2 to your hostel.
                </Heading>
                <T style={{fontSize: 13, lineHeight: 19, color: C.muted}}>
                  {AUTH_MODE === 'demo'
                    ? 'Sign in with a name or use quick demo access below.'
                    : 'Sign in with your campus account to book and track rover deliveries.'}
                </T>
              </View>
            </View>

            <Card style={{gap: 18, backgroundColor: C.surface, borderColor: C.line}}>
              {QA_PREVIEW && (
                <View
                  style={{
                    padding: 16,
                    borderRadius: 16,
                    backgroundColor: C.surfaceDeep,
                    borderWidth: 1,
                    borderColor: C.hairline,
                    gap: 10,
                  }}
                >
                  <View style={[common.between, {flexWrap: 'wrap', rowGap: 4}]}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 7}}>
                      <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: C.amber}} />
                      <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.ink}}>QA Preview Mode</T>
                    </View>
                    <Mono numberOfLines={1} style={{fontSize: 10, color: C.muted}}>Offline · Local only</Mono>
                  </View>
                  <T style={{fontSize: 12, lineHeight: 17, color: C.muted}}>
                    Explore the app with local sample orders without signing in.
                  </T>
                  <Button
                    variant="orange"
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
                backgroundColor: C.surface,
                borderWidth: 1,
                borderColor: C.line,
                borderRadius: 999,
                paddingHorizontal: 14,
                paddingVertical: 8,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Icon name="moon-outline" color={C.orange} size={15} />
              <T style={{fontSize: 11, color: C.muted}}>
                Curfew porch drop-off policy <T style={{fontFamily: 'DMSansBold', color: C.ink}}>(1:30 AM – 6:00 AM)</T>
              </T>
            </View>
          </View>
        </ScrollView>
      </SurfaceGradient>
    </KeyboardAvoidingView>
  );
}
