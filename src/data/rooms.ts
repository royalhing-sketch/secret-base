/**
 * 完整房間、陷阱、地上偽裝與砲台數據表（設計文件 §5.3、§5.4、§6.1、§6.2）
 * T8 擴展全部 12 種地下房間、3 種陷阱、5 種地上設施、5 種砲台。
 */

export type Phase1RoomId =
  | 'command'
  | 'power'
  | 'research'
  | 'factory'
  | 'warehouse'
  | 'security';

export type RoomId =
  | Phase1RoomId
  | 'rest'
  | 'medical'
  | 'granary'
  | 'interrogation'
  | 'aux_power'
  | 'hangar';

export interface RoomDefinition {
  id: RoomId;
  name: string;
  width: number;
  height: number;
  cost: number; // 萬元
  buildHours: number;
  requiresPower: boolean;
  phase: 1 | 2;
  description: string;
}

export const ALL_ROOMS: Record<RoomId, RoomDefinition> = {
  command: {
    id: 'command',
    name: '司令室',
    width: 3,
    height: 1,
    cost: 100,
    buildHours: 2,
    requiresPower: false,
    phase: 1,
    description: '基地核心；被毀＝司令死＝輸；所有人員由此出發。',
  },
  power: {
    id: 'power',
    name: '動力室',
    width: 2,
    height: 1,
    cost: 100,
    buildHours: 0,
    requiresPower: false,
    phase: 1,
    description: '全基地動力；斷開即停運，研究／生產暫停。',
  },
  research: {
    id: 'research',
    name: '研究室',
    width: 2,
    height: 1,
    cost: 500,
    buildHours: 6,
    requiresPower: true,
    phase: 1,
    description: '研發單位／商品／食糧／彈藥；99 級項目要 8 博士。',
  },
  factory: {
    id: 'factory',
    name: '工場',
    width: 2,
    height: 1,
    cost: 500,
    buildHours: 6,
    requiresPower: true,
    phase: 1,
    description: '生產糧食／商品／彈藥；每間 1 名作業員。',
  },
  warehouse: {
    id: 'warehouse',
    name: '倉庫',
    width: 2,
    height: 1,
    cost: 200,
    buildHours: 2,
    requiresPower: true,
    phase: 1,
    description: '存商品／彈藥；容量按關卡 100／200／300。',
  },
  security: {
    id: 'security',
    name: '保安室',
    width: 2,
    height: 1,
    cost: 1000,
    buildHours: 8,
    requiresPower: true,
    phase: 1,
    description: '英雄／怪人駐守；敵襲迎擊；上限 8 人；兼保健功能。',
  },
  rest: {
    id: 'rest',
    name: '保養所',
    width: 2,
    height: 1,
    cost: 20000,
    buildHours: 8,
    requiresPower: true,
    phase: 2,
    description: '博士／作業員大幅降低反逆度；上限 8 人。',
  },
  medical: {
    id: 'medical',
    name: '保健室',
    width: 2,
    height: 1,
    cost: 25000,
    buildHours: 8,
    requiresPower: true,
    phase: 2,
    description: '高速回血；上限 8 人。',
  },
  granary: {
    id: 'granary',
    name: '食糧庫',
    width: 1,
    height: 1,
    cost: 200,
    buildHours: 2,
    requiresPower: true,
    phase: 2,
    description: '擴充存糧容量 100t／200t／300t。',
  },
  interrogation: {
    id: 'interrogation',
    name: '尋問室',
    width: 2,
    height: 1,
    cost: 10,
    buildHours: 0,
    requiresPower: true,
    phase: 2,
    description: '配合捕獲陷阱關押俘虜；上限 8 人。',
  },
  aux_power: {
    id: 'aux_power',
    name: '輔助動力室',
    width: 1,
    height: 1,
    cost: 100000,
    buildHours: 0,
    requiresPower: false,
    phase: 2,
    description: '每間減研究 4h、生產 2h，可疊加。',
  },
  hangar: {
    id: 'hangar',
    name: '格納庫',
    width: 2,
    height: 2,
    cost: 5000,
    buildHours: 12,
    requiresPower: true,
    phase: 2,
    description: '收納大型兵器與回血。',
  },
};

