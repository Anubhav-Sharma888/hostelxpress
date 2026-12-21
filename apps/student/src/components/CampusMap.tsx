import React, {useEffect, useId, useState} from 'react';
import {Animated, Easing, StyleSheet, View} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import type {Bot, OrderStatus, Session} from '../api';
import {DEFAULT_HOSTEL, HOSTELS, hostelName} from '../campus';
import {freshRoverPosition} from '../model';
import {MONO_FONT, NATIVE_DRIVER, TABULAR_STYLE, useReducedMotion} from '../motion';
import {Icon, T} from '../ui';

const OB = {
  bg: '#090B0E',
  surface: '#111419',
  raised: '#171B22',
  hairline: '#252A33',
  hairlineBright: '#2E3542',
  ink: '#F4F6F9',
  muted: '#8B94A3',
  orange: '#FF551F',
  emerald: '#10B981',
  amber: '#F59E0B',
};

type Point = {x: number; y: number};

const GATE2: Point = {x: 52, y: 174};

const HOSTEL_NODES: Record<string, {x: number; y: number; labelY: number; short: string}> = {
  'bhagat-singh': {x: 116, y: 80, labelY: 66, short: 'BHAGAT SINGH'},
  'ratan-tata': {x: 204, y: 68, labelY: 54, short: 'RATAN TATA'},
  'apj-abdul-kalam': {x: 294, y: 82, labelY: 68, short: 'APJ KALAM'},
  'vikram-sarabhai': {x: 302, y: 140, labelY: 158, short: 'SARABHAI'},
  'kalpana-chawla': {x: 232, y: 182, labelY: 199, short: 'K. CHAWLA'},
  gargi: {x: 148, y: 174, labelY: 191, short: 'GARGI'},
};

