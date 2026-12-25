import React, {useState} from 'react';
import {Image, Linking, Platform, Pressable, Share, View} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {Order, Payment} from '../../api';
import {COLORS as C, formatAmount, formatTime, HM, isSafeRazorpayQrUrl} from '../../model';
import {Button, Icon, Pill, T} from '../../ui';
import {vaultStyles as styles} from './styles';

export type QrPaymentPanelProps = {
  order: Order;
  bay: number;
  payment: Payment | null;
  qa: boolean;
  demo: boolean;
  isPaid: boolean;
  isRefunded: boolean;
  isFailed: boolean;
  needsReview: boolean;
  blockedRetry: boolean;
  safeDemoQr: boolean;
  safeLiveQrUrl: boolean;
  busy: boolean;
  onPreparePayment: () => void;
  onHelp: () => void;
};

type ActionNotice = {
  key: string;
  tone: 'info' | 'error';
  text: string;
};

export function QrPaymentPanel({
  order,
  bay,
  payment,
  qa,
  demo,
  isPaid,
  isRefunded,
  isFailed,
  needsReview,
  blockedRetry,
  safeDemoQr,
  safeLiveQrUrl,
  busy,
  onPreparePayment,
  onHelp,
}: QrPaymentPanelProps) {
  const [rawNotice, setRawNotice] = useState<ActionNotice | null>(null);

  // Strictly aligned with services/api/app/payments.py: live/test orders only
  // return an HTTPS Razorpay QR image URL (never a upi:// intent or short_url).
  const liveQrUrl =
    safeLiveQrUrl &&
    !blockedRetry &&
    !isPaid &&
    !demo &&
    !qa &&
    isSafeRazorpayQrUrl(payment?.qr_image_url)
      ? payment!.qr_image_url!
      : null;

  const noticeKey = `${liveQrUrl ?? ''}|${payment?.status ?? ''}|${isPaid}|${blockedRetry}`;
  const notice = rawNotice?.key === noticeKey ? rawNotice : null;
  const setNotice = (next: Omit<ActionNotice, 'key'> | null) => {
    setRawNotice(next ? {key: noticeKey, ...next} : null);
  };

  const openLiveQrLink = async () => {
    if (!liveQrUrl || !isSafeRazorpayQrUrl(liveQrUrl)) return;
    setNotice(null);
    try {
      await Linking.openURL(liveQrUrl);
    } catch {
      setNotice({
        tone: 'error',
        text: 'Could not open the Razorpay QR link on this device. Use Share QR link to save or send it.',
      });
    }
  };

  const shareLiveQrLink = async () => {
    if (!liveQrUrl || !isSafeRazorpayQrUrl(liveQrUrl)) return;
    setNotice(null);
    const amountLabel = formatAmount(order.amount);
    const message = `Pay ${amountLabel} for HostelXpress delivery: ${liveQrUrl}`;

    if (Platform.OS === 'web') {
      const nav = typeof navigator !== 'undefined' ? navigator : undefined;
      try {
        if (nav && typeof nav.share === 'function') {
          await nav.share({title: 'HostelXpress UPI QR', text: message, url: liveQrUrl});
          return;
        }
      } catch (err) {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
          return;
        }
      }
      try {
        if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
          await nav.clipboard.writeText(liveQrUrl);
          setNotice({tone: 'info', text: 'QR link copied to clipboard. Open it on another phone or browser.'});
          return;
        }
      } catch {
        // Fall through to honest unavailable feedback
      }
      setNotice({
        tone: 'error',
        text: 'Sharing is unavailable in this browser. Long-press the QR image or open it directly.',
      });
      return;
    }

    try {
      await Share.share({message, url: liveQrUrl});
    } catch {
      setNotice({
        tone: 'error',
        text: 'Could not share the QR link right now. Tap Open QR image in browser instead.',
      });
    }
  };

  return (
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
      ) : safeLiveQrUrl && payment?.qr_image_url && isSafeRazorpayQrUrl(payment.qr_image_url) ? (
        <View style={{gap: 12}}>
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

          {liveQrUrl ? (
            <View style={styles.upiActionStack}>
              <View style={styles.upiActionRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open QR image in browser"
                  testID="payment-open-qr"
                  onPress={() => void openLiveQrLink()}
                  style={({pressed}) => [styles.upiActionBtn, pressed && {opacity: 0.85}]}>
                  <Icon name="open-outline" size={16} color={HM.brassBright} />
                  <T style={styles.upiActionBtnText}>Open QR image in browser</T>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Share QR link"
                  testID="payment-share-qr"
                  onPress={() => void shareLiveQrLink()}
                  style={({pressed}) => [styles.upiActionBtn, styles.upiActionBtnSecondary, pressed && {opacity: 0.85}]}>
                  <Icon name="share-social-outline" size={16} color={HM.bone} />
                  <T style={styles.upiActionBtnText}>Share QR link</T>
                </Pressable>
              </View>

              <T style={styles.singlePhoneTip}>
                On one phone? Save/screenshot QR → open GPay/PhonePe → Upload from gallery
              </T>

              {notice ? (
                <View
                  accessibilityRole={notice.tone === 'error' ? 'alert' : 'text'}
                  style={[styles.actionFeedbackBox, notice.tone === 'error' && styles.actionFeedbackWarn]}>
                  <T style={[styles.actionFeedbackTxt, notice.tone === 'error' && styles.actionFeedbackWarnTxt]}>
                    {notice.text}
                  </T>
                </View>
              ) : null}
            </View>
          ) : null}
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
  );
}
