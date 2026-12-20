import { PALETTE, PALETTE_HEX } from '../config';

export type TechElementId =
  | 'fire'
  | 'firearms'
  | 'lightning'
  | 'artillery'
  | 'ice'
  | 'armor'
  | 'water'
  | 'personnel'
  | 'wind'
  | 'economy';

export type TechBranchId = TechElementId;
export type TechNodeTier = 'root' | 'minor' | 'notable' | 'keystone';

export interface TechElementMeta {
  id: TechElementId;
  name: string;
  shortTag: string;
  icon: string;
  title: string;
  category: 'element' | 'combat' | 'base';
  color: string;
  hex: number;
  angleDeg: number;
}

export const TECH_ELEMENTS: Readonly<Record<TechElementId, TechElementMeta>> = {
  fire: {
    id: 'fire',
    name: '火',
    shortTag: '火',
    icon: '🔥',
    title: '烈焰・業火之道',
    category: 'element',
    color: PALETTE.CRIMSON_RED,
    hex: PALETTE_HEX.CRIMSON_RED,
    angleDeg: -90,
  },
  firearms: {
    id: 'firearms',
    name: '槍械',
    shortTag: '槍',
    icon: '🔫',
    title: '槍械・精準暴擊',
    category: 'combat',
    color: PALETTE.AMBER_ORANGE,
    hex: PALETTE_HEX.AMBER_ORANGE,
    angleDeg: -54,
  },
  lightning: {
    id: 'lightning',
    name: '電',
    shortTag: '電',
    icon: '⚡',
    title: '迅雷・連鎖之道',
    category: 'element',
    color: PALETTE.ROYAL_PURPLE,
    hex: PALETTE_HEX.ROYAL_PURPLE,
    angleDeg: -18,
  },
  artillery: {
    id: 'artillery',
    name: '火砲',
    shortTag: '砲',
    icon: '💣',
    title: '火砲・重砲要塞',
    category: 'combat',
    color: PALETTE.EARTH_LIGHT,
    hex: PALETTE_HEX.EARTH_LIGHT,
    angleDeg: 18,
  },
  ice: {
    id: 'ice',
    name: '冰',
    shortTag: '冰',
    icon: '❄',
    title: '極霜・凍結之道',
    category: 'element',
    color: PALETTE.SILVER_MIST,
    hex: PALETTE_HEX.SILVER_MIST,
    angleDeg: 54,
  },
  armor: {
    id: 'armor',
    name: '裝甲防禦',
    shortTag: '甲',
    icon: '🛡',
    title: '裝甲・堡壘護盾',
    category: 'combat',
    color: PALETTE.STEEL_GRAY,
    hex: PALETTE_HEX.STEEL_GRAY,
    angleDeg: 90,
  },
  water: {
    id: 'water',
    name: '水',
    shortTag: '水',
    icon: '💧',
    title: '滄溟・再生之道',
    category: 'element',
    color: PALETTE.CYBER_CYAN,
    hex: PALETTE_HEX.CYBER_CYAN,
    angleDeg: 126,
  },
  personnel: {
    id: 'personnel',
    name: '人員',
    shortTag: '人',
    icon: '👥',
    title: '人員・效率士氣',
    category: 'base',
    color: PALETTE.PURE_WHITE,
    hex: PALETTE_HEX.PURE_WHITE,
    angleDeg: 162,
  },
  wind: {
    id: 'wind',
    name: '風',
    shortTag: '風',
    icon: '🍃',
    title: '疾風・迅捷之道',
    category: 'element',
    color: PALETTE.EMERALD_GREEN,
    hex: PALETTE_HEX.EMERALD_GREEN,
    angleDeg: 198,
  },
  economy: {
    id: 'economy',
    name: '資金經濟',
    shortTag: '金',
    icon: '💰',
    title: '資金・財閥後勤',
    category: 'base',
    color: PALETTE.GOLD_BRIGHT,
    hex: PALETTE_HEX.GOLD_BRIGHT,
    angleDeg: 234,
  },
};

export const TECH_ELEMENT_ORDER: readonly TechElementId[] = [
  'fire',
  'firearms',
  'lightning',
  'artillery',
  'ice',
  'armor',
  'water',
  'personnel',
  'wind',
  'economy',
];

export interface TechEffectDelta {
  // 基礎與元素戰鬥屬性
  atkPct?: number;
  atkFlat?: number;
  maxHpPct?: number;
  defFlat?: number;
  damageReductionPct?: number;
  critChance?: number;
  critMult?: number;
  lifestealPct?: number;
  shieldPct?: number;
  slowChance?: number;
  slowPct?: number;
  chainChance?: number;
  chainTargets?: number;
  chainDmgPct?: number;
  burnChance?: number;
  burnDps?: number;
  burnDurationMs?: number;
  freezeChance?: number;
  freezeDurationMs?: number;
  moveSpeedPct?: number;
  attackSpeedPct?: number;
  regenPctPerSec?: number;

  // 資金經濟分支
  surfaceIncomePct?: number;
  costReductionPct?: number;
  upkeepReductionPct?: number;
  battleBountyPct?: number;
  dailyBonusFunds?: number;

  // 人員分支
  researchSpeedPct?: number;
  productionSpeedPct?: number;
  buildSpeedPct?: number;
  moraleDailyBonus?: number;
  staffCapBonus?: number;
  doctorCapBonus?: number;

  // 裝甲防禦分支
  shieldRegenPctPerSec?: number;
  thornsPct?: number;

  // 槍械分支
  gunAtkPct?: number;
  armorPenPct?: number;

  // 火砲分支
  turretDamagePct?: number;
  turretRangePct?: number;
  turretFireRatePct?: number;
  ammoSaveChance?: number;
}

export interface TechNodeDef {
  id: string;
  element: TechElementId;
  secondaryElement?: TechElementId;
  isBridge?: boolean;
  name: string;
  shortLabel: string;
  tier: TechNodeTier;
  isMajor: boolean;
  /** 前置節點 ID（空陣列表示由中央核心出發） */
  prereqs: readonly string[];
  /** 'any'：任一前置已啟用即可（流亡黯道式網格通路）；'all'：需全部前置已啟用 */
  prereqMode: 'any' | 'all';
  /** 節點在天賦星盤上的相對座標（以 (0,0) 為中央核心，範圍約 [-550, 550] x [-520, 520]） */
  x: number;
  y: number;
  description: string;
  effects: TechEffectDelta;
}

export interface AggregatedTechStats {
  atkPct: number;
  atkFlat: number;
  maxHpPct: number;
  defFlat: number;
  damageReductionPct: number;
  critChance: number;
  critMult: number;
  lifestealPct: number;
  shieldPct: number;
  slowChance: number;
  slowPct: number;
  chainChance: number;
  chainTargets: number;
  chainDmgPct: number;
  burnChance: number;
  burnDps: number;
  burnDurationMs: number;
  freezeChance: number;
  freezeDurationMs: number;
  moveSpeedPct: number;
  attackSpeedPct: number;
  regenPctPerSec: number;

  surfaceIncomePct: number;
  costReductionPct: number;
  upkeepReductionPct: number;
  battleBountyPct: number;
  dailyBonusFunds: number;

  researchSpeedPct: number;
  productionSpeedPct: number;
  buildSpeedPct: number;
  moraleDailyBonus: number;
  staffCapBonus: number;
  doctorCapBonus: number;

  shieldRegenPctPerSec: number;
  thornsPct: number;

  gunAtkPct: number;
  armorPenPct: number;

  turretDamagePct: number;
  turretRangePct: number;
  turretFireRatePct: number;
  ammoSaveChance: number;
}

export interface HeroTechTreeSaveState {
  playerPoints: number;
  playerTotalEarned: number;
  playerAllocated: string[];
  enemyPoints: number;
  enemyAllocated: string[];
  enemyFocusOrder: TechElementId[];
}

export interface HeroTechTreeHudState {
  playerPoints: number;
  playerTotalEarned: number;
  playerAllocated: string[];
  enemyPoints: number;
  enemyAllocated: string[];
  enemyMajorUnlocked: string[];
}

/**
 * 依據極座標（角度偏移＋半徑）計算十系星盤網格座標
 */
function radialPos(
  element: TechElementId,
  radius: number,
  angleOffsetDeg: number
): { x: number; y: number } {
  const baseDeg = TECH_ELEMENTS[element].angleDeg;
  const rad = ((baseDeg + angleOffsetDeg) * Math.PI) / 180;
  return {
    x: Math.round(Math.cos(rad) * radius * 1.08),
    y: Math.round(Math.sin(rad) * radius),
  };
}

