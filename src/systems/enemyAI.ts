import { BALANCE_CONFIG } from '../data/balance';
import { getMissionById, MidBossSpec, MissionConfig } from '../data/missions';
import type { Combatant } from './combat';

/**
 * 敵方 AI 系統（設計文件 §9、§11 — T6 ＋ Enemy Base Mirror AI）：
 * 管理每關嘅中Boss 流程（預告宣戰 → 派小隊來襲 → 瓦解後親自出動 → 擊敗撤退）、
 * 敵方平行開發地下基地（挖掘、建房、研究、動力、資金抽象演算）、
 * 敵軍波次隨開發度擴張、反攻時敵方剖面設施破壞削弱，以及敵方司令決戰。
 */

export type MidBossStage = 'announced' | 'raiding' | 'boss_deployed' | 'defeated';

export type EnemyFacilityType =
  | 'command'
  | 'power'
  | 'research'
  | 'factory'
  | 'security'
  | 'hangar';

export type EnemyThreatTier = 'LOW' | 'ELEVATED' | 'HIGH' | 'SEVERE' | 'CRITICAL';

export interface EnemyBaseFacility {
  id: string;
  type: EnemyFacilityType;
  name: string;
  shortLabel: string;
  floor: number;
  slot: number;
  hp: number;
  maxHp: number;
  built: boolean;
  destroyed: boolean;
  devValue: number;
  unlockDevPoints: number;
}

export type EnemyResourceTier = 'depleted' | 'tight' | 'steady' | 'abundant' | 'full';

export interface EnemyResourceStage {
  tier: EnemyResourceTier;
  label: string;
  bar: string;
  ratio: number;
}

export const ENEMY_UNIT_COSTS = {
  infantry: 120,
  villain: 420,
  giant: 1100,
} as const;

export interface EnemyBaseMirrorState {
  developmentPoints: number;
  developmentLevel: number;
  threatTier: EnemyThreatTier;
  digDepth: number;
  excavatedTiles: number;
  roomsBuilt: number;
  researchProgress: number;
  researchLevel: number;
  powerOutput: number;
  funds: number;
  facilities: EnemyBaseFacility[];
  lastMilestoneLevel: number;
  hoursElapsed: number;
  facilitiesDestroyedTotal: number;
  /** Additive SaveDataV1 fields: 敵方出兵軍費資源池 */
  warFunds?: number;
  warFundsCap?: number;
  warFundsRatePerHour?: number;
  lastWaveSpent?: number;
  lastWaveDowngraded?: boolean;
}

export interface EnemyDevelopmentTickResult {
  levelChanged: boolean;
  previousLevel: number;
  newLevel: number;
  majorAdvance: boolean;
  newlyBuiltFacility: EnemyBaseFacility | null;
  researchLeveledUp: boolean;
  milestoneAlert: { header: string; lines: string[] } | null;
  logMessage: string | null;
}

export interface EnemyWaveScalingProfile {
  devLevel: number;
  threatTier: EnemyThreatTier;
  hpMultiplier: number;
  atkMultiplier: number;
  extraTroopers: number;
  extraVillains: number;
  unlockVillainEarly: boolean;
  unlockGiantMonsterEarly: boolean;
  giantMonsterHpBonus: number;
  giantMonsterAtkBonus: number;
}

export interface EnemyMirrorSummary {
  codename: string;
  devLevel: number;
  devPercent: number;
  threatTier: EnemyThreatTier;
  threatLabel: string;
  digDepth: number;
  excavatedTiles: number;
  intactRooms: number;
  totalSlots: number;
  researchLevel: number;
  researchProgress: number;
  powerOutput: number;
  funds: number;
}

export interface MidBossRuntime {
  spec: MidBossSpec;
  stage: MidBossStage;
  raidsRepelled: number;
}

export interface MissionClearScore {
  missionId: number;
  missionTitle: string;
  daysTaken: number;
  fundsRemaining: number;
  casualties: number;
  grade: 'S' | 'A' | 'B' | 'C';
  hasNextMission: boolean;
}

export interface EnemyAIState {
  missionId: number;
  midBosses: MidBossRuntime[];
  enemyBaseHp: number;
  enemyBaseMaxHp: number;
  enemyCommanderDefeated: boolean;
  missionCleared: boolean;
  clearScore: MissionClearScore | null;
  /** Additive SaveDataV1 field: enemy parallel underground base mirror state */
  mirrorBase?: EnemyBaseMirrorState;
}

const THREAT_LABEL_MAP: Record<EnemyThreatTier, string> = {
  LOW: '潛伏',
  ELEVATED: '擴張',
  HIGH: '逼壓',
  SEVERE: '危殆',
  CRITICAL: '終焉',
};

function computeDevLevel(points: number): number {
  if (points >= 85) return 5;
  if (points >= 64) return 4;
  if (points >= 42) return 3;
  if (points >= 20) return 2;
  return 1;
}

function computeThreatTier(devLevel: number): EnemyThreatTier {
  switch (devLevel) {
    case 1:
      return 'LOW';
    case 2:
      return 'ELEVATED';
    case 3:
      return 'HIGH';
    case 4:
      return 'SEVERE';
    default:
      return 'CRITICAL';
  }
}

export class EnemyAISystem {
  public state: EnemyAIState;

  constructor(missionId = 1) {
    this.state = this.createInitialState(missionId);
  }

