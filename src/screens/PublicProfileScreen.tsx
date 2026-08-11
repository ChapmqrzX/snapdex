import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {Pressable} from 'react-native-gesture-handler';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Button, Header, MemoryCard, SoftBackground} from '../components';
import {scoreForCard} from '../data/mockData';
import {useAppStore, type FriendshipStatus} from '../store/useAppStore';
import {onlineProfile} from '../api/online';
import {borderRadius, colors, spacing, typography} from '../theme';
import type {CatCard} from '../types';
import type {RootStackParamList} from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PublicProfile'>;

const PODIUM_LAYOUT: {
  slot: 0 | 1 | 2;
  rank: string;
  heightBoost: number;
}[] = [
  {slot: 0, rank: '2', heightBoost: 12},
  {slot: 1, rank: '1', heightBoost: 0},
  {slot: 2, rank: '3', heightBoost: 20},
];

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

export function PublicProfileScreen({navigation, route}: Props) {
  const {accountKey} = route.params;
  const {width} = useWindowDimensions();
  const authToken = useAppStore(s => s.authToken);
  const sendFriendRequest = useAppStore(s => s.sendFriendRequest);
  const acceptFriendRequest = useAppStore(s => s.acceptFriendRequest);
  const rejectFriendRequest = useAppStore(s => s.rejectFriendRequest);
  const removeFriend = useAppStore(s => s.removeFriend);
  const inviteTrade = useAppStore(s => s.inviteTrade);

  const [displayName, setDisplayName] = useState(accountKey);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [memoryCount, setMemoryCount] = useState(0);
  const [podiumCards, setPodiumCards] = useState<(CatCard | null)[]>([]);
  const [status, setStatus] = useState<FriendshipStatus>('none');
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    if (!authToken) {
      setError('Not connected to server');
      return;
    }
    try {
      const res = await onlineProfile(authToken, accountKey);
      setDisplayName(res.profile.displayName);
      setAvatarUri(res.profile.avatarUri);
      setMemoryCount(res.profile.memoryCount);
      setPodiumCards(res.profile.podiumCards || []);
      setStatus(res.friendship);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Profile not found');
    }
  };

  useEffect(() => {
    void reload();
  }, [authToken, accountKey]);

  const cardWidth = Math.min((width - spacing.screen * 2 - 24) / 3, 110);

  const podiumDisplay = useMemo(
    () =>
      PODIUM_LAYOUT.map(s => ({
        ...s,
        card: podiumCards[s.slot] ?? null,
      })),
    [podiumCards],
  );

  const onAddFriend = async () => {
    const result = await sendFriendRequest(accountKey);
    Alert.alert('SnapDex', result.message);
    void reload();
  };

  const onAccept = async () => {
    const result = await acceptFriendRequest(accountKey);
    Alert.alert('SnapDex', result.message);
    void reload();
  };

  const onReject = async () => {
    const result = await rejectFriendRequest(accountKey);
    Alert.alert('SnapDex', result.message);
    void reload();
  };

  const onRemove = () => {
    Alert.alert('Remove friend?', displayName, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const result = await removeFriend(accountKey);
          Alert.alert('SnapDex', result.message);
          void reload();
        },
      },
    ]);
  };

  if (error) {
    return (
      <SoftBackground>
        <Header
          title="Profile"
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

  return (
    <SoftBackground>
      <Header
        title={displayName}
        left={
          <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <View style={styles.avatarWrap}>
          {avatarUri ? (
            <Image source={{uri: avatarUri}} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarLetter}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.meta}>
            {memoryCount} memories · @{accountKey}
          </Text>
        </View>

        {status === 'none' ? (
          <Button title="Add friend" onPress={onAddFriend} style={styles.action} />
        ) : null}
        {status === 'outgoing' ? (
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>Request sent</Text>
          </View>
        ) : null}
        {status === 'incoming' ? (
          <View style={styles.rowActions}>
            <Button title="Accept" onPress={onAccept} style={styles.halfBtn} />
            <Button
              title="Decline"
              variant="ghost"
              onPress={onReject}
              style={styles.halfBtn}
            />
          </View>
        ) : null}
        {status === 'friends' ? (
          <View style={styles.friendBlock}>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>Friends</Text>
            </View>
            <Button
              title="Trade"
              onPress={async () => {
                const result = await inviteTrade(accountKey);
                if (!result.ok) {
                  Alert.alert('SnapDex', result.message);
                  return;
                }
                if (result.tradeId) {
                  if (result.message?.includes('in progress')) {
                    navigation.navigate('Trade', {tradeId: result.tradeId});
                    return;
                  }
                  Alert.alert('Trade invite sent', result.message, [
                    {
                      text: 'Open table',
                      onPress: () =>
                        navigation.navigate('Trade', {
                          tradeId: result.tradeId!,
                        }),
                    },
                    {text: 'OK'},
                  ]);
                }
              }}
              style={styles.action}
            />
            <Button
              title="Remove friend"
              variant="ghost"
              onPress={onRemove}
              style={styles.action}
            />
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Podium</Text>
        <Text style={styles.sectionHint}>Their top showcase memories</Text>

        <View style={styles.podiumRow}>
          {podiumDisplay.map(item => (
            <View
              key={item.slot}
              style={[styles.podiumCol, {paddingTop: item.heightBoost}]}>
              <Text style={styles.rankBadge}>#{item.rank}</Text>
              <View
                style={[
                  styles.slot,
                  item.slot === 1 && styles.slotCenter,
                  {width: cardWidth},
                ]}>
                {item.card ? (
                  <MemoryCard
                    rarity={item.card.rarity}
                    imageUri={
                      item.card.imageUri ??
                      'https://vm-memory-photo-collectibles.vusercontent.net/memories/santorini.png'
                    }
                    title={item.card.name}
                    location={memoryLocation(item.card)}
                    score={scoreForCard(item.card)}
                    width={cardWidth}
                    showStats={false}
                    enableSpin={false}
                  />
                ) : (
                  <View
                    style={[
                      styles.emptySlot,
                      {width: cardWidth, height: cardWidth / (3 / 4.3)},
                    ]}>
                    <Text style={styles.emptyLabel}>Empty</Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SoftBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.screen,
    paddingBottom: 40,
    alignItems: 'center',
  },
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
  avatarWrap: {alignItems: 'center', marginTop: spacing.md, gap: spacing.sm},
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.full,
    borderWidth: 3,
    borderColor: colors.primaryContainer,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: typography.size.hero,
    fontWeight: typography.weight.bold,
    color: colors.onPrimary,
  },
  name: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  meta: {
    fontSize: typography.size.sm,
    color: colors.textMuted,
  },
  action: {marginTop: spacing.md, alignSelf: 'stretch'},
  halfBtn: {flex: 1},
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    alignSelf: 'stretch',
  },
  friendBlock: {alignSelf: 'stretch', alignItems: 'center', gap: spacing.sm},
  statusPill: {
    marginTop: spacing.md,
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  statusText: {
    color: colors.onSecondaryContainer,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  sectionTitle: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  sectionHint: {
    alignSelf: 'stretch',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    color: colors.textMuted,
    fontSize: typography.size.sm,
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  podiumCol: {alignItems: 'center'},
  rankBadge: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.primary,
    marginBottom: 4,
  },
  slot: {alignItems: 'center'},
  slotCenter: {transform: [{scale: 1.05}]},
  emptySlot: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  emptyLabel: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
  },
});

export default PublicProfileScreen;
