import type { FactionId } from './goods';
import type { PersonalityTier } from '../systems/loyalty';

/**
 * 單位數據表（100% 原創角色，零授權 IP；正邪雙陣營 + 部隊組合技 + 變身／再改造）
 * 依設計文件 §3、§7.2、§7.3、§7.4。
 */

export type UnitSize = 'small' | 'giant';
export type UnitCategory =
  | 'commander'
  | 'hero'
  | 'doctor'
  | 'worker'
  | 'operator'
  | 'enemy_small'
  | 'enemy_giant';
export type ElementType = 'light' | 'dark' | 'fire' | 'water' | 'earth' | 'wind' | 'none';
export type SpeedTier = 'hyperspeed' | 'superfast' | 'fast' | 'normal' | 'slow' | 'superslow';

export interface TransformationSpec {
  evolvedName: string;
  minLevel: number;
  hpBonus: number;
  atkBonus: number;
  defBonus: number;
  specialBonus: number;
  label: string; // 正義方「變身」／惡方「再改造」
}

export interface UnitDefinition {
  id: string;
  name: string;
  faction: FactionId | 'enemy';
  category: UnitCategory;
  size: UnitSize;
  flying: boolean;
  element: ElementType;
  speed: SpeedTier;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  hireCost: number;
  personality: PersonalityTier;
  doctorWeight?: number;
  transformation?: TransformationSpec;
}

export interface SquadComboDef {
  id: string;
  faction: FactionId;
  name: string;
  memberIds: string[];
  bonusMultiplier: number;
  specialName: string;
}

/**
 * 正義方原創部隊組合技（3 組：2人組、3人組、5人組 — 設計文件 §7.4）
 * 惡方原創部隊組合技（3 組：2人組、3人組、5人組）
 */
export const SQUAD_COMBOS: SquadComboDef[] = [
  {
    id: 'combo_j_2',
    faction: 'justice',
    name: '雙翼聯擊組',
    memberIds: ['hero_zero', 'hero_retsu'],
    bonusMultiplier: 1.35,
    specialName: '蒼炎雙星斬',
  },
  {
    id: 'combo_j_3',
    faction: 'justice',
    name: '三光守護隊',
    memberIds: ['hero_zero', 'hero_retsu', 'hero_hayabusa'],
    bonusMultiplier: 1.5,
    specialName: '極光三連破',
  },
  {
    id: 'combo_j_5',
    faction: 'justice',
    name: '五色護衛陣',
    memberIds: ['hero_zero', 'hero_retsu', 'hero_hayabusa', 'hero_nagi', 'hero_gaia'],
    bonusMultiplier: 1.75,
    specialName: '五芒星終極閃光',
  },
  {
    id: 'combo_e_2',
    faction: 'evil',
    name: '雙煞連環組',
    memberIds: ['evil_scorp', 'evil_abyss'],
    bonusMultiplier: 1.35,
    specialName: '毒淵雙重裂擊',
  },
  {
    id: 'combo_e_3',
    faction: 'evil',
    name: '三魔降臨隊',
    memberIds: ['evil_scorp', 'evil_abyss', 'evil_lava'],
    bonusMultiplier: 1.5,
    specialName: '煉獄三災滅絕砲',
  },
  {
    id: 'combo_e_5',
    faction: 'evil',
    name: '五災霸道陣',
    memberIds: ['evil_scorp', 'evil_abyss', 'evil_lava', 'evil_volt', 'evil_frost'],
    bonusMultiplier: 1.75,
    specialName: '暗黑五極終焉波',
  },
];

/**
 * 正義方初始人員（司令 1＋原創英雄 5＋博士 2＋作業員 2＋通訊員 1）
 */
