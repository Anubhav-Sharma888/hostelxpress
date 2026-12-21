import {useEffect, useState} from 'react';
import {AccessibilityInfo, Platform, TextStyle, Vibration} from 'react-native';

// Direction B — Machined Obsidian Cockpit palette tokens.
export const COCKPIT = {
  obsidian: '#090B0E',
  surface: '#111419',
  surfaceRaised: '#171B22',
  surfaceDeep: '#0D1015',
  hairline: '#252A33',
  hairlineStrong: '#2E3542',
  ink: '#F4F6F9',
  inkSoft: '#D1D8E3',
  muted: '#8B94A3',
  dim: '#5B6473',
  orange: '#FF551F',
  orangeSoft: '#FF7A4D',
  emerald: '#10B981',
  emeraldSoft: '#34D399',
  amber: '#F59E0B',
  amberSoft: '#FBBF24',
  crimson: '#EF4444',
  crimsonSoft: '#FCA5A5',
  hudBg: '#111419EB',
} as const;

// Guard native driver so Android APK runs on the UI thread while RN-Web stays warning-free.
export const NATIVE_DRIVER: boolean = Platform.OS !== 'web';

export const MONO_FONT: string =
  Platform.select({ios: 'Menlo', android: 'monospace', default: 'monospace'}) ?? 'monospace';

export const TABULAR_STYLE: TextStyle = {
  fontFamily: MONO_FONT,
  fontVariant: ['tabular-nums'],
};

export const SPRING_CRISP = {
  tension: 240,
  friction: 24,
  useNativeDriver: NATIVE_DRIVER,
} as const;

export const SPRING_SHEET = {
  tension: 180,
  friction: 22,
  useNativeDriver: NATIVE_DRIVER,
} as const;

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (mounted) setReduced(Boolean(enabled));
      })
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', enabled => {
      if (mounted) setReduced(Boolean(enabled));
    });

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reduced;
}

export function hapticTick(): void {
  if (Platform.OS !== 'android') return;
  try {
    Vibration.vibrate(10);
  } catch {
    // Ignore on devices or runtimes without vibration support.
  }
}