  public createInitialMirrorBase(missionId: number): EnemyBaseMirrorState {
    const mission = getMissionById(missionId);
    const scale = 1 + (mission.id - 1) * 0.25;
    const startPts = mission.enemyGrowth.startingDevPoints;
    const startLevel = computeDevLevel(startPts);

    const facilities: EnemyBaseFacility[] = [
      {
        id: 'ef_power',
        type: 'power',
        name: '敵方暗黑動力爐',
        shortLabel: '暗動力',
        floor: 1,
        slot: 0,
        hp: Math.round(135 * scale),
        maxHp: Math.round(135 * scale),
        built: true,
        destroyed: false,
        devValue: 16,
        unlockDevPoints: 0,
      },
      {
        id: 'ef_command',
        type: 'command',
        name: '敵方前線指令室',
        shortLabel: '敵司令',
        floor: 1,
        slot: 1,
        hp: Math.round(165 * scale),
        maxHp: Math.round(165 * scale),
        built: true,
        destroyed: false,
        devValue: 18,
        unlockDevPoints: 0,
      },
      {
        id: 'ef_factory',
        type: 'factory',
        name: '敵方兵器量產工場',
        shortLabel: '敵工場',
        floor: 1,
        slot: 2,
        hp: Math.round(145 * scale),
        maxHp: Math.round(145 * scale),
        built: startPts >= 20,
        destroyed: false,
        devValue: 16,
        unlockDevPoints: 20,
      },
      {
        id: 'ef_research',
        type: 'research',
        name: '敵方邪惡研究室',
        shortLabel: '敵研究',
        floor: 2,
        slot: 0,
        hp: Math.round(150 * scale),
        maxHp: Math.round(150 * scale),
        built: startPts >= 36,
        destroyed: false,
        devValue: 18,
        unlockDevPoints: 36,
      },
      {
        id: 'ef_security',
        type: 'security',
        name: '敵方改造兵兵營',
        shortLabel: '敵兵營',
        floor: 2,
        slot: 1,
        hp: Math.round(160 * scale),
        maxHp: Math.round(160 * scale),
        built: startPts >= 52,
        destroyed: false,
        devValue: 16,
        unlockDevPoints: 52,
      },
      {
        id: 'ef_hangar',
        type: 'hangar',
        name: '敵方巨獸格納庫',
        shortLabel: '巨獸庫',
        floor: 2,
        slot: 2,
        hp: Math.round(210 * scale),
        maxHp: Math.round(210 * scale),
        built: startPts >= 66,
        destroyed: false,
        devValue: 22,
        unlockDevPoints: 66,
      },
    ];

    const mirror: EnemyBaseMirrorState = {
      developmentPoints: startPts,
      developmentLevel: startLevel,
      threatTier: computeThreatTier(startLevel),
      digDepth: Math.max(2, Math.min(12, 2 + Math.floor(startPts / 10))),
      excavatedTiles: 10 + Math.round(startPts * 0.6),
      roomsBuilt: facilities.filter((f) => f.built && !f.destroyed).length,
      researchProgress: Math.min(100, Math.round(startPts * 0.7)),
      researchLevel: Math.min(5, Math.floor(startPts / 20)),
      powerOutput: 0,
      funds: Math.round(6000 * scale + startPts * 120),
      facilities,
      lastMilestoneLevel: startLevel,
      hoursElapsed: 0,
      facilitiesDestroyedTotal: 0,
      warFunds: 800 + (mission.id - 1) * 300,
      warFundsCap: 2600 + (mission.id - 1) * 450,
      warFundsRatePerHour: 62,
      lastWaveSpent: 0,
      lastWaveDowngraded: false,
    };
    this.recomputeMirrorDerivedStats(mirror, mission.id);
    return mirror;
  }

  public createInitialState(missionId: number): EnemyAIState {
    const mission = getMissionById(missionId);
    return {
      missionId: mission.id,
      midBosses: mission.midBosses.map((spec, idx) => ({
        spec,
        stage: idx === 0 ? 'raiding' : 'announced',
        raidsRepelled: 0,
      })),
      enemyBaseHp: 100,
      enemyBaseMaxHp: 100,
      enemyCommanderDefeated: false,
      missionCleared: false,
      clearScore: null,
      mirrorBase: this.createInitialMirrorBase(mission.id),
    };
  }

  public ensureMirrorBase(): EnemyBaseMirrorState {
    if (!this.state.mirrorBase) {
      this.state.mirrorBase = this.createInitialMirrorBase(this.state.missionId);
    }
    return this.state.mirrorBase;
  }

  public hydrateState(saved: EnemyAIState): void {
    this.state = {
      ...saved,
      mirrorBase: saved.mirrorBase
        ? {
            ...saved.mirrorBase,
            facilities: saved.mirrorBase.facilities.map((f) => ({ ...f })),
          }
        : this.createInitialMirrorBase(saved.missionId),
    };
    this.recomputeMirrorDerivedStats(this.ensureMirrorBase());
  }

