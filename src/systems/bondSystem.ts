import type { FactionId } from '../data/goods';
import type { RoomId } from '../data/rooms';
import type { PersonnelInstance } from './personnelSystem';
import type { RoomInstance } from './roomSystem';
import type { HiringRoleId } from './staffHiring';

/**
 * 批 19：英雄／員工羈絆系統（Bond System）
 * - 8 組羈絆（4 組英雄同場出戰羈絆 ＋ 4 組員工同房工作羈絆），支援正義方與惡方陣營
 * - 羈絆等級 Lv.0–Lv.5，隨共同出戰次數或同房工作日數提升
 * - 提供明確戰鬥與基地加成（攻擊%、防禦、每日士氣、研究／工場／動力／醫療效率%）
 * - 存檔完全向後兼容（SaveDataV1 optional bonds 欄位，缺少時安全預設為 0）
 */

export type BondCategory = 'hero_battle' | 'staff_room';

export const BOND_MAX_LEVEL = 5;
/** 升級門檻（累積共同出戰次數／共同工作日數）：Lv.1=1, Lv.2=3, Lv.3=6, Lv.4=10, Lv.5=15 */
export const BOND_LEVEL_THRESHOLDS: readonly number[] = [0, 1, 3, 6, 10, 15];

export const BOND_LEVEL_TITLES: readonly string[] = [
  '未建立',
  '初見默契',
  '拍檔無間',
  '心有靈犀',
  '生死與共',
  '最強羈絆',
];

export interface BondBonusValues {
  /** 英雄出戰攻擊倍率加成（例如 0.05 = +5%） */
  atkPct: number;
  /** 英雄出戰防禦力固定加成 */
  defFlat: number;
  /** 基地每日士氣加成 */
  moraleDaily: number;
  /** 研究室效率加成（例如 0.06 = +6%） */
  researchEffBonus: number;
  /** 工場與動力室效率加成 */
  factoryEffBonus: number;
  /** 保健室醫療效率加成 */
  medicalEffBonus: number;
}

export interface BondDefinition {
  id: string;
  category: BondCategory;
  nameByFaction: Record<FactionId, string>;
  membersDescByFaction: Record<FactionId, string>;
  conditionDesc: string;
  /** 英雄出戰羈絆：指定英雄 ID 清單 */
  heroIdsByFaction?: Record<FactionId, readonly string[]>;
  /** 至少幾名指定英雄同場出戰即可觸發（預設為全部） */
  minHeroesTogether?: number;
  /** 員工同房工作羈絆：運作中房間類型（任一即可） */
  requiredRoomTypes?: readonly RoomId[];
  /** 員工同房工作羈絆：需在職嘅固定幹部 ID（可選） */
  requiredUnitIdsByFaction?: Record<FactionId, readonly string[]>;
  /** 員工同房工作羈絆：需同時聘有嘅職種（全數 >=1） */
  requiredHiringRolesAll?: readonly HiringRoleId[];
  /** 員工同房工作羈絆：需至少聘有其中一類職種 >=1 */
  requiredHiringRolesAny?: readonly HiringRoleId[];
  /** Lv.1–Lv.5 對應加成（索引 0 為 Lv.1） */
  bonusesByLevel: readonly [
    BondBonusValues,
    BondBonusValues,
    BondBonusValues,
    BondBonusValues,
    BondBonusValues,
  ];
}

const ZERO_BONUS: BondBonusValues = {
  atkPct: 0,
  defFlat: 0,
  moraleDaily: 0,
  researchEffBonus: 0,
  factoryEffBonus: 0,
  medicalEffBonus: 0,
};

function makeBonus(partial: Partial<BondBonusValues>): BondBonusValues {
  return { ...ZERO_BONUS, ...partial };
}

