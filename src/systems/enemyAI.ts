/**
 * 敵方 AI 系統（中Boss 來襲／敵方出擊）— 預留 T6 實作
 */
export interface EnemyWavePlan {
  id: string;
  triggerHour: number;
  isMidBoss: boolean;
}
