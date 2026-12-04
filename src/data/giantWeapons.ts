import type { FactionId } from './goods';
import type { ElementType, SpeedTier } from './units';

/**
 * 巨大兵器全套數據表（設計文件 §7.2 — T11，100% 原創）
 * 涵蓋 5 大類別：巨大英雄／怪獸、機械人、戰鬥車輛、戰鬥機、戰艦。
 */

export type GiantWeaponClass =
  | 'giant_hero'
  | 'monster'
  | 'robot'
  | 'vehicle'
  | 'fighter'
  | 'battleship';

export interface GiantWeaponDef {
  id: string;
  name: string;
  faction: FactionId | 'both';
  weaponClass: GiantWeaponClass;
  cost: number;
  flying: boolean;
  hasStagger: boolean; // 巨大英雄／怪獸／機械人有硬直；戰車／戰機／戰艦無硬直（§8）
  element: ElementType;
  speed: SpeedTier;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  requiresHangar: boolean;
  description: string;
}

export const GIANT_WEAPONS: GiantWeaponDef[] = [
  {
    id: 'gw_justice_titan',
    name: '光耀巨神・亞特蘭',
    faction: 'justice',
    weaponClass: 'giant_hero',
    cost: 3000,
    flying: false,
    hasStagger: true,
    element: 'light',
    speed: 'normal',
    maxHp: 260,
    atk: 78,
    def: 46,
    special: 120,
    requiresHangar: false,
    description: '巨大英雄：攻＞防，出基地後自動巨大化，被大型攻擊擊中會硬直。',
  },
  {
    id: 'gw_evil_hydra',
    name: '深淵巨獸・海德拉',
    faction: 'evil',
    weaponClass: 'monster',
    cost: 3000,
    flying: true,
    hasStagger: true,
    element: 'dark',
    speed: 'normal',
    maxHp: 270,
    atk: 80,
    def: 44,
    special: 124,
    requiresHangar: true,
    description: '怪獸：格納庫配置與回血，飛行前往戰場，攻＞防。',
  },
  {
    id: 'gw_robot_mk1',
    name: '鐵甲機神・泰坦壹號',
    faction: 'both',
    weaponClass: 'robot',
    cost: 4500,
    flying: true,
    hasStagger: true,
    element: 'earth',
    speed: 'normal',
    maxHp: 320,
    atk: 66,
    def: 68,
    special: 112,
    requiresHangar: true,
    description: '機械人：防＞攻、高血量，格納庫配置與回血。',
  },
  {
    id: 'gw_vehicle_apc',
    name: '裝甲輸送車・先鋒號',
    faction: 'both',
    weaponClass: 'vehicle',
    cost: 2000,
    flying: false,
    hasStagger: false,
    element: 'none',
    speed: 'fast',
    maxHp: 170,
    atk: 40,
    def: 34,
    special: 52,
    requiresHangar: true,
    description: '戰鬥車輛：主責高速輸送小隊，無硬直、射程 1 格。',
  },
  {
    id: 'gw_fighter_hawk',
    name: '蒼鷹戰機・疾風',
    faction: 'both',
    weaponClass: 'fighter',
    cost: 3500,
    flying: true,
    hasStagger: false,
    element: 'wind',
    speed: 'superfast',
    maxHp: 185,
    atk: 58,
    def: 32,
    special: 84,
    requiresHangar: true,
    description: '戰鬥機：全高速飛行、無硬直，適合一擊脫離。',
  },
  {
    id: 'gw_ship_radiant',
    name: '星穹戰艦・光輝號',
    faction: 'both',
    weaponClass: 'battleship',
    cost: 6500,
    flying: true,
    hasStagger: false,
    element: 'fire',
    speed: 'superfast',
    maxHp: 240,
    atk: 72,
    def: 46,
    special: 105,
    requiresHangar: true,
    description: '戰艦：高速飛行、無硬直，各項數值高於戰鬥機。',
  },
];
