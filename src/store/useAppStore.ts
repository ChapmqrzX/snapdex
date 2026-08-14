import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {CatCard, RarityFilter} from '../types';
import {
  FREE_TRIAL_PRISMS,
  getUpgradeCost,
  getUpgradeXpCost,
  getDeleteRefund,
  MAX_CARD_LEVEL,
  PRISM_PACKAGES,
  rarityForLevel,
  rollScoreForRarity,
} from '../data/mockData';
import {
  applyStreakAmount,
  canClaimDailyReward,
  dailyRewardForDate,
  nextLoginStreak,
  streakMultiplier,
} from '../data/dailyReward';
import {
  dayKey,
  pickRandomZone,
  questsForDay,
  rarityBumpForReward,
  captureMatchesQuest,
  questMissReason,
  type ExploreZoneId,
  type QuestDef,
} from '../data/quests';
import {
  onlineAcceptTradeInvite,
  onlineCancelTrade,
  onlineFriendAccept,
  onlineFriendReject,
  onlineFriendRemove,
  onlineFriendRequest,
  onlineInviteTrade,
  onlineLogin,
  onlineRefresh,
  onlineRejectTradeInvite,
  onlineSync,
} from '../api/online';
import {ensureRemoteCardImages, cardsForServerSync, cardsForLocalPersist, mergeCardsPreservingLocals, repairLocalCardImages} from '../api/media';

export type FriendshipStatus =
  | 'self'
  | 'none'
  | 'outgoing'
  | 'incoming'
  | 'friends';

export type PaywallReason = 'onboarding' | 'depleted' | 'shop';

export type PublicProfile = {
  key: string;
  displayName: string;
  avatarUri: string | null;
  memoryCount: number;
  /** Always length 3; empty podium slots are null */
  podiumCards: (CatCard | null)[];
  online?: boolean;
  lastSeenAt?: string | null;
};

type AccountData = {
  cards: CatCard[];
  prismBalance: number;
  /** Optional in older saves; writeAccount preserves previous */
  xpBalance?: number;
  selectedCardId: string | null;
  hasUsedFreeTrial: boolean;
  avatarUri?: string | null;
  /** Up to 3 showcase card ids for the profile podium */
  podiumCardIds?: (string | null)[];
  /** Shown name (account key stays stable) */
  displayName?: string;
  friendKeys?: string[];
  incomingRequests?: string[];
  outgoingRequests?: string[];
  /** YYYY-MM-DD of last claimed daily login reward */
  dailyRewardClaimedDay?: string;
  /** Consecutive daily login claim streak */
  loginStreak?: number;
};

type PodiumSlots = [string | null, string | null, string | null];

function emptyPodium(): PodiumSlots {
  return [null, null, null];
}

function normalizePodium(ids?: (string | null)[] | null): PodiumSlots {
  const next = emptyPodium();
  if (!ids) {
    return next;
  }
  for (let i = 0; i < 3; i++) {
    next[i] = ids[i] ?? null;
  }
  return next;
}

interface AppState {
  hasCompletedOnboarding: boolean;
  isLoggedIn: boolean;
  activeAccountKey: string | null;
  /** JWT for SnapDex multiplayer API */
  authToken: string | null;
  prismBalance: number;
  /** Free progression from daily quests */
  xpBalance: number;
  cards: CatCard[];
  selectedCardId: string | null;
  rarityFilter: RarityFilter;
  userName: string;
  avatarUri: string | null;
  podiumCardIds: PodiumSlots;
  hasUsedFreeTrial: boolean;
  isPaywallOpen: boolean;
  paywallReason: PaywallReason;
  /** Paid packages bought before login — always applied on next login */
  pendingPrismGrant: number;
  /** Free trial selected before login — applied once per account only */
  pendingFreeTrial: boolean;
  accounts: Record<string, AccountData>;

  /** Exploration quests — resets each calendar day */
  questDayKey: string;
  questProgress: Record<string, number>;
  questCompletedIds: string[];
  activeQuestId: string | null;
  zonesVisitedToday: ExploreZoneId[];
  /** Last day the daily login gift was claimed */
  dailyRewardClaimedDay: string;
  /** Consecutive days claimed (resets after a missed day) */
  loginStreak: number;

