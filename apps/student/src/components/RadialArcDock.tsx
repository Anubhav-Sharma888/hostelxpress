import React, {useState} from 'react';
import {Animated, Platform, Pressable, StyleSheet, Text, View, ViewStyle} from 'react-native';
import Svg, {Circle, Line, Path} from 'react-native-svg';
import {COLORS as C} from '../model';
import {SPRING_CRISP, hapticTick} from '../motion';

export type ArcMode = 'send' | 'live' | 'night';

const WEB_BLUR: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(26px) saturate(165%)',
      WebkitBackdropFilter: 'blur(26px) saturate(165%)',
      boxShadow: '0 -12px 44px rgba(20, 23, 28, 0.08), inset 0 1px 0 rgba(255,255,255,0.9)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#14171C',
      shadowOpacity: 0.10,
      shadowRadius: 22,
      shadowOffset: {width: 0, height: -4},
      elevation: 8,
    };

export function RadialArcDock({
  hasActiveOrder,
  onDispatch,
  onTrackLive,
  onOpenNight,
  disabled = false,
}: {
  hasActiveOrder: boolean;
  onDispatch: () => void;
  onTrackLive?: () => void;
  onOpenNight: () => void;
  disabled?: boolean;
}) {
  const [mode, setMode] = useState<ArcMode>('send');
  const [scale] = useState(() => new Animated.Value(1));

  // Generate subtle radial tick marks along a 110° upper arc
  const ticks = Array.from({length: 29}, (_, i) => {
    const t = i / 28;
    const deg = 212 + t * 116; // spans top semicircle from left-up to right-up
    const rad = (deg * Math.PI) / 180;
    const cx = 170;
    const cy = 190;
    const major = i === 0 || i === 14 || i === 28 || i % 7 === 0;
    const r1 = 112;
    const r2 = major ? 124 : 119;
    return {
      key: i,
      major,
      x1: cx + Math.cos(rad) * r1,
      y1: cy + Math.sin(rad) * r1,
      x2: cx + Math.cos(rad) * r2,
      y2: cy + Math.sin(rad) * r2,
      isIndicator: (mode === 'send' && i === 2) || (mode === 'live' && i === 14) || (mode === 'night' && i === 26),
    };
  });

  const centerConfig =
    mode === 'live' && hasActiveOrder
      ? {top: 'OPEN', bottom: 'TRACKING', label: 'Open active delivery', onPress: onTrackLive ?? onDispatch, accent: C.teal, tid: 'booking-open-live'}
      : mode === 'night'
        ? {top: 'AFTER', bottom: 'HOURS', label: 'Open After Hours delivery', onPress: onOpenNight, accent: '#D8925C', tid: 'afterhours-dial'}
        : {top: '₹10', bottom: 'DISPATCH', label: 'Book a Delivery (₹10)', onPress: onDispatch, accent: C.orange, tid: 'booking-open'};

  const onSelectMode = (next: ArcMode) => {
    hapticTick();
    setMode(next);
    if (next === 'live' && hasActiveOrder && onTrackLive) {
      onTrackLive();
    } else if (next === 'night') {
      onOpenNight();
    }
  };

  return (
    <View style={styles.wrap}>
      {/* Curved Frosted Glass Radial Surface */}
      <View style={[styles.arcSurface, WEB_BLUR]}>
        <Svg width={340} height={198} viewBox="0 0 340 198" style={styles.svg}>
          {/* Faint arc track */}
          <Path
            d="M 60 190 A 110 110 0 0 1 280 190"
            fill="none"
            stroke="#14171C1A"
            strokeWidth={1}
          />
          {ticks.map(tk => (
            <Line
              key={tk.key}
              x1={tk.x1}
              y1={tk.y1}
              x2={tk.x2}
              y2={tk.y2}
              stroke={tk.isIndicator ? (mode === 'night' ? '#D8925C' : mode === 'live' ? C.teal : C.orange) : tk.major ? '#14171C55' : '#14171C22'}
              strokeWidth={tk.isIndicator ? 3.2 : tk.major ? 1.5 : 1}
              strokeLinecap="round"
            />
          ))}
          {/* Subtle inner halo ring around dial button */}
          <Circle cx={170} cy={148} r={54} fill="none" stroke="#FFFFFF" strokeWidth={1.5} opacity={0.85} />
        </Svg>

        {/* Arc Mode Labels — SEND / LIVE / NIGHT (always directly tappable!) */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send parcel mode"
          onPress={() => onSelectMode('send')}
          style={[styles.arcLabel, styles.arcLeft]}>
          <Text style={[styles.arcTxt, mode === 'send' && styles.arcTxtActive]}>SEND</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasActiveOrder ? 'Open active delivery' : 'Live tracking mode'}
          onPress={() => onSelectMode('live')}
          style={[styles.arcLabel, styles.arcCenter]}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
            {hasActiveOrder ? <View style={styles.liveDot} /> : null}
            <Text style={[styles.arcTxt, mode === 'live' && styles.arcTxtActive]}>LIVE</Text>
          </View>
        </Pressable>

        <Pressable
          testID="afterhours-open"
          accessibilityRole="button"
          accessibilityLabel="After Hours night delivery"
          onPress={() => onSelectMode('night')}
          style={[styles.arcLabel, styles.arcRight]}>
          <Text style={[styles.arcTxt, mode === 'night' && {color: '#A96432'}]}>NIGHT</Text>
        </Pressable>

        {/* Sculpted Ceramic Center Dial Ring Button */}
        <Animated.View style={[styles.dialOuter, {transform: [{scale}]}]}>
          <Pressable
            testID={mode === 'send' ? 'booking-open' : centerConfig.tid}
            accessibilityRole="button"
            accessibilityLabel={centerConfig.label}
            disabled={disabled}
            onPressIn={() => Animated.spring(scale, {toValue: 0.94, ...SPRING_CRISP}).start()}
            onPressOut={() => Animated.spring(scale, {toValue: 1, ...SPRING_CRISP}).start()}
            onPress={() => {
              hapticTick();
              centerConfig.onPress();
            }}
            style={[
              styles.dialBtn,
              {borderColor: mode === 'night' ? '#D8925C66' : mode === 'live' && hasActiveOrder ? '#0F9D6F55' : '#FFFFFF'},
              disabled && {opacity: 0.55},
            ]}>
            <Text style={[styles.dialPrice, {color: mode === 'night' ? '#9A5B2C' : C.ink}]}>{centerConfig.top}</Text>
            <Text style={[styles.dialSub, {color: mode === 'night' ? '#A96432' : C.muted}]}>{centerConfig.bottom}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: 4,
  },
  arcSurface: {
    width: 340,
    maxWidth: '100%',
    height: 198,
    borderTopLeftRadius: 170,
    borderTopRightRadius: 170,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    backgroundColor: '#FFFFFFB8',
    borderWidth: 1,
    borderColor: '#FFFFFFEE',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  arcLabel: {
    position: 'absolute',
    minWidth: 56,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcLeft: {
    left: 16,
    top: 89,
  },
  arcCenter: {
    top: 13,
    alignSelf: 'center',
  },
  arcRight: {
    right: 12,
    top: 89,
  },
  arcTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 12,
    letterSpacing: 1.4,
    color: '#646B75',
  },
  arcTxtActive: {
    color: '#14171C',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#0F9D6F',
  },
  dialOuter: {
    marginBottom: 18,
  },
  dialBtn: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    ...(Platform.OS === 'web'
      ? ({
          boxShadow: '0 10px 26px rgba(20, 23, 28, 0.14), inset 0 2px 3px rgba(255,255,255,0.95), 0 0 0 6px rgba(255,255,255,0.55)',
          cursor: 'pointer',
        } as unknown as ViewStyle)
      : {
          shadowColor: '#14171C',
          shadowOpacity: 0.16,
          shadowRadius: 16,
          shadowOffset: {width: 0, height: 6},
          elevation: 6,
        }),
  },
  dialPrice: {
    fontFamily: 'ManropeBold',
    fontSize: 22,
    lineHeight: 25,
    letterSpacing: -0.6,
  },
  dialSub: {
    fontFamily: 'DMSansBold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
});
