import React from 'react';
import {Image, StyleSheet, TextInput, View} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import type {Order, Payment, PickupOtp2, PickupState, Session} from '../api';
import {formatAmount, formatTime, shortId} from '../model';
import {MONO_FONT, TABULAR_STYLE} from '../motion';
import {SlideActionTrack} from './SlideActionTrack';
import {TelemetryOrb} from './TelemetryOrb';
import {Button, Heading, Icon, Label, T} from '../ui';

const OB = {
  bg: '#090B0E',
  surface: '#111419',
  raised: '#171B22',
  hairline: '#252A33',
  hairlineBright: '#2E3542',
  ink: '#F4F6F9',
  muted: '#8B94A3',
  orange: '#FF551F',
  emerald: '#10B981',
  amber: '#F59E0B',
  crimson: '#EF4444',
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
  const lidColor =
    pickupState === 'open' || order.status === 'Completed'
      ? OB.emerald
      : pickupState === 'reconciliation_required'
        ? OB.crimson
        : pickupState === 'unlock_pending'
          ? OB.amber
          : OB.ink;

  const cells = [
    {
      label: 'LINK',
      value: stale ? 'STALE' : 'FRESH',
      color: stale ? OB.muted : OB.emerald,
      orb: true,
    },
    {
      label: 'ROVER',
      value: order.bot ? shortId(order.bot.id) : 'Awaiting',
      color: OB.ink,
    },
    {
      label: 'BATTERY',
      value: order.bot?.battery_level != null ? `${order.bot.battery_level}%` : 'Unknown',
      color:
        order.bot?.battery_level != null && order.bot.battery_level <= 20
          ? OB.crimson
          : OB.ink,
    },
    {
      label: 'LID',
      value: lidLabel,
      color: lidColor,
    },
  ];

  return (
    <View style={styles.sensorWrap}>
      <View style={styles.sensorHeader}>
        <T style={styles.microLabel}>LIVE SENSOR STRIP</T>
        <T style={[styles.microStatus, {color: stale ? OB.muted : OB.emerald}]}>
          {stale ? 'Telemetry unavailable' : 'Telemetry fresh'}
        </T>
      </View>
      <View style={styles.sensorGrid}>
        {cells.map(cell => (
          <View key={cell.label} style={styles.sensorCell}>
            <T style={styles.sensorCellLabel}>{cell.label}</T>
            <View style={styles.sensorValueRow}>
              {cell.orb ? (
                <TelemetryOrb
                  status={stale ? 'stale' : 'fresh'}
                  size={12}
                  accentColor={OB.emerald}
                />
              ) : null}
              <T numberOfLines={1} style={[styles.sensorCellValue, {color: cell.color}]}>
                {cell.value}
              </T>
            </View>
          </View>
        ))}
      </View>
      <T style={styles.sensorMeta}>
        {qa
          ? 'Sample data · Offline QA Preview'
          : 'Last received ' + formatTime(order.bot?.last_seen_at)}{' '}
        · Arrival ETA will appear when supplied by the backend.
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
    <View style={styles.vaultCard}>
      <View style={styles.relayHead}>
        <View style={{flex: 1, minWidth: 0, gap: 3}}>
          <T style={[styles.microLabel, {color: OB.amber}]}>DISPLAY-ONLY RELAY · NO LID ACCESS</T>
          <Heading style={styles.vaultTitle}>Courier OTP · OTP 1</Heading>
        </View>
        <View style={styles.lockTag}>
          <Icon name="lock-closed-outline" size={13} color={OB.muted} />
          <T style={styles.lockTagText}>SEALED</T>
        </View>
      </View>

      <T style={styles.bodyMuted}>
        If Amazon, Flipkart or your delivery company sends a code, enter it here. HostelXpress
        forwards it once to the assigned rover display for the delivery person. OTP 1 does not open
        a compartment.
      </T>

      {sessionMode === 'real' ? (
        <View style={{gap: 12}}>
          <TextInput
            accessibilityLabel="Delivery-company OTP 1"
            value={courierCode}
            onChangeText={setCourierCode}
            placeholder="4–8 digit courier OTP"
            placeholderTextColor="#667085"
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
            autoComplete="off"
            style={styles.otpInput}
          />
          <Button
            variant="orange"
            onPress={onSendCourierCode}
            disabled={otpBusy || !validCode}
            loading={otpBusy}
            icon="send-outline"
            testID="courier-otp1-send"
          >
            Send OTP 1 to rover display
          </Button>
          {courierQueued ? (
            <View accessibilityRole="alert" style={styles.successBanner}>
              <Icon name="checkmark-circle-outline" size={16} color={OB.emerald} />
              <T style={styles.successBannerText}>
                Code queued for one-time rover display. This does not confirm courier verification
                or authorize a lid.
              </T>
            </View>
          ) : null}
        </View>
      ) : null}

      {qa ? (
        <T style={styles.footNote}>Offline preview · No courier code is transmitted.</T>
      ) : null}
      {demo ? (
        <T style={styles.footNote}>Courier relay requires a real assigned delivery.</T>
      ) : null}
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
  const unlocked = pickupState === 'open';

  const expired =
    payment?.status === 'pending' && payment.expires_at
      ? Date.parse(payment.expires_at) <= now
      : false;
  const alreadyPaid = payment?.status === 'paid';
  const refunded = payment?.status === 'refunded';
  const paymentFailed = payment?.status === 'failed';
  const reconciling = payment?.status === 'reconciling';
  const needsReview = expired || refunded || paymentFailed || reconciling;

  const feeVerified =
    order.status === 'Paid' || order.status === 'Completed' || alreadyPaid;
  const node1Color = needsReview
    ? OB.crimson
    : feeVerified
      ? OB.emerald
      : OB.orange;
  const node1State = needsReview
    ? 'HOLD'
    : feeVerified
      ? 'VERIFIED'
      : 'DUE';

  const node2Color =
    unlocked || order.status === 'Completed'
      ? OB.emerald
      : pickupState === 'reconciliation_required'
        ? OB.crimson
        : pickupState === 'otp_required' || pickupState === 'unlock_pending'
          ? OB.orange
          : '#4B5563';
  const node2State =
    order.status === 'Completed'
      ? 'LATCHED'
      : unlocked
        ? 'BAY OPEN'
        : pickupState === 'reconciliation_required'
          ? 'REVIEW'
          : pickupState === 'unlock_pending'
            ? 'ACK WAIT'
            : pickupState === 'otp_required'
              ? 'ARMED'
              : 'LOCKED';

  const otpLive =
    sessionMode === 'real' && !!pickupOtp && Date.parse(pickupOtp.expires_at) > now;
  const otpExpired =
    sessionMode === 'real' && !!pickupOtp && Date.parse(pickupOtp.expires_at) <= now;
  const otpDigits = otpLive && pickupOtp ? pickupOtp.code.split('') : [];

  return (
    <View style={{gap: 14}}>
      {/* Unified Two-Stage Interlock Circuit Header */}
      <View style={styles.circuitCard}>
        <View style={styles.circuitRow}>
          <View style={styles.circuitNode}>
            <View style={[styles.circuitLed, {backgroundColor: node1Color}]} />
            <View style={{minWidth: 0, flexShrink: 1}}>
              <T style={styles.circuitStep}>1. {formatAmount(order.amount)} FEE</T>
              <T style={[styles.circuitState, {color: node1Color}]}>{node1State}</T>
            </View>
          </View>

          <View style={styles.circuitTraceWrap}>
            <View
              style={[
                styles.circuitTrace,
                {backgroundColor: feeVerified ? OB.emerald : OB.hairlineBright},
              ]}
            />
          </View>

          <View style={[styles.circuitNode, {justifyContent: 'flex-end'}]}>
            <View style={{minWidth: 0, flexShrink: 1, alignItems: 'flex-end'}}>
              <T style={styles.circuitStep}>2. ROVER OTP 2</T>
              <T style={[styles.circuitState, {color: node2Color}]}>{node2State}</T>
            </View>
            <View style={[styles.circuitLed, {backgroundColor: node2Color}]} />
          </View>
        </View>
      </View>

      {/* STAGE A: Arrived — Payment Settlement QR Viewfinder */}
      {order.status === 'Arrived' ? (
        <View style={styles.vaultCard}>
          <View style={styles.payHead}>
            <View style={{flex: 1, minWidth: 0, gap: 3}}>
              <Label style={{color: OB.muted}}>Pay &amp; unlock</Label>
              <Heading style={styles.vaultTitle}>Delivery Fee Settlement</Heading>
            </View>
            <View style={{alignItems: 'flex-end'}}>
              <T style={styles.amountMono}>{formatAmount(order.amount)}</T>
              <T style={styles.amountSub}>INR · DELIVERY FEE</T>
            </View>
          </View>

          <View style={styles.upiRow}>
            <View style={styles.upiIconBox}>
              <Icon name="wallet-outline" color={OB.orange} size={19} />
            </View>
            <View style={{flex: 1, minWidth: 0}}>
              <T style={styles.upiTitle}>UPI QR</T>
              <T style={styles.upiSub}>
                {qa ? 'Offline sample' : 'Scan with any UPI app on another device'}
              </T>
            </View>
            <Icon name="checkmark-circle" color={OB.emerald} size={19} />
          </View>

          {payment && !alreadyPaid && !needsReview ? (
            <View style={styles.qrStage}>
              <T style={styles.microLabel}>
                {payment.provider === 'demo' ? 'NONPAYABLE DEMO QR' : 'SECURE PAYMENT QR'}
              </T>
              <View style={styles.viewfinder}>
                <View style={[styles.bracket, styles.bTL]} />
                <View style={[styles.bracket, styles.bTR]} />
                <View style={[styles.bracket, styles.bBL]} />
                <View style={[styles.bracket, styles.bBR]} />

                <View style={styles.qrPad}>
                  {payment.provider === 'demo' &&
                  payment.qr_payload &&
                  !/^upi:/i.test(payment.qr_payload) ? (
                    <QRCode
                      value={payment.qr_payload}
                      size={174}
                      backgroundColor="#FFFFFF"
                      color="#111315"
                    />
                  ) : payment.qr_image_url && /^https:\/\//i.test(payment.qr_image_url) ? (
                    <Image
                      source={{uri: payment.qr_image_url}}
                      accessibilityLabel="Payment QR supplied by the payment provider"
                      style={{width: 174, height: 174}}
                    />
                  ) : (
                    <Icon name="qr-code-outline" size={140} color="#64748B" />
                  )}
                </View>
              </View>
              <T style={styles.qrCaption}>
                {payment.provider === 'demo'
                  ? 'This code is a demo reference. It cannot accept UPI payments.'
                  : 'Wait for server verification after paying. Payment alone does not confirm the physical lid is open.'}
              </T>
              {payment.expires_at ? (
                <T style={styles.expiryMono}>
                  {expired
                    ? 'QR expired. Contact support. Do not pay this QR.'
                    : 'Valid until ' + formatTime(payment.expires_at)}
                </T>
              ) : null}
            </View>
          ) : null}

          <View style={styles.safetyCallout}>
            <T style={styles.safetyTitle}>Two-stage unlock safety</T>
            <T style={styles.safetyBody}>
              Payment and your HostelXpress pickup OTP (OTP 2) must BOTH be verified before your
              assigned inner lid can be authorized.
            </T>
          </View>

          {expired ? (
            <T accessibilityRole="alert" style={styles.alertCrimson}>
              This QR has expired. Do not pay it. Contact support so the earlier payment attempt can
              be reconciled safely.
            </T>
          ) : null}
          {refunded ? (
            <T accessibilityRole="alert" style={styles.alertCrimson}>
              This payment was refunded. Do not pay again until HostelXpress support reviews your
              order.
            </T>
          ) : null}
          {paymentFailed ? (
            <T accessibilityRole="alert" style={styles.alertCrimson}>
              The payment attempt failed. Ask support to review the booking before paying again.
            </T>
          ) : null}
          {reconciling ? (
            <T accessibilityRole="alert" style={styles.alertCrimson}>
              The provider has not confirmed whether a payment QR was created. Do not retry a
              charge; contact support.
            </T>
          ) : null}
          {alreadyPaid ? (
            <T accessibilityRole="alert" style={styles.alertEmerald}>
              Payment is verified. Waiting for the order and rover state to update. Do not pay
              again.
            </T>
          ) : null}

          <Button
            variant="orange"
            onPress={needsReview ? onHelp : onPreparePayment}
            loading={busy}
            disabled={qa || alreadyPaid}
            icon={needsReview ? 'headset-outline' : 'qr-code-outline'}
            testID="payment-create"
            accessibilityLabel={
              needsReview
                ? 'Contact HostelXpress support'
                : alreadyPaid
                  ? 'Payment already verified'
                  : 'Show UPI payment QR'
            }
          >
            {refunded
              ? 'Refunded · Contact Support'
              : paymentFailed
                ? 'Failed · Contact Support'
                : reconciling
                  ? 'QR status unclear · Contact Support'
                  : expired
                    ? 'QR expired · Contact Support'
                    : alreadyPaid
                      ? 'Payment verified'
                      : 'Show ' + formatAmount(order.amount) + ' UPI QR'}
          </Button>
          {qa ? (
            <T style={styles.footNoteCentered}>
              Offline sample · Payments require the connected backend.
            </T>
          ) : null}
        </View>
      ) : null}

      {/* STAGE B: Paid — Interlock Status + Tactile OTP 2 Nixie Vault */}
      {order.status === 'Paid' ? (
        <View style={styles.vaultCard}>
          <View style={styles.paidStatusHero}>
            <View
              style={[
                styles.statusEmblem,
                {
                  borderColor: unlocked
                    ? OB.emerald
                    : pickupState === 'reconciliation_required'
                      ? OB.crimson
                      : OB.orange,
                  backgroundColor: unlocked
                    ? '#10B9811F'
                    : pickupState === 'reconciliation_required'
                      ? '#EF44441F'
                      : '#FF551F1F',
                },
              ]}
            >
              <Icon
                name={
                  unlocked
                    ? 'lock-open-outline'
                    : pickupState === 'reconciliation_required'
                      ? 'alert-circle-outline'
                      : 'shield-checkmark-outline'
                }
                size={28}
                color={
                  unlocked
                    ? OB.emerald
                    : pickupState === 'reconciliation_required'
                      ? OB.crimson
                      : OB.orange
                }
              />
            </View>
            <Heading style={styles.paidHeading}>
              {unlocked
                ? 'Ready to Collect · Bay ' + order.compartment_id
                : pickupState === 'otp_required'
                  ? 'Payment Confirmed · Pickup OTP Required'
                  : pickupState === 'unlock_pending'
                    ? 'Pickup Verified · Waiting for Unlock'
                    : pickupState === 'reconciliation_required'
                      ? 'Pickup Needs Support'
                      : 'Payment Confirmed · Checking Pickup Status'}
            </Heading>
            <T style={styles.paidBody}>
              {unlocked
                ? 'Take your parcel and close the lid firmly. Wait for the rover to confirm closure.'
                : pickupState === 'otp_required'
                  ? 'Generate OTP 2 below, then enter it on the rover display. Payment alone cannot open the compartment.'
                  : pickupState === 'unlock_pending'
                    ? 'Your pickup was verified. Wait for confirmation that your assigned bay is open.'
                    : pickupState === 'reconciliation_required'
                      ? 'Your pickup needs operator review. Contact support before trying again.'
                      : 'Waiting for a fresh pickup status for your assigned bay. Keep the compartment closed and contact support if this continues.'}
            </T>
          </View>

          {pickupState === 'otp_required' ? (
            <View style={styles.otpVaultInset}>
              <View style={styles.otpVaultHead}>
                <Label style={{color: OB.orange}}>Student pickup vault</Label>
                <T style={styles.keypadBadge}>ROVER KEYPAD ONLY</T>
              </View>
              <Heading style={styles.otpVaultTitle}>HostelXpress pickup OTP · OTP 2</Heading>
              <T style={styles.bodyMuted}>
                Enter this code on your assigned rover screen. Only a signed rover request and a
                verified ₹10 payment can authorize the correct compartment.
              </T>

              {otpLive && pickupOtp ? (
                <View style={styles.nixieWrap}>
                  <View
                    accessible
                    accessibilityLabel={`Pickup OTP 2 code ${pickupOtp.code}`}
                    style={styles.nixieRow}
                  >
                    {otpDigits.map((digit, index) => (
                      <View key={`${index}-${digit}`} style={styles.nixieCell}>
                        <T style={styles.nixieDigit}>{digit}</T>
                        <View style={styles.nixieFilament} />
                      </View>
                    ))}
                  </View>
                  <T style={styles.expiryMono}>
                    Bay {pickupOtp.compartment} · Valid until {formatTime(pickupOtp.expires_at)}
                  </T>
                </View>
              ) : null}

              {otpExpired ? (
                <T accessibilityRole="alert" style={styles.alertCrimson}>
                  Pickup code expired. Contact support for reconciliation.
                </T>
              ) : null}

              {sessionMode === 'real' && !pickupOtp ? (
                <SlideActionTrack
                  label="Generate pickup OTP 2"
                  hint="Slide or tap to issue rover keypad code"
                  onTrigger={onCreatePickupOtp}
                  busy={otpBusy}
                  disabled={otpBusy}
                  testID="pickup-otp2-create"
                  accessibilityLabel="Generate pickup OTP 2"
                  accent="orange"
                />
              ) : null}

              {qa ? (
                <T style={styles.footNote}>
                  QA preview only · No real pickup code will be issued.
                </T>
              ) : null}
              {demo ? (
                <T style={styles.footNote}>
                  This feature requires real authenticated delivery and captured payment.
                </T>
              ) : null}
            </View>
          ) : null}

          <Button variant="secondary" icon="headset-outline" onPress={onHelp}>
            Get Help
          </Button>
        </View>
      ) : null}

      {/* STAGE C: Completed — Latched Seal Confirmation */}
      {order.status === 'Completed' ? (
        <View style={[styles.vaultCard, styles.completedCard]}>
          <View style={styles.completedSeal}>
            <Icon name="checkmark-circle" size={46} color={OB.emerald} />
          </View>
          <Heading style={styles.paidHeading}>Delivery Complete · Compartment Latched</Heading>
          <T style={styles.paidBody}>Parcel collected and physical closure confirmed.</T>
          {onHome || onHistory ? (
            <View style={{width: '100%', gap: 10, marginTop: 4}}>
              {onHome ? (
                <Button onPress={onHome} icon="home-outline">
                  Return to Home Dashboard
                </Button>
              ) : null}
              {onHistory ? (
                <Button onPress={onHistory} variant="secondary">
                  View delivery history
                </Button>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Compact 56px Live Telemetry Sensor Strip */}
      <TelemetrySensorStrip
        order={order}
        pickupState={pickupState}
        stale={stale}
        qa={qa}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  circuitCard: {
    backgroundColor: OB.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: OB.hairline,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  circuitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  circuitNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  circuitLed: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  circuitStep: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.7,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  circuitState: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 13,
    letterSpacing: 0.8,
    ...TABULAR_STYLE,
  },
  circuitTraceWrap: {
    flex: 1,
    minWidth: 20,
    alignItems: 'center',
  },
  circuitTrace: {
    width: '100%',
    height: 1.5,
    borderRadius: 1,
  },
  vaultCard: {
    backgroundColor: OB.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: OB.hairline,
    padding: 18,
    gap: 14,
  },
  relayHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  vaultTitle: {
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.4,
    color: OB.ink,
  },
  lockTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: OB.raised,
    borderWidth: 1,
    borderColor: OB.hairline,
  },
  lockTagText: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.8,
    color: OB.muted,
    ...TABULAR_STYLE,
  },
  bodyMuted: {
    fontSize: 12,
    lineHeight: 19,
    color: OB.muted,
  },
  otpInput: {
    fontFamily: MONO_FONT,
    backgroundColor: OB.bg,
    color: OB.ink,
    borderColor: OB.hairlineBright,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 16,
    minHeight: 50,
    letterSpacing: 2,
    ...TABULAR_STYLE,
  },
  successBanner: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#10B98114',
    borderWidth: 1,
    borderColor: '#10B98140',
  },
  successBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#A7F3D0',
  },
  payHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  amountMono: {
    fontFamily: MONO_FONT,
    fontSize: 26,
    lineHeight: 32,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  amountSub: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 13,
    letterSpacing: 0.8,
    color: OB.muted,
  },
  upiRow: {
    padding: 13,
    backgroundColor: OB.raised,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: OB.hairline,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  upiIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FF551F1A',
    borderWidth: 1,
    borderColor: '#FF551F40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiTitle: {
    fontFamily: 'DMSansBold',
    fontSize: 13,
    color: OB.ink,
  },
  upiSub: {
    fontSize: 12,
    color: OB.muted,
  },
  qrStage: {
    gap: 12,
    alignItems: 'center',
    backgroundColor: OB.bg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: OB.hairline,
    padding: 18,
  },
  viewfinder: {
    padding: 12,
    position: 'relative',
  },
  bracket: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderColor: OB.orange,
  },
  bTL: {top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 6},
  bTR: {top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 6},
  bBL: {bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 6},
  bBR: {bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 6},
  qrPad: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
  },
  qrCaption: {
    fontSize: 12,
    lineHeight: 18,
    color: '#CBD5E1',
    textAlign: 'center',
  },
  expiryMono: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 15,
    color: OB.muted,
    textAlign: 'center',
    ...TABULAR_STYLE,
  },
  safetyCallout: {
    backgroundColor: OB.raised,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FF551F30',
    padding: 13,
    gap: 4,
  },
  safetyTitle: {
    fontFamily: 'DMSansBold',
    fontSize: 12,
    color: '#FDBA74',
  },
  safetyBody: {
    fontSize: 12,
    lineHeight: 18,
    color: OB.muted,
  },
  alertCrimson: {
    fontSize: 12,
    lineHeight: 18,
    color: '#FCA5A5',
    backgroundColor: '#EF444418',
    borderWidth: 1,
    borderColor: '#EF444440',
    borderRadius: 12,
    padding: 12,
  },
  alertEmerald: {
    fontSize: 12,
    lineHeight: 18,
    color: '#6EE7B7',
    backgroundColor: '#10B98118',
    borderWidth: 1,
    borderColor: '#10B98140',
    borderRadius: 12,
    padding: 12,
  },
  paidStatusHero: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 6,
  },
  statusEmblem: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paidHeading: {
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.4,
    textAlign: 'center',
    color: OB.ink,
  },
  paidBody: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    color: '#CBD5E1',
  },
  otpVaultInset: {
    backgroundColor: OB.bg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: OB.hairlineBright,
    padding: 16,
    gap: 12,
  },
  otpVaultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  keypadBadge: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.8,
    color: OB.muted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: OB.raised,
    borderWidth: 1,
    borderColor: OB.hairline,
  },
  otpVaultTitle: {
    fontSize: 17,
    lineHeight: 23,
    color: OB.ink,
  },
  nixieWrap: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  nixieRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  nixieCell: {
    width: 42,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#12161E',
    borderWidth: 1,
    borderColor: '#FF551F66',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  nixieDigit: {
    fontFamily: MONO_FONT,
    fontSize: 26,
    lineHeight: 32,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  nixieFilament: {
    position: 'absolute',
    bottom: 0,
    left: 6,
    right: 6,
    height: 2,
    borderRadius: 1,
    backgroundColor: OB.orange,
    opacity: 0.85,
  },
  completedCard: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  completedSeal: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#10B9811A',
    borderWidth: 1,
    borderColor: '#10B98148',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sensorWrap: {
    backgroundColor: OB.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: OB.hairline,
    padding: 13,
    gap: 10,
  },
  sensorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  microLabel: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 13,
    letterSpacing: 1.1,
    color: OB.muted,
    ...TABULAR_STYLE,
  },
  microStatus: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.5,
    ...TABULAR_STYLE,
  },
  sensorGrid: {
    flexDirection: 'row',
    gap: 6,
    minHeight: 56,
  },
  sensorCell: {
    flex: 1,
    minWidth: 0,
    backgroundColor: OB.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1D222C',
    paddingHorizontal: 6,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  sensorCellLabel: {
    fontFamily: MONO_FONT,
    fontSize: 8.5,
    lineHeight: 11,
    letterSpacing: 0.9,
    color: OB.muted,
  },
  sensorValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    maxWidth: '100%',
  },
  sensorCellValue: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
    ...TABULAR_STYLE,
  },
  sensorMeta: {
    fontSize: 11,
    lineHeight: 16,
    color: OB.muted,
  },
  footNote: {
    fontSize: 11,
    lineHeight: 16,
    color: OB.muted,
  },
  footNoteCentered: {
    fontSize: 11,
    lineHeight: 16,
    color: OB.muted,
    textAlign: 'center',
  },
});