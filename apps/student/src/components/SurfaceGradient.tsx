import React, {useId} from 'react';
import {Platform, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import Svg, {Defs, LinearGradient, RadialGradient, Rect, Stop} from 'react-native-svg';

export function SurfaceGradient({
  from = '#ECEEF0',
  to = '#F7F8FA',
  radialAccent,
  radialOpacity = 0.16,
  horizontal = false,
  borderRadius = 0,
  style,
  children,
}: {
  from?: string;
  to?: string;
  radialAccent?: string;
  radialOpacity?: number;
  horizontal?: boolean;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const linId = `lin_${uid}`;
  const radId = `rad_${uid}`;

  return (
    <View style={[{position: 'relative', overflow: 'hidden', borderRadius}, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={linId} x1="0%" y1="0%" x2={horizontal ? '100%' : '0%'} y2={horizontal ? '0%' : '100%'}>
            <Stop offset="0%" stopColor={from} stopOpacity="1" />
            <Stop offset="100%" stopColor={to} stopOpacity="1" />
          </LinearGradient>
          {radialAccent ? (
            <RadialGradient id={radId} cx="50%" cy="18%" rx="65%" ry="60%">
              <Stop offset="0%" stopColor={radialAccent} stopOpacity={radialOpacity} />
              <Stop offset="100%" stopColor={radialAccent} stopOpacity="0" />
            </RadialGradient>
          ) : null}
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${linId})`} />
        {radialAccent ? <Rect x="0" y="0" width="100" height="100" fill={`url(#${radId})`} /> : null}
      </Svg>
      {children}
    </View>
  );
}

export function CarbonGlass({
  children,
  style,
  elevated = false,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: elevated ? '#FFFFFFEE' : '#FFFFFFD8',
          borderWidth: 1,
          borderColor: '#FFFFFF',
          borderRadius: 22,
          ...(Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
                boxShadow: '0 8px 26px rgba(20,23,28,0.06)',
              } as unknown as ViewStyle)
            : {}),
        },
        style,
      ]}>
      {children}
    </View>
  );
}
