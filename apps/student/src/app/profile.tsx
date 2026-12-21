import React, {useState} from 'react';
import {Pressable, TextInput, useWindowDimensions, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import {AUTH_MODE} from '../api';
import {DEFAULT_HOSTEL, HOSTELS, hostelName, isCampusHostel} from '../campus';
import {HostelPicker} from '../components/HostelPicker';
import {SurfaceGradient} from '../components/SurfaceGradient';
import {TelemetryOrb} from '../components/TelemetryOrb';
import {COLORS as C, isActive} from '../model';
import {useApp} from '../state';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, Mono, PageTitle, Pill, T} from '../ui';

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
  const envLabel =
    session?.mode === 'qa-preview'
      ? 'Offline QA Preview'
      : session?.mode === 'demo'
        ? 'Local Demo Mode'
        : 'Campus Live';
  const profileIncomplete = !user?.hostel_block || !isCampusHostel(user.hostel_block);

  function openEditor() {
    setName(user?.name || '');
    setHostel(user?.hostel_block || DEFAULT_HOSTEL);
    setSaved(false);
    setError(null);
    setEditing(true);
  }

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
          <SurfaceGradient
            from="#171C26"
            to={C.surface}
            radialAccent={session?.mode === 'real' ? C.teal : C.orange}
            radialOpacity={0.12}
            borderRadius={22}
            style={{borderWidth: 1, borderColor: C.hairline, padding: 20, gap: 18}}
          >
            <View style={common.between}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1}}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: C.surfaceRaised,
                    borderWidth: 1.5,
                    borderColor: C.orange,
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: C.orange,
                    shadowOffset: {width: 0, height: 0},
                    shadowOpacity: 0.28,
                    shadowRadius: 10,
                  }}
                >
                  <T style={{fontFamily: 'ManropeBold', fontSize: 21, color: C.ink}}>
                    {user?.name.slice(0, 1).toUpperCase() || 'S'}
                  </T>
                </View>
                <View style={{flex: 1, minWidth: 0, gap: 3}}>
                  <Mono style={{fontSize: 10, letterSpacing: 1.1, color: C.muted}}>
                    STUDENT IDENTITY
                  </Mono>
                  <Heading style={{fontSize: 21, lineHeight: 26, color: C.ink}}>
                    {user?.name || 'Student'}
                  </Heading>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap'}}>
                    <T style={{fontSize: 12, color: C.teal, fontFamily: 'DMSansBold'}}>
                      {user?.hostel_block ? hostelName(user.hostel_block) : 'Hostel not configured'}
                    </T>
                    <Mono style={{fontSize: 10, color: C.muted}}>· {envLabel.toUpperCase()}</Mono>
                  </View>
                </View>
              </View>
              <TelemetryOrb
                status={session?.mode === 'real' ? 'fresh' : 'idle'}
                size={46}
                accentColor={session?.mode === 'real' ? C.teal : C.amber}
              />
            </View>

            <View style={{flexDirection: 'row', gap: 10}}>
              {[
                {value: String(completedCount), label: 'COMPLETED', accent: C.teal},
                {value: String(activeCount), label: 'ACTIVE', accent: C.orange},
                {value: String(HOSTELS.length), label: 'HOSTELS', accent: C.ink},
              ].map(stat => (
                <View
                  key={stat.label}
                  style={{
                    flex: 1,
                    backgroundColor: C.surfaceDeep,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: C.line,
                    paddingVertical: 12,
                    paddingHorizontal: 10,
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Mono style={{fontSize: 22, lineHeight: 26, fontWeight: '700', color: stat.accent}}>
                    {stat.value}
                  </Mono>
                  <Mono style={{fontSize: 9, letterSpacing: 1.1, color: C.muted}}>
                    {stat.label}
                  </Mono>
                </View>
              ))}
            </View>

            {saved && !editing && (
              <Pill tone="green" icon="checkmark-circle-outline">
                Profile saved successfully
              </Pill>
            )}

            {profileIncomplete && !editing && (
              <View
                style={{
                  padding: 14,
                  borderRadius: 14,
                  backgroundColor: C.peach,
                  borderWidth: 1,
                  borderColor: '#FF551F55',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <T style={{fontSize: 12, color: C.ink, flex: 1, minWidth: 180}}>
                  Select your campus hostel to enable rover dispatch.
                </T>
                <Button small variant="orange" onPress={openEditor} testID="profile-complete-cta">
                  Complete your profile
                </Button>
              </View>
            )}

            <View style={{borderTopWidth: 1, borderTopColor: C.line, paddingTop: 16, gap: 14}}>
              <View style={common.between}>
                <View style={{gap: 2}}>
                  <Mono style={{fontSize: 10, letterSpacing: 1.1, color: C.muted}}>DISPATCH PRESET</Mono>
                  <Heading style={{fontSize: 17, lineHeight: 23, color: C.ink}}>Drop-off Preset</Heading>
                </View>
                {!editing && (
                  <Button
                    small
                    variant="secondary"
                    icon="create-outline"
                    onPress={openEditor}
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
                      placeholderTextColor={C.muted}
                      maxLength={120}
                      returnKeyType="done"
                      onSubmitEditing={() => void save()}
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
                  <HostelPicker hostel={hostel} setHostel={setHostel} note="Choose your current campus hostel." />
                  {error && <ErrorNotice message={error} />}
                  <View style={[common.row, {flexWrap: 'wrap'}]}>
                    <Button
                      variant="orange"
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
                <View
                  style={{
                    backgroundColor: C.surfaceDeep,
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: C.line,
                    padding: 14,
                    gap: 11,
                  }}
                >
                  <View style={common.between}>
                    <Mono style={{fontSize: 11, color: C.muted}}>DEFAULT HOSTEL</Mono>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink, flex: 1, textAlign: 'right'}}>
                      {user?.hostel_block ? hostelName(user.hostel_block) : 'Not configured'}
                    </T>
                  </View>
                  <View style={{height: 1, backgroundColor: C.line}} />
                  <View style={common.between}>
                    <Mono style={{fontSize: 11, color: C.muted}}>PICKUP HUB</Mono>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink}}>Gate 2 Security Deck</T>
                  </View>
                  <View style={{height: 1, backgroundColor: C.line}} />
                  <View style={common.between}>
                    <Mono style={{fontSize: 11, color: C.muted}}>ENVIRONMENT</Mono>
                    <Pill tone={session?.mode === 'real' ? 'green' : 'orange'}>{envLabel}</Pill>
                  </View>
                </View>
              )}
            </View>

            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: C.line,
                paddingTop: 14,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Help and support"
                onPress={() => router.push('/help')}
                style={({pressed}) => ({
                  minHeight: 44,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  backgroundColor: C.surfaceDeep,
                  borderWidth: 1,
                  borderColor: C.line,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <Icon name="help-circle-outline" size={18} color={C.ink} />
                <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink}}>Help &amp; Support</T>
              </Pressable>
              <Button small variant="ghost" icon="log-out-outline" onPress={signOut} accessibilityLabel="Sign out">
                Sign out
              </Button>
            </View>
          </SurfaceGradient>
        </View>

        <View style={{flex: desktop ? 1 : undefined, width: '100%', gap: 14}}>
          <Card style={{gap: 10, backgroundColor: C.surface, borderColor: C.hairline}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 11,
                  backgroundColor: C.peach,
                  borderWidth: 1,
                  borderColor: '#FF551F44',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="moon" size={18} color={C.orange} />
              </View>
              <View style={{flex: 1}}>
                <Mono style={{fontSize: 9, letterSpacing: 1.1, color: C.orange}}>01:30 – 06:00</Mono>
                <Heading style={{fontSize: 17, lineHeight: 22, color: C.ink}}>Curfew Operating Policy</Heading>
              </View>
            </View>
            <T style={{fontSize: 12, lineHeight: 19, color: C.muted}}>
              Rover dispatches between 1:30 AM and 6:00 AM follow campus curfew safety protocols. Delivery is to hostel main porch drop points only.
            </T>
          </Card>

          <Card style={{gap: 10, backgroundColor: C.surface, borderColor: C.line}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 11,
                  backgroundColor: C.mint,
                  borderWidth: 1,
                  borderColor: '#10B98144',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="shield-checkmark-outline" size={18} color={C.teal} />
              </View>
              <View style={{flex: 1}}>
                <Mono style={{fontSize: 9, letterSpacing: 1.1, color: C.teal}}>SESSION SECURITY</Mono>
                <Heading style={{fontSize: 17, lineHeight: 22, color: C.ink}}>Privacy &amp; Session Security</Heading>
              </View>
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
