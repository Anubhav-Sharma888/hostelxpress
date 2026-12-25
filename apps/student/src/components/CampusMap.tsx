import React from 'react';
import {Image, Platform, StyleSheet, View, ViewStyle} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {Bot, OrderStatus, Session} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, FLOW, freshRoverPosition, HM} from '../model';
import {Icon, T} from '../ui';

const KINETIC_MAP = require('../../assets/horizon-monolith/campus-map-kinetic.jpg');

export type CampusMapProps = {
  status?: OrderStatus;
  hostel?: string;
  rover?: string | null;
  bot?: Bot | null;
  stale?: boolean;
  now?: number;
  sessionMode?: Session['mode'];
  fullBleed?: boolean;
};

const WEB_GLASS: ViewStyle = Platform.OS === 'web'
  ? ({
      backdropFilter: 'blur(18px) saturate(150%)',
      WebkitBackdropFilter: 'blur(18px) saturate(150%)',
      boxShadow: '0 8px 24px rgba(11, 12, 14, 0.16)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#0B0C0E',
      shadowOpacity: 0.16,
      shadowRadius: 12,
      shadowOffset: {width: 0, height: 4},
      elevation: 4,
    };

function roverStageAnchor(status: OrderStatus): {svgX: number; svgY: number; pinStyle: ViewStyle} {
  switch (status) {
    case 'Pending':
      return {
        svgX: 88,
        svgY: 310,
        pinStyle: {bottom: 132, left: 18},
      };
    case 'Loaded':
      return {
        svgX: 146,
        svgY: 262,
        pinStyle: {top: '55%', left: '26%'},
      };
    case 'Arrived':
    case 'Paid':
    case 'Completed':
      return {
        svgX: 298,
        svgY: 78,
        pinStyle: {top: 100, right: 16},
      };
    case 'Transit':
    case 'Failed':
    default:
      return {
        svgX: 194,
        svgY: 194,
        pinStyle: {top: '41%', alignSelf: 'center'},
      };
  }
}

export function CampusMap({
  status = 'Transit',
  hostel = 'APJ Abdul Kalam Hostel',
  rover,
  bot = null,
  stale = false,
  now,
  sessionMode = 'demo',
  fullBleed = false,
}: CampusMapProps) {
  const stageIdx = Math.max(0, FLOW.indexOf(status));
  const gps = sessionMode === 'real' && now !== undefined ? freshRoverPosition(bot, now) : null;
  const battery = bot?.battery_level;
  const destShort = hostelName(hostel).replace(' Hostel', '').toUpperCase();
  const anchor = roverStageAnchor(status);

  return (
    <View style={[styles.outer, fullBleed && styles.outerBleed]}>
      <View style={[styles.mapBox, fullBleed && styles.mapBoxBleed]}>
        <Image source={KINETIC_MAP} style={styles.img} resizeMode="cover" />

        {/* Editable Signal Vermilion route line overlaid on the campus boulevard */}
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 390 420"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Path
            d="M 88 310 L 146 262 L 182 212 L 214 166 L 254 116 L 298 78"
            stroke={HM.vermilion}
            strokeOpacity={0.28}
            strokeWidth={11}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d="M 88 310 L 146 262 L 182 212 L 214 166 L 254 116 L 298 78"
            stroke={HM.vermilion}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Circle cx={88} cy={310} r={7} fill={HM.vermilion} stroke="#FFFFFF" strokeWidth={2.5} />
          <Circle cx={298} cy={78} r={7.5} fill={HM.vermilion} stroke="#FFFFFF" strokeWidth={2.5} />
          <Circle cx={anchor.svgX} cy={anchor.svgY} r={13} fill={HM.vermilion} fillOpacity={0.26} />
          <Circle cx={anchor.svgX} cy={anchor.svgY} r={6.5} fill={HM.carbon} stroke={HM.brass} strokeWidth={3} />
        </Svg>

        {/* Top pitch-carbon telemetry HUD */}
        <View style={[styles.statusChip, WEB_GLASS]}>
          <View style={[styles.markerDot, {backgroundColor: stale ? '#E5A93C' : HM.voltJade}]} />
          <T style={styles.statusChipTxt} numberOfLines={1}>
            {rover ? `${rover} · ` : 'HX-01 · '}
            {typeof battery === 'number' ? `${battery}% · ` : ''}
            {gps ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : stale ? 'STALE >15S' : 'LIVE STAGE'}
          </T>
        </View>

        {/* Numbered Waypoint Pins */}
        <View style={[styles.pin, styles.pinGate, WEB_GLASS]}>
          <View style={[styles.pinIdx, {backgroundColor: HM.vermilion}]}>
            <T style={styles.pinIdxTxt}>01</T>
          </View>
          <T style={styles.pinTxt}>GATE 2</T>
        </View>

        <View style={[styles.pin, anchor.pinStyle, WEB_GLASS]}>
          <View style={[styles.pinIdx, {backgroundColor: HM.brass}]}>
            <T style={[styles.pinIdxTxt, {color: HM.carbon}]}>02</T>
          </View>
          <T style={styles.pinTxt}>{rover || 'HX-01'}</T>
        </View>

        <View style={[styles.pin, styles.pinHostel, WEB_GLASS]}>
          <View style={[styles.pinIdx, {backgroundColor: HM.voltJade}]}>
            <T style={[styles.pinIdxTxt, {color: HM.carbon}]}>03</T>
          </View>
          <T style={styles.pinTxt} numberOfLines={1}>{destShort}</T>
        </View>

        {/* Bottom Stage Progress Ribbon */}
        <View style={[styles.ribbon, WEB_GLASS]}>
          <View style={styles.ribbonTrack}>
            {[0, 1, 2, 3].map(idx => {
              const done = stageIdx >= idx;
              const current = stageIdx === idx || (idx === 3 && stageIdx > 3);
              return (
                <React.Fragment key={idx}>
                  <View style={[styles.ribbonNode, done && styles.ribbonNodeDone, current && styles.ribbonNodeCurrent]} />
                  {idx < 3 ? <View style={[styles.ribbonLine, stageIdx > idx && styles.ribbonLineDone]} /> : null}
                </React.Fragment>
              );
            })}
          </View>
          <View style={styles.ribbonLabels}>
            <T style={[styles.ribbonLbl, stageIdx >= 0 && styles.ribbonLblActive]}>01 GATE 2</T>
            <T style={[styles.ribbonLbl, stageIdx >= 1 && styles.ribbonLblActive]}>02 LOADED</T>
            <T style={[styles.ribbonLbl, stageIdx >= 2 && styles.ribbonLblActive]}>03 EN ROUTE</T>
            <T style={[styles.ribbonLbl, stageIdx >= 3 && styles.ribbonLblActive]}>04 ARRIVED</T>
          </View>
        </View>
      </View>

      {/* Mandatory illustrative & GPS honesty caption */}
      <View style={styles.disclaimerRow}>
        <Icon name="information-circle-outline" size={14} color={C.muted} />
        <T style={styles.disclaimerTxt}>
          Stage-based campus map reflects order status, not turn-by-turn satellite routing.{' '}
          {gps ? 'Fresh GPS fix recorded.' : 'A fresh rover GPS fix is unavailable.'}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {gap: 8},
  outerBleed: {gap: 8},
  mapBox: {
    width: '100%',
    height: 368,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: HM.bone,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    position: 'relative',
  },
  mapBoxBleed: {
    height: 392,
    borderRadius: 30,
  },
  img: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  statusChip: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#0B0C0EEB',
    borderWidth: 1,
    borderColor: '#FFFFFF28',
    maxWidth: '90%',
  },
  markerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusChipTxt: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 10,
    letterSpacing: 0.7,
    color: HM.bone,
  },
  pin: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 10,
    borderRadius: 999,
    backgroundColor: '#0B0C0EF0',
    borderWidth: 1.5,
    borderColor: '#FFFFFFD8',
  },
  pinGate: {
    bottom: 92,
    left: 18,
  },
  pinHostel: {
    top: 56,
    right: 16,
    maxWidth: 170,
  },
  pinIdx: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinIdxTxt: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 9.5,
    color: '#FFFFFF',
  },
  pinTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 10,
    letterSpacing: 0.5,
    color: HM.bone,
    flexShrink: 1,
  },
  ribbon: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#0B0C0EEB',
    borderWidth: 1,
    borderColor: '#FFFFFF24',
    gap: 7,
  },
  ribbonTrack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ribbonNode: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#3A3E46',
  },
  ribbonNodeDone: {
    backgroundColor: HM.vermilion,
  },
  ribbonNodeCurrent: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: HM.vermilion,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  ribbonLine: {
    flex: 1,
    height: 2.5,
    backgroundColor: '#3A3E46',
  },
  ribbonLineDone: {
    backgroundColor: HM.vermilion,
  },
  ribbonLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  ribbonLbl: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 9,
    letterSpacing: 0.4,
    color: '#94A3B8',
  },
  ribbonLblActive: {
    color: HM.bone,
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: 4,
  },
  disclaimerTxt: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    color: C.muted,
  },
});