export const BOND_DEFINITIONS: readonly BondDefinition[] = [
  // ==================== 英雄同場出戰羈絆（4 組） ====================
  {
    id: 'bond_twin_vanguard',
    category: 'hero_battle',
    nameByFaction: {
      justice: '蒼炎雙星',
      evil: '毒淵雙煞',
    },
    membersDescByFaction: {
      justice: '蒼穹騎士・零 ＋ 赤炎拳師・烈',
      evil: '毒蠍怪人・煞 ＋ 深淵影魔・溟',
    },
    conditionDesc: '兩位英雄同場出戰即可累積羈絆',
    heroIdsByFaction: {
      justice: ['hero_zero', 'hero_retsu'],
      evil: ['evil_scorp', 'evil_abyss'],
    },
    bonusesByLevel: [
      makeBonus({ atkPct: 0.05 }),
      makeBonus({ atkPct: 0.1 }),
      makeBonus({ atkPct: 0.15 }),
      makeBonus({ atkPct: 0.2 }),
      makeBonus({ atkPct: 0.25 }),
    ],
  },
  {
    id: 'bond_iron_wall',
    category: 'hero_battle',
    nameByFaction: {
      justice: '海嶽鐵壁',
      evil: '雷霜魔壁',
    },
    membersDescByFaction: {
      justice: '銀翼衛士・凪 ＋ 大地鐵衛・岳',
      evil: '雷霆蟲將・電 ＋ 寒鐵魔人・霜',
    },
    conditionDesc: '兩位英雄同場出戰即可累積羈絆',
    heroIdsByFaction: {
      justice: ['hero_nagi', 'hero_gaia'],
      evil: ['evil_volt', 'evil_frost'],
    },
    bonusesByLevel: [
      makeBonus({ defFlat: 4 }),
      makeBonus({ defFlat: 8 }),
      makeBonus({ defFlat: 12 }),
      makeBonus({ defFlat: 16 }),
      makeBonus({ defFlat: 22 }),
    ],
  },
  {
    id: 'bond_wind_flame',
    category: 'hero_battle',
    nameByFaction: {
      justice: '疾風烈火',
      evil: '煉獄疾雷',
    },
    membersDescByFaction: {
      justice: '赤炎拳師・烈 ＋ 疾風遊俠・隼',
      evil: '熔岩鬼將・燼 ＋ 雷霆蟲將・電',
    },
    conditionDesc: '兩位英雄同場出戰即可累積羈絆',
    heroIdsByFaction: {
      justice: ['hero_retsu', 'hero_hayabusa'],
      evil: ['evil_lava', 'evil_volt'],
    },
    bonusesByLevel: [
      makeBonus({ atkPct: 0.03, defFlat: 2 }),
      makeBonus({ atkPct: 0.06, defFlat: 4 }),
      makeBonus({ atkPct: 0.09, defFlat: 6 }),
      makeBonus({ atkPct: 0.12, defFlat: 9 }),
      makeBonus({ atkPct: 0.15, defFlat: 12 }),
    ],
  },
  {
    id: 'bond_five_stars',
    category: 'hero_battle',
    nameByFaction: {
      justice: '五色連心',
      evil: '五災同盟',
    },
    membersDescByFaction: {
      justice: '主力五英雄（零／烈／隼／凪／岳）至少 3 人同場',
      evil: '主力五怪人（煞／溟／燼／電／霜）至少 3 人同場',
    },
    conditionDesc: '主力五人之中至少 3 人同場出戰',
    heroIdsByFaction: {
      justice: ['hero_zero', 'hero_retsu', 'hero_hayabusa', 'hero_nagi', 'hero_gaia'],
      evil: ['evil_scorp', 'evil_abyss', 'evil_lava', 'evil_volt', 'evil_frost'],
    },
    minHeroesTogether: 3,
    bonusesByLevel: [
      makeBonus({ atkPct: 0.04, moraleDaily: 1 }),
      makeBonus({ atkPct: 0.08, moraleDaily: 2 }),
      makeBonus({ atkPct: 0.12, moraleDaily: 3 }),
      makeBonus({ atkPct: 0.16, moraleDaily: 4 }),
      makeBonus({ atkPct: 0.2, moraleDaily: 5 }),
    ],
  },

  // ==================== 員工同房工作羈絆（4 組） ====================
  {
    id: 'bond_command_guard',
    category: 'staff_room',
    nameByFaction: {
      justice: '司令室鐵三角',
      evil: '霸權戒備班',
    },
    membersDescByFaction: {
      justice: '司令・雷歐 ＋ 通訊員・小嵐 ＋ 文職＆士兵',
      evil: '總統・血曜 ＋ 暗黑通訊官 ＋ 文職＆士兵',
    },
    conditionDesc: '司令室或保安室運作中，且聘有文職及士兵同房值勤',
    requiredRoomTypes: ['command', 'security'],
    requiredHiringRolesAll: ['clerk', 'soldier'],
    bonusesByLevel: [
      makeBonus({ moraleDaily: 1, defFlat: 2 }),
      makeBonus({ moraleDaily: 2, defFlat: 4 }),
      makeBonus({ moraleDaily: 3, defFlat: 6 }),
      makeBonus({ moraleDaily: 4, defFlat: 8 }),
      makeBonus({ moraleDaily: 5, defFlat: 10 }),
    ],
  },
  {
    id: 'bond_lab_mentors',
    category: 'staff_room',
    nameByFaction: {
      justice: '研發師徒檔',
      evil: '瘋狂實驗室',
    },
    membersDescByFaction: {
      justice: '林教授 ＋ 陳助手 ＋ 工程師／文職',
      evil: '黑澤瘋狂教授 ＋ 影山助手 ＋ 工程師／文職',
    },
    conditionDesc: '研究室運作中，博士在職並有工程師或文職同房協作',
    requiredRoomTypes: ['research'],
    requiredUnitIdsByFaction: {
      justice: ['doc_lam', 'doc_chan'],
      evil: ['doc_evil_1', 'doc_evil_2'],
    },
    requiredHiringRolesAny: ['engineer', 'clerk'],
    bonusesByLevel: [
      makeBonus({ researchEffBonus: 0.06 }),
      makeBonus({ researchEffBonus: 0.12 }),
      makeBonus({ researchEffBonus: 0.18 }),
      makeBonus({ researchEffBonus: 0.24 }),
      makeBonus({ researchEffBonus: 0.3 }),
    ],
  },
  {
    id: 'bond_factory_crew',
    category: 'staff_room',
    nameByFaction: {
      justice: '工場兄弟幫',
      evil: '暗黑工兵團',
    },
    membersDescByFaction: {
      justice: '作業員・阿強 ＋ 作業員・阿輝 ＋ 工程師',
      evil: '暗黑工兵・甲 ＋ 暗黑工兵・乙 ＋ 工程師',
    },
    conditionDesc: '工場或動力室運作中，作業員在職並有工程師同房協作',
    requiredRoomTypes: ['factory', 'power'],
    requiredUnitIdsByFaction: {
      justice: ['worker_keung', 'worker_fai'],
      evil: ['worker_evil_1', 'worker_evil_2'],
    },
    requiredHiringRolesAll: ['engineer'],
    bonusesByLevel: [
      makeBonus({ factoryEffBonus: 0.05 }),
      makeBonus({ factoryEffBonus: 0.1 }),
      makeBonus({ factoryEffBonus: 0.15 }),
      makeBonus({ factoryEffBonus: 0.2 }),
      makeBonus({ factoryEffBonus: 0.25 }),
    ],
  },
  {
    id: 'bond_care_team',
    category: 'staff_room',
    nameByFaction: {
      justice: '後勤暖心組',
      evil: '地下補給班',
    },
    membersDescByFaction: {
      justice: '醫護／廚師／清潔 後勤同房照料',
      evil: '醫護／廚師／清潔 後勤同房補給',
    },
    conditionDesc: '保健室／保養所／食糧庫運作中，並聘有醫護、廚師或清潔',
    requiredRoomTypes: ['medical', 'rest', 'granary'],
    requiredHiringRolesAny: ['medic', 'cook', 'janitor'],
    bonusesByLevel: [
      makeBonus({ moraleDaily: 2, medicalEffBonus: 0.05 }),
      makeBonus({ moraleDaily: 4, medicalEffBonus: 0.1 }),
      makeBonus({ moraleDaily: 6, medicalEffBonus: 0.15 }),
      makeBonus({ moraleDaily: 8, medicalEffBonus: 0.2 }),
      makeBonus({ moraleDaily: 10, medicalEffBonus: 0.25 }),
    ],
  },
];

