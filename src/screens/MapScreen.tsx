import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useNavigation} from '@react-navigation/native';
import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
import {Header, SoftBackground} from '../components';
import {useAppStore, type FriendshipStatus, type PublicProfile} from '../store/useAppStore';
import {
  dayKey,
  EXPLORE_ZONES,
  questsForDay,
  questsFromOtherDays,
  type QuestDef,
} from '../data/quests';
import {
  onlineFriendsBundle,
  onlinePeople,
  onlineTrades,
} from '../api/online';
import type {ApiTradeSession} from '../api/client';
import {displayImageUri} from '../api/media';
import {
  formatInviteCodeDisplay,
  normalizeInviteCode,
} from '../utils/inviteCode';
import {animation, borderRadius, colors, shadows, spacing, typography} from '../theme';
import type {MainTabParamList, RootStackParamList} from '../navigation/types';

type MapTab = 'map' | 'quests' | 'friends' | 'people';

const MAP_TABS: {key: MapTab; label: string}[] = [
  {key: 'map', label: 'Map'},
  {key: 'quests', label: 'Quests'},
  {key: 'friends', label: 'Friends'},
  {key: 'people', label: 'People'},
];

const PINS = [
  {id: '1', top: '40%', left: '58%', label: 'Epic Find', emoji: '⭐', color: colors.primaryContainer, size: 40},
  {id: '2', top: '58%', left: '28%', label: 'Dog Spot', emoji: '🐾', color: colors.secondaryContainer, size: 34},
  {id: '3', top: '72%', left: '72%', label: 'Oasis', emoji: '🌳', color: colors.tertiaryFixed, size: 46},
];

const MEMORY_SLOTS = [
  {top: '28%', left: '18%'},
  {top: '34%', left: '38%'},
  {top: '30%', left: '56%'},
  {top: '42%', left: '22%'},
  {top: '38%', left: '48%'},
  {top: '46%', left: '64%'},
];

