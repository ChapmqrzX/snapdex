import {dayKey} from './quests';

export const DAILY_LOGIN_XP = 200;
export const SUNDAY_LOGIN_PRISMS = 200;

export type DailyRewardKind = 'xp' | 'prisms';

export type DailyRewardInfo = {
  day: string;
  kind: DailyRewardKind;
  amount: number;
  title: string;
  subtitle: string;
};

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

export function canClaimDailyReward(claimedDay: string | null | undefined): boolean {
  return claimedDay !== dayKey();
}
