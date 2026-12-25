import React from 'react';
import {View} from 'react-native';
import {useClock} from '../../hooks/useClock';
import {formatAmount} from '../../model';
import {PilotItem, PilotQuote} from '../../pilot';
import {Button, Icon, Mono, T} from '../../ui';
import {SurfaceGradient} from '../SurfaceGradient';
import {TelemetryOrb} from '../TelemetryOrb';
import {NIGHT, NightHeading, NightPill} from './theme';

export function OrderPlacedCard({
  departureStart,
  isPaid,
  busy,
  onSimulatePayment,
  onAfterHoursHome,
  onOrderAgain,
}: {
  departureStart?: string;
  isPaid: boolean;
  busy: boolean;
  onSimulatePayment: () => void;
  onAfterHoursHome: () => void;
  onOrderAgain: () => void;
}) {
  return (
    <SurfaceGradient
      from={NIGHT.jadeBg}
      to={NIGHT.surfaceDeep}
      radialAccent={NIGHT.jade}
      radialOpacity={0.2}
      borderRadius={22}
      style={{
        borderWidth: 1,
        borderColor: NIGHT.jadeBorder,
        padding: 24,
        gap: 14,
        alignItems: 'center',
      }}
    >
      <TelemetryOrb status="fresh" size={56} accentColor={NIGHT.jade} />
      <NightHeading style={{fontSize: 22, lineHeight: 28, textAlign: 'center'}}>
        Order placed.
      </NightHeading>
      <T style={{fontSize: 13, color: NIGHT.inkSoft, textAlign: 'center', lineHeight: 20}}>
        The merchant will accept it for the {departureStart?.slice(11, 16)} departure. Track it from After Hours.
      </T>
      {isPaid ? (
        <View
          style={{
            backgroundColor: NIGHT.jadeBg,
            borderWidth: 1,
            borderColor: NIGHT.jadeBorder,
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 10,
            width: '100%',
            alignItems: 'center',
          }}
        >
          <T style={{fontSize: 13, color: NIGHT.jadeSoft, fontFamily: 'DMSansBold', textAlign: 'center'}}>
            Payment confirmed · waiting for the merchant.
          </T>
        </View>
      ) : (
        <View style={{width: '100%'}}>
          <Button
            variant="brass"
            icon="card-outline"
            loading={busy}
            onPress={onSimulatePayment}
          >
            Simulate payment
          </Button>
        </View>
      )}
      <View style={{width: '100%', gap: 10}}>
        <Button
          variant="secondary"
          icon="moon-outline"
          onPress={onAfterHoursHome}
        >
          After Hours home
        </Button>
        <Button
          variant="secondary"
          onPress={onOrderAgain}
        >
          Order something else
        </Button>
      </View>
    </SurfaceGradient>
  );
}

// Lightweight leaf timer: isolates the 1 Hz useClock interval so the TuckShop
// screen, SurfaceGradient, Hero image, and MenuList never re-render every second.
function QuoteLiveStatus({
  quote,
  matchesCart,
  quoteIssuedAt,
  quoteValidMs,
  busy,
  cartEmpty,
  onRequestQuote,
  onConfirmOrder,
}: {
  quote: PilotQuote | null;
  matchesCart: boolean;
  quoteIssuedAt: number | null;
  quoteValidMs: number;
  busy: boolean;
  cartEmpty: boolean;
  onRequestQuote: () => void;
  onConfirmOrder: () => void;
}) {
  const now = useClock();
  const quoteAge = quoteIssuedAt ? Math.max(0, now - quoteIssuedAt) : 0;
  const quoteExpired = Boolean(quote) && quoteIssuedAt !== null && quoteAge > quoteValidMs;
  const quoteValid = Boolean(quote) && matchesCart && !quoteExpired;

  return (
    <>
      {quoteValid && quote && (
        <View
          style={{
            backgroundColor: NIGHT.jadeBg,
            borderWidth: 1,
            borderColor: NIGHT.jadeBorder,
            padding: 13,
            borderRadius: 14,
            gap: 8,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <T style={{fontFamily: 'DMSansBold', color: NIGHT.jadeSoft}}>
              Step 1: Quote verified
            </T>
            <NightPill tone="jade">
              {'Expires in ' + Math.max(0, Math.ceil((quoteValidMs - quoteAge) / 1000)) + 's'}
            </NightPill>
          </View>
          <T style={{fontSize: 12, color: NIGHT.inkSoft}}>
            Quote locked for this cart. Total: {formatAmount(quote.total_paise)}
          </T>
        </View>
      )}

      {quote && !quoteValid && (
        <View
          style={{
            backgroundColor: NIGHT.amberBg,
            borderWidth: 1,
            borderColor: NIGHT.amberBorder,
            borderRadius: 12,
            padding: 12,
          }}
        >
          <T style={{fontSize: 12, color: NIGHT.brassBright, lineHeight: 18}}>
            {quoteExpired ? 'Your quote expired.' : 'Your cart changed.'} Request a new quote, then confirm.
          </T>
        </View>
      )}

      {quoteValid && quote ? (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 10}}>
          <Button
            variant="secondary"
            onPress={onRequestQuote}
            disabled={busy}
          >
            Get a new quote
          </Button>
          <Button
            variant="brass"
            icon="lock-closed-outline"
            onPress={onConfirmOrder}
            loading={busy}
            accessibilityLabel="Confirm this order"
          >
            {'Confirm This Order (' + formatAmount(quote.total_paise) + ')'}
          </Button>
        </View>
      ) : (
        <Button
          variant="brass"
          icon="receipt-outline"
          onPress={onRequestQuote}
          loading={busy}
          disabled={busy || cartEmpty}
          accessibilityLabel="Get quote"
        >
          {quote ? 'Get a new quote' : 'Get quote'}
        </Button>
      )}
    </>
  );
}

