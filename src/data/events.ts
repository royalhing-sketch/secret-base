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
  recruitUnitId?: string;
  minMission?: number;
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
  // R1 角色事件／諜報取得事件
  {
    id: 'evt_r1_espionage_spider',
    title: '諜報線報：蜘蛛俠現身',
    description: '諜報網聯絡到街頭英雄【蜘蛛俠】，成功招募入隊！',
    recruitUnitId: 'hero_spider_man',
    minMission: 1,
  },
  {
    id: 'evt_r1_hulk',
    title: '伽馬能量異動：浩克加盟',
    description: '第二關緊急事件：【浩克】現身基地外圍並同意並肩作戰！',
    recruitUnitId: 'hero_hulk',
    minMission: 2,
  },
  {
    id: 'evt_r1_espionage_goblin',
    title: '地下諜報：綠魔接觸',
    description: '暗影諜報成功招攬【綠魔】攜滑翔翼加入陣營！',
    recruitUnitId: 'villain_green_goblin',
    minMission: 1,
  },
  {
    id: 'evt_r1_espionage_loki',
    title: '地下諜報：詭計之神洛基',
    description: '情報通道迎來【洛基】現身，以幻術協助基地行動！',
    recruitUnitId: 'villain_loki',
    minMission: 1,
  },
  {
    id: 'evt_r1_magneto',
    title: '磁場風暴：萬磁王降臨',
    description: '第四關重大事件：【萬磁王】介入戰局並加入基地戰力！',
    recruitUnitId: 'villain_magneto',
    minMission: 4,
  },
  {
    id: 'evt_r1_thanos',
    title: '宇宙霸主：薩諾斯降臨',
    description: '第五關終局事件：【薩諾斯】踏入戰場，解鎖最強反派戰力！',
    recruitUnitId: 'villain_thanos',
    minMission: 5,
  },
];
