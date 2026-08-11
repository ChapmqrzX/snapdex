import React, {useEffect} from 'react';
import {Dimensions, StyleSheet, Text, View} from 'react-native';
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
import {Button, Header, ProgressDots, SoftBackground} from '../../components';
import {borderRadius, colors, shadows, spacing, typography} from '../../theme';
import type {OnboardingStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Mechanic'>;

const {width} = Dimensions.get('window');

export function MechanicScreen({navigation}: Props) {
  const spin = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(1, {duration: 4000, easing: Easing.inOut(Easing.sin)}),
      -1,
      true,
    );
  }, [spin]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      {perspective: 900},
      {rotateY: `${(spin.value - 0.5) * 50}deg`},
      {rotateZ: `${(spin.value - 0.5) * 8}deg`},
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
          <Text style={styles.title}>Turn Snapshots into Rare Cards!</Text>
          <Text style={styles.body}>
            Capture the world around you and watch it transform into unique,
            digital collectibles.
          </Text>

          <View style={[styles.cardFrame, shadows.md]}>
            <Animated.View style={[styles.card, cardStyle]}>
              <LinearGradient
                colors={[colors.primaryContainer, colors.secondaryContainer]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
                style={styles.cardFace}>
                <Text style={styles.cardEmoji}>🃏</Text>
                <Text style={styles.cardLabel}>RARE DROP</Text>
              </LinearGradient>
            </Animated.View>
          </View>
        </View>

        <View style={styles.footer}>
          <ProgressDots activeIndex={1} />
          <Button
            title="Continue  →"
            onPress={() => navigation.navigate('Rarity')}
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
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
  body: {
    fontSize: typography.size.md,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 360,
    marginBottom: spacing.lg,
    lineHeight: typography.size.md * typography.lineHeight.relaxed,
  },
  cardFrame: {
    width: Math.min(width * 0.7, 280),
    aspectRatio: 3 / 4,
    borderRadius: borderRadius.md,
    backgroundColor: colors.glass,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.glassBorder,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.md,
  },
  cardFace: {
    flex: 1,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.primaryContainer,
  },
  cardEmoji: {fontSize: 64, marginBottom: spacing.sm},
  cardLabel: {
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
    letterSpacing: 2,
    fontSize: typography.size.sm,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    alignItems: 'center',
  },
  cta: {maxWidth: 280, alignSelf: 'center'},
});

export default MechanicScreen;