type BranchNodeSpec = Omit<
  TechNodeDef,
  'element' | 'x' | 'y' | 'tier' | 'isMajor' | 'prereqs' | 'prereqMode'
>;

function makeBranchNodes(
  element: TechElementId,
  prevBridgeId: string,
  nextBridgeId: string,
  specs: {
    root: BranchNodeSpec;
    left1: BranchNodeSpec;
    right1: BranchNodeSpec;
    left2: BranchNodeSpec;
    mid: BranchNodeSpec;
    right2: BranchNodeSpec;
    notableL: BranchNodeSpec;
    notableR: BranchNodeSpec;
    keystone: BranchNodeSpec;
  }
): TechNodeDef[] {
  const pRoot = radialPos(element, 115, 0);
  const pL1 = radialPos(element, 200, -10);
  const pR1 = radialPos(element, 200, 10);
  const pMid = radialPos(element, 275, 0);
  const pL2 = radialPos(element, 325, -11);
  const pR2 = radialPos(element, 325, 11);
  const pNotL = radialPos(element, 415, -9);
  const pNotR = radialPos(element, 415, 9);
  const pKey = radialPos(element, 505, 0);

  return [
    {
      ...specs.root,
      element,
      tier: 'root',
      isMajor: false,
      prereqs: [],
      prereqMode: 'any',
      ...pRoot,
    },
    {
      ...specs.left1,
      element,
      tier: 'minor',
      isMajor: false,
      prereqs: [specs.root.id],
      prereqMode: 'any',
      ...pL1,
    },
    {
      ...specs.right1,
      element,
      tier: 'minor',
      isMajor: false,
      prereqs: [specs.root.id],
      prereqMode: 'any',
      ...pR1,
    },
    {
      ...specs.mid,
      element,
      tier: 'minor',
      isMajor: false,
      prereqs: [specs.left1.id, specs.right1.id],
      prereqMode: 'any',
      ...pMid,
    },
    {
      ...specs.left2,
      element,
      tier: 'minor',
      isMajor: false,
      prereqs: [specs.left1.id, prevBridgeId],
      prereqMode: 'any',
      ...pL2,
    },
    {
      ...specs.right2,
      element,
      tier: 'minor',
      isMajor: false,
      prereqs: [specs.right1.id, nextBridgeId],
      prereqMode: 'any',
      ...pR2,
    },
    {
      ...specs.notableL,
      element,
      tier: 'notable',
      isMajor: true,
      prereqs: [specs.left2.id, specs.mid.id],
      prereqMode: 'any',
      ...pNotL,
    },
    {
      ...specs.notableR,
      element,
      tier: 'notable',
      isMajor: true,
      prereqs: [specs.right2.id, specs.mid.id],
      prereqMode: 'any',
      ...pNotR,
    },
    {
      ...specs.keystone,
      element,
      tier: 'keystone',
      isMajor: true,
      prereqs: [specs.notableL.id, specs.notableR.id],
      prereqMode: 'any',
      ...pKey,
    },
  ];
}

function makeBridgeNode(spec: {
  id: string;
  element: TechElementId;
  secondaryElement: TechElementId;
  prereqA: string;
  prereqB: string;
  name: string;
  shortLabel: string;
  description: string;
  effects: TechEffectDelta;
}): TechNodeDef {
  const pos = radialPos(spec.element, 255, 18);
  return {
    id: spec.id,
    element: spec.element,
    secondaryElement: spec.secondaryElement,
    isBridge: true,
    name: spec.name,
    shortLabel: spec.shortLabel,
    tier: 'notable',
    isMajor: true,
    prereqs: [spec.prereqA, spec.prereqB],
    prereqMode: 'any',
    x: pos.x,
    y: pos.y,
    description: spec.description,
    effects: spec.effects,
  };
}

/**
 * 100 個流亡黯道式全基地科技天賦星盤節點：
 * - 10 大分支 × 9 節點（1 起點 + 5 分枝 + 2 核心大點 + 1 終極基石）= 90 節點
 * - 10 個跨系樞紐大點（連通相鄰分支中段，支援自由跨系跳轉構築）= 10 節點
 */
