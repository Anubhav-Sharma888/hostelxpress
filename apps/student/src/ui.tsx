import React, {ComponentProps, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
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
import {OrderStatus} from './api';
import {COLORS as C} from './model';
import {MONO_FONT, SPRING_CRISP, TABULAR_STYLE, hapticTick} from './motion';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({name, size = 20, color = C.ink}: {name: IconName; size?: number; color?: string}) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function T({style, ...props}: TextProps) {
  return (
    <Text
      style={[{fontFamily: 'DMSans', fontSize: 15, lineHeight: 22, color: C.ink}, style]}
      {...props}
    />
  );
}

export function Mono({style, ...props}: TextProps) {
  return (
    <Text
      style={[
        {
          fontFamily: MONO_FONT,
          fontSize: 13,
          lineHeight: 18,
          color: C.ink,
          letterSpacing: 0.4,
        },
        TABULAR_STYLE,
        style,
      ]}
      {...props}
    />
  );
}

export function Heading({children, style}: {children: React.ReactNode; style?: StyleProp<TextStyle>}) {
  return (
    <Text
      style={[
        {
          fontFamily: 'ManropeBold',
          fontSize: 28,
          lineHeight: 33,
          letterSpacing: -0.7,
          color: C.ink,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

export function Label({children, style}: {children: React.ReactNode; style?: StyleProp<TextStyle>}) {
  return (
    <Text
      style={[
        {
          fontFamily: 'DMSansBold',
          fontSize: 10.5,
          lineHeight: 14,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
          color: C.muted,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'orange' | 'dark' | 'outline' | 'ghost' | 'danger' | 'emerald' | 'titanium' | 'copper' | 'brass';

export function Button({
  children,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  small,
  testID,
  accessibilityLabel,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const isDisabled = !!disabled || !!loading;

  const palette: Record<ButtonVariant, {bg: string; fg: string; border: string}> = {
    primary: {bg: C.ink, fg: '#FFFFFF', border: C.ink},
    dark: {bg: C.ink, fg: '#FFFFFF', border: C.ink},
    orange: {bg: C.orange, fg: '#FFFFFF', border: C.orange},
    emerald: {bg: C.teal, fg: '#FFFFFF', border: C.teal},
    secondary: {bg: '#FFFFFF', fg: C.ink, border: C.line},
    outline: {bg: 'transparent', fg: C.ink, border: C.hairline},
    ghost: {bg: 'transparent', fg: C.muted, border: 'transparent'},
    danger: {bg: '#FEE2E2', fg: C.danger, border: '#FECACA'},
    titanium: {bg: '#F4F5F7', fg: C.ink, border: C.line},
    copper: {bg: '#D4943A', fg: '#0B0C0E', border: '#E8BE72'},
    brass: {bg: '#D4943A', fg: '#0B0C0E', border: '#E8BE72'},
  };
  const p = palette[variant];

  const onPressIn = () => {
    if (isDisabled) return;
    Animated.spring(scale, {toValue: 0.975, ...SPRING_CRISP}).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, {toValue: 1, ...SPRING_CRISP}).start();
  };

  const labelNode =
    typeof children === 'string' || typeof children === 'number' ? (
      <Text
        style={{
          fontFamily: 'DMSansBold',
          fontSize: 15,
          lineHeight: 20,
          color: p.fg,
          letterSpacing: -0.1,
        }}>
        {children}
      </Text>
    ) : (
      children
    );

  return (
    <Animated.View style={[{transform: [{scale}]}, style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{disabled: isDisabled, busy: !!loading}}
        disabled={isDisabled}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={() => {
          hapticTick();
          onPress?.();
        }}
        style={{
          minHeight: small ? 44 : 50,
          borderRadius: 999,
          paddingHorizontal: small ? 14 : 20,
          paddingVertical: small ? 8 : 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: p.bg,
          borderWidth: p.border === 'transparent' ? 0 : 1,
          borderColor: p.border,
          opacity: isDisabled ? 0.5 : 1,
          ...(Platform.OS === 'web' ? ({transition: 'background-color 140ms ease, opacity 140ms ease'} as unknown as ViewStyle) : {}),
        }}>
        {loading ? (
          <ActivityIndicator size="small" color={p.fg} />
        ) : icon ? (
          <Icon name={icon} size={small ? 15 : 18} color={p.fg} />
        ) : null}
        {labelNode}
      </Pressable>
    </Animated.View>
  );
}

export function Pill({
  children,
  tone = 'stone',
  dot,
  icon,
  style,
}: {
  children: React.ReactNode;
  icon?: IconName;
  tone?: 'stone' | 'neutral' | 'lime' | 'orange' | 'mint' | 'dark' | 'danger' | 'red' | 'amber' | 'teal' | 'copper' | 'green';
  dot?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const map = {
    stone: {bg: '#F2F4F6', fg: C.ink, bd: '#DDE1E6'},
    neutral: {bg: '#F2F4F6', fg: C.ink, bd: '#DDE1E6'},
    lime: {bg: C.mint, fg: '#0C6F50', bd: '#B7EED6'},
    teal: {bg: C.mint, fg: '#0C6F50', bd: '#B7EED6'},
    mint: {bg: C.mint, fg: '#0C6F50', bd: '#B7EED6'},
    green: {bg: C.mint, fg: '#0C6F50', bd: '#B7EED6'},
    orange: {bg: '#FDECE6', fg: '#C83B15', bd: '#F8C9B9'},
    amber: {bg: '#FEF3E2', fg: '#9A5108', bd: '#F7D8A8'},
    danger: {bg: '#FEE2E2', fg: '#B91C1C', bd: '#FECACA'},
    red: {bg: '#FEE2E2', fg: '#B91C1C', bd: '#FECACA'},
    dark: {bg: '#14171C', fg: '#FFFFFF', bd: '#14171C'},
    copper: {bg: '#D8925C24', fg: '#F0B078', bd: '#D8925C55'},
  }[tone];

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 6,
          paddingHorizontal: 11,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: map.bg,
          borderWidth: 1,
          borderColor: map.bd,
        },
        style,
      ]}>
      {icon ? <Icon name={icon} size={13} color={map.fg} /> : dot ? <View style={{width: 6, height: 6, borderRadius: 3, backgroundColor: dot}} /> : null}
      <Text
        style={{
          fontFamily: 'DMSansBold',
          fontSize: 11.5,
          lineHeight: 15,
          color: map.fg,
          letterSpacing: 0.1,
        }}>
        {children}
      </Text>
    </View>
  );
}

export const Badge = Pill;

export function StatusPill({status}: {status: OrderStatus}) {
  const tone =
    status === 'Completed'
      ? 'mint'
      : status === 'Failed'
        ? 'danger'
        : status === 'Paid'
          ? 'mint'
          : status === 'Arrived'
            ? 'amber'
            : status === 'Transit'
              ? 'orange'
              : 'stone';
  const dot =
    status === 'Completed' || status === 'Paid'
      ? C.teal
      : status === 'Failed'
        ? C.danger
        : status === 'Arrived'
          ? C.amber
          : status === 'Transit'
            ? C.orange
            : C.muted;
  const label =
    status === 'Pending'
      ? 'Awaiting rider'
      : status === 'Loaded'
        ? 'Loaded'
        : status === 'Transit'
          ? 'En route'
          : status === 'Arrived'
            ? 'Arrived'
            : status === 'Paid'
              ? 'Paid · OTP 2'
              : status === 'Completed'
                ? 'Delivered'
                : 'Needs attention';
  return (
    <Pill tone={tone} dot={dot}>
      {label}
    </Pill>
  );
}

export function Card({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return (
    <View
      style={[
        {
          backgroundColor: '#FFFFFFEB',
          borderRadius: 24,
          padding: 18,
          borderWidth: 1,
          borderColor: '#FFFFFF',
          ...(Platform.OS === 'web'
            ? ({
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                boxShadow: '0 10px 30px rgba(20, 23, 28, 0.06), 0 0 0 1px rgba(20, 23, 28, 0.05)',
              } as unknown as ViewStyle)
            : {
                shadowColor: '#14171C',
                shadowOpacity: 0.06,
                shadowRadius: 16,
                shadowOffset: {width: 0, height: 6},
                elevation: 2,
              }),
        },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Divider({style}: {style?: StyleProp<ViewStyle>}) {
  return <View style={[{height: 1, backgroundColor: '#E2E5EA'}, style]} />;
}

export function Input({style, placeholderTextColor = C.muted, ...props}: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor}
      style={[
        {
          minHeight: 48,
          borderRadius: 16,
          paddingHorizontal: 14,
          paddingVertical: 12,
          backgroundColor: '#F4F5F7',
          borderWidth: 1,
          borderColor: C.line,
          fontFamily: 'DMSansMedium',
          fontSize: 15,
          color: C.ink,
        },
        style,
      ]}
      {...props}
    />
  );
}

export function SectionHeader({
  title,
  kicker,
  action,
}: {
  title: string;
  kicker?: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={{flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12}}>
      <View style={{flex: 1, gap: 3}}>
        {kicker ? <Label>{kicker}</Label> : null}
        <Heading style={{fontSize: 21, lineHeight: 26}}>{title}</Heading>
      </View>
      {action}
    </View>
  );
}

export function ScreenBanner({
  tone = 'info',
  title,
  description,
  icon = 'information-circle-outline',
}: {
  tone?: 'info' | 'warning' | 'success' | 'danger';
  title: string;
  description?: string;
  icon?: IconName;
}) {
  const palette = {
    info: {bg: '#F1F5F9', bd: '#CBD5E1', fg: C.ink, ic: C.muted},
    warning: {bg: '#FEF3E2', bd: '#F7D8A8', fg: '#9A5108', ic: C.amber},
    success: {bg: C.mint, bd: '#B7EED6', fg: C.teal, ic: C.teal},
    danger: {bg: '#FEE2E2', bd: '#FECACA', fg: '#B91C1C', ic: C.danger},
  }[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 10,
        padding: 13,
        borderRadius: 16,
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.bd,
        alignItems: 'flex-start',
      }}>
      <Icon name={icon} size={18} color={palette.ic} />
      <View style={{flex: 1, gap: 2}}>
        <T style={{fontFamily: 'DMSansBold', fontSize: 13.5, lineHeight: 18, color: palette.fg}}>{title}</T>
        {description ? <T style={{fontSize: 12.5, lineHeight: 17, color: C.muted}}>{description}</T> : null}
      </View>
    </View>
  );
}

export function ErrorNotice({message, retry}: {message: string; retry?: () => void}) {
  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: '#FEE2E2',
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: '#FECACA',
        gap: 10,
      }}>
      <View style={{flexDirection: 'row', gap: 10, alignItems: 'center'}}>
        <Icon name="alert-circle" size={20} color={C.danger} />
        <T style={{flex: 1, color: '#991B1B', fontFamily: 'DMSansSemiBold', fontSize: 13.5, lineHeight: 19}}>
          {message}
        </T>
      </View>
      {retry ? (
        <Button variant="secondary" onPress={retry} style={{alignSelf: 'flex-start'}}>
          Try again
        </Button>
      ) : null}
    </View>
  );
}

export function Loading({label = 'Checking your deliveries…'}: {label?: string}) {
  return (
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32, backgroundColor: C.canvas}}>
      <ActivityIndicator size="large" color={C.orange} />
      <T style={{color: C.muted, fontFamily: 'DMSansMedium', fontSize: 14}}>{label}</T>
    </View>
  );
}

export function PageTitle({
  eyebrow,
  title,
  subtitle,
  description,
  action,
  light = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  description?: string;
  action?: React.ReactNode;
  light?: boolean;
}) {
  const sub = subtitle ?? description;
  return (
    <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 14, flexWrap: 'wrap'}}>
      <View style={{flex: 1, minWidth: 200, gap: 5}}>
        {eyebrow ? (
          <Label style={{color: light ? '#D8925C' : C.orange}}>{eyebrow}</Label>
        ) : null}
        <Text
          accessibilityRole="header"
          style={{
            fontFamily: 'ManropeBold',
            fontSize: 30,
            lineHeight: 35,
            letterSpacing: -0.9,
            color: light ? '#F7F3EE' : C.ink,
          }}>
          {title}
        </Text>
        {sub ? (
          <T style={{color: light ? '#B5A69E' : C.muted, fontSize: 14.5, lineHeight: 20}}>{sub}</T>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export const common = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  stack: {gap: 14},
  input: {
    minHeight: 48,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F4F5F7',
    borderWidth: 1,
    borderColor: C.line,
    fontFamily: 'DMSansMedium',
    fontSize: 15,
    color: C.ink,
  },
  muted: {color: C.muted},
});
