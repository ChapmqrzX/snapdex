import React from 'react';
import {StyleSheet, View, ViewStyle, StyleProp} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {borderRadius, colors, shadows, spacing} from '../theme';

interface SoftBackgroundProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Soft lavender → white wash used across onboarding mockups */
export function SoftBackground({children, style}: SoftBackgroundProps) {
  return (
    <View style={[styles.root, style]}>
      <LinearGradient
        pointerEvents="none"
        colors={[...colors.gradients.softSky]}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.blobTurquoise} />
      <View pointerEvents="none" style={styles.blobCoral} />
      {children}
    </View>
  );
}

interface GlassPanelProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function GlassPanel({children, style}: GlassPanelProps) {
  return <View style={[styles.glass, shadows.sm, style]}>{children}</View>;
}

interface ProgressDotsProps {
  total?: number;
  activeIndex: number;
}

export function ProgressDots({total = 4, activeIndex}: ProgressDotsProps) {
  return (
    <View style={styles.dots}>
      {Array.from({length: total}).map((_, i) => (
        <View
          key={i}
          style={[styles.dot, i === activeIndex && styles.dotActive]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  blobTurquoise: {
    position: 'absolute',
    top: '18%',
    left: '-10%',
    width: 220,
    height: 220,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(121, 243, 234, 0.22)',
  },
  blobCoral: {
    position: 'absolute',
    bottom: '22%',
    right: '-12%',
    width: 260,
    height: 260,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 107, 107, 0.14)',
  },
  glass: {
    backgroundColor: colors.glass,
    borderRadius: borderRadius.md,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.glassBorder,
    padding: spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
  },
  dotActive: {
    width: 32,
    backgroundColor: colors.primaryContainer,
  },
});