  private recomputeMirrorDerivedStats(mirror: EnemyBaseMirrorState, missionId?: number): void {
    const mission = missionId !== undefined ? getMissionById(missionId) : this.getMission();
    const intact = mirror.facilities.filter((f) => f.built && !f.destroyed);
    mirror.roomsBuilt = intact.length;
    const hasPower = intact.some((f) => f.type === 'power');
    const hasCommand = intact.some((f) => f.type === 'command');
    const hasFactory = intact.some((f) => f.type === 'factory');
    const hasHangar = intact.some((f) => f.type === 'hangar');
    mirror.powerOutput =
      (hasPower ? 120 : 30) +
      (hasCommand ? 40 : 0) +
      intact.length * 15;
    mirror.developmentPoints = Math.max(0, Math.min(100, mirror.developmentPoints));
    mirror.developmentLevel = computeDevLevel(mirror.developmentPoints);
    mirror.threatTier = computeThreatTier(mirror.developmentLevel);
    mirror.researchProgress = Math.max(0, Math.min(100, mirror.researchProgress));
    mirror.researchLevel = Math.min(5, Math.floor(mirror.researchProgress / 20));

    const cap = 2600 + (mission.id - 1) * 450;
    mirror.warFundsCap = cap;
    if (typeof mirror.warFunds !== 'number' || !Number.isFinite(mirror.warFunds)) {
      mirror.warFunds = Math.min(cap, 800 + (mission.id - 1) * 300);
    } else {
      mirror.warFunds = Math.max(0, Math.min(cap, Math.round(mirror.warFunds)));
    }
    const powerFactor = hasPower ? 1 : 0.45;
    const commandFactor = hasCommand ? 1 : 0.65;
    const missionFactor = 1 + (mission.id - 1) * 0.12;
    const rawRate =
      (42 + mirror.roomsBuilt * 10 + (hasFactory ? 38 : 0) + (hasHangar ? 18 : 0)) *
      powerFactor *
      commandFactor *
      missionFactor *
      BALANCE_CONFIG.enemyScaling.warFundsRateMultiplier;
    mirror.warFundsRatePerHour = Math.round(rawRate * 10) / 10;
    if (typeof mirror.lastWaveSpent !== 'number' || !Number.isFinite(mirror.lastWaveSpent)) {
      mirror.lastWaveSpent = 0;
    }
    if (typeof mirror.lastWaveDowngraded !== 'boolean') {
      mirror.lastWaveDowngraded = false;
    }
  }

  /**
   * 隨遊戲時間平行推進敵方地下基地開發（挖掘、建房、研究、動力與軍費）
   */
  public advanceDevelopment(deltaGameHours: number): EnemyDevelopmentTickResult {
    const mirror = this.ensureMirrorBase();
    const emptyResult: EnemyDevelopmentTickResult = {
      levelChanged: false,
      previousLevel: mirror.developmentLevel,
      newLevel: mirror.developmentLevel,
      majorAdvance: false,
      newlyBuiltFacility: null,
      researchLeveledUp: false,
      milestoneAlert: null,
      logMessage: null,
    };
    if (deltaGameHours <= 0 || this.state.missionCleared) {
      return emptyResult;
    }

    const mission = this.getMission();
    const previousLevel = mirror.developmentLevel;
    const previousResearchLevel = mirror.researchLevel;
    const previousDepth = mirror.digDepth;

    mirror.hoursElapsed += deltaGameHours;

    const intactPower = mirror.facilities.some((f) => f.type === 'power' && f.built && !f.destroyed);
    const intactFactory = mirror.facilities.some((f) => f.type === 'factory' && f.built && !f.destroyed);
    const intactResearch = mirror.facilities.some((f) => f.type === 'research' && f.built && !f.destroyed);

    // 動力爐被毀會大幅拖慢敵方擴張速率（乘以批13 平衡倍率，確保 30 日內平順遞增）
    const powerFactor = intactPower ? 1 : 0.48;
    const factoryBonus = intactFactory ? 1.18 : 1;
    const effectiveRate =
      mission.enemyGrowth.devRatePerHour *
      BALANCE_CONFIG.enemyScaling.devRateMultiplier *
      powerFactor *
      factoryBonus;

    mirror.developmentPoints = Math.min(
      100,
      mirror.developmentPoints + deltaGameHours * effectiveRate
    );

    // 敵方資金、軍費池與挖掘深度同步成長
    this.recomputeMirrorDerivedStats(mirror);
    const fundsPerHour = (95 + mirror.roomsBuilt * 28 + (intactFactory ? 65 : 0)) * powerFactor;
    mirror.funds = Math.min(999999, Math.round(mirror.funds + deltaGameHours * fundsPerHour));
    const warCap = mirror.warFundsCap ?? 2600 + (mission.id - 1) * 450;
    const warRate = mirror.warFundsRatePerHour ?? 60;
    mirror.warFunds = Math.min(
      warCap,
      Math.round((mirror.warFunds ?? 800) + deltaGameHours * warRate)
    );
    mirror.excavatedTiles = Math.min(
      180,
      Math.max(mirror.excavatedTiles, Math.round(10 + mirror.developmentPoints * 1.4))
    );
    mirror.digDepth = Math.min(12, Math.max(mirror.digDepth, 2 + Math.floor(mirror.developmentPoints / 9)));

    // 敵方研究進度（有研究室時明顯加速）
    const researchRate = (intactResearch ? 0.68 : 0.24) * powerFactor * (1 + (mission.id - 1) * 0.12);
    mirror.researchProgress = Math.min(100, mirror.researchProgress + deltaGameHours * researchRate);

    // 檢查是否達成新設施建造（或重建被摧毀設施）
    let newlyBuiltFacility: EnemyBaseFacility | null = null;
    for (const fac of mirror.facilities) {
      if (!fac.built && mirror.developmentPoints >= fac.unlockDevPoints) {
        // 被摧毀嘅設施需要敵方累積足夠資金先重建
        if (fac.destroyed && mirror.funds < 2400) continue;
        fac.built = true;
        fac.destroyed = false;
        fac.hp = fac.maxHp;
        if (mirror.funds >= 1800) mirror.funds -= 1800;
        newlyBuiltFacility = fac;
        break;
      }
    }

    this.recomputeMirrorDerivedStats(mirror);

    const newLevel = mirror.developmentLevel;
    const levelChanged = newLevel > previousLevel;
    const researchLeveledUp = mirror.researchLevel > previousResearchLevel;
    const depthDeepened = mirror.digDepth > previousDepth;

    let milestoneAlert: { header: string; lines: string[] } | null = null;
    let logMessage: string | null = null;
    let majorAdvance = false;

    if (levelChanged && newLevel > mirror.lastMilestoneLevel) {
      mirror.lastMilestoneLevel = newLevel;
      majorAdvance = true;
      const warnIdx = Math.max(0, Math.min(3, newLevel - 2));
      const warnLine =
        mission.enemyGrowth.milestoneWarnings[warnIdx] ??
        `敵方秘密基地【${mission.enemyGrowth.baseCodename}】已進化至 Lv${newLevel}！`;
      const threatLabel = THREAT_LABEL_MAP[mirror.threatTier];
      milestoneAlert = {
        header: `⚠ 敵基地警戒 Lv.${newLevel} [${threatLabel}] // ${mission.enemyGrowth.baseCodename}`,
        lines: [
          warnLine,
          `情報分析：挖掘深至 B${mirror.digDepth}｜設施 ${mirror.roomsBuilt}/${mirror.facilities.length}｜武裝研究 Lv${mirror.researchLevel}（建議伺機反攻摧毀其設施！）`,
        ],
      };
      logMessage = `⚠ 敵基地升級 Lv.${newLevel}【${threatLabel}】：${mission.enemyGrowth.baseCodename} 戰力大幅提升！`;
    } else if (newlyBuiltFacility) {
      majorAdvance =
        newlyBuiltFacility.type === 'hangar' || newlyBuiltFacility.type === 'research';
      logMessage = `⚠ 敵基地動態：偵測到【${newlyBuiltFacility.name}】落成運作（敵勢力 ${Math.round(mirror.developmentPoints)}%）！`;
      if (newlyBuiltFacility.type === 'hangar') {
        milestoneAlert = {
          header: `⚠ 敵方巨獸格納庫落成 // ${mission.enemyGrowth.baseCodename}`,
          lines: [
            `緊急偵察！敵軍完成【${newlyBuiltFacility.name}】，巨大怪獸兵器將會提前投入來襲波次！`,
          ],
        };
      }
    } else if (researchLeveledUp) {
      majorAdvance = mirror.researchLevel >= 3;
      logMessage = `⚠ 敵方研究突破：暗黑武裝研究達 Lv.${mirror.researchLevel}（來襲敵軍火力強化）！`;
    } else if (depthDeepened && mirror.digDepth % 2 === 0) {
      logMessage = `⚠ 地下聲納警報：敵基地掘進至 B${mirror.digDepth} 層（已挖掘 ${mirror.excavatedTiles} 格）！`;
    }

    return {
      levelChanged,
      previousLevel,
      newLevel,
      majorAdvance,
      newlyBuiltFacility,
      researchLeveledUp,
      milestoneAlert,
      logMessage,
    };
  }

