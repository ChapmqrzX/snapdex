import React, {useMemo} from 'react';
import {
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Button,
  Header,
  MemoryCard,
  ProgressBar,
  SoftBackground,
} from '../components';
import {getUpgradeCost, getUpgradeXpCost, scoreForCard} from '../data/mockData';
import {displayImageCandidates} from '../api/media';
import {useAppStore} from '../store/useAppStore';
import {
  borderRadius,
  colors,
  shadows,
  spacing,
  typography,
} from '../theme';

const {width} = Dimensions.get('window');
const cardW = Math.min(width - spacing.screen * 2, 280);

export function UpgradeScreen() {
  const cards = useAppStore(s => s.cards);
  const selectedCardId = useAppStore(s => s.selectedCardId);
  const upgradeCard = useAppStore(s => s.upgradeCard);
  const prismBalance = useAppStore(s => s.prismBalance);
  const xpBalance = useAppStore(s => s.xpBalance);

  const selected =
    cards.find(c => c.id === selectedCardId) ?? cards[0] ?? null;

  const progress = useMemo(() => {
    if (!selected) {
      return 0;
    }
    return selected.level / selected.maxLevel;
  }, [selected]);

  if (!selected) {
    return (
      <SoftBackground>
        <Header
          glass
          showProfile
          showPrisms
          showXp
          prismBalance={prismBalance}
          xpBalance={xpBalance}
        />
        <Text style={styles.empty}>
          Capture a memory to develop its rarity.
        </Text>
      </SoftBackground>
    );
  }

  const upgradeCost = getUpgradeCost(selected.level);
  const xpCost = getUpgradeXpCost(selected.level);
  const atMax = selected.level >= selected.maxLevel || upgradeCost == null;
  const score = scoreForCard(selected);
  const location =
    selected.locationLabel && selected.locationLabel.length <= 18
      ? selected.locationLabel
      : selected.locationLabel?.split(/[\s,.—–-]/)[0] || 'Memory';

  const runUpgrade = (payWith: 'prisms' | 'xp') => {
    const result = upgradeCard(selected.id, payWith);
    if (result.needsPaywall) {
      return;
    }
    Alert.alert(result.ok ? 'Upgraded!' : 'Upgrade failed', result.message);
  };

  return (
    <SoftBackground>
      <Header
        floating
        glass
        showProfile
        showPrisms
        showXp
        prismBalance={prismBalance}
        xpBalance={xpBalance}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Upgrade Potential</Text>
        <Text style={styles.subtitle}>
          Prisms = hızlı yol · XP = görevler (~30 günde 3 kart Iconic)
        </Text>

        <View style={styles.cardWrap}>
          <MemoryCard
            key={selected.id}
            rarity={selected.rarity}
            imageUri={displayImageCandidates(selected)[0] ?? ''}
            imageUris={displayImageCandidates(selected).slice(1)}
            fallbackEmoji={selected.emoji}
            title={selected.name}
            location={location}
            score={score}
            width={cardW}
            showStats={false}
          />
        </View>

        <View style={[styles.panel, shadows.sm]}>
          <ProgressBar
            progress={progress}
            label="Evolution Progress"
            rightLabel={
              atMax
                ? `Lvl ${selected.level} · Max`
                : `Lvl ${selected.level} ➔ ${selected.level + 1}`
            }
          />
          <Text style={styles.need}>
            {atMax
              ? 'Iconic — final form reached'
              : `💎 ${upgradeCost!.toLocaleString()} Prisms  ·  ⭐ ${xpCost!.toLocaleString()} XP`}
          </Text>
          <Text style={styles.xpHint}>
            XP görevlerden gelir. Prisms satın alınca hızlanırsın.
          </Text>
        </View>

        <Button
          title={`⬆  Upgrade with Prisms (${upgradeCost?.toLocaleString() ?? '—'} 💎)`}
          variant="upgrade"
          onPress={() => runUpgrade('prisms')}
          disabled={atMax}
          style={styles.cta}
        />
        <Button
          title={`⭐  Upgrade with XP (${xpCost?.toLocaleString() ?? '—'} XP)`}
          variant="secondary"
          onPress={() => runUpgrade('xp')}
          disabled={atMax}
          style={styles.ctaXp}
        />
      </ScrollView>
    </SoftBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingTop: 110,
    paddingHorizontal: spacing.screen,
    paddingBottom: 140,
    alignItems: 'center',
  },
  empty: {
    textAlign: 'center',
    marginTop: 140,
    color: colors.textSecondary,
  },
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    alignSelf: 'stretch',
  },
  subtitle: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    fontSize: typography.size.md,
    color: colors.textSecondary,
    alignSelf: 'stretch',
  },
  cardWrap: {
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  need: {
    marginTop: spacing.sm,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: typography.weight.semibold,
  },
  xpHint: {
    marginTop: spacing.xs,
    fontSize: typography.size.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
  cta: {width: '100%', marginTop: spacing.sm, ...shadows.button},
  ctaXp: {width: '100%', marginTop: spacing.sm},
});

export default UpgradeScreen;
