import React, {useState} from 'react';
import * as Crypto from 'expo-crypto';
import {Modal, Pressable, ScrollView, TextInput, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {DEFAULT_HOSTEL, hostelName} from '../campus';
import {COLORS as C} from '../model';
import {useApp} from '../state';
import {Button, ErrorNotice, Heading, Icon, Label, T} from '../ui';
import {HostelPicker} from './HostelPicker';

const CARRIERS = ['Amazon', 'Flipkart', 'Swiggy', 'Zomato', 'Instamart', 'Other'];

export function BookModal({
  visible,
  onClose,
  onBooked,
}: {
  visible: boolean;
  onClose: () => void;
  onBooked: (orderId: string) => void;
}) {
  const {session, createOrder} = useApp();
  const insets = useSafeAreaInsets();
  const defaultHostel = session?.user.hostel_block || DEFAULT_HOSTEL;
  const [hostel, setHostel] = useState(defaultHostel);
  const [room, setRoom] = useState('');
  const [carrier, setCarrier] = useState('Amazon');
  const [label, setLabel] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const composedLabel = [carrier, label.trim(), room.trim()].filter(Boolean).join(' · ').slice(0, 80);

  const submit = async () => {
    setErr(null);
    if (!room.trim()) {
      setErr('Please enter your room and wing.');
      return;
    }
    setSubmitting(true);
    try {
      const key = Crypto.randomUUID();
      const order = await createOrder(composedLabel || carrier, hostel, key);
      setRoom('');
      setLabel('');
      onBooked(order.id);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not book delivery right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{flex: 1, backgroundColor: 'rgba(20, 23, 28, 0.42)', justifyContent: 'flex-end'}}>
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
          {/* Header */}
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
              <Label style={{color: '#C83B15'}}>GATE 2 DISPATCH</Label>
              <Heading style={{fontSize: 21, lineHeight: 25}}>Book a delivery</Heading>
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

          <ScrollView contentContainerStyle={{padding: 20, gap: 18}}>
            {/* Clean Gate 2 -> Hostel route summary */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 16,
                borderRadius: 20,
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E5EA',
                gap: 10,
              }}>
              <View style={{gap: 2}}>
                <Label>PICKUP</Label>
                <T style={{fontFamily: 'DMSansBold', fontSize: 14.5, color: C.ink}}>Gate 2 Hub</T>
              </View>
              <View style={{width: 32, height: 32, borderRadius: 16, backgroundColor: '#FDECE6', alignItems: 'center', justifyContent: 'center'}}>
                <Icon name="arrow-forward" size={16} color={C.orange} />
              </View>
              <View style={{gap: 2, alignItems: 'flex-end', flex: 1}}>
                <Label>DROP-OFF</Label>
                <T style={{fontFamily: 'DMSansBold', fontSize: 14.5, color: C.ink}} numberOfLines={1}>{hostelName(hostel)}</T>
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
                onChangeText={setRoom}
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

            {err ? <ErrorNotice message={err} /> : null}
          </ScrollView>

          {/* Pinned ₹10 Confirm Bar */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              paddingHorizontal: 20,
              paddingTop: 14,
              paddingBottom: Math.max(insets.bottom, 18),
              backgroundColor: '#FFFFFF',
              borderTopWidth: 1,
              borderTopColor: '#E2E5EA',
            }}>
            <View>
              <T style={{fontFamily: 'ManropeBold', fontSize: 22, lineHeight: 24, color: C.ink}}>₹10</T>
              <T style={{fontSize: 11.5, color: C.muted}}>Pay on arrival</T>
            </View>
            <Button
              testID="booking-submit"
              variant="orange"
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
    </Modal>
  );
}
