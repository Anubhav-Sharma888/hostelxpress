import React from 'react';
import {Image, Platform, StyleSheet, Text, TextInput, View, ViewStyle} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {Order, Payment, PickupOtp2, PickupState, Session} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, formatAmount, formatTime, HM, shortId} from '../model';
import {Button, Icon, Mono, Pill, T} from '../ui';
import {SlideActionTrack} from './SlideActionTrack';

const WEB_VAULT_SHADOW: ViewStyle = Platform.OS === 'web'
  ? ({
      boxShadow: '0 22px 54px rgba(11, 12, 14, 0.34), inset 0 1px 0 rgba(212, 148, 58, 0.25)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#000000',
      shadowOpacity: 0.32,
      shadowRadius: 20,
      shadowOffset: {width: 0, height: 10},
      elevation: 6,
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
    <View style={styles.stripCard}>
      <View style={styles.stripRow}>
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Link</T>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
            <View style={{width: 7, height: 7, borderRadius: 4, backgroundColor: stale ? '#E5A93C' : HM.voltJade}} />
            <T style={[styles.stripVal, {color: stale ? '#9A5108' : '#065F46'}]}>{stale ? 'Stale' : 'Fresh'}</T>
          </View>
        </View>
        <View style={styles.stripDivider} />
        <View style={styles.stripCell}>
          <T style={styles.stripKey}>Rover</T>
          <T style={[styles.stripVal, {fontSize: 11.5}]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {order.bot?.id ? shortId(order.bot.id) : 'Pending'}
          </T>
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
          <T style={[styles.stripVal, pickupState === 'open' && {color: '#065F46'}]}>{lidLabel}</T>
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
    !!payment?.qr_image_url &&
    /^https:\/\//i.test(payment.qr_image_url) &&
    !isExpired &&
    !isPaid &&
    !isRefunded &&
    !isFailed &&
    payment?.status !== 'reconciling';

  const otpExpired = !!pickupOtp?.expires_at && Number.isFinite(Date.parse(pickupOtp.expires_at)) && Date.parse(pickupOtp.expires_at) <= now;
  const otpDigits = pickupOtp?.code ? pickupOtp.code.split('') : null;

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
                  style={[
                    styles.bayCellTxt,
                    active && {color: HM.carbon},
                  ]}>
                  {`BAY 0${num}`}
                </T>
              </View>
            );
          })}
        </View>

        <View style={styles.vaultDivider} />

        {/* === STATE: COMPLETED === */}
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
          /* === STEP 1: ARRIVED — RECESSED SOLAR BRASS BEZEL + WHITE PORCELAIN ₹10 UPI QR === */
          <View style={{gap: 14}}>
            <View style={styles.rowBetween}>
              <Pill tone={blockedRetry ? 'danger' : 'amber'} dot={blockedRetry ? C.danger : HM.brassBright}>
                {blockedRetry ? 'Action required' : `Step 1 · Pay ${formatAmount(order.amount)}`}
              </Pill>
              <T style={styles.tinyDarkMeta}>Bay {bay} locked</T>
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
                <Icon name="checkmark-circle" size={18} color={HM.carbon} />
                <T style={styles.verifiedTxt}>Payment already verified. Do not pay again.</T>
              </View>
            ) : safeDemoQr && payment ? (
              <View style={styles.brassBezel}>
                <View style={styles.porcelainTile}>
                  <T style={styles.qrEyebrow}>{formatAmount(order.amount)} FLAT FARE · DEMO QR</T>
                  <QRCode value={payment.qr_payload!} size={168} color="#0B0C0E" backgroundColor="#FFFFFF" />
                  <T style={styles.qrCaption}>Nonpayable demo QR · Scan preview only</T>
                  {payment.expires_at ? (
                    <T style={styles.tinyMeta}>Expires {formatTime(payment.expires_at)}</T>
                  ) : null}
                </View>
              </View>
            ) : safeLiveQrUrl && payment?.qr_image_url ? (
              <View style={styles.brassBezel}>
                <View style={styles.porcelainTile}>
                  <T style={styles.qrEyebrow}>{formatAmount(order.amount)} FLAT FARE · LIVE RAZORPAY UPI</T>
                  <Image
                    source={{uri: payment.qr_image_url}}
                    accessibilityLabel="Payment QR supplied by the payment provider"
                    resizeMode="contain"
                    style={{width: 210, height: 210}}
                  />
                  <T style={styles.qrCaption}>Scan with any UPI app to pay {formatAmount(order.amount)}</T>
                  {payment.expires_at ? (
                    <T style={styles.tinyMeta}>Expires {formatTime(payment.expires_at)} · Issued by Razorpay</T>
                  ) : (
                    <T style={styles.tinyMeta}>Issued by Razorpay · Single-use fixed amount</T>
                  )}
                </View>
              </View>
            ) : (
              <View style={styles.qrPlaceholder}>
                <Icon name="qr-code-outline" size={44} color={HM.brassBright} />
                <T style={[styles.bodyDarkMuted, {textAlign: 'center'}]}>
                  {qa
                    ? 'Payment creation is disabled in offline QA preview.'
                    : 'Tap below to generate your ₹10 Razorpay UPI QR.'}
                </T>
              </View>
            )}

            <Button
              testID="payment-create"
              variant={blockedRetry ? 'danger' : 'brass'}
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
          /* === STEP 2: PAID — KINETIC PRISM HIGH-CONTRAST SEGMENTED OTP 2 === */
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
                      : `Locked until verified ₹10 capture + OTP 2`}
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