export const PHASE1_ROOMS: Record<Phase1RoomId, RoomDefinition> = {
  command: ALL_ROOMS.command,
  power: ALL_ROOMS.power,
  research: ALL_ROOMS.research,
  factory: ALL_ROOMS.factory,
  warehouse: ALL_ROOMS.warehouse,
  security: ALL_ROOMS.security,
};

// 批28：地下設施 3 級升級樹（Lv.1 → Lv.2 → Lv.3），明示升級前後產出／容量數字並實際生效
export const MAX_ROOM_LEVEL = 3;

export interface RoomLevelSpec {
  readonly level: 1 | 2 | 3;
  /** 升到此級所需資金（Lv.1 為 0） */
  readonly upgradeCost: number;
  /** 房間最大 HP 倍率 */
  readonly maxHpMult: number;
  /** 主要效果名稱（供 UI 對照顯示） */
  readonly primaryLabel: string;
  /** 主要效果數值 */
  readonly primaryValue: number;
  /** 主要效果單位 */
  readonly primaryUnit: string;
  /** 次要效果名稱 */
  readonly secondaryLabel: string;
  /** 次要效果數值 */
  readonly secondaryValue: number;
  /** 次要效果單位 */
  readonly secondaryUnit: string;
}

export interface RoomUpgradePreview {
  readonly roomType: RoomId;
  readonly roomName: string;
  readonly currentLevel: 1 | 2 | 3;
  readonly nextLevel: 2 | 3 | null;
  readonly maxLevel: number;
  readonly upgradeCost: number | null;
  readonly currentSpec: RoomLevelSpec;
  readonly nextSpec: RoomLevelSpec | null;
  readonly currentMaxHp: number;
  readonly nextMaxHp: number | null;
}

export const ROOM_UPGRADE_SPECS: Readonly<
  Record<RoomId, readonly [RoomLevelSpec, RoomLevelSpec, RoomLevelSpec]>
