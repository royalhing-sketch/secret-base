/**
 * 商品／食糧／彈藥數據表（依設計文件 §6.3）
 * T0 階段保留型別定義，T3／T7 填入完整項目。
 */

export type GoodsCategory = 'food' | 'merchandise' | 'ammo';

export interface GoodsDefinition {
  id: string;
  name: string;
  category: GoodsCategory;
  researchCost: number;
  researchHours: number;
  productionCost: number;
  productionHours: number;
  batchOutput: number;
}

export const GOODS_CATALOG: GoodsDefinition[] = [];
