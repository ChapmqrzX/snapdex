import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {borderRadius, colors, spacing, typography} from '../theme';

interface ProgressBarProps {
  progress: number;
  label?: string;
  rightLabel?: string;
  height?: number;
}

export function ProgressBar({
  progress,
  label,
  rightLabel,
  height = 14,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <View style={styles.wrap}>
      {(label || rightLabel) && (
        <View style={styles.labels}>
          {label ? <Text style={styles.label}>{label}</Text> : <View />}
          {rightLabel ? (
            <Text style={styles.rightLabel}>{rightLabel}</Text>
          ) : null}
        </View>
      )}
      <View style={[styles.track, {height, borderRadius: height}]}>
        <LinearGradient
          colors={[...colors.gradients.progress]}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
          style={{
            width: `${clamped * 100}%`,
            height,
            borderRadius: height,
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {width: '100%'},
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
  },
  rightLabel: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  track: {
    width: '100%',
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
});

export default ProgressBar;
