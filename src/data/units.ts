import { BALANCE_CONFIG } from './balance';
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

export type AcquireMethod = 'starter' | 'research' | 'espionage' | 'treasure' | 'event';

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
  specialName?: string;
  acquireMethod?: AcquireMethod;
  unlockMission?: number;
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

/**
 * R1 角色擴充：正派 5 名原創英雄（hero_h01–hero_h05）＋邪派 5 名原創反派（villain_v01–villain_v05）
 * 嚴格沿用 UnitDefinition，現有 10 名基礎角色數據不變。
 */
export const R1_HERO_UNITS: UnitDefinition[] = [
  {
    id: 'hero_h01',
    name: '鋼爪浪人・狼牙',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'none',
    speed: 'fast',
    level: 2,
    maxHp: 128,
    atk: 52,
    def: 28,
    special: 80,
    specialName: '鋼爪・亂舞',
    acquireMethod: 'treasure',
    unlockMission: 1,
    hireCost: 1200,
    personality: 'good',
  },
  {
    id: 'hero_h02',
    name: '赤金裝甲・曜',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'light',
    speed: 'fast',
    level: 2,
    maxHp: 118,
    atk: 50,
    def: 32,
    special: 84,
    specialName: '荷電粒子砲',
    acquireMethod: 'research',
    unlockMission: 1,
    hireCost: 1500,
    personality: 'good',
  },
  {
    id: 'hero_h03',
    name: '蛛影遊俠・結',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'wind',
    speed: 'superfast',
    level: 2,
    maxHp: 104,
    atk: 46,
    def: 24,
    special: 76,
    specialName: '蛛網・天羅',
    acquireMethod: 'espionage',
    unlockMission: 1,
    hireCost: 1000,
    personality: 'best',
  },
  {
    id: 'hero_h04',
    name: '翠嶽巨人・巖',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'earth',
    speed: 'normal',
    level: 3,
    maxHp: 140,
    atk: 54,
    def: 36,
    special: 84,
    specialName: '大地・崩擊',
    acquireMethod: 'event',
    unlockMission: 2,
    hireCost: 1800,
    personality: 'normal',
  },
  {
    id: 'hero_h05',
    name: '星盾隊長・盾',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'light',
    speed: 'fast',
    level: 2,
    maxHp: 124,
    atk: 48,
    def: 34,
    special: 78,
    specialName: '星盾・迴旋',
    acquireMethod: 'research',
    unlockMission: 1,
    hireCost: 1200,
    personality: 'best',
  },
];

export const R1_VILLAIN_UNITS: UnitDefinition[] = [
  {
    id: 'villain_v01',
    name: '紫曜暴君・滅',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'normal',
    level: 4,
    maxHp: 156,
    atk: 58,
    def: 38,
    special: 92,
    specialName: '紫曜・響指',
    acquireMethod: 'event',
    unlockMission: 5,
    hireCost: 2200,
    personality: 'worst',
  },
  {
    id: 'villain_v02',
    name: '滑翔妖人・笑',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'wind',
    speed: 'superfast',
    level: 2,
    maxHp: 108,
    atk: 48,
    def: 22,
    special: 78,
    specialName: '滑翔・爆彈',
    acquireMethod: 'espionage',
    unlockMission: 1,
    hireCost: 1200,
    personality: 'worst',
  },
  {
    id: 'villain_v03',
    name: '鐵面暴君・維',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'none',
    speed: 'normal',
    level: 3,
    maxHp: 126,
    atk: 52,
    def: 34,
    special: 85,
    specialName: '鐵面・魔能',
    acquireMethod: 'research',
    unlockMission: 3,
    hireCost: 1800,
    personality: 'bad',
  },
  {
    id: 'villain_v04',
    name: '磁力霸主・磁',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'none',
    speed: 'fast',
    level: 3,
    maxHp: 116,
    atk: 54,
    def: 28,
    special: 86,
    specialName: '磁力・金屬',
    acquireMethod: 'event',
    unlockMission: 4,
    hireCost: 1800,
    personality: 'bad',
  },
  {
    id: 'villain_v05',
    name: '詭計之神・詐',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'fast',
    level: 2,
    maxHp: 106,
    atk: 46,
    def: 24,
    special: 82,
    specialName: '詭計・幻象',
    acquireMethod: 'espionage',
    unlockMission: 1,
    hireCost: 1200,
    personality: 'worst',
  },
];

export const R1_ALL_UNITS: UnitDefinition[] = [
  ...R1_HERO_UNITS,
  ...R1_VILLAIN_UNITS,
];

/**
 * R2 最終角色擴充（無 R3）：正派 5 名原創英雄（hero_h06–hero_h10）＋邪派 5 名原創反派（villain_v06–villain_v10）
 * 嚴格沿用 UnitDefinition 與 R1 平衡基準，既有基礎與 R1 數據不變。
 */
export const R2_HERO_UNITS: UnitDefinition[] = [
  {
    id: 'hero_h06',
    name: '雷霆戰神・霆',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'wind',
    speed: 'fast',
    level: 3,
    maxHp: 142,
    atk: 56,
    def: 34,
    special: 90,
    specialName: '雷霆・神鎚',
    acquireMethod: 'event',
    unlockMission: 2,
    hireCost: 1900,
    personality: 'best',
  },
  {
    id: 'hero_h07',
    name: '秘術法師・幻',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'light',
    speed: 'normal',
    level: 3,
    maxHp: 112,
    atk: 52,
    def: 26,
    special: 92,
    specialName: '秘術・星門',
    acquireMethod: 'research',
    unlockMission: 2,
    hireCost: 1700,
    personality: 'excellent',
  },
  {
    id: 'hero_h08',
    name: '黑豹戰士・影',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'superfast',
    level: 3,
    maxHp: 122,
    atk: 54,
    def: 32,
    special: 82,
    specialName: '振金・影爪',
    acquireMethod: 'espionage',
    unlockMission: 2,
    hireCost: 1500,
    personality: 'best',
  },
  {
    id: 'hero_h09',
    name: '星輝戰姬・耀',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'light',
    speed: 'superfast',
    level: 4,
    maxHp: 138,
    atk: 58,
    def: 30,
    special: 94,
    specialName: '星輝・極光砲',
    acquireMethod: 'event',
    unlockMission: 3,
    hireCost: 2100,
    personality: 'excellent',
  },
  {
    id: 'hero_h10',
    name: '緋紅魔女・緋',
    faction: 'justice',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'fire',
    speed: 'normal',
    level: 4,
    maxHp: 110,
    atk: 56,
    def: 24,
    special: 96,
    specialName: '緋紅・混沌波',
    acquireMethod: 'treasure',
    unlockMission: 3,
    hireCost: 2000,
    personality: 'good',
  },
];

