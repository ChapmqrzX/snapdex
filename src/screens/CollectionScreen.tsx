import React, {useMemo, useState} from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useNavigation} from '@react-navigation/native';
import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {Button, Header, MemoryCard, SoftBackground} from '../components';
import {scoreForCard, getDeleteRefund} from '../data/mockData';
import {displayImageCandidates} from '../api/media';
import {useAppStore} from '../store/useAppStore';
import {shareMemoryCard} from '../utils/shareCard';
import {
  animation,
  borderRadius,
  cardMetrics,
  colors,
  spacing,
  typography,
} from '../theme';
import type {CatCard, RarityFilter} from '../types';
import type {MainTabParamList} from '../navigation/types';

function memoryDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '—';
  }
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${mm}.${dd}`;
}

function memoryLocation(card: CatCard): string {
  const label = card.locationLabel?.trim();
  if (!label) {
    return 'Unknown';
  }
  if (label.length <= 18 && !label.includes('—')) {
    return label;
  }
  return label.split(/[\s,.—–-]/)[0] || 'Memory';
}

const FILTERS: {
  key: RarityFilter;
  label: string;
  bg?: string;
  text?: string;
  border?: string;
  dot?: string;
}[] = [
  {key: 'all', label: 'All'},
  {
    key: 'common',
    label: 'Common',
    bg: colors.rarity.commonBg,
    text: colors.rarity.commonText,
    border: colors.rarity.commonBorder,
    dot: colors.rarity.common,
  },
  {
    key: 'rare',
    label: 'Rare',
    bg: colors.rarity.rareBg,
    text: colors.rarity.rareText,
    border: colors.rarity.rareBorder,
    dot: colors.rarity.rare,
  },
  {
    key: 'epic',
    label: 'Epic',
    bg: colors.rarity.epicBg,
    text: colors.rarity.epicText,
    border: colors.rarity.epicBorder,
    dot: colors.rarity.epic,
  },
  {
    key: 'legendary',
    label: 'Legendary',
    bg: colors.rarity.legendaryBg,
    text: colors.rarity.legendaryText,
    border: colors.rarity.legendaryBorder,
    dot: colors.rarity.legendary,
  },
  {
    key: 'iconic',
    label: 'Iconic',
    bg: colors.rarity.iconicBg,
    text: colors.rarity.iconicText,
    border: colors.rarity.iconicBorder,
    dot: colors.rarity.iconic,
  },
];

function FilterChip({
  item,
  active,
  onPress,
}: {
  item: (typeof FILTERS)[number];
  active: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const isAll = item.key === 'all';

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(animation.pressScale, animation.spring);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, animation.spring);
        }}
        style={[
          styles.chip,
          isAll && active && styles.chipAllActive,
          !isAll && {
            backgroundColor: item.bg,
            borderColor: item.border,
          },
          !isAll && active && {borderWidth: 2},
        ]}>
        {!isAll && item.dot ? (
          <View style={[styles.dot, {backgroundColor: item.dot}]} />
        ) : null}
        <Text
          style={[
            styles.chipText,
            isAll && active && styles.chipTextAllActive,
            !isAll && {color: item.text},
          ]}>
          {item.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function CollectionScreen() {
  const {width} = useWindowDimensions();
  const navigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const cards = useAppStore(s => s.cards);
  const selectCard = useAppStore(s => s.selectCard);
  const renameCard = useAppStore(s => s.renameCard);
  const deleteCard = useAppStore(s => s.deleteCard);
  const prismBalance = useAppStore(s => s.prismBalance);
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [viewer, setViewer] = useState<CatCard | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [draftName, setDraftName] = useState('');

  const filtered = useMemo(() => {
    const list = Array.isArray(cards) ? cards : [];
    if (rarityFilter === 'all') {
      return list;
    }
    return list.filter(c => c.rarity === rarityFilter);
  }, [cards, rarityFilter]);

  const gap = cardMetrics.gridGap;
  const horizontalPad = spacing.screen;
  const cardWidth = (width - horizontalPad * 2 - gap) / 2;
  const progress = Math.min(1, cards.length / 100);

  return (
    <SoftBackground>
      <Header
        floating
        glass
        showProfile
        showPrisms
        prismBalance={prismBalance}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.title}>My Memories</Text>
          <Text style={styles.meta}>
            📸 {cards.length}/100 Memories Captured
          </Text>
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, {width: `${progress * 100}%`}]}
            />
          </View>
        </View>

        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
          style={styles.filterScroll}>
          {FILTERS.map(f => (
            <FilterChip
              key={f.key}
              item={f}
              active={rarityFilter === f.key}
              onPress={() => setRarityFilter(f.key)}
            />
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <Text style={styles.empty}>
            {cards.length === 0
              ? 'No memories yet — snap your first photo.'
              : 'No memories in this rarity yet.'}
          </Text>
        ) : (
          <View style={styles.grid}>
            {filtered.map((item, index) => (
              <View
                key={`${item.id}-${index}`}
                style={[styles.gridItem, {width: cardWidth}]}>
                <MemoryCard
                  rarity={item.rarity}
                  imageUri={displayImageCandidates(item)[0] ?? ''}
                  imageUris={displayImageCandidates(item).slice(1)}
                  fallbackEmoji={item.emoji}
                  title={item.name}
                  location={memoryLocation(item)}
                  score={scoreForCard(item)}
                  likes={item.stats.charm * 37 + item.level * 120}
                  discovery={Math.min(
                    100,
                    item.stats.luck + item.level * 6,
                  )}
                  date={memoryDate(item.capturedAt)}
                  width={cardWidth}
                  showStats={false}
                  enableSpin
                  onPress={() => {
                    selectCard(item.id);
                    setViewer(item);
                  }}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={!!viewer}
        transparent
        animationType="fade"
        onRequestClose={() => setViewer(null)}>
        <View style={styles.modalBackdrop}>
          <ScrollView
            contentContainerStyle={styles.modalScroll}
            bounces={false}
            showsVerticalScrollIndicator={false}>
            <View style={styles.modalCard}>
              {viewer ? (
                <View
                  style={{
                    width: Math.min(width - 64, 280),
                    alignItems: 'center',
                  }}>
                  <MemoryCard
                    key={`detail-${viewer.id}-${scoreForCard(viewer)}`}
                    rarity={viewer.rarity}
                    imageUri={displayImageCandidates(viewer)[0] ?? ''}
                    imageUris={displayImageCandidates(viewer).slice(1)}
                    fallbackEmoji={viewer.emoji}
                    title={viewer.name}
                    location={memoryLocation(viewer)}
                    score={scoreForCard(viewer)}
                    width={Math.min(width - 64, 280)}
                    showStats={false}
                  />
                </View>
              ) : null}
              <Text style={styles.modalMeta}>
                {viewer
                  ? `${viewer.rarity.charAt(0).toUpperCase()}${viewer.rarity.slice(1)} · Lvl ${viewer.level}`
                  : ''}
              </Text>
              <Text style={styles.modalDesc} numberOfLines={3}>
                {viewer?.locationLabel}
              </Text>
              <Button
                title="Share card"
                variant="secondary"
                onPress={() => {
                  if (viewer) {
                    void shareMemoryCard(viewer);
                  }
                }}
                style={styles.modalCta}
              />
              <Button
                title="Rename"
                variant="secondary"
                onPress={() => {
                  setDraftName(viewer?.name ?? '');
                  setRenameOpen(true);
                }}
                style={styles.modalCta}
              />
              <Button
                title="Develop rarity"
                variant="secondary"
                onPress={() => {
                  if (viewer) {
                    selectCard(viewer.id);
                  }
                  setViewer(null);
                  navigation.navigate('Upgrade');
                }}
                style={styles.modalCta}
              />
              <Button
                title="Delete"
                variant="primary"
                onPress={() => {
                  if (!viewer) {
                    return;
                  }
                  const refundPreview = getDeleteRefund(viewer.level);
                  const refundLine =
                    refundPreview > 0
                      ? `\n\nYou'll get 💎 ${refundPreview.toLocaleString()} prisms back (50% of upgrade spend).`
                      : '';
                  Alert.alert(
                    'Delete memory?',
                    `Are you sure you want to delete "${viewer.name}"? This cannot be undone.${refundLine}`,
                    [
                      {text: 'Cancel', style: 'cancel'},
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => {
                          const {refunded} = deleteCard(viewer.id);
                          setViewer(null);
                          if (refunded > 0) {
                            Alert.alert(
                              'Prisms refunded',
                              `💎 ${refunded.toLocaleString()} prisms returned to your balance.`,
                            );
                          }
                        },
                      },
                    ],
                  );
                }}
                style={styles.modalCta}
              />
              <Pressable
                onPress={() => setViewer(null)}
                style={styles.modalClose}>
                <Text style={styles.modalCloseText}>Close</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={renameOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.renameCard}>
            <Text style={styles.renameTitle}>Rename memory</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Memory name"
              placeholderTextColor={colors.textMuted}
              autoFocus
              maxLength={32}
              style={styles.renameInput}
              returnKeyType="done"
              onSubmitEditing={() => {
                const trimmed = draftName.trim();
                if (!viewer || !trimmed) {
                  return;
                }
                renameCard(viewer.id, trimmed);
                setViewer({...viewer, name: trimmed});
                setRenameOpen(false);
              }}
            />
            <Button
              title="Save name"
              onPress={() => {
                const trimmed = draftName.trim();
                if (!viewer || !trimmed) {
                  return;
                }
                renameCard(viewer.id, trimmed);
                setViewer({...viewer, name: trimmed});
                setRenameOpen(false);
              }}
            />
            <Pressable
              onPress={() => setRenameOpen(false)}
              style={styles.modalClose}>
              <Text style={styles.modalCloseText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SoftBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {flex: 1},
  scrollContent: {
    paddingBottom: 130,
  },
  hero: {
    paddingHorizontal: spacing.screen,
    paddingTop: 100,
    paddingBottom: spacing.sm,
  },
  title: {
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  meta: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    fontSize: typography.size.md,
    color: colors.textSecondary,
  },
  progressTrack: {
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceHigh,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  filterScroll: {maxHeight: 48, marginBottom: spacing.sm, flexGrow: 0},
  filters: {
    paddingHorizontal: spacing.screen,
    gap: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    backgroundColor: colors.surfaceLowest,
  },
  chipAllActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
  },
  chipTextAllActive: {color: colors.onPrimary},
  dot: {width: 8, height: 8, borderRadius: borderRadius.full},
  grid: {
    paddingHorizontal: spacing.screen,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    marginBottom: cardMetrics.gridGap,
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.screen,
    color: colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
  },
  modalScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    overflow: 'visible',
  },
  modalImage: {
    width: '100%',
    height: 280,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHigh,
  },
  modalEmojiWrap: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEmoji: {fontSize: 72},
  modalName: {
    marginTop: spacing.md,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  modalMeta: {
    marginTop: spacing.xs,
    fontSize: typography.size.sm,
    color: colors.primary,
    fontWeight: typography.weight.semibold,
  },
  modalDesc: {
    marginTop: spacing.sm,
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },
  modalCta: {marginTop: spacing.lg, width: '100%'},
  modalClose: {marginTop: spacing.md, padding: spacing.sm},
  modalCloseText: {
    color: colors.textSecondary,
    fontWeight: typography.weight.semibold,
  },
  renameCard: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  renameTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    marginBottom: spacing.md,
  },
  renameInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.md,
    color: colors.text,
    marginBottom: spacing.md,
  },
});

export default CollectionScreen;
