import React, {useId} from 'react';
import {Platform, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import Svg, {Defs, LinearGradient, RadialGradient, Rect, Stop} from 'react-native-svg';
import {COCKPIT} from '../motion';

export type SurfaceGradientProps = {
  from?: string;
  to?: string;
  radialAccent?: string;
  radialOpacity?: number;
  horizontal?: boolean;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

export function SurfaceGradient({
  from = '#151922',
  to = COCKPIT.obsidian,
  radialAccent,
  radialOpacity = 0.16,
  horizontal = false,
  borderRadius,
  style,
  children,
}: SurfaceGradientProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const linId = `sg-lin-${safeId}`;
  const radId = `sg-rad-${safeId}`;

  return (
    <View style={[styles.container, borderRadius !== undefined ? {borderRadius} : null, style]}>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.backdrop,
          borderRadius !== undefined ? {borderRadius} : null,
        ]}
      >
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient
              id={linId}
              x1="0%"
              y1="0%"
              x2={horizontal ? '100%' : '0%'}
              y2={horizontal ? '0%' : '100%'}
            >
              <Stop offset="0%" stopColor={from} stopOpacity="1" />
              <Stop offset="100%" stopColor={to} stopOpacity="1" />
            </LinearGradient>
            {radialAccent ? (
              <RadialGradient id={radId} cx="50%" cy="18%" rx="65%" ry="55%">
                <Stop offset="0%" stopColor={radialAccent} stopOpacity={String(radialOpacity)} />
                <Stop offset="100%" stopColor={radialAccent} stopOpacity="0" />
              </RadialGradient>
            ) : null}
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${linId})`} />
          {radialAccent ? (
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${radId})`} />
          ) : null}
        </Svg>
      </View>
      {children}
    </View>
  );
}

export type CarbonGlassProps = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
};

export function CarbonGlass({children, style, elevated = false}: CarbonGlassProps) {
  const webBlur: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)'} as unknown as ViewStyle)
      : undefined;

  return (
    <View
      style={[
        styles.glass,
        elevated ? styles.glassElevated : null,
        webBlur,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  backdrop: {
    overflow: 'hidden',
  },
  glass: {
    backgroundColor: COCKPIT.hudBg,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    borderRadius: 20,
  },
  glassElevated: {
    backgroundColor: '#141820F2',
    borderColor: COCKPIT.hairlineStrong,
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 12},
    shadowOpacity: 0.42,
    shadowRadius: 24,
  },
});
