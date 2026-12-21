import React, {useEffect, useId, useState} from 'react';
import {Animated, Easing, Pressable, StyleSheet, View} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import type {OrderStatus, PickupState} from '../api';
import {shortId} from '../model';
import {
  hapticTick,
  MONO_FONT,
  NATIVE_DRIVER,
  SPRING_CRISP,
  TABULAR_STYLE,
  useReducedMotion,
} from '../motion';
import {TelemetryOrb} from './TelemetryOrb';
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
  crimson: '#EF4444',
};

export type RoverCutawayProps = {
  compartmentId?: number | null;
  status?: OrderStatus;
  pickupState?: PickupState;
  stale?: boolean;
  roverId?: string | null;
  batteryLevel?: number | null;
  interactive?: boolean;
  compact?: boolean;
  stageLabel?: string;
  orderCode?: string;
};

type BaySpec = {
  id: 1 | 2 | 3;
  code: string;
  position: string;
  hatchLabel: string;
  topPct: `${number}%`;
};

const BAYS: BaySpec[] = [
  {id: 1, code: '01', position: 'Top', hatchLabel: 'Upper Hatch', topPct: '33.6%'},
  {id: 2, code: '02', position: 'Center', hatchLabel: 'Center Hatch', topPct: '51.4%'},
  {id: 3, code: '03', position: 'Bottom', hatchLabel: 'Lower Hatch', topPct: '69.2%'},
];

function lightbarColor(status?: OrderStatus, pickupState?: PickupState): string {
  if (pickupState === 'open') return OB.emerald;
  if (status === 'Failed' || pickupState === 'reconciliation_required') return OB.crimson;
  if (status === 'Transit') return OB.orange;
  if (status === 'Arrived' || status === 'Pending' || status === 'Loaded' || status === 'Paid') {
    return OB.amber;
  }
  return '#475569';
}

function bayDetailText(
  bay: BaySpec,
  compartmentId: number | null | undefined,
  status: OrderStatus | undefined,
  pickupState: PickupState | undefined,
): {badge: string; inspector: string; tone: 'emerald' | 'orange' | 'amber' | 'crimson' | 'muted'} {
  if (!compartmentId && !status) {
    return {
      badge: 'SEALED',
      inspector: `Bay ${bay.id} (${bay.hatchLabel}) · Ready at Gate 2 Hub`,
      tone: 'muted',
    };
  }
  if (bay.id !== compartmentId) {
    return {
      badge: 'PRIVATE',
      inspector: `Bay ${bay.id} (${bay.position}) · Private bay · Isolated lock`,
      tone: 'muted',
    };
  }
  if (pickupState === 'open') {
    return {
      badge: 'BAY OPEN',
      inspector: `Bay ${bay.id} (${bay.position}) · Ready to collect · Close lid firmly after pickup`,
      tone: 'emerald',
    };
  }
  if (status === 'Completed') {
    return {
      badge: 'LATCHED',
      inspector: `Bay ${bay.id} (${bay.position}) · Closure confirmed`,
      tone: 'emerald',
    };
  }
  if (pickupState === 'reconciliation_required' || status === 'Failed') {
    return {
      badge: 'HOLD',
      inspector: `Bay ${bay.id} (${bay.position}) · Locked · Operator review required`,
      tone: 'crimson',
    };
  }
  if (pickupState === 'unlock_pending') {
    return {
      badge: 'ACK WAIT',
      inspector: `Bay ${bay.id} (${bay.position}) · Pickup verified · Waiting for rover unlock ack`,
      tone: 'amber',
    };
  }
  if (pickupState === 'otp_required') {
    return {
      badge: 'OTP 2 ARMED',
      inspector: `Bay ${bay.id} (${bay.position}) · Enter OTP 2 on rover display to release`,
      tone: 'orange',
    };
  }
  if (status === 'Arrived') {
    return {
      badge: 'PAY DUE',
      inspector: `Bay ${bay.id} (${bay.position}) · Pending release · Complete ₹10 payment + OTP 2`,
      tone: 'amber',
    };
  }
  return {
    badge: 'YOUR PARCEL',
    inspector: `Bay ${bay.id} (${bay.position}) · Your parcel · Sealed in transit`,
    tone: 'orange',
  };
}

