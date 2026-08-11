import type {CatCard, PrismPackage, MapPin, UnchartedZone} from '../types';

export const STARTER_CARDS: CatCard[] = [
  {
    id: '001',
    name: 'Solar Phoenix',
    rarity: 'legendary',
    emoji: '🔥',
    imageUri:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAI4IaToRP3Ck_9JTImfVZI6ezIAfbec5LWSY2_GixIbpwfxLi90OPT0JSaH_2u_Sba9rJk14FlmZoF1BXr6LuJs471XbYZhlcs4KN357k7nlIMJqvoMxkZvgo-eFwiwALmTc2pEM3zuCXeGyGfdNz4i_qSXXkJe_0VqqW4eF_kOhoi0NPxq7CnKym1N0--Bc63M24O_rEaqP0zV6rbgtZgdPkt-T9x2t2dn66brDyVKWvATENRy6wP',
    level: 8,
    maxLevel: 10,
    stats: {charm: 88, stealth: 61, luck: 94},
    capturedAt: '2026-07-18T09:15:00Z',
    locationLabel: 'A mythical beast born from the core of a dying star.',
  },
  {
    id: '042',
    name: 'Crystal Keep',
    rarity: 'epic',
    emoji: '🏰',
    imageUri:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDWOKh5kJD0IADp7uOFesZ72aJwXDUm3tm0XoUP7GXwJPsnlFVJlzUxVm9Xgp7qbXuONM202ABknHjTFdd5_KVtUYkeDem3pWi8f_2vBFUbM8u4xiEpGQiLHD3qw2hitztpK-ZBFclREHujd9h51FMHRLCB6UG2pD8j2VGrsNpX2_MK7z70OF-6-f1b4Nbw3xn61Q49seIgyIHesMLfaC1jixa6E81j1qjx7d_4E74so5GpRjp_MLwi',
    level: 6,
    maxLevel: 10,
    stats: {charm: 44, stealth: 52, luck: 31},
    capturedAt: '2026-07-15T21:00:00Z',
    locationLabel: 'An ancient fortress hovering above the Neon Wastes.',
  },
  {
    id: '015',
    name: 'Aero Glider',
    rarity: 'rare',
    emoji: '🛹',
    imageUri:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBYQPc__MVkq2SmDMMlqbkHj0Zs81s_VydijxyW6Aja_uqs-rl6wMRAe82zycabgTv5GhGQJuSp3qSDEUaBH6mzLome-jdxCzM-da2EP4AJ0pbAUVH7CO_UFzB527Gap3N34NqrK-9-1h_dzGmBiWRgGzG2V0YteNSFMxlv5Hk-1nPYrY8aWYL70dpVvHetWACIzMxQ1vcyZNYG1yYvSu2Poj1IJZqfdtD-KD_6LxWdNEWOgOVzt9IH',
    level: 4,
    maxLevel: 10,
    stats: {charm: 28, stealth: 22, luck: 18},
    capturedAt: '2026-07-12T18:30:00Z',
    locationLabel: 'Quick transport for navigating the urban canopy.',
  },
  {
    id: '088',
    name: 'Robo Pup',
    rarity: 'common',
    emoji: '🤖',
    imageUri:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC4HS1_8Ac-NQ5QZ9-PbiNA5-vLqiL-unvkv805e-e2iS3_KJtOB2_vKpwE7E9dLsGbPO3ZxnESGAFWKf87SAtWwBMatC5WbmKZX0PmosvsxPWVv19xyh0KxCvSJsQ78v5AOayfdweMMVMSRmcwO2aGCQVbPCTRgQXoFAgT9Y17aDKeiq4oerq702lafnhUh60MJnt7tb-S0YFt8lLxLVUKid8IhVXOxgZD3gOBKH0DBiovSdpoIpb7',
    level: 2,
    maxLevel: 10,
    stats: {charm: 12, stealth: 8, luck: 10},
    capturedAt: '2026-07-10T12:00:00Z',
    locationLabel: 'A loyal mechanical companion for everyday adventures.',
  },
  {
    id: '092',
    name: 'Neon Nectar',
    rarity: 'common',
    emoji: '🧃',
    imageUri:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBeQQ8qIbWTzzSxLWJVOor2F_coA1criIj5oVdJoHurH1Xo_5FBjR_hoRx3A1WY981iQYjC19RQv477iArDcyQfjy_AxYSN9ixMe4FYnE5tFCf0fJ8CN3CO7YgUKf9uGJNqNo48PkbmvfB4SJo6zcvtugJfUI7xRkCIf4DTnJFnylJjJrXGG-Syn0qUDD7kYConsfd1Ooxcaj23bPyLV59NSv1flS7SkOc0wwoBJ5OLGz-x6rCpqDYA',
    level: 1,
    maxLevel: 10,
    stats: {charm: 9, stealth: 11, luck: 7},
    capturedAt: '2026-07-19T14:00:00Z',
    locationLabel: 'Restores stamina for long exploration runs.',
  },
  {
    id: '034',
    name: 'Astral Compass',
    rarity: 'rare',
    emoji: '🧭',
    imageUri:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD2UCN-GEkFYXSevGu-Pp8Jpn5MQ17t-2Lavpjem4YzDEIceUUJr7s6lbrUU1VorPR_8gS83lE5PiG8wVxQ-oIWmBy3YyKqEtFbGkL56Hk-sA9NNBoF6hHW-WGkDWdhhG-myK1Gajxwoz7_hFWBMqiu8rSGUiBd8q958C1MxLsLOzW-Ifz217z4kGlmer2EII5N4ddYfGuEVz77g9-p8nOfGamHSoFoBxqozhoMxADL-ozjzEcXDMXt',
    level: 3,
    maxLevel: 10,
    stats: {charm: 24, stealth: 30, luck: 16},
    capturedAt: '2026-07-20T16:45:00Z',
    locationLabel: 'Points the way to hidden realms and lost treasures.',
  },
];

