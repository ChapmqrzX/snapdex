import React, {useEffect} from 'react';
import {Dimensions, Image, StyleSheet, Text, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Animated, {
  Easing,
  FadeInRight,
  FadeOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  Button,
  GlassPanel,
  Header,
  ProgressDots,
  SoftBackground,
} from '../../components';
import {ONBOARDING_MAP_IMAGE} from '../../data/mockData';
import {borderRadius, colors, shadows, spacing, typography} from '../../theme';
import type {OnboardingStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Rarity'>;

const {width} = Dimensions.get('window');

export function RarityScreen({navigation}: Props) {
  const bounce = useSharedValue(0);

  useEffect(() => {
    bounce.value = withRepeat(
      withTiming(1, {duration: 1800, easing: Easing.inOut(Easing.sin)}),
      -1,
      true,
    );
  }, [bounce]);

  const floatCard = useAnimatedStyle(() => ({
    transform: [
      {translateY: (bounce.value - 0.5) * 14},
      {rotate: '6deg'},
    ],
  }));

  return (
    <Animated.View
      entering={FadeInRight.duration(380)}
      exiting={FadeOutLeft.duration(280)}
      style={styles.flex}>
      <SoftBackground>
        <Header left={<Text style={styles.mapIcon}>🗺️</Text>} />
        <View style={styles.content}>
          <View style={styles.illus}>
            <View style={[styles.mapCircle, shadows.md]}>
              <Image
                source={{uri: ONBOARDING_MAP_IMAGE}}
                style={styles.mapImage}
              />
            </View>
            <Animated.View style={[styles.floatingCard, floatCard, shadows.lg]}>
              <LinearGradient
                colors={[colors.primaryContainer, colors.secondaryContainer]}
                style={styles.floatingInner}>
                <Text style={styles.star}>⭐</Text>
              </LinearGradient>
            </Animated.View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>📍 Uncharted Territory</Text>
            </View>
          </View>

          <GlassPanel style={styles.copy}>
            <Text style={styles.title}>
              Be the First to Snap in New Areas to Get Legendary Cards!
            </Text>
            <Text style={styles.body}>
              Discover uncharted territories and capture unique moments. The
              world is your canvas, and rare rewards await those who explore
              first.
            </Text>
          </GlassPanel>
        </View>

        <View style={styles.footer}>
          <ProgressDots activeIndex={2} />
          <Button title="Next  →" onPress={() => navigation.navigate('Paywall')} />
        </View>
      </SoftBackground>
    </Animated.View>
  );
}

const size = Math.min(width * 0.78, 320);

const styles = StyleSheet.create({
  flex: {flex: 1},
  mapIcon: {fontSize: 28},
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.lg,
  },
  illus: {
    width: size,
    height: size,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapCircle: {
    width: size * 0.88,
    height: size * 0.88,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    backgroundColor: colors.surfaceLowest,
  },
  mapImage: {width: '100%', height: '100%'},
  floatingCard: {
    position: 'absolute',
    width: 96,
    height: 132,
    borderRadius: borderRadius.md,
    padding: 6,
    backgroundColor: colors.surfaceLowest,
  },
  floatingInner: {
    flex: 1,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: {fontSize: 36},
  chip: {
    position: 'absolute',
    bottom: 8,
    right: 0,
    backgroundColor: colors.glass,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(224,191,189,0.4)',
  },
  chipText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  copy: {width: '100%'},
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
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
  },
});

export default RarityScreen;
