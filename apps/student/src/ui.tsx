import React, {ComponentProps, useCallback, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {STATUS_COPY} from './model';
import {COCKPIT, MONO_FONT, SPRING_CRISP, useReducedMotion} from './motion';
import type {OrderStatus} from './api';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({name, size = 20, color = COCKPIT.ink}: {name: IconName; size?: number; color?: string}) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function T({style, ...props}: TextProps) {
  return (
    <Text
      {...props}
      style={[{fontFamily: 'DMSans', color: COCKPIT.ink, fontSize: 14, lineHeight: 21}, style]}
    />
  );
}

export function Mono({style, ...props}: TextProps) {
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: MONO_FONT,
          fontVariant: ['tabular-nums'],
          color: COCKPIT.ink,
          fontSize: 12,
          lineHeight: 17,
          letterSpacing: 0.4,
        },
        style,
      ]}
    />
  );
}

export function Heading({children, style}: {children: React.ReactNode; style?: StyleProp<TextStyle>}) {
  return (
    <T
      accessibilityRole="header"
      style={[
        {
          fontFamily: 'ManropeBold',
          fontSize: 28,
          lineHeight: 35,
          letterSpacing: -0.9,
          color: COCKPIT.ink,
        },
        style,
      ]}
    >
      {children}
    </T>
  );
}

