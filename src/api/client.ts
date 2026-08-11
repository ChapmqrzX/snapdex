import {API_BASE_URL} from './config';
import type {CatCard} from '../types';

export type ApiUser = {
  id: string;
  username: string;
  displayName: string;
  avatarUri: string | null;
  prismBalance: number;
  hasUsedFreeTrial: boolean;
  cards: CatCard[];
  podiumCardIds: (string | null)[];
  selectedCardId: string | null;
};

export type ApiPublicProfile = {
  key: string;
  id: string;
  displayName: string;
  avatarUri: string | null;
  memoryCount: number;
  prismBalance?: number;
  podiumCards: (CatCard | null)[];
};

export type ApiTradeOffer = {
  cardIds: string[];
  cards: CatCard[];
  prisms: number;
  ready: boolean;
};

export type ApiTradeSession = {
  id: string;
  status: 'invited' | 'negotiating' | 'completed' | 'cancelled' | 'rejected' | string;
  role?: 'from' | 'to';
  partnerUsername?: string;
  partnerDisplayName?: string;
  partnerAvatarUri?: string | null;
  myOffer?: ApiTradeOffer;
  theirOffer?: ApiTradeOffer;
  partnerWantsMore?: boolean;
  youAskedForMore?: boolean;
  direction?: 'incoming' | 'outgoing';
  createdAt?: string;
  updatedAt?: string;
};

/** @deprecated shape kept for list fallbacks */
export type ApiTrade = ApiTradeSession;

type ApiOk<T> = T & {ok: true; message?: string};
type ApiErr = {ok: false; message: string};

async function request<T>(
  path: string,
  options: RequestInit & {token?: string | null} = {},
): Promise<T> {
  const {token, headers, ...rest} = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
        ...(headers || {}),
      },
    });
    let data: any = null;
    try {
      data = await res.json();
    } catch {
      data = {ok: false, message: `Bad response (${res.status})`};
    }
    if (!res.ok) {
      throw new Error(data?.message || `Request failed (${res.status})`);
    }
    return data as T;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error(`Server timeout — check ${API_BASE_URL}`);
    }
    if (e instanceof TypeError) {
      throw new Error(
        `Could not reach API at ${API_BASE_URL}. Same Wi‑Fi as the PC?`,
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {method: 'GET'});
    return res.ok;
  } catch {
    return false;
  }
}

export function apiLogin(username: string, displayName?: string) {
  return request<
    ApiOk<{created: boolean; token: string; user: ApiUser}>
  >('/auth/login', {
    method: 'POST',
    body: JSON.stringify({username, displayName}),
  });
}

export function apiGetMe(token: string) {
  return request<ApiOk<{user: ApiUser}>>('/me', {token});
}

export function apiSync(
  token: string,
  payload: {
    displayName?: string;
    avatarUri?: string | null;
    cards?: CatCard[];
    prismBalance?: number;
    hasUsedFreeTrial?: boolean;
    podiumCardIds?: (string | null)[];
    selectedCardId?: string | null;
  },
) {
  return request<ApiOk<{user: ApiUser}>>('/me/sync', {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

export function apiListUsers(token: string, q?: string) {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return request<ApiOk<{users: ApiPublicProfile[]}>>(`/users${qs}`, {token});
}

export function apiGetUser(token: string, username: string) {
  return request<
    ApiOk<{
      profile: ApiPublicProfile;
      friendship: 'self' | 'none' | 'outgoing' | 'incoming' | 'friends';
      cards?: CatCard[];
      prismBalance?: number;
    }>
  >(`/users/${encodeURIComponent(username)}`, {token});
}

export function apiFriends(token: string) {
  return request<
    ApiOk<{
      friends: ApiPublicProfile[];
      incoming: ApiPublicProfile[];
      outgoing: ApiPublicProfile[];
    }>
  >('/friends', {token});
}

export function apiFriendRequest(token: string, username: string) {
  return request<ApiOk<{message: string; status?: string}>>(
    '/friends/request',
    {
      method: 'POST',
      token,
      body: JSON.stringify({username}),
    },
  );
}

export function apiFriendAccept(token: string, username: string) {
  return request<ApiOk<{message: string}>>('/friends/accept', {
    method: 'POST',
    token,
    body: JSON.stringify({username}),
  });
}

export function apiFriendReject(token: string, username: string) {
  return request<ApiOk<{message: string}>>('/friends/reject', {
    method: 'POST',
    token,
    body: JSON.stringify({username}),
  });
}

export function apiFriendRemove(token: string, username: string) {
  return request<ApiOk<{message: string}>>('/friends/remove', {
    method: 'POST',
    token,
    body: JSON.stringify({username}),
  });
}

export function apiListTrades(token: string) {
  return request<ApiOk<{trades: ApiTradeSession[]}>>('/trades', {token});
}

export function apiGetTrade(token: string, tradeId: string) {
  return request<ApiOk<{trade: ApiTradeSession}>>(`/trades/${tradeId}`, {
    token,
  });
}

export function apiInviteTrade(token: string, toUsername: string) {
  return request<
    ApiOk<{message: string; tradeId: string; trade: ApiTradeSession}>
  >('/trades/invite', {
    method: 'POST',
    token,
    body: JSON.stringify({toUsername}),
  });
}

export function apiAcceptTradeInvite(token: string, tradeId: string) {
  return request<ApiOk<{message: string; trade: ApiTradeSession}>>(
    `/trades/${tradeId}/invite/accept`,
    {method: 'POST', token},
  );
}

export function apiRejectTradeInvite(token: string, tradeId: string) {
  return request<ApiOk<{message: string}>>(
    `/trades/${tradeId}/invite/reject`,
    {method: 'POST', token},
  );
}

export function apiUpdateTradeOffer(
  token: string,
  tradeId: string,
  body: {cardIds: string[]; prisms: number},
) {
  return request<ApiOk<{message: string; trade: ApiTradeSession}>>(
    `/trades/${tradeId}/offer`,
    {method: 'PUT', token, body: JSON.stringify(body)},
  );
}

export function apiAskMoreTrade(token: string, tradeId: string) {
  return request<ApiOk<{message: string; trade: ApiTradeSession}>>(
    `/trades/${tradeId}/ask-more`,
    {method: 'POST', token},
  );
}

export function apiReadyTrade(token: string, tradeId: string) {
  return request<
    ApiOk<{
      message: string;
      completed?: boolean;
      trade: ApiTradeSession;
      user?: ApiUser;
    }>
  >(`/trades/${tradeId}/ready`, {method: 'POST', token});
}

export function apiCancelTrade(token: string, tradeId: string) {
  return request<ApiOk<{message: string}>>(`/trades/${tradeId}/cancel`, {
    method: 'POST',
    token,
  });
}

export type {ApiErr};
