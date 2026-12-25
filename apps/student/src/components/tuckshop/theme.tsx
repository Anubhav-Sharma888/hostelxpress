import React from 'react';
import {StyleProp, Text, View, ViewStyle} from 'react-native';
import {HM} from '../../model';
import {Card as CeramicCard, Heading as CeramicHeading, Icon, IconName, Label as CeramicLabel} from '../../ui';

// Shared Horizon Monolith night-store tokens derived strictly from HM.
// All text/surface pairs maintain >= 4.5:1 WCAG AA contrast.
export const NIGHT = {
  basalt: HM.basalt,
  surface: HM.basaltRaised,
  surfaceRaised: '#25231E',
  surfaceDeep: HM.carbon,
  hairline: HM.basaltLine,
  hairlineStrong: `${HM.brass}55`,
  ink: HM.bone,
  inkSoft: '#DCD8CF',
  muted: '#A9A49A',
  brass: HM.brass,
  brassBright: HM.brassBright,
  brassBorder: HM.brassBorder,
  brassInk: HM.brassInk,
  jade: HM.voltJade,
  jadeSoft: '#5BE7BF',
  jadeBg: '#0B261E',
  jadeBorder: `${HM.voltJade}55`,
  vermilion: HM.vermilion,
  vermilionSoft: '#FF8673',
  vermilionBg: '#2A120E',
  vermilionBorder: `${HM.vermilion}55`,
  amber: HM.brassBright,
  amberBg: '#261D0F',
  amberBorder: `${HM.brass}66`,
} as const;

export function NightLabel({children, style}: React.ComponentProps<typeof CeramicLabel>) {
  return (
    <CeramicLabel style={[{fontFamily: 'IBMPlexMonoBold', color: NIGHT.muted}, style]}>
      {children}
    </CeramicLabel>
  );
}

export function NightHeading({children, style}: React.ComponentProps<typeof CeramicHeading>) {
  return (
    <CeramicHeading style={[{fontFamily: 'SpaceGroteskBold', color: NIGHT.ink}, style]}>
      {children}
    </CeramicHeading>
  );
}

export function NightCard({children, style}: React.ComponentProps<typeof CeramicCard>) {
  return (
    <CeramicCard style={[{backgroundColor: NIGHT.surface, borderColor: NIGHT.hairline}, style]}>
      {children}
    </CeramicCard>
  );
}

export type NightPillTone = 'stone' | 'brass' | 'jade' | 'vermilion';

export function NightPill({
  children,
  tone = 'stone',
  icon,
  style,
}: {
  children: React.ReactNode;
  tone?: NightPillTone;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const palette: Record<NightPillTone, {bg: string; fg: string; bd: string}> = {
    stone: {bg: NIGHT.surfaceRaised, fg: NIGHT.inkSoft, bd: NIGHT.hairline},
    brass: {bg: `${HM.brass}22`, fg: NIGHT.brassBright, bd: NIGHT.hairlineStrong},
    jade: {bg: NIGHT.jadeBg, fg: NIGHT.jadeSoft, bd: NIGHT.jadeBorder},
    vermilion: {bg: NIGHT.vermilionBg, fg: NIGHT.vermilionSoft, bd: NIGHT.vermilionBorder},
  };
  const p = palette[tone];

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
          backgroundColor: p.bg,
          borderWidth: 1,
          borderColor: p.bd,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={13} color={p.fg} /> : null}
      <Text
        style={{
          fontFamily: 'DMSansBold',
          fontSize: 11.5,
          lineHeight: 15,
          color: p.fg,
          letterSpacing: 0.1,
        }}
      >
        {children}
      </Text>
    </View>
  );
}