> = {
  command: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '指揮效率', primaryValue: 100, primaryUnit: '%', secondaryLabel: '作戰收益加成', secondaryValue: 0, secondaryUnit: '%' },
    { level: 2, upgradeCost: 800, maxHpMult: 1.5, primaryLabel: '指揮效率', primaryValue: 115, primaryUnit: '%', secondaryLabel: '作戰收益加成', secondaryValue: 10, secondaryUnit: '%' },
    { level: 3, upgradeCost: 2200, maxHpMult: 2.2, primaryLabel: '指揮效率', primaryValue: 135, primaryUnit: '%', secondaryLabel: '作戰收益加成', secondaryValue: 22, secondaryUnit: '%' },
  ],
  power: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '供電倍率', primaryValue: 100, primaryUnit: '%', secondaryLabel: '電網穩定度', secondaryValue: 100, secondaryUnit: '%' },
    { level: 2, upgradeCost: 700, maxHpMult: 1.4, primaryLabel: '供電倍率', primaryValue: 120, primaryUnit: '%', secondaryLabel: '電網穩定度', secondaryValue: 120, secondaryUnit: '%' },
    { level: 3, upgradeCost: 1800, maxHpMult: 1.9, primaryLabel: '供電倍率', primaryValue: 145, primaryUnit: '%', secondaryLabel: '電網穩定度', secondaryValue: 145, secondaryUnit: '%' },
  ],
  research: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '研究速度', primaryValue: 100, primaryUnit: '%', secondaryLabel: '研究點產出', secondaryValue: 100, secondaryUnit: '%' },
    { level: 2, upgradeCost: 1200, maxHpMult: 1.35, primaryLabel: '研究速度', primaryValue: 130, primaryUnit: '%', secondaryLabel: '研究點產出', secondaryValue: 130, secondaryUnit: '%' },
    { level: 3, upgradeCost: 3000, maxHpMult: 1.75, primaryLabel: '研究速度', primaryValue: 165, primaryUnit: '%', secondaryLabel: '研究點產出', secondaryValue: 165, secondaryUnit: '%' },
  ],
  factory: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '生產速度', primaryValue: 100, primaryUnit: '%', secondaryLabel: '單批產出量', secondaryValue: 100, secondaryUnit: '%' },
    { level: 2, upgradeCost: 1200, maxHpMult: 1.35, primaryLabel: '生產速度', primaryValue: 130, primaryUnit: '%', secondaryLabel: '單批產出量', secondaryValue: 125, secondaryUnit: '%' },
    { level: 3, upgradeCost: 3000, maxHpMult: 1.75, primaryLabel: '生產速度', primaryValue: 165, primaryUnit: '%', secondaryLabel: '單批產出量', secondaryValue: 155, secondaryUnit: '%' },
  ],
  warehouse: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '儲物容量', primaryValue: 100, primaryUnit: '格', secondaryLabel: '商品銷量加成', secondaryValue: 0, secondaryUnit: '%' },
    { level: 2, upgradeCost: 600, maxHpMult: 1.35, primaryLabel: '儲物容量', primaryValue: 180, primaryUnit: '格', secondaryLabel: '商品銷量加成', secondaryValue: 15, secondaryUnit: '%' },
    { level: 3, upgradeCost: 1500, maxHpMult: 1.75, primaryLabel: '儲物容量', primaryValue: 300, primaryUnit: '格', secondaryLabel: '商品銷量加成', secondaryValue: 30, secondaryUnit: '%' },
  ],
  security: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '駐守上限', primaryValue: 8, primaryUnit: '人', secondaryLabel: '防禦迎擊加成', secondaryValue: 0, secondaryUnit: '%' },
    { level: 2, upgradeCost: 1500, maxHpMult: 1.4, primaryLabel: '駐守上限', primaryValue: 12, primaryUnit: '人', secondaryLabel: '防禦迎擊加成', secondaryValue: 15, secondaryUnit: '%' },
    { level: 3, upgradeCost: 3500, maxHpMult: 1.85, primaryLabel: '駐守上限', primaryValue: 16, primaryUnit: '人', secondaryLabel: '防禦迎擊加成', secondaryValue: 30, secondaryUnit: '%' },
  ],
  rest: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '每日降反逆', primaryValue: 5, primaryUnit: '點/日', secondaryLabel: '休養容量', secondaryValue: 8, secondaryUnit: '人' },
    { level: 2, upgradeCost: 3500, maxHpMult: 1.35, primaryLabel: '每日降反逆', primaryValue: 8, primaryUnit: '點/日', secondaryLabel: '休養容量', secondaryValue: 12, secondaryUnit: '人' },
    { level: 3, upgradeCost: 8000, maxHpMult: 1.75, primaryLabel: '每日降反逆', primaryValue: 12, primaryUnit: '點/日', secondaryLabel: '休養容量', secondaryValue: 16, secondaryUnit: '人' },
  ],
  medical: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '治療速度', primaryValue: 2.5, primaryUnit: 'HP/h', secondaryLabel: '日結回血', secondaryValue: 18, secondaryUnit: 'HP/日' },
    { level: 2, upgradeCost: 4000, maxHpMult: 1.35, primaryLabel: '治療速度', primaryValue: 4.0, primaryUnit: 'HP/h', secondaryLabel: '日結回血', secondaryValue: 28, secondaryUnit: 'HP/日' },
    { level: 3, upgradeCost: 9000, maxHpMult: 1.75, primaryLabel: '治療速度', primaryValue: 6.0, primaryUnit: 'HP/h', secondaryLabel: '日結回血', secondaryValue: 42, secondaryUnit: 'HP/日' },
  ],
  granary: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '儲糧收成加成', primaryValue: 25, primaryUnit: '%', secondaryLabel: '每日省糧', secondaryValue: 15, secondaryUnit: '%' },
    { level: 2, upgradeCost: 700, maxHpMult: 1.35, primaryLabel: '儲糧收成加成', primaryValue: 45, primaryUnit: '%', secondaryLabel: '每日省糧', secondaryValue: 22, secondaryUnit: '%' },
    { level: 3, upgradeCost: 1800, maxHpMult: 1.75, primaryLabel: '儲糧收成加成', primaryValue: 70, primaryUnit: '%', secondaryLabel: '每日省糧', secondaryValue: 30, secondaryUnit: '%' },
  ],
  interrogation: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '關押容量', primaryValue: 8, primaryUnit: '人', secondaryLabel: '情報效率', secondaryValue: 100, secondaryUnit: '%' },
    { level: 2, upgradeCost: 600, maxHpMult: 1.35, primaryLabel: '關押容量', primaryValue: 12, primaryUnit: '人', secondaryLabel: '情報效率', secondaryValue: 135, secondaryUnit: '%' },
    { level: 3, upgradeCost: 1600, maxHpMult: 1.75, primaryLabel: '關押容量', primaryValue: 16, primaryUnit: '人', secondaryLabel: '情報效率', secondaryValue: 175, secondaryUnit: '%' },
  ],
  aux_power: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '研究減時', primaryValue: 4, primaryUnit: 'h', secondaryLabel: '生產減時', secondaryValue: 2, secondaryUnit: 'h' },
    { level: 2, upgradeCost: 6000, maxHpMult: 1.4, primaryLabel: '研究減時', primaryValue: 6, primaryUnit: 'h', secondaryLabel: '生產減時', secondaryValue: 3, secondaryUnit: 'h' },
    { level: 3, upgradeCost: 14000, maxHpMult: 1.85, primaryLabel: '研究減時', primaryValue: 8, primaryUnit: 'h', secondaryLabel: '生產減時', secondaryValue: 4, secondaryUnit: 'h' },
  ],
  hangar: [
    { level: 1, upgradeCost: 0, maxHpMult: 1.0, primaryLabel: '巨機整修效率', primaryValue: 100, primaryUnit: '%', secondaryLabel: '格納防禦耐久', secondaryValue: 100, secondaryUnit: 'HP' },
    { level: 2, upgradeCost: 2500, maxHpMult: 1.5, primaryLabel: '巨機整修效率', primaryValue: 140, primaryUnit: '%', secondaryLabel: '格納防禦耐久', secondaryValue: 150, secondaryUnit: 'HP' },
    { level: 3, upgradeCost: 6000, maxHpMult: 2.1, primaryLabel: '巨機整修效率', primaryValue: 185, primaryUnit: '%', secondaryLabel: '格納防禦耐久', secondaryValue: 210, secondaryUnit: 'HP' },
  ],
};

