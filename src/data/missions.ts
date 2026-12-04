/**
 * 5 關關卡數據表（設計文件 §11）
 * 全部敵方司令與中Boss 均為原創角色，等級與解鎖節奏依設計文件 §11。
 */

export interface MidBossSpec {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  raidsBeforeDeploy: number;
}

export interface MissionConfig {
  id: number;
  title: string;
  briefing: string;
  seed: number;
  mapWidth: number;
  mapHeight: number;
  startingFunds: number;
  startingFood: number;
  enemyCommanderName: string;
  enemyCommanderLevel: number;
  enemyCommanderHp: number;
  enemyCommanderAtk: number;
  enemyCommanderDef: number;
  enemyCommanderSpecial: number;
  midBosses: MidBossSpec[];
  unlocks: string[];
}

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: '第一關：地下起點',
    briefing: '建立地下秘密基地，擊退中Boss 來襲並攻陷敵方前線據點！',
    seed: 20261204,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 10000,
    startingFood: 500,
    enemyCommanderName: '暗影司令・黑曜',
    enemyCommanderLevel: 17,
    enemyCommanderHp: 190,
    enemyCommanderAtk: 46,
    enemyCommanderDef: 24,
    enemyCommanderSpecial: 68,
    midBosses: [
      {
        id: 'mb_1_1',
        name: '黑鋼先鋒・鐵牙',
        level: 10,
        maxHp: 150,
        atk: 42,
        def: 20,
        special: 60,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_1_2',
        name: '緋刃刺客・影月',
        level: 14,
        maxHp: 170,
        atk: 45,
        def: 22,
        special: 66,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['基礎 6 種房間', '基礎單位', '第一關事件池'],
  },
  {
    id: 2,
    title: '第二關：地下暗湧',
    briefing: '敵方主力增援登場，靈活運用屬性相剋與組合技突破防線。',
    seed: 20261205,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 15000,
    startingFood: 500,
    enemyCommanderName: '赤潮司令・煉獄',
    enemyCommanderLevel: 45,
    enemyCommanderHp: 320,
    enemyCommanderAtk: 74,
    enemyCommanderDef: 40,
    enemyCommanderSpecial: 110,
    midBosses: [
      {
        id: 'mb_2_1',
        name: '幽火將軍・赤骸',
        level: 32,
        maxHp: 240,
        atk: 62,
        def: 34,
        special: 90,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_2_2',
        name: '毒霧首領・夜梟',
        level: 38,
        maxHp: 270,
        atk: 68,
        def: 36,
        special: 98,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['進階研究項目', '新原創英雄／怪人'],
  },
  {
    id: 3,
    title: '第三關：地脈爭奪',
    briefing: '瞬移電梯與溫泉正式解鎖！加速基地物流並迎戰三大中Boss。',
    seed: 20261206,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 25000,
    startingFood: 500,
    enemyCommanderName: '雷穹司令・蒼雷',
    enemyCommanderLevel: 68,
    enemyCommanderHp: 460,
    enemyCommanderAtk: 105,
    enemyCommanderDef: 58,
    enemyCommanderSpecial: 150,
    midBosses: [
      {
        id: 'mb_3_1',
        name: '疾雷騎士・轟鳴',
        level: 54,
        maxHp: 350,
        atk: 88,
        def: 48,
        special: 125,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_3_2',
        name: '寒霜法師・冰牙',
        level: 60,
        maxHp: 380,
        atk: 94,
        def: 52,
        special: 134,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_3_3',
        name: '重甲狂徒・裂岩',
        level: 64,
        maxHp: 410,
        atk: 98,
        def: 55,
        special: 140,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['瞬移電梯', '溫泉（地上設施）', '高階食糧與商品'],
  },
  {
    id: 4,
    title: '第四關：鋼鐵要塞',
    briefing: '敵方啟用重裝要塞防線，運用輔助動力室與砲台壓制戰局。',
    seed: 20261207,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 40000,
    startingFood: 500,
    enemyCommanderName: '霸王司令・鐵幕',
    enemyCommanderLevel: 80,
    enemyCommanderHp: 580,
    enemyCommanderAtk: 128,
    enemyCommanderDef: 72,
    enemyCommanderSpecial: 185,
    midBosses: [
      {
        id: 'mb_4_1',
        name: '破曉機將・煌',
        level: 72,
        maxHp: 460,
        atk: 112,
        def: 64,
        special: 162,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_4_2',
        name: '暗星統領・蝕',
        level: 76,
        maxHp: 500,
        atk: 118,
        def: 68,
        special: 172,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_4_3',
        name: '冥府戰神・獄',
        level: 78,
        maxHp: 530,
        atk: 122,
        def: 70,
        special: 178,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['高級巨大兵器', '鑽地彈塔'],
  },
  {
    id: 5,
    title: '第五關：最終決戰',
    briefing: '全部系統解鎖！擊潰最終敵方司令，奪取地下霸權！',
    seed: 20261208,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 60000,
    startingFood: 500,
    enemyCommanderName: '終焉大帝・零式',
    enemyCommanderLevel: 98,
    enemyCommanderHp: 760,
    enemyCommanderAtk: 160,
    enemyCommanderDef: 92,
    enemyCommanderSpecial: 240,
    midBosses: [
      {
        id: 'mb_5_1',
        name: '四天王・炎獄',
        level: 86,
        maxHp: 580,
        atk: 136,
        def: 78,
        special: 198,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_2',
        name: '四天王・冥海',
        level: 90,
        maxHp: 620,
        atk: 142,
        def: 82,
        special: 208,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_3',
        name: '四天王・裂空',
        level: 93,
        maxHp: 650,
        atk: 148,
        def: 86,
        special: 218,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_4',
        name: '四天王・無極',
        level: 96,
        maxHp: 690,
        atk: 154,
        def: 88,
        special: 228,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['全系統解鎖', '最終決戰評分'],
  },
];

export function getMissionById(id: number): MissionConfig {
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0]!;
}