export const HERO_TECH_NODES: readonly TechNodeDef[] = [
  // ================= 1. 火系（烈焰・業火之道） =================
  ...makeBranchNodes('fire', 'bridge_econ_fire', 'bridge_fire_gun', {
    root: {
      id: 'fire_root',
      name: '火種點燃',
      shortLabel: '火種',
      description: '攻擊力 +8%，攻擊時有 18% 機率引燃目標（每秒造成 4 點燃燒傷害，持續 3 秒）。',
      effects: { atkPct: 0.08, burnChance: 0.18, burnDps: 4, burnDurationMs: 3000 },
    },
    left1: {
      id: 'fire_l1',
      name: '赤炎利刃',
      shortLabel: '赤刃',
      description: '基礎攻擊力 +6，攻擊力 +6%。',
      effects: { atkFlat: 6, atkPct: 0.06 },
    },
    right1: {
      id: 'fire_r1',
      name: '餘燼延燒',
      shortLabel: '餘燼',
      description: '燃燒機率 +15%，燃燒傷害 +4/秒，持續時間 +1 秒。',
      effects: { burnChance: 0.15, burnDps: 4, burnDurationMs: 1000 },
    },
    left2: {
      id: 'fire_l2',
      name: '熾熱破甲',
      shortLabel: '破甲',
      description: '暴擊率 +7%，暴擊傷害 +25%，穿甲 +8%。',
      effects: { critChance: 0.07, critMult: 0.25, armorPenPct: 0.08 },
    },
    mid: {
      id: 'fire_mid',
      name: '爐心共振',
      shortLabel: '爐心',
      description: '攻擊力 +8%，吸血 +4%，生命上限 +6%。',
      effects: { atkPct: 0.08, lifestealPct: 0.04, maxHpPct: 0.06 },
    },
    right2: {
      id: 'fire_r2',
      name: '烈火蔓延',
      shortLabel: '烈焰',
      description: '燃燒機率 +18%，燃燒傷害 +5/秒。',
      effects: { burnChance: 0.18, burnDps: 5 },
    },
    notableL: {
      id: 'fire_not_l',
      name: '【核心】爆炎強襲',
      shortLabel: '爆炎',
      description: '攻擊力 +16%、暴擊率 +8%、暴擊傷害 +35%。',
      effects: { atkPct: 0.16, critChance: 0.08, critMult: 0.35 },
    },
    notableR: {
      id: 'fire_not_r',
      name: '【核心】煉獄灼燒',
      shortLabel: '煉獄',
      description: '燃燒機率 +22%、燃燒傷害 +9/秒、持續時間 +1.5 秒。',
      effects: { burnChance: 0.22, burnDps: 9, burnDurationMs: 1500 },
    },
    keystone: {
      id: 'fire_key',
      name: '★ 業火焚天・熔核爆發',
      shortLabel: '業火',
      description: '【終極基石】攻擊力 +22%、基礎攻擊 +12、暴擊傷害 +45%、燃燒機率 +25%、燃燒傷害 +10/秒。',
      effects: {
        atkPct: 0.22,
        atkFlat: 12,
        critMult: 0.45,
        burnChance: 0.25,
        burnDps: 10,
      },
    },
  }),

  // ================= 2. 槍械系（槍械・精準暴擊） =================
  ...makeBranchNodes('firearms', 'bridge_fire_gun', 'bridge_gun_elec', {
    root: {
      id: 'gun_root',
      name: '制式槍訓',
      shortLabel: '槍訓',
      description: '槍械／遠程攻擊力 +12%，暴擊率 +6%。',
      effects: { gunAtkPct: 0.12, critChance: 0.06 },
    },
    left1: {
      id: 'gun_l1',
      name: '膛線強化',
      shortLabel: '膛線',
      description: '基礎攻擊力 +7，槍械攻擊力 +10%。',
      effects: { atkFlat: 7, gunAtkPct: 0.1 },
    },
    right1: {
      id: 'gun_r1',
      name: '紅點瞄具',
      shortLabel: '瞄具',
      description: '暴擊率 +9%，暴擊傷害 +20%。',
      effects: { critChance: 0.09, critMult: 0.2 },
    },
    left2: {
      id: 'gun_l2',
      name: '鎢芯穿甲彈',
      shortLabel: '穿甲',
      description: '穿甲 +14%（無視敵方減傷），基礎攻擊 +8。',
      effects: { armorPenPct: 0.14, atkFlat: 8 },
    },
    mid: {
      id: 'gun_mid',
      name: '快速換彈',
      shortLabel: '換彈',
      description: '攻擊速度 +12%，槍械攻擊力 +10%。',
      effects: { attackSpeedPct: 0.12, gunAtkPct: 0.1 },
    },
    right2: {
      id: 'gun_r2',
      name: '要害狙擊',
      shortLabel: '狙擊',
      description: '暴擊率 +10%，暴擊傷害 +30%。',
      effects: { critChance: 0.1, critMult: 0.3 },
    },
    notableL: {
      id: 'gun_not_l',
      name: '【核心】反器材重狙',
      shortLabel: '重狙',
      description: '槍械攻擊力 +22%、穿甲 +18%、基礎攻擊 +10。',
      effects: { gunAtkPct: 0.22, armorPenPct: 0.18, atkFlat: 10 },
    },
    notableR: {
      id: 'gun_not_r',
      name: '【核心】雙槍彈幕',
      shortLabel: '彈幕',
      description: '攻擊速度 +18%、暴擊率 +12%、暴擊傷害 +35%。',
      effects: { attackSpeedPct: 0.18, critChance: 0.12, critMult: 0.35 },
    },
    keystone: {
      id: 'gun_key',
      name: '★ 槍神領域・零失誤處決',
      shortLabel: '槍神',
      description: '【終極基石】槍械攻擊力 +32%、全英雄攻擊 +14%、暴擊率 +16%、暴擊傷害 +55%、穿甲 +20%。',
      effects: {
        gunAtkPct: 0.32,
        atkPct: 0.14,
        critChance: 0.16,
        critMult: 0.55,
        armorPenPct: 0.2,
      },
    },
  }),

  // ================= 3. 電系（迅雷・連鎖之道） =================
  ...makeBranchNodes('lightning', 'bridge_gun_elec', 'bridge_elec_art', {
    root: {
      id: 'elec_root',
      name: '靜電感應',
      shortLabel: '靜電',
      description: '攻擊時有 20% 機率觸發連鎖閃電，額外彈跳 1 名敵人造成 45% 傷害。',
      effects: { chainChance: 0.2, chainTargets: 1, chainDmgPct: 0.45 },
    },
    left1: {
      id: 'elec_l1',
      name: '高壓電弧',
      shortLabel: '電弧',
      description: '連鎖閃電機率 +14%，連鎖傷害 +15%。',
      effects: { chainChance: 0.14, chainDmgPct: 0.15 },
    },
    right1: {
      id: 'elec_r1',
      name: '雷鳴精準',
      shortLabel: '雷準',
      description: '暴擊率 +8%，攻擊速度 +8%。',
      effects: { critChance: 0.08, attackSpeedPct: 0.08 },
    },
    left2: {
      id: 'elec_l2',
      name: '磁場分流',
      shortLabel: '分流',
      description: '連鎖彈跳目標 +1，連鎖機率 +12%。',
      effects: { chainTargets: 1, chainChance: 0.12 },
    },
    mid: {
      id: 'elec_mid',
      name: '超導線圈',
      shortLabel: '超導',
      description: '攻擊力 +8%，攻擊速度 +10%，暴擊傷害 +15%。',
      effects: { atkPct: 0.08, attackSpeedPct: 0.1, critMult: 0.15 },
    },
    right2: {
      id: 'elec_r2',
      name: '瞬閃充能',
      shortLabel: '充能',
      description: '暴擊率 +9%，移動速度 +8%。',
      effects: { critChance: 0.09, moveSpeedPct: 0.08 },
    },
    notableL: {
      id: 'elec_not_l',
      name: '【核心】風暴電網',
      shortLabel: '電網',
      description: '連鎖閃電機率 +20%、彈跳目標 +1、連鎖傷害 +20%。',
      effects: { chainChance: 0.2, chainTargets: 1, chainDmgPct: 0.2 },
    },
    notableR: {
      id: 'elec_not_r',
      name: '【核心】雷神之怒',
      shortLabel: '雷怒',
      description: '暴擊率 +12%、暴擊傷害 +30%、攻擊速度 +14%。',
      effects: { critChance: 0.12, critMult: 0.3, attackSpeedPct: 0.14 },
    },
    keystone: {
      id: 'elec_key',
      name: '★ 九霄天雷・超載連鎖',
      shortLabel: '天雷',
      description: '【終極基石】連鎖機率 +25%、彈跳目標 +2、連鎖傷害 +25%、暴擊率 +10%、攻擊力 +15%。',
      effects: {
        chainChance: 0.25,
        chainTargets: 2,
        chainDmgPct: 0.25,
        critChance: 0.1,
        atkPct: 0.15,
      },
    },
  }),

  // ================= 4. 火砲系（火砲・重砲要塞） =================
  ...makeBranchNodes('artillery', 'bridge_elec_art', 'bridge_art_ice', {
    root: {
      id: 'art_root',
      name: '砲兵測距',
      shortLabel: '測距',
      description: '地上砲台傷害 +15%，射程 +12%。',
      effects: { turretDamagePct: 0.15, turretRangePct: 0.12 },
    },
    left1: {
      id: 'art_l1',
      name: '高爆榴彈',
      shortLabel: '高爆',
      description: '地上砲台傷害 +18%，節省彈藥機率 +10%。',
      effects: { turretDamagePct: 0.18, ammoSaveChance: 0.1 },
    },
    right1: {
      id: 'art_r1',
      name: '自動裝填機',
      shortLabel: '裝填',
      description: '地上砲台射速 +16%，射程 +10%。',
      effects: { turretFireRatePct: 0.16, turretRangePct: 0.1 },
    },
    left2: {
      id: 'art_l2',
      name: '重型砲管',
      shortLabel: '重管',
      description: '地上砲台傷害 +22%，穿甲 +10%。',
      effects: { turretDamagePct: 0.22, armorPenPct: 0.1 },
    },
    mid: {
      id: 'art_mid',
      name: '火控雷達網',
      shortLabel: '雷達',
      description: '地上砲台射程 +15%，射速 +12%，節省彈藥機率 +12%。',
      effects: { turretRangePct: 0.15, turretFireRatePct: 0.12, ammoSaveChance: 0.12 },
    },
    right2: {
      id: 'art_r2',
      name: '彈藥循環鏈',
      shortLabel: '彈鏈',
      description: '地上砲台射速 +18%，節省彈藥機率 +18%。',
      effects: { turretFireRatePct: 0.18, ammoSaveChance: 0.18 },
    },
    notableL: {
      id: 'art_not_l',
      name: '【核心】要塞重砲陣',
      shortLabel: '重砲',
      description: '地上砲台傷害 +32%、射程 +18%、全單位攻擊 +8%。',
      effects: { turretDamagePct: 0.32, turretRangePct: 0.18, atkPct: 0.08 },
    },
    notableR: {
      id: 'art_not_r',
      name: '【核心】飽和轟炸網',
      shortLabel: '飽和',
      description: '地上砲台射速 +26%、節省彈藥機率 +22%、射程 +14%。',
      effects: { turretFireRatePct: 0.26, ammoSaveChance: 0.22, turretRangePct: 0.14 },
    },
    keystone: {
      id: 'art_key',
      name: '★ 末日巨砲・全覆蓋齊射',
      shortLabel: '巨砲',
      description: '【終極基石】地上砲台傷害 +48%、射程 +28%、射速 +30%、節省彈藥機率 +25%。',
      effects: {
        turretDamagePct: 0.48,
        turretRangePct: 0.28,
        turretFireRatePct: 0.3,
        ammoSaveChance: 0.25,
      },
    },
  }),

  // ================= 5. 冰系（極霜・凍結之道） =================
  ...makeBranchNodes('ice', 'bridge_art_ice', 'bridge_ice_armor', {
    root: {
      id: 'ice_root',
      name: '寒霜附著',
      shortLabel: '寒霜',
      description: '攻擊時有 25% 機率緩速目標 25%，並賦予自身 10% 最大生命護盾。',
      effects: { slowChance: 0.25, slowPct: 0.25, shieldPct: 0.1 },
    },
    left1: {
      id: 'ice_l1',
      name: '刺骨寒流',
      shortLabel: '寒流',
      description: '緩速機率 +18%，緩速效果 +12%。',
      effects: { slowChance: 0.18, slowPct: 0.12 },
    },
    right1: {
      id: 'ice_r1',
      name: '冰晶裝甲',
      shortLabel: '冰甲',
      description: '開戰護盾 +12% 最大生命，防禦力 +5。',
      effects: { shieldPct: 0.12, defFlat: 5 },
    },
    left2: {
      id: 'ice_l2',
      name: '凝霜禁錮',
      shortLabel: '凝霜',
      description: '攻擊時有 12% 機率將目標冰凍 1.4 秒（無法移動與攻擊）。',
      effects: { freezeChance: 0.12, freezeDurationMs: 1400 },
    },
    mid: {
      id: 'ice_mid',
      name: '永凍核心',
      shortLabel: '永凍',
      description: '生命上限 +10%，減傷 +6%，緩速機率 +12%。',
      effects: { maxHpPct: 0.1, damageReductionPct: 0.06, slowChance: 0.12 },
    },
    right2: {
      id: 'ice_r2',
      name: '極寒壁壘',
      shortLabel: '寒壁',
      description: '開戰護盾 +15% 最大生命，減傷 +7%。',
      effects: { shieldPct: 0.15, damageReductionPct: 0.07 },
    },
    notableL: {
      id: 'ice_not_l',
      name: '【核心】冰封千里',
      shortLabel: '冰封',
      description: '冰凍機率 +14%、冰凍時間 +0.6 秒、緩速效果 +15%。',
      effects: { freezeChance: 0.14, freezeDurationMs: 600, slowPct: 0.15 },
    },
    notableR: {
      id: 'ice_not_r',
      name: '【核心】冰河要塞',
      shortLabel: '冰壘',
      description: '開戰護盾 +22% 最大生命、防禦力 +10、減傷 +8%。',
      effects: { shieldPct: 0.22, defFlat: 10, damageReductionPct: 0.08 },
    },
    keystone: {
      id: 'ice_key',
      name: '★ 絕對零度・極冰領域',
      shortLabel: '零度',
      description: '【終極基石】冰凍機率 +18%、冰凍時間 +0.8 秒、緩速機率 +25%、開戰護盾 +25%、減傷 +10%。',
      effects: {
        freezeChance: 0.18,
        freezeDurationMs: 800,
        slowChance: 0.25,
        shieldPct: 0.25,
        damageReductionPct: 0.1,
      },
    },
  }),

  // ================= 6. 裝甲防禦系（裝甲・堡壘護盾） =================
  ...makeBranchNodes('armor', 'bridge_ice_armor', 'bridge_armor_water', {
    root: {
      id: 'armor_root',
      name: '複合裝甲板',
      shortLabel: '裝甲',
      description: '生命上限 +12%，防禦力 +6。',
      effects: { maxHpPct: 0.12, defFlat: 6 },
    },
    left1: {
      id: 'armor_l1',
      name: '能量偏導盾',
      shortLabel: '偏導',
      description: '開戰護盾 +16% 最大生命，護盾每秒再生 +1.2%。',
      effects: { shieldPct: 0.16, shieldRegenPctPerSec: 0.012 },
    },
    right1: {
      id: 'armor_r1',
      name: '重型鋼骨',
      shortLabel: '鋼骨',
      description: '生命上限 +15%，減傷 +6%。',
      effects: { maxHpPct: 0.15, damageReductionPct: 0.06 },
    },
    left2: {
      id: 'armor_l2',
      name: '力場電容',
      shortLabel: '電容',
      description: '開戰護盾 +20% 最大生命，護盾每秒再生 +1.8%。',
      effects: { shieldPct: 0.2, shieldRegenPctPerSec: 0.018 },
    },
    mid: {
      id: 'armor_mid',
      name: '反應裝甲',
      shortLabel: '反應',
      description: '防禦力 +10，減傷 +7%，反傷 +10%。',
      effects: { defFlat: 10, damageReductionPct: 0.07, thornsPct: 0.1 },
    },
    right2: {
      id: 'armor_r2',
      name: '超合金外殼',
      shortLabel: '合金',
      description: '生命上限 +18%，防禦力 +12。',
      effects: { maxHpPct: 0.18, defFlat: 12 },
    },
    notableL: {
      id: 'armor_not_l',
      name: '【核心】宙斯盾力場',
      shortLabel: '宙斯',
      description: '開戰護盾 +30% 最大生命、護盾每秒再生 +2.5%、減傷 +8%。',
      effects: { shieldPct: 0.3, shieldRegenPctPerSec: 0.025, damageReductionPct: 0.08 },
    },
    notableR: {
      id: 'armor_not_r',
      name: '【核心】移動鋼鐵要塞',
      shortLabel: '要塞',
      description: '生命上限 +26%、防禦力 +16、減傷 +10%、反傷 +12%。',
      effects: { maxHpPct: 0.26, defFlat: 16, damageReductionPct: 0.1, thornsPct: 0.12 },
    },
    keystone: {
      id: 'armor_key',
      name: '★ 不動堡壘・絕對裝甲',
      shortLabel: '堡壘',
      description: '【終極基石】生命上限 +35%、開戰護盾 +35%、護盾每秒再生 +3%、減傷 +14%、反傷 +18%。',
      effects: {
        maxHpPct: 0.35,
        shieldPct: 0.35,
        shieldRegenPctPerSec: 0.03,
        damageReductionPct: 0.14,
        thornsPct: 0.18,
      },
    },
  }),

  // ================= 7. 水系（滄溟・再生之道） =================
  ...makeBranchNodes('water', 'bridge_armor_water', 'bridge_water_staff', {
    root: {
      id: 'water_root',
      name: '湧泉滋養',
      shortLabel: '湧泉',
      description: '戰鬥中每秒回復 1.5% 最大生命，並獲得 8% 最大生命上限。',
      effects: { regenPctPerSec: 0.015, maxHpPct: 0.08 },
    },
    left1: {
      id: 'water_l1',
      name: '潮汐汲取',
      shortLabel: '汲取',
      description: '攻擊吸血 +8%，生命上限 +6%。',
      effects: { lifestealPct: 0.08, maxHpPct: 0.06 },
    },
    right1: {
      id: 'water_r1',
      name: '水幕護體',
      shortLabel: '水幕',
      description: '開戰護盾 +12% 最大生命，每秒回復 +1.2% 生命。',
      effects: { shieldPct: 0.12, regenPctPerSec: 0.012 },
    },
    left2: {
      id: 'water_l2',
      name: '深海虹吸',
      shortLabel: '虹吸',
      description: '攻擊吸血 +10%，攻擊力 +8%。',
      effects: { lifestealPct: 0.1, atkPct: 0.08 },
    },
    mid: {
      id: 'water_mid',
      name: '靈泉調和',
      shortLabel: '靈泉',
      description: '每秒回復 +1.5% 生命，吸血 +6%，防禦力 +6。',
      effects: { regenPctPerSec: 0.015, lifestealPct: 0.06, defFlat: 6 },
    },
    right2: {
      id: 'water_r2',
      name: '碧波再生',
      shortLabel: '碧波',
      description: '每秒回復 +2.0% 生命，生命上限 +12%。',
      effects: { regenPctPerSec: 0.02, maxHpPct: 0.12 },
    },
    notableL: {
      id: 'water_not_l',
      name: '【核心】血潮吞噬',
      shortLabel: '血潮',
      description: '攻擊吸血 +14%、攻擊力 +12%、生命上限 +10%。',
      effects: { lifestealPct: 0.14, atkPct: 0.12, maxHpPct: 0.1 },
    },
    notableR: {
      id: 'water_not_r',
      name: '【核心】聖泉護佑',
      shortLabel: '聖泉',
      description: '每秒回復 +2.8% 生命、開戰護盾 +20% 最大生命、減傷 +8%。',
      effects: { regenPctPerSec: 0.028, shieldPct: 0.2, damageReductionPct: 0.08 },
    },
    keystone: {
      id: 'water_key',
      name: '★ 滄溟聖泉・不朽潮汐',
      shortLabel: '滄溟',
      description: '【終極基石】每秒回復 +3.5% 生命、攻擊吸血 +16%、開戰護盾 +24%、生命上限 +20%。',
      effects: {
        regenPctPerSec: 0.035,
        lifestealPct: 0.16,
        shieldPct: 0.24,
        maxHpPct: 0.2,
      },
    },
  }),

  // ================= 8. 人員系（人員・效率士氣） =================
  ...makeBranchNodes('personnel', 'bridge_water_staff', 'bridge_staff_wind', {
    root: {
      id: 'staff_root',
      name: '標準輪班制',
      shortLabel: '輪班',
      description: '研究速度 +12%，生產速度 +12%，每日反逆度 -2。',
      effects: { researchSpeedPct: 0.12, productionSpeedPct: 0.12, moraleDailyBonus: 2 },
    },
    left1: {
      id: 'staff_l1',
      name: '學術研討會',
      shortLabel: '研討',
      description: '研究速度 +18%，額外博士研究力 +1。',
      effects: { researchSpeedPct: 0.18, doctorCapBonus: 1 },
    },
    right1: {
      id: 'staff_r1',
      name: '福利與津貼',
      shortLabel: '福利',
      description: '每日反逆度 -4，基地人員編制上限 +4（提升駐守與防衛人力）。',
      effects: { moraleDailyBonus: 4, staffCapBonus: 4 },
    },
    left2: {
      id: 'staff_l2',
      name: '自動化產線',
      shortLabel: '產線',
      description: '生產速度 +20%，建造速度 +16%。',
      effects: { productionSpeedPct: 0.2, buildSpeedPct: 0.16 },
    },
    mid: {
      id: 'staff_mid',
      name: '精英擴編',
      shortLabel: '擴編',
      description: '基地人員編制上限 +6，全體戰鬥攻擊 +6%，生命 +8%。',
      effects: { staffCapBonus: 6, atkPct: 0.06, maxHpPct: 0.08 },
    },
    right2: {
      id: 'staff_r2',
      name: '鐵血軍紀',
      shortLabel: '軍紀',
      description: '每日反逆度 -5，防禦力 +6，移動速度 +6%。',
      effects: { moraleDailyBonus: 5, defFlat: 6, moveSpeedPct: 0.06 },
    },
    notableL: {
      id: 'staff_not_l',
      name: '【核心】首席智庫團',
      shortLabel: '智庫',
      description: '研究速度 +30%、生產速度 +24%、額外博士研究力 +2。',
      effects: { researchSpeedPct: 0.3, productionSpeedPct: 0.24, doctorCapBonus: 2 },
    },
    notableR: {
      id: 'staff_not_r',
      name: '【核心】萬眾一心',
      shortLabel: '同心',
      description: '每日反逆度 -8、人員編制上限 +10、全體攻擊 +10%、生命上限 +12%。',
      effects: { moraleDailyBonus: 8, staffCapBonus: 10, atkPct: 0.1, maxHpPct: 0.12 },
    },
    keystone: {
      id: 'staff_key',
      name: '★ 究極組織・全能動員令',
      shortLabel: '動員',
      description: '【終極基石】研究／生產／建造速度各 +35%、博士研究力 +3、人員編制 +16、每日反逆 -10、全體攻血 +12%。',
      effects: {
        researchSpeedPct: 0.35,
        productionSpeedPct: 0.35,
        buildSpeedPct: 0.35,
        doctorCapBonus: 3,
        staffCapBonus: 16,
        moraleDailyBonus: 10,
        atkPct: 0.12,
        maxHpPct: 0.12,
      },
    },
  }),

  // ================= 9. 風系（疾風・迅捷之道） =================
  ...makeBranchNodes('wind', 'bridge_staff_wind', 'bridge_wind_econ', {
    root: {
      id: 'wind_root',
      name: '順風步法',
      shortLabel: '順風',
      description: '移動速度 +12%，攻擊速度 +10%。',
      effects: { moveSpeedPct: 0.12, attackSpeedPct: 0.1 },
    },
    left1: {
      id: 'wind_l1',
      name: '迅影連擊',
      shortLabel: '迅影',
      description: '攻擊速度 +12%，基礎攻擊 +5。',
      effects: { attackSpeedPct: 0.12, atkFlat: 5 },
    },
    right1: {
      id: 'wind_r1',
      name: '御風身法',
      shortLabel: '御風',
      description: '移動速度 +14%，閃避減傷 +6%。',
      effects: { moveSpeedPct: 0.14, damageReductionPct: 0.06 },
    },
    left2: {
      id: 'wind_l2',
      name: '裂風斬勢',
      shortLabel: '裂風',
      description: '暴擊率 +9%，攻擊速度 +10%。',
      effects: { critChance: 0.09, attackSpeedPct: 0.1 },
    },
    mid: {
      id: 'wind_mid',
      name: '氣流加速',
      shortLabel: '氣流',
      description: '攻擊力 +10%，移動速度 +10%，攻擊速度 +8%。',
      effects: { atkPct: 0.1, moveSpeedPct: 0.1, attackSpeedPct: 0.08 },
    },
    right2: {
      id: 'wind_r2',
      name: '風壁偏折',
      shortLabel: '風壁',
      description: '閃避減傷 +9%，開戰護盾 +10% 最大生命。',
      effects: { damageReductionPct: 0.09, shieldPct: 0.1 },
    },
    notableL: {
      id: 'wind_not_l',
      name: '【核心】狂風驟雨',
      shortLabel: '狂風',
      description: '攻擊速度 +22%、暴擊率 +10%、攻擊力 +12%。',
      effects: { attackSpeedPct: 0.22, critChance: 0.1, atkPct: 0.12 },
    },
    notableR: {
      id: 'wind_not_r',
      name: '【核心】神行無影',
      shortLabel: '神行',
      description: '移動速度 +22%、閃避減傷 +12%、每秒回復 +1.5% 生命。',
      effects: { moveSpeedPct: 0.22, damageReductionPct: 0.12, regenPctPerSec: 0.015 },
    },
    keystone: {
      id: 'wind_key',
      name: '★ 疾風連斬・暴風眼',
      shortLabel: '暴風',
      description: '【終極基石】攻擊速度 +28%、移動速度 +25%、暴擊率 +14%、暴擊傷害 +30%、攻擊力 +14%。',
      effects: {
        attackSpeedPct: 0.28,
        moveSpeedPct: 0.25,
        critChance: 0.14,
        critMult: 0.3,
        atkPct: 0.14,
      },
    },
  }),

  // ================= 10. 資金經濟系（資金・財閥後勤） =================
  ...makeBranchNodes('economy', 'bridge_wind_econ', 'bridge_econ_fire', {
    root: {
      id: 'econ_root',
      name: '秘密帳房',
      shortLabel: '帳房',
      description: '地上設施收益 +15%，每日額外資金補助 +300 萬。',
      effects: { surfaceIncomePct: 0.15, dailyBonusFunds: 300 },
    },
    left1: {
      id: 'econ_l1',
      name: '大宗採購',
      shortLabel: '採購',
      description: '所有建造／砲台／研究／生產費用 -8%。',
      effects: { costReductionPct: 0.08 },
    },
    right1: {
      id: 'econ_r1',
      name: '商業連鎖網',
      shortLabel: '連鎖',
      description: '地上設施收益 +20%，每日額外資金補助 +400 萬。',
      effects: { surfaceIncomePct: 0.2, dailyBonusFunds: 400 },
    },
    left2: {
      id: 'econ_l2',
      name: '節能維運',
      shortLabel: '節能',
      description: '每日房間維持費與薪金支出減免 12%，建造費用 -6%。',
      effects: { upkeepReductionPct: 0.12, costReductionPct: 0.06 },
    },
    mid: {
      id: 'econ_mid',
      name: '戰場回收隊',
      shortLabel: '回收',
      description: '勝戰與反攻戰利品資金 +25%，節省彈藥機率 +10%。',
      effects: { battleBountyPct: 0.25, ammoSaveChance: 0.1 },
    },
    right2: {
      id: 'econ_r2',
      name: '資本複利',
      shortLabel: '複利',
      description: '地上設施收益 +22%，每日額外資金補助 +600 萬。',
      effects: { surfaceIncomePct: 0.22, dailyBonusFunds: 600 },
    },
    notableL: {
      id: 'econ_not_l',
      name: '【核心】精實供應鏈',
      shortLabel: '供應',
      description: '建造與研發費用 -14%、每日維運減免 16%、建造速度 +15%。',
      effects: { costReductionPct: 0.14, upkeepReductionPct: 0.16, buildSpeedPct: 0.15 },
    },
    notableR: {
      id: 'econ_not_r',
      name: '【核心】財閥金權網',
      shortLabel: '財閥',
      description: '地上設施收益 +30%、勝戰戰利品 +35%、每日額外資金 +900 萬。',
      effects: { surfaceIncomePct: 0.3, battleBountyPct: 0.35, dailyBonusFunds: 900 },
    },
    keystone: {
      id: 'econ_key',
      name: '★ 黃金帝國・無盡金流',
      shortLabel: '金流',
      description: '【終極基石】地上收益 +40%、建造費用 -15%、維運減免 20%、戰利品 +45%、每日資金 +1,500 萬。',
      effects: {
        surfaceIncomePct: 0.4,
        costReductionPct: 0.15,
        upkeepReductionPct: 0.2,
        battleBountyPct: 0.45,
        dailyBonusFunds: 1500,
      },
    },
  }),

  // ================= 10 個跨系樞紐大點（流亡黯道式星盤連通橋） =================
  makeBridgeNode({
    id: 'bridge_fire_gun',
    element: 'fire',
    secondaryElement: 'firearms',
    prereqA: 'fire_r1',
    prereqB: 'gun_l1',
    name: '【跨系】燃燒彈藥庫',
    shortLabel: '燃彈',
    description: '連通【火】與【槍械】：槍械攻擊 +14%、燃燒機率 +16%、燃燒傷害 +5/秒。',
    effects: { gunAtkPct: 0.14, burnChance: 0.16, burnDps: 5 },
  }),
  makeBridgeNode({
    id: 'bridge_gun_elec',
    element: 'firearms',
    secondaryElement: 'lightning',
    prereqA: 'gun_r1',
    prereqB: 'elec_l1',
    name: '【跨系】電磁軌道槍',
    shortLabel: '軌槍',
    description: '連通【槍械】與【電】：暴擊率 +9%、穿甲 +12%、連鎖閃電機率 +15%。',
    effects: { critChance: 0.09, armorPenPct: 0.12, chainChance: 0.15, chainTargets: 1 },
  }),
  makeBridgeNode({
    id: 'bridge_elec_art',
    element: 'lightning',
    secondaryElement: 'artillery',
    prereqA: 'elec_r1',
    prereqB: 'art_l1',
    name: '【跨系】電漿軌道砲',
    shortLabel: '電砲',
    description: '連通【電】與【火砲】：砲台傷害 +20%、砲台射速 +14%、連鎖傷害 +15%。',
    effects: { turretDamagePct: 0.2, turretFireRatePct: 0.14, chainDmgPct: 0.15 },
  }),
  makeBridgeNode({
    id: 'bridge_art_ice',
    element: 'artillery',
    secondaryElement: 'ice',
    prereqA: 'art_r1',
    prereqB: 'ice_l1',
    name: '【跨系】極凍迫擊砲',
    shortLabel: '冰砲',
    description: '連通【火砲】與【冰】：砲台射程 +16%、緩速機率 +18%、冰凍機率 +8%。',
    effects: { turretRangePct: 0.16, slowChance: 0.18, freezeChance: 0.08 },
  }),
  makeBridgeNode({
    id: 'bridge_ice_armor',
    element: 'ice',
    secondaryElement: 'armor',
    prereqA: 'ice_r1',
    prereqB: 'armor_l1',
    name: '【跨系】冰晶複合甲',
    shortLabel: '霜甲',
    description: '連通【冰】與【裝甲防禦】：開戰護盾 +20%、護盾再生 +1.5%/秒、防禦力 +8。',
    effects: { shieldPct: 0.2, shieldRegenPctPerSec: 0.015, defFlat: 8 },
  }),
  makeBridgeNode({
    id: 'bridge_armor_water',
    element: 'armor',
    secondaryElement: 'water',
    prereqA: 'armor_r1',
    prereqB: 'water_l1',
    name: '【跨系】奈米自癒甲',
    shortLabel: '奈甲',
    description: '連通【裝甲防禦】與【水】：生命上限 +14%、每秒回血 +1.8%、減傷 +6%。',
    effects: { maxHpPct: 0.14, regenPctPerSec: 0.018, damageReductionPct: 0.06 },
  }),
  makeBridgeNode({
    id: 'bridge_water_staff',
    element: 'water',
    secondaryElement: 'personnel',
    prereqA: 'water_r1',
    prereqB: 'staff_l1',
    name: '【跨系】醫療後勤網',
    shortLabel: '醫勤',
    description: '連通【水】與【人員】：每秒回血 +1.5%、每日反逆 -5、研究速度 +15%。',
    effects: { regenPctPerSec: 0.015, moraleDailyBonus: 5, researchSpeedPct: 0.15 },
  }),
  makeBridgeNode({
    id: 'bridge_staff_wind',
    element: 'personnel',
    secondaryElement: 'wind',
    prereqA: 'staff_r1',
    prereqB: 'wind_l1',
    name: '【跨系】機動急行軍',
    shortLabel: '急行',
    description: '連通【人員】與【風】：移動速度 +14%、建造與生產速度各 +15%、人員編制 +4。',
    effects: { moveSpeedPct: 0.14, buildSpeedPct: 0.15, productionSpeedPct: 0.15, staffCapBonus: 4 },
  }),
  makeBridgeNode({
    id: 'bridge_wind_econ',
    element: 'wind',
    secondaryElement: 'economy',
    prereqA: 'wind_r1',
    prereqB: 'econ_l1',
    name: '【跨系】疾速供應鏈',
    shortLabel: '快運',
    description: '連通【風】與【資金經濟】：建造費用 -8%、地上收益 +14%、攻速 +10%。',
    effects: { costReductionPct: 0.08, surfaceIncomePct: 0.14, attackSpeedPct: 0.1 },
  }),
  makeBridgeNode({
    id: 'bridge_econ_fire',
    element: 'economy',
    secondaryElement: 'fire',
    prereqA: 'econ_r1',
    prereqB: 'fire_l1',
    name: '【跨系】軍工煉金爐',
    shortLabel: '軍工',
    description: '連通【資金經濟】與【火】：戰利品資金 +25%、攻擊力 +12%、每日資金 +450 萬。',
    effects: { battleBountyPct: 0.25, atkPct: 0.12, dailyBonusFunds: 450 },
  }),
];

