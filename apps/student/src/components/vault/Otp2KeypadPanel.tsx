import React from 'react';
import {View} from 'react-native';
import {PickupOtp2, PickupState} from '../../api';
import {COLORS as C, formatTime, HM} from '../../model';
import {Icon, Mono, Pill, T} from '../../ui';
import {SlideActionTrack} from '../SlideActionTrack';
import {vaultStyles as styles} from './styles';

export type Otp2KeypadPanelProps = {
  bay: number;
  pickupState: PickupState;
  pickupOtp: PickupOtp2 | null;
  otpExpired: boolean;
  otpBusy: boolean;
  qa: boolean;
  onCreatePickupOtp: () => void;
};

export function Otp2KeypadPanel({
  bay,
  pickupState,
  pickupOtp,
  otpExpired,
  otpBusy,
  qa,
  onCreatePickupOtp,
}: Otp2KeypadPanelProps) {
  const otpDigits = !otpExpired && pickupOtp?.code ? pickupOtp.code.split('') : null;

  return (
    <View style={{gap: 14}}>
      <View style={styles.rowBetween}>
        <Pill tone="mint" dot={HM.voltJade}>
          {pickupState === 'open' ? `✓ OTP 2 · Bay ${bay} open` : pickupState === 'otp_required' ? '✓ OTP 2 ready' : 'Payment verified'}
        </Pill>
        <T style={styles.tinyDarkMeta}>Order paid</T>
      </View>

      {pickupState === 'unlock_pending' ? (
        <View style={styles.verifiedBox}>
          <Icon name="time-outline" size={18} color={HM.carbon} />
          <T style={styles.verifiedTxt}>
            Waiting for a fresh unlock acknowledgement from the rover before showing Bay {bay} open.
          </T>
        </View>
      ) : pickupState === 'reconciliation_required' ? (
        <View accessibilityRole="alert" style={styles.alertBox}>
          <Icon name="alert-circle" size={18} color={C.danger} />
          <T style={styles.alertTxt}>
            Pickup requires manual reconciliation. Do not force the lid — contact campus support.
          </T>
        </View>
      ) : pickupState === 'open' ? (
        <View style={styles.verifiedBox}>
          <Icon name="lock-open-outline" size={18} color={HM.carbon} />
          <T style={styles.verifiedTxt}>
            Bay {bay} is open. Collect your parcel and close the lid firmly so closure is recorded.
          </T>
        </View>
      ) : null}

      {/* Kinetic Prism Segmented Digit Tiles (never auto-reissues on expiry!) */}
      {otpExpired ? (
        <View accessibilityRole="alert" style={styles.alertBox}>
          <Icon name="alert-circle" size={18} color={C.danger} />
          <T style={styles.alertTxt}>
            Pickup OTP 2 expired. Do not reuse this code — contact campus support or request reconciliation.
          </T>
        </View>
      ) : otpDigits ? (
        <View style={styles.kineticOtp2Card}>
          <View style={styles.rowBetween}>
            <T style={styles.otp2Label}>OTP 2 · ENTER AT KEYPAD</T>
            <View style={styles.latchBadge}>
              <T style={styles.latchBadgeTxt}>LATCH READY</T>
            </View>
          </View>
          <View style={styles.digitRow}>
            {otpDigits.map((d, i) => (
              <View key={i} style={styles.digitTile}>
                <Mono style={styles.digitTxt}>{d}</Mono>
              </View>
            ))}
          </View>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
            <Icon name="lock-closed-outline" size={13} color={HM.muted} />
            <T style={styles.tinyMeta}>
              {pickupOtp?.expires_at
                ? `Valid until ${formatTime(pickupOtp.expires_at)} · Bay ${bay}`
                : 'Locked until verified ₹10 capture + OTP 2'}
            </T>
          </View>
        </View>
      ) : pickupState === 'otp_required' ? (
        <SlideActionTrack
          testID="pickup-otp2-create"
          accessibilityLabel="Generate pickup OTP 2"
          label="Generate pickup OTP 2"
          hint="Rover keypad entry only"
          accent="emerald"
          busy={otpBusy}
          disabled={qa}
          onTrigger={onCreatePickupOtp}
        />
      ) : null}
    </View>
  );
}
