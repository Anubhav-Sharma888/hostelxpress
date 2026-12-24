import {useEffect, useState} from 'react';
import {AccessibilityInfo, Platform, TextStyle, Vibration} from 'react-native';

// Daylight Ceramic Spatial palette (retains all COCKPIT keys for full screen compatibility)
export const COCKPIT = {
  obsidian: '#ECEEF0',
  canvas: '#ECEEF0',
  surface: '#FFFFFF',
  surfaceRaised: '#F4F5F7',
  raised: '#F4F5F7',
  surfaceDeep: '#E4E7EC',
  deep: '#E4E7EC',
  hairline: '#D8DCE2',
  hairlineStrong: '#BFC6D0',
  ink: '#14171C',
  inkSoft: '#374151',
  muted: '#646B75',
  dim: '#5C6370',
  orange: '#EA4E24',
  orangeSoft: '#FDECE6',
  emerald: '#0F9D6F',
  emeraldSoft: '#DDF7EC',
  amber: '#C26A0E',
  amberSoft: '#FEF3E2',
  crimson: '#DC2626',
  crimsonSoft: '#FEE2E2',
  hudBg: '#FFFFFFD8',
  white: '#FFFFFF',
} as const;

export const NATIVE_DRIVER: boolean = Platform.OS !== 'web';
export const MONO_FONT: string =
  Platform.select({ios: 'Menlo', android: 'monospace', default: 'monospace'}) ?? 'monospace';

export const TABULAR_STYLE: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const SPRING_CRISP = {tension: 210, friction: 24, useNativeDriver: NATIVE_DRIVER} as const;
export const SPRING_SHEET = {tension: 170, friction: 22, useNativeDriver: NATIVE_DRIVER} as const;

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(v => { if (mounted) setReduced(!!v); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', v => {
      if (mounted) setReduced(!!v);
    });
    return () => { mounted = false; sub.remove(); };
  }, []);
  return reduced;
}

export function hapticTick(): void {
  if (Platform.OS === 'android') {
    try { Vibration.vibrate(10); } catch {}
  }
}