  completeOnboarding: () => void;
  resetOnboarding: () => void;
  login: (name?: string) => Promise<{
    ok: boolean;
    message?: string;
    deniedFreeTrial?: boolean;
    appliedPurchase?: number;
  }>;
  logout: () => void;
  syncToServer: () => Promise<void>;
  refreshFromServer: () => Promise<{ok: boolean; message?: string}>;
  setUserName: (name: string) => {ok: boolean; message: string};
  setAvatarUri: (uri: string | null) => void;
  setPodiumCard: (slot: 0 | 1 | 2, cardId: string | null) => void;
  addPrisms: (amount: number) => void;
  spendPrisms: (amount: number) => boolean;
  addCard: (card: CatCard) => void;
  ensureDailyQuests: () => void;
  setActiveQuest: (questId: string | null) => void;
  claimDailyReward: () => {
    ok: boolean;
    message: string;
    streak?: number;
  };
  applyCaptureToQuests: (opts?: {
    tag?: 'historic' | 'park' | 'water' | null;
    cardId?: string;
    zoneId?: ExploreZoneId;
  }) => {
    zoneId: ExploreZoneId;
    completed: {quest: QuestDef; prisms: number; rare: boolean}[];
    message: string;
    missed?: string;
  };
  renameCard: (id: string, name: string) => void;
  deleteCard: (id: string) => {refunded: number};
  selectCard: (id: string | null) => void;
  setRarityFilter: (filter: RarityFilter) => void;
  upgradeCard: (
    id: string,
    payWith?: 'prisms' | 'xp',
  ) => {
    ok: boolean;
    message: string;
    needsPaywall?: boolean;
  };
  openPaywall: (reason?: PaywallReason) => void;
  closePaywall: () => void;
  claimFreeTrial: () => {ok: boolean; message: string};
  purchasePackage: (packageId: string) => {ok: boolean; message: string};
  skipPaywall: () => void;
  listPublicProfiles: () => PublicProfile[];
  getPublicProfile: (accountKey: string) => PublicProfile | null;
  getFriendshipStatus: (accountKey: string) => FriendshipStatus;
  listFriends: () => PublicProfile[];
  listIncomingRequests: () => PublicProfile[];
  sendFriendRequest: (
    accountKey: string,
  ) => Promise<{ok: boolean; message: string}>;
  acceptFriendRequest: (
    accountKey: string,
  ) => Promise<{ok: boolean; message: string}>;
  rejectFriendRequest: (
    accountKey: string,
  ) => Promise<{ok: boolean; message: string}>;
  removeFriend: (
    accountKey: string,
  ) => Promise<{ok: boolean; message: string}>;
  inviteTrade: (
    accountKey: string,
  ) => Promise<{ok: boolean; message: string; tradeId?: string}>;
  acceptTradeInvite: (
    tradeId: string,
  ) => Promise<{ok: boolean; message: string; tradeId?: string}>;
  rejectTradeInvite: (
    tradeId: string,
  ) => Promise<{ok: boolean; message: string}>;
  cancelTrade: (tradeId: string) => Promise<{ok: boolean; message: string}>;
}

function accountKey(name: string) {
  return name.trim().toLowerCase();
}

function cloneCards(cards: CatCard[]): CatCard[] {
  return dedupeCards(cards).map(c => ({
    ...c,
    stats: {...c.stats},
  }));
}

