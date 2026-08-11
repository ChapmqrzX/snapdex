const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const {v4: uuidv4} = require('uuid');
const {load, save, pairKey, publicProfile} = require('./db');

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'snapdex-dev-secret-change-me';
const MEDIA_DIR = path.join(__dirname, 'data', 'media');

fs.mkdirSync(MEDIA_DIR, {recursive: true});

const app = express();
app.use(cors());
app.use(express.json({limit: '25mb'}));
app.use('/media', express.static(MEDIA_DIR, {maxAge: '7d'}));

function nowIso() {
  return new Date().toISOString();
}

function getDb() {
  return load();
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ok: false, message: 'Unauthorized'});
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const db = getDb();
    const user = db.users[payload.sub];
    if (!user) {
      return res.status(401).json({ok: false, message: 'User not found'});
    }
    req.user = user;
    req.db = db;
    next();
  } catch {
    return res.status(401).json({ok: false, message: 'Invalid token'});
  }
}

function findByUsername(db, username) {
  const key = String(username || '')
    .trim()
    .toLowerCase();
  return Object.values(db.users).find(u => u.username === key) || null;
}

function friendshipStatus(db, meId, otherId) {
  if (meId === otherId) {
    return 'self';
  }
  const row = db.friendships[pairKey(meId, otherId)];
  if (!row) {
    return 'none';
  }
  if (row.status === 'accepted') {
    return 'friends';
  }
  return row.requestedBy === meId ? 'outgoing' : 'incoming';
}

function scrubPodium(podium, removedIds) {
  const next = [null, null, null];
  for (let i = 0; i < 3; i++) {
    const id = podium?.[i] ?? null;
    next[i] = id && removedIds.includes(id) ? null : id;
  }
  return next;
}

function userPayload(user) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUri: user.avatarUri || null,
    prismBalance: user.prismBalance || 0,
    hasUsedFreeTrial: !!user.hasUsedFreeTrial,
    cards: user.cards || [],
    podiumCardIds: user.podiumCardIds || [null, null, null],
    selectedCardId: user.selectedCardId || null,
  };
}

app.get('/health', (_req, res) => {
  res.json({ok: true, service: 'snapdex', time: nowIso()});
});

app.post('/auth/login', (req, res) => {
  const raw = String(req.body?.username || '').trim();
  const displayName = String(req.body?.displayName || raw || 'Explorer').trim();
  if (!raw || raw.length < 2) {
    return res.status(400).json({ok: false, message: 'Name too short'});
  }
  if (raw.length > 24) {
    return res.status(400).json({ok: false, message: 'Name too long'});
  }

  const db = getDb();
  const username = raw.toLowerCase();
  let user = findByUsername(db, username);
  let created = false;

  if (!user) {
    user = {
      id: uuidv4(),
      username,
      displayName: displayName || raw,
      avatarUri: null,
      prismBalance: 0,
      hasUsedFreeTrial: false,
      cards: [],
      podiumCardIds: [null, null, null],
      selectedCardId: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    db.users[user.id] = user;
    created = true;
  } else if (displayName) {
    user.displayName = displayName;
    user.updatedAt = nowIso();
  }

  save(db);
  const token = jwt.sign(
    {sub: user.id, username: user.username},
    JWT_SECRET,
    {expiresIn: '90d'},
  );

  res.json({ok: true, created, token, user: userPayload(user)});
});

app.get('/me', auth, (req, res) => {
  res.json({ok: true, user: userPayload(req.user)});
});

app.put('/me/sync', auth, (req, res) => {
  const body = req.body || {};
  const user = req.user;
  if (typeof body.displayName === 'string' && body.displayName.trim()) {
    user.displayName = body.displayName.trim().slice(0, 24);
  }
  if (body.avatarUri !== undefined) {
    user.avatarUri = body.avatarUri || null;
  }
  if (Array.isArray(body.cards)) {
    user.cards = body.cards;
  }
  if (typeof body.prismBalance === 'number' && body.prismBalance >= 0) {
    user.prismBalance = Math.floor(body.prismBalance);
  }
  if (typeof body.hasUsedFreeTrial === 'boolean') {
    user.hasUsedFreeTrial = body.hasUsedFreeTrial;
  }
  if (Array.isArray(body.podiumCardIds)) {
    user.podiumCardIds = [
      body.podiumCardIds[0] ?? null,
      body.podiumCardIds[1] ?? null,
      body.podiumCardIds[2] ?? null,
    ];
  }
  if (body.selectedCardId !== undefined) {
    user.selectedCardId = body.selectedCardId || null;
  }
  user.updatedAt = nowIso();
  req.db.users[user.id] = user;
  save(req.db);
  res.json({ok: true, user: userPayload(user)});
});

app.get('/users', auth, (req, res) => {
  const q = String(req.query.q || '')
    .trim()
    .toLowerCase();
  let list = Object.values(req.db.users)
    .filter(u => u.id !== req.user.id)
    .map(publicProfile);
  if (q) {
    list = list.filter(
      p =>
        p.displayName.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q),
    );
  }
  list.sort((a, b) => a.displayName.localeCompare(b.displayName));
  res.json({ok: true, users: list});
});