function TabChip({
  label,
  active,
  badge,
  onPress,
}: {
  label: string;
  active: boolean;
  badge?: number;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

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
        style={[styles.chip, active && styles.chipActive]}>
        <Text style={[styles.chipText, active && styles.chipTextActive]}>
          {label}
        </Text>
        {badge && badge > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

function PersonRow({
  profile,
  right,
  onPress,
}: {
  profile: PublicProfile;
  right?: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.personRow, shadows.sm]}>
      {profile.avatarUri ? (
        <Image source={{uri: profile.avatarUri}} style={styles.personAvatar} />
      ) : (
        <View style={styles.personAvatarFallback}>
          <Text style={styles.personLetter}>
            {profile.displayName.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <View style={styles.personMeta}>
        <Text style={styles.personName} numberOfLines={1}>
          {profile.displayName}
        </Text>
        <Text style={styles.personSub} numberOfLines={1}>
          {profile.online ? '● Çevrimiçi · ' : ''}
          {profile.memoryCount} memories · @{profile.key}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

export function MapScreen() {
  const tabNavigation =
    useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const prismBalance = useAppStore(s => s.prismBalance);
  const cards = useAppStore(s => s.cards);
  const selectCard = useAppStore(s => s.selectCard);
  const ensureDailyQuests = useAppStore(s => s.ensureDailyQuests);
  const setActiveQuest = useAppStore(s => s.setActiveQuest);
  const activeQuestId = useAppStore(s => s.activeQuestId);
  const questProgress = useAppStore(s => s.questProgress);
  const questCompletedIds = useAppStore(s => s.questCompletedIds);
  const zonesVisitedToday = useAppStore(s => s.zonesVisitedToday);
  const xpBalance = useAppStore(s => s.xpBalance);
  const authToken = useAppStore(s => s.authToken);
  const activeAccountKey = useAppStore(s => s.activeAccountKey);
  const sendFriendRequest = useAppStore(s => s.sendFriendRequest);
  const acceptFriendRequest = useAppStore(s => s.acceptFriendRequest);
  const rejectFriendRequest = useAppStore(s => s.rejectFriendRequest);
  const acceptTradeInvite = useAppStore(s => s.acceptTradeInvite);
  const rejectTradeInvite = useAppStore(s => s.rejectTradeInvite);
  const cancelTrade = useAppStore(s => s.cancelTrade);
  const refreshFromServer = useAppStore(s => s.refreshFromServer);

  const [tab, setTab] = useState<MapTab>('map');
  const [peopleQuery, setPeopleQuery] = useState('');
  const [people, setPeople] = useState<PublicProfile[]>([]);
  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [incoming, setIncoming] = useState<PublicProfile[]>([]);
  const [statuses, setStatuses] = useState<Record<string, FriendshipStatus>>(
    {},
  );
  const [trades, setTrades] = useState<ApiTradeSession[]>([]);
  const [socialError, setSocialError] = useState<string | null>(null);
  const [socialRefreshing, setSocialRefreshing] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const socialLoadSeq = useRef(0);
  const fog = useSharedValue(0.7);

  const filteredPeople = useMemo(() => {
    const q = peopleQuery.trim().toLowerCase();
    if (!q) {
      return people;
    }
    return people.filter(
      p =>
        p.displayName.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q),
    );
  }, [people, peopleQuery]);

  useEffect(() => {
    ensureDailyQuests();
  }, [ensureDailyQuests]);

  const dailyQuests = useMemo(
    () => questsForDay(dayKey()),
    [questCompletedIds, questProgress],
  );
  const otherDayQuests = useMemo(
    () => questsFromOtherDays(dayKey()),
    [questCompletedIds, questProgress],
  );

  const startQuest = (quest: QuestDef) => {
    setActiveQuest(quest.id);
    Alert.alert(
      `${quest.emoji} ${quest.title}`,
      `${quest.description}\n\nÖdül: ${quest.rewardLabel}\n\nKameraya geçip anını yakala!`,
      [
        {text: 'Later', style: 'cancel'},
        {
          text: 'Snap now →',
          onPress: () => tabNavigation.navigate('Camera'),
        },
      ],
    );
  };

  const previewOtherDayQuest = (quest: QuestDef, whenLabel: string) => {
    Alert.alert(
      `${quest.emoji} ${quest.title}`,
      `${quest.description}\n\nÖdül: ${quest.rewardLabel}\n\nBu görev ${whenLabel.toLowerCase()} aktif olacak. Bugün yalnızca günlük 5 görevi tamamlayabilirsin.`,
      [{text: 'Tamam'}],
    );
  };

  const loadSocial = async (opts?: {pull?: boolean}) => {
    if (!authToken) {
      setSocialError('Sunucuya bağlı değil — çıkış yapıp tekrar giriş dene.');
      return;
    }
    const seq = ++socialLoadSeq.current;
    if (opts?.pull) {
      setSocialRefreshing(true);
    }
    try {
      const [users, bundle, pendingTrades] = await Promise.all([
        onlinePeople(authToken, peopleQuery.trim() || undefined),
        onlineFriendsBundle(authToken),
        onlineTrades(authToken),
      ]);
      if (seq !== socialLoadSeq.current) {
        return;
      }
      setPeople(
        users.map(u => ({
          key: u.key,
          displayName: u.displayName,
          avatarUri: u.avatarUri,
          memoryCount: u.memoryCount,
          podiumCards: u.podiumCards,
          online: !!u.online,
          lastSeenAt: u.lastSeenAt ?? null,
        })),
      );
      setFriends(
        bundle.friends.map(u => ({
          key: u.key,
          displayName: u.displayName,
          avatarUri: u.avatarUri,
          memoryCount: u.memoryCount,
          podiumCards: u.podiumCards,
          online: !!u.online,
          lastSeenAt: u.lastSeenAt ?? null,
        })),
      );
      setIncoming(
        bundle.incoming.map(u => ({
          key: u.key,
          displayName: u.displayName,
          avatarUri: u.avatarUri,
          memoryCount: u.memoryCount,
          podiumCards: u.podiumCards,
          online: !!u.online,
          lastSeenAt: u.lastSeenAt ?? null,
        })),
      );
      const nextStatuses: Record<string, FriendshipStatus> = {};
      for (const f of bundle.friends) {
        nextStatuses[f.key] = 'friends';
      }
      for (const f of bundle.incoming) {
        nextStatuses[f.key] = 'incoming';
      }
      for (const f of bundle.outgoing) {
        nextStatuses[f.key] = 'outgoing';
      }
      setStatuses(nextStatuses);
      setTrades(pendingTrades);
      setSocialError(null);
    } catch (e) {
      if (seq !== socialLoadSeq.current) {
        return;
      }
      setSocialError(
        e instanceof Error ? e.message : 'Could not load social data',
      );
    } finally {
      if (seq === socialLoadSeq.current) {
        setSocialRefreshing(false);
      }
    }
  };

  useEffect(() => {
    if (tab === 'friends' || tab === 'people') {
      void loadSocial();
      const t = setInterval(() => {
        void loadSocial();
      }, 3000);
      return () => clearInterval(t);
    }
  }, [tab, authToken, peopleQuery]);

  const memoryPins = useMemo(
    () =>
      cards
        .filter(c => !!c.imageUri)
        .slice(0, MEMORY_SLOTS.length)
        .map((card, index) => ({
          card,
          ...MEMORY_SLOTS[index],
        })),
    [cards],
  );

  useEffect(() => {
    fog.value = withRepeat(
      withTiming(0.95, {duration: 4000, easing: Easing.inOut(Easing.ease)}),
      -1,
      true,
    );
  }, [fog]);

  const fogStyle = useAnimatedStyle(() => ({opacity: fog.value}));

  const goProfile = (accountKey: string) => {
    const parent =
      tabNavigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    parent?.navigate('PublicProfile', {accountKey});
  };

  const onSendRequest = async (key: string) => {
    const result = await sendFriendRequest(key);
    Alert.alert('SnapDex', result.message);
    void loadSocial();
  };

  const myInviteCode = formatInviteCodeDisplay(activeAccountKey || '');

  const copyInviteCode = async () => {
    if (!myInviteCode) {
      return;
    }
    await Clipboard.setStringAsync(myInviteCode);
    Alert.alert('SnapDex', `Kod kopyalandı: ${myInviteCode}`);
  };

  const shareInviteCode = async () => {
    if (!myInviteCode) {
      return;
    }
    try {
      await Share.share({
        message: `SnapDex’te arkadaş olalım! Kodum: ${myInviteCode}\nUygulamada Friends → kod ile ekle.`,
      });
    } catch {
      // dismissed
    }
  };

  const addByInviteCode = async () => {
    const code = normalizeInviteCode(inviteInput);
    if (code.length < 2) {
      Alert.alert('SnapDex', 'Geçerli bir arkadaş kodu gir.');
      return;
    }
    if (code === normalizeInviteCode(activeAccountKey || '')) {
      Alert.alert('SnapDex', 'Kendi kodunu ekleyemezsin.');
      return;
    }
    const result = await sendFriendRequest(code);
    Alert.alert('SnapDex', result.message);
    if (result.ok) {
      setInviteInput('');
    }
    void loadSocial();
  };

  const onAccept = async (key: string) => {
    const result = await acceptFriendRequest(key);
    Alert.alert('SnapDex', result.message);
    void loadSocial();
  };

  const onReject = async (key: string) => {
    const result = await rejectFriendRequest(key);
    Alert.alert('SnapDex', result.message);
    void loadSocial();
  };

  const goTrade = (tradeId: string) => {
    const parent =
      tabNavigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    parent?.navigate('Trade', {tradeId});
  };

  const onAcceptTradeInvite = async (id: string) => {
    const result = await acceptTradeInvite(id);
    Alert.alert('SnapDex', result.message);
    if (result.ok) {
      goTrade(id);
    }
    void loadSocial();
  };

  const onRejectTradeInvite = async (id: string) => {
    const result = await rejectTradeInvite(id);
    Alert.alert('SnapDex', result.message);
    void loadSocial();
  };

  const onCancelTrade = async (id: string) => {
    const result = await cancelTrade(id);
    Alert.alert('SnapDex', result.message);
    void loadSocial();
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

      <View style={styles.tabShell}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}>
          {MAP_TABS.map(item => (
            <TabChip
              key={item.key}
              label={item.label}
              active={tab === item.key}
              badge={
                item.key === 'friends'
                  ? incoming.length +
                    trades.filter(t => t.direction === 'incoming').length
                  : undefined
              }
              onPress={() => setTab(item.key)}
            />
          ))}
        </ScrollView>
      </View>

      {tab === 'map' ? (
        <>
          <View style={styles.searchShell}>
            <Pressable
              onPress={() => startQuest(dailyQuests.featured)}
              style={[styles.questHero, shadows.md]}>
              <View style={styles.questHeroTop}>
                <Text style={styles.questHeroEyebrow}>🎯 Bugünün Görevi</Text>
                {questCompletedIds.includes(dailyQuests.featured.id) ? (
                  <View style={styles.donePill}>
                    <Text style={styles.donePillText}>Done ✓</Text>
                  </View>
                ) : (
                  <Text style={styles.questHeroCta}>Snap →</Text>
                )}
              </View>
              <Text style={styles.questHeroTitle}>
                {dailyQuests.featured.emoji} {dailyQuests.featured.title}
              </Text>
              <Text style={styles.questHeroBody} numberOfLines={2}>
                {dailyQuests.featured.description}
              </Text>
              <Text style={styles.questHeroReward}>
                Ödül: {dailyQuests.featured.rewardLabel}
              </Text>
            </Pressable>
          </View>

          <View style={styles.mapCanvas}>
            <View style={styles.pathA} />
            <View style={styles.pathB} />
            <View style={styles.pathC} />

            <Animated.View style={[styles.fog, fogStyle]} />
            <View style={[styles.zoneChip, shadows.sm]}>
              <Text style={styles.zoneText}>
                Uncharted — {zonesVisitedToday.length}/5 GPS zones today
              </Text>
            </View>

            {EXPLORE_ZONES.map(zone => {
              const visited = zonesVisitedToday.includes(zone.id);
              return (
                <View
                  key={zone.id}
                  style={[
                    styles.questZone,
                    shadows.sm,
                    {
                      top: zone.top as `${number}%`,
                      left: zone.left as `${number}%`,
                      opacity: visited ? 1 : 0.75,
                    },
                  ]}>
                  <Text style={styles.questZoneEmoji}>{zone.emoji}</Text>
                  <Text style={styles.questZoneLabel} numberOfLines={1}>
                    {zone.label}
                  </Text>
                </View>
              );
            })}

            {memoryPins.map((pin, index) => (
              <Pressable
                key={`${pin.card.id}-${index}`}
                onPress={() => {
                  selectCard(pin.card.id);
                  tabNavigation.navigate('Collection');
                }}
                style={[
                  styles.memoryPin,
                  shadows.md,
                  {top: pin.top as `${number}%`, left: pin.left as `${number}%`},
                ]}>
                {displayImageUri(pin.card) ? (
                  <Image
                    source={{uri: displayImageUri(pin.card)}}
                    style={styles.memoryThumb}
                  />
                ) : (
                  <Text style={styles.pinEmoji}>{pin.card.emoji}</Text>
                )}
                <View style={styles.memoryBadge}>
                  <Text style={styles.memoryBadgeText}>
                    {pin.card.rarity.charAt(0).toUpperCase()}
                  </Text>
                </View>
              </Pressable>
            ))}

            {PINS.map((pin, index) => (
              <BouncePin key={pin.id} pin={pin} delay={index * 400} />
            ))}
          </View>
        </>
      ) : null}

      {tab === 'quests' ? (
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>🎯 Günlük Görevler</Text>
          <Text style={styles.sectionHint}>
            Her gün 5 görev: 1 ana + 4 yan. Diğer günlerin görevleri aşağıda
            önizlenir. 30 günde ~3–4 kartı Iconic yapacak XP birikebilir —
            Prisms ile daha hızlı gidersin.
          </Text>

          <Text style={styles.questSectionLabel}>Bugünün görevi</Text>
          <QuestCard
            quest={dailyQuests.featured}
            featured
            progress={questProgress[dailyQuests.featured.id] ?? 0}
            done={questCompletedIds.includes(dailyQuests.featured.id)}
            active={activeQuestId === dailyQuests.featured.id}
            onPress={() => startQuest(dailyQuests.featured)}
          />

          <Text style={[styles.questSectionLabel, styles.sectionGap]}>
            Yan görevler
          </Text>
          {dailyQuests.side.map(quest => (
            <QuestCard
              key={quest.id}
              quest={quest}
              progress={questProgress[quest.id] ?? 0}
              done={questCompletedIds.includes(quest.id)}
              active={activeQuestId === quest.id}
              onPress={() => startQuest(quest)}
            />
          ))}

          <Text style={[styles.questSectionLabel, styles.sectionGap]}>
            Diğer günlerin görevleri
          </Text>
          {otherDayQuests.map(({quest, whenLabel}) => (
            <QuestCard
              key={`${whenLabel}-${quest.id}`}
              quest={quest}
              progress={0}
              done={false}
              active={false}
              lockedHint={whenLabel}
              onPress={() => previewOtherDayQuest(quest, whenLabel)}
            />
          ))}
        </ScrollView>
      ) : null}

      {tab === 'friends' ? (
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={socialRefreshing}
              onRefresh={() => void loadSocial({pull: true})}
              tintColor={colors.primaryContainer}
              colors={[colors.primaryContainer]}
            />
          }>
          {socialError ? <Text style={styles.empty}>{socialError}</Text> : null}
          <Pressable onPress={() => void loadSocial()} style={styles.refreshBtn}>
            <Text style={styles.refreshText}>↻ Yenile</Text>
          </Pressable>

          <Text style={styles.sectionTitle}>Arkadaş kodu</Text>
          <View style={[styles.inviteBox, shadows.sm]}>
            <Text style={styles.inviteLabel}>Senin kodun</Text>
            <Text style={styles.inviteCode}>{myInviteCode || '—'}</Text>
            <View style={styles.inviteActions}>
              <Pressable onPress={() => void copyInviteCode()} style={styles.acceptBtn}>
                <Text style={styles.acceptText}>Kopyala</Text>
              </Pressable>
              <Pressable onPress={() => void shareInviteCode()} style={styles.addBtn}>
                <Text style={styles.addText}>Paylaş</Text>
              </Pressable>
            </View>
            <Text style={[styles.inviteLabel, styles.sectionGap]}>
              Kod ile ekle
            </Text>
            <TextInput
              value={inviteInput}
              onChangeText={setInviteInput}
              placeholder="ARKADAS_KODU"
              placeholderTextColor="rgba(88,65,64,0.45)"
              autoCapitalize="characters"
              autoCorrect={false}
              style={styles.inviteInput}
            />
            <Pressable onPress={() => void addByInviteCode()} style={styles.acceptBtn}>
              <Text style={styles.acceptText}>İstek gönder</Text>
            </Pressable>
          </View>

          <Text style={[styles.sectionTitle, styles.sectionGap]}>Trades</Text>
          {trades.length === 0 ? (
            <Text style={styles.empty}>No active trades.</Text>
          ) : (
            trades.map(trade => {
              const isInvite = trade.status === 'invited';
              const title = isInvite
                ? trade.direction === 'incoming'
                  ? `${trade.partnerDisplayName} invited you`
                  : `Invite to ${trade.partnerDisplayName}`
                : `Table with ${trade.partnerDisplayName}`;
              return (
                <Pressable
                  key={trade.id}
                  onPress={() => {
                    if (trade.status === 'negotiating') {
                      goTrade(trade.id);
                    }
                  }}
                  style={[styles.personRow, shadows.sm]}>
                  <View style={styles.personMeta}>
                    <Text style={styles.personName}>{title}</Text>
                    <Text style={styles.personSub}>
                      {isInvite
                        ? trade.direction === 'incoming'
                          ? 'Accept to open the trade table'
                          : 'Waiting for them…'
                        : 'Tap to open table'}
                    </Text>
                  </View>
                  {isInvite && trade.direction === 'incoming' ? (
                    <View style={styles.inlineActions}>
                      <Pressable
                        onPress={() => onAcceptTradeInvite(trade.id)}
                        style={styles.acceptBtn}>
                        <Text style={styles.acceptText}>Accept</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => onRejectTradeInvite(trade.id)}
                        style={styles.declineBtn}>
                        <Text style={styles.declineText}>Decline</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => onCancelTrade(trade.id)}
                      style={styles.declineBtn}>
                      <Text style={styles.declineText}>
                        {isInvite ? 'Cancel' : '✕'}
                      </Text>
                    </Pressable>
                  )}
                </Pressable>
              );
            })
          )}

          <Text style={[styles.sectionTitle, styles.sectionGap]}>
            Friend requests
          </Text>
          {incoming.length === 0 ? (
            <Text style={styles.empty}>No pending requests.</Text>
          ) : (
            incoming.map(profile => (
              <PersonRow
                key={profile.key}
                profile={profile}
                onPress={() => goProfile(profile.key)}
                right={
                  <View style={styles.inlineActions}>
                    <Pressable
                      onPress={() => onAccept(profile.key)}
                      style={styles.acceptBtn}>
                      <Text style={styles.acceptText}>Accept</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => onReject(profile.key)}
                      style={styles.declineBtn}>
                      <Text style={styles.declineText}>Decline</Text>
                    </Pressable>
                  </View>
                }
              />
            ))
          )}

          <Text style={[styles.sectionTitle, styles.sectionGap]}>Friends</Text>
          {friends.length === 0 ? (
            <Text style={styles.empty}>
              Arkadaş listesi boş. People sekmesinden Add’e bas, diğer telefon
              Friends’ten Accept etsin.
            </Text>
          ) : (
            friends.map(profile => (
              <PersonRow
                key={profile.key}
                profile={profile}
                onPress={() => goProfile(profile.key)}
              />
            ))
          )}
        </ScrollView>
      ) : null}

      {tab === 'people' ? (
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={socialRefreshing}
              onRefresh={() => void loadSocial({pull: true})}
              tintColor={colors.primaryContainer}
              colors={[colors.primaryContainer]}
            />
          }>
          <Text style={styles.sectionTitle}>All explorers</Text>
          <Text style={styles.sectionHint}>
            Everyone who logged into the cloud server. Tap Add, then they Accept
            in Friends.
          </Text>
          <Pressable onPress={() => void loadSocial()} style={styles.refreshBtn}>
            <Text style={styles.refreshText}>↻ Yenile</Text>
          </Pressable>
          <View style={[styles.peopleSearch, shadows.sm]}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              value={peopleQuery}
              onChangeText={setPeopleQuery}
              placeholder="Search people..."
              placeholderTextColor="rgba(88,65,64,0.45)"
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              style={styles.peopleSearchInput}
            />
          </View>
          {socialError ? <Text style={styles.empty}>{socialError}</Text> : null}
          {people.length === 0 ? (
            <Text style={styles.empty}>
              {socialError ||
                'Henüz kimse yok. İki telefonda da çıkış yapıp farklı isimlerle tekrar giriş yap, sonra Yenile.’ye bas.'}
            </Text>
          ) : filteredPeople.length === 0 ? (
            <Text style={styles.empty}>
              No one matches “{peopleQuery.trim()}”.
            </Text>
          ) : (
            filteredPeople.map(profile => {
              const status = statuses[profile.key] || 'none';
              let right: React.ReactNode = null;
              if (status === 'none') {
                right = (
                  <Pressable
                    onPress={() => onSendRequest(profile.key)}
                    style={styles.addBtn}>
                    <Text style={styles.addText}>Add</Text>
                  </Pressable>
                );
              } else if (status === 'outgoing') {
                right = (
                  <View style={styles.pendingPill}>
                    <Text style={styles.pendingText}>Sent</Text>
                  </View>
                );
              } else if (status === 'incoming') {
                right = (
                  <Pressable
                    onPress={() => onAccept(profile.key)}
                    style={styles.acceptBtn}>
                    <Text style={styles.acceptText}>Accept</Text>
                  </Pressable>
                );
              } else if (status === 'friends') {
                right = (
                  <View style={styles.pendingPill}>
                    <Text style={styles.pendingText}>Friends</Text>
                  </View>
                );
              }
              return (
                <PersonRow
                  key={profile.key}
                  profile={profile}
                  onPress={() => goProfile(profile.key)}
                  right={right}
                />
              );
            })
          )}
        </ScrollView>
      ) : null}
    </SoftBackground>
  );
}