export const HERO_TECH_NODE_MAP: Readonly<Record<string, TechNodeDef>> = Object.fromEntries(
  HERO_TECH_NODES.map((n) => [n.id, n])
);

export function createEmptyTechStats(): AggregatedTechStats {
  return {
    atkPct: 0,
    atkFlat: 0,
    maxHpPct: 0,
    defFlat: 0,
    damageReductionPct: 0,
    critChance: 0,
    critMult: 1.5,
    lifestealPct: 0,
    shieldPct: 0,
    slowChance: 0,
    slowPct: 0,
    chainChance: 0,
    chainTargets: 0,
    chainDmgPct: 0,
    burnChance: 0,
    burnDps: 0,
    burnDurationMs: 0,
    freezeChance: 0,
    freezeDurationMs: 0,
    moveSpeedPct: 0,
    attackSpeedPct: 0,
    regenPctPerSec: 0,

    surfaceIncomePct: 0,
    costReductionPct: 0,
    upkeepReductionPct: 0,
    battleBountyPct: 0,
    dailyBonusFunds: 0,

    researchSpeedPct: 0,
    productionSpeedPct: 0,
    buildSpeedPct: 0,
    moraleDailyBonus: 0,
    staffCapBonus: 0,
    doctorCapBonus: 0,

    shieldRegenPctPerSec: 0,
    thornsPct: 0,

    gunAtkPct: 0,
    armorPenPct: 0,

    turretDamagePct: 0,
    turretRangePct: 0,
    turretFireRatePct: 0,
    ammoSaveChance: 0,
  };
}

