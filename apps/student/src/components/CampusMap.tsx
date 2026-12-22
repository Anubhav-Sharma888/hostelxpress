import React from 'react';
import {Image, Platform, StyleSheet, View, ViewStyle} from 'react-native';
import {Bot, OrderStatus, Session} from '../api';
import {hostelName} from '../campus';
import {COLORS as C, FLOW, freshRoverPosition} from '../model';
import {Icon, T} from '../ui';

const DIORAMA_DAY = require('../../assets/rover-studio/campus-map-daylight.png');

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
      backdropFilter: 'blur(18px) saturate(160%)',
      WebkitBackdropFilter: 'blur(18px) saturate(160%)',
      boxShadow: '0 8px 24px rgba(20, 23, 28, 0.12)',
    } as unknown as ViewStyle)
  : {
      shadowColor: '#14171C',
      shadowOpacity: 0.12,
      shadowRadius: 12,
      shadowOffset: {width: 0, height: 4},
      elevation: 4,
    };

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

  return (
    <View style={[styles.outer, fullBleed && styles.outerBleed]}>
      <View style={[styles.mapBox, fullBleed && styles.mapBoxBleed]}>
        <Image source={DIORAMA_DAY} style={styles.img} resizeMode="cover" />

        {/* Subtle sunlit top/bottom edge feather for seamless glass layering */}
        <View style={styles.topScrim} />
        <View style={styles.bottomScrim} />

        {/* Floating frosted-glass GATE 2 marker */}
        <View style={[styles.marker, styles.gateMarker, WEB_GLASS]}>
          <View style={[styles.markerDot, {backgroundColor: C.orange}]} />
          <T style={styles.markerTxt}>GATE 2</T>
        </View>

        {/* Floating frosted-glass destination hostel marker */}
        <View style={[styles.marker, styles.hostelMarker, WEB_GLASS]}>
          <View style={[styles.markerDot, {backgroundColor: C.teal}]} />
          <T style={styles.markerTxt} numberOfLines={1}>
            {hostelName(hostel).replace(' Hostel', '')}
          </T>
        </View>

        {/* Honest rover / stage chip */}
        <View style={[styles.statusChip, WEB_GLASS]}>
          <View style={[styles.markerDot, {backgroundColor: stale ? C.muted : C.teal}]} />
          <T style={styles.statusChipTxt}>
            {rover ? `${rover} · ` : ''}
            {typeof battery === 'number' ? `${battery}% · ` : ''}
            {gps ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}` : 'Stage-based map'}
          </T>
        </View>

        {/* Whisper-clean horizontal glowing timeline ribbon (Concept A Phone 2!) */}
        <View style={[styles.ribbon, WEB_GLASS]}>
          <View style={styles.ribbonTrack}>
            {['Pending', 'Loaded', 'Transit', 'Arrived'].map((s, i) => {
              const reached = stageIdx >= i;
              const current = stageIdx === i;
              return (
                <React.Fragment key={s}>
                  <View
                    style={[
                      styles.ribbonNode,
                      reached && styles.ribbonNodeDone,
                      current && styles.ribbonNodeCurrent,
                    ]}
                  />
                  {i < 3 ? (
                    <View
                      style={[
                        styles.ribbonLine,
                        stageIdx > i && styles.ribbonLineDone,
                      ]}
                    />
                  ) : null}
                </React.Fragment>
              );
            })}
          </View>
          <View style={styles.ribbonLabels}>
            <T style={[styles.ribbonLbl, stageIdx >= 0 && styles.ribbonLblActive]}>Booked</T>
            <T style={[styles.ribbonLbl, stageIdx >= 1 && styles.ribbonLblActive]}>Loaded</T>
            <T style={[styles.ribbonLbl, stageIdx >= 2 && styles.ribbonLblActive]}>En route</T>
            <T style={[styles.ribbonLbl, stageIdx >= 3 && styles.ribbonLblActive]}>Arrived</T>
          </View>
        </View>
      </View>

      {/* Mandatory illustrative & GPS honesty caption */}
      <View style={styles.disclaimerRow}>
        <Icon name="information-circle-outline" size={14} color={C.muted} />
        <T style={styles.disclaimerTxt}>
          Stage indicator reflects order status, not live turn-by-turn satellite routing.{' '}
          {gps ? `Fresh GPS fix recorded.` : 'A fresh rover GPS fix is unavailable.'}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    gap: 8,
  },
  outerBleed: {
    gap: 8,
  },
  mapBox: {
    width: '100%',
    height: 310,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#DDE4DF',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  mapBoxBleed: {
    height: 360,
    borderRadius: 0,
    borderWidth: 0,
  },
  img: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 82,
    backgroundColor: 'rgba(236, 238, 240, 0.35)',
  },
  bottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 92,
    backgroundColor: 'rgba(236, 238, 240, 0.38)',
  },
  marker: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFFE8',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  gateMarker: {
    left: 18,
    top: 98,
  },
  hostelMarker: {
    right: 18,
    top: 132,
    maxWidth: 190,
  },
  markerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  markerTxt: {
    fontFamily: 'DMSansBold',
    fontSize: 11.5,
    color: C.ink,
    letterSpacing: 0.2,
  },
  statusChip: {
    position: 'absolute',
    bottom: 78,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFFE0',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  statusChipTxt: {
    fontFamily: 'DMSansSemiBold',
    fontSize: 11,
    color: C.ink,
  },
  ribbon: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 11,
    backgroundColor: '#FFFFFFE6',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    gap: 6,
  },
  ribbonTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ribbonNode: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CFD5DC',
  },
  ribbonNodeDone: {
    backgroundColor: C.teal,
  },
  ribbonNodeCurrent: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: C.orange,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  ribbonLine: {
    flex: 1,
    height: 3,
    marginHorizontal: 4,
    borderRadius: 2,
    backgroundColor: '#D8DCE2',
  },
  ribbonLineDone: {
    backgroundColor: C.teal,
  },
  ribbonLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ribbonLbl: {
    fontFamily: 'DMSansMedium',
    fontSize: 10.5,
    color: C.muted,
  },
  ribbonLblActive: {
    fontFamily: 'DMSansBold',
    color: C.ink,
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: 16,
  },
  disclaimerTxt: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 16,
    color: C.muted,
  },
});