function toneColor(tone: 'emerald' | 'orange' | 'amber' | 'crimson' | 'muted'): string {
  switch (tone) {
    case 'emerald':
      return OB.emerald;
    case 'orange':
      return OB.orange;
    case 'amber':
      return OB.amber;
    case 'crimson':
      return OB.crimson;
    default:
      return OB.muted;
  }
}

export function RoverCutaway({
  compartmentId = null,
  status,
  pickupState = 'not_ready',
  stale = true,
  roverId = null,
  batteryLevel = null,
  interactive = true,
  compact = false,
  stageLabel,
  orderCode,
}: RoverCutawayProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const reducedMotion = useReducedMotion();
  const [manualBay, setManualBay] = useState<1 | 2 | 3 | null>(null);
  const defaultBay: 1 | 2 | 3 =
    compartmentId === 1 || compartmentId === 2 || compartmentId === 3 ? compartmentId : 2;
  const selectedBay: 1 | 2 | 3 = manualBay ?? defaultBay;

  const unlocked = pickupState === 'open';
  const lidarActive =
    !stale && !reducedMotion && !!status && !['Completed', 'Failed'].includes(status);
  const armedPulseActive =
    !stale &&
    !reducedMotion &&
    (pickupState === 'otp_required' || pickupState === 'unlock_pending');

  const [sweepAnim] = useState(() => new Animated.Value(0));
  const [pulseAnim] = useState(() => new Animated.Value(0));
  const [openAnim] = useState(() => new Animated.Value(unlocked ? 1 : 0));

  useEffect(() => {
    if (!lidarActive) {
      sweepAnim.stopAnimation();
      sweepAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(sweepAnim, {
        toValue: 1,
        duration: 3600,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [lidarActive, sweepAnim]);

  useEffect(() => {
    if (!armedPulseActive) {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1050,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [armedPulseActive, pulseAnim]);

  useEffect(() => {
    const target = unlocked ? 1 : 0;
    if (reducedMotion) {
      openAnim.setValue(target);
      return;
    }
    Animated.spring(openAnim, {
      toValue: target,
      ...SPRING_CRISP,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [unlocked, reducedMotion, openAnim]);

  const sweepRotate = sweepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const armedGlowOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.95],
  });
  const lidTranslateX = openAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 62],
  });
  const lidScaleX = openAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.24],
  });
  const lidOpacity = openAnim.interpolate({
    inputRange: [0, 0.8, 1],
    outputRange: [1, 0.35, 0],
  });

  const barColor = lightbarColor(status, pickupState);
  const orbStatus: 'fresh' | 'stale' | 'alert' | 'idle' =
    status === 'Failed' || pickupState === 'reconciliation_required'
      ? 'alert'
      : !status && !roverId
        ? 'idle'
        : stale
          ? 'stale'
          : 'fresh';

  const inspectedSpec = BAYS.find(b => b.id === selectedBay) || BAYS[1];
  const inspectedInfo = bayDetailText(inspectedSpec, compartmentId, status, pickupState);
  const batterySegments =
    batteryLevel == null
      ? 0
      : batteryLevel >= 75
        ? 4
        : batteryLevel >= 50
          ? 3
          : batteryLevel >= 25
            ? 2
            : 1;

  const selectBay = (id: 1 | 2 | 3) => {
    if (!interactive) return;
    hapticTick();
    setManualBay(id);
  };

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {/* Top Instrument Header */}
      <View style={styles.hudRow}>
        <View style={styles.hudLeft}>
          <TelemetryOrb
            status={orbStatus}
            size={24}
            accentColor={unlocked ? OB.emerald : OB.orange}
          />
          <View style={{minWidth: 0, flexShrink: 1}}>
            <T numberOfLines={1} style={styles.hudTitle}>
              {stageLabel || (roverId ? 'ROVER ' + shortId(roverId) : 'HX-03 STUDIO CHASSIS')}
            </T>
            <T numberOfLines={1} style={styles.hudSub}>
              {orbStatus === 'fresh'
                ? 'TELEMETRY FRESH · <15S'
                : orbStatus === 'alert'
                  ? 'INTERLOCK HOLD · REVIEW'
                  : orbStatus === 'idle'
                    ? 'GATE 2 HUB · 3-BAY CARGO'
                    : 'TELEMETRY STALE · STANDBY'}
            </T>
          </View>
        </View>

        <View style={styles.hudRight}>
          {orderCode ? (
            <View style={styles.codeChip}>
              <T style={styles.codeText}>{orderCode}</T>
            </View>
          ) : null}
          <View style={styles.batteryChip}>
            <View style={styles.batteryBars}>
              {[1, 2, 3, 4].map(seg => (
                <View
                  key={seg}
                  style={[
                    styles.batteryBar,
                    {
                      backgroundColor:
                        seg <= batterySegments
                          ? batteryLevel != null && batteryLevel <= 20
                            ? OB.crimson
                            : OB.emerald
                          : '#262C36',
                    },
                  ]}
                />
              ))}
            </View>
            <T style={styles.batteryText}>
              {batteryLevel != null ? `${batteryLevel}%` : '--%'}
            </T>
          </View>
        </View>
      </View>

      {/* Main Cutaway Stage */}
      <View style={styles.stageOuter}>
        <View style={[styles.stage, compact && styles.stageCompact]}>
        <Svg
          viewBox="0 0 340 246"
          width="100%"
          height="100%"
          accessibilityLabel="3-bay autonomous HostelXpress rover cutaway diagram"
        >
          <Defs>
            <RadialGradient id={`spot-${uid}`} cx="50%" cy="46%" r="52%">
              <Stop offset="0%" stopColor={barColor} stopOpacity="0.16" />
              <Stop offset="55%" stopColor="#1A202B" stopOpacity="0.12" />
              <Stop offset="100%" stopColor={OB.bg} stopOpacity="0" />
            </RadialGradient>
            <LinearGradient id={`chassis-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#1B2029" />
              <Stop offset="48%" stopColor="#12151C" />
              <Stop offset="100%" stopColor="#0C0F14" />
            </LinearGradient>
            <LinearGradient id={`shellRim-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#3E4756" />
              <Stop offset="50%" stopColor="#252B36" />
              <Stop offset="100%" stopColor="#1B202A" />
            </LinearGradient>
          </Defs>

          {/* Architectural CAD grid */}
          <G stroke="#171C24" strokeWidth="0.8">
            <Line x1="20" y1="40" x2="320" y2="40" />
            <Line x1="20" y1="90" x2="320" y2="90" />
            <Line x1="20" y1="140" x2="320" y2="140" />
            <Line x1="20" y1="190" x2="320" y2="190" />
            <Line x1="60" y1="14" x2="60" y2="232" />
            <Line x1="170" y1="14" x2="170" y2="232" />
            <Line x1="280" y1="14" x2="280" y2="232" />
          </G>

          {/* Corner engineering ticks */}
          <G stroke="#2A3240" strokeWidth="1.2">
            <Path d="M 14 22 L 14 14 L 22 14" fill="none" />
            <Path d="M 326 22 L 326 14 L 318 14" fill="none" />
            <Path d="M 14 224 L 14 232 L 22 232" fill="none" />
            <Path d="M 326 224 L 326 232 L 318 232" fill="none" />
          </G>

          {/* Ambient studio halo */}
          <Rect x="0" y="0" width="340" height="246" fill={`url(#spot-${uid})`} />

          {/* Ground contact shadow */}
          <Ellipse cx="170" cy="231" rx="108" ry="8" fill="#040507" opacity="0.85" />

          {/* Wheel & rocker-bogie drive base */}
          <G>
            <Rect x="64" y="198" width="24" height="30" rx="8" fill="#0B0E12" stroke="#2B3340" strokeWidth="1.4" />
            <Rect x="252" y="198" width="24" height="30" rx="8" fill="#0B0E12" stroke="#2B3340" strokeWidth="1.4" />
            <G stroke="#1E242E" strokeWidth="1.2">
              <Line x1="68" y1="206" x2="84" y2="206" />
              <Line x1="68" y1="213" x2="84" y2="213" />
              <Line x1="68" y1="220" x2="84" y2="220" />
              <Line x1="256" y1="206" x2="272" y2="206" />
              <Line x1="256" y1="213" x2="272" y2="213" />
              <Line x1="256" y1="220" x2="272" y2="220" />
            </G>
            <Path
              d="M 88 210 L 116 218 L 224 218 L 252 210"
              fill="none"
              stroke="#2D3544"
              strokeWidth="2"
            />
          </G>

          {/* Lidar sensor mast & turret */}
          <G>
            <Path d="M 156 46 L 160 36 L 180 36 L 184 46 Z" fill="#161B23" stroke="#2E3644" strokeWidth="1.2" />
            <Rect x="154" y="21" width="32" height="16" rx="7" fill="#11151C" stroke="#394353" strokeWidth="1.3" />
            <Rect x="158" y="26" width="24" height="5" rx="2.5" fill="#07090C" />
            <Rect
              x="162"
              y="27.5"
              width="16"
              height="2"
              rx="1"
              fill={lidarActive ? OB.orange : '#394250'}
            />
            <Circle
              cx="170"
              cy="28"
              r="22"
              fill="none"
              stroke={lidarActive ? OB.orange : '#232934'}
              strokeOpacity={lidarActive ? 0.3 : 0.45}
              strokeWidth="1"
              strokeDasharray="3 4"
            />
          </G>

          {/* Main chamfered rover chassis */}
          <Path
            d="M 96 46 L 244 46 L 260 62 L 260 202 L 246 214 L 94 214 L 80 202 L 80 62 Z"
            fill={`url(#chassis-${uid})`}
            stroke={`url(#shellRim-${uid})`}
            strokeWidth="1.6"
          />

          {/* Side wireframe structural ribs */}
          <Path d="M 80 76 L 92 76 L 92 198 L 80 198" fill="none" stroke="#242A35" strokeWidth="1" />
          <Path d="M 260 76 L 248 76 L 248 198 L 260 198" fill="none" stroke="#242A35" strokeWidth="1" />

          {/* Top brow status lightbar */}
          <Rect x="104" y="55" width="132" height="5" rx="2.5" fill="#090B0E" />
          <Rect x="106" y="56" width="128" height="3" rx="1.5" fill={barColor} />
          <Circle cx="94" cy="57.5" r="3" fill="#0B0E12" stroke="#363F4E" strokeWidth="1" />
          <Circle cx="246" cy="57.5" r="3" fill="#0B0E12" stroke="#363F4E" strokeWidth="1" />

          {/* Recessed cargo frame housing the 3 mechanical bays */}
          <Rect
            x="96"
            y="72"
            width="148"
            height="134"
            rx="10"
            fill="#080A0D"
            stroke="#222833"
            strokeWidth="1.2"
          />

          {/* Diagonal privacy hatch lines in SVG behind private doors (zero <Pattern>) */}
          {BAYS.map((bay, idx) => {
            const y0 = 78 + idx * 43;
            const isAssigned = compartmentId === bay.id;
            const isPrivate = !!compartmentId && !isAssigned;
            if (!isPrivate) return null;
            return (
              <G key={bay.id} stroke="#1B212C" strokeWidth="1">
                <Line x1="106" y1={y0 + 34} x2="132" y2={y0 + 4} />
                <Line x1="128" y1={y0 + 34} x2="154" y2={y0 + 4} />
                <Line x1="150" y1={y0 + 34} x2="176" y2={y0 + 4} />
                <Line x1="172" y1={y0 + 34} x2="198" y2={y0 + 4} />
                <Line x1="194" y1={y0 + 34} x2="220" y2={y0 + 4} />
                <Line x1="216" y1={y0 + 34} x2="236" y2={y0 + 12} />
              </G>
            );
          })}
        </Svg>

        {/* Animated Lidar Sweep Overlay (strictly active only when !stale && !reducedMotion) */}
        {lidarActive ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.lidarSweepWrap,
              {transform: [{rotate: sweepRotate}]},
            ]}
          >
            <View style={styles.lidarSweepDot} />
          </Animated.View>
        ) : null}

        {/* Interactive 3-Bay Mechanical Hatch Layer */}
        {BAYS.map(bay => {
          const isAssigned = compartmentId === bay.id;
          const isBayOpen = unlocked && isAssigned;
          const isSelected = selectedBay === bay.id;
          const info = bayDetailText(bay, compartmentId, status, pickupState);
          const accent = toneColor(info.tone);

          return (
            <Pressable
              key={bay.id}
              accessibilityRole="button"
              accessibilityLabel={`Bay ${bay.id} ${bay.hatchLabel}, ${info.badge}`}
              accessibilityState={{selected: isSelected}}
              onPress={() => selectBay(bay.id)}
              style={[
                styles.baySlot,
                {
                  top: bay.topPct,
                  borderColor: isBayOpen
                    ? OB.emerald
                    : isAssigned
                      ? accent
                      : isSelected
                        ? '#3B4454'
                        : '#202631',
                },
              ]}
            >
              {isAssigned ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.bayInterior,
                    {opacity: openAnim},
                  ]}
                >
                  <Icon name="cube" size={14} color={OB.emerald} />
                  <T style={styles.bayInteriorText}>COLLECT PARCEL</T>
                </Animated.View>
              ) : null}

              {isAssigned && armedPulseActive ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.armedRim,
                    {opacity: armedGlowOpacity, borderColor: accent},
                  ]}
                />
              ) : null}

              <Animated.View
                pointerEvents="none"
                style={[
                  styles.bayDoor,
                  {
                    backgroundColor: isAssigned ? '#161B23' : '#0E1218D9',
                    transform: isAssigned
                      ? [{translateX: lidTranslateX}, {scaleX: lidScaleX}]
                      : undefined,
                    opacity: isAssigned ? lidOpacity : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.bayLedBar,
                    {backgroundColor: isAssigned ? accent : '#2A313E'},
                  ]}
                />
                <T
                  style={[
                    styles.bayIndex,
                    {color: isAssigned ? OB.ink : OB.muted},
                  ]}
                >
                  {bay.code}
                </T>
                <View style={styles.bayCenter}>
                  <T
                    numberOfLines={1}
                    style={[
                      styles.bayBadgeText,
                      {color: isAssigned ? accent : '#647082'},
                    ]}
                  >
                    {info.badge}
                  </T>
                </View>
                <Icon
                  name={
                    isBayOpen
                      ? 'lock-open-outline'
                      : isAssigned && status === 'Completed'
                        ? 'checkmark-circle-outline'
                        : 'lock-closed-outline'
                  }
                  size={13}
                  color={isAssigned ? accent : '#566070'}
                />
              </Animated.View>
            </Pressable>
          );
        })}
        </View>
      </View>

      {/* Bottom 1-Line Hardware Inspector + Bay Selector */}
      <View style={styles.inspectorRow}>
        <View style={styles.inspectorInfo}>
          <View
            style={[
              styles.inspectorDot,
              {backgroundColor: toneColor(inspectedInfo.tone)},
            ]}
          />
          <T numberOfLines={2} style={styles.inspectorText}>
            {inspectedInfo.inspector}
          </T>
        </View>
        {interactive ? (
          <View style={styles.bayTabs}>
            {BAYS.map(bay => {
              const sel = selectedBay === bay.id;
              const isMine = compartmentId === bay.id;
              return (
                <Pressable
                  key={bay.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Inspect Bay ${bay.id}`}
                  accessibilityState={{selected: sel}}
                  onPress={() => selectBay(bay.id)}
                  style={[
                    styles.bayTab,
                    sel && styles.bayTabSelected,
                    isMine && styles.bayTabAssigned,
                  ]}
                >
                  <T
                    style={[
                      styles.bayTabText,
                      {
                        color: isMine
                          ? unlocked
                            ? OB.emerald
                            : OB.orange
                          : sel
                            ? OB.ink
                            : OB.muted,
                      },
                    ]}
                  >
                    {bay.code}
                  </T>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: OB.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: OB.hairline,
    overflow: 'hidden',
  },
  containerCompact: {
    borderRadius: 20,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1B2029',
    backgroundColor: '#0E1116',
  },
  hudLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  hudTitle: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.9,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  hudSub: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 13,
    letterSpacing: 0.8,
    color: OB.muted,
    ...TABULAR_STYLE,
  },
  hudRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  codeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#171C24',
    borderWidth: 1,
    borderColor: OB.hairlineBright,
  },
  codeText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 14,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  batteryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#141820',
    borderWidth: 1,
    borderColor: OB.hairline,
  },
  batteryBars: {
    flexDirection: 'row',
    gap: 2,
    alignItems: 'center',
  },
  batteryBar: {
    width: 3,
    height: 9,
    borderRadius: 1,
  },
  batteryText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 14,
    color: OB.ink,
    ...TABULAR_STYLE,
  },
  stageOuter: {
    width: '100%',
    backgroundColor: OB.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    width: '100%',
    maxWidth: 387,
    aspectRatio: 340 / 246,
    alignSelf: 'center',
    backgroundColor: OB.bg,
    position: 'relative',
  },
  stageCompact: {
    maxWidth: 310,
  },
  lidarSweepWrap: {
    position: 'absolute',
    left: '50%',
    top: '11.4%',
    width: 44,
    height: 44,
    marginLeft: -22,
    marginTop: -22,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  lidarSweepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: OB.orange,
  },
  baySlot: {
    position: 'absolute',
    left: '29.8%',
    width: '40.4%',
    height: '15.2%',
    borderRadius: 7,
    borderWidth: 1.2,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  bayInterior: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: '#063B2C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  bayInteriorText: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.9,
    color: '#A7F3D0',
    ...TABULAR_STYLE,
  },
  armedRim: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    borderWidth: 1.5,
    borderRadius: 6,
  },
  bayDoor: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 7,
  },
  bayLedBar: {
    width: 3,
    height: '62%',
    borderRadius: 2,
  },
  bayIndex: {
    fontFamily: MONO_FONT,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
    ...TABULAR_STYLE,
  },
  bayCenter: {
    flex: 1,
    minWidth: 0,
  },
  bayBadgeText: {
    fontFamily: MONO_FONT,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 0.8,
    ...TABULAR_STYLE,
  },
  inspectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: '#1B2029',
    backgroundColor: '#0E1116',
  },
  inspectorInfo: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inspectorDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    flexShrink: 0,
  },
  inspectorText: {
    flex: 1,
    minWidth: 0,
    fontSize: 11,
    lineHeight: 16,
    color: '#D1D7E0',
  },
  bayTabs: {
    flexDirection: 'row',
    gap: 4,
  },
  bayTab: {
    minWidth: 32,
    minHeight: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#151921',
    borderWidth: 1,
    borderColor: OB.hairline,
    paddingHorizontal: 6,
  },
  bayTabSelected: {
    backgroundColor: '#1D232E',
    borderColor: '#414C5E',
  },
  bayTabAssigned: {
    borderColor: '#FF551F70',
  },
  bayTabText: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    lineHeight: 13,
    ...TABULAR_STYLE,
  },
});