export function clampRoomLevel(level: number | undefined): 1 | 2 | 3 {
  if (typeof level !== 'number' || Number.isNaN(level)) return 1;
  if (level >= 3) return 3;
  if (level >= 2) return 2;
  return 1;
}

export function getRoomLevelSpec(type: RoomId, level?: number): RoomLevelSpec {
  const lv = clampRoomLevel(level);
  return ROOM_UPGRADE_SPECS[type][lv - 1]!;
}

export function getRoomUpgradeCost(type: RoomId, currentLevel?: number): number | null {
  const lv = clampRoomLevel(currentLevel);
  if (lv === 3) return null;
  return ROOM_UPGRADE_SPECS[type][lv].upgradeCost;
}

export function getRoomUpgradePreview(type: RoomId, currentLevel?: number): RoomUpgradePreview {
  const lv = clampRoomLevel(currentLevel);
  const currentSpec = getRoomLevelSpec(type, lv);
  const nextLevel = lv < MAX_ROOM_LEVEL ? ((lv + 1) as 2 | 3) : null;
  const nextSpec = nextLevel ? getRoomLevelSpec(type, nextLevel) : null;
  return {
    roomType: type,
    roomName: ALL_ROOMS[type].name,
    currentLevel: lv,
    nextLevel,
    maxLevel: MAX_ROOM_LEVEL,
    upgradeCost: nextSpec ? nextSpec.upgradeCost : null,
    currentSpec,
    nextSpec,
    currentMaxHp: Math.round(100 * currentSpec.maxHpMult),
    nextMaxHp: nextSpec ? Math.round(100 * nextSpec.maxHpMult) : null,
  };
}

