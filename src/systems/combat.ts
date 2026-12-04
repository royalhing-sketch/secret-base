/**
 * 戰鬥判定系統（攻／防／必殺／硬直／屬性相剋）— 預留 T5 實作
 */
export function calculateBaseDamage(atk: number, def: number): number {
  return Math.max(1, atk - def);
}
