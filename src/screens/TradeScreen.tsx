import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {Pressable} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Button, Header, SoftBackground} from '../components';
import {scoreForCard, tradeValueForCard} from '../data/mockData';
import {useAppStore} from '../store/useAppStore';
import {
  onlineAskMoreTrade,
  onlineCancelTrade,
  onlineGetTrade,
  onlineReadyTrade,
  onlineUpdateTradeOffer,
} from '../api/online';
import {resolveImageUri, displayImageUri} from '../api/media';
import type {ApiTradeSession} from '../api/client';
import {borderRadius, colors, shadows, spacing, typography} from '../theme';
import type {CatCard} from '../types';
import type {RootStackParamList} from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Trade'>;

const MAX_SLOTS = 3;
const PRISM_STEPS = [1500, 5000, 10000, 15000, 20000, 50000] as const;

type FlashKind = 'success' | 'reject' | 'ask';

type FlashState = {
  kind: FlashKind;
  title: string;
  subtitle: string;
} | null;

const FLASH_THEME: Record<
  FlashKind,
  {icon: string; ring: string}
> = {
  success: {icon: '✓', ring: colors.secondary},
  reject: {icon: '✕', ring: colors.primaryContainer},
  ask: {icon: '+', ring: '#F59E0B'},
};

export function TradeScreen({navigation, route}: Props) {
  const {tradeId} = route.params;
  const {width} = useWindowDimensions();
  const authToken = useAppStore(s => s.authToken);
  const myCards = useAppStore(s => s.cards);
  const myPrisms = useAppStore(s => s.prismBalance);
  const syncToServer = useAppStore(s => s.syncToServer);
  const refreshFromServer = useAppStore(s => s.refreshFromServer);

  const [session, setSession] = useState<ApiTradeSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [prismOpen, setPrismOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<FlashState>(null);
  const terminalHandled = useRef(false);
  const seenAskMore = useRef(false);
  const flashScale = useSharedValue(0.4);
  const flashOpacity = useSharedValue(0);

  const slotWidth = Math.min((width - spacing.screen * 2 - 48) / 3, 96);

  const goToMemories = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{name: 'Main', params: {screen: 'Collection'}}],
    });
  }, [navigation]);

  const playFlash = useCallback(
    (
      kind: FlashKind,
      title: string,
      subtitle: string,
      afterMs: number,
      onDone?: () => void,
    ) => {
      setFlash({kind, title, subtitle});
      flashOpacity.value = 0;
      flashScale.value = 0.4;
      flashOpacity.value = withTiming(1, {duration: 220});
      flashScale.value = withSequence(
        withTiming(1.18, {duration: 320, easing: Easing.out(Easing.cubic)}),
        withTiming(1, {duration: 180}),
      );
      setTimeout(() => {
        setFlash(null);
        onDone?.();
      }, afterMs);
    },
    [flashOpacity, flashScale],
  );

  const startCelebrate = useCallback(async () => {
    if (terminalHandled.current) {
      return;
    }
    terminalHandled.current = true;
    await refreshFromServer();
    playFlash('success', 'Trade complete!', 'Opening Memories…', 2200, goToMemories);
  }, [goToMemories, playFlash, refreshFromServer]);

  const startRejectFlash = useCallback(
    (subtitle: string) => {
      if (terminalHandled.current) {
        return;
      }
      terminalHandled.current = true;
      playFlash('reject', 'Trade cancelled', subtitle, 1800, () => {
        navigation.goBack();
      });
    },
    [navigation, playFlash],
  );

  const pull = useCallback(async () => {
    if (!authToken) {
      setError('Not connected to server');
      return;
    }
    try {
      const res = await onlineGetTrade(authToken, tradeId);
      setSession(res.trade);
      setError(null);
      if (res.trade.status === 'completed') {
        void startCelebrate();
      } else if (
        res.trade.status === 'cancelled' ||
        res.trade.status === 'rejected'
      ) {
        startRejectFlash(
          res.trade.status === 'rejected'
            ? 'Invite was declined.'
            : 'Someone left the table.',
        );
      } else if (res.trade.partnerWantsMore && !seenAskMore.current) {
        seenAskMore.current = true;
        playFlash(
          'ask',
          'Better offer wanted',
          `${res.trade.partnerDisplayName || 'Friend'} wants better cards or prisms.`,
          1700,
        );
      } else if (!res.trade.partnerWantsMore) {
        seenAskMore.current = false;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load trade');
    }
  }, [authToken, tradeId, startCelebrate, startRejectFlash, playFlash]);

  useEffect(() => {
    void pull();
    const t = setInterval(() => {
      void pull();
    }, 2000);
    return () => clearInterval(t);
  }, [pull]);

  const myOffer = session?.myOffer;
  const theirOffer = session?.theirOffer;

  const myValue = useMemo(() => {
    const cards = myOffer?.cards || [];
    return (
      cards.reduce((s, c) => s + tradeValueForCard(c), 0) + (myOffer?.prisms || 0)
    );
  }, [myOffer]);
  const theirValue = useMemo(() => {
    const cards = theirOffer?.cards || [];
    return (
      cards.reduce((s, c) => s + tradeValueForCard(c), 0) +
      (theirOffer?.prisms || 0)
    );
  }, [theirOffer]);
  const fairness =
    myValue === 0 && theirValue === 0
      ? 0.5
      : theirValue / Math.max(myValue + theirValue, 1);

  const pickerCards = myCards.filter(
    c => !(myOffer?.cardIds || []).includes(c.id),
  );

  const pushOffer = async (cardIds: string[], prisms: number) => {
    if (!authToken || busy) {
      return;
    }
    setBusy(true);
    try {
      await syncToServer();
      const res = await onlineUpdateTradeOffer(authToken, tradeId, {
        cardIds,
        prisms,
      });
      setSession(res.trade);
    } catch (e) {
      Alert.alert(
        'SnapDex',
        e instanceof Error ? e.message : 'Could not update offer',
      );
    } finally {
      setBusy(false);
    }
  };

  const removeMyCard = (cardId: string) => {
    const next = (myOffer?.cardIds || []).filter(id => id !== cardId);
    void pushOffer(next, myOffer?.prisms || 0);
  };

  const addMyCard = (cardId: string) => {
    const cur = myOffer?.cardIds || [];
    if (cur.length >= MAX_SLOTS) {
      return;
    }
    void pushOffer([...cur, cardId], myOffer?.prisms || 0);
    setPickerOpen(false);
  };

  const setPrismAmount = (n: number) => {
    if (n > myPrisms) {
      Alert.alert('SnapDex', 'Not enough prisms.');
      return;
    }
    setPrismOpen(false);
    void pushOffer(myOffer?.cardIds || [], n);
  };

  const bumpPrism = () => {
    const current = myOffer?.prisms || 0;
    const next =
      PRISM_STEPS.find(step => step > current && step <= myPrisms) ?? null;
    if (next == null) {
      if (current > 0) {
        setPrismAmount(0);
        return;
      }
      Alert.alert('SnapDex', 'Not enough prisms for the next step.');
      return;
    }
    setPrismAmount(next);
  };

  const onAskMore = async () => {
    if (!authToken) {
      return;
    }
    try {
      const res = await onlineAskMoreTrade(authToken, tradeId);
      setSession(res.trade);
      playFlash(
        'ask',
        'Asked for more',
        'Friend will see: change cards or add prisms.',
        1600,
      );
    } catch (e) {
      Alert.alert('SnapDex', e instanceof Error ? e.message : 'Failed');
    }
  };

  const onReady = async () => {
    if (!authToken) {
      return;
    }
    try {
      await syncToServer();
      const res = await onlineReadyTrade(authToken, tradeId);
      setSession(res.trade);
      if (res.completed || res.trade.status === 'completed') {
        void startCelebrate();
      } else {
        playFlash('success', 'Ready ✓', res.message || 'Waiting for friend…', 1400);
      }
    } catch (e) {
      Alert.alert('SnapDex', e instanceof Error ? e.message : 'Failed');
    }
  };

  const onCancel = () => {
    Alert.alert('Cancel trade?', 'The table will close for both of you.', [
      {text: 'Keep trading', style: 'cancel'},
      {
        text: 'Cancel trade',
        style: 'destructive',
        onPress: async () => {
          if (!authToken) {
            return;
          }
          try {
            await onlineCancelTrade(authToken, tradeId);
            startRejectFlash('You left the trade table.');
          } catch (e) {
            Alert.alert(
              'SnapDex',
              e instanceof Error ? e.message : 'Cancel failed',
            );
          }
        },
      },
    ]);
  };

  const flashAnimStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    transform: [{scale: flashScale.value}],
  }));

  const renderSlotCard = (
    card: CatCard,
    width: number,
    onRemove?: () => void,
  ) => {
    const uri = displayImageUri(card);
    const score = scoreForCard(card);
    const value = tradeValueForCard(card);
    return (
      <View key={card.id} style={[styles.slotFilled, {width}]}>
        {uri ? (
          <Image source={{uri}} style={styles.slotImage} />
        ) : (
          <View style={styles.slotEmojiWrap}>
            <Text style={styles.slotEmoji}>{card.emoji || '🃏'}</Text>
          </View>
        )}
        <View style={styles.slotScoreBadge}>
          <Text style={styles.slotScoreText}>{score}</Text>
        </View>
        <Text style={styles.slotName} numberOfLines={1}>
          {card.name}
        </Text>
        <Text style={styles.slotValue} numberOfLines={1}>
          💎 {value.toLocaleString()}
        </Text>
        {onRemove ? (
          <Pressable onPress={onRemove} style={styles.slotX} hitSlop={8}>
            <Text style={styles.slotXText}>✕</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  if (error && !session) {
    return (
      <SoftBackground>
        <Header
          title="Trade"
          left={
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
              <Text style={styles.back}>‹ Back</Text>
            </Pressable>
          }
        />
        <Text style={styles.missing}>{error}</Text>
      </SoftBackground>
    );
  }

  if (session?.status === 'invited') {
    return (
      <SoftBackground>
        <Header
          title="Trade invite"
          left={
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
              <Text style={styles.back}>‹ Back</Text>
            </Pressable>
          }
        />
        <View style={styles.waitBox}>
          <Text style={styles.waitTitle}>
            Waiting for {session.partnerDisplayName} to accept…
          </Text>
          <Text style={styles.waitHint}>
            They can accept or decline from Friends.
          </Text>
          <Button title="Cancel invite" variant="ghost" onPress={onCancel} />
        </View>
      </SoftBackground>
    );
  }

  if (
    session &&
    (session.status === 'cancelled' || session.status === 'rejected')
  ) {
    return (
      <SoftBackground>
        <Header
          title="Trade"
          left={
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
              <Text style={styles.back}>‹ Back</Text>
            </Pressable>
          }
        />
        <Text style={styles.missing}>
          This trade was {session.status}.
        </Text>
        {flash ? (
          <View style={styles.celebrateOverlay} pointerEvents="none">
            <Animated.View
              style={[styles.celebrateCard, flashAnimStyle, shadows.lg]}>
              <View
                style={[
                  styles.celebrateCheckWrap,
                  {backgroundColor: FLASH_THEME[flash.kind].ring},
                ]}>
                <Text style={styles.celebrateCheck}>
                  {FLASH_THEME[flash.kind].icon}
                </Text>
              </View>
              <Text style={styles.celebrateTitle}>{flash.title}</Text>
              <Text style={styles.celebrateSub}>{flash.subtitle}</Text>
            </Animated.View>
          </View>
        ) : null}
      </SoftBackground>
    );
  }

  const partnerName = session?.partnerDisplayName || 'Friend';

  return (
    <SoftBackground>
      <Header
        title="Trade table"
        subtitle={partnerName}
        left={
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {session?.partnerWantsMore ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {partnerName} wants a better offer — change your cards or add
              prisms.
            </Text>
          </View>
        ) : null}
        {session?.youAskedForMore && !session?.partnerWantsMore ? (
          <View style={[styles.banner, styles.bannerSoft]}>
            <Text style={styles.bannerTextSoft}>
              Waiting for {partnerName} to improve their offer…
            </Text>
          </View>
        ) : null}

        <View style={[styles.table, shadows.md]}>
          {/* Their side — read only */}
          <View style={styles.sideBlock}>
            <View style={styles.sideHeader}>
              <Text style={styles.sideLabel}>{partnerName}'s offer</Text>
              {theirOffer?.ready ? (
                <Text style={styles.readyTag}>Ready ✓</Text>
              ) : (
                <Text style={styles.waitingTag}>Choosing…</Text>
              )}
            </View>
            <View style={styles.slotsRow}>
              {Array.from({length: MAX_SLOTS}).map((_, i) => {
                const card = theirOffer?.cards?.[i];
                if (card) {
                  return renderSlotCard(card, slotWidth);
                }
                return (
                  <View
                    key={`their-empty-${i}`}
                    style={[styles.slotEmptyLocked, {width: slotWidth}]}>
                    <Text style={styles.slotLock}>·</Text>
                  </View>
                );
              })}
            </View>
            <View
              style={[
                styles.prismChip,
                (theirOffer?.prisms || 0) > 0 && styles.prismChipActive,
              ]}>
              <Text style={styles.prismChipText}>
                💎{' '}
                {(theirOffer?.prisms || 0) > 0
                  ? theirOffer!.prisms.toLocaleString()
                  : 'No prisms'}
              </Text>
            </View>
          </View>

          <View style={styles.divider}>
            <View style={styles.fairTrack}>
              <View
                style={[
                  styles.fairFill,
                  {
                    width: `${Math.min(100, Math.max(8, fairness * 100))}%`,
                    backgroundColor:
                      fairness >= 0.42 && fairness <= 0.58
                        ? colors.secondary
                        : colors.primaryContainer,
                  },
                ]}
              />
            </View>
            <Text style={styles.fairText}>
              {`💎 you ${myValue.toLocaleString()} · them ${theirValue.toLocaleString()}\n`}
              {fairness >= 0.42 && fairness <= 0.58
                ? 'Looking fair'
                : fairness > 0.58
                  ? 'Good for you'
                  : 'Weak for you — press +'}
            </Text>
          </View>

          {/* Your side — editable */}
          <View style={styles.sideBlock}>
            <View style={styles.sideHeader}>
              <Text style={styles.sideLabel}>Your offer</Text>
              {myOffer?.ready ? (
                <Text style={styles.readyTag}>Ready ✓</Text>
              ) : (
                <Text style={styles.waitingTag}>Edit freely</Text>
              )}
            </View>
            <View style={styles.slotsRow}>
              {Array.from({length: MAX_SLOTS}).map((_, i) => {
                const card = myOffer?.cards?.[i];
                if (card) {
                  return renderSlotCard(card, slotWidth, () =>
                    removeMyCard(card.id),
                  );
                }
                return (
                  <Pressable
                    key={`my-empty-${i}`}
                    onPress={() => setPickerOpen(true)}
                    style={[styles.slotEmpty, {width: slotWidth}]}>
                    <Text style={styles.slotPlus}>+</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={bumpPrism}
              onLongPress={() => setPrismOpen(true)}
              style={[
                styles.prismChip,
                (myOffer?.prisms || 0) > 0 && styles.prismChipActive,
              ]}>
              <Text style={styles.prismChipText}>
                💎{' '}
                {(myOffer?.prisms || 0) > 0
                  ? myOffer!.prisms.toLocaleString()
                  : 'Add prisms'}
              </Text>
              <Text style={styles.prismBalanceHint}>
                tap ↑ · hold pick · bal {myPrisms.toLocaleString()}
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.hint}>
          You only choose YOUR cards. Press + if their offer is weak. Both must
          press ✓ to finish. ✕ cancels anytime.
        </Text>

        <View style={styles.actionRow}>
          <Pressable
            onPress={onCancel}
            style={[styles.roundBtn, styles.cancelBtn, shadows.sm]}>
            <Text style={styles.cancelIcon}>✕</Text>
          </Pressable>
          <Pressable
            onPress={onAskMore}
            style={[styles.roundBtn, styles.plusBtn, shadows.sm]}>
            <Text style={styles.plusIcon}>+</Text>
          </Pressable>
          <Pressable
            onPress={onReady}
            style={[styles.roundBtn, styles.confirmBtn, shadows.md]}>
            <Text style={styles.confirmIcon}>✓</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Your memories</Text>
            <ScrollView style={styles.pickerList}>
              {pickerCards.length === 0 ? (
                <Text style={styles.pickerEmpty}>No more cards to add.</Text>
              ) : (
                pickerCards.map(card => (
                  <Pressable
                    key={card.id}
                    style={styles.pickerRow}
                    onPress={() => addMyCard(card.id)}>
                    {resolveImageUri(card.imageUri) ? (
                      <Image
                        source={{uri: resolveImageUri(card.imageUri)}}
                        style={styles.pickerThumb}
                      />
                    ) : (
                      <View style={styles.pickerThumbFallback}>
                        <Text>{card.emoji}</Text>
                      </View>
                    )}
                    <View style={styles.pickerMeta}>
                      <Text style={styles.pickerName}>{card.name}</Text>
                      <Text style={styles.pickerSub}>
                        score {scoreForCard(card)} · 💎{' '}
                        {tradeValueForCard(card).toLocaleString()}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>
            <Button
              title="Cancel"
              variant="ghost"
              onPress={() => setPickerOpen(false)}
            />
          </View>
        </View>
      </Modal>

      <Modal
        visible={prismOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPrismOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, styles.prismSheet]}>
            <Text style={styles.modalTitle}>Prisms you offer</Text>
            <Text style={styles.prismModalHint}>
              Balance: {myPrisms.toLocaleString()}
            </Text>
            <Text style={styles.prismSelected}>
              {(myOffer?.prisms || 0) > 0
                ? `Current: ${(myOffer?.prisms || 0).toLocaleString()}`
                : 'Pick an amount'}
            </Text>
            <View style={styles.prismQuickRow}>
              {PRISM_STEPS.map(n => {
                const disabled = n > myPrisms;
                const active = (myOffer?.prisms || 0) === n;
                return (
                  <Pressable
                    key={n}
                    disabled={disabled}
                    onPress={() => setPrismAmount(n)}
                    style={[
                      styles.prismQuick,
                      active && styles.prismQuickActive,
                      disabled && styles.prismQuickDisabled,
                    ]}>
                    <Text
                      style={[
                        styles.prismQuickText,
                        active && styles.prismQuickTextActive,
                        disabled && styles.prismQuickTextDisabled,
                      ]}>
                      {n.toLocaleString()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Button title="Clear (0)" variant="ghost" onPress={() => setPrismAmount(0)} />
            <Button
              title="Close"
              variant="ghost"
              onPress={() => setPrismOpen(false)}
            />
          </View>
        </View>
      </Modal>

      {flash ? (
        <View style={styles.celebrateOverlay} pointerEvents="none">
          <Animated.View
            style={[styles.celebrateCard, flashAnimStyle, shadows.lg]}>
            <View
              style={[
                styles.celebrateCheckWrap,
                {backgroundColor: FLASH_THEME[flash.kind].ring},
              ]}>
              <Text style={styles.celebrateCheck}>
                {FLASH_THEME[flash.kind].icon}
              </Text>
            </View>
            <Text style={styles.celebrateTitle}>{flash.title}</Text>
            <Text style={styles.celebrateSub}>{flash.subtitle}</Text>
          </Animated.View>
        </View>
      ) : null}
    </SoftBackground>
  );
}

const styles = StyleSheet.create({
  back: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
  },
  missing: {
    marginTop: spacing.xl,
    textAlign: 'center',
    color: colors.textMuted,
    paddingHorizontal: spacing.screen,
  },
  waitBox: {
    padding: spacing.screen,
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  waitTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
    textAlign: 'center',
  },
  waitHint: {
    color: colors.textMuted,
    textAlign: 'center',
  },
  scroll: {
    paddingHorizontal: spacing.screen,
    paddingBottom: 40,
  },
  banner: {
    backgroundColor: 'rgba(255,107,107,0.16)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primaryContainer,
  },
  bannerSoft: {
    backgroundColor: colors.secondaryContainer,
    borderColor: colors.secondary,
  },
  bannerText: {
    color: colors.primary,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  bannerTextSoft: {
    color: colors.onSecondaryContainer,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  table: {
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    overflow: 'hidden',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  sideBlock: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  sideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sideLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  readyTag: {
    color: colors.secondary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.xs,
  },
  waitingTag: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
  },
  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  slotEmpty: {
    aspectRatio: 3 / 4,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotEmptyLocked: {
    aspectRatio: 3 / 4,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7,
  },
  slotLock: {color: colors.textMuted, fontSize: 22},
  slotPlus: {
    fontSize: 28,
    color: colors.primaryContainer,
    fontWeight: typography.weight.bold,
  },
  slotFilled: {
    aspectRatio: 3 / 4,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigh,
    borderWidth: 2,
    borderColor: colors.primaryFixedDim,
  },
  slotImage: {width: '100%', flex: 1},
  slotEmojiWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotEmoji: {fontSize: 28},
  slotName: {
    fontSize: 10,
    fontWeight: typography.weight.semibold,
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: 4,
    paddingTop: 2,
    backgroundColor: colors.surfaceLowest,
  },
  slotValue: {
    fontSize: 9,
    fontWeight: typography.weight.bold,
    color: colors.primary,
    textAlign: 'center',
    paddingHorizontal: 2,
    paddingBottom: 3,
    backgroundColor: colors.surfaceLowest,
  },
  slotScoreBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    minWidth: 22,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(8,12,18,0.78)',
    alignItems: 'center',
  },
  slotScoreText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: typography.weight.bold,
  },
  slotX: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotXText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: typography.weight.bold,
  },
  prismChip: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
  },
  prismChipActive: {
    backgroundColor: 'rgba(255,107,107,0.14)',
    borderColor: colors.primaryContainer,
  },
  prismChipText: {
    fontWeight: typography.weight.bold,
    color: colors.primary,
    fontSize: typography.size.sm,
  },
  prismBalanceHint: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
  },
  divider: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
  },
  fairTrack: {
    width: '100%',
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceVariant,
    overflow: 'hidden',
  },
  fairFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  fairText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
  },
  hint: {
    marginTop: spacing.md,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: typography.size.sm,
    lineHeight: 20,
  },
  actionRow: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.lg,
  },
  roundBtn: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: colors.surfaceLowest,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  cancelIcon: {
    fontSize: 28,
    color: colors.primary,
    fontWeight: typography.weight.bold,
  },
  plusBtn: {
    backgroundColor: colors.secondaryContainer,
    width: 56,
    height: 56,
  },
  plusIcon: {
    fontSize: 32,
    color: colors.onSecondaryContainer,
    fontWeight: typography.weight.bold,
    marginTop: -2,
  },
  confirmBtn: {
    backgroundColor: colors.primaryContainer,
  },
  confirmIcon: {
    fontSize: 32,
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surfaceLowest,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.screen,
    maxHeight: '70%',
    gap: spacing.sm,
  },
  prismSheet: {justifyContent: 'flex-start'},
  modalTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  pickerList: {maxHeight: 360},
  pickerEmpty: {
    color: colors.textMuted,
    paddingVertical: spacing.md,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.surfaceVariant,
  },
  pickerThumb: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
  },
  pickerThumbFallback: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerMeta: {flex: 1},
  pickerName: {
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  pickerSub: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
    marginTop: 2,
  },
  prismModalHint: {
    color: colors.textMuted,
    fontSize: typography.size.sm,
  },
  prismSelected: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  prismQuickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  prismQuick: {
    minWidth: '30%',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
  },
  prismQuickActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryContainer,
  },
  prismQuickDisabled: {
    opacity: 0.35,
  },
  prismQuickText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textSecondary,
  },
  prismQuickTextActive: {
    color: colors.primary,
  },
  prismQuickTextDisabled: {
    color: colors.textMuted,
  },
  celebrateOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 32, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  celebrateCard: {
    width: '78%',
    maxWidth: 320,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.surface,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  celebrateCheckWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  celebrateCheck: {
    fontSize: 44,
    fontWeight: typography.weight.bold,
    color: '#fff',
  },
  celebrateTitle: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  celebrateSub: {
    fontSize: typography.size.sm,
    color: colors.textMuted,
  },
});

export default TradeScreen;