app.get('/users/:username', auth, (req, res) => {
  const user = findByUsername(req.db, req.params.username);
  if (!user) {
    return res.status(404).json({ok: false, message: 'User not found'});
  }
  const friendship = friendshipStatus(req.db, req.user.id, user.id);
  const profile = publicProfile(user);
  res.json({
    ok: true,
    profile,
    friendship,
    // Full inventory only visible to friends (for trade table)
    cards: friendship === 'friends' ? user.cards || [] : [],
    prismBalance: friendship === 'friends' ? user.prismBalance || 0 : undefined,
  });
});

app.get('/friends', auth, (req, res) => {
  const me = req.user.id;
  const friends = [];
  const incoming = [];
  const outgoing = [];

  for (const row of Object.values(req.db.friendships)) {
    if (row.userA !== me && row.userB !== me) {
      continue;
    }
    const otherId = row.userA === me ? row.userB : row.userA;
    const other = req.db.users[otherId];
    if (!other) {
      continue;
    }
    const profile = publicProfile(other);
    if (row.status === 'accepted') {
      friends.push(profile);
    } else if (row.requestedBy === me) {
      outgoing.push(profile);
    } else {
      incoming.push(profile);
    }
  }

  res.json({ok: true, friends, incoming, outgoing});
});

app.post('/friends/request', auth, (req, res) => {
  const other = findByUsername(req.db, req.body?.username);
  if (!other) {
    return res.status(404).json({ok: false, message: 'User not found'});
  }
  if (other.id === req.user.id) {
    return res.status(400).json({ok: false, message: 'That is your own profile'});
  }

  const key = pairKey(req.user.id, other.id);
  const existing = req.db.friendships[key];
  if (existing?.status === 'accepted') {
    return res.json({ok: true, message: 'Already friends', status: 'friends'});
  }
  if (existing?.status === 'pending' && existing.requestedBy === req.user.id) {
    return res.json({
      ok: true,
      message: 'Request already sent',
      status: 'outgoing',
    });
  }
  if (existing?.status === 'pending' && existing.requestedBy !== req.user.id) {
    existing.status = 'accepted';
    save(req.db);
    return res.json({
      ok: true,
      message: 'Friend request accepted',
      status: 'friends',
    });
  }

  req.db.friendships[key] = {
    userA: key.split('::')[0],
    userB: key.split('::')[1],
    status: 'pending',
    requestedBy: req.user.id,
    createdAt: nowIso(),
  };
  save(req.db);
  res.json({ok: true, message: 'Friend request sent', status: 'outgoing'});
});

app.post('/friends/accept', auth, (req, res) => {
  const other = findByUsername(req.db, req.body?.username);
  if (!other) {
    return res.status(404).json({ok: false, message: 'User not found'});
  }
  const key = pairKey(req.user.id, other.id);
  const row = req.db.friendships[key];
  if (!row || row.status !== 'pending' || row.requestedBy === req.user.id) {
    return res.status(400).json({ok: false, message: 'No incoming request'});
  }
  row.status = 'accepted';
  save(req.db);
  res.json({ok: true, message: 'Friend request accepted'});
});

