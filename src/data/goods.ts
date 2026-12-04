/**
 * 商品／食糧／彈藥數據表（設計文件 §6.3、§3 正邪雙陣營）
 * 全部名稱原創，數值以設計文件為基準。
 */

export type GoodsCategory = 'food' | 'merchandise' | 'ammo';
export type FactionId = 'justice' | 'evil';

export interface GoodsDefinition {
  id: string;
  name: string;
  category: GoodsCategory;
  faction: FactionId | 'both';
  researchCost: number;
  researchHours: number;
  productionCost: number;
  productionHours: number;
  batchOutput: number;
  sellPrice?: number;
}

export const PHASE1_FOOD_RECIPES: GoodsDefinition[] = [
  {
    id: 'food_ration_30',
    name: '壓縮軍糧 (30t)',
    category: 'food',
    faction: 'both',
    researchCost: 5000,
    researchHours: 24,
    productionCost: 80,
    productionHours: 24,
    batchOutput: 30,
  },
  {
    id: 'food_pack_65',
    name: '營養補給包 (65t)',
    category: 'food',
    faction: 'both',
    researchCost: 25000,
    researchHours: 48,
    productionCost: 150,
    productionHours: 24,
    batchOutput: 65,
  },
  {
    id: 'food_feast_140',
    name: '特級野戰餐 (140t)',
    category: 'food',
    faction: 'both',
    researchCost: 50000,
    researchHours: 72,
    productionCost: 300,
    productionHours: 24,
    batchOutput: 140,
  },
  {
    id: 'food_mega_300',
    name: '超濃縮能量糧 (300t)',
    category: 'food',
    faction: 'both',
    researchCost: 100000,
    researchHours: 96,
    productionCost: 600,
    productionHours: 24,
    batchOutput: 300,
  },
];

export const AMMO_RECIPES: GoodsDefinition[] = [
  {
    id: 'ammo_mg',
    name: '機關砲彈 (30發)',
    category: 'ammo',
    faction: 'both',
    researchCost: 5000,
    researchHours: 48,
    productionCost: 300,
    productionHours: 24,
    batchOutput: 30,
  },
  {
    id: 'ammo_laser',
    name: '鐳射電池 (20發)',
    category: 'ammo',
    faction: 'both',
    researchCost: 20000,
    researchHours: 96,
    productionCost: 1000,
    productionHours: 36,
    batchOutput: 20,
  },
  {
    id: 'ammo_missile',
    name: '巡航導彈 (3發)',
    category: 'ammo',
    faction: 'both',
    researchCost: 150000,
    researchHours: 168,
    productionCost: 36000,
    productionHours: 48,
    batchOutput: 3,
  },
  {
    id: 'ammo_drill',
    name: '鑽地彈 (3發)',
    category: 'ammo',
    faction: 'both',
    researchCost: 250000,
    researchHours: 168,
    productionCost: 96000,
    productionHours: 72,
    batchOutput: 3,
  },
];

export const MERCHANDISE_RECIPES: GoodsDefinition[] = [
  // 正義方 4 種原創商品
  {
    id: 'merch_j_sausage',
    name: '正義香腸組',
    category: 'merchandise',
    faction: 'justice',
    researchCost: 6800,
    researchHours: 72,
    productionCost: 2400,
    productionHours: 44,
    batchOutput: 15,
    sellPrice: 288,
  },
  {
    id: 'merch_j_choco',
    name: '必勝朱古力',
    category: 'merchandise',
    faction: 'justice',
    researchCost: 12000,
    researchHours: 72,
    productionCost: 3200,
    productionHours: 44,
    batchOutput: 12,
    sellPrice: 600,
  },
  {
    id: 'merch_j_badge',
    name: '光輝徽章套裝',
    category: 'merchandise',
    faction: 'justice',
    researchCost: 24000,
    researchHours: 96,
    productionCost: 6000,
    productionHours: 48,
    batchOutput: 10,
    sellPrice: 1200,
  },
  {
    id: 'merch_j_lamp',
    name: '桌上極光燈',
    category: 'merchandise',
    faction: 'justice',
    researchCost: 60000,
    researchHours: 120,
    productionCost: 18000,
    productionHours: 60,
    batchOutput: 5,
    sellPrice: 6800,
  },
  // 惡方 4 種原創商品
  {
    id: 'merch_e_mushroom',
    name: '暗黑毒菇乾',
    category: 'merchandise',
    faction: 'evil',
    researchCost: 6000,
    researchHours: 72,
    productionCost: 2000,
    productionHours: 40,
    batchOutput: 15,
    sellPrice: 310,
  },
  {
    id: 'merch_e_jelly',
    name: '深淵水母育成箱',
    category: 'merchandise',
    faction: 'evil',
    researchCost: 14000,
    researchHours: 72,
    productionCost: 3600,
    productionHours: 44,
    batchOutput: 12,
    sellPrice: 660,
  },
  {
    id: 'merch_e_candy',
    name: '詛咒黑糖果',
    category: 'merchandise',
    faction: 'evil',
    researchCost: 26000,
    researchHours: 96,
    productionCost: 6400,
    productionHours: 48,
    batchOutput: 10,
    sellPrice: 1350,
  },
  {
    id: 'merch_e_figure',
    name: '夜影限定模型',
    category: 'merchandise',
    faction: 'evil',
    researchCost: 65000,
    researchHours: 120,
    productionCost: 20000,
    productionHours: 60,
    batchOutput: 5,
    sellPrice: 7400,
  },
];

export const GOODS_CATALOG: GoodsDefinition[] = [
  ...PHASE1_FOOD_RECIPES,
  ...AMMO_RECIPES,
  ...MERCHANDISE_RECIPES,
];
