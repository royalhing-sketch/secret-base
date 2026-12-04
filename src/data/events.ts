/**
 * 原創事件池（設計文件 §10 — T10）
 * 包含固定日數事件與隨機事件（博士投靠、通訊員報料、豐收、醫院特別事件、設施檢修等）。
 */

export interface GameEventDefinition {
  id: string;
  title: string;
  description: string;
  fundsDelta?: number;
  foodDelta?: number;
  rebellionDelta?: number;
  recruitsDoctor?: boolean;
  triggerDay?: number;
}

export const EVENT_POOL: GameEventDefinition[] = [
  {
    id: 'evt_day3_intel',
    title: '通訊員緊急報料',
    description: '通訊員攔截到敵方補給路線情報，奪取資金 +1,500 萬！',
    fundsDelta: 1500,
    triggerDay: 3,
  },
  {
    id: 'evt_day5_doctor_join',
    title: '流浪博士前來投靠',
    description: '一位崇拜秘密基地嘅原創教授前來加入，研究力大幅上升（+3 博士單位）！',
    recruitsDoctor: true,
    triggerDay: 5,
  },
  {
    id: 'evt_day7_hospital',
    title: '7 號清晨特別事件',
    description: '地上設施人氣急升，市民熱烈支持，獲得資金 +2,500 萬與糧食 +150t！',
    fundsDelta: 2500,
    foodDelta: 150,
    triggerDay: 7,
  },
  {
    id: 'evt_harvest',
    title: '地下農作大豐收',
    description: '地底水耕試驗成功，額外收成糧食 +200t，全員士氣提升！',
    foodDelta: 200,
    rebellionDelta: -5,
  },
  {
    id: 'evt_sponsor',
    title: '神秘贊助人捐款',
    description: '收到匿名贊助人匯款 +1,800 萬元支援基地建設！',
    fundsDelta: 1800,
  },
  {
    id: 'evt_minor_fault',
    title: '地下線路小故障',
    description: '緊急搶修開支 -300 萬元，幸好未影響動力室運作。',
    fundsDelta: -300,
  },
];