export const UPGRADE_FEATURED: CatCard = {
  id: 'nav-1',
  name: 'Stellar Navigator',
  rarity: 'epic',
  emoji: '🌌',
  imageUri:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDsb5ZpND5urTBh5jCfOBDtEToVy3HStPfA0GYbZw6k_z1p3qalaMhpmZGt-5UyTHs9AFMbd62tmGoPJs4I-oEO7PJCAIooT1JyczZ_5SKB36B9SOC8M_TSAzYdvaoykevaT7G_xPU1cpxxmk08x9mYxd1nwHfyy_-z7x8o9C4ytwrMm-tyerD1ISsmWcdMnjsk67tG1MQJfKGGA3xMi347GNntgu81EreuyirsP0SUBQ7RLf_GPNoH',
  level: 4,
  maxLevel: 10,
  stats: {charm: 85, stealth: 40, luck: 62},
  capturedAt: '2026-07-14T10:00:00Z',
  locationLabel:
    'A legendary explorer of the vibrant horizons, guiding ships through cosmic dust.',
};

export const PRISM_PACKAGES: PrismPackage[] = [
  {
    id: 'starter',
    name: 'Starter Pouch',
    prisms: 4500,
    priceLabel: '$4.99',
    accent: 'coral',
    emoji: '💎',
  },
  {
    id: 'explorer',
    name: 'Explorer Chest',
    prisms: 10500,
    priceLabel: '$19.99',
    badge: 'Best Value',
    accent: 'legendary',
    emoji: '💎',
  },
  {
    id: 'legendary',
    name: 'Legendary Vault',
    prisms: 50000,
    priceLabel: '$49.99',
    accent: 'turquoise',
    emoji: '💎',
  },
];

export const PACKAGE_BLURBS: Record<string, string> = {
  starter: '4,500 Prisms + 2 Rare Cards',
  explorer: '10,500 Prisms + 5 Epic Cards + 1 Week Boost',
  legendary: '50,000 Prisms + Guaranteed Legendary',
};

export const PACKAGE_IMAGES: Record<string, number> = {
  starter: require('../../assets/packs/pack-starter.png'),
  explorer: require('../../assets/packs/pack-explorer.png'),
  legendary: require('../../assets/packs/pack-legendary.png'),
};

export const UPGRADE_COST = 1000;

/** Free trial / starter grant — enough for 2× Rare upgrades */
export const FREE_TRIAL_PRISMS = 2000;

export const MAX_CARD_LEVEL = 5;

export const LEVEL_RARITY: Record<number, import('../theme').Rarity> = {
  1: 'common',
  2: 'rare',
  3: 'epic',
  4: 'legendary',
  5: 'iconic',
};

/** Cost to upgrade FROM this level to the next (Prisms — paid path) */
export const UPGRADE_COST_BY_LEVEL: Record<number, number> = {
  1: 1000,
  2: 2500,
  3: 6000,
  4: 15000,
};

/**
 * XP upgrade costs — free path via daily quests.
 * ~80 XP/day if all 4 daily quests done → 2400 XP in 30 days
 * = enough to take 3 cards Common → Iconic (800 XP each).
 * Prisms stay the fast/paid path.
 */
export const UPGRADE_XP_COST_BY_LEVEL: Record<number, number> = {
  1: 80, // → Rare
  2: 160, // → Epic
  3: 240, // → Legendary
  4: 320, // → Iconic
  // full path = 800 XP per card
};

export function getUpgradeCost(fromLevel: number): number | null {
  return UPGRADE_COST_BY_LEVEL[fromLevel] ?? null;
}

export function getUpgradeXpCost(fromLevel: number): number | null {
  return UPGRADE_XP_COST_BY_LEVEL[fromLevel] ?? null;
}

/** Total prisms spent upgrading a card from level 1 up to its current level */
export function getInvestedPrisms(level: number): number {
  let total = 0;
  const capped = Math.min(Math.max(level, 1), MAX_CARD_LEVEL);
  for (let from = 1; from < capped; from++) {
    total += UPGRADE_COST_BY_LEVEL[from] ?? 0;
  }
  return total;
}

