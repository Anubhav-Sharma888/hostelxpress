import React, {useEffect, useState} from 'react';
import {Image, Pressable, TextInput, View} from 'react-native';
import {router, useLocalSearchParams} from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import {ApiError, Order, Payment, PickupOtp2, request} from '../../api';
import {hostelName} from '../../campus';
import {CampusMap} from '../../components/CampusMap';
import {COLORS as C, derivePickupState, FLOW, formatAmount, formatTime, freshRoverPosition, isStale, nextDemoAction, shortId, STATUS_COPY} from '../../model';
import {useApp} from '../../state';
import {useClock} from '../../hooks/useClock';
import {Button, Card, common, ErrorNotice, Heading, Icon, Label, Loading, T} from '../../ui';

const title = {fontSize: 20, lineHeight: 26, letterSpacing: -0.4};
const pickupLabels = ['Pay Due', 'Verify', 'Assigned', 'Done'];

export default function DeliveryDetail() {
  const {id} = useLocalSearchParams<{id: string}>();
  const {session} = useApp();
  return <DeliveryContent key={id + ':' + (session ? (session.mode === 'qa-preview' ? 'qa-preview:' + session.user.id : session.access_token) : 'signed-out')} />;
}

function DeliveryContent() {
  const {id} = useLocalSearchParams<{id: string}>();
  const {orders, loading, session, advance, refresh} = useApp();
  const storedOrder = orders.find(item => item.id === id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [pickupOtp, setPickupOtp] = useState<PickupOtp2 | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [courierCode, setCourierCode] = useState('');
  const [courierQueued, setCourierQueued] = useState(false);
  const [previewStage, setPreviewStage] = useState<number | null>(null);
  const [showPreviewControls, setShowPreviewControls] = useState(false);
  const now = useClock();
  const qa = session?.mode === 'qa-preview';
  const demo = session?.mode === 'demo';
  const paymentToken = session && session.mode !== 'qa-preview' ? session.access_token : undefined;
  const paymentOrderId = storedOrder?.id;
  const paymentOrderStatus = storedOrder?.status;
  const paymentPickupState = storedOrder?.pickup_state;

  useEffect(() => {
    if (!paymentToken || !paymentOrderId ||
        !['Arrived', 'Paid'].includes(paymentOrderStatus || '')) return;
    let active = true;
    void request<Payment>('/v1/orders/' + encodeURIComponent(paymentOrderId) + '/payment',
      paymentToken, {timeoutMs: 75000}).then(result => {
        if (active) setPayment(result);
      }).catch(err => {
        if (active && !(err instanceof ApiError && err.status === 404)) {
          setError((err as Error).message);
        }
      });
    return () => { active = false; };
  }, [paymentToken, paymentOrderId, paymentOrderStatus]);

  useEffect(() => {
    if (session?.mode !== 'real' || !paymentToken || !paymentOrderId ||
        paymentOrderStatus !== 'Paid' || paymentPickupState !== 'otp_required') return;
    let active = true;
    void request<PickupOtp2>('/v1/orders/' + encodeURIComponent(paymentOrderId) + '/pickup-otp',
      paymentToken).then(result => {
        if (active) setPickupOtp(result);
      }).catch(err => {
        if (active && !(err instanceof ApiError && err.status === 404)) {
          setError((err as Error).message);
        }
      });
    return () => {active = false;};
  }, [paymentToken, paymentOrderId, paymentOrderStatus, paymentPickupState, session?.mode]);

  if (!storedOrder) {
    return loading ? <Loading /> : <View style={{gap: 16}}>
      <Heading style={title}>Delivery unavailable.</Heading>
      <Button onPress={() => router.replace('/deliveries')}>Back to my deliveries</Button>
    </View>;
  }
  if (session?.mode === 'real' && storedOrder.is_demo) {
    return <Card style={{gap: 12}}>
      <Label>{shortId(storedOrder.id)}</Label>
      <Heading style={title}>Test booking saved</Heading>
      <T>{storedOrder.parcel_label} · {hostelName(storedOrder.destination_hostel_block)}</T>
      <T style={{color: C.muted}}>Your booking is stored in staging. It has no rover assignment and no charge.</T>
      <Button variant="secondary" onPress={() => router.push({pathname: '/deliveries', params: {view: 'active'}})}>Back to active orders</Button>
    </Card>;
  }

  const order: Order = qa && previewStage !== null ? {
    ...storedOrder,
    status: previewStage === 0 ? 'Arrived' : previewStage === 3 ? 'Completed' : 'Paid',
    compartment_id: storedOrder.compartment_id ?? 2,
    payment_status: previewStage === 0 ? 'Unpaid' : 'SimPaid',
    bot: {
      ...(storedOrder.bot || {id: 'qa-preview-rover', battery_level: 87, current_lat: null, current_lng: null}),
      status: previewStage === 2 ? 'UNLOCKED' : 'AT_HOSTEL',
      last_seen_at: new Date(now).toISOString(),
    },
  } : storedOrder;
  const stale = isStale(order.bot?.last_seen_at, now);
  const pickupState = derivePickupState(order, session?.mode ?? 'real', now);
  const unlocked = pickupState === 'open';
  const handover = ['Arrived', 'Paid', 'Completed'].includes(order.status);
  const pickupStage = order.status === 'Completed' ? 3 : unlocked ? 2 : order.status === 'Paid' ? 1 : 0;
  const expired = payment?.status === 'pending' && payment.expires_at ? Date.parse(payment.expires_at) <= now : false;
  const alreadyPaid = payment?.status === 'paid';
  const refunded = payment?.status === 'refunded';
  const paymentFailed = payment?.status === 'failed';
  const reconciling = payment?.status === 'reconciling';
  const needsReview = expired || refunded || paymentFailed || reconciling;
  const next = nextDemoAction(order.status);
  const roverPosition = session?.mode === 'real' ? freshRoverPosition(order.bot, now) : null;
  const destination = hostelName(order.destination_hostel_block);
  const status = unlocked ? 'Ready to collect' : order.status === 'Arrived' ? 'Arrived · Awaiting payment' : STATUS_COPY[order.status].label;
  const stageNames = ['Parcel verified & loaded', 'Compartment sealed', 'Rover dispatched across campus', 'Hostel arrival & locker unlock'];
  const stageStatuses = ['Loaded', 'Loaded', 'Transit', 'Arrived'];
  const progress = Math.max(0, FLOW.indexOf(order.status));

  const advanceDemo = async () => {
    if (!demo || !next || busy) return;
    setBusy(true);
    setError(null);
    try { await advance(order.id, next.action); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  const sendCourierCode = async () => {
    if (!session || session.mode !== 'real' || !storedOrder || otpBusy) return;
    if (!/^[0-9]{4,8}$/.test(courierCode)) {
      setError('Enter the 4–8 digit OTP provided by your delivery company.');
      return;
    }
    setOtpBusy(true);
    setError(null);
    setCourierQueued(false);
    try {
      await request('/v1/orders/' + encodeURIComponent(storedOrder.id) + '/courier-code',
        session.access_token, {method: 'POST', body: {code: courierCode}, timeoutMs: 75000});
      setCourierCode('');
      setCourierQueued(true);
    } catch (err) {setError((err as Error).message);}
    finally {setOtpBusy(false);}
  };
  const createPickupOtp = async () => {
    if (!session || session.mode !== 'real' || !storedOrder || otpBusy) return;
    setOtpBusy(true);
    setError(null);
    try {
      const issued = await request<PickupOtp2>(
        '/v1/orders/' + encodeURIComponent(storedOrder.id) + '/pickup-otp',
        session.access_token, {method: 'POST', timeoutMs: 75000});
      setPickupOtp(issued);
    } catch (err) {setError((err as Error).message);}
    finally {setOtpBusy(false);}
  };
  const preparePayment = async () => {
    if (!session || session.mode === 'qa-preview' || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await request<Payment>('/v1/orders/' + encodeURIComponent(order.id) + '/payment', session.access_token, {method: 'POST', timeoutMs: 75000});
      setPayment(result);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  const help = () => router.push('/help');

  const previewControls = qa && <View style={{gap: 8}}>
    <Pressable accessibilityRole="button" accessibilityLabel="Toggle offline sample states"
      accessibilityState={{expanded: showPreviewControls}} onPress={() => setShowPreviewControls(value => !value)}
      style={{minHeight: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: C.stone, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
      <T style={{fontSize: 12, fontFamily: 'DMSansBold', color: C.ink}}>QA Preview · Offline sample states</T>
      <Icon name={showPreviewControls ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted}/>
    </Pressable>
    {showPreviewControls && <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
      <Button small variant="secondary" onPress={() => {setPreviewStage(null); setShowPreviewControls(false);}}>Tracking sample</Button>
      {pickupLabels.map((label, index) => <Button key={label} small variant={previewStage === index ? 'primary' : 'secondary'}
        onPress={() => {setPreviewStage(index); setShowPreviewControls(false);}} testID={'qa-pickup-' + index}>{label}</Button>)}
    </View>}
  </View>;

  return <View style={{gap: 16, paddingBottom: 16}}>
    {error && <ErrorNotice message={error} />}
    {previewControls}
    {qa && !handover && <Button variant="secondary" icon="wallet-outline"
      onPress={() => setPreviewStage(0)} testID="qa-payment-preview">Preview payment screen</Button>}
    {handover ? <>
      <Card style={{padding: 0, overflow: 'hidden'}}>
        <View style={{height: 204, backgroundColor: C.stone, overflow: 'hidden'}}>
          <Image source={require('../../../assets/rover-studio/rover-open-parcel.png')} style={{width: '100%', height: '100%'}} resizeMode="cover" accessibilityLabel="Open HostelXpress rover cargo compartment"/>
          <View style={{position: 'absolute', top: 12, left: 14, backgroundColor: '#FFFFFFEE', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6}}>
            <View style={{width: 7, height: 7, borderRadius: 4, backgroundColor: pickupStage === 0 ? C.orange : C.teal}} />
            <T style={{fontFamily: 'DMSansBold', fontSize: 11, color: C.ink}}>{status}</T>
          </View>
          <View style={{position: 'absolute', top: 12, right: 14, backgroundColor: '#131518E6', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999}}>
            <T style={{fontFamily: 'DMSansBold', fontSize: 10, color: C.white}}>{shortId(order.id)}</T>
          </View>
        </View>
        <View style={{padding: 16, gap: 12}}>
          <View style={common.between}>
            <View style={{flex: 1, minWidth: 0}}>
              <T style={{fontFamily: 'DMSansBold', fontSize: 15}}>{qa ? 'QA sample rover' : order.bot ? 'Rover Bot ' + shortId(order.bot.id) : 'Campus rover'}</T>
              <T style={{fontSize: 12, color: C.muted}}>{destination} entrance</T>
            </View>
            {order.compartment_id && <View style={{backgroundColor: C.pale, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999}}>
              <T style={{fontFamily: 'DMSansBold', fontSize: 11}}>Bay {order.compartment_id}</T>
            </View>}
          </View>
          <View style={{backgroundColor: C.pale, borderRadius: 14, padding: 4, flexDirection: 'row', gap: 4}}>
            {pickupLabels.map((label, index) => {
              const activeStep = pickupStage === index;
              return <View key={label} style={{flex: 1, minWidth: 0, paddingVertical: 8, paddingHorizontal: 3, borderRadius: 10, backgroundColor: activeStep ? C.ink : 'transparent'}}>
                <T style={{textAlign: 'center', fontFamily: 'DMSansBold', fontSize: 11, color: activeStep ? C.white : C.muted}}>{index + 1}. {label}</T>
                <T style={{textAlign: 'center', fontSize: 9, lineHeight: 13, color: activeStep ? '#D1D5DB' : C.muted}}>
                  {['Payment', 'Verify', 'Bay open', 'Closed'][index]}
                </T>
              </View>;
            })}
          </View>
        </View>
      </Card>

      {order.status === 'Arrived' && <Card style={{backgroundColor: C.dark, borderColor: '#26292E', gap: 16}}>
        <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12}}>
          <View style={{flex: 1}}><Label style={{color: '#9CA3AF'}}>Pay &amp; unlock</Label><Heading style={{...title, color: C.white}}>Delivery Fee Settlement</Heading></View>
          <View style={{alignItems: 'flex-end'}}><Heading style={{fontSize: 28, lineHeight: 34, color: C.white}}>{formatAmount(order.amount)}</Heading><T style={{fontSize: 10, color: '#9CA3AF'}}>INR · Delivery fee</T></View>
        </View>
        <View style={{padding: 14, backgroundColor: '#1C1F24', borderRadius: 16, flexDirection: 'row', gap: 12, alignItems: 'center'}}>
          <Icon name="wallet-outline" color={C.orange} />
          <View style={{flex: 1}}><T style={{fontFamily: 'DMSansBold', color: C.white}}>UPI QR</T><T style={{fontSize: 12, color: '#9CA3AF'}}>{qa ? 'Offline sample' : 'Scan with any UPI app on another device'}</T></View>
          <Icon name="checkmark-circle" color="#4ADE80" />
        </View>
        {payment && !alreadyPaid && !needsReview && <View style={{gap: 12, alignItems: 'center', backgroundColor: '#1C1F24', borderRadius: 18, padding: 18}}>
          <Label style={{color: '#9CA3AF'}}>{payment.provider === 'demo' ? 'Nonpayable demo QR' : 'Secure payment QR'}</Label>
          <View style={{padding: 14, backgroundColor: C.white, borderRadius: 16}}>
            {payment.provider === 'demo' && payment.qr_payload && !/^upi:/i.test(payment.qr_payload)
              ? <QRCode value={payment.qr_payload} size={174} backgroundColor="#FFFFFF" color={C.ink} />
              : payment.qr_image_url && /^https:\/\//i.test(payment.qr_image_url)
                ? <Image source={{uri: payment.qr_image_url}} accessibilityLabel="Payment QR supplied by the payment provider" style={{width: 174, height: 174}} />
                : <Icon name="qr-code-outline" size={140} color={C.muted} />}
          </View>
          <T style={{fontSize: 12, lineHeight: 18, color: '#D1D5DB', textAlign: 'center'}}>
            {payment.provider === 'demo' ? 'This code is a demo reference. It cannot accept UPI payments.' : 'Wait for server verification after paying. Payment alone does not confirm the physical lid is open.'}
          </T>
          {payment.expires_at && <T style={{fontSize: 12, color: '#9CA3AF'}}>{expired ? 'QR expired. Contact support. Do not pay this QR.' : 'Valid until ' + formatTime(payment.expires_at)}</T>}
        </View>}
        <View style={{backgroundColor: '#1C1F24', borderRadius: 14, padding: 14, gap: 4}}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 12, color: '#FDBA74'}}>Two-stage unlock safety</T>
          <T style={{fontSize: 12, lineHeight: 18, color: '#9CA3AF'}}>Payment and your HostelXpress pickup OTP (OTP 2) must BOTH be verified before your assigned inner lid can be authorized.</T>
        </View>
        {expired && <T accessibilityRole="alert" style={{fontSize: 13, color: '#FCA5A5'}}>This QR has expired. Do not pay it. Contact support so the earlier payment attempt can be reconciled safely.</T>}
        {refunded && <T accessibilityRole="alert" style={{fontSize: 13, color: '#FCA5A5'}}>This payment was refunded. Do not pay again until HostelXpress support reviews your order.</T>}
        {paymentFailed && <T accessibilityRole="alert" style={{fontSize: 13, color: '#FCA5A5'}}>The payment attempt failed. Ask support to review the booking before paying again.</T>}
        {reconciling && <T accessibilityRole="alert" style={{fontSize: 13, color: '#FCA5A5'}}>The provider has not confirmed whether a payment QR was created. Do not retry a charge; contact support.</T>}
        {alreadyPaid && <T accessibilityRole="alert" style={{fontSize: 13, color: '#4ADE80'}}>Payment is verified. Waiting for the order and rover state to update. Do not pay again.</T>}
        <Button variant="orange" onPress={needsReview ? help : () => void preparePayment()} loading={busy}
          disabled={qa || alreadyPaid} icon={needsReview ? 'headset-outline' : 'qr-code-outline'} testID="payment-create"
          accessibilityLabel={needsReview ? 'Contact HostelXpress support' : alreadyPaid ? 'Payment already verified' : 'Show UPI payment QR'}>
          {refunded ? 'Refunded · Contact Support' : paymentFailed ? 'Failed · Contact Support'
            : reconciling ? 'QR status unclear · Contact Support'
            : expired ? 'QR expired · Contact Support'
            : alreadyPaid ? 'Payment verified' : 'Show ' + formatAmount(order.amount) + ' UPI QR'}
        </Button>
        {qa && <T style={{fontSize: 11, color: '#9CA3AF', textAlign: 'center'}}>Offline sample · Payments require the connected backend.</T>}
      </Card>}

      {order.status === 'Paid' && <Card style={{backgroundColor: C.dark, borderColor: '#26292E', alignItems: 'center', paddingVertical: 28, gap: 14}}>
        <View style={{height: 64, width: 64, borderRadius: 32, backgroundColor: unlocked ? C.teal : C.orange, alignItems: 'center', justifyContent: 'center'}}>
          <Icon name={unlocked ? 'lock-open-outline' : 'time-outline'} size={30} color={C.white} />
        </View>
        <Heading style={{...title, textAlign: 'center', color: C.white}}>
          {unlocked ? 'Ready to Collect · Bay ' + order.compartment_id : pickupState === 'otp_required' ? 'Payment Confirmed · Pickup OTP Required' : pickupState === 'unlock_pending' ? 'Pickup Verified · Waiting for Unlock' : pickupState === 'reconciliation_required' ? 'Pickup Needs Support' : 'Payment Confirmed · Checking Pickup Status'}
        </Heading>
        <T style={{fontSize: 13, lineHeight: 20, textAlign: 'center', color: '#D1D5DB'}}>
          {unlocked ? 'Take your parcel and close the lid firmly. Wait for the rover to confirm closure.' : pickupState === 'otp_required' ? 'Generate OTP 2 below, then enter it on the rover display. Payment alone cannot open the compartment.' : pickupState === 'unlock_pending' ? 'Your pickup was verified. Wait for confirmation that your assigned bay is open.' : pickupState === 'reconciliation_required' ? 'Your pickup needs operator review. Contact support before trying again.' : 'Waiting for a fresh pickup status for your assigned bay. Keep the compartment closed and contact support if this continues.'}
        </T>
        <Button variant="secondary" icon="headset-outline" onPress={help}>Get Help</Button>
      </Card>}

      {order.status === 'Paid' && pickupState === 'otp_required' && <Card style={{backgroundColor: C.dark, borderColor: '#26292E', gap: 14}}>
        <Label style={{color: '#9CA3AF'}}>Student pickup vault</Label>
        <Heading style={{fontSize: 19, lineHeight: 25, color: C.white}}>HostelXpress pickup OTP · OTP 2</Heading>
        <T style={{fontSize: 12, lineHeight: 19, color: '#9CA3AF'}}>Enter this code on your assigned rover screen. Only a signed rover request and a verified ₹10 payment can authorize the correct compartment.</T>
        {session?.mode === 'real' && pickupOtp && Date.parse(pickupOtp.expires_at) > now &&
          <View style={{alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: '#1C1F24', gap: 6}}>
            <Heading style={{fontSize: 34, lineHeight: 42, letterSpacing: 8, color: C.white}}>{pickupOtp.code}</Heading>
            <T style={{fontSize: 12, color: '#9CA3AF'}}>Bay {pickupOtp.compartment} · Valid until {formatTime(pickupOtp.expires_at)}</T>
          </View>}
        {session?.mode === 'real' && pickupOtp && Date.parse(pickupOtp.expires_at) <= now &&
          <T accessibilityRole="alert" style={{color: '#FCA5A5'}}>Pickup code expired. Contact support for reconciliation.</T>}
        {session?.mode === 'real' && !pickupOtp &&
          <Button variant="orange" onPress={() => void createPickupOtp()} loading={otpBusy} icon="shield-checkmark-outline"
            testID="pickup-otp2-create">Generate pickup OTP 2</Button>}
        {qa && <T style={{fontSize: 12, color: '#9CA3AF'}}>QA preview only · No real pickup code will be issued.</T>}
        {session?.mode === 'demo' && <T style={{fontSize: 12, color: '#9CA3AF'}}>This feature requires real authenticated delivery and captured payment.</T>}
      </Card>}

      <Card style={{gap: 12}}>
        <View style={common.between}>
          <T style={{fontFamily: 'DMSansBold', fontSize: 13}}>Rover Bay Status</T>
          <T style={{fontSize: 11, color: C.muted}}>Assigned bay only</T>
        </View>
        {[1, 2, 3].map(bay => {
          const isOpenBay = unlocked && bay === order.compartment_id;
          return <View key={bay} style={{padding: 13, backgroundColor: isOpenBay ? C.mint : C.pale, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <Icon name={isOpenBay ? 'lock-open-outline' : 'lock-closed-outline'} size={18} color={isOpenBay ? C.teal : C.muted} />
            <T style={{fontSize: 13, fontFamily: 'DMSansBold', flex: 1}}>Bay {bay} ({['Top', 'Center', 'Bottom'][bay - 1]})</T>
            <T style={{fontSize: 11, color: isOpenBay ? C.teal : C.muted}}>{bay !== order.compartment_id ? 'Private bay' : unlocked ? 'Ready to collect' : pickupStage === 3 ? 'Closure confirmed' : 'Pending release'}</T>
          </View>;
        })}
      </Card>

      {order.status === 'Completed' && <Card style={{alignItems: 'center', paddingVertical: 28, gap: 12}}>
        <Icon name="checkmark-circle" size={58} color={C.teal} />
        <Heading style={{...title, textAlign: 'center'}}>Delivery Complete · Compartment Latched</Heading>
        <T style={{fontSize: 13, color: C.muted, textAlign: 'center'}}>Parcel collected and physical closure confirmed.</T>
        <View style={{width: '100%', gap: 10, marginTop: 4}}>
          <Button onPress={() => router.push('/')} icon="home-outline">Return to Home Dashboard</Button>
          <Button onPress={() => router.push('/history')} variant="secondary">View delivery history</Button>
        </View>
      </Card>}

      <Pressable accessibilityRole="link" accessibilityLabel="Get delivery help" onPress={help}
        style={{minHeight: 50, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', gap: 10, alignItems: 'center'}}>
        <Icon name="headset-outline" color={C.ink} size={19} /><T style={{flex: 1, fontFamily: 'DMSansBold', fontSize: 13}}>Get help with {shortId(order.id)}</T>
        <Icon name="chevron-forward-outline" color={C.muted} size={16} />
      </Pressable>
    </> : <>
      {order.status === 'Pending' && order.bot && <Card style={{gap: 12}}>
        <Heading style={{fontSize: 17, lineHeight: 23}}>Courier OTP · OTP 1</Heading>
        <T style={{fontSize: 12, lineHeight: 19, color: C.muted}}>If Amazon, Flipkart or your delivery company sends a code, enter it here. HostelXpress forwards it once to the assigned rover display for the delivery person. OTP 1 does not open a compartment.</T>
        {session?.mode === 'real' && <>
          <TextInput accessibilityLabel="Delivery-company OTP 1" value={courierCode} onChangeText={setCourierCode}
            placeholder="4–8 digit courier OTP" placeholderTextColor={C.muted} keyboardType="number-pad" secureTextEntry
            maxLength={8} autoComplete="off" style={[common.input, {backgroundColor: C.white, fontSize: 16}]}/>
          <Button onPress={() => void sendCourierCode()} disabled={otpBusy || !/^[0-9]{4,8}$/.test(courierCode)}
            loading={otpBusy} icon="send-outline" testID="courier-otp1-send">Send OTP 1 to rover display</Button>
          {courierQueued && <T accessibilityRole="alert" style={{fontSize: 12, color: C.teal}}>
            Code queued for one-time rover display. This does not confirm courier verification or authorize a lid.
          </T>}
        </>}
        {qa && <T style={{fontSize: 12, color: C.muted}}>Offline preview · No courier code is transmitted.</T>}
        {demo && <T style={{fontSize: 12, color: C.muted}}>Courier relay requires a real assigned delivery.</T>}
      </Card>}

      <Card style={{backgroundColor: C.dark, borderColor: '#26292E', gap: 10}}>
        <View style={{backgroundColor: C.orange, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start'}}>
          <T style={{fontSize: 10, fontFamily: 'DMSansBold', color: C.white}}>{qa ? 'QA SAMPLE DELIVERY' : order.status === 'Transit' ? 'LIVE EN ROUTE' : status.toUpperCase()}</T>
        </View>
        <Heading style={{fontSize: 24, lineHeight: 30, color: C.white, letterSpacing: -0.6}}>
          {order.status === 'Transit' ? 'Arriving at ' + destination : STATUS_COPY[order.status].title}
        </Heading>
        <T style={{fontSize: 13, lineHeight: 19, color: '#D1D5DB'}}>Meet rover at {destination} porch on arrival.</T>
        {!qa && ['Pending', 'Loaded', 'Transit'].includes(order.status) &&
          <T style={{fontSize: 12, color: '#9CA3AF'}}>Payment opens when the rover arrives.</T>}
      </Card>

      <Card style={{gap: 12}}>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}><Icon name="map-outline" color={C.ink} size={19} /><Heading style={title}>Campus route overview</Heading></View>
        <CampusMap status={order.status} hostel={order.destination_hostel_block}
          rover={order.bot && !stale ? 'ROVER ' + shortId(order.bot.id) : undefined} />
        {session?.mode === 'real' && <T style={{fontSize: 12, color: C.muted}}>
          {roverPosition
            ? 'Latest rover GPS fix ' + roverPosition.lat.toFixed(6) + ', ' + roverPosition.lng.toFixed(6)
            : 'A fresh rover GPS fix is unavailable.'}
        </T>}
      </Card>

      <Card style={{gap: 12}}>
        <View style={common.between}>
          <Label>Rover telemetry</Label>
          <T style={{fontSize: 11, color: stale ? C.muted : C.teal, fontFamily: 'DMSansBold'}}>{stale ? 'Telemetry unavailable' : 'Telemetry fresh'}</T>
        </View>
        <View style={{flexDirection: 'row', gap: 8}}>
          {[{label: 'ROVER', value: order.bot ? shortId(order.bot.id) : 'Awaiting'},
            {label: 'BATTERY', value: order.bot?.battery_level != null ? order.bot.battery_level + '%' : 'Unknown'},
            {label: 'BAY', value: order.compartment_id ? 'Bay ' + order.compartment_id : 'Pending'}].map(item =>
              <View key={item.label} style={{flex: 1, minWidth: 0, alignItems: 'center', gap: 4, backgroundColor: C.pale, borderRadius: 14, padding: 12}}>
                <T style={{fontSize: 10, color: C.muted}}>{item.label}</T>
                <T style={{fontSize: 15, lineHeight: 21, fontFamily: 'DMSansBold', textAlign: 'center'}}>{item.value}</T>
              </View>)}
        </View>
        <T style={{fontSize: 11, color: C.muted}}>{qa ? 'Sample data · Offline QA Preview' : 'Last received ' + formatTime(order.bot?.last_seen_at)} · Arrival ETA will appear when supplied by the backend.</T>
      </Card>

      <Card style={{gap: 12}}>
        <Heading style={title}>Order Progress</Heading>
        {stageNames.map((name, index) => {
          const entry = order.timeline.find(event => event.status === stageStatuses[index]);
          const done = progress >= (index < 2 ? 1 : index);
          return <View key={name} style={{flexDirection: 'row', gap: 12, minHeight: 54}}>
            <View style={{width: 26, height: 26, borderRadius: 13, backgroundColor: done ? C.ink : C.pale, alignItems: 'center', justifyContent: 'center'}}>
              <Icon name={done ? 'checkmark' : 'ellipse-outline'} size={15} color={done ? C.white : C.muted} />
            </View>
            <View style={{flex: 1, minWidth: 0, gap: 2}}>
              <T style={{fontFamily: done ? 'DMSansBold' : 'DMSansMedium', fontSize: 14, color: done ? C.ink : C.muted}}>{name}</T>
              <T style={{fontSize: 12, color: C.muted}}>{entry ? formatTime(entry.at) : 'Upcoming'}</T>
            </View>
          </View>;
        })}
      </Card>

      <View style={{flexDirection: 'row', gap: 10, flexWrap: 'wrap'}}>
        <View style={{flex: 1, minWidth: 150}}><Button icon="headset-outline" variant="secondary" onPress={help}>Need Assistance</Button></View>
        <View style={{flex: 1, minWidth: 150}}><Button icon="help-circle-outline" variant="secondary" onPress={help}>Order Help</Button></View>
      </View>
      <T style={{fontSize: 11, color: C.muted}}>Remote hold is not available. Contact the campus operator for assistance.</T>
    </>}
    {demo && next && <Card style={{backgroundColor: C.pale, gap: 10}}>
      <Label>Demo controls · Simulation only</Label>
      <Button variant="secondary" loading={busy} disabled={order.status === 'Arrived' && (!payment || expired)}
        onPress={() => void advanceDemo()} testID="demo-next-action">{next.label}</Button>
    </Card>}
    {order.status === 'Failed' && <ErrorNotice message={order.failure_reason || 'This delivery needs operator attention.'} retry={() => void refresh()} />}
  </View>;
}
