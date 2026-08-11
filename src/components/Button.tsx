import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
  TextStyle,
  StyleProp,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  animation,
  buttonMetrics,
  colors,
  shadows,
  spacing,
} from '../theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'upgrade';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  fullWidth?: boolean;
  trailing?: React.ReactNode;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  fullWidth = true,
  trailing,
}: ButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const bg =
    variant === 'primary'
      ? colors.primaryContainer
      : variant === 'secondary'
        ? colors.secondary
        : variant === 'upgrade'
          ? undefined
          : 'transparent';

  const pressSpring = {damping: 15, stiffness: 280, mass: 0.5};

  return (
    <Animated.View
      style={[
        fullWidth && styles.fullWidth,
        animatedStyle,
        disabled && styles.disabled,
        style,
      ]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(animation.pressScale, pressSpring);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, pressSpring);
        }}
        disabled={disabled || loading}
        style={({pressed}) => [styles.pressable, pressed && styles.pressed]}
        hitSlop={8}
        android_ripple={{color: 'rgba(255,255,255,0.2)'}}>
        <View
          style={[
            styles.base,
            variant === 'ghost' && styles.ghost,
            variant === 'upgrade' && styles.upgrade,
            variant !== 'ghost' &&
              variant !== 'upgrade' && {backgroundColor: bg},
            variant !== 'ghost' && shadows.button,
          ]}>
          {loading ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <View style={styles.row}>
              <Text
                style={[
                  styles.label,
                  variant === 'ghost' && styles.ghostLabel,
                  variant === 'upgrade' && styles.upgradeLabel,
                  textStyle,
                ]}>
                {title}
              </Text>
              {trailing}
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullWidth: {width: '100%'},
  pressable: {width: '100%'},
  pressed: {opacity: 0.92},
  base: {
    height: buttonMetrics.height,
    borderRadius: buttonMetrics.borderRadius,
    paddingHorizontal: buttonMetrics.paddingHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  label: {
    color: colors.onPrimary,
    fontSize: buttonMetrics.fontSize,
    fontWeight: buttonMetrics.fontWeight,
    letterSpacing: buttonMetrics.letterSpacing,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  ghostLabel: {
    color: colors.textSecondary,
  },
  upgrade: {
    backgroundColor: colors.primaryContainer,
  },
  upgradeLabel: {
    color: colors.onPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  disabled: {opacity: 0.5},
});

export default Button;
