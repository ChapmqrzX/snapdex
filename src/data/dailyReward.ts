import {dayKey} from './quests';

export const DAILY_LOGIN_XP = 200;
export const SUNDAY_LOGIN_PRISMS = 200;

/** Streak milestones → reward multiplier */
export const STREAK_MILESTONES = [3, 7, 14] as const;

export type DailyRewardKind = 'xp' | 'prisms';

export type DailyRewardInfo = {
  day: string;
  kind: DailyRewardKind;
  /** Base amount before streak multiplier */
  amount: number;
  title: string;
  subtitle: string;
};

export function streakMultiplier(streak: number): number {
  if (streak >= 14) {
    return 2;
  }
  if (streak >= 7) {
    return 1.5;
  }
  if (streak >= 3) {
    return 1.25;
  }
  return 1;
}

export function nextStreakMilestone(streak: number): number | null {
  for (const m of STREAK_MILESTONES) {
    if (streak < m) {
      return m;
    }
  }
  return null;
}

/** Sunday = week-end prism bonus; other days = XP */
export function dailyRewardForDate(d = new Date()): DailyRewardInfo {
  const day = dayKey(d);
  const isSunday = d.getDay() === 0;
  if (isSunday) {
    return {
      day,
      kind: 'prisms',
      amount: SUNDAY_LOGIN_PRISMS,
      title: 'Pazar ödülü',
      subtitle: `Haftalık giriş! +${SUNDAY_LOGIN_PRISMS} 💎 Prisms`,
    };
  }
  return {
    day,
    kind: 'xp',
    amount: DAILY_LOGIN_XP,
    title: 'Günlük giriş',
    subtitle: `Bugünkü hediye: +${DAILY_LOGIN_XP} XP`,
  };
}

export function canClaimDailyReward(
  claimedDay: string | null | undefined,
): boolean {
  return claimedDay !== dayKey();
}

/**
 * Continuity: claim yesterday → streak+1; claim today already handled;
 * gap → reset to 1. First ever claim → 1.
 */
export function nextLoginStreak(
  previousStreak: number,
  lastClaimedDay: string | null | undefined,
  today = dayKey(),
): number {
  if (!lastClaimedDay) {
    return 1;
  }
  if (lastClaimedDay === today) {
    return Math.max(1, previousStreak);
  }
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = dayKey(y);
  if (lastClaimedDay === yesterday) {
    return Math.max(1, previousStreak) + 1;
  }
  return 1;
}

export function applyStreakAmount(base: number, streak: number): number {
  return Math.round(base * streakMultiplier(streak));
}
