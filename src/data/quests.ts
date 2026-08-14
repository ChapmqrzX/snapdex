import type {Rarity} from '../theme';

export type QuestKind =
  | 'any_snap'
  | 'hour_window'
  | 'sunset'
  | 'night'
  | 'zones'
  | 'historic'
  | 'park'
  | 'water';

export type QuestDef = {
  id: string;
  emoji: string;
  title: string;
  description: string;
  kind: QuestKind;
  target: number;
  /** Small prism sprinkle — main free progress is XP */
  rewardPrisms: number;
  /** Primary free currency from quests */
  rewardXp: number;
  grantRare: boolean;
  rewardLabel: string;
  hourStart?: number;
  hourEnd?: number;
};

export const EXPLORE_ZONES = [
  {id: 'harbor', label: 'Harbor Edge', emoji: '🌊', top: '62%', left: '18%'},
  {id: 'park', label: 'Green Loop', emoji: '🌳', top: '48%', left: '42%'},
  {id: 'oldtown', label: 'Old Town', emoji: '🏛️', top: '34%', left: '68%'},
  {id: 'ridge', label: 'Sunset Ridge', emoji: '🌅', top: '26%', left: '32%'},
  {id: 'nightmarket', label: 'Night Market', emoji: '🌙', top: '70%', left: '58%'},
] as const;

export type ExploreZoneId = (typeof EXPLORE_ZONES)[number]['id'];

function labelFor(xp: number, prisms: number, rare: boolean): string {
  const parts = [`+${xp} XP`];
  if (prisms > 0) {
    parts.push(`+${prisms} 💎`);
  }
  if (rare) {
    parts.push('Rare');
  }
  return parts.join(' · ');
}

function windowQuest(
  id: string,
  emoji: string,
  title: string,
  hourStart: number,
  hourEnd: number,
  rewardXp: number,
  rewardPrisms = 0,
  grantRare = false,
): QuestDef {
  const endLabel =
    hourEnd === 24 ? '00:00' : `${String(hourEnd).padStart(2, '0')}:00`;
  const startLabel = `${String(hourStart).padStart(2, '0')}:00`;
  return {
    id,
    emoji,
    title,
    description: `${startLabel}–${endLabel} arasında en az bir anı yakala.`,
    kind: 'hour_window',
    target: 1,
    rewardXp,
    rewardPrisms,
    grantRare,
    rewardLabel: labelFor(rewardXp, rewardPrisms, grantRare),
    hourStart,
    hourEnd,
  };
}

function countQuest(
  id: string,
  emoji: string,
  title: string,
  target: number,
  rewardXp: number,
  rewardPrisms = 0,
  grantRare = false,
): QuestDef {
  return {
    id,
    emoji,
    title,
    description: `Bugün ${target} snapshot çek.`,
    kind: 'any_snap',
    target,
    rewardXp,
    rewardPrisms,
    grantRare,
    rewardLabel: labelFor(rewardXp, rewardPrisms, grantRare),
  };
}

/** 1 featured + 4 side quests each calendar day */
export const DAILY_QUEST_COUNT = 5;
export const SIDE_QUEST_COUNT = DAILY_QUEST_COUNT - 1;

/**
 * XP economy (~100 XP/day if all 5 daily quests done → ~3000 in 30 days):
 * enough for ~3–4 cards Common→Iconic (800 XP each). Prisms remain faster.
 */
