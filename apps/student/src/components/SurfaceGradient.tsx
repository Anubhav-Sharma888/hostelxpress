import React, {useId} from 'react';
import {StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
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

  // Isolate padding/gap/alignment onto an inner View so Android Yoga never
  // insets the absoluteFill SVG background layer (prevents L-shaped gaps).
  const flat = StyleSheet.flatten(style) ?? {};
  const {
    padding,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    paddingHorizontal,
    paddingVertical,
    paddingStart,
    paddingEnd,
    gap,
    rowGap,
    columnGap,
    flexDirection,
    flexWrap,
    alignItems,
    justifyContent,
    alignContent,
    ...outerStyle
  } = flat;

  const innerStyle: ViewStyle = {
    position: 'relative',
    zIndex: 1,
    ...(padding !== undefined ? {padding} : null),
    ...(paddingTop !== undefined ? {paddingTop} : null),
    ...(paddingRight !== undefined ? {paddingRight} : null),
    ...(paddingBottom !== undefined ? {paddingBottom} : null),
    ...(paddingLeft !== undefined ? {paddingLeft} : null),
    ...(paddingHorizontal !== undefined ? {paddingHorizontal} : null),
    ...(paddingVertical !== undefined ? {paddingVertical} : null),
    ...(paddingStart !== undefined ? {paddingStart} : null),
    ...(paddingEnd !== undefined ? {paddingEnd} : null),
    ...(gap !== undefined ? {gap} : null),
    ...(rowGap !== undefined ? {rowGap} : null),
    ...(columnGap !== undefined ? {columnGap} : null),
    ...(flexDirection !== undefined ? {flexDirection} : null),
    ...(flexWrap !== undefined ? {flexWrap} : null),
    ...(alignItems !== undefined ? {alignItems} : null),
    ...(justifyContent !== undefined ? {justifyContent} : null),
    ...(alignContent !== undefined ? {alignContent} : null),
    ...(flat.flex !== undefined ? {flex: 1} : null),
  };

  return (
    <View
      style={[
        {
          position: 'relative',
          overflow: 'hidden',
          borderRadius,
          backgroundColor: from,
        },
        outerStyle,
      ]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, {zIndex: 0}]}>
        <Svg
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
          style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient
              id={linId}
              x1="0%"
              y1="0%"
              x2={horizontal ? '100%' : '0%'}
              y2={horizontal ? '0%' : '100%'}>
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
      </View>
      <View style={innerStyle}>{children}</View>
    </View>
  );
}