app.post('/friends/reject', auth, (req, res) => {
  const other = findByUsername(req.db, req.body?.username);
  if (!other) {
    return res.status(404).json({ok: false, message: 'User not found'});
  }
  delete req.db.friendships[pairKey(req.user.id, other.id)];
  save(req.db);
  res.json({ok: true, message: 'Request declined'});
});

app.post('/friends/remove', auth, (req, res) => {
  const other = findByUsername(req.db, req.body?.username);
  if (!other) {
    return res.status(404).json({ok: false, message: 'User not found'});
  }
  delete req.db.friendships[pairKey(req.user.id, other.id)];
  save(req.db);
  res.json({ok: true, message: 'Removed from friends'});
});

function emptyOffer() {
  return {cardIds: [], prisms: 0, ready: false};
}

function shareableImageUri(uri) {
  if (!uri || typeof uri !== 'string') {
    return null;
  }
  if (
    uri.startsWith('http://') ||
    uri.startsWith('https://') ||
    uri.startsWith('data:') ||
    uri.startsWith('/media/')
  ) {
    return uri;
  }
  // Local phone paths are invisible to the other player
  return null;
}

function cardsByIds(user, ids) {
  return (ids || [])
    .map(id => (user.cards || []).find(c => c.id === id))
    .filter(Boolean)
    .map(c => ({
      ...c,
      imageUri: shareableImageUri(c.imageUri) || undefined,
      stats: {...(c.stats || {})},
    }));
}

app.post('/media', auth, (req, res) => {
  const raw = String(req.body?.dataBase64 || '');
  const cardId = String(req.body?.cardId || uuidv4()).replace(
    /[^a-zA-Z0-9_-]/g,
    '',
  );
  const mime = String(req.body?.mimeType || 'image/jpeg');
  if (!raw) {
    return res.status(400).json({ok: false, message: 'Missing image data'});
  }
  const base64 = raw.includes(',') ? raw.split(',').pop() : raw;
  let buf;
  try {
    buf = Buffer.from(base64, 'base64');
  } catch {
    return res.status(400).json({ok: false, message: 'Invalid image data'});
  }
  if (!buf.length || buf.length > 12 * 1024 * 1024) {
    return res.status(400).json({ok: false, message: 'Image too large'});
  }
  const ext = mime.includes('png')
    ? 'png'
    : mime.includes('webp')
      ? 'webp'
      : 'jpg';
  const filename = `${cardId}.${ext}`;
  fs.writeFileSync(path.join(MEDIA_DIR, filename), buf);
  res.json({ok: true, url: `/media/${filename}`, path: `/media/${filename}`});
});

function serializeTrade(db, trade, meId) {
  const from = db.users[trade.fromUserId];
  const to = db.users[trade.toUserId];
  const iAmFrom = trade.fromUserId === meId;
  const myUser = iAmFrom ? from : to;
  const theirUser = iAmFrom ? to : from;
  const myOffer = iAmFrom ? trade.fromOffer : trade.toOffer;
  const theirOffer = iAmFrom ? trade.toOffer : trade.fromOffer;

  return {
    id: trade.id,
    status: trade.status,
    role: iAmFrom ? 'from' : 'to',
    partnerUsername: theirUser?.username,
    partnerDisplayName: theirUser?.displayName || theirUser?.username,
    partnerAvatarUri: theirUser?.avatarUri || null,
    myOffer: {
      cardIds: myOffer.cardIds || [],
      cards: cardsByIds(myUser, myOffer.cardIds || []),
      prisms: myOffer.prisms || 0,
      ready: !!myOffer.ready,
    },
    theirOffer: {
      cardIds: theirOffer.cardIds || [],
      cards: cardsByIds(theirUser, theirOffer.cardIds || []),
      prisms: theirOffer.prisms || 0,
      ready: !!theirOffer.ready,
    },
    // Partner pressed + — they want you to improve your offer
    partnerWantsMore: iAmFrom ? !!trade.toAskMore : !!trade.fromAskMore,
    // You pressed + — waiting for them
    youAskedForMore: iAmFrom ? !!trade.fromAskMore : !!trade.toAskMore,
    createdAt: trade.createdAt,
    updatedAt: trade.updatedAt,
  };
}