export function computeAggregatedTechStats(
  allocatedIds: readonly string[]
): AggregatedTechStats {
  const stats = createEmptyTechStats();
  const seen = new Set<string>();
  for (const id of allocatedIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const node = HERO_TECH_NODE_MAP[id];
    if (!node) continue;
    const e = node.effects;
    stats.atkPct += e.atkPct ?? 0;
    stats.atkFlat += e.atkFlat ?? 0;
    stats.maxHpPct += e.maxHpPct ?? 0;
    stats.defFlat += e.defFlat ?? 0;
    stats.damageReductionPct += e.damageReductionPct ?? 0;
    stats.critChance += e.critChance ?? 0;
    stats.critMult += e.critMult ?? 0;
    stats.lifestealPct += e.lifestealPct ?? 0;
    stats.shieldPct += e.shieldPct ?? 0;
    stats.slowChance += e.slowChance ?? 0;
    stats.slowPct += e.slowPct ?? 0;
    stats.chainChance += e.chainChance ?? 0;
    stats.chainTargets += e.chainTargets ?? 0;
    stats.chainDmgPct += e.chainDmgPct ?? 0;
    stats.burnChance += e.burnChance ?? 0;
    stats.burnDps += e.burnDps ?? 0;
    stats.burnDurationMs += e.burnDurationMs ?? 0;
    stats.freezeChance += e.freezeChance ?? 0;
    stats.freezeDurationMs += e.freezeDurationMs ?? 0;
    stats.moveSpeedPct += e.moveSpeedPct ?? 0;
    stats.attackSpeedPct += e.attackSpeedPct ?? 0;
    stats.regenPctPerSec += e.regenPctPerSec ?? 0;

    stats.surfaceIncomePct += e.surfaceIncomePct ?? 0;
    stats.costReductionPct += e.costReductionPct ?? 0;
    stats.upkeepReductionPct += e.upkeepReductionPct ?? 0;
    stats.battleBountyPct += e.battleBountyPct ?? 0;
    stats.dailyBonusFunds += e.dailyBonusFunds ?? 0;

    stats.researchSpeedPct += e.researchSpeedPct ?? 0;
    stats.productionSpeedPct += e.productionSpeedPct ?? 0;
    stats.buildSpeedPct += e.buildSpeedPct ?? 0;
    stats.moraleDailyBonus += e.moraleDailyBonus ?? 0;
    stats.staffCapBonus += e.staffCapBonus ?? 0;
    stats.doctorCapBonus += e.doctorCapBonus ?? 0;

    stats.shieldRegenPctPerSec += e.shieldRegenPctPerSec ?? 0;
    stats.thornsPct += e.thornsPct ?? 0;

    stats.gunAtkPct += e.gunAtkPct ?? 0;
    stats.armorPenPct += e.armorPenPct ?? 0;

    stats.turretDamagePct += e.turretDamagePct ?? 0;
    stats.turretRangePct += e.turretRangePct ?? 0;
    stats.turretFireRatePct += e.turretFireRatePct ?? 0;
    stats.ammoSaveChance += e.ammoSaveChance ?? 0;
  }

  // 安全上限避免數值溢位或破格（平衡審核收緊：防全系統乘算膨脹）
  stats.atkPct = Math.min(1.0, stats.atkPct);
  stats.atkFlat = Math.min(30, stats.atkFlat);
  stats.maxHpPct = Math.min(1.0, stats.maxHpPct);
  stats.defFlat = Math.min(35, stats.defFlat);
  stats.damageReductionPct = Math.min(0.45, stats.damageReductionPct);
  stats.critChance = Math.min(0.65, stats.critChance);
  stats.critMult = Math.min(2.5, stats.critMult);
  stats.lifestealPct = Math.min(0.3, stats.lifestealPct);
  stats.shieldPct = Math.min(0.6, stats.shieldPct);
  stats.slowChance = Math.min(0.75, stats.slowChance);
  stats.slowPct = Math.min(0.5, stats.slowPct);
  stats.chainChance = Math.min(0.7, stats.chainChance);
  stats.chainTargets = Math.min(4, stats.chainTargets);
  stats.chainDmgPct = Math.min(0.75, stats.chainDmgPct);
  stats.burnChance = Math.min(0.8, stats.burnChance);
  stats.burnDps = Math.min(24, stats.burnDps);
  stats.burnDurationMs = Math.min(4500, stats.burnDurationMs);
  stats.freezeChance = Math.min(0.35, stats.freezeChance);
  stats.freezeDurationMs = Math.min(1800, stats.freezeDurationMs);
  stats.moveSpeedPct = Math.min(0.65, stats.moveSpeedPct);
  stats.attackSpeedPct = Math.min(0.8, stats.attackSpeedPct);
  stats.regenPctPerSec = Math.min(0.06, stats.regenPctPerSec);

  stats.surfaceIncomePct = Math.min(0.75, stats.surfaceIncomePct);
  stats.costReductionPct = Math.min(0.35, stats.costReductionPct);
  stats.upkeepReductionPct = Math.min(0.4, stats.upkeepReductionPct);
  stats.battleBountyPct = Math.min(0.8, stats.battleBountyPct);
  stats.dailyBonusFunds = Math.min(2000, stats.dailyBonusFunds);

  stats.researchSpeedPct = Math.min(0.8, stats.researchSpeedPct);
  stats.productionSpeedPct = Math.min(0.8, stats.productionSpeedPct);
  stats.buildSpeedPct = Math.min(0.75, stats.buildSpeedPct);
  stats.moraleDailyBonus = Math.min(20, stats.moraleDailyBonus);
  stats.staffCapBonus = Math.min(36, stats.staffCapBonus);
  stats.doctorCapBonus = Math.min(6, stats.doctorCapBonus);

  stats.shieldRegenPctPerSec = Math.min(0.04, stats.shieldRegenPctPerSec);
  stats.thornsPct = Math.min(0.35, stats.thornsPct);

  stats.gunAtkPct = Math.min(0.6, stats.gunAtkPct);
  stats.armorPenPct = Math.min(0.5, stats.armorPenPct);

  stats.turretDamagePct = Math.min(0.9, stats.turretDamagePct);
  stats.turretRangePct = Math.min(0.6, stats.turretRangePct);
  stats.turretFireRatePct = Math.min(0.65, stats.turretFireRatePct);
  stats.ammoSaveChance = Math.min(0.65, stats.ammoSaveChance);

  return stats;
}