/** Same id twice crashes FlatLists — rename extras so both memories stay. */
function dedupeCards(cards: CatCard[]): CatCard[] {
  const seen = new Set<string>();
  const out: CatCard[] = [];
  for (const card of cards) {
    const base = String(card?.id || '');
    if (!base) {
      const nid = `fix-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      seen.add(nid);
      out.push({...card, id: nid, stats: {...(card.stats || {})}});
      continue;
    }
    if (!seen.has(base)) {
      seen.add(base);
      out.push(card);
      continue;
    }
    let nid = `${base}-${Math.random().toString(36).slice(2, 8)}`;
    while (seen.has(nid)) {
      nid = `${base}-${Math.random().toString(36).slice(2, 8)}`;
    }
    seen.add(nid);
    out.push({...card, id: nid});
  }
  return out;
}

function emptyAccount(prismBalance = 0, displayName = 'Explorer'): AccountData {
  return {
    cards: [],
    prismBalance,
    xpBalance: 0,
    selectedCardId: null,
    hasUsedFreeTrial: prismBalance > 0,
    avatarUri: null,
    podiumCardIds: emptyPodium(),
    displayName,
    friendKeys: [],
    incomingRequests: [],
    outgoingRequests: [],
    dailyRewardClaimedDay: '',
    loginStreak: 0,
  };
}

function readAccount(
  accounts: Record<string, AccountData>,
  key: string,
): AccountData {
  const raw = accounts[key];
  if (!raw) {
    return emptyAccount(0, key);
  }
  return {
    cards: cloneCards(raw.cards ?? []),
    prismBalance: raw.prismBalance ?? 0,
    xpBalance: raw.xpBalance ?? 0,
    selectedCardId: raw.selectedCardId ?? null,
    hasUsedFreeTrial: !!raw.hasUsedFreeTrial,
    avatarUri: raw.avatarUri ?? null,
    podiumCardIds: normalizePodium(raw.podiumCardIds),
    displayName: raw.displayName ?? key,
    friendKeys: [...(raw.friendKeys ?? [])],
    incomingRequests: [...(raw.incomingRequests ?? [])],
    outgoingRequests: [...(raw.outgoingRequests ?? [])],
    dailyRewardClaimedDay: raw.dailyRewardClaimedDay ?? '',
    loginStreak: raw.loginStreak ?? 0,
  };
}

function writeAccount(
  accounts: Record<string, AccountData>,
  key: string,
  data: AccountData,
): Record<string, AccountData> {
  const prev = accounts[key];
  return {
    ...accounts,
    [key]: {
      cards: cloneCards(data.cards),
      prismBalance: data.prismBalance,
      xpBalance:
        data.xpBalance !== undefined
          ? data.xpBalance
          : (prev?.xpBalance ?? 0),
      selectedCardId: data.selectedCardId,
      hasUsedFreeTrial: data.hasUsedFreeTrial,
      avatarUri:
        data.avatarUri !== undefined
          ? data.avatarUri
          : (prev?.avatarUri ?? null),
      podiumCardIds: normalizePodium(
        data.podiumCardIds ?? prev?.podiumCardIds,
      ),
      displayName: data.displayName ?? prev?.displayName ?? key,
      friendKeys: [...(data.friendKeys ?? prev?.friendKeys ?? [])],
      incomingRequests: [
        ...(data.incomingRequests ?? prev?.incomingRequests ?? []),
      ],
      outgoingRequests: [
        ...(data.outgoingRequests ?? prev?.outgoingRequests ?? []),
      ],
      dailyRewardClaimedDay:
        data.dailyRewardClaimedDay !== undefined
          ? data.dailyRewardClaimedDay
          : (prev?.dailyRewardClaimedDay ?? ''),
      loginStreak:
        data.loginStreak !== undefined
          ? data.loginStreak
          : (prev?.loginStreak ?? 0),
    },
  };
}

function toPublicProfile(
  key: string,
  acc: AccountData,
): PublicProfile {
  const podiumIds = normalizePodium(acc.podiumCardIds);
  const podiumCards: (CatCard | null)[] = podiumIds.map(id => {
    if (!id) {
      return null;
    }
    const card = acc.cards.find(c => c.id === id);
    return card ? {...card, stats: {...card.stats}} : null;
  });
  return {
    key,
    displayName: acc.displayName ?? key,
    avatarUri: acc.avatarUri ?? null,
    memoryCount: acc.cards.length,
    podiumCards,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasCompletedOnboarding: false,
      isLoggedIn: false,
      activeAccountKey: null,
      authToken: null,
      prismBalance: 0,
      xpBalance: 0,
      cards: [],
      selectedCardId: null,
      rarityFilter: 'all',
      userName: 'Explorer',
      avatarUri: null,
      podiumCardIds: emptyPodium(),
      hasUsedFreeTrial: false,
      isPaywallOpen: false,
      paywallReason: 'onboarding',
      pendingPrismGrant: 0,
      pendingFreeTrial: false,
      accounts: {},
      questDayKey: '',
      questProgress: {},
      questCompletedIds: [],
      activeQuestId: null,
      zonesVisitedToday: [],
      dailyRewardClaimedDay: '',
      loginStreak: 0,

      completeOnboarding: () => set({hasCompletedOnboarding: true}),

      resetOnboarding: () => {
        const state = get();
        let accounts = state.accounts;
        if (state.isLoggedIn && state.activeAccountKey) {
          accounts = writeAccount(accounts, state.activeAccountKey, {
            cards: state.cards,
            prismBalance: state.prismBalance,
            selectedCardId: state.selectedCardId,
            hasUsedFreeTrial: state.hasUsedFreeTrial,
            avatarUri: state.avatarUri,
            podiumCardIds: state.podiumCardIds,
          });
        }
        set({
          accounts,
          hasCompletedOnboarding: false,
          isLoggedIn: false,
          activeAccountKey: null,
          isPaywallOpen: false,
          paywallReason: 'onboarding',
          cards: [],
          prismBalance: 0,
          selectedCardId: null,
          hasUsedFreeTrial: false,
          pendingPrismGrant: 0,
          pendingFreeTrial: false,
          userName: 'Explorer',
          avatarUri: null,
          podiumCardIds: emptyPodium(),
        });
      },

      login: async name => {
        const display = name?.trim() || 'Explorer';
        const key = accountKey(display);
        const state = get();
        const purchaseGrant = state.pendingPrismGrant;
        const wantsTrial = state.pendingFreeTrial;

        try {
          const {token, user, created} = await onlineLogin(display);

          let prismBalance = user.prismBalance + purchaseGrant;
          let hasUsedFreeTrial = user.hasUsedFreeTrial;
          let deniedFreeTrial = false;
          const localKnown = Object.prototype.hasOwnProperty.call(
            state.accounts,
            key,
          );
          let cards = dedupeCards(
            mergeCardsPreservingLocals(
              localKnown ? readAccount(state.accounts, key).cards : [],
              user.cards || [],
            ),
          );

          if (wantsTrial) {
            if (!hasUsedFreeTrial) {
              prismBalance += FREE_TRIAL_PRISMS;
              hasUsedFreeTrial = true;
            } else {
              deniedFreeTrial = true;
            }
          }

          // First login on this device with existing local cache: keep richer local inventory
          if (created && localKnown) {
            const local = readAccount(state.accounts, key);
            if (local.cards.length > cards.length) {
              cards = dedupeCards(
                mergeCardsPreservingLocals(local.cards, cards),
              );
            }
            prismBalance = Math.max(prismBalance, local.prismBalance + purchaseGrant);
            hasUsedFreeTrial = hasUsedFreeTrial || local.hasUsedFreeTrial;
          }

          const podiumCardIds = normalizePodium(user.podiumCardIds);
          const selectedCardId = user.selectedCardId;
          const avatarUri = user.avatarUri ?? null;
          const xpBalance = localKnown
            ? readAccount(state.accounts, key).xpBalance
            : 0;
          const dailyRewardClaimedDay = localKnown
            ? readAccount(state.accounts, key).dailyRewardClaimedDay ?? ''
            : '';
          const loginStreak = localKnown
            ? readAccount(state.accounts, key).loginStreak ?? 0
            : 0;

          set({
            isLoggedIn: true,
            activeAccountKey: key,
            authToken: token,
            userName: user.displayName || display,
            cards,
            prismBalance,
            xpBalance,
            dailyRewardClaimedDay,
            loginStreak,
            selectedCardId,
            hasUsedFreeTrial,
            avatarUri,
            podiumCardIds,
            rarityFilter: 'all',
            isPaywallOpen: false,
            pendingPrismGrant: 0,
            pendingFreeTrial: false,
            accounts: writeAccount(state.accounts, key, {
              cards,
              prismBalance,
              xpBalance,
              selectedCardId,
              hasUsedFreeTrial,
              avatarUri,
              podiumCardIds,
              displayName: user.displayName || display,
              dailyRewardClaimedDay,
            }),
          });

          await onlineSync(token, {
            displayName: user.displayName || display,
            avatarUri,
            cards: cardsForServerSync(cards),
            prismBalance,
            hasUsedFreeTrial,
            podiumCardIds,
            selectedCardId,
          });

          return {
            ok: true,
            deniedFreeTrial,
            appliedPurchase: purchaseGrant > 0 ? purchaseGrant : undefined,
          };
        } catch (e) {
          return {
            ok: false,
            message:
              e instanceof Error
                ? e.message
                : 'Cannot reach SnapDex server. Check Wi‑Fi / API URL.',
          };
        }
      },

      syncToServer: async () => {
        const state = get();
        if (!state.authToken || !state.isLoggedIn) {
          return;
        }
        try {
          const uploaded = await ensureRemoteCardImages(
            state.authToken,
            state.cards,
          );
          if (uploaded.changed) {
            set(s => ({
              cards: uploaded.cards,
              ...(s.activeAccountKey
                ? {
                    accounts: writeAccount(s.accounts, s.activeAccountKey, {
                      cards: uploaded.cards,
                      prismBalance: s.prismBalance,
                      selectedCardId: s.selectedCardId,
                      hasUsedFreeTrial: s.hasUsedFreeTrial,
                      avatarUri: s.avatarUri,
                      podiumCardIds: s.podiumCardIds,
                      displayName: s.userName,
                    }),
                  }
                : {}),
            }));
          }
          const latest = get();
          await onlineSync(latest.authToken!, {
            displayName: latest.userName,
            avatarUri: latest.avatarUri,
            cards: cardsForServerSync(latest.cards),
            prismBalance: latest.prismBalance,
            hasUsedFreeTrial: latest.hasUsedFreeTrial,
            podiumCardIds: latest.podiumCardIds,
            selectedCardId: latest.selectedCardId,
          });
        } catch {
          // keep local; next refresh/login will reconcile
        }
      },

      refreshFromServer: async () => {
        const state = get();
        if (!state.authToken) {
          return {ok: false, message: 'Not logged in online'};
        }
        try {
          const res = await onlineRefresh(state.authToken);
          const user = res.user;
          const key = state.activeAccountKey || accountKey(user.username);
          const podiumCardIds = normalizePodium(user.podiumCardIds);
          const merged = dedupeCards(
            mergeCardsPreservingLocals(state.cards, user.cards || []),
          );
          const repaired = await repairLocalCardImages(merged);
          const cards = repaired.cards;
          set(s => ({
            userName: user.displayName,
            cards,
            prismBalance: user.prismBalance,
            selectedCardId: user.selectedCardId,
            hasUsedFreeTrial: user.hasUsedFreeTrial,
            avatarUri: user.avatarUri ?? null,
            podiumCardIds,
            accounts: writeAccount(s.accounts, key, {
              cards,
              prismBalance: user.prismBalance,
              selectedCardId: user.selectedCardId,
              hasUsedFreeTrial: user.hasUsedFreeTrial,
              avatarUri: user.avatarUri ?? null,
              podiumCardIds,
              displayName: user.displayName,
            }),
          }));
          return {ok: true};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Refresh failed',
          };
        }
      },

      logout: () => {
        const state = get();
        let accounts = state.accounts;
        if (state.activeAccountKey) {
          accounts = writeAccount(accounts, state.activeAccountKey, {
            cards: state.cards,
            prismBalance: state.prismBalance,
            xpBalance: state.xpBalance,
            selectedCardId: state.selectedCardId,
            hasUsedFreeTrial: state.hasUsedFreeTrial,
            avatarUri: state.avatarUri,
            podiumCardIds: state.podiumCardIds,
            dailyRewardClaimedDay: state.dailyRewardClaimedDay,
            loginStreak: state.loginStreak,
          });
        }
        set({
          accounts,
          isLoggedIn: false,
          activeAccountKey: null,
          authToken: null,
          hasCompletedOnboarding: false,
          isPaywallOpen: false,
          cards: [],
          prismBalance: 0,
          xpBalance: 0,
          dailyRewardClaimedDay: '',
          loginStreak: 0,
          selectedCardId: null,
          hasUsedFreeTrial: false,
          pendingPrismGrant: 0,
          pendingFreeTrial: false,
          userName: 'Explorer',
          avatarUri: null,
          podiumCardIds: emptyPodium(),
          rarityFilter: 'all',
        });
      },

      setUserName: name => {
        const trimmed = name.trim();
        if (!trimmed) {
          return {ok: false, message: 'Name cannot be empty.'};
        }
        if (trimmed.length > 24) {
          return {ok: false, message: 'Keep the name under 24 characters.'};
        }
        set(state => {
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {userName: trimmed};
          }
          return {
            userName: trimmed,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards: state.cards,
              prismBalance: state.prismBalance,
              selectedCardId: state.selectedCardId,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
              avatarUri: state.avatarUri,
              podiumCardIds: state.podiumCardIds,
              displayName: trimmed,
            }),
          };
        });
        return {ok: true, message: 'Name updated.'};
      },

      setAvatarUri: uri =>
        set(state => {
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {avatarUri: uri};
          }
          return {
            avatarUri: uri,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards: state.cards,
              prismBalance: state.prismBalance,
              selectedCardId: state.selectedCardId,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
              avatarUri: uri,
              podiumCardIds: state.podiumCardIds,
            }),
          };
        }),

      setPodiumCard: (slot, cardId) =>
        set(state => {
          const podiumCardIds = normalizePodium(state.podiumCardIds);
          // One card can only occupy one slot
          if (cardId) {
            for (let i = 0; i < 3; i++) {
              if (podiumCardIds[i] === cardId) {
                podiumCardIds[i] = null;
              }
            }
          }
          podiumCardIds[slot] = cardId;
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {podiumCardIds};
          }
          return {
            podiumCardIds,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards: state.cards,
              prismBalance: state.prismBalance,
              selectedCardId: state.selectedCardId,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
              avatarUri: state.avatarUri,
              podiumCardIds,
            }),
          };
        }),

      addPrisms: amount =>
        set(state => {
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {prismBalance: state.prismBalance + amount};
          }
          const prismBalance = state.prismBalance + amount;
          return {
            prismBalance,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards: state.cards,
              prismBalance,
              selectedCardId: state.selectedCardId,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
            }),
          };
        }),

      spendPrisms: amount => {
        const state = get();
        if (state.prismBalance < amount) {
          set({isPaywallOpen: true, paywallReason: 'depleted'});
          return false;
        }
        const nextBalance = state.prismBalance - amount;
        set({
          prismBalance: nextBalance,
          ...(state.isLoggedIn && state.activeAccountKey
            ? {
                accounts: writeAccount(state.accounts, state.activeAccountKey, {
                  cards: state.cards,
                  prismBalance: nextBalance,
                  selectedCardId: state.selectedCardId,
                  hasUsedFreeTrial: state.hasUsedFreeTrial,
                }),
              }
            : {}),
          ...(nextBalance <= 0
            ? {isPaywallOpen: true, paywallReason: 'depleted' as const}
            : {}),
        });
        return true;
      },

      addCard: card => {
        set(state => {
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {};
          }
          let nextCard = card;
          if (state.cards.some(c => c.id === card.id)) {
            nextCard = {
              ...card,
              id: `${card.id}-${Math.random().toString(36).slice(2, 8)}`,
            };
          }
          const cards = dedupeCards([nextCard, ...state.cards]);
          const selectedCardId = nextCard.id;
          return {
            cards,
            selectedCardId,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards,
              prismBalance: state.prismBalance,
              selectedCardId,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
            }),
          };
        });
        void get().syncToServer();
      },

      ensureDailyQuests: () => {
        const today = dayKey();
        const state = get();
        if (state.questDayKey === today) {
          return;
        }
        const {featured} = questsForDay(today);
        set({
          questDayKey: today,
          questProgress: {},
          questCompletedIds: [],
          zonesVisitedToday: [],
          activeQuestId: featured.id,
        });
      },

      setActiveQuest: questId => {
        get().ensureDailyQuests();
        set({activeQuestId: questId});
      },

      claimDailyReward: () => {
        const state = get();
        if (!state.isLoggedIn) {
          return {ok: false, message: 'Not logged in'};
        }
        const reward = dailyRewardForDate();
        if (!canClaimDailyReward(state.dailyRewardClaimedDay)) {
          return {ok: false, message: 'Bugünkü ödül zaten alındı.'};
        }

        const streak = nextLoginStreak(
          state.loginStreak,
          state.dailyRewardClaimedDay,
          reward.day,
        );
        const amount = applyStreakAmount(reward.amount, streak);
        const mult = streakMultiplier(streak);

        let prismBalance = state.prismBalance;
        let xpBalance = state.xpBalance;
        if (reward.kind === 'prisms') {
          prismBalance += amount;
        } else {
          xpBalance += amount;
        }

        const accountKey = state.activeAccountKey;
        set({
          prismBalance,
          xpBalance,
          dailyRewardClaimedDay: reward.day,
          loginStreak: streak,
          ...(accountKey
            ? {
                accounts: writeAccount(state.accounts, accountKey, {
                  cards: state.cards,
                  prismBalance,
                  xpBalance,
                  selectedCardId: state.selectedCardId,
                  hasUsedFreeTrial: state.hasUsedFreeTrial,
                  dailyRewardClaimedDay: reward.day,
                  loginStreak: streak,
                }),
              }
            : {}),
        });
        void get().syncToServer();
        const multLabel =
          mult > 1 ? ` · ${streak} gün streak ×${mult}` : ` · streak ${streak}`;
        return {
          ok: true,
          streak,
          message:
            reward.kind === 'prisms'
              ? `+${amount} 💎 Pazar ödülü alındı!${multLabel}`
              : `+${amount} XP günlük giriş alındı!${multLabel}`,
        };
      },

      applyCaptureToQuests: (opts = {}) => {
        get().ensureDailyQuests();
        const state = get();
        const today = dayKey();
        const {all} = questsForDay(today);
        const zoneId = opts.zoneId ?? pickRandomZone();
        const hour = new Date().getHours();
        const ctx = {
          hour,
          zoneId,
          tag: opts.tag ?? null,
          activeQuestId: state.activeQuestId,
        };

        const activeQuest =
          all.find(q => q.id === state.activeQuestId) ?? null;

        // Zone visits only count toward an active zones quest
        let zonesVisitedToday = [...state.zonesVisitedToday];
        const zonesQuestActive = activeQuest?.kind === 'zones';
        if (zonesQuestActive && !zonesVisitedToday.includes(zoneId)) {
          zonesVisitedToday = [...zonesVisitedToday, zoneId];
        }

        const progress = {...state.questProgress};
        const completedIds = [...state.questCompletedIds];
        const newlyCompleted: {quest: QuestDef; prisms: number; rare: boolean}[] =
          [];

        for (const quest of all) {
          if (completedIds.includes(quest.id)) {
            continue;
          }
          if (!captureMatchesQuest(quest, ctx)) {
            continue;
          }

          if (quest.kind === 'zones') {
            progress[quest.id] = zonesVisitedToday.length;
          } else {
            progress[quest.id] = (progress[quest.id] ?? 0) + 1;
          }

          if ((progress[quest.id] ?? 0) >= quest.target) {
            completedIds.push(quest.id);
            newlyCompleted.push({
              quest,
              prisms: quest.rewardPrisms,
              rare: quest.grantRare,
            });
          }
        }

        let prismBalance = state.prismBalance;
        let xpBalance = state.xpBalance;
        let cards = state.cards;
        let totalPrisms = 0;
        let totalXp = 0;
        let anyRare = false;

        for (const win of newlyCompleted) {
          prismBalance += win.prisms;
          xpBalance += win.quest.rewardXp;
          totalPrisms += win.prisms;
          totalXp += win.quest.rewardXp;
          if (win.rare && opts.cardId) {
            anyRare = true;
            const bump = rarityBumpForReward(true);
            if (bump) {
              cards = cards.map(c =>
                c.id === opts.cardId
                  ? {
                      ...c,
                      rarity: bump.rarity,
                      level: Math.max(c.level, bump.level),
                      score: rollScoreForRarity(bump.rarity),
                    }
                  : c,
              );
            }
          }
        }

        const patch: Partial<AppState> = {
          questProgress: progress,
          questCompletedIds: completedIds,
          zonesVisitedToday,
          prismBalance,
          xpBalance,
          cards,
        };

        if (state.isLoggedIn && state.activeAccountKey) {
          patch.accounts = writeAccount(state.accounts, state.activeAccountKey, {
            cards,
            prismBalance,
            xpBalance,
            selectedCardId: state.selectedCardId,
            hasUsedFreeTrial: state.hasUsedFreeTrial,
          });
        }

        set(patch);
        if (newlyCompleted.length > 0) {
          void get().syncToServer();
        }

        const lines = newlyCompleted.map(
          w =>
            `${w.quest.emoji} ${w.quest.title} — ${w.quest.rewardLabel}`,
        );
        let message =
          newlyCompleted.length === 0
            ? ''
            : `Görev tamamlandı!\n${lines.join('\n')}${
                totalXp ? `\n+${totalXp} XP` : ''
              }${totalPrisms ? `\n+${totalPrisms} 💎` : ''}${
                anyRare ? '\nAnın Rare oldu!' : ''
              }`;

        // Feedback when active quest did not count
        let missed = '';
        if (
          activeQuest &&
          !completedIds.includes(activeQuest.id) &&
          !newlyCompleted.some(w => w.quest.id === activeQuest.id) &&
          !captureMatchesQuest(activeQuest, ctx)
        ) {
          missed =
            questMissReason(activeQuest, hour) ||
            'Aktif görev bu kare için sayılmadı — ödül yok.';
          if (!message) {
            message = missed;
          }
        }

        return {zoneId, completed: newlyCompleted, message, missed};
      },

      renameCard: (id, name) =>
        set(state => {
          const trimmed = name.trim();
          if (!trimmed) {
            return {};
          }
          const cards = state.cards.map(c =>
            c.id === id ? {...c, name: trimmed} : c,
          );
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {cards};
          }
          return {
            cards,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards,
              prismBalance: state.prismBalance,
              selectedCardId: state.selectedCardId,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
            }),
          };
        }),

      deleteCard: id => {
        const state = get();
        const card = state.cards.find(c => c.id === id);
        if (!card) {
          return {refunded: 0};
        }
        const refunded = getDeleteRefund(card.level);
        const cards = state.cards.filter(c => c.id !== id);
        const selectedCardId =
          state.selectedCardId === id
            ? cards[0]?.id ?? null
            : state.selectedCardId;
        const podiumCardIds = normalizePodium(state.podiumCardIds).map(slot =>
          slot === id ? null : slot,
        ) as PodiumSlots;
        const prismBalance = state.prismBalance + refunded;

        if (!state.isLoggedIn || !state.activeAccountKey) {
          set({cards, selectedCardId, podiumCardIds, prismBalance});
          return {refunded};
        }
        set({
          cards,
          selectedCardId,
          podiumCardIds,
          prismBalance,
          accounts: writeAccount(state.accounts, state.activeAccountKey, {
            cards,
            prismBalance,
            selectedCardId,
            hasUsedFreeTrial: state.hasUsedFreeTrial,
            avatarUri: state.avatarUri,
            podiumCardIds,
          }),
        });
        void get().syncToServer();
        return {refunded};
      },

      selectCard: id =>
        set(state => {
          if (!state.isLoggedIn || !state.activeAccountKey) {
            return {selectedCardId: id};
          }
          return {
            selectedCardId: id,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards: state.cards,
              prismBalance: state.prismBalance,
              selectedCardId: id,
              hasUsedFreeTrial: state.hasUsedFreeTrial,
            }),
          };
        }),

      setRarityFilter: filter => set({rarityFilter: filter}),

      upgradeCard: (id, payWith = 'prisms') => {
        const state = get();
        if (!state.isLoggedIn || !state.activeAccountKey) {
          return {ok: false, message: 'Not logged in'};
        }
        const card = state.cards.find(c => c.id === id);
        if (!card) {
          return {ok: false, message: 'Memory not found'};
        }
        if (card.level >= MAX_CARD_LEVEL) {
          return {ok: false, message: 'Already Iconic — max evolution'};
        }

        const prismCost = getUpgradeCost(card.level);
        const xpCost = getUpgradeXpCost(card.level);
        if (prismCost == null || xpCost == null) {
          return {ok: false, message: 'Cannot upgrade further'};
        }

        if (payWith === 'xp') {
          if (state.xpBalance < xpCost) {
            return {
              ok: false,
              message: `Not enough XP — need ${xpCost} XP (quests grant ~80/day).`,
            };
          }
        } else if (state.prismBalance < prismCost) {
          set({isPaywallOpen: true, paywallReason: 'depleted'});
          return {
            ok: false,
            message: 'Not enough Prisms — top up or use XP from quests.',
            needsPaywall: true,
          };
        }

        const nextLevel = card.level + 1;
        const nextRarity = rarityForLevel(nextLevel);
        const nextScore = rollScoreForRarity(nextRarity);
        const nextPrism =
          payWith === 'prisms'
            ? state.prismBalance - prismCost
            : state.prismBalance;
        const nextXp =
          payWith === 'xp' ? state.xpBalance - xpCost : state.xpBalance;
        const cards = state.cards.map(c =>
          c.id === id
            ? {
                ...c,
                level: nextLevel,
                maxLevel: MAX_CARD_LEVEL,
                rarity: nextRarity,
                score: nextScore,
                stats: {
                  charm: c.stats.charm + 8,
                  stealth: c.stats.stealth + 6,
                  luck: c.stats.luck + 7,
                },
              }
            : c,
        );
        set({
          prismBalance: nextPrism,
          xpBalance: nextXp,
          cards,
          accounts: writeAccount(state.accounts, state.activeAccountKey, {
            cards,
            prismBalance: nextPrism,
            xpBalance: nextXp,
            selectedCardId: state.selectedCardId,
            hasUsedFreeTrial: state.hasUsedFreeTrial,
          }),
          ...(payWith === 'prisms' && nextPrism <= 0
            ? {isPaywallOpen: true, paywallReason: 'depleted' as const}
            : {}),
        });
        void get().syncToServer();
        return {
          ok: true,
          message:
            payWith === 'xp'
              ? `Evolved with XP to Level ${nextLevel} — ${nextRarity}! (−${xpCost} XP)`
              : `Evolved to Level ${nextLevel} — ${nextRarity}! (−${prismCost} 💎)`,
        };
      },

      openPaywall: (reason = 'shop') =>
        set({isPaywallOpen: true, paywallReason: reason}),

      closePaywall: () => set({isPaywallOpen: false}),

      claimFreeTrial: () => {
        const state = get();

        if (state.isLoggedIn && state.activeAccountKey) {
          if (state.hasUsedFreeTrial) {
            return {
              ok: false,
              message: 'This account already used the free trial.',
            };
          }
          const prismBalance = state.prismBalance + FREE_TRIAL_PRISMS;
          set({
            prismBalance,
            hasUsedFreeTrial: true,
            isPaywallOpen: false,
            accounts: writeAccount(state.accounts, state.activeAccountKey, {
              cards: state.cards,
              prismBalance,
              selectedCardId: state.selectedCardId,
              hasUsedFreeTrial: true,
            }),
          });
          return {
            ok: true,
            message: `Free trial claimed — +${FREE_TRIAL_PRISMS} Prisms.`,
          };
        }

        if (state.pendingFreeTrial) {
          return {
            ok: false,
            message: 'Free trial already selected for this sign-up.',
          };
        }
        set({
          pendingFreeTrial: true,
          hasCompletedOnboarding: true,
          isPaywallOpen: false,
        });
        return {
          ok: true,
          message: `Free trial selected — ${FREE_TRIAL_PRISMS} Prisms unlock once per account.`,
        };
      },

      purchasePackage: packageId => {
        const pkg = PRISM_PACKAGES.find(p => p.id === packageId);
        if (!pkg) {
          return {ok: false, message: 'Package not found'};
        }
        set(state => {
          if (state.isLoggedIn && state.activeAccountKey) {
            const prismBalance = state.prismBalance + pkg.prisms;
            return {
              prismBalance,
              hasCompletedOnboarding: true,
              isPaywallOpen: false,
              accounts: writeAccount(state.accounts, state.activeAccountKey, {
                cards: state.cards,
                prismBalance,
                selectedCardId: state.selectedCardId,
                hasUsedFreeTrial: state.hasUsedFreeTrial,
              }),
            };
          }
          return {
            pendingPrismGrant: state.pendingPrismGrant + pkg.prisms,
            hasCompletedOnboarding: true,
            isPaywallOpen: false,
          };
        });
        return {
          ok: true,
          message: `+${pkg.prisms.toLocaleString()} Prisms added.`,
        };
      },

      skipPaywall: () => {
        set({
          isPaywallOpen: false,
          hasCompletedOnboarding: true,
        });
      },

      listPublicProfiles: () => {
        const state = get();
        const me = state.activeAccountKey;
        return Object.keys(state.accounts)
          .filter(key => key !== me)
          .map(key => toPublicProfile(key, readAccount(state.accounts, key)))
          .sort((a, b) => a.displayName.localeCompare(b.displayName));
      },

      getPublicProfile: accountKey => {
        const state = get();
        if (!Object.prototype.hasOwnProperty.call(state.accounts, accountKey)) {
          return null;
        }
        return toPublicProfile(
          accountKey,
          readAccount(state.accounts, accountKey),
        );
      },

      getFriendshipStatus: otherKey => {
        const state = get();
        const me = state.activeAccountKey;
        if (!me) {
          return 'none';
        }
        if (me === otherKey) {
          return 'self';
        }
        const mine = readAccount(state.accounts, me);
        if (mine.friendKeys?.includes(otherKey)) {
          return 'friends';
        }
        if (mine.outgoingRequests?.includes(otherKey)) {
          return 'outgoing';
        }
        if (mine.incomingRequests?.includes(otherKey)) {
          return 'incoming';
        }
        return 'none';
      },

      listFriends: () => {
        const state = get();
        const me = state.activeAccountKey;
        if (!me) {
          return [];
        }
        const mine = readAccount(state.accounts, me);
        return (mine.friendKeys ?? [])
          .filter(key =>
            Object.prototype.hasOwnProperty.call(state.accounts, key),
          )
          .map(key => toPublicProfile(key, readAccount(state.accounts, key)));
      },

      listIncomingRequests: () => {
        const state = get();
        const me = state.activeAccountKey;
        if (!me) {
          return [];
        }
        const mine = readAccount(state.accounts, me);
        return (mine.incomingRequests ?? [])
          .filter(key =>
            Object.prototype.hasOwnProperty.call(state.accounts, key),
          )
          .map(key => toPublicProfile(key, readAccount(state.accounts, key)));
      },

      sendFriendRequest: async toKey => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineFriendRequest(token, toKey);
          return {ok: true, message: res.message || 'Friend request sent'};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Request failed',
          };
        }
      },

      acceptFriendRequest: async fromKey => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineFriendAccept(token, fromKey);
          return {ok: true, message: res.message || 'Accepted'};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Accept failed',
          };
        }
      },

      rejectFriendRequest: async fromKey => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineFriendReject(token, fromKey);
          return {ok: true, message: res.message || 'Declined'};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Reject failed',
          };
        }
      },

      removeFriend: async otherKey => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineFriendRemove(token, otherKey);
          return {ok: true, message: res.message || 'Removed'};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Remove failed',
          };
        }
      },

      inviteTrade: async accountKey => {
        const state = get();
        if (!state.authToken) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          await state.syncToServer();
          const res = await onlineInviteTrade(state.authToken, accountKey);
          return {
            ok: true,
            message: res.message || 'Trade invite sent',
            tradeId: res.tradeId,
          };
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Invite failed',
          };
        }
      },

      acceptTradeInvite: async tradeId => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineAcceptTradeInvite(token, tradeId);
          return {
            ok: true,
            message: res.message || 'Trade started',
            tradeId,
          };
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Accept failed',
          };
        }
      },

      rejectTradeInvite: async tradeId => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineRejectTradeInvite(token, tradeId);
          return {ok: true, message: res.message || 'Invite declined'};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Reject failed',
          };
        }
      },

      cancelTrade: async tradeId => {
        const token = get().authToken;
        if (!token) {
          return {ok: false, message: 'Not connected to server'};
        }
        try {
          const res = await onlineCancelTrade(token, tradeId);
          return {ok: true, message: res.message || 'Trade cancelled'};
        } catch (e) {
          return {
            ok: false,
            message: e instanceof Error ? e.message : 'Cancel failed',
          };
        }
      },
    }),
    {
      name: 'snapdex-storage-v3',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        isLoggedIn: state.isLoggedIn,
        activeAccountKey: state.activeAccountKey,
        authToken: state.authToken,
        userName: state.userName,
        pendingPrismGrant: state.pendingPrismGrant,
        pendingFreeTrial: state.pendingFreeTrial,
        questDayKey: state.questDayKey,
        questProgress: state.questProgress,
        questCompletedIds: state.questCompletedIds,
        activeQuestId: state.activeQuestId,
        zonesVisitedToday: state.zonesVisitedToday,
        dailyRewardClaimedDay: state.dailyRewardClaimedDay,
        loginStreak: state.loginStreak,
        accounts: Object.fromEntries(
          Object.entries(state.accounts).map(([key, acc]) => [
            key,
            {...acc, cards: cardsForLocalPersist(acc.cards || [])},
          ]),
        ),
      }),
      onRehydrateStorage: () => state => {
        if (!state) {
          return;
        }
        // Force re-login if multiplayer token missing
        if (state.isLoggedIn && !state.authToken) {
          state.isLoggedIn = false;
          state.activeAccountKey = null;
          state.hasCompletedOnboarding =
            state.pendingPrismGrant > 0 || state.pendingFreeTrial
              ? true
              : !!state.hasCompletedOnboarding;
        }
        if (!state.isLoggedIn || !state.activeAccountKey) {
          state.isLoggedIn = false;
          state.activeAccountKey = null;
          state.authToken = null;
          state.pendingFreeTrial = !!state.pendingFreeTrial;
          state.pendingPrismGrant = state.pendingPrismGrant ?? 0;
          // Keep pending purchase / free-trial picks until login
          state.hasCompletedOnboarding =
            state.pendingPrismGrant > 0 || state.pendingFreeTrial
              ? true
              : false;
          state.hasUsedFreeTrial = false;
          state.cards = [];
          state.prismBalance = 0;
          state.xpBalance = 0;
          state.dailyRewardClaimedDay = '';
          state.loginStreak = 0;
          state.selectedCardId = null;
          state.userName = 'Explorer';
          state.avatarUri = null;
          state.podiumCardIds = emptyPodium();
          return;
        }
        const acc = readAccount(state.accounts, state.activeAccountKey);
        const cards = dedupeCards(acc.cards);
        state.cards = cards;
        state.prismBalance = acc.prismBalance;
        state.xpBalance = acc.xpBalance ?? 0;
        state.dailyRewardClaimedDay = acc.dailyRewardClaimedDay ?? '';
        state.loginStreak = acc.loginStreak ?? 0;
        state.selectedCardId = acc.selectedCardId;
        state.hasUsedFreeTrial = acc.hasUsedFreeTrial;
        state.avatarUri = acc.avatarUri ?? null;
        state.podiumCardIds = normalizePodium(acc.podiumCardIds);
        state.accounts = writeAccount(state.accounts, state.activeAccountKey, {
          ...acc,
          cards,
        });
      },
    },
  ),
);

/** Call once after app start — restores permanent local photo files when possible. */
export async function repairStoredCardPhotos() {
  const state = useAppStore.getState();
  if (!state.isLoggedIn || !state.activeAccountKey) {
    return;
  }
  const repaired = await repairLocalCardImages(state.cards);
  if (!repaired.changed) {
    return;
  }
  useAppStore.setState(s => ({
    cards: repaired.cards,
    accounts: s.activeAccountKey
      ? writeAccount(s.accounts, s.activeAccountKey, {
          cards: repaired.cards,
          prismBalance: s.prismBalance,
          selectedCardId: s.selectedCardId,
          hasUsedFreeTrial: s.hasUsedFreeTrial,
          avatarUri: s.avatarUri,
          podiumCardIds: s.podiumCardIds,
          displayName: s.userName,
        })
      : s.accounts,
  }));
}