export const QUEST_POOL: QuestDef[] = [
  countQuest('snap-3', '📸', 'Üçlük seri', 3, 18, 20),
  countQuest('snap-5', '🔥', 'Bugün 5 snapshot', 5, 24, 30, true),
  countQuest('snap-7', '⚡', 'Yedi anı maratonu', 7, 28, 40, true),
  countQuest('snap-2', '✨', 'Çift kare', 2, 14, 15),
  countQuest('snap-10', '🏆', 'Onluk efsane', 10, 32, 50, true),

  windowQuest('window-20-21', '🕘', 'Akşam 8–9 arası', 20, 21, 22, 25, true),
  windowQuest('window-21-22', '🌠', 'Gece 9–10', 21, 22, 20, 20),
  windowQuest('window-12-13', '🍽️', 'Öğle arası kare', 12, 13, 16, 15),
  windowQuest('window-7-9', '☀️', 'Sabah enerjisi', 7, 9, 18, 20),
  windowQuest('window-15-16', '☕', 'İkindi molası', 15, 16, 16, 15),
  windowQuest('window-18-19', '🌇', 'Akşamüstü', 18, 19, 18, 20),
  windowQuest('window-22-23', '🦉', 'Gece kuşu', 22, 23, 24, 25, true),
  windowQuest('window-6-7', '🐓', 'Erken kalkan', 6, 7, 26, 30, true),
  windowQuest('window-11-12', '🌤️', 'Öğleden önce', 11, 12, 15, 10),
  windowQuest('window-16-17', '🎒', 'Okul/iş çıkışı', 16, 17, 16, 15),

  {
    id: 'sunset',
    emoji: '🌅',
    title: 'Gün batımını yakala',
    description: 'Altın saatlerde (17:00–20:00) bir anı çek.',
    kind: 'sunset',
    target: 1,
    rewardXp: 20,
    rewardPrisms: 20,
    grantRare: false,
    rewardLabel: labelFor(20, 20, false),
  },
  {
    id: 'night',
    emoji: '🌙',
    title: 'Gece fotoğrafı',
    description: '20:00–05:00 arası bir anı yakala.',
    kind: 'night',
    target: 1,
    rewardXp: 20,
    rewardPrisms: 20,
    grantRare: false,
    rewardLabel: labelFor(20, 20, false),
  },
  {
    id: 'morning-rush',
    emoji: '🏃',
    title: 'Sabah koşusu',
    description: '06:00–10:00 arasında 2 snapshot çek.',
    kind: 'hour_window',
    target: 2,
    hourStart: 6,
    hourEnd: 10,
    rewardXp: 24,
    rewardPrisms: 25,
    grantRare: false,
    rewardLabel: labelFor(24, 25, false),
  },
  {
    id: 'golden-double',
    emoji: '✨',
    title: 'Altın saat çifti',
    description: '17:00–20:00 arasında 2 anı yakala.',
    kind: 'sunset',
    target: 2,
    rewardXp: 28,
    rewardPrisms: 35,
    grantRare: true,
    rewardLabel: labelFor(28, 35, true),
  },
  {
    id: 'first-snap',
    emoji: '🎯',
    title: 'İlk kare',
    description: 'Bugün herhangi bir anı yakala.',
    kind: 'any_snap',
    target: 1,
    rewardXp: 12,
    rewardPrisms: 10,
    grantRare: false,
    rewardLabel: labelFor(12, 10, false),
  },
  {
    id: 'three-zones',
    emoji: '🗺️',
    title: '3 farklı bölge',
    description: 'Bugün 3 farklı GPS bölgesinde fotoğraf çek (konum izni önerilir).',
    kind: 'zones',
    target: 3,
    rewardXp: 30,
    rewardPrisms: 40,
    grantRare: true,
    rewardLabel: labelFor(30, 40, true),
  },
  {
    id: 'historic-500',
    emoji: '🏛️',
    title: 'Tarihi yapı',
    description: 'Tarihi bir yapıyı fotoğrafla (görevi aktifleştirip çek).',
    kind: 'historic',
    target: 1,
    rewardXp: 22,
    rewardPrisms: 25,
    grantRare: true,
    rewardLabel: labelFor(22, 25, true),
  },
  {
    id: 'park',
    emoji: '🌳',
    title: 'Park molası',
    description: 'Yeşil bir alanda anı yakala.',
    kind: 'park',
    target: 1,
    rewardXp: 18,
    rewardPrisms: 20,
    grantRare: false,
    rewardLabel: labelFor(18, 20, false),
  },
  {
    id: 'water',
    emoji: '🌊',
    title: 'Su kenarı',
    description: 'Deniz, göl veya nehir kenarında çek.',
    kind: 'water',
    target: 1,
    rewardXp: 18,
    rewardPrisms: 20,
    grantRare: false,
    rewardLabel: labelFor(18, 20, false),
  },
];

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addDaysKey(key: string, delta: number): string {
  const d = parseDayKey(key);
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}

/** Stable absolute day index for rotating the pool */
function dayIndex(key: string): number {
  return Math.floor(parseDayKey(key).getTime() / 86400000);
}

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h || 1;
}

