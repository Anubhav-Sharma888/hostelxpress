import React, {useState} from 'react';
import * as Crypto from 'expo-crypto';
import {KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {DEFAULT_HOSTEL, hostelName} from '../campus';
import {COLORS as C} from '../model';
import {useApp} from '../state';
import {Button, ErrorNotice, Heading, Icon, Label, T} from '../ui';
import {HostelPicker} from './HostelPicker';

const CARRIERS = ['Amazon', 'Flipkart', 'Swiggy', 'Zomato', 'Instamart', 'Other'];
const ROOM_STORAGE_KEY = 'hostelxpress:last-room';

let memoryRoomCache = '';

function readSavedRoom(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      const saved = window.localStorage.getItem(ROOM_STORAGE_KEY);
      if (saved) {
        memoryRoomCache = saved;
        return saved;
      }
    } catch {
      // Ignore storage access errors in private browsing.
    }
  }
  return memoryRoomCache;
}

function saveRoom(value: string) {
  const cleaned = value.trim();
  memoryRoomCache = cleaned;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try {
      if (cleaned) window.localStorage.setItem(ROOM_STORAGE_KEY, cleaned);
    } catch {
      // Ignore storage access errors.
    }
  }
}

export function BookModal({
  visible,
  onClose,
  onBooked,
}: {
  visible: boolean;
  onClose: () => void;
  onBooked: (orderId: string) => void;
}) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}>
      {visible ? <BookModalContent onClose={onClose} onBooked={onBooked} /> : null}
    </Modal>
  );
}