  public getWaveScalingProfile(): EnemyWaveScalingProfile {
    const mirror = this.ensureMirrorBase();
    const lv = mirror.developmentLevel;
    const hasHangar = mirror.facilities.some(
      (f) => f.type === 'hangar' && f.built && !f.destroyed
    );
    const hasResearch = mirror.facilities.some(
      (f) => f.type === 'research' && f.built && !f.destroyed
    );
    const hasBarracks = mirror.facilities.some(
      (f) => f.type === 'security' && f.built && !f.destroyed
    );

    const esc = BALANCE_CONFIG.enemyScaling;
    const researchBonus =
      mirror.researchLevel * esc.hpPerResearchLevel +
      (hasResearch ? esc.hpResearchRoomBonus : 0);
    return {
      devLevel: lv,
      threatTier: mirror.threatTier,
      hpMultiplier: Number((1 + (lv - 1) * esc.hpPerDevLevel + researchBonus).toFixed(2)),
      atkMultiplier: Number(
        (1 + (lv - 1) * esc.atkPerDevLevel + researchBonus * esc.atkResearchRatio).toFixed(2)
      ),
      extraTroopers: (lv >= 2 ? 1 : 0) + (lv >= 4 || hasBarracks ? 1 : 0),
      extraVillains: (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0),
      unlockVillainEarly: lv >= 2,
      unlockGiantMonsterEarly: lv >= 3 || (hasHangar && lv >= 3),
      giantMonsterHpBonus: (lv - 1) * 65 + (hasHangar ? 45 : 0),
      giantMonsterAtkBonus: (lv - 1) * 7 + (hasHangar ? 5 : 0),
    };
  }

  public getCounterattackFacilities(): EnemyBaseFacility[] {
    const mirror = this.ensureMirrorBase();
    return mirror.facilities.filter((f) => f.built && !f.destroyed);
  }

  public getAllCrossSectionFacilities(): EnemyBaseFacility[] {
    return this.ensureMirrorBase().facilities;
  }

