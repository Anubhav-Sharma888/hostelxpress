import React, {useState} from 'react';
import {Pressable, TextInput, useWindowDimensions, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {AUTH_MODE} from '../api';
import {DEFAULT_HOSTEL, HOSTELS, hostelName, isCampusHostel} from '../campus';
import {HostelPicker} from '../components/HostelPicker';
import {COLORS as C, isActive} from '../model';
import {useApp} from '../state';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, PageTitle, Pill, T} from '../ui';

export default function Profile() {
  const {user, session, signOut, orders, updateProfile} = useApp();
  const {width} = useWindowDimensions();
  const desktop = width >= 1000;
  const {edit} = useLocalSearchParams<{edit?: string}>();
  const [editing, setEditing] = useState(edit === '1');
  const [name, setName] = useState(user?.name || '');
  const [hostel, setHostel] = useState(user?.hostel_block || DEFAULT_HOSTEL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const completedCount = orders.filter(order => order.status === 'Completed').length;
  const activeCount = orders.filter(isActive).length;
  const envLabel = session?.mode === 'qa-preview' ? 'Offline QA Preview' : session?.mode === 'demo' ? 'Local Demo Mode' : 'Campus Live';

  async function save() {
    if (busy || !name.trim() || !isCampusHostel(hostel)) return;
    setBusy(true);
    setError(null);
    try {
      await updateProfile({name: name.trim(), hostel_block: hostel});
      setSaved(true);
      setEditing(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setName(user?.name || '');
    setHostel(user?.hostel_block || DEFAULT_HOSTEL);
    setError(null);
    setSaved(false);
    setEditing(false);
  }

  return (
    <View style={{gap: 18}}>
      <PageTitle
        eyebrow="Account"
        title="Right at home."
        description="Manage your campus hostel drop-off preset and session settings."
      />

      <View style={{flexDirection: desktop ? 'row' : 'column', gap: 18, alignItems: 'flex-start'}}>
        <View style={{flex: desktop ? 1.4 : undefined, width: '100%', gap: 16}}>
          <Card style={{gap: 18}}>
            <View style={common.between}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1}}>
                <View style={{width: 54, height: 54, borderRadius: 27, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center'}}>
                  <T style={{fontFamily: 'ManropeBold', fontSize: 20, color: C.white}}>
                    {user?.name.slice(0, 1).toUpperCase() || 'S'}
                  </T>
                </View>
                <View style={{flex: 1, minWidth: 0, gap: 2}}>
                  <Heading style={{fontSize: 20, lineHeight: 26}}>{user?.name || 'Student'}</Heading>
                  <T style={{fontSize: 12, color: C.teal, fontFamily: 'DMSansBold'}}>
                    {user?.hostel_block ? hostelName(user.hostel_block) : 'Hostel not configured'}
                  </T>
                  <T style={{fontSize: 11, color: C.muted}}>{envLabel}</T>
                </View>
              </View>
            </View>

            <View style={{flexDirection: 'row', gap: 10}}>
              {[{value: String(completedCount), label: 'Completed'},
                {value: String(activeCount), label: 'Active'},
                {value: String(HOSTELS.length), label: 'Hostels'}].map(stat => (
                <View key={stat.label} style={{flex: 1, backgroundColor: C.pale, borderRadius: 16, padding: 14, alignItems: 'center', gap: 2}}>
                  <T style={{fontFamily: 'ManropeBold', fontSize: 22, lineHeight: 28}}>{stat.value}</T>
                  <T style={{fontSize: 11, color: C.muted}}>{stat.label}</T>
                </View>
              ))}
            </View>

            {saved && !editing && (
              <Pill tone="green" icon="checkmark-circle-outline">Profile saved successfully</Pill>
            )}

            <View style={{borderTopWidth: 1, borderTopColor: C.line, paddingTop: 16, gap: 14}}>
              <View style={common.between}>
                <Heading style={{fontSize: 17, lineHeight: 23}}>Drop-off Preset</Heading>
                {!editing && (
                  <Button
                    small
                    variant="secondary"
                    icon="create-outline"
                    onPress={() => {
                      setName(user?.name || '');
                      setHostel(user?.hostel_block || DEFAULT_HOSTEL);
                      setSaved(false);
                      setError(null);
                      setEditing(true);
                    }}
                    testID="profile-edit"
                    accessibilityLabel="Edit profile"
                  >
                    Edit
                  </Button>
                )}
              </View>

              {editing ? (
                <View style={{gap: 16}}>
                  <View>
                    <Label>Student Name</Label>
                    <TextInput
                      testID="profile-name-input"
                      accessibilityLabel="Your name"
                      autoComplete="name"
                      textContentType="name"
                      value={name}
                      onChangeText={setName}
                      maxLength={120}
                      returnKeyType="done"
                      onSubmitEditing={() => void save()}
                      style={[common.input, {marginTop: 6, backgroundColor: C.white}]}
                    />
                  </View>
                  <HostelPicker hostel={hostel} setHostel={setHostel} note="Choose your current campus hostel." />
                  {error && <ErrorNotice message={error} />}
                  <View style={[common.row, {flexWrap: 'wrap'}]}>
                    <Button
                      variant="primary"
                      icon="checkmark-outline"
                      onPress={() => void save()}
                      loading={busy}
                      disabled={!name.trim() || !isCampusHostel(hostel)}
                      testID="profile-save"
                      accessibilityLabel="Save changes"
                    >
                      Save changes
                    </Button>
                    <Button variant="ghost" icon="close-outline" onPress={cancel} disabled={busy}>
                      Cancel
                    </Button>
                  </View>
                </View>
              ) : (
                <View style={{backgroundColor: C.pale, borderRadius: 16, padding: 14, gap: 10}}>
                  <View style={common.between}>
                    <T style={{fontSize: 12, color: C.muted}}>Default hostel</T>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 13, flex: 1, textAlign: 'right'}}>
                      {user?.hostel_block ? hostelName(user.hostel_block) : 'Not configured'}
                    </T>
                  </View>
                  <View style={common.between}>
                    <T style={{fontSize: 12, color: C.muted}}>Pickup hub</T>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 13}}>Gate 2 Security Deck</T>
                  </View>
                  <View style={common.between}>
                    <T style={{fontSize: 12, color: C.muted}}>Environment</T>
                    <Pill tone={session?.mode === 'real' ? 'green' : 'orange'}>{envLabel}</Pill>
                  </View>
                </View>
              )}
            </View>

            <View style={{borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Help and support"
                onPress={() => router.push('/help')}
                style={{minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8}}
              >
                <Icon name="help-circle-outline" size={18} color={C.ink} />
                <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink}}>Help &amp; Support</T>
              </Pressable>
              <Button small variant="ghost" icon="log-out-outline" onPress={signOut} accessibilityLabel="Sign out">
                Sign out
              </Button>
            </View>
          </Card>
        </View>

        <View style={{flex: desktop ? 1 : undefined, width: '100%', gap: 14}}>
          <Card style={{gap: 10, backgroundColor: C.dark, borderColor: '#26292E'}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <Icon name="moon" size={20} color={C.orange} />
              <Heading style={{fontSize: 17, lineHeight: 23, color: C.white}}>Curfew Operating Policy</Heading>
            </View>
            <T style={{fontSize: 12, lineHeight: 19, color: '#9CA3AF'}}>
              Rover dispatches between 1:30 AM and 6:00 AM follow campus curfew safety protocols. Delivery is to hostel main porch drop points only.
            </T>
          </Card>

          <Card style={{gap: 10}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <Icon name="shield-checkmark-outline" size={20} color={C.ink} />
              <Heading style={{fontSize: 17, lineHeight: 23}}>Privacy &amp; Session Security</Heading>
            </View>
            <T style={{fontSize: 12, lineHeight: 19, color: C.muted}}>
              {AUTH_MODE === 'demo'
                ? 'Demo sessions remain securely in memory on this device. Closing or reloading the tab ends the session.'
                : 'Your session token is kept securely in memory. No payment or secret credentials are ever stored in client code.'}
            </T>
          </Card>
        </View>
      </View>
    </View>
  );
}
