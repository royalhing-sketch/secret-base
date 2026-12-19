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
    maxHp: 510,
    atk: 108,
    def: 60,
    special: 180,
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
];
