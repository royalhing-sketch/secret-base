/**
 * 性格與反逆度系統 — 預留 T4 實作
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
