import React, {useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  applyStreakAmount,
  canClaimDailyReward,
  dailyRewardForDate,
  nextLoginStreak,
  nextStreakMilestone,
  streakMultiplier,
} from '../data/dailyReward';
import {useAppStore} from '../store/useAppStore';
import {borderRadius, colors, shadows, spacing, typography} from '../theme';

export function DailyRewardModal() {
  const insets = useSafeAreaInsets();
  const isLoggedIn = useAppStore(s => s.isLoggedIn);
  const claimedDay = useAppStore(s => s.dailyRewardClaimedDay);
  const loginStreak = useAppStore(s => s.loginStreak);
  const claimDailyReward = useAppStore(s => s.claimDailyReward);
  const [claiming, setClaiming] = useState(false);

  const today = dailyRewardForDate();
  const visible = isLoggedIn && canClaimDailyReward(claimedDay);

  const previewStreak = useMemo(
    () => nextLoginStreak(loginStreak, claimedDay, today.day),
    [loginStreak, claimedDay, today.day],
  );
  const previewAmount = applyStreakAmount(today.amount, previewStreak);
  const mult = streakMultiplier(previewStreak);
  const nextMilestone = nextStreakMilestone(previewStreak);

  if (!visible) {
    return null;
  }

  const emoji = today.kind === 'prisms' ? '💎' : '⭐';

  const onClaim = () => {
    if (claiming) {
      return;
    }
    setClaiming(true);
    try {
      const result = claimDailyReward();
      if (!result.ok) {
        Alert.alert('SnapDex', result.message || 'Ödül alınamadı.');
        return;
      }
      Alert.alert('SnapDex', result.message);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible
      statusBarTranslucent
      onRequestClose={onClaim}>
      <View style={[styles.backdrop, {paddingBottom: insets.bottom + 24}]}>
        <View style={[styles.card, shadows.lg]}>
          <Text style={styles.emoji}>{emoji}</Text>
          <Text style={styles.title}>{today.title}</Text>
          <Text style={styles.body}>
            {today.kind === 'prisms'
              ? `+${previewAmount} 💎`
              : `+${previewAmount} XP`}
            {mult > 1 ? ` (×${mult})` : ''}
          </Text>
          <Text style={styles.streak}>
            🔥 Streak: {previewStreak} gün
            {nextMilestone
              ? ` · sonraki bonus: ${nextMilestone}. gün`
              : ' · max bonus aktif'}
          </Text>
          <Text style={styles.hint}>
            Her gün Topla’ya bas. 3 / 7 / 14 günde ödül artar; bir gün kaçırırsan
            streak sıfırlanır. Pazar: Prisms!
          </Text>
          <Pressable
            onPress={onClaim}
            disabled={claiming}
            hitSlop={8}
            android_ripple={{color: 'rgba(255,255,255,0.25)'}}
            style={({pressed}) => [
              styles.cta,
              pressed && styles.ctaPressed,
              claiming && styles.ctaDisabled,
            ]}>
            {claiming ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.ctaText}>Topla</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  emoji: {fontSize: 48, marginBottom: spacing.sm},
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.extrabold,
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    marginTop: spacing.sm,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
    textAlign: 'center',
  },
  streak: {
    marginTop: spacing.sm,
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.text,
    textAlign: 'center',
  },
  hint: {
    marginTop: spacing.md,
    fontSize: typography.size.sm,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  cta: {
    marginTop: spacing.xl,
    alignSelf: 'stretch',
    backgroundColor: colors.primaryContainer,
    borderRadius: borderRadius.full,
    paddingVertical: 16,
    alignItems: 'center',
    minHeight: 52,
    justifyContent: 'center',
    ...shadows.button,
  },
  ctaPressed: {opacity: 0.9},
  ctaDisabled: {opacity: 0.7},
  ctaText: {
    color: colors.onPrimary,
    fontSize: typography.size.md,
    fontWeight: typography.weight.extrabold,
  },
});

export default DailyRewardModal;
