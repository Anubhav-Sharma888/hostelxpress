import React from 'react';
import {StyleSheet, View} from 'react-native';
import {OrderStatus} from '../../api';
import {COCKPIT, TABULAR_STYLE} from '../../motion';
import {Mono, T} from '../../ui';

export const PICKUP_STAGE_LABELS = ['Pay', 'OTP 2', 'Collect', 'Done'] as const;
const PICKUP_STAGE_SUBTITLES = ['Payment', 'Verify', 'Bay open', 'Closed'] as const;

export type PickupStageRailProps = {
  pickupStage: number;
  orderStatus: OrderStatus;
};

export function PickupStageRail({pickupStage, orderStatus}: PickupStageRailProps) {
  return (
    <View style={styles.pickupRail}>
      {PICKUP_STAGE_LABELS.map((label, index) => {
        const activeStep = pickupStage === index && orderStatus !== 'Failed';
        const doneStep = pickupStage > index && orderStatus !== 'Failed';
        return (
          <View
            key={label}
            style={[
              styles.pickupStep,
              activeStep && styles.pickupStepActive,
              doneStep && styles.pickupStepDone,
            ]}
          >
            <Mono
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[
                styles.pickupStepTitle,
                {
                  color: activeStep
                    ? COCKPIT.ink
                    : doneStep
                      ? COCKPIT.emerald
                      : COCKPIT.muted,
                },
              ]}
            >
              {index + 1}. {label}
            </Mono>
            <T numberOfLines={1} style={styles.pickupStepSub}>
              {PICKUP_STAGE_SUBTITLES[index]}
            </T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pickupRail: {
    backgroundColor: COCKPIT.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    padding: 4,
    flexDirection: 'row',
    gap: 4,
  },
  pickupStep: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    paddingHorizontal: 3,
    borderRadius: 11,
    alignItems: 'center',
    gap: 2,
  },
  pickupStepActive: {
    backgroundColor: COCKPIT.surfaceRaised,
    borderWidth: 1,
    borderColor: '#EA4E2470',
  },
  pickupStepDone: {
    backgroundColor: '#DDF7EC',
  },
  pickupStepTitle: {
    fontFamily: 'IBMPlexMonoBold',
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
    width: '100%',
    ...TABULAR_STYLE,
  },
  pickupStepSub: {
    fontSize: 9.5,
    lineHeight: 13,
    color: COCKPIT.muted,
    textAlign: 'center',
  },
});
