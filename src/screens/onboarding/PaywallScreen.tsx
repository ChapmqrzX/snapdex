import React from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {FadeInRight, FadeOutLeft} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {GlassPanel, ProgressDots} from '../../components';
import {PaywallBody} from '../../components/PaywallModal';
import {FREE_TRIAL_PRISMS} from '../../data/mockData';
import {borderRadius, spacing} from '../../theme';
import type {OnboardingStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Paywall'>;

export function PaywallScreen({}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      entering={FadeInRight.duration(380)}
      exiting={FadeOutLeft.duration(280)}
      style={styles.flex}>
      <View style={[styles.progressWrap, {paddingTop: insets.top + spacing.md}]}>
        <GlassPanel style={styles.progressChip}>
          <ProgressDots activeIndex={3} />
        </GlassPanel>
      </View>

      <PaywallBody
        title="Power Up Your Memories!"
        subtitle={`Start free trial with ${FREE_TRIAL_PRISMS.toLocaleString()} 💎, pick a vault, or skip — you can buy anytime.`}
        showFreeTrial
        freeTrialFirst
        showSkip
        skipLabel="Not now — continue without buying"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1, backgroundColor: '#FFFFFF'},
  progressWrap: {
    alignItems: 'center',
    paddingHorizontal: spacing.screen,
    backgroundColor: '#FFFFFF',
    zIndex: 2,
  },
  progressChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
  },
});

export default PaywallScreen;