  public destroyFacility(facilityId: string): {
    destroyed: boolean;
    facility: EnemyBaseFacility | null;
    devReduced: number;
    message: string;
  } {
    const mirror = this.ensureMirrorBase();
    const fac = mirror.facilities.find((f) => f.id === facilityId) ?? null;
    if (!fac || !fac.built || fac.destroyed) {
      return {
        destroyed: false,
        facility: fac,
        devReduced: 0,
        message: '該敵方設施已被摧毀或尚未建成。',
      };
    }

    fac.hp = 0;
    fac.built = false;
    fac.destroyed = true;
    mirror.facilitiesDestroyedTotal += 1;

    const prevPts = mirror.developmentPoints;
    mirror.developmentPoints = Math.max(0, mirror.developmentPoints - fac.devValue);
    const devReduced = Math.max(1, Math.round(prevPts - mirror.developmentPoints));

    if (fac.type === 'research') {
      mirror.researchProgress = Math.max(0, mirror.researchProgress - 22);
    } else if (fac.type === 'factory') {
      mirror.funds = Math.max(0, mirror.funds - 2500);
    }

    // 摧毀敵設施同步重創敵方出兵軍費儲備與累積速度
    const warPenalty =
      fac.type === 'factory'
        ? 700
        : fac.type === 'command'
          ? 650
          : fac.type === 'power'
            ? 550
            : 300;
    mirror.warFunds = Math.max(0, Math.round((mirror.warFunds ?? 0) - warPenalty));

    this.state.enemyBaseHp = Math.max(10, this.state.enemyBaseHp - 10);
    this.recomputeMirrorDerivedStats(mirror);

    return {
      destroyed: true,
      facility: fac,
      devReduced,
      message: `💥 摧毀敵方【${fac.name}】！敵基地開發度 -${devReduced}%（降至 Lv.${mirror.developmentLevel}），敵軍儲備大減！`,
    };
  }

  /**
   * 間諜潛入破壞敵方地下設施：優先破壞指定目標（或最高價值完好設施），
   * 扣減設施耐久（低至 0 則直接摧毀），同時削弱敵開發度與出兵軍費。
   */
  public sabotageFacilityBySpy(
    preferredFacilityId?: string,
    damageRatio = 0.5
  ): {
    damaged: boolean;
    destroyed: boolean;
    facility: EnemyBaseFacility | null;
    damageDealt: number;
    devReduced: number;
    message: string;
  } {
    const intact = this.getCounterattackFacilities();
    if (intact.length === 0) {
      const mirror = this.ensureMirrorBase();
      const warDrain = Math.min(mirror.warFunds ?? 0, 320);
      mirror.warFunds = Math.max(0, Math.round((mirror.warFunds ?? 0) - warDrain));
      this.state.enemyBaseHp = Math.max(10, this.state.enemyBaseHp - 6);
      this.recomputeMirrorDerivedStats(mirror);
      return {
        damaged: true,
        destroyed: false,
        facility: null,
        damageDealt: 0,
        devReduced: 0,
        message: `敵方已無完好地下設施，間諜改為炸毀外圍物資庫（敵基防線 -6%、敵軍費 -${warDrain}）！`,
      };
    }

    const target =
      (preferredFacilityId
        ? intact.find((f) => f.id === preferredFacilityId)
        : undefined) ??
      intact.find((f) => f.type === 'power') ??
      intact.find((f) => f.type === 'factory') ??
      intact[0]!;

    const clampedRatio = Math.max(0.3, Math.min(0.75, damageRatio));
    const damageDealt = Math.max(35, Math.round(target.maxHp * clampedRatio));
    const remainingHp = target.hp - damageDealt;

    if (remainingHp <= 12) {
      const res = this.destroyFacility(target.id);
      return {
        damaged: true,
        destroyed: res.destroyed,
        facility: res.facility,
        damageDealt,
        devReduced: res.devReduced,
        message: `間諜成功引爆【${target.name}】並徹底癱瘓該設施！敵基地開發度 -${res.devReduced}%，敵軍費重創！`,
      };
    }

    target.hp = remainingHp;
    const mirror = this.ensureMirrorBase();
    const prevPts = mirror.developmentPoints;
    const devCut = Math.max(4, Math.round(target.devValue * 0.45));
    mirror.developmentPoints = Math.max(0, mirror.developmentPoints - devCut);
    const devReduced = Math.max(1, Math.round(prevPts - mirror.developmentPoints));
    const warDrain = Math.min(mirror.warFunds ?? 0, 360);
    mirror.warFunds = Math.max(0, Math.round((mirror.warFunds ?? 0) - warDrain));
    this.state.enemyBaseHp = Math.max(10, this.state.enemyBaseHp - 4);
    this.recomputeMirrorDerivedStats(mirror);

    return {
      damaged: true,
      destroyed: false,
      facility: target,
      damageDealt,
      devReduced,
      message: `間諜成功爆破【${target.name}】（耐久 -${damageDealt}，餘 ${target.hp}/${target.maxHp}），敵開發度 -${devReduced}%、敵軍費 -${warDrain}！`,
    };
  }

  public getWarFunds(): number {
    const mirror = this.ensureMirrorBase();
    this.recomputeMirrorDerivedStats(mirror);
    return mirror.warFunds ?? 0;
  }

  public getEnemyResourceStage(): EnemyResourceStage {
    const mirror = this.ensureMirrorBase();
    this.recomputeMirrorDerivedStats(mirror);
    const warFunds = mirror.warFunds ?? 0;
    const cap = Math.max(1, mirror.warFundsCap ?? 2600);
    const ratio = Math.max(0, Math.min(1, warFunds / cap));
    if (ratio < 0.2) {
      return { tier: 'depleted', label: '枯竭', bar: '[█░░░░]', ratio };
    }
    if (ratio < 0.45) {
      return { tier: 'tight', label: '緊張', bar: '[██░░░]', ratio };
    }
    if (ratio < 0.7) {
      return { tier: 'steady', label: '平穩', bar: '[███░░]', ratio };
    }
    if (ratio < 0.9) {
      return { tier: 'abundant', label: '充裕', bar: '[████░]', ratio };
    }
    return { tier: 'full', label: '滿載', bar: '[█████]', ratio };
  }