const styles = StyleSheet.create({
  wrap: {gap: 14},
  vaultCard: {
    borderRadius: 30,
    padding: 20,
    backgroundColor: HM.basalt,
    borderWidth: 1.5,
    borderColor: '#D4943A55',
    gap: 14,
  },
  passHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  vaultEyebrow: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: HM.brassBright,
  },
  vaultTitle: {
    fontFamily: 'ManropeBold',
    fontSize: 25,
    lineHeight: 29,
    letterSpacing: -0.7,
    color: HM.bone,
  },
  vaultDest: {
    fontFamily: 'DMSansMedium',
    fontSize: 13,
    color: '#B5A69E',
  },
  amountStamp: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 16,
    backgroundColor: HM.basaltRaised,
    borderWidth: 1,
    borderColor: '#D4943A66',
    alignItems: 'center',
    minWidth: 78,
  },
  amountTxt: {
    fontFamily: 'ManropeBold',
    fontSize: 15,
    color: HM.brassBright,
  },
  amountSub: {
    fontFamily: 'DMSansBold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: '#B5A69E',
  },
  bayStrip: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    borderRadius: 14,
    backgroundColor: HM.carbon,
    borderWidth: 1,
    borderColor: '#D4943A3A',
  },
  bayCell: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B1A17',
    borderWidth: 1,
    borderColor: '#FFFFFF14',
  },
  bayCellBrass: {
    backgroundColor: HM.brass,
    borderColor: HM.brassBorder,
  },
  bayCellOpen: {
    backgroundColor: HM.voltJade,
    borderColor: '#86EFAC',
  },
  bayCellTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 11,
    letterSpacing: 0.7,
    color: '#94A3B8',
  },
  vaultDivider: {
    height: 1,
    backgroundColor: '#2E2B25',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  keyEyebrow: {
    fontFamily: 'DMSansBold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  passTitleSmallLight: {
    fontFamily: 'ManropeBold',
    fontSize: 18,
    color: HM.bone,
  },
  bodyDarkMuted: {
    fontSize: 13,
    lineHeight: 19,
    color: '#CBD5E1',
  },
  tinyDarkMeta: {
    fontFamily: 'DMSansSemiBold',
    fontSize: 11.5,
    color: '#B5A69E',
  },
  tinyMeta: {
    fontFamily: 'DMSansSemiBold',
    fontSize: 11.5,
    color: HM.muted,
  },
  brassBezel: {
    borderRadius: 24,
    padding: 8,
    backgroundColor: HM.brass,
    borderWidth: 1.5,
    borderColor: HM.brassBorder,
  },
  porcelainTile: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
  },
  qrEyebrow: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    letterSpacing: 1,
    color: HM.carbon,
  },
  qrCaption: {
    fontFamily: 'DMSansBold',
    fontSize: 12.5,
    color: HM.carbon,
    textAlign: 'center',
  },
  qrPlaceholder: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 26,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: HM.basaltRaised,
    borderWidth: 1,
    borderColor: '#D4943A40',
  },
  kineticOtp1Card: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: HM.carbon,
    borderWidth: 1.5,
    borderColor: '#FFFFFF24',
    gap: 12,
  },
  kineticOtp2Card: {
    borderRadius: 22,
    padding: 16,
    backgroundColor: HM.bone,
    borderWidth: 1.5,
    borderColor: '#0B0C0E22',
    gap: 12,
  },
  otp2Label: {
    fontFamily: 'DMSansBold',
    fontSize: 10.5,
    letterSpacing: 0.9,
    color: HM.carbon,
  },
  latchBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: HM.voltJade,
  },
  latchBadgeTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 9.5,
    letterSpacing: 0.8,
    color: HM.carbon,
  },
  digitRow: {
    flexDirection: 'row',
    gap: 7,
  },
  digitTile: {
    flex: 1,
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: HM.carbon,
    borderWidth: 1,
    borderColor: '#D4943A70',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitTxt: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '800',
    color: HM.bone,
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
    backgroundColor: HM.voltJade,
    borderWidth: 1,
    borderColor: '#6EE7B7',
    alignItems: 'flex-start',
  },
  verifiedTxt: {
    flex: 1,
    fontFamily: 'DMSansBold',
    fontSize: 13,
    lineHeight: 18,
    color: HM.carbon,
  },
  demoNote: {
    fontSize: 12,
    lineHeight: 17,
    color: '#B5A69E',
    textAlign: 'center',
  },
  centerBlock: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  otp1Input: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#17191E',
    borderWidth: 1,
    borderColor: '#FFFFFF28',
    fontFamily: 'DMSansBold',
    fontSize: 16,
    letterSpacing: 3,
    color: HM.bone,
  },
  stripCard: {
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: HM.bone,
    borderWidth: 1,
    borderColor: '#DCD9CF',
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
    backgroundColor: '#D4D0C5',
  },
  stripKey: {
    fontFamily: 'DMSansBold',
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: HM.muted,
  },
  stripVal: {
    fontFamily: 'DMSansBold',
    fontSize: 13,
    color: HM.ink,
  },
  stripFoot: {
    fontSize: 11,
    lineHeight: 15,
    color: HM.muted,
    textAlign: 'center',
  },
});
