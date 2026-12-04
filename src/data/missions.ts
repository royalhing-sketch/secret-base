/**
 * 關卡數據表（依設計文件 §11）
 */

export interface MissionConfig {
  id: number;
  title: string;
  seed: number;
  mapWidth: number;
  mapHeight: number;
  startingFunds: number;
  startingFood: number;
}

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: '第一關：地下起點',
    seed: 20261204,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 10000,
    startingFood: 500,
  },
];
