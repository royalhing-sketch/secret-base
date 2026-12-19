/**
 * 研究科技樹數據表（兵器／防禦／經營 3 大分枝 × 4 階 = 12 項科技）
 * 全繁體中文（香港）介面名稱與效果說明，支援前置依賴、研究點消耗與綜合加成計算。
 */

export type TechBranchId = 'weapons' | 'defense' | 'economy';

export interface TechEffects {
  heroAtkBonus?: number;
  heroDefBonus?: number;
  heroHpBonus?: number;
  heroSpecialBonus?: number;
  turretDamageMult?: number;
  turretFireRateMult?: number;
  roomDamageReduction?: number;
  incomeMult?: number;
  moraleDailyBonus?: number;
  staffCapBonus?: number;
  ammoYieldMult?: number;
  demandFloorBonus?: number;
}

export interface TechNodeDef {
  id: string;
  branch: TechBranchId;
  tier: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  description: string;
  rpCost: number;
  fundsCost: number;
  prerequisites: string[];
  effects: TechEffects;
}

export interface TechBranchMeta {
  id: TechBranchId;
  name: string;
  shortLabel: string;
  accentHex: number;
  accentCss: string;
}

export const TECH_BRANCHES: readonly TechBranchMeta[] = [
  {
    id: 'weapons',
    name: '兵器分枝',
    shortLabel: '兵器',
    accentHex: 0xff6b35,
    accentCss: '#ff6b35',
  },
  {
    id: 'defense',
    name: '防禦分枝',
    shortLabel: '防禦',
    accentHex: 0x00d9ff,
    accentCss: '#00d9ff',
  },
  {
    id: 'economy',
    name: '經營分枝',
    shortLabel: '經營',
    accentHex: 0x2ecc71,
    accentCss: '#2ecc71',
  },
] as const;

export const TECH_TREE_NODES: readonly TechNodeDef[] = [
  // ================= 兵器分枝（Weapons） =================
  {
    id: 'tech_w1',
    branch: 'weapons',
    tier: 1,
    name: '高壓彈藥工程',
    shortName: '高壓彈藥',
    description: '改良火藥與能量彈匣：全體戰鬥員攻擊 +5，工場彈藥產量 +20%。',
    rpCost: 80,
    fundsCost: 400,
    prerequisites: [],
    effects: {
      heroAtkBonus: 5,
      ammoYieldMult: 0.2,
    },
  },
  {
    id: 'tech_w2',
    branch: 'weapons',
    tier: 2,
    name: '自動火控砲台',
    shortName: '火控砲台',
    description: '地上防禦砲台加裝雷達鎖定：砲台傷害 +25%、射速 +15%。',
    rpCost: 160,
    fundsCost: 900,
    prerequisites: ['tech_w1'],
    effects: {
      turretDamageMult: 0.25,
      turretFireRateMult: 0.15,
    },
  },
  {
    id: 'tech_w3',
    branch: 'weapons',
    tier: 3,
    name: '超合金破甲核心',
    shortName: '破甲核心',
    description: '實戰部署穿甲高能模組：全體戰鬥員攻擊 +10、必殺 +12，砲台傷害 +15%。',
    rpCost: 280,
    fundsCost: 1800,
    prerequisites: ['tech_w2'],
    effects: {
      heroAtkBonus: 10,
      heroSpecialBonus: 12,
      turretDamageMult: 0.15,
    },
  },
  {
    id: 'tech_w4',
    branch: 'weapons',
    tier: 4,
    name: '決戰級光子兵器',
    shortName: '光子兵器',
    description: '終極武器化計劃：全體戰鬥員攻擊 +18、必殺 +25，砲台傷害 +35%、射速 +15%。',
    rpCost: 450,
    fundsCost: 3500,
    prerequisites: ['tech_w3'],
    effects: {
      heroAtkBonus: 18,
      heroSpecialBonus: 25,
      turretDamageMult: 0.35,
      turretFireRateMult: 0.15,
    },
  },

  // ================= 防禦分枝（Defense） =================
  {
    id: 'tech_d1',
    branch: 'defense',
    tier: 1,
    name: '複合鋼板補強',
    shortName: '複合鋼板',
    description: '強化地下結構與戰鬥服：全體戰鬥員防禦 +5，地下房間受損減免 20%。',
    rpCost: 80,
    fundsCost: 400,
    prerequisites: [],
    effects: {
      heroDefBonus: 5,
      roomDamageReduction: 0.2,
    },
  },
  {
    id: 'tech_d2',
    branch: 'defense',
    tier: 2,
    name: '地底警戒感測網',
    shortName: '警戒感測',
    description: '全通道佈設紅外線警戒系統：全體戰鬥員防禦 +6，基地人員編制上限 +4。',
    rpCost: 160,
    fundsCost: 900,
    prerequisites: ['tech_d1'],
    effects: {
      heroDefBonus: 6,
      staffCapBonus: 4,
    },
  },
  {
    id: 'tech_d3',
    branch: 'defense',
    tier: 3,
    name: '量子偏折護盾',
    shortName: '偏折護盾',
    description: '啟動基地能量力場：全體戰鬥員防禦 +12，地下設施入侵受損再減 20%。',
    rpCost: 280,
    fundsCost: 1800,
    prerequisites: ['tech_d2'],
    effects: {
      heroDefBonus: 12,
      roomDamageReduction: 0.2,
    },
  },
  {
    id: 'tech_d4',
    branch: 'defense',
    tier: 4,
    name: '要塞化絕壁裝甲',
    shortName: '絕壁裝甲',
    description: '銅牆鐵壁要塞改造：全體戰鬥員防禦 +20、HP 上限 +60，設施受損再減 20%。',
    rpCost: 450,
    fundsCost: 3500,
    prerequisites: ['tech_d3'],
    effects: {
      heroDefBonus: 20,
      heroHpBonus: 60,
      roomDamageReduction: 0.2,
    },
  },

  // ================= 經營分枝（Economy） =================
  {
    id: 'tech_e1',
    branch: 'economy',
    tier: 1,
    name: '地下物流自動化',
    shortName: '物流自動',
    description: '連結工場、倉庫與地上商舖輸送帶：地上偽裝收益 +15%。',
    rpCost: 80,
    fundsCost: 400,
    prerequisites: [],
    effects: {
      incomeMult: 0.15,
    },
  },
  {
    id: 'tech_e2',
    branch: 'economy',
    tier: 2,
    name: '員工福利與心理室',
    shortName: '員工福利',
    description: '改善地下休憩與膳食津貼：每日人員士氣 +6，基地人員編制上限 +6。',
    rpCost: 160,
    fundsCost: 900,
    prerequisites: ['tech_e1'],
    effects: {
      moraleDailyBonus: 6,
      staffCapBonus: 6,
    },
  },
  {
    id: 'tech_e3',
    branch: 'economy',
    tier: 3,
    name: '跨區連鎖偽裝網',
    shortName: '連鎖偽裝',
    description: '擴展地上品牌知名度：地上設施與商品收益 +25%，顧客需求下限 +12%。',
    rpCost: 280,
    fundsCost: 1800,
    prerequisites: ['tech_e2'],
    effects: {
      incomeMult: 0.25,
      demandFloorBonus: 0.12,
    },
  },
  {
    id: 'tech_e4',
    branch: 'economy',
    tier: 4,
    name: '超級企業總部化',
    shortName: '企業總部',
    description: '秘密基地晉身隱形財團：地上收益 +35%、每日士氣 +8、人員編制上限 +10。',
    rpCost: 450,
    fundsCost: 3500,
    prerequisites: ['tech_e3'],
    effects: {
      incomeMult: 0.35,
      moraleDailyBonus: 8,
      staffCapBonus: 10,
    },
  },
] as const;

