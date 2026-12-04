/**
 * 性格與反逆度系統（設計文件 §7.3）
 * 性格八檔數字代表每日／休整時反逆度降低基準值。
 * 反逆度上限 100，達 100 時後勤人員叛逃脫離。
 */
export type PersonalityTier =
  | 'excellent'
  | 'best'
  | 'good'
  | 'normal'
  | 'bad'
  | 'worst'
  | 'terrible'
  | 'demon';

export const PERSONALITY_DECAY: Record<PersonalityTier, number> = {
  excellent: 24,
  best: 18,
  good: 15,
  normal: 12,
  bad: 12,
  worst: 9,
  terrible: 6,
  demon: 3,
};

export const PERSONALITY_LABELS: Record<PersonalityTier, string> = {
  excellent: '極良',
  best: '最良',
  good: '良',
  normal: '普通',
  bad: '惡',
  worst: '最惡',
  terrible: '極惡',
  demon: '惡魔',
};

/**
 * 計算每日反逆度自然變化：
 * - 糧食短缺時上升（性格越差升越快）
 * - 糧食充足時依性格降低（最多降到 0）
 */
export function computeDailyLoyaltyDelta(
  personality: PersonalityTier,
  foodShortage: boolean
): number {
  const decay = PERSONALITY_DECAY[personality];
  if (foodShortage) {
    // 性格越差（decay 越細）升得越快：+6 至 +18
    return Math.max(6, Math.round(24 - decay * 0.75));
  }
  // 糧食充足時每日下降（取性格值 1/3，至少 -2）
  return -Math.max(2, Math.round(decay / 3));
}
