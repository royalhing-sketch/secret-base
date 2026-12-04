/**
 * 工場生產隊列系統 — 預留 T7 實作
 */
export interface ProductionTask {
  id: string;
  goodsId: string;
  remainingHours: number;
  paused: boolean;
}
