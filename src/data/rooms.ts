/**
 * 房間數據表（數值依設計文件 §5.3、§5.4）
 */

export type Phase1RoomId =
  | 'command'
  | 'power'
  | 'research'
  | 'factory'
  | 'warehouse'
  | 'security';

export interface RoomDefinition {
  id: Phase1RoomId;
  name: string;
  width: number;  // 橫向格數（設計文件 1x3 表示 1 層高 × 3 格闊）
  height: number; // 縱向格數
  cost: number;   // 萬元
  buildHours: number;
  requiresPower: boolean;
  description: string;
}

export const PHASE1_ROOMS: Record<Phase1RoomId, RoomDefinition> = {
  command: {
    id: 'command',
    name: '司令室',
    width: 3,
    height: 1,
    cost: 100,
    buildHours: 2,
    requiresPower: false,
    description: '基地核心；被毀＝司令死＝輸；所有人員由此出發。',
  },
  power: {
    id: 'power',
    name: '動力室',
    width: 2,
    height: 1,
    cost: 100,
    buildHours: 0,
    requiresPower: false,
    description: '全基地動力；斷開即停運，研究／生產暫停。',
  },
  research: {
    id: 'research',
    name: '研究室',
    width: 2,
    height: 1,
    cost: 500,
    buildHours: 6,
    requiresPower: true,
    description: '研發單位／商品／食糧／彈藥。',
  },
  factory: {
    id: 'factory',
    name: '工場',
    width: 2,
    height: 1,
    cost: 500,
    buildHours: 6,
    requiresPower: true,
    description: '生產糧食／商品／彈藥；每間 1 名作業員。',
  },
  warehouse: {
    id: 'warehouse',
    name: '倉庫',
    width: 2,
    height: 1,
    cost: 200,
    buildHours: 2,
    requiresPower: true,
    description: '存商品／彈藥；每間容量按關卡 100／200／300。',
  },
  security: {
    id: 'security',
    name: '保安室',
    width: 2,
    height: 1,
    cost: 1000,
    buildHours: 8,
    requiresPower: true,
    description: '英雄駐守；敵襲自動迎擊；上限 8 人；兼保健功能。',
  },
};