function executeNegotiatedTrade(db, trade) {
  const from = db.users[trade.fromUserId];
  const to = db.users[trade.toUserId];
  const fromIds = trade.fromOffer.cardIds || [];
  const toIds = trade.toOffer.cardIds || [];
  const fromPrisms = trade.fromOffer.prisms || 0;
  const toPrisms = trade.toOffer.prisms || 0;

  for (const id of fromIds) {
    if (!(from.cards || []).some(c => c.id === id)) {
      return {ok: false, message: 'Your cards changed — update the table'};
    }
  }
  for (const id of toIds) {
    if (!(to.cards || []).some(c => c.id === id)) {
      return {ok: false, message: 'Friend cards changed — wait for update'};
    }
  }
  if ((from.prismBalance || 0) < fromPrisms) {
    return {ok: false, message: 'Not enough prisms on your side'};
  }
  if ((to.prismBalance || 0) < toPrisms) {
    return {ok: false, message: 'Friend does not have enough prisms'};
  }
  if (
    fromIds.length === 0 &&
    toIds.length === 0 &&
    fromPrisms === 0 &&
    toPrisms === 0
  ) {
    return {ok: false, message: 'Add cards or prisms before confirming'};
  }

  const fromGiving = from.cards.filter(c => fromIds.includes(c.id));
  const toGiving = to.cards.filter(c => toIds.includes(c.id));

  function mergeUnique(keep, incoming) {
    const ids = new Set(keep.map(c => c.id));
    const merged = [...keep];
    for (const card of incoming) {
      if (!ids.has(card.id)) {
        ids.add(card.id);
        merged.push(card);
        continue;
      }
      const next = {
        ...card,
        id: `${card.id}_${uuidv4().slice(0, 8)}`,
        stats: {...(card.stats || {})},
      };
      ids.add(next.id);
      merged.push(next);
    }
    return merged;
  }

  from.cards = mergeUnique(
    from.cards.filter(c => !fromIds.includes(c.id)),
    toGiving,
  );
  to.cards = mergeUnique(
    to.cards.filter(c => !toIds.includes(c.id)),
    fromGiving,
  );
  from.prismBalance = (from.prismBalance || 0) - fromPrisms + toPrisms;
  to.prismBalance = (to.prismBalance || 0) - toPrisms + fromPrisms;
  from.podiumCardIds = scrubPodium(from.podiumCardIds, fromIds);
  to.podiumCardIds = scrubPodium(to.podiumCardIds, toIds);
  if (from.selectedCardId && fromIds.includes(from.selectedCardId)) {
    from.selectedCardId = from.cards[0]?.id ?? null;
  }
  if (to.selectedCardId && toIds.includes(to.selectedCardId)) {
    to.selectedCardId = to.cards[0]?.id ?? null;
  }
  from.updatedAt = nowIso();
  to.updatedAt = nowIso();
  trade.status = 'completed';
  trade.updatedAt = nowIso();
  return {ok: true};
}

app.get('/trades', auth, (req, res) => {
  const me = req.user.id;
  const trades = Object.values(req.db.trades)
    .filter(
      t =>
        (t.fromUserId === me || t.toUserId === me) &&
        ['invited', 'negotiating'].includes(t.status),
    )
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .map(t => {
      const view = serializeTrade(req.db, t, me);
      return {
        ...view,
        direction: t.fromUserId === me ? 'outgoing' : 'incoming',
      };
    });
  res.json({ok: true, trades});
});

app.get('/trades/:id', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade) {
    return res.status(404).json({ok: false, message: 'Trade not found'});
  }
  if (trade.fromUserId !== req.user.id && trade.toUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }
  res.json({ok: true, trade: serializeTrade(req.db, trade, req.user.id)});
});