  public getEnemyResourceSnapshot(): {
    warFunds: number;
    warFundsCap: number;
    warFundsRatePerHour: number;
    powerOutput: number;
    baseFunds: number;
    stageLabel: string;
    lastWaveSpent: number;
    lastWaveDowngraded: boolean;
  } {
    const mirror = this.ensureMirrorBase();
    this.recomputeMirrorDerivedStats(mirror);
    const stage = this.getEnemyResourceStage();
    return {
      warFunds: Math.round(mirror.warFunds ?? 0),
      warFundsCap: Math.round(mirror.warFundsCap ?? 2600),
      warFundsRatePerHour: mirror.warFundsRatePerHour ?? 0,
      powerOutput: mirror.powerOutput,
      baseFunds: mirror.funds,
      stageLabel: stage.label,
      lastWaveSpent: Math.round(mirror.lastWaveSpent ?? 0),
      lastWaveDowngraded: Boolean(mirror.lastWaveDowngraded),
    };
  }

  public beginWaveResourceLedger(baseSpent: number, downgraded: boolean): void {
    const mirror = this.ensureMirrorBase();
    this.recomputeMirrorDerivedStats(mirror);
    const actualSpent = Math.min(mirror.warFunds ?? 0, Math.max(0, Math.round(baseSpent)));
    mirror.warFunds = Math.max(0, (mirror.warFunds ?? 0) - actualSpent);
    mirror.lastWaveSpent = actualSpent;
    mirror.lastWaveDowngraded = downgraded;
  }

  public trySpendWarFunds(cost: number): boolean {
    const mirror = this.ensureMirrorBase();
    this.recomputeMirrorDerivedStats(mirror);
    const need = Math.max(0, Math.round(cost));
    const current = mirror.warFunds ?? 0;
    if (current < need) {
      mirror.lastWaveDowngraded = true;
      return false;
    }
    mirror.warFunds = current - need;
    mirror.lastWaveSpent = (mirror.lastWaveSpent ?? 0) + need;
    return true;
  }

  public getMirrorSummary(): EnemyMirrorSummary {
    const mirror = this.ensureMirrorBase();
    const mission = this.getMission();
    return {
      codename: mission.enemyGrowth.baseCodename,
      devLevel: mirror.developmentLevel,
      devPercent: Math.round(mirror.developmentPoints),
      threatTier: mirror.threatTier,
      threatLabel: THREAT_LABEL_MAP[mirror.threatTier],
      digDepth: mirror.digDepth,
      excavatedTiles: mirror.excavatedTiles,
      intactRooms: mirror.roomsBuilt,
      totalSlots: mirror.facilities.length,
      researchLevel: mirror.researchLevel,
      researchProgress: Math.round(mirror.researchProgress),
      powerOutput: mirror.powerOutput,
      funds: mirror.funds,
    };
  }

  public getMission(): MissionConfig {
    return getMissionById(this.state.missionId);
  }

  public getActiveMidBoss(): MidBossRuntime | null {
    return this.state.midBosses.find((m) => m.stage !== 'defeated') ?? null;
  }

  public getDefeatedMidBossCount(): number {
    return this.state.midBosses.filter((m) => m.stage === 'defeated').length;
  }

