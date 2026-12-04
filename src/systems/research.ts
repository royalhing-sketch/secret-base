/**
 * 研究隊列系統 — 預留 T7 實作
 */
export interface ResearchTask {
  id: string;
  targetId: string;
  remainingHours: number;
  paused: boolean;
}
