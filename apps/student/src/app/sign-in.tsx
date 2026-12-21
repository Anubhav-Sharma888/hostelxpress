import React, {useState} from 'react';
import {Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AUTH_MODE} from '../api';
import {DEFAULT_HOSTEL, hostelName} from '../campus';
import {QA_PREVIEW} from '../qa';
import {HostelPicker} from '../components/HostelPicker';
import {Wordmark} from '../components/AppShell';
import {COLORS as C} from '../model';
import {useApp} from '../state';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, T} from '../ui';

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
          maxLength={80}
          returnKeyType="next"
          style={[common.input, {marginTop: 6, backgroundColor: C.white}]}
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

      <View style={{marginTop: 4, padding: 14, borderRadius: 16, backgroundColor: C.pale, gap: 10}}>
        <View style={common.between}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 13}}>Quick Demo Access</T>
          <T style={{fontSize: 10, fontFamily: 'DMSansBold', color: C.orange}}>LOCAL DEMO</T>
        </View>
        <View style={{gap: 8}}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fast track as Student Alex"
            disabled={busy}
            onPress={() => void submit('Alex Rivers', 'ratan-tata', '/')}
            style={({pressed}) => [{
              minHeight: 48, padding: 12, borderRadius: 12, backgroundColor: C.white,
              borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: pressed ? 0.8 : 1,
            }]}
          >
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <View style={{width: 32, height: 32, borderRadius: 16, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="person-outline" size={16} color={C.ink} />
              </View>
              <View>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12}}>Student Demo</T>
                <T style={{fontSize: 10, color: C.muted}}>Alex · {hostelName('ratan-tata')}</T>
              </View>
            </View>
            <Icon name="chevron-forward-outline" size={16} color={C.muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fast track as Merchant Domino's"
            disabled={busy}
            onPress={() => void submit('Merchant Staff', 'ratan-tata', '/merchant')}
            style={({pressed}) => [{
              minHeight: 48, padding: 12, borderRadius: 12, backgroundColor: C.white,
              borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: pressed ? 0.8 : 1,
            }]}
          >
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <View style={{width: 32, height: 32, borderRadius: 16, backgroundColor: C.peach, alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="storefront-outline" size={16} color={C.orange} />
              </View>
              <View>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12}}>Merchant Staff</T>
                <T style={{fontSize: 10, color: C.muted}}>Open Campus Merchant Queue</T>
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
            maxLength={80}
            returnKeyType="next"
            style={[common.input, {marginTop: 6, backgroundColor: C.white}]}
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
          style={[common.input, {marginTop: 6, backgroundColor: C.white}]}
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
          maxLength={72}
          returnKeyType="go"
          returnKeyLabel={create ? 'Create account' : 'Sign in'}
          onSubmitEditing={() => void submit()}
          style={[common.input, {marginTop: 6, backgroundColor: C.white}]}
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
      <View style={{paddingTop: insets.top, minHeight: 64 + insets.top, paddingHorizontal: 20, backgroundColor: C.canvas, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
        <Wordmark small subtitle="Gate 2 Campus Hub" />
        <View style={{backgroundColor: C.white, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10, flexDirection: 'row', gap: 6, alignItems: 'center', borderWidth: 1, borderColor: C.line}}>
          <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: C.teal}} />
          <T style={{fontSize: 10, color: C.ink, fontFamily: 'DMSansBold'}}>6 Hostels</T>
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow: 1, padding: 20, paddingBottom: 32 + insets.bottom, alignItems: 'center'}}>
        <View style={{width: '100%', maxWidth: 448, gap: 18}}>
          <Card style={{padding: 0, overflow: 'hidden'}}>
            <View style={{height: 168, backgroundColor: C.stone, overflow: 'hidden'}}>
              <Image source={require('../../assets/rover-studio/rover-daylight.png')} style={{width: '100%', height: '115%', marginTop: '-5%'}} resizeMode="cover" accessibilityLabel="HostelXpress autonomous delivery rover"/>
            </View>
            <View style={{padding: 20, gap: 4}}>
              <Heading style={{fontSize: 24, lineHeight: 30}}>Gate 2 to your hostel.</Heading>
              <T style={{fontSize: 13, lineHeight: 19, color: C.muted}}>
                {AUTH_MODE === 'demo' ? 'Sign in with a name or use quick demo access below.' : 'Sign in with your campus account to book and track rover deliveries.'}
              </T>
            </View>
          </Card>

          <Card style={{gap: 18}}>
            {QA_PREVIEW && (
              <View style={{padding: 16, borderRadius: 16, backgroundColor: C.dark, gap: 10}}>
                <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
                  <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.white}}>QA Preview Mode</T>
                  <T style={{fontSize: 10, color: '#9CA3AF'}}>Offline · No backend calls</T>
                </View>
                <T style={{fontSize: 12, lineHeight: 17, color: '#D1D5DB'}}>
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

          <View style={{alignSelf: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <Icon name="moon-outline" color={C.orange} size={15} />
            <T style={{fontSize: 11, color: C.muted}}>
              Curfew porch drop-off policy <T style={{fontFamily: 'DMSansBold', color: C.ink}}>(1:30 AM – 6:00 AM)</T>
            </T>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