function QuestCard({
  quest,
  featured,
  progress,
  done,
  active,
  lockedHint,
  onPress,
}: {
  quest: QuestDef;
  featured?: boolean;
  progress: number;
  done: boolean;
  active: boolean;
  lockedHint?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.questCard,
        shadows.sm,
        featured && styles.questCardFeatured,
        active && styles.questCardActive,
        done && styles.questCardDone,
      ]}>
      <View style={styles.questCardHeader}>
        <Text style={styles.questCardEmoji}>{quest.emoji}</Text>
        <View style={styles.questCardMeta}>
          <Text style={styles.questCardTitle}>{quest.title}</Text>
          <Text style={styles.questCardBody}>{quest.description}</Text>
        </View>
      </View>
      <View style={styles.questCardFooter}>
        <Text style={styles.questCardReward}>{quest.rewardLabel}</Text>
        <Text style={styles.questCardProg}>
          {done
            ? 'Tamam ✓'
            : active
              ? `Aktif · ${Math.min(progress, quest.target)}/${quest.target}`
              : `${Math.min(progress, quest.target)}/${quest.target}`}
        </Text>
      </View>
      {lockedHint && !done ? (
        <Text style={styles.questLocked}>{lockedHint}</Text>
      ) : null}
    </Pressable>
  );
}

