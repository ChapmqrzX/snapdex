import React, {useEffect} from 'react';
import {Dimensions, StyleSheet, Text, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Animated, {
  FadeInRight,
  FadeOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Button, GlassPanel, Header, ProgressDots} from '../../components';
import {SoftBackground} from '../../components/SoftBackground';
import {borderRadius, colors, spacing, typography} from '../../theme';
import type {OnboardingStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Hook'>;

const {width} = Dimensions.get('window');

export function HookScreen({navigation}: Props) {
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.value = withRepeat(
      withTiming(1, {duration: 2200, easing: Easing.inOut(Easing.sin)}),
      -1,
      true,
    );
  }, [floatY]);

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{translateY: (floatY.value - 0.5) * 16}, {rotate: `${floatY.value * 6 - 3}deg`}],
  }));

  return (
    <Animated.View
      entering={FadeInRight.duration(380)}
      exiting={FadeOutLeft.duration(280)}
      style={styles.flex}>
      <SoftBackground>
        <Header left={<Text style={styles.mapIcon}>🗺️</Text>} />
        <View style={styles.content}>
          <View style={styles.heroWrap}>
            <View style={styles.glow} />
            <Animated.View style={[styles.phone, floatStyle]}>
              <LinearGradient
                colors={[colors.secondaryContainer, colors.secondaryFixedDim]}
                style={styles.phoneFace}>
                <View style={styles.landmark}>
                  <Text style={styles.landmarkEmoji}>✨</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </View>

          <GlassPanel style={styles.copyPanel}>
            <Text style={styles.title}>Explore & Capture Your World!</Text>
            <Text style={styles.body}>
              Discover hidden gems, snap beautiful moments, and share your
              adventures with a community of explorers.
            </Text>
          </GlassPanel>
        </View>

        <View style={styles.footer}>
          <ProgressDots activeIndex={0} />
          <Button
            title="Next  →"
            onPress={() => navigation.navigate('Mechanic')}
            style={styles.cta}
          />
        </View>
      </SoftBackground>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  mapIcon: {fontSize: 28},
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroWrap: {
    width: Math.min(width * 0.72, 320),
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(121, 243, 234, 0.25)',
  },
  phone: {
    width: '42%',
    aspectRatio: 1 / 2,
    borderRadius: 18,
    padding: 4,
    backgroundColor: colors.surfaceLowest,
  },
  phoneFace: {
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landmark: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.tertiaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landmarkEmoji: {fontSize: 28},
  copyPanel: {
    width: '100%',
    maxWidth: 420,
  },
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.extrabold,
    color: colors.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
    lineHeight: typography.size.xxl * typography.lineHeight.tight,
  },
  body: {
    fontSize: typography.size.md,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: typography.size.md * typography.lineHeight.relaxed,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  cta: {maxWidth: 280, alignSelf: 'center'},
});

export default HookScreen;