export type TechNodeState = 'allocated' | 'available' | 'locked';

export function getTechNodeState(
  nodeId: string,
  allocatedSet: ReadonlySet<string>
): TechNodeState {
  if (allocatedSet.has(nodeId)) return 'allocated';
  const node = HERO_TECH_NODE_MAP[nodeId];
  if (!node) return 'locked';
  if (node.prereqs.length === 0) return 'available';
  if (node.prereqMode === 'all') {
    return node.prereqs.every((p) => allocatedSet.has(p)) ? 'available' : 'locked';
  }
  return node.prereqs.some((p) => allocatedSet.has(p)) ? 'available' : 'locked';
}

/**
 * 每個關卡的邪派 AI 多分支構築藍圖（橫跨元素、裝甲、槍械、火砲、人員、資金）
 */
const ENEMY_MISSION_ARCHETYPES: readonly (readonly TechElementId[])[] = [
  ['fire', 'firearms', 'armor', 'economy', 'lightning', 'artillery', 'wind', 'ice', 'water', 'personnel'],
  ['lightning', 'artillery', 'firearms', 'personnel', 'armor', 'fire', 'ice', 'economy', 'wind', 'water'],
  ['ice', 'armor', 'water', 'artillery', 'personnel', 'firearms', 'lightning', 'economy', 'fire', 'wind'],
  ['wind', 'firearms', 'economy', 'lightning', 'fire', 'personnel', 'armor', 'water', 'artillery', 'ice'],
  ['armor', 'artillery', 'fire', 'water', 'firearms', 'lightning', 'ice', 'personnel', 'economy', 'wind'],
];

