import React, {useEffect, useState} from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {newRequestId} from '../api';
import {HOSTELS, hostelName, isCampusHostel} from '../campus';
import {HostelPicker} from './HostelPicker';
import {COLORS as C} from '../model';
import {useApp} from '../state';
import {Wordmark} from './AppShell';
import {common, ErrorNotice, Heading, Icon, Label, T} from '../ui';

const MONO_FONT = Platform.select({ios: 'Menlo', android: 'monospace', default: 'monospace'});
const CARRIERS = ['Amazon', 'Flipkart', 'Instamart', 'Bluedart', 'Other'] as const;

export function BookModal({onClose, initialHostel}: {onClose: () => void; initialHostel?: string}) {
  const {user, createOrder} = useApp();
  const {width} = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const mobile = width < 720;
  const initialDestination = initialHostel || user?.hostel_block || '';
  const [hostel, setHostel] = useState(isCampusHostel(initialDestination) ? initialDestination : '');
  const [room, setRoom] = useState('');
  const [carrier, setCarrier] = useState('Amazon');
  const [label, setLabel] = useState('');
  const [key] = useState(newRequestId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  const bookingLabel = [carrier, label.trim(), room.trim()].filter(Boolean).join(' · ');
  const valid = isCampusHostel(hostel) && !!label.trim() && !!room.trim() && bookingLabel.length <= 80;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
  }, []);

  async function submit() {
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const order = await createOrder(bookingLabel, hostel, key);
      onClose();
      router.push({pathname: '/order/[id]', params: {id: order.id}});
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={() => {
        if (!busy) onClose();
      }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          backgroundColor: mobile ? C.canvas : '#040507D9',
          alignItems: 'center',
          justifyContent: 'center',
          padding: mobile ? 0 : 20,
        }}>
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: mobile ? undefined : 560,
            height: mobile ? '100%' : undefined,
            maxHeight: '100%',
            backgroundColor: C.canvas,
            borderRadius: mobile ? 0 : 24,
            borderWidth: mobile ? 0 : 1,
            borderColor: C.hairline,
            overflow: 'hidden',
            paddingTop: mobile ? insets.top : 0,
          }}>
          {/* Machined HUD modal header */}
          <View
            style={{
              minHeight: 62,
              paddingHorizontal: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              backgroundColor: C.hudBg,
              borderBottomWidth: 1,
              borderBottomColor: C.line,
            }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close booking"
              disabled={busy}
              onPress={onClose}
              style={({pressed}) => ({
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: C.surfaceRaised,
                borderWidth: 1,
                borderColor: C.hairline,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.8 : 1,
              })}>
              <Icon name="arrow-back-outline" size={19} color={C.ink} />
            </Pressable>
            <View style={{flex: 1}}>
              <Wordmark small subtitle="Dispatch Console" />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications and alerts"
              disabled={busy}
              onPress={() => {
                onClose();
                router.push('/help');
              }}
              style={({pressed}) => ({
                minWidth: 42,
                minHeight: 42,
                borderRadius: 21,
                backgroundColor: C.surfaceRaised,
                borderWidth: 1,
                borderColor: C.line,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.8 : 1,
              })}>
              <Icon name="help-circle-outline" color={C.muted} size={20} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{padding: 16, gap: 14, paddingBottom: 28}}>
            {/* Origin -> Destination Route Rail Header */}
            <View
              style={{
                backgroundColor: C.surface,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: C.hairline,
                padding: 16,
                gap: 14,
              }}>
              <View style={common.between}>
                <View style={{gap: 2, flex: 1}}>
                  <T style={{fontFamily: MONO_FONT, fontSize: 10, letterSpacing: 1.3, color: C.orange}}>
                    DISPATCH CONSOLE · {HOSTELS.length} HOSTELS
                  </T>
                  <Heading style={{fontSize: 22, lineHeight: 28, color: C.ink}}>
                    Where to?
                  </Heading>
                </View>
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: C.surfaceDeep,
                    borderWidth: 1,
                    borderColor: C.line,
                  }}>
                  <T style={{fontFamily: MONO_FONT, fontSize: 10, letterSpacing: 0.7, color: C.teal}}>
                    ₹10 FLAT
                  </T>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: C.surfaceDeep,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: C.line,
                  padding: 14,
                  flexDirection: 'row',
                  gap: 12,
                }}>
                {/* Vertical route rail */}
                <View style={{alignItems: 'center', paddingVertical: 4}}>
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: C.glowEmerald,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: C.teal}} />
                  </View>
                  <View style={{width: 1.5, height: 10, backgroundColor: C.hairline, marginVertical: 2}} />
                  <View style={{width: 3, height: 3, borderRadius: 1.5, backgroundColor: C.orange}} />
                  <View style={{width: 1.5, height: 10, backgroundColor: C.hairline, marginVertical: 2}} />
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      backgroundColor: hostel ? C.glowOrange : '#252A3366',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 1.5,
                        backgroundColor: hostel ? C.orange : C.muted,
                      }}
                    />
                  </View>
                </View>

                <View style={{flex: 1, justifyContent: 'space-between', gap: 12}}>
                  <View style={{gap: 2}}>
                    <T style={{fontFamily: MONO_FONT, fontSize: 9, letterSpacing: 1.1, color: C.muted}}>
                      ORIGIN
                    </T>
                    <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: C.ink}}>
                      Gate 2 Fixed Hub
                    </T>
                  </View>
                  <View style={{height: 1, backgroundColor: C.line}} />
                  <View style={{gap: 2}}>
                    <T style={{fontFamily: MONO_FONT, fontSize: 9, letterSpacing: 1.1, color: C.muted}}>
                      DESTINATION
                    </T>
                    <View style={{flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6}}>
                      <T style={{fontFamily: 'DMSansBold', fontSize: 13, color: hostel ? C.ink : C.muted}}>
                        {hostel ? hostelName(hostel) : 'Select destination hostel below'}
                      </T>
                      {!!room.trim() && (
                        <View
                          style={{
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 6,
                            backgroundColor: C.surfaceRaised,
                            borderWidth: 1,
                            borderColor: C.hairline,
                          }}>
                          <T style={{fontFamily: MONO_FONT, fontSize: 10, color: C.orange}}>
                            {room.trim()}
                          </T>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Step 1: Destination Hostel & Room */}
            <View
              style={{
                backgroundColor: C.surface,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: C.line,
                padding: 16,
                gap: 14,
              }}>
              <View style={common.between}>
                <Heading style={{fontSize: 16, lineHeight: 22, color: C.ink}}>Destination Hostel</Heading>
                <T style={{fontFamily: MONO_FONT, fontSize: 10, letterSpacing: 1, color: C.muted}}>
                  STEP 01 / 02
                </T>
              </View>
              <HostelPicker
                hostel={hostel}
                setHostel={setHostel}
                label="Campus hostels"
                note="Choose your hostel before confirming."
              />
              <View style={{gap: 6}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.muted}}>
                  Room &amp; Wing details
                </T>
                <View style={{justifyContent: 'center'}}>
                  <TextInput
                    testID="room-input"
                    accessibilityLabel="Room and Wing details"
                    value={room}
                    onChangeText={setRoom}
                    editable={!busy}
                    placeholder="e.g. Room 304, Wing A"
                    placeholderTextColor={C.muted}
                    maxLength={40}
                    style={[
                      common.input,
                      {
                        backgroundColor: C.surfaceDeep,
                        borderColor: C.hairline,
                        color: C.ink,
                        paddingRight: 42,
                      },
                    ]}
                  />
                  <View pointerEvents="none" style={{position: 'absolute', right: 14}}>
                    <Icon name="keypad-outline" size={18} color={C.muted} />
                  </View>
                </View>
              </View>
            </View>

            {/* Step 2: Parcel Details */}
            <View
              style={{
                backgroundColor: C.surface,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: C.line,
                padding: 16,
                gap: 14,
              }}>
              <View style={common.between}>
                <Heading style={{fontSize: 16, lineHeight: 22, color: C.ink}}>Parcel Details</Heading>
                <T style={{fontFamily: MONO_FONT, fontSize: 10, letterSpacing: 1, color: C.muted}}>
                  STEP 02 / 02
                </T>
              </View>

              <View style={{gap: 8}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.muted}}>
                  Courier Carrier
                </T>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap: 8}}>
                  {CARRIERS.map(name => {
                    const active = carrier === name;
                    return (
                      <Pressable
                        key={name}
                        accessibilityRole="button"
                        accessibilityState={{selected: active}}
                        onPress={() => setCarrier(name)}
                        disabled={busy}
                        style={({pressed}) => ({
                          minHeight: 40,
                          paddingHorizontal: 15,
                          borderRadius: 999,
                          backgroundColor: active ? C.orange : C.pale,
                          borderWidth: 1,
                          borderColor: active ? C.orange : C.line,
                          justifyContent: 'center',
                          opacity: pressed ? 0.85 : 1,
                        })}>
                        <T
                          style={{
                            fontFamily: 'DMSansBold',
                            fontSize: 12,
                            color: active ? C.pureWhite : C.ink,
                          }}>
                          {name}
                        </T>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={{gap: 6}}>
                <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: C.muted}}>
                  AWB / Delivery Slip ID
                </T>
                <View style={{justifyContent: 'center'}}>
                  <TextInput
                    testID="booking-label"
                    accessibilityLabel="Parcel label"
                    placeholder="Tracking ID or parcel description"
                    placeholderTextColor={C.muted}
                    value={label}
                    onChangeText={setLabel}
                    editable={!busy}
                    maxLength={60}
                    autoCapitalize="characters"
                    style={[
                      common.input,
                      {
                        backgroundColor: C.surfaceDeep,
                        borderColor: C.hairline,
                        color: C.ink,
                        fontFamily: 'ManropeBold',
                        fontSize: 15,
                        paddingRight: 42,
                      },
                    ]}
                  />
                  <View pointerEvents="none" style={{position: 'absolute', right: 14}}>
                    <Icon name="barcode-outline" size={18} color={C.muted} />
                  </View>
                </View>
                <T
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 10,
                    lineHeight: 15,
                    color: bookingLabel.length > 80 ? C.danger : C.muted,
                  }}>
                  Saved parcel note ({bookingLabel.length}/80): {bookingLabel || '—'}
                </T>
                {bookingLabel.length > 80 && (
                  <T accessibilityRole="alert" style={{color: C.danger, fontSize: 12}}>
                    Shorten the room details or tracking ID to 80 characters total.
                  </T>
                )}
              </View>
            </View>

            {/* Compact Fare & Interlock Readout */}
            <View
              style={{
                backgroundColor: C.surface,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: C.line,
                padding: 14,
                gap: 8,
              }}>
              <View style={common.between}>
                <T style={{fontSize: 12, color: C.muted}}>Gate 2 → Hostel autonomous dispatch</T>
                <T style={{fontFamily: MONO_FONT, fontSize: 12, color: C.ink}}>₹10.00</T>
              </View>
              <View style={common.between}>
                <T style={{fontSize: 12, color: C.muted}}>Surge surcharge · Bay auto-assigned</T>
                <T style={{fontFamily: MONO_FONT, fontSize: 12, color: C.teal}}>₹0.00</T>
              </View>
            </View>

            {error && <ErrorNotice message={error} />}

            <View style={{flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center'}}>
              <Icon name="shield-checkmark-outline" color={C.teal} size={16} />
              <T style={{fontSize: 11, color: C.muted, flexShrink: 1}}>
                Wait for confirmed unlock before collecting your parcel.
              </T>
            </View>
          </ScrollView>

          {/* Pinned Signal Orange / Carbon Confirm Footer */}
          <View
            style={{
              backgroundColor: C.hudBg,
              paddingHorizontal: 16,
              paddingTop: 14,
              paddingBottom: 14 + (mobile ? insets.bottom : 0),
              borderTopWidth: 1,
              borderTopColor: '#2A303B',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
            }}>
            <View style={{minWidth: 70}}>
              <Label>Pay on arrival</Label>
              <T
                style={{
                  fontFamily: 'ManropeBold',
                  fontSize: 22,
                  lineHeight: 28,
                  color: C.ink,
                  fontVariant: ['tabular-nums'],
                }}>
                ₹10
              </T>
            </View>
            <Pressable
              testID="booking-submit"
              accessibilityRole="button"
              accessibilityLabel="₹10 · Confirm booking"
              accessibilityState={{disabled: !valid || busy}}
              disabled={!valid || busy}
              onPress={() => void submit()}
              style={({pressed}) => ({
                flex: 1,
                minHeight: 52,
                paddingHorizontal: 20,
                borderRadius: 16,
                backgroundColor: C.orange,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 9,
                shadowColor: C.orange,
                shadowOffset: {width: 0, height: 6},
                shadowOpacity: valid && !busy ? 0.35 : 0,
                shadowRadius: 14,
                transform: [{scale: pressed && valid && !busy ? 0.985 : 1}],
                opacity: !valid || busy ? 0.42 : pressed ? 0.9 : 1,
              })}>
              {busy ? (
                <ActivityIndicator size="small" color={C.pureWhite} />
              ) : (
                <Icon name="arrow-forward-outline" color={C.pureWhite} size={18} />
              )}
              <T style={{fontFamily: 'ManropeBold', fontSize: 15, color: C.pureWhite}}>
                ₹10 · Confirm booking
              </T>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