/** Send trade invite — does not pick cards yet */
app.post('/trades/invite', auth, (req, res) => {
  const other = findByUsername(req.db, req.body?.toUsername);
  if (!other) {
    return res.status(404).json({ok: false, message: 'User not found'});
  }
  if (other.id === req.user.id) {
    return res.status(400).json({ok: false, message: 'Cannot trade with yourself'});
  }
  if (friendshipStatus(req.db, req.user.id, other.id) !== 'friends') {
    return res
      .status(400)
      .json({ok: false, message: 'You can only trade with friends'});
  }

  const existing = Object.values(req.db.trades).find(
    t =>
      ['invited', 'negotiating'].includes(t.status) &&
      ((t.fromUserId === req.user.id && t.toUserId === other.id) ||
        (t.fromUserId === other.id && t.toUserId === req.user.id)),
  );
  if (existing) {
    return res.json({
      ok: true,
      message:
        existing.status === 'invited'
          ? 'Trade invite already pending'
          : 'Trade already in progress',
      tradeId: existing.id,
      trade: serializeTrade(req.db, existing, req.user.id),
    });
  }

  const id = uuidv4();
  const ts = nowIso();
  req.db.trades[id] = {
    id,
    fromUserId: req.user.id,
    toUserId: other.id,
    status: 'invited',
    fromOffer: emptyOffer(),
    toOffer: emptyOffer(),
    fromAskMore: false,
    toAskMore: false,
    createdAt: ts,
    updatedAt: ts,
  };
  save(req.db);
  res.json({
    ok: true,
    message: 'Trade invite sent',
    tradeId: id,
    trade: serializeTrade(req.db, req.db.trades[id], req.user.id),
  });
});

app.post('/trades/:id/invite/accept', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || trade.status !== 'invited') {
    return res.status(404).json({ok: false, message: 'Invite not found'});
  }
  if (trade.toUserId !== req.user.id) {
    return res
      .status(403)
      .json({ok: false, message: 'Only the invited friend can accept'});
  }
  trade.status = 'negotiating';
  trade.updatedAt = nowIso();
  save(req.db);
  res.json({
    ok: true,
    message: 'Trade started — put your cards on the table',
    trade: serializeTrade(req.db, trade, req.user.id),
  });
});

app.post('/trades/:id/invite/reject', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || trade.status !== 'invited') {
    return res.status(404).json({ok: false, message: 'Invite not found'});
  }
  if (trade.toUserId !== req.user.id && trade.fromUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }
  trade.status = trade.toUserId === req.user.id ? 'rejected' : 'cancelled';
  trade.updatedAt = nowIso();
  save(req.db);
  res.json({
    ok: true,
    message: trade.status === 'rejected' ? 'Invite declined' : 'Invite cancelled',
  });
});

/** Update ONLY your own offer */
app.put('/trades/:id/offer', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || trade.status !== 'negotiating') {
    return res.status(404).json({ok: false, message: 'Trade not active'});
  }
  if (trade.fromUserId !== req.user.id && trade.toUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }

  const cardIds = Array.from(new Set(req.body?.cardIds || [])).slice(0, 3);
  const prisms = Math.max(0, Math.floor(Number(req.body?.prisms) || 0));
  const me = req.user;

  for (const id of cardIds) {
    if (!(me.cards || []).some(c => c.id === id)) {
      return res.status(400).json({ok: false, message: 'You do not own that card'});
    }
  }
  if ((me.prismBalance || 0) < prisms) {
    return res.status(400).json({ok: false, message: 'Not enough prisms'});
  }

  const iAmFrom = trade.fromUserId === me.id;
  const offer = iAmFrom ? trade.fromOffer : trade.toOffer;
  offer.cardIds = cardIds;
  offer.prisms = prisms;
  offer.ready = false;
  // Partner must re-confirm after changes
  if (iAmFrom) {
    trade.toOffer.ready = false;
    trade.toAskMore = false; // you improved / changed — clear their ask
  } else {
    trade.fromOffer.ready = false;
    trade.fromAskMore = false;
  }
  trade.updatedAt = nowIso();
  save(req.db);
  res.json({
    ok: true,
    message: 'Offer updated',
    trade: serializeTrade(req.db, trade, me.id),
  });
});