function cubicPoint(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

export type CampusMapProps = {
  status?: OrderStatus;
  hostel?: string;
  rover?: string;
  bot?: Bot | null;
  stale?: boolean;
  now?: number;
  sessionMode?: Session['mode'];
  fullBleed?: boolean;
};

export function CampusMap({
  status,
  hostel = DEFAULT_HOSTEL,
  rover,
  bot = null,
  stale = false,
  now,
  sessionMode,
  fullBleed = false,
}: CampusMapProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const reducedMotion = useReducedMotion();
  const arrived = !!status && ['Arrived', 'Paid', 'Completed'].includes(status);
  const inTransit = status === 'Transit';
  const stageLabel = arrived
    ? 'At ' + hostelName(hostel)
    : inTransit
      ? 'En route to ' + hostelName(hostel)
      : 'Loading at Gate 2 Hub';

  const target = HOSTEL_NODES[hostel] || HOSTEL_NODES[DEFAULT_HOSTEL];
  const cp1: Point = {x: 112, y: 160};
  const cp2: Point = {x: (GATE2.x + target.x) * 0.54, y: Math.min(GATE2.y, target.y) + 18};
  const routePath = `M ${GATE2.x} ${GATE2.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${target.x} ${target.y}`;

  // Stage-only schematic marker: strictly discrete by verified order status, never fabricated GPS movement
  const beaconPoint: Point = arrived
    ? {x: target.x, y: target.y}
    : inTransit
      ? cubicPoint(GATE2, cp1, cp2, target, 0.54)
      : GATE2;

  const isFreshLive = !stale && (!!rover || (bot ? !!freshRoverPosition(bot, now) : false));
  const shouldPulse = !reducedMotion && !stale && (inTransit || arrived || isFreshLive);
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!shouldPulse) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [shouldPulse, pulse]);

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 2.5],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.7, 0.45, 0],
  });

  const gpsFix = sessionMode === 'real' ? freshRoverPosition(bot, now) : null;
  const accentColor = arrived ? OB.emerald : OB.orange;

  return (
    <View style={{gap: 10}}>
      <View style={[styles.frame, fullBleed && styles.frameBleed]}>
        <View style={styles.canvas}>
          <View style={styles.canvasInner}>
            <Svg
            viewBox="0 0 360 220"
            width="100%"
            height="100%"
            accessibilityLabel="Illustrative campus schematic route map"
          >
            <Defs>
              <LinearGradient id={`route-${uid}`} x1="0" y1="1" x2="1" y2="0">
                <Stop offset="0%" stopColor={OB.orange} stopOpacity="0.95" />
                <Stop offset="100%" stopColor={arrived ? OB.emerald : '#FF8A5B'} stopOpacity="1" />
              </LinearGradient>
              <LinearGradient id={`bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#0D1118" />
                <Stop offset="100%" stopColor="#080A0D" />
              </LinearGradient>
            </Defs>

            <Rect x="0" y="0" width="360" height="220" fill={`url(#bg-${uid})`} />

            {/* Subtle tactical lat/lon grid */}
            <G stroke="#161C26" strokeWidth="0.75">
              <Line x1="0" y1="55" x2="360" y2="55" />
              <Line x1="0" y1="110" x2="360" y2="110" />
              <Line x1="0" y1="165" x2="360" y2="165" />
              <Line x1="72" y1="0" x2="72" y2="220" />
              <Line x1="144" y1="0" x2="144" y2="220" />
              <Line x1="216" y1="0" x2="216" y2="220" />
              <Line x1="288" y1="0" x2="288" y2="220" />
            </G>

            {/* Campus road spine & schematic contour arcs */}
            <G fill="none" stroke="#1C2330" strokeWidth="1.2">
              <Path d="M 18 190 Q 130 140 245 112 T 346 86" />
              <Path d="M 96 208 Q 168 122 222 46" strokeDasharray="3 5" />
              <Path d="M 32 132 Q 160 98 332 146" strokeDasharray="2 6" />
            </G>

            {/* Campus boundary sector frame */}
            <G stroke="#273040" strokeWidth="1">
              <Path d="M 12 20 L 12 12 L 20 12" fill="none" />
              <Path d="M 348 20 L 348 12 L 340 12" fill="none" />
              <Path d="M 12 200 L 12 208 L 20 208" fill="none" />
              <Path d="M 348 200 L 348 208 L 340 208" fill="none" />
            </G>

            {/* Inactive schematic corridor lines from Gate 2 to all 6 hostels */}
            <G fill="none" stroke="#1E2532" strokeWidth="1" strokeDasharray="3 4">
              {HOSTELS.map(item => {
                const node = HOSTEL_NODES[item.id];
                if (!node || item.id === hostel) return null;
                return (
                  <Path
                    key={item.id}
                    d={`M ${GATE2.x} ${GATE2.y} Q ${(GATE2.x + node.x) * 0.5} ${Math.max(node.y, 118)} ${node.x} ${node.y}`}
                  />
                );
              })}
            </G>

            {/* Active Route Corridor (glow under-stroke + sharp primary spline) */}
            <Path
              d={routePath}
              fill="none"
              stroke={accentColor}
              strokeOpacity="0.22"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <Path
              d={routePath}
              fill="none"
              stroke={`url(#route-${uid})`}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray={arrived ? undefined : '6 4'}
            />

            {/* Gate 2 Fixed Hub Origin Node */}
            <G>
              <Circle cx={GATE2.x} cy={GATE2.y} r="10" fill="#141922" stroke="#364050" strokeWidth="1.2" />
              <Circle cx={GATE2.x} cy={GATE2.y} r="4" fill={OB.ink} />
              <SvgText
                x={GATE2.x}
                y={196}
                fill={OB.ink}
                fontSize="8"
                fontWeight="700"
                textAnchor="middle"
              >
                GATE 2 HUB
              </SvgText>
            </G>

            {/* All 6 Real Campus Hostels */}
            {HOSTELS.map(item => {
              const node = HOSTEL_NODES[item.id];
              if (!node) return null;
              const isDest = item.id === hostel;
              return (
                <G key={item.id}>
                  {isDest ? (
                    <>
                      <Circle
                        cx={node.x}
                        cy={node.y}
                        r="11"
                        fill={arrived ? '#10B98124' : '#FF551F24'}
                        stroke={accentColor}
                        strokeWidth="1.4"
                      />
                      <Circle cx={node.x} cy={node.y} r="4.2" fill={accentColor} />
                    </>
                  ) : (
                    <Circle
                      cx={node.x}
                      cy={node.y}
                      r="3.2"
                      fill="#1D2430"
                      stroke="#3C4658"
                      strokeWidth="1"
                    />
                  )}
                  <SvgText
                    x={node.x}
                    y={node.labelY}
                    fill={isDest ? OB.ink : '#687487'}
                    fontSize={isDest ? '8.5' : '7'}
                    fontWeight={isDest ? '700' : '500'}
                    textAnchor="middle"
                  >
                    {node.short}
                  </SvgText>
                </G>
              );
            })}

            {/* Rover Stage Core Marker */}
            <Circle
              cx={beaconPoint.x}
              cy={beaconPoint.y}
              r="6"
              fill={accentColor}
              stroke="#090B0E"
              strokeWidth="2"
            />
          </Svg>

          {/* Animated Sonar Beacon Overlay (strictly stops when stale or reducedMotion) */}
          {shouldPulse ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.beaconPulse,
                {
                  left: `${(beaconPoint.x / 360) * 100}%`,
                  top: `${(beaconPoint.y / 220) * 100}%`,
                  borderColor: accentColor,
                  opacity: ringOpacity,
                  transform: [{scale: ringScale}],
                },
              ]}
            />
          ) : null}

          </View>

          {/* Floating HUD Top Pills */}
          <View style={styles.hudTop}>
            <View style={styles.stagePill}>
              <View style={[styles.stageDot, {backgroundColor: accentColor}]} />
              <T numberOfLines={1} style={styles.stagePillText}>
                {stageLabel}
              </T>
            </View>
            {rover ? (
              <View style={styles.roverPill}>
                <T style={styles.roverPillText}>{rover}</T>
              </View>
            ) : null}
          </View>
        </View>

        {/* Corridor Readout Footer */}
        <View style={styles.footer}>
          <T style={styles.corridorEndpoint}>GATE 2 HUB</T>
          <View style={styles.corridorRail}>
            <View style={styles.corridorLine} />
            <Icon name="arrow-forward-outline" size={13} color={accentColor} />
          </View>
          <T numberOfLines={1} style={[styles.corridorEndpoint, {textAlign: 'right', flexShrink: 1}]}>
            {hostelName(hostel)}
          </T>
        </View>

        {/* Factual GPS Readout Strip (real mode only when sessionMode is provided) */}
        {sessionMode === 'real' ? (
          <View style={styles.gpsBar}>
            <View
              style={[
                styles.gpsDot,
                {backgroundColor: gpsFix ? OB.emerald : OB.muted},
              ]}
            />
            <T style={styles.gpsText}>
              {gpsFix
                ? `Latest rover GPS fix ${gpsFix.lat.toFixed(6)}, ${gpsFix.lng.toFixed(6)}`
                : 'A fresh rover GPS fix is unavailable.'}
            </T>
          </View>
        ) : null}
      </View>

      {/* Mandatory Schematic Disclaimer */}
      <View style={styles.disclaimerRow}>
        <Icon name="information-circle-outline" size={15} color={OB.muted} />
        <T style={styles.disclaimerText}>
          Illustrative 3D campus map · Stage indicator reflects order status, not live turn-by-turn satellite routing.
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: OB.bg,
    borderWidth: 1,
    borderColor: OB.hairline,
  },
  frameBleed: {
    borderRadius: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  canvas: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: OB.bg,
  },
  canvasInner: {
    width: '100%',
    maxWidth: 442,
    aspectRatio: 360 / 220,
    position: 'relative',
    backgroundColor: OB.bg,
  },
  beaconPulse: {
    position: 'absolute',
    width: 18,
    height: 18,
    marginLeft: -9,
    marginTop: -9,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  hudTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#111419E8',
    borderWidth: 1,
    borderColor: OB.hairlineBright,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    flexShrink: 1,
    minWidth: 0,
  },
  stageDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  stagePillText: {
    fontFamily: 'DMSansBold',
    fontSize: 11,
    lineHeight: 15,
    color: OB.ink,
    flexShrink: 1,
  },
  roverPill: {
    backgroundColor: '#171C24EB',
    borderWidth: 1,
    borderColor: '#FF551F55',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  roverPillText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  footer: {
    backgroundColor: OB.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: OB.hairline,
  },
  corridorEndpoint: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.6,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  corridorRail: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 24,
  },
  corridorLine: {
    flex: 1,
    height: 1,
    backgroundColor: OB.hairlineBright,
  },
  gpsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: '#0D1015',
    borderTopWidth: 1,
    borderTopColor: '#1B2029',
  },
  gpsDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  gpsText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 14,
    color: OB.muted,
    flex: 1,
    ...TABULAR_STYLE,
  },
  disclaimerRow: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'flex-start',
  },
  disclaimerText: {
    flex: 1,
    color: OB.muted,
    fontSize: 11,
    lineHeight: 17,
  },
});