export interface BondSaveState {
  /** 每組羈絆累積共同出戰次數／工作日數 */
  points: Record<string, number>;
}

export interface BondHudItem {
  id: string;
  category: BondCategory;
  categoryLabel: string;
  name: string;
  membersDesc: string;
  conditionDesc: string;
  points: number;
  level: number;
  maxLevel: number;
  levelTitle: string;
  nextThreshold: number | null;
  progressPct: number;
  isConditionActive: boolean;
  unitLabel: '次' | '日';
  bonusText: string;
  nextBonusText: string | null;
}

export interface BondHudSnapshot {
  activeBondCount: number;
  unlockedBondCount: number;
  totalLevels: number;
  maxTotalLevels: number;
  aggregated: BondBonusValues;
  summaryText: string;
  items: BondHudItem[];
}

export function getBondLevelFromPoints(points: number): number {
  const safe = Math.max(0, Math.floor(Number.isFinite(points) ? points : 0));
  let lvl = 0;
  for (let i = 1; i < BOND_LEVEL_THRESHOLDS.length; i += 1) {
    if (safe >= BOND_LEVEL_THRESHOLDS[i]!) {
      lvl = i;
    }
  }
  return Math.min(BOND_MAX_LEVEL, lvl);
}

export function formatBondBonus(b: BondBonusValues): string {
  const parts: string[] = [];
  if (b.atkPct > 0) parts.push(`攻+${Math.round(b.atkPct * 100)}%`);
  if (b.defFlat > 0) parts.push(`防+${b.defFlat}`);
  if (b.moraleDaily > 0) parts.push(`士氣+${b.moraleDaily}/日`);
  if (b.researchEffBonus > 0) parts.push(`研究+${Math.round(b.researchEffBonus * 100)}%`);
  if (b.factoryEffBonus > 0) parts.push(`工電+${Math.round(b.factoryEffBonus * 100)}%`);
  if (b.medicalEffBonus > 0) parts.push(`醫療+${Math.round(b.medicalEffBonus * 100)}%`);
  return parts.length > 0 ? parts.join('・') : '未啟動';
}

