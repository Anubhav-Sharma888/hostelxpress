import React from 'react';
import {Text, View} from 'react-native';
import {Order, Payment, PickupOtp2, PickupState, Session} from '../api';
import {hostelName} from '../campus';
import {formatAmount, HM, isExpiresAtExpired, isSafeRazorpayQrUrl} from '../model';
import {Button, Pill, T} from '../ui';
import {Otp2KeypadPanel} from './vault/Otp2KeypadPanel';
import {QrPaymentPanel} from './vault/QrPaymentPanel';
import {vaultStyles as styles, WEB_VAULT_SHADOW} from './vault/styles';
import {TelemetrySensorStrip} from './vault/TelemetrySensorStrip';

export {TelemetrySensorStrip, type TelemetrySensorStripProps} from './vault/TelemetrySensorStrip';
export {CourierOtpRelay, type CourierOtpRelayProps} from './vault/CourierOtpRelay';

export type UnlockVaultProps = {
  order: Order;
  sessionMode: Session['mode'];
  pickupState: PickupState;
  stale: boolean;
  now: number;
  payment: Payment | null;
  pickupOtp: PickupOtp2 | null;
  busy: boolean;
  otpBusy: boolean;
  onPreparePayment: () => void;
  onCreatePickupOtp: () => void;
  onHelp: () => void;
  onHome?: () => void;
  onHistory?: () => void;
};

export function UnlockVault({
  order,
  sessionMode,
  pickupState,
  stale,
  now,
  payment,
  pickupOtp,
  busy,
  otpBusy,
  onPreparePayment,
  onCreatePickupOtp,
  onHelp,
  onHome,
  onHistory,
}: UnlockVaultProps) {
  const qa = sessionMode === 'qa-preview';
  const demo = sessionMode === 'demo';
  const failClosed = !demo && !qa;
  const bay = order.compartment_id ?? 1;

  // Fail-closed payment state derivation: in real mode, missing/unparseable
  // expires_at MUST NOT treat a pending payment QR or OTP 2 as valid.
  const isExpired =
    payment?.status === 'pending' && isExpiresAtExpired(payment.expires_at, now, failClosed);
  const isPaid = payment?.status === 'paid' || order.status === 'Paid' || order.status === 'Completed';
  const isRefunded = payment?.status === 'refunded';
  const isFailed = payment?.status === 'failed';
  const needsReview = payment?.status === 'reconciling' || (payment?.status === 'pending' && isExpired);
  const blockedRetry = isExpired || isRefunded || isFailed || payment?.status === 'reconciling';

  const safeDemoQr =
    !!payment?.qr_payload &&
    !/^upi:/i.test(payment.qr_payload) &&
    !isExpired &&
    !isPaid &&
    !isRefunded &&
    !isFailed &&
    payment?.status !== 'reconciling';

  const safeLiveQrUrl =
    isSafeRazorpayQrUrl(payment?.qr_image_url) &&
    (!failClosed || !isExpiresAtExpired(payment?.expires_at, now, true)) &&
    !isExpired &&
    !isPaid &&
    !isRefunded &&
    !isFailed &&
    payment?.status !== 'reconciling';

  const otpExpired = !!pickupOtp && isExpiresAtExpired(pickupOtp.expires_at, now, failClosed);

  return (
    <View style={styles.wrap}>
      {/* === ARRAKIS MONOLITH CHARRED BASALT & SOLAR BRASS PICKUP VAULT === */}
      <View style={[styles.vaultCard, WEB_VAULT_SHADOW]}>
        <View style={styles.passHeader}>
          <View style={{flex: 1, gap: 2}}>
            <T style={styles.vaultEyebrow}>BAY 0{bay} · PICKUP VAULT</T>
            <Text style={styles.vaultTitle} numberOfLines={1}>ROVER KEY</Text>
            <T style={styles.vaultDest}>{hostelName(order.destination_hostel_block)}</T>
          </View>
          <View style={[styles.amountStamp, isPaid && {backgroundColor: HM.voltJade, borderColor: HM.voltJade}]}>
            <T style={[styles.amountTxt, isPaid && {color: HM.carbon}]}>
              {isPaid ? 'PAID ✓' : formatAmount(order.amount)}
            </T>
            <T style={[styles.amountSub, isPaid && {color: HM.carbon}]}>
              {isPaid ? formatAmount(order.amount) : 'FLAT FEE'}
            </T>
          </View>
        </View>

        {/* Arrakis Metallic 3-Compartment Bay Strip */}
        <View style={styles.bayStrip}>
          {[1, 2, 3].map(num => {
            const active = num === bay;
            return (
              <View
                key={num}
                style={[
                  styles.bayCell,
                  active && (pickupState === 'open' ? styles.bayCellOpen : styles.bayCellBrass),
                ]}>
                <T
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.bayCellTxt, active && {color: HM.carbon}]}>
                  {`BAY 0${num}`}
                </T>
              </View>
            );
          })}
        </View>

        <View style={styles.vaultDivider} />

        {order.status === 'Completed' ? (
          <View style={styles.centerBlock}>
            <Pill tone="mint" dot={HM.voltJade}>Delivery Complete · Compartment Latched</Pill>
            <T style={styles.bodyDarkMuted}>
              Your parcel was collected and Bay {bay} closure was confirmed.
            </T>
            <View style={{flexDirection: 'row', gap: 10, width: '100%'}}>
              {onHome ? <Button variant="brass" onPress={onHome} style={{flex: 1}}>Back home</Button> : null}
              {onHistory ? <Button variant="secondary" onPress={onHistory} style={{flex: 1}}>History</Button> : null}
            </View>
          </View>
        ) : order.status === 'Arrived' ? (
          <QrPaymentPanel
            order={order}
            bay={bay}
            payment={payment}
            qa={qa}
            demo={demo}
            isPaid={isPaid}
            isRefunded={isRefunded}
            isFailed={isFailed}
            needsReview={needsReview}
            blockedRetry={blockedRetry}
            safeDemoQr={safeDemoQr}
            safeLiveQrUrl={safeLiveQrUrl}
            busy={busy}
            onPreparePayment={onPreparePayment}
            onHelp={onHelp}
          />
        ) : order.status === 'Paid' ? (
          <Otp2KeypadPanel
            bay={bay}
            pickupState={pickupState}
            pickupOtp={pickupOtp}
            otpExpired={otpExpired}
            otpBusy={otpBusy}
            qa={qa}
            onCreatePickupOtp={onCreatePickupOtp}
          />
        ) : (
          <View style={styles.centerBlock}>
            <T style={[styles.bodyDarkMuted, {textAlign: 'center'}]}>
              Your ₹10 Solar Brass UPI vault &amp; Kinetic OTP 2 unlock here once the rover reaches {hostelName(order.destination_hostel_block)}.
            </T>
          </View>
        )}
      </View>

      {/* Clean Sensor Strip beneath ROVER KEY vault */}
      <TelemetrySensorStrip order={order} pickupState={pickupState} stale={stale} qa={qa} />
    </View>
  );
}
