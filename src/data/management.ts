/**
 * 基地深度經營數據與演算法（人員士氣系統 + 商品經濟與每日收支帳簿）
 * 全繁體中文（香港）文案與純函式輔助，供 BaseScene 與 UIScene 共用。
 */

import type { SurfaceFacilityId } from './rooms';

// ==================== 1. 人員士氣系統（Staff Morale 0–100） ====================

export type MoraleTier = 'high' | 'steady' | 'low' | 'strike' | 'critical';

export interface MoraleBreakdown {
  food: number;
  facilities: number;
  battle: number;
  invasionDamage: number;
  salaryUpkeep: number;
  pricingAndTech: number;
  netDailyDelta: number;
}

export interface MoraleEffect {
  tier: MoraleTier;
  label: string;
  shortTag: string;
  workSpeedMult: number;
  efficiencyMult: number;
  isStrike: boolean;
  quitRisk: boolean;
  colorCss: string;
  colorHex: number;
}

export interface MoraleSnapshot {
  value: number;
  tier: MoraleTier;
  label: string;
  shortTag: string;
  workSpeedMult: number;
  efficiencyMult: number;
  isStrike: boolean;
  quitRisk: boolean;
  breakdown: MoraleBreakdown;
  staffCap: number;
  staffCount: number;
}

export function getMoraleEffect(value: number): MoraleEffect {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  if (v >= 80) {
    return {
      tier: 'high',
      label: '士氣高昂',
      shortTag: '高昂',
      workSpeedMult: 1.25,
      efficiencyMult: 1.25,
      isStrike: false,
      quitRisk: false,
      colorCss: '#2ecc71',
      colorHex: 0x2ecc71,
    };
  }
  if (v >= 55) {
    return {
      tier: 'steady',
      label: '士氣穩定',
      shortTag: '穩定',
      workSpeedMult: 1.0,
      efficiencyMult: 1.0,
      isStrike: false,
      quitRisk: false,
      colorCss: '#00d9ff',
      colorHex: 0x00d9ff,
    };
  }
  if (v >= 30) {
    return {
      tier: 'low',
      label: '士氣低落',
      shortTag: '低落',
      workSpeedMult: 0.78,
      efficiencyMult: 0.75,
      isStrike: false,
      quitRisk: false,
      colorCss: '#f39c12',
      colorHex: 0xf39c12,
    };
  }
  if (v >= 15) {
    return {
      tier: 'strike',
      label: '怠工罷工警戒',
      shortTag: '罷工!',
      workSpeedMult: 0.45,
      efficiencyMult: 0.4,
      isStrike: true,
      quitRisk: false,
      colorCss: '#e74c3c',
      colorHex: 0xe74c3c,
    };
  }
  return {
    tier: 'critical',
    label: '瀕臨離職瓦解',
    shortTag: '瓦解!',
    workSpeedMult: 0.3,
    efficiencyMult: 0.25,
    isStrike: true,
    quitRisk: true,
    colorCss: '#ff3b5c',
    colorHex: 0xff3b5c,
  };
}

export interface MoraleFactorInput {
  food: number;
  dailyFoodConsumption: number;
  foodShortage: boolean;
  operationalRestRooms: number;
  operationalMedicalRooms: number;
  injuredHeroes: number;
  battleModifier: number;
  invasionDamageModifier: number;
  funds: number;
  dailyExpense: number;
  bankrupt: boolean;
  pricingMode: PricingMode;
  techMoraleBonus: number;
}

export function computeMoraleBreakdown(input: MoraleFactorInput): MoraleBreakdown {
  // 1. 糧食供應
  let food = 1;
  const daysOfFood =
    input.dailyFoodConsumption > 0 ? input.food / input.dailyFoodConsumption : 10;
  if (input.foodShortage || input.food <= 0) {
    food = -12;
  } else if (daysOfFood < 2) {
    food = -4;
  } else if (daysOfFood >= 5) {
    food = 4;
  }

  // 2. 保養所／保健室設施
  let facilities =
    Math.min(10, input.operationalRestRooms * 5) +
    Math.min(8, input.operationalMedicalRooms * 4);
  if (input.injuredHeroes > 0 && input.operationalMedicalRooms === 0) {
    facilities -= 3;
  }

  // 3. 戰績與入侵受損（由外部事件累積並逐日衰減）
  const battle = Math.round(input.battleModifier);
  const invasionDamage = Math.round(input.invasionDamageModifier);

  // 4. 薪金與維持費財務狀況
  let salaryUpkeep = 0;
  if (input.bankrupt || input.funds < 0) {
    salaryUpkeep = -15;
  } else if (input.dailyExpense > 0) {
    const runwayDays = input.funds / input.dailyExpense;
    if (runwayDays >= 5) salaryUpkeep = 3;
    else if (runwayDays < 2) salaryUpkeep = -6;
  }

  // 5. 商品定價策略與科技加成
  const pricingDef = PRICING_POLICIES[input.pricingMode];
  const pricingAndTech = pricingDef.moraleDailyDelta + input.techMoraleBonus;

  const netDailyDelta =
    food + facilities + battle + invasionDamage + salaryUpkeep + pricingAndTech;

  return {
    food,
    facilities,
    battle,
    invasionDamage,
    salaryUpkeep,
    pricingAndTech,
    netDailyDelta,
  };
}