export function QuoteSummaryCard({
  items,
  cartLines,
  quote,
  matchesCart,
  quoteIssuedAt,
  quoteValidMs,
  itemsTotal,
  feePreview,
  busy,
  onRequestQuote,
  onConfirmOrder,
}: {
  items: PilotItem[];
  cartLines: {item_id: string; quantity: number}[];
  quote: PilotQuote | null;
  matchesCart: boolean;
  quoteIssuedAt: number | null;
  quoteValidMs: number;
  itemsTotal: number;
  feePreview?: number;
  busy: boolean;
  onRequestQuote: () => void;
  onConfirmOrder: () => void;
}) {
  const showLockedQuote = Boolean(quote) && matchesCart;
  const displayLines =
    showLockedQuote && quote
      ? quote.items
      : cartLines.map(line => {
          const item = items.find(entry => entry.item_id === line.item_id);
          return {
            item_id: line.item_id,
            name: item?.name ?? 'Item',
            quantity: line.quantity,
            price_paise: item?.price_paise ?? 0,
          };
        });

  return (
    <SurfaceGradient
      from={NIGHT.surface}
      to={NIGHT.basalt}
      radialAccent={showLockedQuote ? NIGHT.jade : NIGHT.brass}
      radialOpacity={0.14}
      borderRadius={20}
      style={{
        borderWidth: 1,
        borderColor: showLockedQuote ? NIGHT.jadeBorder : NIGHT.hairlineStrong,
        padding: 20,
        gap: 14,
      }}
    >
      <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
        <Icon name="receipt-outline" size={18} color={NIGHT.brassBright} />
        <NightHeading style={{fontSize: 20, lineHeight: 26}}>
          {showLockedQuote ? 'Your quote' : 'Cart summary'}
        </NightHeading>
      </View>

      {cartLines.length ? (
        <>
          <View style={{gap: 8}}>
            {displayLines.map(line => (
              <View
                key={line.item_id}
                style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12}}
              >
                <T style={{fontSize: 13, color: NIGHT.inkSoft, flex: 1}}>
                  {line.quantity}× {line.name}
                </T>
                <Mono style={{fontSize: 13, color: NIGHT.ink}}>
                  {formatAmount(line.price_paise * line.quantity)}
                </Mono>
              </View>
            ))}
          </View>

          <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'}}>
            <T style={{fontSize: 13, color: NIGHT.muted}}>Items subtotal</T>
            <Mono style={{fontSize: 13, color: NIGHT.inkSoft}}>
              {formatAmount(
                showLockedQuote && quote
                  ? quote.items.reduce((sum, item) => sum + item.price_paise * item.quantity, 0)
                  : itemsTotal,
              )}
            </Mono>
          </View>

          <View style={{flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap'}}>
            <T style={{fontSize: 13, color: NIGHT.muted}}>Delivery fee</T>
            <Mono style={{fontSize: 13, color: NIGHT.inkSoft}}>
              {formatAmount(showLockedQuote && quote ? quote.fee_paise : (feePreview ?? 0))}
            </Mono>
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTopWidth: 1,
              borderTopColor: NIGHT.hairline,
              paddingTop: 12,
            }}
          >
            <T style={{fontFamily: 'DMSansBold', fontSize: 15, color: NIGHT.ink}}>
              {showLockedQuote ? 'Total payable' : 'Estimated total'}
            </T>
            <Mono style={{fontSize: 24, lineHeight: 30, color: NIGHT.ink, fontWeight: '700'}}>
              {formatAmount(showLockedQuote && quote ? quote.total_paise : itemsTotal + (feePreview ?? 0))}
            </Mono>
          </View>

          <QuoteLiveStatus
            quote={quote}
            matchesCart={matchesCart}
            quoteIssuedAt={quoteIssuedAt}
            quoteValidMs={quoteValidMs}
            busy={busy}
            cartEmpty={!cartLines.length}
            onRequestQuote={onRequestQuote}
            onConfirmOrder={onConfirmOrder}
          />

          <Mono style={{fontSize: 10, color: NIGHT.muted}}>
            Simulated checkout — no real money moves. Payment is confirmed separately from loading.
          </Mono>
        </>
      ) : (
        <T style={{fontSize: 13, color: NIGHT.muted}}>
          Add something from the catalogue to see fees and the total before confirming.
        </T>
      )}
    </SurfaceGradient>
  );
}