function BouncePin({
  pin,
  delay,
}: {
  pin: (typeof PINS)[number];
  delay: number;
}) {
  const y = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      y.value = withRepeat(
        withTiming(1, {duration: 1600, easing: Easing.inOut(Easing.sin)}),
        -1,
        true,
      );
    }, delay);
    return () => clearTimeout(t);
  }, [delay, y]);

  const style = useAnimatedStyle(() => ({
    transform: [{translateY: -y.value * 10}],
  }));

  return (
    <Animated.View
      style={[
        styles.pinWrap,
        {top: pin.top as `${number}%`, left: pin.left as `${number}%`},
        style,
      ]}>
      <View
        style={[
          styles.pin,
          shadows.md,
          {
            width: pin.size,
            height: pin.size,
            backgroundColor: pin.color,
          },
        ]}>
        <Text style={styles.pinEmoji}>{pin.emoji}</Text>
      </View>
      <View style={styles.pinLabel}>
        <Text style={styles.pinLabelText}>{pin.label}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tabShell: {
    marginTop: 100,
    paddingLeft: spacing.screen,
    zIndex: 5,
  },
  filters: {
    gap: spacing.sm,
    paddingRight: spacing.screen,
    paddingBottom: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
  },
  chipActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.onPrimary,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.onPrimary,
    fontSize: 10,
    fontWeight: typography.weight.bold,
  },
  searchShell: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.screen,
    zIndex: 5,
  },
  questHero: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.primaryContainer,
  },
  questHeroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  questHeroEyebrow: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primary,
    letterSpacing: 0.4,
  },
  questHeroCta: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.primaryContainer,
  },
  donePill: {
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  donePillText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.onSecondaryContainer,
  },
  questHeroTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.extrabold,
    color: colors.text,
    marginBottom: 4,
  },
  questHeroBody: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  questHeroReward: {
    marginTop: 8,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  questSectionLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.xs,
  },
  questCard: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    marginBottom: spacing.sm,
  },
  questCardFeatured: {
    borderColor: colors.primaryContainer,
    backgroundColor: 'rgba(255,107,107,0.06)',
  },
  questCardActive: {
    borderColor: colors.secondary,
  },
  questCardDone: {
    opacity: 0.72,
  },
  questCardHeader: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  questCardEmoji: {fontSize: 28, marginTop: 2},
  questCardMeta: {flex: 1, minWidth: 0},
  questCardTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  questCardBody: {
    marginTop: 4,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  questCardFooter: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  questCardReward: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  questCardProg: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.textMuted,
  },
  questLocked: {
    marginTop: 6,
    fontSize: typography.size.xs,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  questZone: {
    position: 'absolute',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: borderRadius.md,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.secondaryContainer,
    zIndex: 3,
    maxWidth: 90,
  },
  questZoneEmoji: {fontSize: 16},
  questZoneLabel: {
    fontSize: 9,
    fontWeight: typography.weight.bold,
    color: colors.text,
    marginTop: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderRadius: borderRadius.full,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: colors.glassBorder,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  searchIcon: {fontSize: 18},
  searchInput: {
    flex: 1,
    fontSize: typography.size.md,
    color: colors.text,
    padding: 0,
  },
  prismMini: {
    backgroundColor: 'rgba(255,107,107,0.12)',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  prismMiniText: {
    color: colors.primary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.sm,
  },
  mapCanvas: {
    flex: 1,
    marginTop: spacing.md,
    marginBottom: 110,
    marginHorizontal: spacing.screen,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
  },
  pathA: {
    position: 'absolute',
    top: '18%',
    left: '5%',
    right: '10%',
    height: 3,
    backgroundColor: colors.secondaryFixedDim,
    opacity: 0.45,
    borderRadius: borderRadius.full,
    transform: [{rotate: '-8deg'}],
  },
  pathB: {
    position: 'absolute',
    top: '42%',
    left: '8%',
    right: '5%',
    height: 4,
    backgroundColor: colors.surfaceVariant,
    opacity: 0.7,
    borderRadius: borderRadius.full,
    transform: [{rotate: '4deg'}],
  },
  pathC: {
    position: 'absolute',
    top: '68%',
    left: '0%',
    right: '15%',
    height: 3,
    backgroundColor: colors.secondaryContainer,
    opacity: 0.4,
    borderRadius: borderRadius.full,
    transform: [{rotate: '-3deg'}],
  },
  fog: {
    position: 'absolute',
    top: '16%',
    left: '6%',
    width: 180,
    height: 180,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(251, 227, 106, 0.45)',
  },
  zoneChip: {
    position: 'absolute',
    top: '22%',
    left: '12%',
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    transform: [{rotate: '-12deg'}],
  },
  zoneText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.onTertiaryFixed,
  },
  pinWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  pin: {
    borderRadius: borderRadius.full,
    borderWidth: 2,
    borderColor: colors.surfaceLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinEmoji: {fontSize: 16},
  pinLabel: {
    marginTop: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  pinLabelText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.text,
  },
  memoryPin: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    borderColor: colors.surfaceLowest,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  memoryThumb: {width: '100%', height: '100%'},
  memoryBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memoryBadgeText: {
    color: colors.onPrimary,
    fontSize: 9,
    fontWeight: typography.weight.bold,
  },
  listScroll: {flex: 1, marginTop: spacing.sm},
  listContent: {
    paddingHorizontal: spacing.screen,
    paddingBottom: 120,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  sectionGap: {marginTop: spacing.lg},
  sectionHint: {
    fontSize: typography.size.sm,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  refreshBtn: {
    alignSelf: 'flex-start',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
  },
  refreshText: {
    color: colors.primary,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  inviteBox: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  inviteLabel: {
    fontSize: typography.size.sm,
    color: colors.textMuted,
    fontWeight: typography.weight.semibold,
  },
  inviteCode: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.extrabold,
    color: colors.primary,
    letterSpacing: 1,
  },
  inviteActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  inviteInput: {
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.md,
    color: colors.text,
    backgroundColor: colors.background,
  },
  peopleSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  peopleSearchInput: {
    flex: 1,
    fontSize: typography.size.md,
    color: colors.text,
    padding: 0,
  },
  empty: {
    color: colors.textMuted,
    fontSize: typography.size.sm,
    marginBottom: spacing.sm,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceLowest,
    borderRadius: borderRadius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.surfaceVariant,
  },
  personAvatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
  },
  personAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personLetter: {
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.lg,
  },
  personMeta: {flex: 1, minWidth: 0},
  personName: {
    fontWeight: typography.weight.bold,
    color: colors.text,
    fontSize: typography.size.md,
  },
  personSub: {
    color: colors.textMuted,
    fontSize: typography.size.xs,
    marginTop: 2,
  },
  inlineActions: {flexDirection: 'row', gap: 6},
  acceptBtn: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  acceptText: {
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.xs,
  },
  declineBtn: {
    backgroundColor: colors.surfaceHigh,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  declineText: {
    color: colors.textSecondary,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.xs,
  },
  addBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  addText: {
    color: colors.onPrimary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.xs,
  },
  pendingPill: {
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  pendingText: {
    color: colors.text,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.xs,
  },
});

export default MapScreen;