export const JUSTICE_UNITS: UnitDefinition[] = [
  {
    id: 'cmd_leo',
    name: '司令・雷歐',
    faction: 'justice',
    category: 'commander',
    size: 'small',
    flying: false,
    element: 'light',
    speed: 'normal',
    level: 5,
    maxHp: 140,
    atk: 45,
    def: 40,
    special: 60,
    hireCost: 0,
    personality: 'excellent',
  },
  {
    id: 'hero_zero',
    name: '蒼穹騎士・零',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'light',
    speed: 'fast',
    level: 3,
    maxHp: 120,
    atk: 48,
    def: 26,
    special: 78,
    hireCost: 0,
    personality: 'best',
    transformation: {
      evolvedName: '蒼穹騎士・真零 [變身]',
      minLevel: 3,
      hpBonus: 60,
      atkBonus: 26,
      defBonus: 16,
      specialBonus: 35,
      label: '變身進化',
    },
  },
  {
    id: 'hero_retsu',
    name: '赤炎拳師・烈',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'fire',
    speed: 'normal',
    level: 3,
    maxHp: 125,
    atk: 54,
    def: 24,
    special: 85,
    hireCost: 0,
    personality: 'good',
    transformation: {
      evolvedName: '爆炎武神・烈 [變身]',
      minLevel: 3,
      hpBonus: 55,
      atkBonus: 30,
      defBonus: 14,
      specialBonus: 40,
      label: '變身進化',
    },
  },
  {
    id: 'hero_hayabusa',
    name: '疾風遊俠・隼',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'wind',
    speed: 'superfast',
    level: 2,
    maxHp: 112,
    atk: 44,
    def: 22,
    special: 72,
    hireCost: 0,
    personality: 'good',
  },
  {
    id: 'hero_nagi',
    name: '銀翼衛士・凪',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'water',
    speed: 'normal',
    level: 2,
    maxHp: 130,
    atk: 42,
    def: 32,
    special: 70,
    hireCost: 0,
    personality: 'best',
  },
  {
    id: 'hero_gaia',
    name: '大地鐵衛・岳',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'earth',
    speed: 'normal',
    level: 2,
    maxHp: 135,
    atk: 46,
    def: 34,
    special: 68,
    hireCost: 0,
    personality: 'best',
  },
  {
    id: 'doc_lam',
    name: '林教授',
    faction: 'justice',
    category: 'doctor',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'slow',
    level: 22,
    maxHp: 60,
    atk: 5,
    def: 5,
    special: 0,
    hireCost: 5000,
    personality: 'good',
    doctorWeight: 3,
  },
  {
    id: 'doc_chan',
    name: '陳助手',
    faction: 'justice',
    category: 'doctor',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'slow',
    level: 5,
    maxHp: 50,
    atk: 4,
    def: 4,
    special: 0,
    hireCost: 2000,
    personality: 'normal',
    doctorWeight: 1,
  },
  {
    id: 'worker_keung',
    name: '作業員・阿強',
    faction: 'justice',
    category: 'worker',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'normal',
    level: 2,
    maxHp: 55,
    atk: 8,
    def: 8,
    special: 0,
    hireCost: 1000,
    personality: 'good',
  },
  {
    id: 'worker_fai',
    name: '作業員・阿輝',
    faction: 'justice',
    category: 'worker',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'normal',
    level: 1,
    maxHp: 55,
    atk: 8,
    def: 8,
    special: 0,
    hireCost: 1000,
    personality: 'bad',
  },
  {
    id: 'op_lam',
    name: '通訊員・小嵐',
    faction: 'justice',
    category: 'operator',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'normal',
    level: 1,
    maxHp: 100,
    atk: 0,
    def: 0,
    special: 0,
    hireCost: 0,
    personality: 'excellent',
  },
];

/**
 * 惡方陣營原創人員（T9：總統 1＋原創怪人 5＋惡博士 2（貴、性格較差）＋作業員 2＋通訊員 1）
 */
