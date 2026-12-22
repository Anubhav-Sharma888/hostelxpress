import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {COCKPIT, hapticTick, MONO_FONT, NATIVE_DRIVER, SPRING_CRISP, useReducedMotion} from '../motion';

export type SlideActionTrackProps = {
  label: string;
  hint?: string;
  onTrigger: () => void;
  disabled?: boolean;
  busy?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  accent?: 'orange' | 'emerald';
  style?: StyleProp<ViewStyle>;
};

const TRACK_HEIGHT = 60;
const TRACK_PADDING = 5;
const THUMB_SIZE = TRACK_HEIGHT - TRACK_PADDING * 2;
const TRIGGER_RATIO = 0.72;

export function SlideActionTrack({
  label,
  hint,
  onTrigger,
  disabled = false,
  busy = false,
  testID,
  accessibilityLabel,
  accent = 'emerald',
  style,
}: SlideActionTrackProps) {
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const [armed, setArmed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);

  const [slideX] = useState(() => new Animated.Value(0));
  const [shimmer] = useState(() => new Animated.Value(0));

  const maxSlide = Math.max(0, trackWidth - THUMB_SIZE - TRACK_PADDING * 2);
  const isLocked = Boolean(disabled || busy);
  const accentMain = accent === 'emerald' ? COCKPIT.emerald : COCKPIT.orange;
  const accentSoft = accent === 'emerald' ? '#10B98126' : '#FF551F26';
  const accentBorder = accent === 'emerald' ? '#10B98155' : '#FF551F55';

  useEffect(() => {
    if (!coolingDown) return;
    const timer = setTimeout(() => setCoolingDown(false), 350);
    return () => clearTimeout(timer);
  }, [coolingDown]);

  useEffect(() => {
    if (isLocked || reducedMotion) {
      shimmer.stopAnimation();
      shimmer.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 700,
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [isLocked, reducedMotion, shimmer]);

  const springReset = useCallback(() => {
    if (reducedMotion) {
      slideX.setValue(0);
      setArmed(false);
      return;
    }
    Animated.spring(slideX, {
      toValue: 0,
      ...SPRING_CRISP,
    }).start(() => setArmed(false));
  }, [reducedMotion, slideX]);

  const fireOnce = useCallback(() => {
    if (isLocked || coolingDown) return;
    setCoolingDown(true);
    hapticTick();
    onTrigger();
  }, [coolingDown, isLocked, onTrigger]);

  const handlePress = useCallback(() => {
    if (dragging || isLocked || coolingDown) return;
    if (!reducedMotion && maxSlide > 0) {
      setArmed(true);
      Animated.sequence([
        Animated.spring(slideX, {
          toValue: Math.min(24, maxSlide * 0.25),
          ...SPRING_CRISP,
        }),
        Animated.spring(slideX, {
          toValue: 0,
          ...SPRING_CRISP,
        }),
      ]).start(() => setArmed(false));
    }
    fireOnce();
  }, [coolingDown, dragging, fireOnce, isLocked, maxSlide, reducedMotion, slideX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_evt, gesture) =>
          !isLocked &&
          Math.abs(gesture.dx) > 6 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderGrant: () => {
          setDragging(true);
          setArmed(true);
        },
        onPanResponderMove: (_evt, gesture) => {
          if (maxSlide <= 0) return;
          const clamped = Math.max(0, Math.min(maxSlide, gesture.dx));
          slideX.setValue(clamped);
        },
        onPanResponderRelease: (_evt, gesture) => {
          const clamped = Math.max(0, Math.min(maxSlide, gesture.dx));
          const completed = maxSlide > 16 && clamped >= maxSlide * TRIGGER_RATIO;
          if (completed) {
            if (reducedMotion) {
              slideX.setValue(0);
              setArmed(false);
              fireOnce();
            } else {
              Animated.spring(slideX, {
                toValue: maxSlide,
                ...SPRING_CRISP,
              }).start(() => {
                fireOnce();
                setTimeout(() => {
                  springReset();
                }, 360);
              });
            }
          } else {
            springReset();
          }
          setTimeout(() => setDragging(false), 60);
        },
        onPanResponderTerminate: () => {
          springReset();
          setTimeout(() => setDragging(false), 60);
        },
      }),
    [fireOnce, isLocked, maxSlide, reducedMotion, slideX, springReset],
  );

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = Math.round(event.nativeEvent.layout.width);
      if (nextWidth > 0 && nextWidth !== trackWidth) {
        setTrackWidth(nextWidth);
      }
    },
    [trackWidth],
  );

  const labelOpacity =
    maxSlide > 0
      ? slideX.interpolate({
          inputRange: [0, maxSlide * 0.55],
          outputRange: [1, 0.2],
          extrapolate: 'clamp',
        })
      : 1;

  const fillTranslateX =
    maxSlide > 0
      ? slideX.interpolate({
          inputRange: [0, maxSlide],
          outputRange: [-trackWidth, 0],
          extrapolate: 'clamp',
        })
      : -trackWidth;

  const chevronOpacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.95],
  });

  const webNoSelect: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({userSelect: 'none', cursor: isLocked ? 'not-allowed' : 'pointer'} as unknown as ViewStyle)
      : undefined;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={hint || 'Slide right or tap to activate'}
      accessibilityState={{disabled: isLocked, busy: Boolean(busy)}}
      disabled={isLocked}
      onPress={handlePress}
      onLayout={handleLayout}
      style={({pressed}) => [
        styles.track,
        {
          borderColor: armed ? accentBorder : COCKPIT.hairlineStrong,
          opacity: isLocked ? 0.48 : pressed ? 0.94 : 1,
        },
        webNoSelect,
        style,
      ]}
      {...panResponder.panHandlers}
    >
      {trackWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: accentSoft,
              transform: [{translateX: fillTranslateX}],
            },
          ]}
        />
      ) : null}

      <Animated.View pointerEvents="none" style={[styles.centerCopy, {opacity: labelOpacity}]}>
        <Text numberOfLines={1} style={styles.label}>
          {busy ? 'Authorizing…' : label}
        </Text>
        {hint ? (
          <Text numberOfLines={1} style={styles.hint}>
            {hint}
          </Text>
        ) : null}
      </Animated.View>

      {!isLocked ? (
        <Animated.View pointerEvents="none" style={[styles.chevrons, {opacity: chevronOpacity}]}>
          <Ionicons name="chevron-forward" size={13} color={accentMain} />
          <Ionicons name="chevron-forward" size={13} color={accentMain} style={styles.chevronTight} />
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            backgroundColor: accentMain,
            transform: [{translateX: slideX}],
          },
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    borderRadius: 18,
    backgroundColor: COCKPIT.surfaceDeep,
    borderWidth: 1,
    borderColor: COCKPIT.hairlineStrong,
    padding: TRACK_PADDING,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  centerCopy: {
    paddingLeft: THUMB_SIZE + 14,
    paddingRight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  label: {
    fontFamily: 'DMSansBold',
    fontSize: 13,
    lineHeight: 18,
    color: COCKPIT.ink,
    letterSpacing: 0.1,
  },
  hint: {
    fontFamily: MONO_FONT,
    fontVariant: ['tabular-nums'],
    fontSize: 9,
    lineHeight: 13,
    color: COCKPIT.muted,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  chevrons: {
    position: 'absolute',
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chevronTight: {
    marginLeft: -6,
  },
  thumb: {
    position: 'absolute',
    left: TRACK_PADDING,
    top: TRACK_PADDING,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
});