/** Refund on delete — half of invested upgrade prisms */
export function getDeleteRefund(level: number): number {
  return Math.floor(getInvestedPrisms(level) / 2);
}

export function rarityForLevel(level: number): import('../theme').Rarity {
  return LEVEL_RARITY[level] ?? 'common';
}

/** Weighted roll — lower values are more common; 99 is rarest. */
function weightedPick(values: number[], weights: number[]): number {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let ticket = Math.random() * total;
  for (let i = 0; i < values.length; i++) {
    ticket -= weights[i];
    if (ticket <= 0) {
      return values[i];
    }
  }
  return values[values.length - 1];
}

/**
 * Score by rarity (inclusive ranges):
 * common 60 | rare 70–75 | epic 80–85 | legendary 90–95 | iconic 96–99
 */
export function rollScoreForRarity(
  rarity: import('../theme').Rarity,
): number {
  switch (rarity) {
    case 'common':
      return 60;
    case 'rare':
      return weightedPick([70, 71, 72, 73, 74, 75], [34, 24, 17, 12, 8, 5]);
    case 'epic':
      return weightedPick([80, 81, 82, 83, 84, 85], [34, 24, 17, 12, 8, 5]);
    case 'legendary':
      return weightedPick([90, 91, 92, 93, 94, 95], [34, 24, 17, 12, 8, 5]);
    case 'iconic':
      // 99 is intentionally rare (~4%)
      return weightedPick([96, 97, 98, 99], [50, 28, 18, 4]);
    default:
      return 60;
  }
}

export function scoreForCard(card: {
  score?: number;
  rarity: import('../theme').Rarity;
}): number {
  if (typeof card.score === 'number') {
    return card.score;
  }
  switch (card.rarity) {
    case 'rare':
      return 70;
    case 'epic':
      return 80;
    case 'legendary':
      return 90;
    case 'iconic':
      return 96;
    default:
      return 60;
  }
}

/**
 * Trade market value from the card's top-left score (+ upgrade investment).
 * Score 99 (~3–4% iconic rolls) is intentionally very expensive.
 */
export function tradeValueForCard(card: {
  score?: number;
  rarity: import('../theme').Rarity;
  level: number;
}): number {
  const score = Math.min(99, Math.max(1, scoreForCard(card)));
  // Exponential curve on score badge (sol üst):
  // 60≈450 · 70≈2.1k · 80≈10k · 90≈48k · 96≈120k · 99≈250k+
  const scoreValue = Math.round(280 * Math.pow(1.175, score - 60));
  const mythicBoost = score >= 99 ? 120000 : score >= 98 ? 45000 : score >= 96 ? 18000 : 0;
  const levelBoost = 1 + Math.max(0, (card.level || 1) - 1) * 0.18;
  const invested = getInvestedPrisms(card.level || 1);
  return Math.round((scoreValue + mythicBoost) * levelBoost + invested);
}

export const DEFAULT_REGION = {
  latitude: 37.78825,
  longitude: -122.4324,
  latitudeDelta: 0.04,
  longitudeDelta: 0.03,
};

export const COMMUNITY_PINS: MapPin[] = [
  {
    id: 'p1',
    latitude: 37.7895,
    longitude: -122.4305,
    title: 'Epic Find',
    rarity: 'epic',
  },
  {
    id: 'p2',
    latitude: 37.7868,
    longitude: -122.4342,
    title: 'Dog Spot',
    rarity: 'common',
  },
  {
    id: 'p3',
    latitude: 37.7872,
    longitude: -122.4289,
    title: 'Oasis',
    rarity: 'legendary',
  },
];

export const UNCHARTED_ZONES: UnchartedZone[] = [
  {
    id: 'z1',
    latitude: 37.791,
    longitude: -122.431,
    radius: 280,
    label: 'Uncharted Zone - High Rarity!',
  },
];

export const ONBOARDING_MAP_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuC5iXyKSAVAUiJD8sujeGVZSFImvicQfsMP0XTzwnl9JH-j4E7Wpw9TKGNB2BwxtJnIBuJyiiqJclWq5uGi8T9a8YsoFlZqq4Q4p_Xsd8lDyFuOPuJYqNW8n25fKnTKGe9Imt_dV1ee12_3-b83xV9Vxsh2AnNH7wH6QgioA9PbpAZLIdJQRuXaggTKVhLYnfyZeYPHveDc3c6f7RajsT1QffQeeN4PVO_H-prII-XodhhtCED3QfiS';

export const CAMERA_PREVIEW_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA87zvLm7zgOGz0hHHG0kWyswZgEbMGD4IvCXCYd_kX_PQV0OeJfhHa2RCpy-Tlis7vJgy8e-JGNnIl0_Bzk0jr-I4Z1HmSi_jUuvPOLqn04vvaAlwFmn5I_FH0fkaWDDVu7egwrvxdzYz5ih_kPsUAsOBTuqZLQqbs7mFUMGsegtJNU-1gKqHBNMPhCE9MBBRq5gMSYA1pw9Czs-ICElBHLI2irxY3nqW9N4ZN2bhMNSy2wSSylu8r';