  /**
   * 建構當前中Boss 流程嘅敵方出擊部隊（受敵方軍費資源池約束：步兵平、反派中、巨機貴；資源不足自動降級）
   */
  public buildNextIncomingWave(
    turretBonusDamage = 0,
    options?: { wavesCleared?: number; day?: number }
  ): {
    label: string;
    isMidBossDirect: boolean;
    enemies: Combatant[];
    announcement: string;
    plannedWarFundsCost: number;
    downgradedByBudget: boolean;
  } {
    const mb = this.getActiveMidBoss();
    const mission = this.getMission();
    const scaling = this.getWaveScalingProfile();
    const scale = 1 + (mission.id - 1) * 0.25;
    const turretFactor = Math.max(0.55, 1 - turretBonusDamage * 0.05);
    const hpMult = scaling.hpMultiplier;
    const atkMult = scaling.atkMultiplier;
    const devTag = `[敵勢Lv.${scaling.devLevel}]`;
    const wavesCleared = options?.wavesCleared ?? 0;
    const day = options?.day ?? 1;
    let budgetLeft = this.getWarFunds();
    let plannedWarFundsCost = 0;
    let downgradedByBudget = false;
    const tryBudget = (cost: number): boolean => {
      if (budgetLeft >= cost) {
        budgetLeft -= cost;
        plannedWarFundsCost += cost;
        return true;
      }
      downgradedByBudget = true;
      return false;
    };
    // 分階段門檻＋資源門檻：巨型單位昂貴（1100），只有進度達標且敵軍費充裕先會投入
    const allowGiantEscort =
      mission.id >= 2 || wavesCleared >= 2 || day >= 4 || scaling.devLevel >= 3;

    if (mb && mb.stage === 'boss_deployed') {
      const bossMaxHp = Math.round(mb.spec.maxHp * hpMult);
      const bossHp = Math.max(40, Math.round(bossMaxHp * turretFactor));
      const bossCost = Math.min(budgetLeft, ENEMY_UNIT_COSTS.villain);
      budgetLeft -= bossCost;
      plannedWarFundsCost += bossCost;
      const enemies: Combatant[] = [
        {
          id: mb.spec.id,
          name: `${mb.spec.name} [中Boss]`,
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'dark',
          hp: bossHp,
          maxHp: bossMaxHp,
          atk: Math.round(mb.spec.atk * atkMult),
          def: mb.spec.def,
          special: Math.round(mb.spec.special * atkMult),
          staggerRemaining: 0,
          canTriggerGiantHit: true,
        },
      ];
      if (allowGiantEscort && tryBudget(ENEMY_UNIT_COSTS.giant)) {
        enemies.push({
          id: `${mb.spec.id}_escort`,
          name: '黑鐵試作機・護衛',
          side: 'enemy',
          size: 'giant',
          flying: false,
          element: 'earth',
          hp: Math.round(115 * scale * hpMult * turretFactor),
          maxHp: Math.round(115 * scale * hpMult),
          atk: Math.round(38 * scale * atkMult),
          def: Math.round(20 * scale),
          special: Math.round(54 * scale * atkMult),
          staggerRemaining: 0,
          canTriggerGiantHit: true,
        });
      } else {
        const guardCost = Math.min(budgetLeft, ENEMY_UNIT_COSTS.infantry);
        budgetLeft -= guardCost;
        plannedWarFundsCost += guardCost;
        enemies.push({
          id: `${mb.spec.id}_guard`,
          name: '暗影親衛隊長',
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'dark',
          hp: Math.round(92 * scale * hpMult * turretFactor),
          maxHp: Math.round(92 * scale * hpMult),
          atk: Math.round(32 * scale * atkMult),
          def: Math.round(15 * scale),
          special: Math.round(46 * scale * atkMult),
          staggerRemaining: 0,
          canTriggerGiantHit: false,
        });
      }
      for (let i = 0; i < scaling.extraTroopers; i += 1) {
        if (!tryBudget(ENEMY_UNIT_COSTS.infantry)) break;
        enemies.push({
          id: `${mb.spec.id}_reinforce_${i}`,
          name: `親衛突擊兵・${i + 1}號`,
          side: 'enemy',
          size: 'small',
          flying: false,
          element: i % 2 === 0 ? 'dark' : 'fire',
          hp: Math.round(74 * scale * hpMult * turretFactor),
          maxHp: Math.round(74 * scale * hpMult),
          atk: Math.round(31 * scale * atkMult),
          def: Math.round(14 * scale),
          special: Math.round(44 * scale * atkMult),
          staggerRemaining: 0,
          canTriggerGiantHit: false,
        });
      }
      return {
        label: `中Boss 親征：${mb.spec.name} (Lv${mb.spec.level}) ${devTag}`,
        isMidBossDirect: true,
        announcement: `通訊員・小嵐：緊急警報！中Boss【${mb.spec.name}】率領 ${devTag} 強化軍團親自出動！`,
        enemies,
        plannedWarFundsCost,
        downgradedByBudget,
      };
    }

    const leaderName = mb ? mb.spec.name : mission.enemyCommanderName;
    // 基礎步兵編組（確保波次唔會空場，最多扣現有軍費）
    const baseTroopCost = Math.min(budgetLeft, ENEMY_UNIT_COSTS.infantry * 2);
    budgetLeft -= baseTroopCost;
    plannedWarFundsCost += baseTroopCost;
    const enemies: Combatant[] = [
      {
        id: `raid_shadow_${mission.id}`,
        name: '暗影突擊兵・甲',
        side: 'enemy',
        size: 'small',
        flying: false,
        element: 'dark',
        hp: Math.round(75 * scale * hpMult * turretFactor),
        maxHp: Math.round(75 * scale * hpMult),
        atk: Math.round(32 * scale * atkMult),
        def: Math.round(13 * scale),
        special: Math.round(45 * scale * atkMult),
        staggerRemaining: 0,
        canTriggerGiantHit: false,
      },
      {
        id: `raid_aqua_${mission.id}`,
        name: '深海改造兵・乙',
        side: 'enemy',
        size: 'small',
        flying: false,
        element: 'water',
        hp: Math.round(80 * scale * hpMult * turretFactor),
        maxHp: Math.round(80 * scale * hpMult),
        atk: Math.round(30 * scale * atkMult),
        def: Math.round(15 * scale),
        special: Math.round(44 * scale * atkMult),
        staggerRemaining: 0,
        canTriggerGiantHit: false,
      },
    ];

    if (allowGiantEscort && tryBudget(ENEMY_UNIT_COSTS.giant)) {
      enemies.push({
        id: `raid_giant_${mission.id}`,
        name: '黑鐵試作機・壹式',
        side: 'enemy',
        size: 'giant',
        flying: false,
        element: 'earth',
        hp: Math.round(125 * scale * hpMult * turretFactor),
        maxHp: Math.round(125 * scale * hpMult),
        atk: Math.round(40 * scale * atkMult),
        def: Math.round(20 * scale),
        special: Math.round(58 * scale * atkMult),
        staggerRemaining: 0,
        canTriggerGiantHit: true,
      });
    } else {
      const rifleCost = Math.min(budgetLeft, ENEMY_UNIT_COSTS.infantry);
      budgetLeft -= rifleCost;
      plannedWarFundsCost += rifleCost;
      enemies.push({
        id: `raid_rifle_${mission.id}`,
        name: '先鋒步槍兵・丙',
        side: 'enemy',
        size: 'small',
        flying: false,
        element: 'fire',
        hp: Math.round(72 * scale * hpMult * turretFactor),
        maxHp: Math.round(72 * scale * hpMult),
        atk: Math.round(28 * scale * atkMult),
        def: Math.round(12 * scale),
        special: Math.round(40 * scale * atkMult),
        staggerRemaining: 0,
        canTriggerGiantHit: false,
      });
    }

    for (let i = 0; i < scaling.extraTroopers; i += 1) {
      if (!tryBudget(ENEMY_UNIT_COSTS.infantry)) break;
      enemies.push({
        id: `raid_dev_trooper_${mission.id}_${i}`,
        name: i === 0 ? '重裝改造兵・丙' : '暗黑精銳兵・丁',
        side: 'enemy',
        size: 'small',
        flying: false,
        element: i === 0 ? 'fire' : 'dark',
        hp: Math.round(82 * scale * hpMult * turretFactor),
        maxHp: Math.round(82 * scale * hpMult),
        atk: Math.round(34 * scale * atkMult),
        def: Math.round(15 * scale),
        special: Math.round(48 * scale * atkMult),
        staggerRemaining: 0,
        canTriggerGiantHit: false,
      });
    }

    return {
      label: `${leaderName} 派遣部隊 ${devTag}`,
      isMidBossDirect: false,
      announcement: `通訊員・小嵐：${leaderName} 派出 ${devTag} 部隊襲擊基地！`,
      enemies,
      plannedWarFundsCost,
      downgradedByBudget,
    };
  }