function BookModalContent({
  onClose,
  onBooked,
}: {
  onClose: () => void;
  onBooked: (orderId: string) => void;
}) {
  const {session, createOrder} = useApp();
  const insets = useSafeAreaInsets();
  const defaultHostel = session?.user.hostel_block || DEFAULT_HOSTEL;
  const [hostel, setHostel] = useState(defaultHostel);
  const [room, setRoom] = useState(() => readSavedRoom());
  const [carrier, setCarrier] = useState('Amazon');
  const [label, setLabel] = useState('');
  const [roomErr, setRoomErr] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const composedLabel = [carrier, label.trim(), room.trim()].filter(Boolean).join(' · ').slice(0, 80);

  const submit = async () => {
    setErr(null);
    setRoomErr(null);
    if (!room.trim()) {
      const msg = 'Please enter your room and wing.';
      setRoomErr(msg);
      setErr(msg);
      return;
    }
    setSubmitting(true);
    try {
      saveRoom(room);
      const key = Crypto.randomUUID();
      const order = await createOrder(composedLabel || carrier, hostel, key);
      setLabel('');
      onBooked(order.id);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not book delivery right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const bottomClearance = Platform.OS === 'android'
    ? Math.max(insets.bottom, 48)
    : Math.max(insets.bottom, 18);

  return (
    <KeyboardAvoidingView
        behavior="padding"
        style={{flex: 1, backgroundColor: 'rgba(20, 23, 28, 0.42)', justifyContent: 'flex-end'}}>
        <View
          style={{
            maxHeight: '92%',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            backgroundColor: C.canvas,
            overflow: 'hidden',
            borderTopWidth: 1,
            borderColor: '#FFFFFF',
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20,
              paddingTop: 18,
              paddingBottom: 14,
              backgroundColor: '#FFFFFF',
              borderBottomWidth: 1,
              borderBottomColor: '#E2E5EA',
            }}>
            <View style={{gap: 2}}>
              <Label style={{color: '#C83B15', fontFamily: 'IBMPlexMonoBold'}}>GATE 2 DISPATCH</Label>
              <Heading style={{fontFamily: 'SpaceGroteskBold', fontSize: 21, lineHeight: 25}}>
                Book a delivery
              </Heading>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close booking modal"
              onPress={onClose}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#F4F5F7',
                borderWidth: 1,
                borderColor: C.line,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Icon name="close" size={20} color={C.ink} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{padding: 20, gap: 16}}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 14,
                borderRadius: 20,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E5EA',
                gap: 10,
              }}>
              <View style={{gap: 2, flexShrink: 0}}>
                <Label>PICKUP</Label>
                <T style={{fontFamily: 'DMSansBold', fontSize: 14.5, color: C.ink}}>Gate 2 Hub</T>
              </View>
              <Icon name="arrow-forward" size={16} color={C.orange} />
              <View style={{gap: 2, alignItems: 'flex-end', flex: 1, minWidth: 0}}>
                <Label>DROP-OFF</Label>
                <T
                  numberOfLines={2}
                  style={{fontFamily: 'DMSansBold', fontSize: 14, lineHeight: 18, color: C.ink, textAlign: 'right'}}>
                  {hostelName(hostel)}
                </T>
              </View>
            </View>

            <View style={{gap: 8}}>
              <Label>DESTINATION HOSTEL</Label>
              <HostelPicker value={hostel} onChange={setHostel} compact />
            </View>

            <View style={{gap: 8}}>
              <Label>CARRIER</Label>
              <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
                {CARRIERS.map(c => {
                  const sel = carrier === c;
                  return (
                    <Pressable
                      key={c}
                      accessibilityRole="button"
                      accessibilityLabel={`Select carrier ${c}`}
                      accessibilityState={{selected: sel}}
                      onPress={() => setCarrier(c)}
                      style={{
                        minHeight: 44,
                        justifyContent: 'center',
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: 999,
                        backgroundColor: sel ? C.ink : '#FFFFFF',
                        borderWidth: 1,
                        borderColor: sel ? C.ink : C.line,
                      }}>
                      <T style={{fontFamily: sel ? 'DMSansBold' : 'DMSansMedium', fontSize: 13, color: sel ? '#FFFFFF' : C.ink}}>
                        {c}
                      </T>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{gap: 6}}>
              <Label>ROOM &amp; WING</Label>
              <TextInput
                testID="room-input"
                placeholder="e.g. Room 304, Wing A"
                placeholderTextColor={C.muted}
                value={room}
                onChangeText={val => {
                  setRoom(val);
                  if (roomErr && val.trim()) {
                    setRoomErr(null);
                    if (err === roomErr) setErr(null);
                  }
                }}
                style={{
                  minHeight: 48,
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  backgroundColor: '#FFFFFF',
                  borderWidth: roomErr ? 1.5 : 1,
                  borderColor: roomErr ? C.danger : C.line,
                  fontFamily: 'DMSansMedium',
                  fontSize: 15,
                  color: C.ink,
                }}
              />
              {roomErr ? (
                <T accessibilityRole="alert" style={{fontFamily: 'DMSansSemiBold', fontSize: 12.5, color: '#B91C1C'}}>
                  {roomErr}
                </T>
              ) : null}
            </View>

            <View style={{gap: 6}}>
              <Label>PARCEL NOTE / AWB</Label>
              <TextInput
                testID="booking-label"
                placeholder="e.g. Lunch from Gate 2"
                placeholderTextColor={C.muted}
                value={label}
                onChangeText={setLabel}
                style={{
                  minHeight: 48,
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: C.line,
                  fontFamily: 'DMSansMedium',
                  fontSize: 15,
                  color: C.ink,
                }}
              />
            </View>
          </ScrollView>

          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: 12,
              paddingBottom: bottomClearance,
              backgroundColor: '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: '#E2E5EA',
              gap: 10,
            }}>
            {err ? <ErrorNotice message={err} /> : null}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
              }}>
              <View>
                <T style={{fontFamily: 'SpaceGroteskBold', fontSize: 22, lineHeight: 24, color: C.ink}}>₹10</T>
                <T style={{fontSize: 11.5, color: C.muted}}>Pay on arrival</T>
              </View>
              <Button
                testID="booking-submit"
                variant="brass"
                loading={submitting}
                onPress={() => {
                  void submit();
                }}
                style={{flex: 1}}>
                Confirm booking
              </Button>
            </View>
          </View>
        </View>
    </KeyboardAvoidingView>
  );
}
