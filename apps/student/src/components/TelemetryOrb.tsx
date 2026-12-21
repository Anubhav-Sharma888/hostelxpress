import React, {useEffect, useId, useState} from 'react';
import {Animated, Easing, StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import Svg, {Circle, Defs, G, Line, Path, RadialGradient, Stop} from 'react-native-svg';
import {COCKPIT, MONO_FONT, NATIVE_DRIVER, useReducedMotion} from '../motion';

export type TelemetryOrbStatus = 'fresh' | 'stale' | 'alert' | 'idle';

export type TelemetryOrbProps = {
  status: TelemetryOrbStatus;
  size?: number;
  accentColor?: string;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

const TICK_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function TelemetryOrb({
  status,
  size = 44,
  accentColor,
  label,
  style,
}: TelemetryOrbProps) {
  const reducedMotion = useReducedMotion();
  const rawId = useId();
  const glowId = `orb-glow-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [spin] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  const color =
    accentColor ??
    (status === 'fresh'
      ? COCKPIT.emerald
      : status === 'alert'
        ? COCKPIT.crimson
        : status === 'idle'
          ? COCKPIT.orange
          : COCKPIT.dim);

  const shouldSpin = status === 'fresh' && !reducedMotion;
  const shouldPulse = (status === 'fresh' || status === 'alert') && !reducedMotion;

  useEffect(() => {
    if (!shouldSpin) {
      spin.stopAnimation();
      spin.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 3600,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [shouldSpin, spin]);

  useEffect(() => {
    if (!shouldPulse) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: status === 'alert' ? 1500 : 2200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [shouldPulse, pulse, status]);

  const spinRotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const pulseScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.68, 1.32],
  });
  const pulseOpacity = pulse.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.55, 0.35, 0],
  });

  const isLive = status === 'fresh' || status === 'alert';
  const ringBorderColor = isLive ? color : COCKPIT.hairlineStrong;

  return (
    <View
      style={[styles.wrap, style]}
      accessibilityLabel={label ? `${label} · ${status}` : `Telemetry ${status}`}
    >
      <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
        {shouldPulse ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: size / 2,
                borderWidth: 1.5,
                borderColor: color,
                opacity: pulseOpacity,
                transform: [{scale: pulseScale}],
              },
            ]}
          />
        ) : null}

        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Defs>
            <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={color} stopOpacity={isLive ? '0.32' : '0.08'} />
              <Stop offset="100%" stopColor={color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="24" cy="24" r="22" fill={`url(#${glowId})`} />
          <Circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke={COCKPIT.hairline}
            strokeWidth="1"
          />
          <Circle
            cx="24"
            cy="24"
            r="13.5"
            fill="none"
            stroke={ringBorderColor}
            strokeOpacity={isLive ? '0.45' : '0.35'}
            strokeWidth="1"
            strokeDasharray="2.5 3.5"
          />
          <G opacity={status === 'stale' ? 0.38 : 0.72}>
            {TICK_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const inner = idx % 3 === 0 ? 17.5 : 19;
              const outer = 22;
              const x1 = 24 + Math.cos(rad) * inner;
              const y1 = 24 + Math.sin(rad) * inner;
              const x2 = 24 + Math.cos(rad) * outer;
              const y2 = 24 + Math.sin(rad) * outer;
              return (
                <Line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={idx % 3 === 0 ? ringBorderColor : COCKPIT.hairlineStrong}
                  strokeWidth={idx % 3 === 0 ? '1.3' : '0.9'}
                  strokeLinecap="round"
                />
              );
            })}
          </G>
        </Svg>

        {shouldSpin ? (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {transform: [{rotate: spinRotate}]},
            ]}
          >
            <Svg width={size} height={size} viewBox="0 0 48 48">
              <Path
                d="M 24 4 A 20 20 0 0 1 43.3 18.8"
                fill="none"
                stroke={color}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <Circle cx="43.3" cy="18.8" r="2" fill={color} />
            </Svg>
          </Animated.View>
        ) : null}

        <View
          pointerEvents="none"
          style={[
            styles.core,
            {
              width: Math.max(8, Math.round(size * 0.24)),
              height: Math.max(8, Math.round(size * 0.24)),
              borderRadius: Math.max(4, Math.round(size * 0.12)),
              backgroundColor: color,
              opacity: status === 'stale' ? 0.55 : 1,
            },
          ]}
        >
          <View style={styles.coreSpec} />
        </View>
      </View>

      {label ? (
        <Text
          style={[
            styles.label,
            {color: status === 'stale' ? COCKPIT.muted : COCKPIT.inkSoft},
          ]}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  core: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coreSpec: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFFB8',
    transform: [{translateX: -1}, {translateY: -1}],
  },
  label: {
    fontFamily: MONO_FONT,
    fontVariant: ['tabular-nums'],
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
});