export function Label({children, style}: {children: React.ReactNode; style?: StyleProp<TextStyle>}) {
  return (
    <Text
      style={[
        {
          fontFamily: MONO_FONT,
          fontVariant: ['tabular-nums'],
          fontSize: 10,
          lineHeight: 14,
          letterSpacing: 1.3,
          textTransform: 'uppercase',
          color: COCKPIT.muted,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Button({
  children,
  onPress,
  icon,
  variant = 'primary',
  loading,
  disabled,
  small,
  testID,
  accessibilityLabel,
  prominent,
}: {
  children: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'orange' | 'secondary' | 'ghost' | 'dark' | 'rust' | 'emerald';
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  prominent?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const isDisabled = Boolean(disabled || loading);

  const pressIn = useCallback(() => {
    if (isDisabled || reducedMotion) return;
    Animated.spring(scale, {toValue: 0.98, ...SPRING_CRISP}).start();
  }, [isDisabled, reducedMotion, scale]);

  const pressOut = useCallback(() => {
    if (reducedMotion) return;
    Animated.spring(scale, {toValue: 1, ...SPRING_CRISP}).start();
  }, [reducedMotion, scale]);

  const isOrange = variant === 'orange' || variant === 'rust';
  const isEmerald = variant === 'emerald';
  const isPrimary = variant === 'primary';
  const isDark = variant === 'dark';
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';

  const bg = isOrange
    ? COCKPIT.orange
    : isEmerald
      ? COCKPIT.emerald
      : isPrimary
        ? COCKPIT.ink
        : isDark
          ? '#151921'
          : isSecondary
            ? COCKPIT.surfaceRaised
            : 'transparent';

  const color = isPrimary
    ? COCKPIT.obsidian
    : isEmerald
      ? '#06140F'
      : isGhost
        ? COCKPIT.inkSoft
        : '#FFFFFF';

  const borderColor = isOrange
    ? '#FF7E5266'
    : isEmerald
      ? '#34D39966'
      : isPrimary
        ? '#FFFFFF'
        : isSecondary || isDark
          ? COCKPIT.hairlineStrong
          : COCKPIT.hairline;

  const filled = isPrimary || isOrange || isEmerald;

  return (
    <Animated.View style={{transform: [{scale}]}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || children}
        accessibilityState={{disabled: isDisabled}}
        disabled={isDisabled}
        testID={testID}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        style={({pressed}) => [
          {
            minHeight: small ? 44 : 52,
            paddingHorizontal: small ? 16 : 22,
            paddingVertical: small ? 9 : 13,
            borderRadius: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 9,
            backgroundColor: bg,
            borderWidth: 1,
            borderColor,
            shadowColor: isOrange ? COCKPIT.orange : '#000000',
            shadowOffset: {width: 0, height: filled ? 8 : 0},
            shadowOpacity: isOrange ? 0.24 : filled ? 0.22 : 0,
            shadowRadius: filled ? 16 : 0,
            opacity: isDisabled ? 0.45 : pressed ? 0.88 : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={color} />
        ) : icon ? (
          <Icon name={icon} color={color} size={17} />
        ) : null}
        <T
          style={{
            fontFamily: prominent ? 'ManropeBold' : 'DMSansBold',
            color,
            fontSize: prominent ? 16 : small ? 12 : 14,
            lineHeight: prominent ? 22 : 20,
            flexShrink: 1,
            minWidth: 0,
            textAlign: 'center',
          }}
        >
          {children}
        </T>
      </Pressable>
    </Animated.View>
  );
}

export function Pill({
  children,
  tone = 'green',
  icon,
}: {
  children: string;
  tone?: 'green' | 'orange' | 'neutral' | 'red' | 'amber';
  icon?: IconName;
}) {
  const foreground =
    tone === 'red'
      ? COCKPIT.crimsonSoft
      : tone === 'orange'
        ? COCKPIT.orangeSoft
        : tone === 'amber'
          ? COCKPIT.amberSoft
          : tone === 'neutral'
            ? COCKPIT.muted
            : COCKPIT.emeraldSoft;

  const background =
    tone === 'red'
      ? '#EF44441F'
      : tone === 'orange'
        ? '#FF551F1F'
        : tone === 'amber'
          ? '#F59E0B1F'
          : tone === 'neutral'
            ? COCKPIT.surfaceRaised
            : '#10B9811A';

  const borderColor =
    tone === 'red'
      ? '#EF444455'
      : tone === 'orange'
        ? '#FF551F55'
        : tone === 'amber'
          ? '#F59E0B55'
          : tone === 'neutral'
            ? COCKPIT.hairlineStrong
            : '#10B9814D';

  const dotColor =
    tone === 'red'
      ? COCKPIT.crimson
      : tone === 'orange'
        ? COCKPIT.orange
        : tone === 'amber'
          ? COCKPIT.amber
          : tone === 'neutral'
            ? COCKPIT.dim
            : COCKPIT.emerald;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignSelf: 'flex-start',
        alignItems: 'center',
        flexShrink: 1,
        minWidth: 0,
        gap: 6,
        backgroundColor: background,
        borderWidth: 1,
        borderColor,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 999,
      }}
    >
      {icon ? (
        <Icon name={icon} size={12} color={foreground} />
      ) : (
        <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: dotColor}} />
      )}
      <Text
        style={{
          fontFamily: MONO_FONT,
          fontVariant: ['tabular-nums'],
          fontSize: 10,
          lineHeight: 14,
          letterSpacing: 0.6,
          color: foreground,
          flexShrink: 1,
          minWidth: 0,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

export const Badge = Pill;

export function StatusPill({status}: {status: OrderStatus}) {
  const tone =
    status === 'Failed'
      ? 'red'
      : status === 'Arrived' || status === 'Paid' || status === 'Transit'
        ? 'orange'
        : status === 'Completed'
          ? 'green'
          : 'amber';
  return <Pill tone={tone}>{STATUS_COPY[status].label}</Pill>;
}

export function Card({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return (
    <View
      style={[
        {
          backgroundColor: COCKPIT.surface,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: COCKPIT.hairline,
          padding: 20,
          shadowColor: '#000000',
          shadowOffset: {width: 0, height: 10},
          shadowOpacity: 0.34,
          shadowRadius: 20,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Divider({style}: {style?: StyleProp<ViewStyle>}) {
  return <View style={[common.divider, style]} />;
}

export function Input({style, placeholderTextColor = COCKPIT.muted, ...props}: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor}
      {...props}
      style={[common.input, style]}
    />
  );
}

export function SectionHeader({
  eyebrow,
  title,
  right,
}: {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <View style={[common.between, {alignItems: 'flex-end'}]}>
      <View style={{gap: 3, flexShrink: 1}}>
        {eyebrow ? <Label>{eyebrow}</Label> : null}
        <Heading style={{fontSize: 19, lineHeight: 25, letterSpacing: -0.4}}>{title}</Heading>
      </View>
      {right}
    </View>
  );
}

export function ScreenBanner({
  tone = 'neutral',
  children,
  style,
}: {
  tone?: 'neutral' | 'orange' | 'red' | 'green';
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    tone === 'red'
      ? '#261114'
      : tone === 'orange'
        ? '#23140E'
        : tone === 'green'
          ? '#0E2019'
          : COCKPIT.surfaceRaised;
  const border =
    tone === 'red'
      ? '#EF444466'
      : tone === 'orange'
        ? '#FF551F55'
        : tone === 'green'
          ? '#10B98155'
          : COCKPIT.hairline;
  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: 1,
          borderRadius: 16,
          padding: 14,
          gap: 8,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ErrorNotice({message, retry}: {message: string; retry?: () => void}) {
  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: '#261114',
        borderColor: '#EF444466',
        borderWidth: 1,
        padding: 14,
        borderRadius: 16,
        gap: 10,
      }}
    >
      <T style={{color: COCKPIT.crimsonSoft, fontSize: 13, lineHeight: 19}}>{message}</T>
      {retry && (
        <Button small variant="ghost" onPress={retry}>
          Try again
        </Button>
      )}
    </View>
  );
}

export function Loading({label = 'Checking your deliveries…'}: {label?: string}) {
  return (
    <View style={{padding: 55, gap: 14, alignItems: 'center'}}>
      <ActivityIndicator color={COCKPIT.orange} />
      <Mono style={{color: COCKPIT.muted, fontSize: 12}}>{label}</Mono>
    </View>
  );
}

export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 16,
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
      }}
    >
      <View style={{gap: 5, flexShrink: 1}}>
        <Label>{eyebrow}</Label>
        <Heading>{title}</Heading>
        {description && (
          <T style={{color: COCKPIT.muted, fontSize: 13, lineHeight: 20}}>{description}</T>
        )}
      </View>
      {action}
    </View>
  );
}

export const common = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  muted: {color: COCKPIT.muted},
  gap: {gap: 18},
  divider: {height: 1, backgroundColor: COCKPIT.hairline},
  input: {
    fontFamily: 'DMSans',
    backgroundColor: COCKPIT.surfaceDeep,
    color: COCKPIT.ink,
    borderColor: COCKPIT.hairlineStrong,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 14,
    minHeight: 50,
  },
});