/** Ask partner to improve their offer (+) */
app.post('/trades/:id/ask-more', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || trade.status !== 'negotiating') {
    return res.status(404).json({ok: false, message: 'Trade not active'});
  }
  if (trade.fromUserId !== req.user.id && trade.toUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }
  const iAmFrom = trade.fromUserId === req.user.id;
  if (iAmFrom) {
    trade.fromAskMore = true;
    trade.toOffer.ready = false;
  } else {
    trade.toAskMore = true;
    trade.fromOffer.ready = false;
  }
  trade.updatedAt = nowIso();
  save(req.db);
  res.json({
    ok: true,
    message: 'Asked friend for a better offer',
    trade: serializeTrade(req.db, trade, req.user.id),
  });
});

/** Ready / confirm (✓). Completes when both ready. */
app.post('/trades/:id/ready', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || trade.status !== 'negotiating') {
    return res.status(404).json({ok: false, message: 'Trade not active'});
  }
  if (trade.fromUserId !== req.user.id && trade.toUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }

  const iAmFrom = trade.fromUserId === req.user.id;
  const myOffer = iAmFrom ? trade.fromOffer : trade.toOffer;
  myOffer.ready = true;
  trade.updatedAt = nowIso();

  if (trade.fromOffer.ready && trade.toOffer.ready) {
    const result = executeNegotiatedTrade(req.db, trade);
    if (!result.ok) {
      myOffer.ready = false;
      save(req.db);
      return res.status(400).json({ok: false, message: result.message});
    }
    save(req.db);
    const me = req.db.users[req.user.id];
    return res.json({
      ok: true,
      message: 'Trade complete!',
      completed: true,
      trade: serializeTrade(req.db, trade, req.user.id),
      user: userPayload(me),
    });
  }

  save(req.db);
  res.json({
    ok: true,
    message: 'Ready — waiting for friend to confirm',
    completed: false,
    trade: serializeTrade(req.db, trade, req.user.id),
  });
});

app.post('/trades/:id/unready', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || trade.status !== 'negotiating') {
    return res.status(404).json({ok: false, message: 'Trade not active'});
  }
  if (trade.fromUserId !== req.user.id && trade.toUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }
  const iAmFrom = trade.fromUserId === req.user.id;
  if (iAmFrom) {
    trade.fromOffer.ready = false;
  } else {
    trade.toOffer.ready = false;
  }
  trade.updatedAt = nowIso();
  save(req.db);
  res.json({
    ok: true,
    message: 'Confirmation cancelled',
    trade: serializeTrade(req.db, trade, req.user.id),
  });
});

app.post('/trades/:id/cancel', auth, (req, res) => {
  const trade = req.db.trades[req.params.id];
  if (!trade || !['invited', 'negotiating'].includes(trade.status)) {
    return res.status(404).json({ok: false, message: 'Trade not found'});
  }
  if (trade.fromUserId !== req.user.id && trade.toUserId !== req.user.id) {
    return res.status(403).json({ok: false, message: 'Not your trade'});
  }
  trade.status = 'cancelled';
  trade.updatedAt = nowIso();
  save(req.db);
  res.json({ok: true, message: 'Trade cancelled'});
});

/**
 * POST /api/stylize
 * body: { imageBase64: string, style?: 'anime'|'comic' }
 * returns: { ok: true, imageBase64: string, provider: string }
 */
app.post('/api/stylize', async (req, res) => {
  try {
    const {imageBase64, style} = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ok: false, message: 'imageBase64 is required'});
    }
    const {createStylizationProvider} = require('./stylization');
    const provider = createStylizationProvider();
    const stylized = await provider.stylize(imageBase64, style || 'anime');
    return res.json({
      ok: true,
      imageBase64: stylized,
      provider: provider.name,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Stylization failed';
    console.error('[stylize]', message);
    const status = /token|api key|unauthorized|401/i.test(message)
      ? 401
      : /rate|limit|429/i.test(message)
        ? 429
        : 502;
    return res.status(status).json({ok: false, message});
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`SnapDex API listening on http://0.0.0.0:${PORT}`);
});