// §5.4 陷阱（上限合計 20；支援消耗次數、補裝／修復與 3 階升級）
export type TrapId = 'damage_trap' | 'capture_trap' | 'instakill_trap';

export const MAX_TRAP_LEVEL = 3;

export interface TrapDefinition {
  id: TrapId;
  name: string;
  cost: number;
  width: number;
  affectsMidBoss: boolean;
  description: string;
  baseCharges: number;
  chargesPerLevel: number;
  rearmCostBase: number;
  upgradeCosts: readonly [number, number];
  baseDamage: number;
  damagePerLevel: number;
  baseTriggerChance: number;
  triggerChancePerLevel: number;
  cooldownMs: number;
}

export const TRAP_DEFS: Record<TrapId, TrapDefinition> = {
  damage_trap: {
    id: 'damage_trap',
    name: '傷害陷阱',
    cost: 3000,
    width: 1,
    affectsMidBoss: true,
    description: '經過的敵人扣血；觸發消耗次數，可補裝與升級強化威力。',
    baseCharges: 3,
    chargesPerLevel: 1,
    rearmCostBase: 600,
    upgradeCosts: [1500, 3000],
    baseDamage: 48,
    damagePerLevel: 26,
    baseTriggerChance: 1.0,
    triggerChancePerLevel: 0,
    cooldownMs: 1350,
  },
  capture_trap: {
    id: 'capture_trap',
    name: '捕獲陷阱',
    cost: 1500,
    width: 1,
    affectsMidBoss: false,
    description: '高機率生擒入侵者送往尋問室；升級提升捕獲率與次數。',
    baseCharges: 2,
    chargesPerLevel: 1,
    rearmCostBase: 400,
    upgradeCosts: [900, 1800],
    baseDamage: 18,
    damagePerLevel: 8,
    baseTriggerChance: 0.65,
    triggerChancePerLevel: 0.12,
    cooldownMs: 1500,
  },
  instakill_trap: {
    id: 'instakill_trap',
    name: '即死陷阱',
    cost: 1000,
    width: 2,
    affectsMidBoss: false,
    description: '機率瞬間殲滅入侵者（未觸發亦造成傷害）；升級提升發動率。',
    baseCharges: 2,
    chargesPerLevel: 1,
    rearmCostBase: 300,
    upgradeCosts: [800, 1600],
    baseDamage: 32,
    damagePerLevel: 16,
    baseTriggerChance: 0.35,
    triggerChancePerLevel: 0.15,
    cooldownMs: 1500,
  },
};

export function clampTrapLevel(level: number | undefined): number {
  if (typeof level !== 'number' || Number.isNaN(level)) return 1;
  return Math.max(1, Math.min(MAX_TRAP_LEVEL, Math.floor(level)));
}

export function getTrapMaxCharges(type: TrapId, level = 1): number {
  const def = TRAP_DEFS[type];
  const lv = clampTrapLevel(level);
  return def.baseCharges + (lv - 1) * def.chargesPerLevel;
}

export function getTrapDamage(type: TrapId, level = 1): number {
  const def = TRAP_DEFS[type];
  const lv = clampTrapLevel(level);
  return def.baseDamage + (lv - 1) * def.damagePerLevel;
}

export function getTrapTriggerChance(type: TrapId, level = 1): number {
  const def = TRAP_DEFS[type];
  const lv = clampTrapLevel(level);
  return Math.min(0.95, def.baseTriggerChance + (lv - 1) * def.triggerChancePerLevel);
}

export function getTrapRearmCost(type: TrapId, level = 1): number {
  const def = TRAP_DEFS[type];
  const lv = clampTrapLevel(level);
  return Math.round(def.rearmCostBase * (1 + (lv - 1) * 0.25));
}

