/**
 * 單位數據表（原創角色框架，依設計文件 §7）
 * T0 階段保留型別定義與原型接口，T4 起填入完整原創角色。
 */

export type UnitSize = 'small' | 'giant';
export type UnitRole = 'combat' | 'support';
export type ElementType = 'light' | 'dark' | 'fire' | 'water' | 'earth' | 'wind' | 'none';

export interface UnitDefinition {
  id: string;
  name: string;
  size: UnitSize;
  role: UnitRole;
  element: ElementType;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpecial: number;
}

export const INITIAL_UNITS: UnitDefinition[] = [];