export const R2_VILLAIN_UNITS: UnitDefinition[] = [
  {
    id: 'villain_v06',
    name: '機械主宰・械',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: true,
    element: 'none',
    speed: 'fast',
    level: 4,
    maxHp: 144,
    atk: 56,
    def: 36,
    special: 90,
    specialName: '機械・殲滅波',
    acquireMethod: 'research',
    unlockMission: 3,
    hireCost: 2000,
    personality: 'worst',
  },
  {
    id: 'villain_v07',
    name: '赤骷統領・骷',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'fire',
    speed: 'normal',
    level: 3,
    maxHp: 124,
    atk: 50,
    def: 30,
    special: 84,
    specialName: '赤骷・魔方陣',
    acquireMethod: 'espionage',
    unlockMission: 2,
    hireCost: 1500,
    personality: 'worst',
  },
  {
    id: 'villain_v08',
    name: '黑液共生體・液',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'dark',
    speed: 'fast',
    level: 3,
    maxHp: 138,
    atk: 54,
    def: 32,
    special: 86,
    specialName: '黑液・吞噬爪',
    acquireMethod: 'treasure',
    unlockMission: 2,
    hireCost: 1700,
    personality: 'bad',
  },
  {
    id: 'villain_v09',
    name: '血紅共生體・屠',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'fire',
    speed: 'superfast',
    level: 4,
    maxHp: 132,
    atk: 60,
    def: 26,
    special: 92,
    specialName: '血刃・狂亂殺',
    acquireMethod: 'event',
    unlockMission: 4,
    hireCost: 2100,
    personality: 'worst',
  },
  {
    id: 'villain_v10',
    name: '黑幫帝王・金',
    faction: 'evil',
    category: 'hero',
    size: 'small',
    flying: false,
    element: 'earth',
    speed: 'slow',
    level: 3,
    maxHp: 150,
    atk: 52,
    def: 38,
    special: 80,
    specialName: '帝王・重壓拳',
    acquireMethod: 'espionage',
    unlockMission: 2,
    hireCost: 1600,
    personality: 'bad',
  },
  {
    id: 'villain_v11', name: '墨蝕共生體・蝕', faction: 'evil', category: 'hero', size: 'small', flying: false,
    element: 'dark', speed: 'fast', level: 4, maxHp: 138, atk: 58, def: 30, special: 94,
    specialName: '墨潮・千觸絞殺', acquireMethod: 'event', unlockMission: 2, hireCost: 2200, personality: 'worst',
  },
  {
    id: 'villain_v12', name: '緋噬共生體・噬', faction: 'evil', category: 'hero', size: 'small', flying: false,
    element: 'fire', speed: 'superfast', level: 4, maxHp: 130, atk: 64, def: 26, special: 96,
    specialName: '緋噬・血骨狂襲', acquireMethod: 'event', unlockMission: 2, hireCost: 2300, personality: 'worst',
  },
];

export const R2_ALL_UNITS: UnitDefinition[] = [
  ...R2_HERO_UNITS,
  ...R2_VILLAIN_UNITS,
];

export const ALL_EXPANDED_HERO_UNITS: UnitDefinition[] = [
  ...R1_HERO_UNITS,
  ...R2_HERO_UNITS,
];

export const ALL_EXPANDED_VILLAIN_UNITS: UnitDefinition[] = [
  ...R1_VILLAIN_UNITS,
  ...R2_VILLAIN_UNITS,
];

export const ALL_EXPANDED_UNITS: UnitDefinition[] = [
  ...R1_ALL_UNITS,
  ...R2_ALL_UNITS,
];

const LEGACY_R1_HERO_ID_MAP: Readonly<Record<string, string>> = {
  hero_wolverine: 'hero_h01',
  hero_iron_man: 'hero_h02',
  hero_spider_man: 'hero_h03',
  hero_hulk: 'hero_h04',
  hero_captain_america: 'hero_h05',
};

const LEGACY_R1_VILLAIN_ID_MAP: Readonly<Record<string, string>> = {
  villain_thanos: 'villain_v01',
  villain_green_goblin: 'villain_v02',
  villain_doctor_doom: 'villain_v03',
  villain_magneto: 'villain_v04',
  villain_loki: 'villain_v05',
};

export function findExpandedUnitById(id: string): UnitDefinition | undefined {
  const resolvedId = LEGACY_R1_HERO_ID_MAP[id] ?? LEGACY_R1_VILLAIN_ID_MAP[id] ?? id;
  return ALL_EXPANDED_UNITS.find((u) => u.id === resolvedId);
}

/**
 * LIVELY BASE：基地人員戰鬥階級與入侵反應數據（純增量，不改動既有經濟與單位數值）
 * - civilian：文職／研究／醫護／後勤（弱 HP/ATK，遇敵撤離 flee）
 * - security：士兵／警衛（顯著較強，於走廊迎擊入侵者 engage）
 * - hero：主力英雄／怪人／司令（最強戰力 engage）
 */
export type StaffCombatTier = 'civilian' | 'security' | 'hero';
export type StaffInvasionBehavior = 'flee' | 'engage';

export type StaffRoleId =
  | 'clerk_woman'
  | 'clerk_man'
  | 'researcher'
  | 'medic'
  | 'engineer'
  | 'worker'
  | 'cook'
  | 'janitor'
  | 'guard'
  | 'soldier_man'
  | 'soldier_woman'
  | 'hero';

export interface StaffCombatTierProfile {
  tier: StaffCombatTier;
  behavior: StaffInvasionBehavior;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  moveSpeed: number;
  fleeSpeedMultiplier: number;
  engageRangePx: number;
  attackCooldownMs: number;
}

