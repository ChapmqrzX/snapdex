import React from 'react';
import {Alert, Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {Button, Header, SoftBackground} from '../components';
import {useAppStore} from '../store/useAppStore';
import {borderRadius, colors, spacing, typography} from '../theme';

export function SettingsScreen() {
  const navigation = useNavigation();
  const userName = useAppStore(s => s.userName);
  const avatarUri = useAppStore(s => s.avatarUri);
  const prismBalance = useAppStore(s => s.prismBalance);
  const xpBalance = useAppStore(s => s.xpBalance);
  const cards = useAppStore(s => s.cards);
  const completeOnboarding = useAppStore(s => s.completeOnboarding);
  const resetOnboarding = useAppStore(s => s.resetOnboarding);
  const openPaywall = useAppStore(s => s.openPaywall);
  const logout = useAppStore(s => s.logout);

  const openProfile = () => {
    const parent = navigation.getParent();
    if (parent) {
      parent.navigate('Profile' as never);
    } else {
      (navigation as {navigate: (name: string) => void}).navigate('Profile');
    }
  };

  return (
    <SoftBackground>
      <Header title="Settings" subtitle="Profile & preferences" />

      <Pressable onPress={openProfile} style={styles.card}>
        <View style={styles.avatar}>
          {avatarUri ? (
            <Image source={{uri: avatarUri}} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{userName.charAt(0)}</Text>
          )}
        </View>
        <Text style={styles.name}>{userName}</Text>
        <Text style={styles.prisms}>
          💎 {prismBalance.toLocaleString()} Prisms · ⭐ {xpBalance.toLocaleString()} XP
        </Text>
        <Text style={styles.meta}>{cards.length} memories in Uncharted</Text>
        <Text style={styles.editHint}>Tap to edit profile & podium ›</Text>
      </Pressable>

      <View style={styles.section}>
        <Row label="Profile" onPress={openProfile} />
        <Row
          label="Get more Prisms"
          onPress={() => openPaywall('shop')}
        />
        <Row
          label="Replay onboarding"
          onPress={() => {
            resetOnboarding();
            Alert.alert('Onboarding reset', 'Back to the first screen.');
          }}
        />
        <Row
          label="About"
          onPress={() =>
            Alert.alert(
              'SnapDex',
              'Capture memories, collect them in Uncharted, and develop their rarity.',
            )
          }
        />
        <Row
          label="Log out"
          onPress={() => {
            Alert.alert('Log out', 'Return to the login screen?', [
              {text: 'Cancel', style: 'cancel'},
              {text: 'Log out', style: 'destructive', onPress: logout},
            ]);
          }}
        />
      </View>

      <View style={styles.footer}>
        <Button
          title="Mark onboarding complete"
          variant="secondary"
          onPress={completeOnboarding}
        />
      </View>
    </SoftBackground>
  );
}

function Row({label, onPress}: {label: string; onPress: () => void}) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.screen,
    marginTop: spacing.md,
    backgroundColor: colors.glass,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    alignItems: 'center',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.glassBorder,
    gap: spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {width: '100%', height: '100%'},
  avatarText: {
    color: colors.onPrimary,
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
  },
  name: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  prisms: {
    color: colors.primary,
    fontWeight: typography.weight.bold,
  },
  meta: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },
  editHint: {
    marginTop: spacing.xs,
    color: colors.secondary,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  section: {
    marginTop: spacing.lg,
    marginHorizontal: spacing.screen,
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.surfaceVariant,
  },
  rowLabel: {
    fontSize: typography.size.md,
    color: colors.text,
    fontWeight: typography.weight.medium,
  },
  chevron: {fontSize: 22, color: colors.textMuted},
  footer: {
    marginTop: 'auto',
    paddingHorizontal: spacing.screen,
    paddingBottom: 130,
  },
});

export default SettingsScreen;