/** Fixed shuffle of the pool — consecutive days take the next window of 5 */
function rotationOrder(): number[] {
  const n = QUEST_POOL.length;
  const idx = Array.from({length: n}, (_, i) => i);
  let h = hashSeed('snapdex-quest-rotation-v2');
  for (let i = n - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx;
}

const ROTATION = rotationOrder();

export function questsForDay(key = dayKey()): {
  featured: QuestDef;
  side: QuestDef[];
  all: QuestDef[];
} {
  const n = QUEST_POOL.length;
  const start = (dayIndex(key) * DAILY_QUEST_COUNT) % n;
  const picks = Array.from({length: DAILY_QUEST_COUNT}, (_, i) => {
    return QUEST_POOL[ROTATION[(start + i) % n]];
  });
  const [featured, ...side] = picks;
  return {featured, side, all: picks};
}

export type UpcomingQuest = {
  quest: QuestDef;
  /** Relative label e.g. "Yarın", "2 gün sonra" */
  whenLabel: string;
  dayKey: string;
};

/**
 * Previews quests scheduled for upcoming days (not today's 5).
 * Dedupes if the rotation wraps and a quest appears twice.
 */
export function questsFromOtherDays(
  key = dayKey(),
  lookAheadDays = 6,
): UpcomingQuest[] {
  const todayIds = new Set(questsForDay(key).all.map(q => q.id));
  const seen = new Set<string>();
  const out: UpcomingQuest[] = [];

  for (let delta = 1; delta <= lookAheadDays; delta++) {
    const otherKey = addDaysKey(key, delta);
    const whenLabel = delta === 1 ? 'Yarın' : `${delta} gün sonra`;
    for (const quest of questsForDay(otherKey).all) {
      if (todayIds.has(quest.id) || seen.has(quest.id)) {
        continue;
      }
      seen.add(quest.id);
      out.push({quest, whenLabel, dayKey: otherKey});
    }
  }
  return out;
}

export function isSunsetHour(hour: number): boolean {
  return hour >= 17 && hour < 20;
}

export function isNightHour(hour: number): boolean {
  return hour >= 20 || hour < 5;
}

export function inHourWindow(
  hour: number,
  start?: number,
  end?: number,
): boolean {
  if (start == null || end == null) {
    return false;
  }
  if (start === end) {
    return true;
  }
  if (start < end) {
    return hour >= start && hour < end;
  }
  return hour >= start || hour < end;
}

export function pickRandomZone(): ExploreZoneId {
  const z = EXPLORE_ZONES[Math.floor(Math.random() * EXPLORE_ZONES.length)];
  return z.id;
}

export function zoneById(id: string) {
  return EXPLORE_ZONES.find(z => z.id === id);
}

export type CaptureContext = {
  hour: number;
  zoneId: ExploreZoneId;
  /** Explicit user confirmation for place quests — never auto-filled */
  tag?: 'historic' | 'park' | 'water' | null;
  activeQuestId: string | null;
};

/**
 * Strict matching: wrong time / wrong place / inactive zone quest → no credit.
 * Place quests need an explicit matching tag (user must confirm).
 */
export function captureMatchesQuest(
  quest: QuestDef,
  ctx: CaptureContext,
): boolean {
  switch (quest.kind) {
    case 'any_snap':
      return true;
    case 'hour_window':
      return inHourWindow(ctx.hour, quest.hourStart, quest.hourEnd);
    case 'sunset':
      return isSunsetHour(ctx.hour);
    case 'night':
      return isNightHour(ctx.hour);
    case 'zones':
      return ctx.activeQuestId === quest.id;
    case 'historic':
      return ctx.tag === 'historic';
    case 'park':
      return ctx.tag === 'park';
    case 'water':
      return ctx.tag === 'water';
    default:
      return false;
  }
}

/** Why an active quest did not get credit (no XP/prisms for that quest) */
export function questMissReason(quest: QuestDef, hour: number): string | null {
  switch (quest.kind) {
    case 'hour_window': {
      if (inHourWindow(hour, quest.hourStart, quest.hourEnd)) {
        return null;
      }
      const start = String(quest.hourStart ?? 0).padStart(2, '0');
      const end = String(quest.hourEnd ?? 0).padStart(2, '0');
      return `Bu görev yalnızca ${start}:00–${end}:00 arasında sayılır. Ödül yok.`;
    }
    case 'sunset':
      return isSunsetHour(hour)
        ? null
        : 'Gün batımı görevi yalnızca 17:00–20:00 arasında sayılır. Ödül yok.';
    case 'night':
      return isNightHour(hour)
        ? null
        : 'Gece görevi yalnızca 20:00–05:00 arasında sayılır. Ödül yok.';
    case 'historic':
    case 'park':
    case 'water':
      return 'Yer görevi için doğru türü onaylaman gerekir. Ödül yok.';
    case 'zones':
      return 'Bölge görevi için önce Quests’ten görevi aktifleştir.';
    default:
      return null;
  }
}

export function isPlaceQuestKind(
  kind: QuestKind,
): kind is 'historic' | 'park' | 'water' {
  return kind === 'historic' || kind === 'park' || kind === 'water';
}

export function rarityBumpForReward(grantRare: boolean): {
  rarity: Rarity;
  level: number;
} | null {
  if (!grantRare) {
    return null;
  }
  return {rarity: 'rare', level: 2};
}