export function getTrapUpgradeCost(type: TrapId, level = 1): number | null {
  const lv = clampTrapLevel(level);
  if (lv >= MAX_TRAP_LEVEL) return null;
  return TRAP_DEFS[type].upgradeCosts[lv - 1] ?? null;
}

// §6.1 地上偽裝設施（上限 10）
export type SurfaceFacilityId =
  | 'dept_store'
  | 'farm'
  | 'hospital'
  | 'broadcast'
  | 'onsen'
  | 'hotel';

export interface SurfaceFacilityDef {
  id: SurfaceFacilityId;
  name: string;
  cost: number;
  buildHours: number;
  minMission: number;
  dailyIncome: number;
  description: string;
}

export const SURFACE_FACILITIES: Record<SurfaceFacilityId, SurfaceFacilityDef> = {
  dept_store: {
    id: 'dept_store',
    name: '百貨店',
    cost: 500,
    buildHours: 12,
    minMission: 1,
    dailyIncome: 450,
    description: '售賣商品賺錢；配合放送局廣告銷量上升。',
  },
  farm: {
    id: 'farm',
    name: '農田',
    cost: 1000,
    buildHours: 12,
    minMission: 1,
    dailyIncome: 0,
    description: '每 5 日供糧 500t。',
  },
  hospital: {
    id: 'hospital',
    name: '醫院',
    cost: 25000,
    buildHours: 16,
    minMission: 1,
    dailyIncome: 1200,
    description: '配置博士睇症賺錢；可觸發醫院特殊事件。',
  },
  broadcast: {
    id: 'broadcast',
    name: '放送局',
    cost: 25000,
    buildHours: 16,
    minMission: 1,
    dailyIncome: 900,
    description: '通訊員主持賺錢；令百貨店銷量 +50%。',
  },
  onsen: {
    id: 'onsen',
    name: '溫泉',
    cost: 100000,
    buildHours: 20,
    minMission: 3,
    dailyIncome: 3500,
    description: '第三關起解鎖；高收益地上設施（右區）。',
  },
  hotel: {
    id: 'hotel',
    name: '旅館',
    cost: 600,
    buildHours: 12,
    minMission: 1,
    dailyIncome: 500,
    description: '接待旅客掩護基地運作；穩定收益並帶動商品銷量（右區）。',
  },
};

// §6.2 砲台（上限 10）
export type TurretId = 'machine_gun' | 'laser' | 'missile' | 'drill_bomb' | 'shield';

export interface TurretDefinition {
  id: TurretId;
  name: string;
  cost: number;
  range: number;
  ammoPerShot: number;
  powerRating: number;
  description: string;
}

export const TURRET_DEFS: Record<TurretId, TurretDefinition> = {
  machine_gun: {
    id: 'machine_gun',
    name: '機槍塔',
    cost: 800,
    range: 2,
    ammoPerShot: 1,
    powerRating: 1,
    description: '射程 2 格；小型遠程高命中。',
  },
  laser: {
    id: 'laser',
    name: '鐳射槍塔',
    cost: 2500,
    range: 3,
    ammoPerShot: 1,
    powerRating: 2,
    description: '射程 3 格；大型遠程，對巨大兵器造成硬直。',
  },
  missile: {
    id: 'missile',
    name: '導彈塔',
    cost: 6000,
    range: 4,
    ammoPerShot: 1,
    powerRating: 3,
    description: '射程 4 格；可由司令室轟炸敵方地上建築。',
  },
  drill_bomb: {
    id: 'drill_bomb',
    name: '鑽地彈塔',
    cost: 15000,
    range: 99,
    ammoPerShot: 1,
    powerRating: 5,
    description: '超遠程轟炸敵方基地核心，重創敵方防線。',
  },
  shield: {
    id: 'shield',
    name: '防護場',
    cost: 4000,
    range: 1,
    ammoPerShot: 0,
    powerRating: 2,
    description: '保護相鄰建築只受 1% 傷害（對巨大單位無效）。',
  },
};
