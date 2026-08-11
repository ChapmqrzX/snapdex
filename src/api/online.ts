import {
  apiAcceptTradeInvite,
  apiAskMoreTrade,
  apiCancelTrade,
  apiFriendAccept,
  apiFriendReject,
  apiFriendRemove,
  apiFriendRequest,
  apiFriends,
  apiGetMe,
  apiGetTrade,
  apiGetUser,
  apiInviteTrade,
  apiListTrades,
  apiListUsers,
  apiLogin,
  apiReadyTrade,
  apiRejectTradeInvite,
  apiSync,
  apiUpdateTradeOffer,
  type ApiPublicProfile,
  type ApiTradeSession,
  type ApiUser,
} from './client';

export async function onlineLogin(
  username: string,
): Promise<{token: string; user: ApiUser; created: boolean}> {
  const res = await apiLogin(username, username);
  return {token: res.token, user: res.user, created: res.created};
}

export async function onlineSync(
  token: string,
  payload: Parameters<typeof apiSync>[1],
) {
  return apiSync(token, payload);
}

export async function onlineRefresh(token: string) {
  return apiGetMe(token);
}

export async function onlinePeople(token: string, q?: string) {
  const res = await apiListUsers(token, q);
  return res.users as ApiPublicProfile[];
}

export async function onlineProfile(token: string, username: string) {
  return apiGetUser(token, username);
}

export async function onlineFriendsBundle(token: string) {
  return apiFriends(token);
}

export async function onlineFriendRequest(token: string, username: string) {
  return apiFriendRequest(token, username);
}

export async function onlineFriendAccept(token: string, username: string) {
  return apiFriendAccept(token, username);
}

export async function onlineFriendReject(token: string, username: string) {
  return apiFriendReject(token, username);
}

export async function onlineFriendRemove(token: string, username: string) {
  return apiFriendRemove(token, username);
}

export async function onlineTrades(token: string): Promise<ApiTradeSession[]> {
  const res = await apiListTrades(token);
  return res.trades;
}

export async function onlineGetTrade(token: string, tradeId: string) {
  return apiGetTrade(token, tradeId);
}

export async function onlineInviteTrade(token: string, toUsername: string) {
  return apiInviteTrade(token, toUsername);
}

export async function onlineAcceptTradeInvite(token: string, tradeId: string) {
  return apiAcceptTradeInvite(token, tradeId);
}

export async function onlineRejectTradeInvite(token: string, tradeId: string) {
  return apiRejectTradeInvite(token, tradeId);
}

export async function onlineUpdateTradeOffer(
  token: string,
  tradeId: string,
  body: {cardIds: string[]; prisms: number},
) {
  return apiUpdateTradeOffer(token, tradeId, body);
}

export async function onlineAskMoreTrade(token: string, tradeId: string) {
  return apiAskMoreTrade(token, tradeId);
}

export async function onlineReadyTrade(token: string, tradeId: string) {
  return apiReadyTrade(token, tradeId);
}

export async function onlineCancelTrade(token: string, tradeId: string) {
  return apiCancelTrade(token, tradeId);
}
