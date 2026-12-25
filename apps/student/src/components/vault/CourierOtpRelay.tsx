import React from 'react';
import {TextInput, View} from 'react-native';
import {Order, Session} from '../../api';
import {HM} from '../../model';
import {Button, Icon, Pill, T} from '../../ui';
import {vaultStyles as styles, WEB_VAULT_SHADOW} from './styles';

export type CourierOtpRelayProps = {
  order: Order;
  sessionMode: Session['mode'];
  courierCode: string;
  setCourierCode: (value: string) => void;
  courierQueued: boolean;
  otpBusy: boolean;
  onSendCourierCode: () => void;
};

export function CourierOtpRelay({
  order,
  sessionMode,
  courierCode,
  setCourierCode,
  courierQueued,
  otpBusy,
  onSendCourierCode,
}: CourierOtpRelayProps) {
  if (order.status !== 'Pending' || !order.bot) return null;
  const qa = sessionMode === 'qa-preview';
  const demo = sessionMode === 'demo';
  const validCode = /^[0-9]{4,8}$/.test(courierCode);

  return (
    <View style={[styles.kineticOtp1Card, WEB_VAULT_SHADOW]}>
      <View style={styles.rowBetween}>
        <View style={{flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10}}>
          <Icon name="shield-checkmark-outline" size={20} color={HM.vermilion} />
          <View style={{gap: 2}}>
            <T style={[styles.keyEyebrow, {color: '#CBD5E1'}]}>COURIER OTP 1 · DISPLAY ONLY</T>
            <T style={styles.passTitleSmallLight}>Share loading code</T>
          </View>
        </View>
        <Pill tone="amber">Gate 2</Pill>
      </View>
      <T style={styles.bodyDarkMuted}>
        One-time code shown on the rover display at Gate 2 for the delivery rider. OTP 1 never unlocks a student compartment or authorizes payment.
      </T>
      <TextInput
        accessibilityLabel="Delivery-company OTP 1"
        placeholder="4–8 digit courier OTP"
        placeholderTextColor="#94A3B8"
        value={courierCode}
        onChangeText={t => setCourierCode(t.replace(/[^0-9]/g, '').slice(0, 8))}
        keyboardType="number-pad"
        secureTextEntry
        autoComplete="off"
        editable={!qa && !demo && !otpBusy}
        style={styles.otp1Input}
      />
      {courierQueued ? (
        <T style={{color: HM.voltJade, fontFamily: 'DMSansBold', fontSize: 13}}>
          Courier OTP 1 queued for the rover display.
        </T>
      ) : null}
      <Button
        testID="courier-otp1-send"
        variant="brass"
        disabled={qa || demo || !validCode}
        loading={otpBusy}
        onPress={onSendCourierCode}>
        {qa || demo ? 'Real mode only' : 'Forward OTP 1 to rover'}
      </Button>
    </View>
  );
}