export function createInitialTechTreeState(missionId: number): HeroTechTreeSaveState {
  const idx =
    ((missionId - 1) % ENEMY_MISSION_ARCHETYPES.length + ENEMY_MISSION_ARCHETYPES.length) %
    ENEMY_MISSION_ARCHETYPES.length;
  const enemyFocusOrder: TechElementId[] = [
    ...(ENEMY_MISSION_ARCHETYPES[idx] ?? TECH_ELEMENT_ORDER),
  ];
  // 平衡的點數經濟：開局 5 點起（高關卡每關 +2），鼓勵探索多分支與跨系樞紐
  const initialPlayerPts = 5 + Math.max(0, missionId - 1) * 2;
  const initialEnemyPts = Math.max(0, missionId - 1) * 2;
  return {
    playerPoints: initialPlayerPts,
    playerTotalEarned: initialPlayerPts,
    playerAllocated: [],
    enemyPoints: initialEnemyPts,
    enemyAllocated: [],
    enemyFocusOrder,
  };
}

export function allocatePlayerTechNode(
  state: HeroTechTreeSaveState,
  nodeId: string
): { ok: boolean; message: string; node?: TechNodeDef } {
  const node = HERO_TECH_NODE_MAP[nodeId];
  if (!node) {
    return { ok: false, message: '找不到指定科技節點。' };
  }
  const allocatedSet = new Set(state.playerAllocated);
  if (allocatedSet.has(nodeId)) {
    return { ok: false, message: `【${node.name}】已經啟用。` };
  }
  if (!Number.isFinite(state.playerPoints) || state.playerPoints <= 0) {
    state.playerPoints = 0;
    return { ok: false, message: '剩餘科技點數不足！（可透過勝戰、完成研究、尋獲寶箱或經過天數獲得）' };
  }
  if (getTechNodeState(nodeId, allocatedSet) !== 'available') {
    const reqNames = node.prereqs
      .map((pid) => HERO_TECH_NODE_MAP[pid]?.name ?? pid)
      .join('／');
    return { ok: false, message: `需先啟用前置節點：${reqNames}。` };
  }
  state.playerAllocated.push(nodeId);
  state.playerPoints = Math.max(0, state.playerPoints - 1);
  return {
    ok: true,
    node,
    message: `✨ 已啟用【${TECH_ELEMENTS[node.element].name}・${node.name}】！`,
  };
}