export const STAFF_COMBAT_TIERS: Readonly<Record<StaffCombatTier, StaffCombatTierProfile>> = {
  civilian: {
    tier: 'civilian',
    behavior: 'flee',
    baseHp: 35,
    baseAtk: 4,
    baseDef: 3,
    moveSpeed: 30,
    fleeSpeedMultiplier: 1.55,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  security: {
    tier: 'security',
    behavior: 'engage',
    baseHp: 85,
    baseAtk: 24,
    baseDef: 14,
    moveSpeed: 38,
    fleeSpeedMultiplier: 1.15,
    engageRangePx: 110,
    attackCooldownMs: 850,
  },
  hero: {
    tier: 'hero',
    behavior: 'engage',
    baseHp: 130,
    baseAtk: 48,
    baseDef: 28,
    moveSpeed: 54,
    fleeSpeedMultiplier: 1.0,
    engageRangePx: 140,
    attackCooldownMs: 650,
  },
};

export interface StaffRoleCombatSpec {
  roleId: StaffRoleId;
  label: string;
  tier: StaffCombatTier;
  behavior: StaffInvasionBehavior;
  maxHp: number;
  atk: number;
  def: number;
  moveSpeed: number;
  engageRangePx: number;
  attackCooldownMs: number;
}

export const STAFF_ROLE_COMBAT_SPECS: Readonly<Record<StaffRoleId, StaffRoleCombatSpec>> = {
  clerk_woman: {
    roleId: 'clerk_woman',
    label: '事務員',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 32,
    atk: 3,
    def: 2,
    moveSpeed: 30,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  clerk_man: {
    roleId: 'clerk_man',
    label: '文書員',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 34,
    atk: 4,
    def: 3,
    moveSpeed: 30,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  researcher: {
    roleId: 'researcher',
    label: '研究員',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 36,
    atk: 4,
    def: 3,
    moveSpeed: 28,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  medic: {
    roleId: 'medic',
    label: '醫護員',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 38,
    atk: 3,
    def: 4,
    moveSpeed: 32,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  engineer: {
    roleId: 'engineer',
    label: '技師',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 44,
    atk: 7,
    def: 5,
    moveSpeed: 30,
    engageRangePx: 0,
    attackCooldownMs: 1300,
  },
  worker: {
    roleId: 'worker',
    label: '作業員',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 45,
    atk: 7,
    def: 6,
    moveSpeed: 31,
    engageRangePx: 0,
    attackCooldownMs: 1300,
  },
  cook: {
    roleId: 'cook',
    label: '廚師',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 36,
    atk: 4,
    def: 3,
    moveSpeed: 29,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  janitor: {
    roleId: 'janitor',
    label: '清潔員',
    tier: 'civilian',
    behavior: 'flee',
    maxHp: 34,
    atk: 4,
    def: 3,
    moveSpeed: 30,
    engageRangePx: 0,
    attackCooldownMs: 1400,
  },
  guard: {
    roleId: 'guard',
    label: '基地警衛',
    tier: 'security',
    behavior: 'engage',
    maxHp: 82,
    atk: 22,
    def: 14,
    moveSpeed: 38,
    engageRangePx: 105,
    attackCooldownMs: 900,
  },
  soldier_man: {
    roleId: 'soldier_man',
    label: '步槍兵',
    tier: 'security',
    behavior: 'engage',
    maxHp: 90,
    atk: 26,
    def: 15,
    moveSpeed: 40,
    engageRangePx: 120,
    attackCooldownMs: 820,
  },
  soldier_woman: {
    roleId: 'soldier_woman',
    label: '突擊女兵',
    tier: 'security',
    behavior: 'engage',
    maxHp: 88,
    atk: 27,
    def: 14,
    moveSpeed: 42,
    engageRangePx: 120,
    attackCooldownMs: 800,
  },
  hero: {
    roleId: 'hero',
    label: '英雄戰士',
    tier: 'hero',
    behavior: 'engage',
    maxHp: 130,
    atk: 48,
    def: 28,
    moveSpeed: 54,
    engageRangePx: 140,
    attackCooldownMs: 650,
  },
};

export function getStaffCombatSpec(roleId: StaffRoleId): StaffRoleCombatSpec {
  return STAFF_ROLE_COMBAT_SPECS[roleId];
}

export function getUnitCombatTier(category: UnitCategory): StaffCombatTier {
  if (category === 'hero' || category === 'commander') return 'hero';
  return 'civilian';
}

/**
 * 地下入侵戰鬥配置與敵方突擊小隊數值（純增量，對齊 STAFF_COMBAT_TIERS）
 */
export interface UndergroundInvaderSpec {
  id: string;
  name: string;
  maxHp: number;
  atk: number;
  def: number;
  moveSpeed: number;
  engageRangePx: number;
  attackCooldownMs: number;
  roomDamage: number;
}

export const UNDERGROUND_INVASION_CONFIG = {
  MIN_SQUAD_SIZE: 3,
  MAX_SQUAD_SIZE: 5,
  MAX_ACTIVE_INVADERS: 8,
  INITIAL_BREACH_DELAY_MS: 1200,
  REINFORCE_INTERVAL_MS: 18000,
  STAGGER_SPAWN_MS: 520,
  SURRENDER_CHANCE: 0.45,
  INTERROGATION_SURRENDER_BONUS: 0.2,
  VICTORY_REWARD_FUNDS: 600,
  COMMAND_BREACH_FUNDS_PENALTY: 400,
  COMMAND_BREACH_ROOM_DAMAGE: 22,
} as const;

export const UNDERGROUND_INVADER_SPECS: readonly UndergroundInvaderSpec[] = [
  {
    id: 'invader_trooper',
    name: '潛入突擊兵',
    maxHp: 74,
    atk: 19,
    def: 8,
    moveSpeed: 50,
    engageRangePx: 108,
    attackCooldownMs: 980,
    roomDamage: 16,
  },
  {
    id: 'invader_breacher',
    name: '破門工兵',
    maxHp: 88,
    atk: 21,
    def: 11,
    moveSpeed: 45,
    engageRangePx: 98,
    attackCooldownMs: 1080,
    roomDamage: 24,
  },
  {
    id: 'invader_officer',
    name: '突襲小隊長',
    maxHp: 98,
    atk: 24,
    def: 12,
    moveSpeed: 52,
    engageRangePx: 118,
    attackCooldownMs: 900,
    roomDamage: 20,
  },
];

export function getUndergroundInvaderSpec(
  index: number,
  waveNumber: number
): UndergroundInvaderSpec {
  const base =
    UNDERGROUND_INVADER_SPECS[index % UNDERGROUND_INVADER_SPECS.length] ??
    UNDERGROUND_INVADER_SPECS[0]!;
  const scale = Math.max(0, waveNumber - 1);
  return {
    ...base,
    maxHp: base.maxHp + scale * 8,
    atk: base.atk + scale * 2,
    def: base.def + Math.floor(scale * 0.5),
  };
}

/**
 * 巨大機器人英雄（giant_g01–giant_g04）與巨大怪獸 Boss（monster_m01–monster_m04）
 * 對應 public/assets/sprites/giant-robots-sheet.png 與 giant-monsters-sheet.png（4x 256x256）。
 */
export const GIANT_HERO_UNITS: UnitDefinition[] = [
  {
    id: 'giant_g01',
    name: '黑鋼超級機・霸',
    faction: 'justice',
    category: 'hero',
    size: 'giant',
    flying: false,
    element: 'fire',
    speed: 'normal',
    level: 8,
    maxHp: 480,
    atk: 96,
    def: 62,
    special: 145,
    specialName: '火箭飛拳',
    acquireMethod: 'research',
    unlockMission: 1,
    hireCost: 5000,
    personality: 'best',
  },
  {
    id: 'giant_g02',
    name: '三體合體機・翔',
    faction: 'justice',
    category: 'hero',
    size: 'giant',
    flying: true,
    element: 'wind',
    speed: 'fast',
    level: 8,
    maxHp: 440,
    atk: 104,
    def: 56,
    special: 155,
    specialName: '合體斬',
    acquireMethod: 'research',
    unlockMission: 1,
    hireCost: 5500,
    personality: 'excellent',
  },
  {
    id: 'giant_g03',
    name: '五色戰隊合體機・王',
    faction: 'justice',
    category: 'hero',
    size: 'giant',
    flying: false,
    element: 'light',
    speed: 'normal',
    level: 9,
    maxHp: 540,
    atk: 112,
    def: 68,
    special: 175,
    specialName: '五色必殺劍',
    acquireMethod: 'event',
    unlockMission: 2,
    hireCost: 6500,
    personality: 'excellent',
  },
  {
    id: 'giant_g04',
    name: '銀紅巨人・光',
    faction: 'justice',
    category: 'hero',
    size: 'giant',
    flying: true,
    element: 'light',
    speed: 'fast',
    level: 9,
    maxHp: 485, // 批13 平衡：510→485、防 60→58，令飛行高爆發巨神同重裝型霸／高速型翔各有定位
    atk: 106,
    def: 58,
    special: 174,
    specialName: '光線必殺',
    acquireMethod: 'event',
    unlockMission: 2,
    hireCost: 6000,
    personality: 'best',
  },
];

export const GIANT_MONSTER_UNITS: UnitDefinition[] = [
  {
    id: 'monster_m01',
    name: '鉗手星人・鉗',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'dark',
    speed: 'normal',
    level: 8,
    maxHp: 520,
    atk: 78,
    def: 42,
    special: 120,
    specialName: '雙鉗粉碎斬',
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'monster_m02',
    name: '火山恐龍獸・熔',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'fire',
    speed: 'slow',
    level: 9,
    maxHp: 620,
    atk: 86,
    def: 50,
    special: 135,
    specialName: '熔岩吐息',
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'monster_m03',
    name: '機械怪獸・械',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'earth',
    speed: 'slow',
    level: 9,
    maxHp: 580,
    atk: 84,
    def: 58,
    special: 130,
    specialName: '重裝毀滅砲',
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'monster_m04',
    name: '深海甲殼獸・淵',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'water',
    speed: 'normal',
    level: 10,
    maxHp: 640,
    atk: 90,
    def: 54,
    special: 140,
    specialName: '深淵高壓水砲',
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'monster_m05',
    name: '震地結晶獸・晶',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'earth',
    speed: 'slow',
    level: 10,
    maxHp: 680,
    atk: 92,
    def: 64,
    special: 148,
    specialName: '結晶地裂震波',
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'monster_m06',
    name: '噬核母巢獸・巢',
    faction: 'enemy',
    category: 'enemy_giant',
    size: 'giant',
    flying: false,
    element: 'dark',
    speed: 'normal',
    level: 11,
    maxHp: 660,
    atk: 94,
    def: 52,
    special: 152,
    specialName: '母巢狂暴湧出',
    hireCost: 0,
    personality: 'worst',
  },
  {
    id: 'monster_m07', name: '裂淵獸・淵', faction: 'enemy', category: 'enemy_giant', size: 'giant', flying: false,
    element: 'water', speed: 'normal', level: 12, maxHp: 700, atk: 98, def: 56, special: 158,
    specialName: '裂淵・深海怒濤', hireCost: 0, personality: 'worst',
  }
];

/**
 * 戰隊五人合體深化配置（正邪雙陣營共用結構，100% 原創）
 * 戰隊風格：五名英雄各自駕駛專屬機體部件（戰機＝胴體/頭部、戰車＝右腳、跑車＝右腕、直升機＝左腕、列車/潛艦＝左腳/基座）
 * 合體前以載具形態作戰，合體時五機飛來依序對接組成巨大機器人！
 */
export type SentaiVehicleKind = 'jet' | 'tank' | 'car' | 'helicopter' | 'submarine_train';
export type SentaiDockPartSlot =
  | 'torso_head'
  | 'right_leg'
  | 'right_arm'
  | 'left_arm'
  | 'left_leg_base';

export interface SentaiVehicleSpec {
  heroId: string;
  unitNumber: number;
  vehicleKind: SentaiVehicleKind;
  vehicleName: string;
  shortLabel: string;
  partSlot: SentaiDockPartSlot;
  partLabel: string;
  color: number;
  accentColor: number;
  flying: boolean;
  cruiseOffsetY: number;
  approachOffsetX: number;
  approachOffsetY: number;
  dockOffsetX: number;
  dockOffsetY: number;
  speedPx: number;
  rangePx: number;
}

export interface SentaiFusionSpec {
  faction: FactionId;
  teamName: string;
  mechId: string;
  mechName: string;
  finisherName: string;
  memberIds: readonly [string, string, string, string, string];
  auraColors: readonly [number, number, number, number, number];
  vehicles: readonly [
    SentaiVehicleSpec,
    SentaiVehicleSpec,
    SentaiVehicleSpec,
    SentaiVehicleSpec,
    SentaiVehicleSpec,
  ];
  durationMs: number;
  cooldownMs: number;
  finisherCooldownMs: number;
  hpBonusMultiplier: number;
  atkBonusMultiplier: number;
  finisherDamage: number;
  giantBonusMultiplier: number;
  defuseHpThresholdRatio: number;
}

export const SENTAI_FUSION_CONFIG: Readonly<Record<FactionId, SentaiFusionSpec>> = {
  justice: {
    faction: 'justice',
    teamName: '五色護衛陣',
    mechId: 'giant_g03',
    mechName: '五色戰隊合體機・王',
    finisherName: '五極星辰全屏斬',
    memberIds: ['hero_zero', 'hero_retsu', 'hero_hayabusa', 'hero_nagi', 'hero_gaia'],
    auraColors: [0xe63946, 0xff7a2f, 0xffd447, 0x36e2f8, 0x3ddc84],
    vehicles: [
      {
        heroId: 'hero_zero',
        unitNumber: 1,
        vehicleKind: 'jet',
        vehicleName: '蒼穹戰機 1號',
        shortLabel: '1號 戰機',
        partSlot: 'torso_head',
        partLabel: '胴體／頭部',
        color: 0xe63946,
        accentColor: 0xffd447,
        flying: true,
        cruiseOffsetY: 78,
        approachOffsetX: 0,
        approachOffsetY: -124,
        dockOffsetX: 0,
        dockOffsetY: -22,
        speedPx: 86,
        rangePx: 230,
      },
      {
        heroId: 'hero_retsu',
        unitNumber: 2,
        vehicleKind: 'tank',
        vehicleName: '赤炎重戰車 2號',
        shortLabel: '2號 戰車',
        partSlot: 'right_leg',
        partLabel: '右腳裝甲',
        color: 0xff7a2f,
        accentColor: 0xffd447,
        flying: false,
        cruiseOffsetY: 0,
        approachOffsetX: 98,
        approachOffsetY: 56,
        dockOffsetX: 20,
        dockOffsetY: 42,
        speedPx: 50,
        rangePx: 185,
      },
      {
        heroId: 'hero_hayabusa',
        unitNumber: 3,
        vehicleKind: 'car',
        vehicleName: '疾風突擊車 3號',
        shortLabel: '3號 跑車',
        partSlot: 'right_arm',
        partLabel: '右腕武裝',
        color: 0xffd447,
        accentColor: 0xf8fafc,
        flying: false,
        cruiseOffsetY: 0,
        approachOffsetX: 136,
        approachOffsetY: -14,
        dockOffsetX: 38,
        dockOffsetY: -8,
        speedPx: 78,
        rangePx: 165,
      },
      {
        heroId: 'hero_nagi',
        unitNumber: 4,
        vehicleKind: 'helicopter',
        vehicleName: '銀翼直升機 4號',
        shortLabel: '4號 直升機',
        partSlot: 'left_arm',
        partLabel: '左腕武裝',
        color: 0x36e2f8,
        accentColor: 0xf8fafc,
        flying: true,
        cruiseOffsetY: 54,
        approachOffsetX: -136,
        approachOffsetY: -14,
        dockOffsetX: -38,
        dockOffsetY: -8,
        speedPx: 74,
        rangePx: 215,
      },
      {
        heroId: 'hero_gaia',
        unitNumber: 5,
        vehicleKind: 'submarine_train',
        vehicleName: '大地裝甲列車 5號',
        shortLabel: '5號 列車',
        partSlot: 'left_leg_base',
        partLabel: '左腳／基座',
        color: 0x3ddc84,
        accentColor: 0xffd447,
        flying: false,
        cruiseOffsetY: 0,
        approachOffsetX: -98,
        approachOffsetY: 56,
        dockOffsetX: -20,
        dockOffsetY: 42,
        speedPx: 54,
        rangePx: 190,
      },
    ],
    durationMs: BALANCE_CONFIG.sentaiFusion.durationMs,
    cooldownMs: BALANCE_CONFIG.sentaiFusion.cooldownMs,
    finisherCooldownMs: BALANCE_CONFIG.sentaiFusion.finisherCooldownMs,
    hpBonusMultiplier: 1.45,
    atkBonusMultiplier: 1.55,
    finisherDamage: BALANCE_CONFIG.sentaiFusion.justiceFinisherDamage,
    giantBonusMultiplier: 1.25,
    defuseHpThresholdRatio: 0.2,
  },
  evil: {
    faction: 'evil',
    teamName: '五災霸道陣',
    mechId: 'giant_g03',
    mechName: '五災霸道魔神・皇',
    finisherName: '暗黑五極終焉砲',
    memberIds: ['evil_scorp', 'evil_abyss', 'evil_lava', 'evil_volt', 'evil_frost'],
    auraColors: [0xff2e4c, 0x9b5de5, 0xff7a2f, 0x36e2f8, 0xcbd5e1],
    vehicles: [
      {
        heroId: 'evil_scorp',
        unitNumber: 1,
        vehicleKind: 'jet',
        vehicleName: '血曜魔戰機 1號',
        shortLabel: '1號 魔戰機',
        partSlot: 'torso_head',
        partLabel: '胴體／頭部',
        color: 0xff2e4c,
        accentColor: 0xffd447,
        flying: true,
        cruiseOffsetY: 78,
        approachOffsetX: 0,
        approachOffsetY: -124,
        dockOffsetX: 0,
        dockOffsetY: -22,
        speedPx: 86,
        rangePx: 230,
      },
      {
        heroId: 'evil_lava',
        unitNumber: 2,
        vehicleKind: 'tank',
        vehicleName: '熔岩魔戰車 2號',
        shortLabel: '2號 魔戰車',
        partSlot: 'right_leg',
        partLabel: '右腳裝甲',
        color: 0xff7a2f,
        accentColor: 0xff2e4c,
        flying: false,
        cruiseOffsetY: 0,
        approachOffsetX: 98,
        approachOffsetY: 56,
        dockOffsetX: 20,
        dockOffsetY: 42,
        speedPx: 50,
        rangePx: 185,
      },
      {
        heroId: 'evil_volt',
        unitNumber: 3,
        vehicleKind: 'car',
        vehicleName: '雷霆突擊車 3號',
        shortLabel: '3號 突擊車',
        partSlot: 'right_arm',
        partLabel: '右腕武裝',
        color: 0x36e2f8,
        accentColor: 0x9b5de5,
        flying: false,
        cruiseOffsetY: 0,
        approachOffsetX: 136,
        approachOffsetY: -14,
        dockOffsetX: 38,
        dockOffsetY: -8,
        speedPx: 78,
        rangePx: 165,
      },
      {
        heroId: 'evil_abyss',
        unitNumber: 4,
        vehicleKind: 'helicopter',
        vehicleName: '深淵武裝機 4號',
        shortLabel: '4號 武裝機',
        partSlot: 'left_arm',
        partLabel: '左腕武裝',
        color: 0x9b5de5,
        accentColor: 0xff2e4c,
        flying: true,
        cruiseOffsetY: 54,
        approachOffsetX: -136,
        approachOffsetY: -14,
        dockOffsetX: -38,
        dockOffsetY: -8,
        speedPx: 74,
        rangePx: 215,
      },
      {
        heroId: 'evil_frost',
        unitNumber: 5,
        vehicleKind: 'submarine_train',
        vehicleName: '寒鐵潛艦 5號',
        shortLabel: '5號 潛艦',
        partSlot: 'left_leg_base',
        partLabel: '左腳／基座',
        color: 0xcbd5e1,
        accentColor: 0x36e2f8,
        flying: false,
        cruiseOffsetY: 0,
        approachOffsetX: -98,
        approachOffsetY: 56,
        dockOffsetX: -20,
        dockOffsetY: 42,
        speedPx: 54,
        rangePx: 190,
      },
    ],
    durationMs: BALANCE_CONFIG.sentaiFusion.durationMs,
    cooldownMs: BALANCE_CONFIG.sentaiFusion.cooldownMs,
    finisherCooldownMs: BALANCE_CONFIG.sentaiFusion.finisherCooldownMs,
    hpBonusMultiplier: 1.45,
    atkBonusMultiplier: 1.55,
    finisherDamage: BALANCE_CONFIG.sentaiFusion.evilFinisherDamage,
    giantBonusMultiplier: 1.25,
    defuseHpThresholdRatio: 0.2,
  },
};

export function getSentaiVehicleSpec(
  faction: FactionId,
  heroId: string
): SentaiVehicleSpec | undefined {
  const vehicles = SENTAI_FUSION_CONFIG[faction].vehicles;
  for (let i = 0; i < vehicles.length; i += 1) {
    const v = vehicles[i]!;
    if (v.heroId === heroId) return v;
  }
  return undefined;
}

/**
 * 英雄配對組合技（依現有 R1/R2 英雄與反派 ID 配對，100% 原創）
 */
export type PairComboVisualStyle =
  | 'cross_slash'
  | 'beam_refract'
  | 'thunder_quake'
  | 'chaos_beam'
  | 'cross_beam';

export interface HeroPairComboDef {
  id: string;
  faction: FactionId;
  name: string;
  subtitle: string;
  memberIds: readonly [string, string];
  style: PairComboVisualStyle;
  colors: readonly [number, number];
  damage: number;
  radiusPx: number;
  cooldownMs: number;
  energyCost: number;
}

export const HERO_PAIR_COMBOS: readonly HeroPairComboDef[] = [
  {
    id: 'pair_claw_web',
    faction: 'justice',
    name: '天羅鋼爪亂舞',
    subtitle: '蛛網鎖敵 × 鋼爪高速連斬',
    memberIds: ['hero_h01', 'hero_h03'],
    style: 'cross_slash',
    colors: [0xffd447, 0x36e2f8],
    damage: 185,
    radiusPx: 260,
    cooldownMs: 18000,
    energyCost: 100,
  },
  {
    id: 'pair_armor_shield',
    faction: 'justice',
    name: '星盾折射粒子砲',
    subtitle: '荷電粒子砲 × 星盾廣域折射',
    memberIds: ['hero_h02', 'hero_h05'],
    style: 'beam_refract',
    colors: [0xff7a2f, 0x36e2f8],
    damage: 205,
    radiusPx: 340,
    cooldownMs: 20000,
    energyCost: 100,
  },
  {
    id: 'pair_giant_thunder',
    faction: 'justice',
    name: '裂地雷霆震天擊',
    subtitle: '大地崩擊 × 九天雷霆落雷',
    memberIds: ['hero_h04', 'hero_h06'],
    style: 'thunder_quake',
    colors: [0x3ddc84, 0x62f2ff],
    damage: 230,
    radiusPx: 310,
    cooldownMs: 22000,
    energyCost: 100,
  },
  {
    id: 'pair_mystic_scarlet',
    faction: 'justice',
    name: '星門混沌雙星爆',
    subtitle: '秘術星門 × 緋紅混沌交錯波',
    memberIds: ['hero_h07', 'hero_h10'],
    style: 'chaos_beam',
    colors: [0xffd447, 0xff3b5c],
    damage: 215,
    radiusPx: 320,
    cooldownMs: 20000,
    energyCost: 100,
  },
  {
    id: 'pair_panther_star',
    faction: 'justice',
    name: '振金極光貫穿陣',
    subtitle: '影爪瞬閃 × 星輝極光雙重砲',
    memberIds: ['hero_h08', 'hero_h09'],
    style: 'cross_beam',
    colors: [0xa855f7, 0xffd447],
    damage: 210,
    radiusPx: 300,
    cooldownMs: 19000,
    energyCost: 100,
  },
  {
    id: 'pair_evil_tyrant_magnet',
    faction: 'evil',
    name: '紫曜磁暴滅絕波',
    subtitle: '紫曜重壓 × 磁力金屬風暴',
    memberIds: ['villain_v01', 'villain_v04'],
    style: 'chaos_beam',
    colors: [0xa855f7, 0xff3b5c],
    damage: 225,
    radiusPx: 320,
    cooldownMs: 21000,
    energyCost: 100,
  },
  {
    id: 'pair_evil_symbiote',
    faction: 'evil',
    name: '雙生血液狂潮斬',
    subtitle: '黑液吞噬 × 血刃狂亂連擊',
    memberIds: ['villain_v08', 'villain_v09'],
    style: 'cross_slash',
    colors: [0x7c3aed, 0xff2e4c],
    damage: 210,
    radiusPx: 280,
    cooldownMs: 19000,
    energyCost: 100,
  },
];

/**
 * 巨機換裝形態（3 種可即時切換裝備：近戰重裝／遠程炮擊／飛行高速）
 */
export type GiantMechLoadoutId = 'melee_heavy' | 'ranged_artillery' | 'flight_highspeed';
export type GiantMechAttackMode = 'melee_cleave' | 'artillery_salvo' | 'aerial_burst';

export interface GiantMechLoadoutDef {
  id: GiantMechLoadoutId;
  name: string;
  shortLabel: string;
  description: string;
  attackMode: GiantMechAttackMode;
  flying: boolean;
  hpMultiplier: number;
  atkMultiplier: number;
  speedPx: number;
  rangePx: number;
  stopDistPx: number;
  fireCooldownMs: number;
  accentColor: number;
  scaleMultiplier: number;
  hoverOffsetY: number;
}

export const DEFAULT_GIANT_MECH_LOADOUT_ID: GiantMechLoadoutId = 'melee_heavy';

export const GIANT_MECH_LOADOUTS: readonly GiantMechLoadoutDef[] = [
  {
    id: 'melee_heavy',
    name: '近戰重裝「破甲巨刃」',
    shortLabel: '近戰重裝',
    description: 'HP+25% 攻+22%｜重裝推進＋廣域破甲巨刃順劈',
    attackMode: 'melee_cleave',
    flying: false,
    hpMultiplier: 1.25,
    atkMultiplier: 1.22,
    speedPx: 34,
    rangePx: 165,
    stopDistPx: 108,
    fireCooldownMs: 880, // 批13 平衡：820→880（DPS 係數 1.39，近戰最高爆發＋高耐打）
    accentColor: 0xffa84c,
    scaleMultiplier: 1.05,
    hoverOffsetY: 0,
  },
  {
    id: 'ranged_artillery',
    name: '遠程炮擊「重砲殲滅」',
    shortLabel: '遠程炮擊',
    description: '攻+20% 射程480｜雙肩導彈齊射＋遠距貫穿鐳射',
    attackMode: 'artillery_salvo',
    flying: false,
    hpMultiplier: 1.0,
    atkMultiplier: 1.2, // 批13 平衡：1.15→1.20、射速 1180→1020ms（DPS 係數 1.18，唔再明顯弱過其餘兩態）
    speedPx: 26,
    rangePx: 480,
    stopDistPx: 265,
    fireCooldownMs: 1020,
    accentColor: 0x36e2f8,
    scaleMultiplier: 1.01,
    hoverOffsetY: 0,
  },
  {
    id: 'flight_highspeed',
    name: '飛行高速「蒼穹疾翼」',
    shortLabel: '飛行高速',
    description: '移速64 浮空高速｜連射雙聯電漿光彈＋高速機動',
    attackMode: 'aerial_burst',
    flying: true,
    hpMultiplier: 0.88, // 批13 平衡：修正舊版同時最高 DPS＋浮空＋最快移速碾壓，改為高機動中火力（DPS 係數 1.25）
    atkMultiplier: 0.95,
    speedPx: 64,
    rangePx: 340,
    stopDistPx: 195,
    fireCooldownMs: 760,
    accentColor: 0xb8f4ff,
    scaleMultiplier: 0.97,
    hoverOffsetY: 26,
  },
];

export function isValidGiantMechLoadoutId(val: unknown): val is GiantMechLoadoutId {
  return val === 'melee_heavy' || val === 'ranged_artillery' || val === 'flight_highspeed';
}

export function getGiantMechLoadout(id: GiantMechLoadoutId): GiantMechLoadoutDef {
  return GIANT_MECH_LOADOUTS.find((l) => l.id === id) ?? GIANT_MECH_LOADOUTS[0]!;
}

// ============================================================================
// 自訂英雄系統（Custom Hero）數據定義與本地持久化
// ============================================================================

export const CUSTOM_HERO_ID = 'custom_hero';
export const CUSTOM_HERO_STORAGE_KEY = 'secret_base_custom_hero_v1';

export type CustomHeroSpecialId = 'beam_aoe' | 'heal_allies' | 'shield' | 'multi_hit';
export type CustomHeroRoleId = 'atk' | 'def' | 'spd';

export interface CustomHeroColorOption {
  id: string;
  label: string;
  hex: number;
  css: string;
}

export interface CustomHeroSpecialOption {
  id: CustomHeroSpecialId;
  name: string;
  shortDesc: string;
  element: ElementType;
}

export interface CustomHeroRolePreset {
  id: CustomHeroRoleId;
  label: string;
  shortDesc: string;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  speed: SpeedTier;
  isMelee: boolean;
}

export interface CustomHeroConfig {
  name: string;
  colorId: string;
  specialId: CustomHeroSpecialId;
  roleId: CustomHeroRoleId;
}

export const CUSTOM_HERO_COLORS: readonly CustomHeroColorOption[] = [
  { id: 'crimson', label: '烈焰紅', hex: 0xff5252, css: '#ff5252' },
  { id: 'cyan', label: '蒼穹藍', hex: 0x38d9ff, css: '#38d9ff' },
  { id: 'emerald', label: '翠風綠', hex: 0x4ade80, css: '#4ade80' },
  { id: 'gold', label: '黃金甲', hex: 0xfacc15, css: '#facc15' },
  { id: 'purple', label: '紫冥影', hex: 0xc084fc, css: '#c084fc' },
  { id: 'silver', label: '銀白光', hex: 0xf1f5f9, css: '#f1f5f9' },
];

export const CUSTOM_HERO_SPECIALS: readonly CustomHeroSpecialOption[] = [
  {
    id: 'beam_aoe',
    name: '極光掃射',
    shortDesc: '範圍光束砲，同時轟擊最多 3 名敵軍',
    element: 'light',
  },
  {
    id: 'heal_allies',
    name: '聖光治癒',
    shortDesc: '恢復全體友軍與巨大兵器 25% 耐久',
    element: 'water',
  },
  {
    id: 'shield',
    name: '鋼鐵護盾',
    shortDesc: '展開能量護盾吸收火力並反震敵軍',
    element: 'earth',
  },
  {
    id: 'multi_hit',
    name: '極速連斬',
    shortDesc: '對前排敵軍發動 3 連高速爆發斬擊',
    element: 'fire',
  },
];

export const CUSTOM_HERO_ROLE_PRESETS: readonly CustomHeroRolePreset[] = [
  {
    id: 'atk',
    label: '攻擊型',
    shortDesc: '高攻爆發｜HP 118 / 攻 58 / 防 24 / 速中',
    maxHp: 118, // 批13 平衡：略調上限避免第 1 關零成本直接碾壓全部 R1/R2 英雄
    atk: 58,
    def: 24,
    special: 88,
    speed: 'normal',
    isMelee: false,
  },
  {
    id: 'def',
    label: '防禦型',
    shortDesc: '鐵壁前衛｜HP 152 / 攻 44 / 防 38 / 速中',
    maxHp: 152,
    atk: 44,
    def: 38,
    special: 76,
    speed: 'normal',
    isMelee: true,
  },
  {
    id: 'spd',
    label: '速度型',
    shortDesc: '疾風突擊｜HP 112 / 攻 52 / 防 25 / 極快',
    maxHp: 112,
    atk: 52,
    def: 25,
    special: 82,
    speed: 'superfast',
    isMelee: true,
  },
];

export function getCustomHeroColor(colorId: string): CustomHeroColorOption {
  return CUSTOM_HERO_COLORS.find((c) => c.id === colorId) ?? CUSTOM_HERO_COLORS[0]!;
}

export function getCustomHeroSpecial(specialId: CustomHeroSpecialId): CustomHeroSpecialOption {
  return CUSTOM_HERO_SPECIALS.find((s) => s.id === specialId) ?? CUSTOM_HERO_SPECIALS[0]!;
}

export function getCustomHeroRole(roleId: CustomHeroRoleId): CustomHeroRolePreset {
  return CUSTOM_HERO_ROLE_PRESETS.find((r) => r.id === roleId) ?? CUSTOM_HERO_ROLE_PRESETS[0]!;
}

export function sanitizeCustomHeroConfig(raw: unknown): CustomHeroConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CustomHeroConfig>;
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 12) : '';
  if (!name) return null;
  const colorId = CUSTOM_HERO_COLORS.some((c) => c.id === obj.colorId)
    ? (obj.colorId as string)
    : CUSTOM_HERO_COLORS[0]!.id;
  const specialId = CUSTOM_HERO_SPECIALS.some((s) => s.id === obj.specialId)
    ? (obj.specialId as CustomHeroSpecialId)
    : 'beam_aoe';
  const roleId = CUSTOM_HERO_ROLE_PRESETS.some((r) => r.id === obj.roleId)
    ? (obj.roleId as CustomHeroRoleId)
    : 'atk';
  return { name, colorId, specialId, roleId };
}

export function buildCustomHeroUnitDef(
  config: CustomHeroConfig,
  faction: FactionId
): UnitDefinition {
  const role = getCustomHeroRole(config.roleId);
  const spec = getCustomHeroSpecial(config.specialId);
  return {
    id: CUSTOM_HERO_ID,
    name: config.name,
    faction,
    category: 'hero',
    size: 'small',
    flying: false,
    element: spec.element,
    speed: role.speed,
    level: 3,
    maxHp: role.maxHp,
    atk: role.atk,
    def: role.def,
    special: role.special,
    specialName: spec.name,
    acquireMethod: 'event',
    unlockMission: 1,
    hireCost: 0,
    personality: 'best',
  };
}

export function loadCustomHeroFromStorage(): CustomHeroConfig | null {
  try {
    const raw = window.localStorage.getItem(CUSTOM_HERO_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeCustomHeroConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveCustomHeroToStorage(config: CustomHeroConfig): boolean {
  try {
    window.localStorage.setItem(CUSTOM_HERO_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// 成就系統（Achievements）數據定義與本地持久化
// ============================================================================

export const ACHIEVEMENTS_STORAGE_KEY = 'secret_base_achievements_v1';

export type AchievementCategory = 'build' | 'combat' | 'economy' | 'collection';

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  build: '建造',
  combat: '戰鬥',
  economy: '經濟',
  collection: '收集',
};

export type AchievementId =
  | 'first_dig'
  | 'first_room'
  | 'first_battle_win'
  | 'defeat_boss'
  | 'giant_deploy'
  | 'combine_mech'
  | 'repel_invasion'
  | 'interrogate_prisoner'
  | 'reach_day_5'
  | 'accumulate_funds'
  | 'clear_chapter'
  | 'custom_hero_created'
  // 批17 擴充成就（12 項：建造／戰鬥／經濟／收集）
  | 'dig_master_30'
  | 'room_builder_8'
  | 'surface_camouflage_3'
  | 'battle_veteran_5'
  | 'pair_combo_master'
  | 'turret_fortress_3'
  | 'tycoon_50000'
  | 'factory_boom_5'
  | 'staff_recruiter_5'
  | 'treasure_hunter_3'
  | 'tech_pioneer_5'
  | 'giant_collector_2';

export interface AchievementDef {
  id: AchievementId;
  category: AchievementCategory;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
}

export interface AchievementSaveState {
  unlocked: Partial<Record<AchievementId, string>>;
  progress: Record<AchievementId, number>;
}

export const ACHIEVEMENT_DEFS: readonly AchievementDef[] = [
  {
    id: 'first_dig',
    category: 'build',
    title: '初次開挖',
    description: '挖掘第 1 格地下空間，正式展開秘密基地工程。',
    target: 1,
    unitLabel: '格',
  },
  {
    id: 'first_room',
    category: 'build',
    title: '基地初成',
    description: '興建第 1 座地下設施房間。',
    target: 1,
    unitLabel: '間',
  },
  {
    id: 'dig_master_30',
    category: 'build',
    title: '地底開荒王',
    description: '累計挖掘 30 格地下空間，大幅擴張秘密基地版圖。',
    target: 30,
    unitLabel: '格',
  },
  {
    id: 'room_builder_8',
    category: 'build',
    title: '基地建築師',
    description: '累計興建 8 座地下設施房間，打造完整地底要塞。',
    target: 8,
    unitLabel: '間',
  },
  {
    id: 'surface_camouflage_3',
    category: 'build',
    title: '地上偽裝專家',
    description: '於地面建造 3 座地上偽裝設施，掩人耳目又賺錢。',
    target: 3,
    unitLabel: '座',
  },
  {
    id: 'first_battle_win',
    category: 'combat',
    title: '初戰告捷',
    description: '贏得第 1 場地面防衛戰或總攻戰。',
    target: 1,
    unitLabel: '勝',
  },
  {
    id: 'battle_veteran_5',
    category: 'combat',
    title: '百戰老兵',
    description: '累計贏得 5 場地面防衛戰或總攻戰，越打越醒神。',
    target: 5,
    unitLabel: '勝',
  },
  {
    id: 'defeat_boss',
    category: 'combat',
    title: '強敵擊破',
    description: '擊敗中 Boss 或巨大怪獸 Boss。',
    target: 1,
    unitLabel: '次',
  },
  {
    id: 'giant_deploy',
    category: 'combat',
    title: '巨人出擊',
    description: '派遣巨大機器人升空參與地面戰鬥。',
    target: 1,
    unitLabel: '次',
  },
  {
    id: 'combine_mech',
    category: 'combat',
    title: '五機合體',
    description: '觸發五色戰隊合體機・王合體出擊！',
    target: 1,
    unitLabel: '次',
  },
  {
    id: 'pair_combo_master',
    category: 'combat',
    title: '雙人合擊',
    description: '於地面即時戰鬥中發動 1 次英雄配對組合技。',
    target: 1,
    unitLabel: '次',
  },
  {
    id: 'turret_fortress_3',
    category: 'combat',
    title: '地上火力網',
    description: '建造 3 座地面防禦砲台，構築鐵壁防線。',
    target: 3,
    unitLabel: '座',
  },
  {
    id: 'repel_invasion',
    category: 'combat',
    title: '守住地底',
    description: '成功擊退敵軍地下走廊入侵小隊。',
    target: 1,
    unitLabel: '次',
  },
  {
    id: 'interrogate_prisoner',
    category: 'combat',
    title: '情報審訊',
    description: '俘虜敵軍入侵者並送往尋問室審訊。',
    target: 1,
    unitLabel: '人',
  },
  {
    id: 'clear_chapter',
    category: 'combat',
    title: '關卡制霸',
    description: '攻陷敵方主基地並通關任一關卡。',
    target: 1,
    unitLabel: '關',
  },
  {
    id: 'reach_day_5',
    category: 'economy',
    title: '持久作戰',
    description: '秘密基地持續運作達到第 5 日。',
    target: 5,
    unitLabel: '日',
  },
  {
    id: 'accumulate_funds',
    category: 'economy',
    title: '雄厚資金',
    description: '基地累積持有資金達 10,000 萬以上。',
    target: 10000,
    unitLabel: '萬',
  },
  {
    id: 'tycoon_50000',
    category: 'economy',
    title: '秘密大亨',
    description: '基地資金同時持有達 50,000 萬以上，財雄勢大！',
    target: 50000,
    unitLabel: '萬',
  },
  {
    id: 'factory_boom_5',
    category: 'economy',
    title: '工場量產王',
    description: '地下工場累計完成 5 次生產項目，源源不絕供貨。',
    target: 5,
    unitLabel: '次',
  },
  {
    id: 'staff_recruiter_5',
    category: 'economy',
    title: '人強馬壯',
    description: '累計招募 5 名基地人員，壯大秘密基地團隊。',
    target: 5,
    unitLabel: '名',
  },
  {
    id: 'custom_hero_created',
    category: 'collection',
    title: '原創英雄',
    description: '建立屬於自己的自訂英雄並編入戰隊。',
    target: 1,
    unitLabel: '名',
  },
  {
    id: 'treasure_hunter_3',
    category: 'collection',
    title: '地底尋寶客',
    description: '開挖地底累計發現 3 次隱藏寶藏。',
    target: 3,
    unitLabel: '次',
  },
  {
    id: 'tech_pioneer_5',
    category: 'collection',
    title: '科技先驅',
    description: '累計解鎖 5 項管理科技或英雄天賦節點。',
    target: 5,
    unitLabel: '項',
  },
  {
    id: 'giant_collector_2',
    category: 'collection',
    title: '兵器收藏家',
    description: '研發並整備 2 台巨大兵器入駐格納庫。',
    target: 2,
    unitLabel: '台',
  },
];

export function createDefaultAchievementState(): AchievementSaveState {
  const progress = {} as Record<AchievementId, number>;
  for (const def of ACHIEVEMENT_DEFS) {
    progress[def.id] = def.id === 'reach_day_5' ? 1 : 0;
  }
  return {
    unlocked: {},
    progress,
  };
}

export function sanitizeAchievementState(raw: unknown): AchievementSaveState {
  const base = createDefaultAchievementState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AchievementSaveState>;
  if (obj.unlocked && typeof obj.unlocked === 'object') {
    for (const def of ACHIEVEMENT_DEFS) {
      const ts = obj.unlocked[def.id];
      if (typeof ts === 'string' && ts.length > 0) {
        base.unlocked[def.id] = ts;
      }
    }
  }
  if (obj.progress && typeof obj.progress === 'object') {
    for (const def of ACHIEVEMENT_DEFS) {
      const val = obj.progress[def.id];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        base.progress[def.id] = val;
      }
    }
  }
  return base;
}

export function loadAchievementsFromStorage(): AchievementSaveState {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return createDefaultAchievementState();
    return sanitizeAchievementState(JSON.parse(raw));
  } catch {
    return createDefaultAchievementState();
  }
}

export function saveAchievementsToStorage(state: AchievementSaveState): boolean {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
