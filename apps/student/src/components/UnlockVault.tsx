import React from 'react';
import {Image, Platform, StyleSheet, Text, TextInput, View, ViewStyle} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {Order, Payment, PickupOtp2, PickupState, Session} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatTime, shortId} from '../model';
import {Button, Icon, Mono, Pill, T} from '../ui';
import {SlideActionTrack} from './SlideActionTrack';

const WEB_GLASS_CARD: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(24px) saturate(160%)',
      WebkitBackdropFilter: 'blur(24px) saturate(160%)',
      boxShadow: '0 18px 46px rgba(20, 23, 28, 0.09), inset 0 1px 0 rgba(255,255,255,0.95)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#14171C',
      shadowOpacity: 0.10,
      shadowRadius: 20,
      shadowOffset: {width: 0, height: 10},
      elevation: 4,
    };

export type TelemetrySensorStripProps = {
  order: Order;
  pickupState: PickupState;
  stale: boolean;
  qa?: boolean;
};

export function TelemetrySensorStrip({
  order,
  pickupState,
  stale,
  qa = false,
}: TelemetrySensorStripProps) {
  const lidLabel =
    pickupState === 'open'
      ? 'OPEN'
      : pickupState === 'unlock_pending'
        ? 'ACK WAIT'
        : pickupState === 'reconciliation_required'
          ? 'HOLD'
          : order.status === 'Completed'
            ? 'LATCHED'
            : 'LOCKED';

  return (
    <View style={[styles.stripCard, WEB_GLASS_CARD]}>
      <View style={styles.stripRow}>
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Link</T>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
            <View style={{width: 7, height: 7, borderRadius: 4, backgroundColor: stale ? C.muted : C.teal}} />
            <T style={[styles.stripVal, {color: stale ? C.muted : '#0C6F50'}]}>{stale ? 'Stale' : 'Fresh'}</T>
          </View>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Rover</T>
          <T style={[styles.stripVal, {fontSize: 11.5}]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{order.bot?.id ? shortId(order.bot.id) : 'Pending'}</T>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Battery</T>
          <T style={styles.stripVal}>
            {typeof order.bot?.battery_level === 'number' ? `${order.bot.battery_level}%` : '—'}
          </T>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Bay {order.compartment_id ?? '—'}</T>
          <T style={[styles.stripVal, pickupState === 'open' && {color: '#0C6F50'}]}>{lidLabel}</T>
        </View>
      </View>
      <T style={styles.stripFoot}>
        {qa
          ? 'Offline sample preview · Telemetry is simulated locally. '
          : order.bot?.last_seen_at
            ? `Last pulse ${formatTime(order.bot.last_seen_at)} · `
            : ''}
        Arrival ETA will appear when supplied by the backend.
      </T>
    </View>
  );
}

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
    <View style={[styles.keyPass, {borderColor: '#F5D6A7'}, WEB_GLASS_CARD]}>
      <View style={styles.rowBetween}>
        <View style={{flex: 1, gap: 3}}>
          <T style={[styles.keyEyebrow, {color: '#9A5108'}]}>COURIER HANDOFF · OTP 1</T>
          <T style={styles.passTitleSmall}>Share loading code</T>
        </View>
        <Pill tone="amber">Display-only</Pill>
      </View>
      <T style={styles.bodyMuted}>
        One-time code shown on the rover display at Gate 2 for the delivery rider. OTP 1 never unlocks a student compartment or authorizes payment.
      </T>
      <TextInput
        accessibilityLabel="Delivery-company OTP 1"
        placeholder="4–8 digit courier OTP"
        placeholderTextColor={C.muted}
        value={courierCode}
        onChangeText={t => setCourierCode(t.replace(/[^0-9]/g, '').slice(0, 8))}
        keyboardType="number-pad"
        secureTextEntry
        autoComplete="off"
        editable={!qa && !demo && !otpBusy}
        style={styles.otp1Input}
      />
      {courierQueued ? (
        <T style={{color: '#0C6F50', fontFamily: 'DMSansBold', fontSize: 13}}>
          Courier OTP 1 queued for the rover display.
        </T>
      ) : null}
      <Button
        testID="courier-otp1-send"
        variant="secondary"
        disabled={qa || demo || !validCode}
        loading={otpBusy}
        onPress={onSendCourierCode}>
        {qa || demo ? 'Real mode only' : 'Forward OTP 1 to rover'}
      </Button>
    </View>
  );
}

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
  const bay = order.compartment_id ?? 1;

  // Fail-closed payment state derivation
  const expiresAtMs = payment?.expires_at ? Date.parse(payment.expires_at) : null;
  const isExpired = payment?.status === 'pending' && expiresAtMs !== null && Number.isFinite(expiresAtMs) && expiresAtMs <= now;
  const isPaid = payment?.status === 'paid' || order.status === 'Paid' || order.status === 'Completed';
  const isRefunded = payment?.status === 'refunded';
  const isFailed = payment?.status === 'failed';
  const needsReview = (payment?.status === 'reconciling') || (payment?.status === 'pending' && isExpired);
  const blockedRetry = isExpired || isRefunded || isFailed || ((payment?.status === 'reconciling'));

  const safeDemoQr =
    !!payment?.qr_payload &&
    !/^upi:/i.test(payment.qr_payload) &&
    !isExpired &&
    !isPaid &&
    !isRefunded &&
    !isFailed &&
    payment?.status !== 'reconciling';

  const safeLiveQrUrl =
    !!payment?.qr_image_url &&
    /^https:\/\//i.test(payment.qr_image_url) &&
    !isExpired &&
    !isPaid &&
    !isRefunded &&
    !isFailed &&
    payment?.status !== 'reconciling';

  const otpExpired = !!pickupOtp?.expires_at && Number.isFinite(Date.parse(pickupOtp.expires_at)) && Date.parse(pickupOtp.expires_at) <= now;
  const formattedOtp = pickupOtp?.code
    ? pickupOtp.code.length === 6
      ? `${pickupOtp.code.slice(0, 3)}·${pickupOtp.code.slice(3)}`
      : pickupOtp.code
    : null;

  return (
    <View style={styles.wrap}>
      {/* Frosted-Glass ROVER KEY Boarding Pass (Concept A Phone 3!) */}
      <View style={[styles.keyPass, WEB_GLASS_CARD]}>
        {/* Header: ROVER KEY + Amount / Verified Receipt Stamp */}
        <View style={styles.passHeader}>
          <View style={{gap: 2}}>
            <Text style={styles.passBrand} numberOfLines={1}>ROVER KEY</Text>
            <T style={styles.passDest}>
              {hostelName(order.destination_hostel_block)} · Bay {bay}
            </T>
          </View>
          <View style={[styles.amountStamp, isPaid && {backgroundColor: C.mint, borderColor: '#8CF0C8'}]}>
            <T style={[styles.amountTxt, isPaid && {color: '#0C6F50'}]}>
              {isPaid ? '✓ PAID' : formatAmount(order.amount)}
            </T>
            <T style={[styles.amountSub, isPaid && {color: '#0C6F50'}]}>
              {isPaid ? formatAmount(order.amount) : 'FLAT FEE'}
            </T>
          </View>
        </View>

        <View style={styles.passDivider} />

        {/* === STATE: COMPLETED === */}
        {order.status === 'Completed' ? (
          <View style={styles.centerBlock}>
            <Pill tone="mint" dot={C.teal}>Delivery Complete · Compartment Latched</Pill>
            <T style={styles.bodyMuted}>
              Your parcel was collected and Bay {bay} closure was confirmed.
            </T>
            <View style={{flexDirection: 'row', gap: 10, width: '100%'}}>
              {onHome ? <Button variant="primary" onPress={onHome} style={{flex: 1}}>Back home</Button> : null}
              {onHistory ? <Button variant="secondary" onPress={onHistory} style={{flex: 1}}>History</Button> : null}
            </View>
          </View>
        ) : order.status === 'Arrived' ? (
          /* === STEP 1: ARRIVED — LARGE SCANNABLE HIGH-CONTRAST ₹10 UPI QR === */
          <View style={{gap: 14}}>
            <View style={styles.rowBetween}>
              <Pill tone={blockedRetry ? 'danger' : 'amber'} dot={blockedRetry ? C.danger : C.amber}>
                {blockedRetry ? 'Action required' : `Step 1 · Pay ${formatAmount(order.amount)}`}
              </Pill>
              <T style={styles.tinyMeta}>Bay {bay} locked</T>
            </View>

            {blockedRetry ? (
              <View accessibilityRole="alert" style={styles.alertBox}>
                <Icon name="alert-circle" size={18} color={C.danger} />
                <T style={styles.alertTxt}>
                  {isRefunded
                    ? 'This payment was refunded. Do not pay again — contact campus support.'
                    : isFailed
                      ? 'This payment could not be completed. Do not retry blindly — contact campus support.'
                      : needsReview
                        ? 'Payment expired or needs reconciliation. Do not pay again — contact campus support.'
                        : 'Payment window ended. Contact campus support before retrying.'}
                </T>
              </View>
            ) : isPaid ? (
              <View accessibilityRole="alert" style={styles.verifiedBox}>
                <Icon name="checkmark-circle" size={18} color={C.teal} />
                <T style={styles.verifiedTxt}>Payment already verified. Do not pay again.</T>
              </View>
            ) : safeDemoQr && payment ? (
              <View style={styles.qrFrame}>
                <View style={styles.qrWhiteTile}>
                  <QRCode value={payment.qr_payload!} size={164} color="#14171C" backgroundColor="#FFFFFF" />
                </View>
                <T style={styles.qrCaption}>Nonpayable demo QR · Scan preview only</T>
                {payment.expires_at ? (
                  <T style={styles.tinyMeta}>Expires {formatTime(payment.expires_at)}</T>
                ) : null}
              </View>
            ) : safeLiveQrUrl && payment?.qr_image_url ? (
              <View style={styles.qrFrame}>
                <View style={styles.qrWhiteTile}>
                  <Image
                    source={{uri: payment.qr_image_url}}
                    accessibilityLabel="Payment QR supplied by the payment provider"
                    resizeMode="contain"
                    style={{width: 210, height: 210}}
                  />
                </View>
                <T style={styles.qrCaption}>Scan with any UPI app to pay {formatAmount(order.amount)}</T>
                {payment.expires_at ? (
                  <T style={styles.tinyMeta}>Expires {formatTime(payment.expires_at)} · Issued by Razorpay</T>
                ) : (
                  <T style={styles.tinyMeta}>Issued by Razorpay · Single-use fixed amount</T>
                )}
              </View>
            ) : (
              <View style={styles.qrPlaceholder}>
                <Icon name="qr-code-outline" size={44} color={C.muted} />
                <T style={styles.bodyMuted}>
                  {qa
                    ? 'Payment creation is disabled in offline QA preview.'
                    : 'Tap below to generate your ₹10 Razorpay UPI QR.'}
                </T>
              </View>
            )}

            <Button
              testID="payment-create"
              variant={blockedRetry ? 'danger' : 'orange'}
              disabled={qa || (isPaid && !blockedRetry)}
              loading={busy}
              onPress={blockedRetry ? onHelp : onPreparePayment}>
              {blockedRetry
                ? 'Contact support'
                : isPaid
                  ? 'Payment verified'
                  : payment
                    ? 'Refresh payment status'
                    : `Show ${formatAmount(order.amount)} UPI QR`}
            </Button>

            {demo && !blockedRetry ? (
              <T style={styles.demoNote}>
                Demo mode: payment QR is nonpayable. Use the demo control below to simulate ₹10 payment.
              </T>
            ) : null}
          </View>
        ) : order.status === 'Paid' ? (
          /* === STEP 2: PAID — ICY-MINT OTP 2 SEAL + KEY GROOVE === */
          <View style={{gap: 14}}>
            <View style={styles.rowBetween}>
              <Pill tone="mint" dot={C.teal}>
                {pickupState === 'open' ? `✓ OTP 2 · Bay ${bay} open` : pickupState === 'otp_required' ? '✓ OTP 2 ready' : 'Payment verified'}
              </Pill>
              <T style={styles.tinyMeta}>Order paid</T>
            </View>

            {pickupState === 'unlock_pending' ? (
              <View style={styles.verifiedBox}>
                <Icon name="time-outline" size={18} color={C.teal} />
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
                <Icon name="lock-open-outline" size={18} color={C.teal} />
                <T style={styles.verifiedTxt}>
                  Bay {bay} is open. Collect your parcel and close the lid firmly so closure is recorded.
                </T>
              </View>
            ) : null}

            {/* Sculpted Key Groove — OTP 2 (never auto-reissues on expiry!) */}
            {otpExpired ? (
              <View accessibilityRole="alert" style={styles.alertBox}>
                <Icon name="alert-circle" size={18} color={C.danger} />
                <T style={styles.alertTxt}>
                  Pickup OTP 2 expired. Do not reuse this code — contact campus support or request reconciliation.
                </T>
              </View>
            ) : formattedOtp ? (
              <View style={styles.keyGroove}>
                <T style={styles.grooveLabel}>ENTER ON KEYPAD</T>
                <Mono style={styles.grooveCode}>{formattedOtp}</Mono>
                {pickupOtp?.expires_at ? (
                  <T style={styles.tinyMeta}>Valid until {formatTime(pickupOtp.expires_at)} · Bay {bay}</T>
                ) : null}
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
        ) : (
          <View style={styles.centerBlock}>
            <T style={styles.bodyMuted}>
              Payment &amp; your Rover Key OTP 2 unlock here once the rover reaches {hostelName(order.destination_hostel_block)}.
            </T>
          </View>
        )}
      </View>

      {/* Clean Sensor Strip beneath ROVER KEY pass */}
      <TelemetrySensorStrip order={order} pickupState={pickupState} stale={stale} qa={qa} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
  },
  keyPass: {
    borderRadius: 30,
    padding: 22,
    backgroundColor: '#FFFFFFE8',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    gap: 16,
  },
  passHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  passBrand: {
    fontFamily: 'ManropeBold',
    fontSize: 23,
    lineHeight: 28,
    letterSpacing: -0.7,
    color: C.ink,
  },
  passDest: {
    fontFamily: 'DMSansMedium',
    fontSize: 13,
    color: C.muted,
    marginTop: 4,
  },
  amountStamp: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    minWidth: 78,
  },
  amountTxt: {
    fontFamily: 'ManropeBold',
    fontSize: 16,
    color: C.ink,
  },
  amountSub: {
    fontFamily: 'DMSansBold',
    fontSize: 9.5,
    letterSpacing: 1,
    color: C.muted,
  },
  passDivider: {
    height: 1,
    backgroundColor: '#E2E5EA',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  keyEyebrow: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: C.muted,
  },
  passTitleSmall: {
    fontFamily: 'ManropeBold',
    fontSize: 19,
    color: C.ink,
  },
  bodyMuted: {
    fontSize: 13.5,
    lineHeight: 19,
    color: C.muted,
  },
  tinyMeta: {
    fontFamily: 'DMSansSemiBold',
    fontSize: 11.5,
    color: C.muted,
  },
  qrFrame: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: '#E2E5EA',
  },
  qrWhiteTile: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E5EA',
  },
  qrCaption: {
    fontFamily: 'DMSansBold',
    fontSize: 12.5,
    color: C.ink,
  },
  qrPlaceholder: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 26,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: '#E2E5EA',
  },
  keyGroove: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: '#E9ECEF',
    borderWidth: 1,
    borderColor: '#D4D9DF',
    gap: 4,
  },
  grooveLabel: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    letterSpacing: 1.4,
    color: C.muted,
  },
  grooveCode: {
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: 2,
    fontWeight: '800',
    color: C.ink,
  },
  alertBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'flex-start',
  },
  alertTxt: {
    flex: 1,
    fontFamily: 'DMSansSemiBold',
    fontSize: 13,
    lineHeight: 18,
    color: '#991B1B',
  },
  verifiedBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    backgroundColor: C.mint,
    borderWidth: 1,
    borderColor: '#B7EED6',
    alignItems: 'flex-start',
  },
  verifiedTxt: {
    flex: 1,
    fontFamily: 'DMSansSemiBold',
    fontSize: 13,
    lineHeight: 18,
    color: '#0C6F50',
  },
  demoNote: {
    fontSize: 12,
    lineHeight: 17,
    color: C.muted,
    textAlign: 'center',
  },
  centerBlock: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  otp1Input: {
    minHeight: 48,
    borderRadius: 16,
    paddingHorizontal: 14,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: C.line,
    fontFamily: 'DMSansBold',
    fontSize: 16,
    letterSpacing: 3,
    color: C.ink,
  },
  stripCard: {
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#FFFFFFDC',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    gap: 8,
  },
  stripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  stripDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#E2E5EA',
  },
  stripKey: {
    fontFamily: 'DMSansBold',
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: C.muted,
  },
  stripVal: {
    fontFamily: 'DMSansBold',
    fontSize: 13,
    color: C.ink,
  },
  stripFoot: {
    fontSize: 11,
    lineHeight: 15,
    color: C.muted,
    textAlign: 'center',
  },
});