export class BondSystem {
  public faction: FactionId;
  private points: Record<string, number> = {};

  constructor(faction: FactionId = 'justice') {
    this.faction = faction;
    this.reset(faction);
  }

  public reset(faction: FactionId): void {
    this.faction = faction;
    this.points = {};
    for (const def of BOND_DEFINITIONS) {
      this.points[def.id] = 0;
    }
  }

  public toSaveState(): BondSaveState {
    const copy: Record<string, number> = {};
    for (const def of BOND_DEFINITIONS) {
      copy[def.id] = this.points[def.id] ?? 0;
    }
    return { points: copy };
  }

  public loadFromSaveState(save: BondSaveState | undefined, faction: FactionId): void {
    this.reset(faction);
    if (!save || typeof save !== 'object' || !save.points || typeof save.points !== 'object') {
      return;
    }
    for (const def of BOND_DEFINITIONS) {
      const raw = save.points[def.id];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
        this.points[def.id] = Math.min(9999, Math.floor(raw));
      }
    }
  }

  public getPoints(bondId: string): number {
    return this.points[bondId] ?? 0;
  }

  public getLevel(bondId: string): number {
    return getBondLevelFromPoints(this.getPoints(bondId));
  }

  private isHeroBondTriggeredByIds(def: BondDefinition, unitIdSet: ReadonlySet<string>): boolean {
    const list = def.heroIdsByFaction?.[this.faction];
    if (!list || list.length === 0) return false;
    const minReq = def.minHeroesTogether ?? list.length;
    let present = 0;
    for (const id of list) {
      if (unitIdSet.has(id)) present += 1;
    }
    return present >= minReq;
  }

  private isStaffBondActive(
    def: BondDefinition,
    rooms: readonly RoomInstance[],
    activeRoster: readonly PersonnelInstance[],
    hiredCounts: Readonly<Record<HiringRoleId, number>>
  ): boolean {
    if (def.requiredRoomTypes && def.requiredRoomTypes.length > 0) {
      const hasRoom = rooms.some(
        (r) => r.status === 'operational' && def.requiredRoomTypes!.includes(r.type)
      );
      if (!hasRoom) return false;
    }

    const reqUnits = def.requiredUnitIdsByFaction?.[this.faction];
    if (reqUnits && reqUnits.length > 0) {
      const activeIds = new Set(activeRoster.filter((u) => u.active).map((u) => u.id));
      // 只要至少 1 位對應幹部仍在職（避免單人離職令整條羈絆永遠鎖死），若全員仍在職照常運作
      const aliveCount = reqUnits.filter((id) => activeIds.has(id)).length;
      if (aliveCount === 0) return false;
    }

    if (def.requiredHiringRolesAll && def.requiredHiringRolesAll.length > 0) {
      for (const role of def.requiredHiringRolesAll) {
        if ((hiredCounts[role] ?? 0) <= 0) return false;
      }
    }

    if (def.requiredHiringRolesAny && def.requiredHiringRolesAny.length > 0) {
      const hasAny = def.requiredHiringRolesAny.some((role) => (hiredCounts[role] ?? 0) > 0);
      if (!hasAny) return false;
    }

    return true;
  }

  /**
   * 英雄共同出戰後呼叫：凡符合條件之英雄羈絆 +1，並回傳升級訊息
   */
  public recordBattleTogether(deployedHeroIds: readonly string[]): string[] {
    const idSet = new Set(deployedHeroIds);
    const logs: string[] = [];
    for (const def of BOND_DEFINITIONS) {
      if (def.category !== 'hero_battle') continue;
      if (!this.isHeroBondTriggeredByIds(def, idSet)) continue;
      const beforeLvl = this.getLevel(def.id);
      this.points[def.id] = (this.points[def.id] ?? 0) + 1;
      const afterLvl = this.getLevel(def.id);
      if (afterLvl > beforeLvl) {
        const bonusStr = formatBondBonus(def.bonusesByLevel[afterLvl - 1]!);
        logs.push(
          `🤝 羈絆升級！【${def.nameByFaction[this.faction]}】升至 Lv.${afterLvl}（${BOND_LEVEL_TITLES[afterLvl]}）→ ${bonusStr}`
        );
      }
    }
    return logs;
  }

  /**
   * 每日日結呼叫：凡符合同房工作條件之員工羈絆 +1 日，並回傳升級訊息
   */
  public onNewDay(
    rooms: readonly RoomInstance[],
    activeRoster: readonly PersonnelInstance[],
    hiredCounts: Readonly<Record<HiringRoleId, number>>
  ): string[] {
    const logs: string[] = [];
    for (const def of BOND_DEFINITIONS) {
      if (def.category !== 'staff_room') continue;
      if (!this.isStaffBondActive(def, rooms, activeRoster, hiredCounts)) continue;
      const beforeLvl = this.getLevel(def.id);
      this.points[def.id] = (this.points[def.id] ?? 0) + 1;
      const afterLvl = this.getLevel(def.id);
      if (afterLvl > beforeLvl) {
        const bonusStr = formatBondBonus(def.bonusesByLevel[afterLvl - 1]!);
        logs.push(
          `🤝 同房羈絆升級！【${def.nameByFaction[this.faction]}】升至 Lv.${afterLvl}（${BOND_LEVEL_TITLES[afterLvl]}）→ ${bonusStr}`
        );
      }
    }
    return logs;
  }

  /**
   * 計算當前基地與戰鬥生效嘅總羈絆加成：
   * - 英雄羈絆：當該組條件由目前小隊（或出戰名單）滿足且 Lv >= 1 時生效
   * - 員工羈絆：當該組同房條件目前滿足且 Lv >= 1 時生效
   */
  public getActiveBonuses(
    squadHeroIds: readonly string[],
    rooms: readonly RoomInstance[],
    activeRoster: readonly PersonnelInstance[],
    hiredCounts: Readonly<Record<HiringRoleId, number>>
  ): BondBonusValues {
    const squadSet = new Set(squadHeroIds);
    const total: BondBonusValues = { ...ZERO_BONUS };

    for (const def of BOND_DEFINITIONS) {
      const lvl = this.getLevel(def.id);
      if (lvl <= 0) continue;
      const active =
        def.category === 'hero_battle'
          ? this.isHeroBondTriggeredByIds(def, squadSet)
          : this.isStaffBondActive(def, rooms, activeRoster, hiredCounts);
      if (!active) continue;

      const b = def.bonusesByLevel[lvl - 1]!;
      total.atkPct += b.atkPct;
      total.defFlat += b.defFlat;
      total.moraleDaily += b.moraleDaily;
      total.researchEffBonus += b.researchEffBonus;
      total.factoryEffBonus += b.factoryEffBonus;
      total.medicalEffBonus += b.medicalEffBonus;
    }

    total.atkPct = Math.round(total.atkPct * 1000) / 1000;
    total.researchEffBonus = Math.round(total.researchEffBonus * 1000) / 1000;
    total.factoryEffBonus = Math.round(total.factoryEffBonus * 1000) / 1000;
    total.medicalEffBonus = Math.round(total.medicalEffBonus * 1000) / 1000;
    return total;
  }

  public getHudSnapshot(
    squadHeroIds: readonly string[],
    rooms: readonly RoomInstance[],
    activeRoster: readonly PersonnelInstance[],
    hiredCounts: Readonly<Record<HiringRoleId, number>>
  ): BondHudSnapshot {
    const squadSet = new Set(squadHeroIds);
    const aggregated = this.getActiveBonuses(squadHeroIds, rooms, activeRoster, hiredCounts);
    let activeBondCount = 0;
    let unlockedBondCount = 0;
    let totalLevels = 0;

    const items: BondHudItem[] = BOND_DEFINITIONS.map((def) => {
      const pts = this.getPoints(def.id);
      const lvl = getBondLevelFromPoints(pts);
      const isConditionActive =
        def.category === 'hero_battle'
          ? this.isHeroBondTriggeredByIds(def, squadSet)
          : this.isStaffBondActive(def, rooms, activeRoster, hiredCounts);

      if (lvl > 0) unlockedBondCount += 1;
      if (lvl > 0 && isConditionActive) activeBondCount += 1;
      totalLevels += lvl;

      const curFloor = BOND_LEVEL_THRESHOLDS[lvl] ?? 0;
      const nextThreshold = lvl < BOND_MAX_LEVEL ? BOND_LEVEL_THRESHOLDS[lvl + 1]! : null;
      const progressPct =
        nextThreshold === null
          ? 1
          : Math.max(0, Math.min(1, (pts - curFloor) / Math.max(1, nextThreshold - curFloor)));

      const bonusText =
        lvl > 0 ? formatBondBonus(def.bonusesByLevel[lvl - 1]!) : '未達 Lv.1（待累積）';
      const nextBonusText =
        lvl < BOND_MAX_LEVEL ? formatBondBonus(def.bonusesByLevel[lvl]!) : null;

      return {
        id: def.id,
        category: def.category,
        categoryLabel: def.category === 'hero_battle' ? '出戰' : '同房',
        name: def.nameByFaction[this.faction],
        membersDesc: def.membersDescByFaction[this.faction],
        conditionDesc: def.conditionDesc,
        points: pts,
        level: lvl,
        maxLevel: BOND_MAX_LEVEL,
        levelTitle: BOND_LEVEL_TITLES[lvl] ?? '未建立',
        nextThreshold,
        progressPct,
        isConditionActive,
        unitLabel: def.category === 'hero_battle' ? '次' : '日',
        bonusText,
        nextBonusText,
      };
    });

    const summaryText = formatBondBonus(aggregated);
    return {
      activeBondCount,
      unlockedBondCount,
      totalLevels,
      maxTotalLevels: BOND_DEFINITIONS.length * BOND_MAX_LEVEL,
      aggregated,
      summaryText,
      items,
    };
  }
}