export function resetPlayerTechTree(
  state: HeroTechTreeSaveState
): { ok: boolean; refunded: number; message: string } {
  const refunded = state.playerAllocated.length;
  if (refunded === 0) {
    return { ok: false, refunded: 0, message: '目前尚未投入任何科技點數。' };
  }
  state.playerAllocated = [];
  state.playerPoints += refunded;
  return {
    ok: true,
    refunded,
    message: `🔄 已重置天賦星盤，退還 ${refunded} 點科技點數！`,
  };
}

/**
 * 邪派 AI 跨分支同步加點：
 * 依照關卡藍圖在元素、裝甲、槍械、火砲、人員、資金多分支推進，並善用跨系樞紐跳轉往核心大點與終極基石。
 */
export function advanceEnemyTechTreeAI(
  state: HeroTechTreeSaveState,
  grantPoints: number
): { unlocked: TechNodeDef[]; majorUnlocked: TechNodeDef[] } {
  if (!Number.isFinite(state.enemyPoints) || state.enemyPoints < 0) {
    state.enemyPoints = 0;
  }
  if (Number.isFinite(grantPoints) && grantPoints > 0) {
    state.enemyPoints += Math.floor(grantPoints);
  }
  const unlocked: TechNodeDef[] = [];
  const majorUnlocked: TechNodeDef[] = [];

  const focusOrder =
    state.enemyFocusOrder.length > 0 ? state.enemyFocusOrder : [...TECH_ELEMENT_ORDER];

  while (state.enemyPoints > 0) {
    const allocatedSet = new Set(state.enemyAllocated);
    const available = HERO_TECH_NODES.filter(
      (n) => getTechNodeState(n.id, allocatedSet) === 'available'
    );
    if (available.length === 0) break;

    // 計算每個分支已投入的點數，促使 AI 既深挖主修、亦在解鎖基石後向副修與跨系樞紐擴散
    const branchCount = new Map<TechElementId, number>();
    for (const id of state.enemyAllocated) {
      const n = HERO_TECH_NODE_MAP[id];
      if (!n) continue;
      branchCount.set(n.element, (branchCount.get(n.element) ?? 0) + 1);
    }

    const tierScore: Record<TechNodeTier, number> = {
      keystone: 115,
      notable: 68,
      minor: 32,
      root: 24,
    };

    let bestNode = available[0]!;
    let bestScore = -999;
    for (const cand of available) {
      const elRank = focusOrder.indexOf(cand.element);
      const focusBonus = elRank >= 0 ? (focusOrder.length - elRank) * 9 : 0;
      const bridgeBonus = cand.isBridge ? 14 : 0;
      const invested = branchCount.get(cand.element) ?? 0;
      // 當主修分支已點滿 6+ 點時略微降低小點權重，引導 AI 跨系開拓副分支
      const spreadPenalty = cand.tier === 'minor' && invested >= 6 ? -18 : 0;
      const depthBonus = cand.prereqs.length * 4;
      const score = tierScore[cand.tier] + focusBonus + bridgeBonus + depthBonus + spreadPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestNode = cand;
      }
    }

    state.enemyAllocated.push(bestNode.id);
    state.enemyPoints -= 1;
    unlocked.push(bestNode);
    if (bestNode.isMajor) {
      majorUnlocked.push(bestNode);
    }
  }

  return { unlocked, majorUnlocked };
}

export function formatTechStatsBrief(stats: AggregatedTechStats): string {
  const parts: string[] = [];
  if (stats.atkPct > 0 || stats.atkFlat > 0) {
    parts.push(`攻+${Math.round(stats.atkPct * 100)}%${stats.atkFlat > 0 ? `+${stats.atkFlat}` : ''}`);
  }
  if (stats.gunAtkPct > 0) parts.push(`槍+${Math.round(stats.gunAtkPct * 100)}%`);
  if (stats.critChance > 0) {
    parts.push(`暴${Math.round(stats.critChance * 100)}%(×${stats.critMult.toFixed(1)})`);
  }
  if (stats.armorPenPct > 0) parts.push(`穿甲${Math.round(stats.armorPenPct * 100)}%`);
  if (stats.turretDamagePct > 0 || stats.turretRangePct > 0) {
    parts.push(
      `砲傷+${Math.round(stats.turretDamagePct * 100)}%/程+${Math.round(stats.turretRangePct * 100)}%`
    );
  }
  if (stats.maxHpPct > 0 || stats.defFlat > 0) {
    parts.push(`血+${Math.round(stats.maxHpPct * 100)}%${stats.defFlat > 0 ? `/防+${stats.defFlat}` : ''}`);
  }
  if (stats.shieldPct > 0) parts.push(`盾${Math.round(stats.shieldPct * 100)}%`);
  if (stats.damageReductionPct > 0) parts.push(`減傷${Math.round(stats.damageReductionPct * 100)}%`);
  if (stats.attackSpeedPct > 0 || stats.moveSpeedPct > 0) {
    parts.push(`速+${Math.round(stats.attackSpeedPct * 100)}%/移+${Math.round(stats.moveSpeedPct * 100)}%`);
  }
  if (stats.lifestealPct > 0) parts.push(`吸${Math.round(stats.lifestealPct * 100)}%`);
  if (stats.regenPctPerSec > 0) parts.push(`回${(stats.regenPctPerSec * 100).toFixed(1)}%/s`);
  if (stats.burnChance > 0) parts.push(`燃${Math.round(stats.burnChance * 100)}%`);
  if (stats.chainChance > 0) parts.push(`雷${Math.round(stats.chainChance * 100)}%`);
  if (stats.freezeChance > 0) parts.push(`凍${Math.round(stats.freezeChance * 100)}%`);
  if (stats.surfaceIncomePct > 0 || stats.costReductionPct > 0 || stats.dailyBonusFunds > 0) {
    parts.push(
      `金收+${Math.round(stats.surfaceIncomePct * 100)}%/省${Math.round(stats.costReductionPct * 100)}%`
    );
  }
  if (stats.researchSpeedPct > 0 || stats.staffCapBonus > 0) {
    parts.push(
      `研+${Math.round(stats.researchSpeedPct * 100)}%/編+${stats.staffCapBonus}`
    );
  }
  return parts.length > 0
    ? parts.join(' │ ')
    : '尚未啟用任何科技加成（滾輪縮放、拖曳平移，點擊發亮節點構築專屬流派）';
}

export function sanitizeTechTreeSaveState(
  raw: unknown,
  missionId: number
): HeroTechTreeSaveState {
  const fallback = createInitialTechTreeState(missionId);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<HeroTechTreeSaveState>;
  const validPlayerAlloc = Array.isArray(obj.playerAllocated)
    ? obj.playerAllocated.filter(
        (id): id is string => typeof id === 'string' && Boolean(HERO_TECH_NODE_MAP[id])
      )
    : [];
  const validEnemyAlloc = Array.isArray(obj.enemyAllocated)
    ? obj.enemyAllocated.filter(
        (id): id is string => typeof id === 'string' && Boolean(HERO_TECH_NODE_MAP[id])
      )
    : [];
  const validFocus = Array.isArray(obj.enemyFocusOrder)
    ? obj.enemyFocusOrder.filter((el): el is TechElementId =>
        TECH_ELEMENT_ORDER.includes(el as TechElementId)
      )
    : fallback.enemyFocusOrder;
  return {
    playerPoints:
      typeof obj.playerPoints === 'number' && Number.isFinite(obj.playerPoints)
        ? Math.max(0, Math.floor(obj.playerPoints))
        : fallback.playerPoints,
    playerTotalEarned:
      typeof obj.playerTotalEarned === 'number' && Number.isFinite(obj.playerTotalEarned)
        ? Math.max(validPlayerAlloc.length, Math.floor(obj.playerTotalEarned))
        : fallback.playerTotalEarned,
    playerAllocated: [...new Set(validPlayerAlloc)],
    enemyPoints:
      typeof obj.enemyPoints === 'number' && Number.isFinite(obj.enemyPoints)
        ? Math.max(0, Math.floor(obj.enemyPoints))
        : fallback.enemyPoints,
    enemyAllocated: [...new Set(validEnemyAlloc)],
    enemyFocusOrder: validFocus.length > 0 ? validFocus : fallback.enemyFocusOrder,
  };
}
