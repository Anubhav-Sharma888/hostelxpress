import React, {ComponentProps} from 'react';
import {ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {COLORS as C, STATUS_COPY} from './model';
import type {OrderStatus} from './api';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({name, size = 20, color = C.ink}: {name: IconName; size?: number; color?: string}) {
  return <Ionicons name={name} size={size} color={color} />;
}
export function T({style, ...props}: TextProps) {
  return <Text {...props} style={[{fontFamily: 'DMSans', color: C.ink, fontSize: 14, lineHeight: 21}, style]} />;
}
export function Heading({children, style}: {children: React.ReactNode; style?: StyleProp<TextStyle>}) {
  return <T accessibilityRole="header" style={[{fontFamily: 'ManropeBold', fontSize: 28, lineHeight: 35, letterSpacing: -0.9, color: C.ink}, style]}>{children}</T>;
}
export function Label({children, style}: {children: React.ReactNode; style?: StyleProp<TextStyle>}) {
  return <T style={[{fontFamily: 'DMSansBold', fontSize: 10, lineHeight: 15, letterSpacing: 1.1, textTransform: 'uppercase', color: C.muted}, style]}>{children}</T>;
}
export function Button({children, onPress, icon, variant = 'primary', loading, disabled, small, testID, accessibilityLabel, prominent}: {
  children: string; onPress: () => void; icon?: IconName; variant?: 'primary' | 'orange' | 'secondary' | 'ghost' | 'dark' | 'rust';
  loading?: boolean; disabled?: boolean; small?: boolean; testID?: string; accessibilityLabel?: string; prominent?: boolean;
}) {
  const filled = variant === 'primary' || variant === 'orange' || variant === 'rust' || variant === 'dark';
  const color = filled ? C.white : C.ink;
  const bg = variant === 'orange' || variant === 'rust' ? C.orange
    : variant === 'primary' || variant === 'dark' ? C.ink
    : variant === 'secondary' ? C.pale : 'transparent';
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel || children} accessibilityState={{disabled: disabled || loading}} disabled={disabled || loading} testID={testID} onPress={onPress}
    style={({pressed}) => [{minHeight: small ? 44 : 52, paddingHorizontal: small ? 16 : 22, paddingVertical: small ? 9 : 13, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
      backgroundColor: bg, borderWidth: variant === 'ghost' ? 1 : 0, borderColor: C.line,
      shadowColor: '#111315', shadowOffset: {width: 0, height: filled ? 8 : 0}, shadowOpacity: filled ? 0.14 : 0, shadowRadius: filled ? 18 : 0,
      opacity: disabled || loading ? 0.48 : pressed ? 0.84 : 1}]}>
      {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Icon name={icon} color={color} size={17} /> : null}
      <T style={{fontFamily: prominent ? 'ManropeBold' : 'DMSansBold', color, fontSize: prominent ? 16 : small ? 12 : 14, lineHeight: prominent ? 22 : 20, flexShrink: 1, minWidth: 0, textAlign: 'center'}}>{children}</T>
    </Pressable>;
}
export function Pill({children, tone = 'green', icon}: {children: string; tone?: 'green' | 'orange' | 'neutral' | 'red'; icon?: IconName}) {
  const foreground = tone === 'red' ? C.danger : tone === 'orange' ? '#B93B0E' : tone === 'neutral' ? C.muted : C.teal;
  const background = tone === 'red' ? '#FEE2E2' : tone === 'orange' ? C.peach : tone === 'neutral' ? C.pale : C.mint;
  return <View style={{flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', flexShrink: 1, minWidth: 0, gap: 5, backgroundColor: background, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999}}>
    {icon && <Icon name={icon} size={12} color={foreground} />}<T style={{fontFamily: 'DMSansBold', fontSize: 11, lineHeight: 15, color: foreground, flexShrink: 1, minWidth: 0}}>{children}</T>
  </View>;
}
export function StatusPill({status}: {status: OrderStatus}) {
  return <Pill tone={status === 'Failed' ? 'red' : status === 'Arrived' || status === 'Paid' ? 'orange' : 'green'}>{STATUS_COPY[status].label}</Pill>;
}
export function Card({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return <View style={[{backgroundColor: C.white, borderRadius: 22, borderWidth: 1, borderColor: '#ECEBE6', padding: 20,
    shadowColor: '#111315', shadowOffset: {width: 0, height: 6}, shadowOpacity: 0.045, shadowRadius: 18}, style]}>{children}</View>;
}
export function ErrorNotice({message, retry}: {message: string; retry?: () => void}) {
  return <View accessibilityRole="alert" style={{backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, padding: 14, borderRadius: 16, gap: 10}}>
    <T style={{color: C.danger, fontSize: 13, lineHeight: 19}}>{message}</T>{retry && <Button small variant="ghost" onPress={retry}>Try again</Button>}
  </View>;
}
export function Loading({label = 'Checking your deliveries…'}: {label?: string}) {
  return <View style={{padding: 55, gap: 14, alignItems: 'center'}}><ActivityIndicator color={C.ink} /><T style={{color: C.muted, fontSize: 13}}>{label}</T></View>;
}
export function PageTitle({eyebrow, title, description, action}: {eyebrow: string; title: string; description?: string; action?: React.ReactNode}) {
  return <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between', marginBottom: 4}}>
    <View style={{gap: 5, flexShrink: 1}}><Label>{eyebrow}</Label><Heading>{title}</Heading>{description && <T style={{color: C.muted, fontSize: 13, lineHeight: 20}}>{description}</T>}</View>{action}
  </View>;
}
export const common = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12},
  muted: {color: C.muted}, gap: {gap: 18}, divider: {height: 1, backgroundColor: C.line},
  input: {fontFamily: 'DMSans', backgroundColor: C.pale, color: C.ink, borderColor: C.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, fontSize: 14, minHeight: 50},
});
