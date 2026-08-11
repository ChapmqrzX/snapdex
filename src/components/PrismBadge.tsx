import React from 'react';
import {StyleSheet, Text, View, ViewStyle, StyleProp} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {Pressable} from 'react-native-gesture-handler';
import {
  animation,
  borderRadius,
  colors,
  spacing,
  typography,
} from '../theme';

interface PrismBadgeProps {
  amount: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function PrismBadge({amount, onPress, style}: PrismBadgeProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        onPressIn={() => {
          if (onPress) {
            scale.value = withSpring(animation.pressScale, animation.spring);
          }
        }}
        onPressOut={() => {
          scale.value = withSpring(1, animation.spring);
        }}>
        <View style={styles.badge}>
          <Text style={styles.gem}>💎</Text>
          <Text style={styles.amount}>{amount.toLocaleString()}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,107,107,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    gap: spacing.xs,
  },
  gem: {fontSize: 14},
  amount: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
  },
});

export default PrismBadge;