export const EVIL_UNITS: UnitDefinition[] = [
  {
    id: 'pres_blood',
    name: '總統・血曜',
    faction: 'evil',
    category: 'commander',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'normal',
    level: 5,
    maxHp: 145,
    atk: 48,
    def: 38,
    special: 66,
    hireCost: 0,
    personality: 'bad',
  },
  {
    id: 'evil_scorp',
    name: '毒蠍怪人・煞',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'fast',
    level: 3,
    maxHp: 122,
    atk: 52,
    def: 24,
    special: 82,
    hireCost: 0,
    personality: 'bad',
    transformation: {
      evolvedName: '真・毒蠍王・煞 [再改造]',
      minLevel: 3,
      hpBonus: 65,
      atkBonus: 32,
      defBonus: 14,
      specialBonus: 42,
      label: '再改造',
    },
  },
  {
    id: 'evil_abyss',
    name: '深淵影魔・溟',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'water',
    speed: 'normal',
    level: 3,
    maxHp: 128,
    atk: 50,
    def: 26,
    special: 80,
    hireCost: 0,
    personality: 'worst',
    transformation: {
      evolvedName: '深淵魔帝・溟 [再改造]',
      minLevel: 3,
      hpBonus: 60,
      atkBonus: 28,
      defBonus: 18,
      specialBonus: 38,
      label: '再改造',
    },
  },
  {
    id: 'evil_lava',
    name: '熔岩鬼將・燼',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'fire',
    speed: 'normal',
    level: 2,
    maxHp: 132,
    atk: 54,
    def: 22,
    special: 76,
    hireCost: 0,
    personality: 'bad',
  },
  {
    id: 'evil_volt',
    name: '雷霆蟲將・電',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'wind',
    speed: 'superfast',
    level: 2,
    maxHp: 114,
    atk: 48,
    def: 20,
    special: 74,
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'evil_frost',
    name: '寒鐵魔人・霜',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'earth',
    speed: 'normal',
    level: 2,
    maxHp: 136,
    atk: 46,
    def: 32,
    special: 70,
    hireCost: 0,
    personality: 'bad',
  },
  {
    id: 'doc_evil_1',
    name: '黑澤瘋狂教授',
    faction: 'evil',
    category: 'doctor',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'slow',
    level: 24,
    maxHp: 60,
    atk: 6,
    def: 5,
    special: 0,
    hireCost: 7000, // 惡方博士較貴且性格較差（§3）
    personality: 'worst',
    doctorWeight: 3,
  },
  {
    id: 'doc_evil_2',
    name: '影山助手',
    faction: 'evil',
    category: 'doctor',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'slow',
    level: 6,
    maxHp: 50,
    atk: 5,
    def: 4,
    special: 0,
    hireCost: 3000,
    personality: 'terrible',
    doctorWeight: 1,
  },
  {
    id: 'worker_evil_1',
    name: '暗黑工兵・甲',
    faction: 'evil',
    category: 'worker',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'normal',
    level: 2,
    maxHp: 55,
    atk: 9,
    def: 8,
    special: 0,
    hireCost: 1200,
    personality: 'bad',
  },
  {
    id: 'worker_evil_2',
    name: '暗黑工兵・乙',
    faction: 'evil',
    category: 'worker',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'normal',
    level: 1,
    maxHp: 55,
    atk: 9,
    def: 8,
    special: 0,
    hireCost: 1200,
    personality: 'worst',
  },
  {
    id: 'op_evil',
    name: '通訊員・黑咲',
    faction: 'evil',
    category: 'operator',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'normal',
    level: 1,
    maxHp: 100,
    atk: 0,
    def: 0,
    special: 0,
    hireCost: 0,
    personality: 'normal',
  },
];

export const PHASE1_PLAYER_UNITS: UnitDefinition[] = JUSTICE_UNITS;

export const WAVE1_ENEMIES: UnitDefinition[] = [
  {
    id: 'enemy_shadow_1',
    name: '暗影突擊兵・甲',
    faction: 'enemy',
    category: 'enemy_small',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'normal',
    level: 2,
    maxHp: 78,
    atk: 34,
    def: 14,
    special: 48,
    hireCost: 0,
    personality: 'bad',
  },
  {
    id: 'enemy_aqua_2',
    name: '深海改造兵・乙',
    faction: 'enemy',
    category: 'enemy_small',
    size: 'small',
    flying: false,
    element: 'water',
    speed: 'normal',
    level: 2,
    maxHp: 82,
    atk: 32,
    def: 16,
    special: 46,
    hireCost: 0,
    personality: 'bad',
  },
  {
    id: 'enemy_giant_proto',
    name: '黑鐵試作機・壹式',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'earth',
    speed: 'slow',
    level: 4,
    maxHp: 140,
    atk: 42,
    def: 22,
    special: 62,
    hireCost: 0,
    personality: 'worst',
  },
];

export function getRosterByFaction(faction: FactionId): UnitDefinition[] {
  return faction === 'evil' ? EVIL_UNITS : JUSTICE_UNITS;
}

export const INITIAL_UNITS: UnitDefinition[] = [...JUSTICE_UNITS];