  /**
   * 建構「攻打敵方主基地＋斬首敵方司令」決戰隊伍（殺死敵方司令＝過關；受敵基地開發度影響）
   */
  public buildEnemyBaseAssault(turretBombardBonus = 0): {
    label: string;
    enemies: Combatant[];
    announcement: string;
  } {
    const mission = this.getMission();
    const scaling = this.getWaveScalingProfile();
    const weaken = Math.max(0.6, 1 - turretBombardBonus * 0.08);
    const cmdMaxHp = Math.round(mission.enemyCommanderHp * scaling.hpMultiplier);
    const guardMaxHp = Math.round(90 * (1 + (mission.id - 1) * 0.25) * scaling.hpMultiplier);
    return {
      label: `決戰敵方主基地：${mission.enemyCommanderName} (Lv${mission.enemyCommanderLevel}) [敵勢Lv.${scaling.devLevel}]`,
      announcement: `通訊員・小嵐：我方小隊突入【${mission.enemyGrowth.baseCodename}】核心，直取【${mission.enemyCommanderName}】！`,
      enemies: [
        {
          id: `cmd_enemy_${mission.id}`,
          name: `${mission.enemyCommanderName} [司令]`,
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'dark',
          hp: Math.max(50, Math.round(cmdMaxHp * weaken)),
          maxHp: cmdMaxHp,
          atk: Math.round(mission.enemyCommanderAtk * scaling.atkMultiplier),
          def: mission.enemyCommanderDef,
          special: Math.round(mission.enemyCommanderSpecial * scaling.atkMultiplier),
          staggerRemaining: 0,
          canTriggerGiantHit: true,
        },
        {
          id: `cmd_guard_${mission.id}`,
          name: '司令直屬護衛兵',
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'water',
          hp: Math.max(30, Math.round(guardMaxHp * weaken)),
          maxHp: guardMaxHp,
          atk: Math.round(34 * (1 + (mission.id - 1) * 0.25) * scaling.atkMultiplier),
          def: Math.round(18 * (1 + (mission.id - 1) * 0.25)),
          special: Math.round(50 * (1 + (mission.id - 1) * 0.25) * scaling.atkMultiplier),
          staggerRemaining: 0,
          canTriggerGiantHit: false,
        },
      ],
    };
  }

  public recordWaveVictory(wasMidBossDirect: boolean): string {
    const mb = this.getActiveMidBoss();
    if (!mb) {
      return '全數中Boss 經已撤退，而家可以直接出擊攻陷敵方主基地！';
    }
    if (wasMidBossDirect || mb.stage === 'boss_deployed') {
      mb.stage = 'defeated';
      const next = this.getActiveMidBoss();
      if (next) {
        next.stage = 'raiding';
        return `中Boss【${mb.spec.name}】被擊敗撤退！下一位中Boss【${next.spec.name}】已宣戰！`;
      }
      return `最後一位中Boss【${mb.spec.name}】被擊敗！敵方外圍防線瓦解，可總攻敵方司令！`;
    }

    mb.raidsRepelled += 1;
    if (mb.raidsRepelled >= mb.spec.raidsBeforeDeploy) {
      mb.stage = 'boss_deployed';
      return `先遣小隊瓦解！中Boss【${mb.spec.name}】決定下次親自出動！`;
    }
    return `擊退【${mb.spec.name}】先遣部隊！`;
  }

  public recordEnemyCommanderDefeated(
    daysTaken: number,
    fundsRemaining: number,
    casualties: number
  ): MissionClearScore {
    const mission = this.getMission();
    this.state.enemyBaseHp = 0;
    this.state.enemyCommanderDefeated = true;
    this.state.missionCleared = true;

    let scorePoints = 100;
    if (daysTaken > 15) scorePoints -= 15;
    if (daysTaken > 30) scorePoints -= 15;
    if (casualties > 0) scorePoints -= casualties * 10;
    if (fundsRemaining >= 15000) scorePoints += 10;

    const grade: 'S' | 'A' | 'B' | 'C' =
      scorePoints >= 95 ? 'S' : scorePoints >= 80 ? 'A' : scorePoints >= 65 ? 'B' : 'C';

    const score: MissionClearScore = {
      missionId: mission.id,
      missionTitle: mission.title,
      daysTaken,
      fundsRemaining,
      casualties,
      grade,
      hasNextMission: mission.id < 5,
    };
    this.state.clearScore = score;
    return score;
  }
}