export interface AggregatedTechBonuses {
  turretDamageMult: number;
  turretFireRateMult: number;
  roomDamageReduction: number;
  incomeMult: number;
  moraleDailyBonus: number;
  staffCapBonus: number;
  ammoYieldMult: number;
  demandFloorBonus: number;
}

export function getTechNodeById(id: string): TechNodeDef | undefined {
  return TECH_TREE_NODES.find((n) => n.id === id);
}

export type TechNodeStatus = 'done' | 'available' | 'locked';

export function getTechNodeStatus(
  node: TechNodeDef,
  unlockedIds: ReadonlySet<string>
): TechNodeStatus {
  if (unlockedIds.has(node.id)) return 'done';
  const prereqsMet = node.prerequisites.every((pid) => unlockedIds.has(pid));
  return prereqsMet ? 'available' : 'locked';
}

export function aggregateTechBonuses(unlockedIds: ReadonlyArray<string>): AggregatedTechBonuses {
  const result: AggregatedTechBonuses = {
    turretDamageMult: 1,
    turretFireRateMult: 1,
    roomDamageReduction: 0,
    incomeMult: 1,
    moraleDailyBonus: 0,
    staffCapBonus: 0,
    ammoYieldMult: 1,
    demandFloorBonus: 0,
  };

  for (const id of unlockedIds) {
    const node = getTechNodeById(id);
    if (!node) continue;
    const fx = node.effects;
    if (fx.turretDamageMult) result.turretDamageMult += fx.turretDamageMult;
    if (fx.turretFireRateMult) result.turretFireRateMult += fx.turretFireRateMult;
    if (fx.roomDamageReduction) {
      result.roomDamageReduction = Math.min(0.65, result.roomDamageReduction + fx.roomDamageReduction);
    }
    if (fx.incomeMult) result.incomeMult += fx.incomeMult;
    if (fx.moraleDailyBonus) result.moraleDailyBonus += fx.moraleDailyBonus;
    if (fx.staffCapBonus) result.staffCapBonus += fx.staffCapBonus;
    if (fx.ammoYieldMult) result.ammoYieldMult += fx.ammoYieldMult;
    if (fx.demandFloorBonus) result.demandFloorBonus += fx.demandFloorBonus;
  }

  return result;
}
