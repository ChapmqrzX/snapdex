const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
const dbPath = path.join(dataDir, 'snapdex.json');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, {recursive: true});
}

function emptyDb() {
  return {users: {}, friendships: {}, trades: {}};
}

function load() {
  if (!fs.existsSync(dbPath)) {
    return emptyDb();
  }
  try {
    return {...emptyDb(), ...JSON.parse(fs.readFileSync(dbPath, 'utf8'))};
  } catch {
    return emptyDb();
  }
}

function save(db) {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
}

function pairKey(a, b) {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

function publicProfile(user) {
  const podiumIds = Array.isArray(user.podiumCardIds)
    ? user.podiumCardIds
    : [null, null, null];
  const podiumCards = [0, 1, 2].map(i => {
    const id = podiumIds[i];
    if (!id) {
      return null;
    }
    return (user.cards || []).find(c => c.id === id) || null;
  });
  const lastSeenAt = user.lastSeenAt || user.updatedAt || null;
  const online =
    !!lastSeenAt && Date.now() - new Date(lastSeenAt).getTime() < 5 * 60 * 1000;
  return {
    key: user.username,
    id: user.id,
    displayName: user.displayName,
    avatarUri: user.avatarUri || null,
    memoryCount: (user.cards || []).length,
    prismBalance: user.prismBalance || 0,
    podiumCards,
    lastSeenAt,
    online,
  };
}

module.exports = {
  load,
  save,
  pairKey,
  publicProfile,
  dbPath,
};