// ==================== 2. 商品經濟與每日收支帳簿（Goods Economy） ====================

export type PricingMode = 'discount' | 'standard' | 'premium';

export interface PricingPolicyDef {
  id: PricingMode;
  name: string;
  shortLabel: string;
  priceMult: number;
  volumeMult: number;
  moraleDailyDelta: number;
  supportDailyDelta: number;
  description: string;
}

export const PRICING_POLICIES: Readonly<Record<PricingMode, PricingPolicyDef>> = {
  discount: {
    id: 'discount',
    name: '薄利多銷',
    shortLabel: '薄利',
    priceMult: 0.8,
    volumeMult: 1.35,
    moraleDailyDelta: 3,
    supportDailyDelta: 3,
    description: '單價 -20%、銷量 +35%，提升民意 (+3/日) 與人員士氣 (+3/日)。',
  },
  standard: {
    id: 'standard',
    name: '合理定價',
    shortLabel: '合理',
    priceMult: 1.0,
    volumeMult: 1.0,
    moraleDailyDelta: 0,
    supportDailyDelta: 1,
    description: '價格與需求平衡，民意穩定微升 (+1/日)。',
  },
  premium: {
    id: 'premium',
    name: '高價精品',
    shortLabel: '高價',
    priceMult: 1.38,
    volumeMult: 0.82,
    moraleDailyDelta: -4,
    supportDailyDelta: -3,
    description: '單價 +38%、銷量 -18%，高毛利但會損耗民意 (-3/日) 與士氣 (-4/日)。',
  },
};

export const MAX_SURFACE_FACILITY_LEVEL = 5;

export function getSurfaceUpgradeCost(currentLevel: number): number {
  return 800 * currentLevel;
}

export function createDefaultFacilityLevels(): Record<SurfaceFacilityId, number> {
  return {
    dept_store: 1,
    farm: 1,
    hospital: 1,
    broadcast: 1,
    onsen: 1,
    hotel: 1,
  };
}

export interface MarketDemandEvent {
  label: string;
  delta: number;
}

export const MARKET_DEMAND_EVENTS: readonly MarketDemandEvent[] = [
  { label: '市況平穩', delta: 0 },
  { label: '假日購物熱潮', delta: 0.22 },
  { label: '特攝週邊爆紅', delta: 0.3 },
  { label: '社區義診好評', delta: 0.16 },
  { label: '連日暴雨客減', delta: -0.2 },
  { label: '商場減價競爭', delta: -0.15 },
  { label: '觀光團到訪溫泉', delta: 0.24 },
];

export interface DailyLedgerEntry {
  day: number;
  surfaceBaseIncome: number;
  goodsSalesIncome: number;
  goodsSold: number;
  salaryExpense: number;
  maintenanceExpense: number;
  netProfit: number;
  demandPct: number;
  pricingMode: PricingMode;
  marketEventLabel: string;
}

export interface GoodsEconomySnapshot {
  pricingMode: PricingMode;
  publicSupport: number;
  demandIndex: number;
  demandPct: number;
  marketEventLabel: string;
  goodsStock: number;
  goodsCapacity: number;
  dailyGoodsProduction: number;
  facilityLevels: Record<SurfaceFacilityId, number>;
  projectedSurfaceBase: number;
  projectedGoodsSales: number;
  projectedNetProfit: number;
  ledger: DailyLedgerEntry[];
}

export function computeDailyDemand(
  day: number,
  rngVal: number,
  hasBroadcast: boolean,
  publicSupport: number,
  demandFloorBonus: number
): { demandIndex: number; eventLabel: string } {
  const wave = Math.sin(day * 0.75) * 0.14;
  const evtIdx = Math.floor(rngVal * MARKET_DEMAND_EVENTS.length) % MARKET_DEMAND_EVENTS.length;
  const evt = MARKET_DEMAND_EVENTS[evtIdx] ?? MARKET_DEMAND_EVENTS[0]!;
  const supportFactor = (publicSupport - 50) * 0.004; // -0.20 to +0.20
  const broadcastBonus = hasBroadcast ? 0.15 : 0;
  const floor = Math.min(0.95, 0.6 + demandFloorBonus);
  const raw = 1.0 + wave + evt.delta + supportFactor + broadcastBonus;
  const clamped = Math.max(floor, Math.min(1.6, Math.round(raw * 100) / 100));
  return {
    demandIndex: clamped,
    eventLabel: hasBroadcast && evt.delta >= 0 ? `${evt.label}＋廣播帶貨` : evt.label,
  };
}
