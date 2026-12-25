import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {COCKPIT} from '../../motion';
import {Button, Icon, Mono} from '../../ui';
import {PICKUP_STAGE_LABELS} from './PickupStageRail';

export type QaPreviewBarProps = {
  previewStage: number | null;
  expanded: boolean;
  onToggleExpanded: () => void;
  onSelectStage: (stage: number | null) => void;
};

export function QaPreviewBar({
  previewStage,
  expanded,
  onToggleExpanded,
  onSelectStage,
}: QaPreviewBarProps) {
  return (
    <View style={{gap: 8}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Toggle offline sample states"
        accessibilityState={{expanded}}
        onPress={onToggleExpanded}
        style={styles.qaBar}
      >
        <Mono style={styles.qaBarText}>QA PREVIEW · OFFLINE SAMPLE STATES</Mono>
        <Icon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={17}
          color={COCKPIT.muted}
        />
      </Pressable>
      {expanded ? (
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          <Button small variant="secondary" onPress={() => onSelectStage(null)}>
            Tracking sample
          </Button>
          {PICKUP_STAGE_LABELS.map((label, index) => (
            <Button
              key={label}
              small
              variant={previewStage === index ? 'orange' : 'secondary'}
              onPress={() => onSelectStage(index)}
              testID={'qa-pickup-' + index}
            >
              {label}
            </Button>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  qaBar: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: COCKPIT.surface,
    borderWidth: 1,
    borderColor: COCKPIT.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qaBarText: {
    fontSize: 10.5,
    lineHeight: 15,
    letterSpacing: 0.7,
    color: COCKPIT.ink,
  },
});
