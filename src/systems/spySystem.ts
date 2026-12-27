import type { EnemyAISystem, EnemyBaseFacility } from './enemyAI';
import type { PersonnelInstance } from './personnelSystem';
import type { RoomInstance } from './roomSystem';

/**
 * 間諜系統（批20）：
 * - 玩家可派間諜潛入敵基地（成功率受訓練等級與資金投入影響）
 * - 任務分兩大類共 4 種：
 *   1. 情報：偵察下波敵陣容（intel_wave）、偵察敵設施弱點（intel_facility）
 *   2. 破壞：干擾延遲敵波次（sabotage_delay）、爆破削弱敵設施（sabotage_facility）
 * - 具被捕風險與冷卻時間（失敗有機會被捕，被捕將延長重整冷卻）
 * - 敵方亦會定期派間諜滲透我方基地，由運作中【保安室】與聘用【士兵】／駐守戰鬥員負責偵測攔截並彈出事件提示
 * - SaveDataV1 向下相容：所有欄位 optional＋安全預設
 */

export type SpyMissionType =
  | 'intel_wave'
  | 'intel_facility'
  | 'sabotage_delay'
  | 'sabotage_facility';

export type SpyFundingTier = 'standard' | 'enhanced' | 'blackops';

export interface SpyFundingConfig {
  id: SpyFundingTier;
  label: string;
  cost: number; // 萬元
  successBonusPct: number;
  captureRiskReductionPct: number;
  hint: string;
}

export const SPY_FUNDING_ORDER: readonly SpyFundingTier[] = [
  'standard',
  'enhanced',
  'blackops',
];

export const SPY_FUNDING_CONFIGS: Readonly<Record<SpyFundingTier, SpyFundingConfig>> = {
  standard: {
    id: 'standard',
    label: '基本經費',
    cost: 400,
    successBonusPct: 0,
    captureRiskReductionPct: 0,
    hint: '400萬｜標準成功率',
  },
  enhanced: {
    id: 'enhanced',
    label: '充裕經費',
    cost: 900,
    successBonusPct: 12,
    captureRiskReductionPct: 6,
    hint: '900萬｜成功+12%・被捕-6%',
  },
  blackops: {
    id: 'blackops',
    label: '黑金特遣',
    cost: 1600,
    successBonusPct: 22,
    captureRiskReductionPct: 12,
    hint: '1,600萬｜成功+22%・被捕-12%',
  },
};

export interface SpyMissionDef {
  id: SpyMissionType;
  category: 'intel' | 'sabotage';
  name: string;
  shortLabel: string;
  baseSuccessPct: number;
  baseCaptureRiskPct: number;
  baseCooldownHours: number;
  description: string;
}

export const SPY_MISSION_ORDER: readonly SpyMissionType[] = [
  'intel_wave',
  'intel_facility',
  'sabotage_delay',
  'sabotage_facility',
];

export const SPY_MISSION_DEFS: Readonly<Record<SpyMissionType, SpyMissionDef>> = {
  intel_wave: {
    id: 'intel_wave',
    category: 'intel',
    name: '偵察下波敵陣容',
    shortLabel: '查敵陣容',
    baseSuccessPct: 62,
    baseCaptureRiskPct: 24,
    baseCooldownHours: 14,
    description: '查明下波敵軍陣容與火力，並因提前佈防令下波敵軍攻擊 -8%。',
  },
  intel_facility: {
    id: 'intel_facility',
    category: 'intel',
    name: '偵察敵設施弱點',
    shortLabel: '查敵弱點',
    baseSuccessPct: 58,
    baseCaptureRiskPct: 26,
    baseCooldownHours: 14,
    description: '鎖定敵基地最脆弱／關鍵設施弱點，並為反攻提供破防加成。',
  },
  sabotage_delay: {
    id: 'sabotage_delay',
    category: 'sabotage',
    name: '干擾通訊・延遲波次',
    shortLabel: '延遲波次',
    baseSuccessPct: 52,
    baseCaptureRiskPct: 32,
    baseCooldownHours: 18,
    description: '擾亂敵軍調度 24h（拖慢敵發展並延遲敵襲），同時削弱下波敵軍。',
  },
  sabotage_facility: {
    id: 'sabotage_facility',
    category: 'sabotage',
    name: '潛入爆破・削弱敵設施',
    shortLabel: '爆破敵設施',
    baseSuccessPct: 46,
    baseCaptureRiskPct: 38,
    baseCooldownHours: 20,
    description: '重創敵方地下設施耐久並削弱敵基地開發度與軍費儲備。',
  },
};

export const MAX_SPY_TRAINING_LEVEL = 5;
export const SPY_TRAINING_COSTS: readonly number[] = [0, 800, 1500, 2400, 3600];

export interface SpyIntelReport {
  obtainedAtHour: number;
  expiresAtHour: number;
  nextWaveLabel: string;
  nextWaveUnits: string[];
  weakestFacilityId: string | null;
  weakestFacilityName: string | null;
  weakestFacilityHint: string;
  enemyDevSummary: string;
}

export type SpyReportKind =
  | 'player_success'
  | 'player_failed'
  | 'player_captured'
  | 'enemy_intercepted'
  | 'enemy_breached';

export interface SpyMissionReport {
  id: number;
  day: number;
  hour: number;
  kind: SpyReportKind;
  title: string;
  summary: string;
}

export interface SpySaveState {
  trainingLevel: number;
  cooldownHours: number;
  capturedCount: number;
  missionsCompleted: number;
  missionsFailed: number;
  waveDelayHours: number;
  activeIntel: SpyIntelReport | null;
  lastReport: SpyMissionReport | null;
  history: SpyMissionReport[];
  nextEnemySpyCheckHour: number;
  enemySpiesIntercepted: number;
  enemySpiesSucceeded: number;
  reportSeq: number;
}

export interface SpyMissionOdds {
  missionType: SpyMissionType;
  successPct: number;
  captureRiskPct: number;
  cooldownHours: number;
  cost: number;
}

export interface CounterSpyDefenseStatus {
  securityRoomCount: number;
  soldierCount: number;
  securityHeroesCount: number;
  hasInterrogationRoom: boolean;
  interceptPct: number;
}

export interface SpyHudSnapshot {
  trainingLevel: number;
  maxTrainingLevel: number;
  nextTrainingCost: number | null;
  cooldownHours: number;
  waveDelayHours: number;
  capturedCount: number;
  missionsCompleted: number;
  missionsFailed: number;
  enemySpiesIntercepted: number;
  enemySpiesSucceeded: number;
  activeIntel: (SpyIntelReport & { remainingHours: number }) | null;
  lastReport: SpyMissionReport | null;
  history: SpyMissionReport[];
  defense: CounterSpyDefenseStatus;
  oddsByFunding: Record<SpyFundingTier, Record<SpyMissionType, SpyMissionOdds>>;
}

export interface SpyDispatchOutcome {
  ok: boolean;
  insufficientFunds?: boolean;
  onCooldown?: boolean;
  succeeded: boolean;
  captured: boolean;
  costPaid: number;
  message: string;
  report?: SpyMissionReport;
  cutsceneHeader?: string;
  cutsceneLines?: string[];
  nextWaveHpMult?: number;
  nextWaveAtkMult?: number;
  sabotageBonusDelta?: number;
  rebellionDelta?: number;
}

export interface EnemySpyInfiltrationOutcome {
  triggered: boolean;
  intercepted: boolean;
  report?: SpyMissionReport;
  message?: string;
  cutsceneHeader?: string;
  cutsceneLines?: string[];
  fundsDelta?: number;
  roomDamage?: number;
  researchDelayHours?: number;
  rebellionDelta?: number;
}

const FACILITY_WEAKNESS_HINTS: Record<EnemyBaseFacility['type'], string> = {
  power: '動力命脈！破壞後敵基地擴張速度驟降 52%，軍費大跌。',
  command: '前線中樞！破壞可打亂敵軍指揮並重挫敵軍費儲備。',
  factory: '軍費引擎！破壞可切斷敵方大量資金與量產補給。',
  research: '暗黑科研！破壞可阻止敵軍研究升級與火力增幅。',
  security: '反間諜防線！破壞後可降低敵方警戒同減弱來襲步兵。',
  hangar: '巨獸核心！破壞可壓制巨大怪獸兵器出擊加成。',
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export class SpySystem {
  public state: SpySaveState;

  constructor() {
    this.state = this.createInitialState();
  }

  public createInitialState(): SpySaveState {
    return {
      trainingLevel: 1,
      cooldownHours: 0,
      capturedCount: 0,
      missionsCompleted: 0,
      missionsFailed: 0,
      waveDelayHours: 0,
      activeIntel: null,
      lastReport: null,
      history: [],
      nextEnemySpyCheckHour: 40,
      enemySpiesIntercepted: 0,
      enemySpiesSucceeded: 0,
      reportSeq: 1,
    };
  }

  public reset(): void {
    this.state = this.createInitialState();
  }

  public toSaveState(): SpySaveState {
    return {
      ...this.state,
      activeIntel: this.state.activeIntel
        ? {
            ...this.state.activeIntel,
            nextWaveUnits: [...this.state.activeIntel.nextWaveUnits],
          }
        : null,
      lastReport: this.state.lastReport ? { ...this.state.lastReport } : null,
      history: this.state.history.map((r) => ({ ...r })),
    };
  }

  public hydrateFromSave(saved?: Partial<SpySaveState> | null): void {
    const base = this.createInitialState();
    if (!saved || typeof saved !== 'object') {
      this.state = base;
      return;
    }
    this.state = {
      trainingLevel: clamp(
        Math.floor(typeof saved.trainingLevel === 'number' ? saved.trainingLevel : 1),
        1,
        MAX_SPY_TRAINING_LEVEL
      ),
      cooldownHours: Math.max(
        0,
        typeof saved.cooldownHours === 'number' && Number.isFinite(saved.cooldownHours)
          ? saved.cooldownHours
          : 0
      ),
      capturedCount: Math.max(0, Math.floor(saved.capturedCount ?? 0)),
      missionsCompleted: Math.max(0, Math.floor(saved.missionsCompleted ?? 0)),
      missionsFailed: Math.max(0, Math.floor(saved.missionsFailed ?? 0)),
      waveDelayHours: Math.max(
        0,
        typeof saved.waveDelayHours === 'number' && Number.isFinite(saved.waveDelayHours)
          ? saved.waveDelayHours
          : 0
      ),
      activeIntel:
        saved.activeIntel && typeof saved.activeIntel === 'object'
          ? {
              obtainedAtHour: saved.activeIntel.obtainedAtHour ?? 0,
              expiresAtHour: saved.activeIntel.expiresAtHour ?? 0,
              nextWaveLabel: String(saved.activeIntel.nextWaveLabel ?? ''),
              nextWaveUnits: Array.isArray(saved.activeIntel.nextWaveUnits)
                ? saved.activeIntel.nextWaveUnits.map((u) => String(u))
                : [],
              weakestFacilityId: saved.activeIntel.weakestFacilityId ?? null,
              weakestFacilityName: saved.activeIntel.weakestFacilityName ?? null,
              weakestFacilityHint: String(saved.activeIntel.weakestFacilityHint ?? ''),
              enemyDevSummary: String(saved.activeIntel.enemyDevSummary ?? ''),
            }
          : null,
      lastReport:
        saved.lastReport && typeof saved.lastReport === 'object'
          ? { ...saved.lastReport }
          : null,
      history: Array.isArray(saved.history)
        ? saved.history.slice(0, 6).map((r) => ({ ...r }))
        : [],
      nextEnemySpyCheckHour:
        typeof saved.nextEnemySpyCheckHour === 'number' &&
        Number.isFinite(saved.nextEnemySpyCheckHour)
          ? Math.max(12, saved.nextEnemySpyCheckHour)
          : base.nextEnemySpyCheckHour,
      enemySpiesIntercepted: Math.max(0, Math.floor(saved.enemySpiesIntercepted ?? 0)),
      enemySpiesSucceeded: Math.max(0, Math.floor(saved.enemySpiesSucceeded ?? 0)),
      reportSeq: Math.max(1, Math.floor(saved.reportSeq ?? 1)),
    };
  }

  public getNextTrainingCost(): number | null {
    if (this.state.trainingLevel >= MAX_SPY_TRAINING_LEVEL) return null;
    return SPY_TRAINING_COSTS[this.state.trainingLevel] ?? null;
  }

  public upgradeTraining(availableFunds: number): {
    ok: boolean;
    cost: number;
    newLevel: number;
    message: string;
  } {
    const cost = this.getNextTrainingCost();
    if (cost === null) {
      return {
        ok: false,
        cost: 0,
        newLevel: this.state.trainingLevel,
        message: `間諜訓練已經達到最高級（Lv.${MAX_SPY_TRAINING_LEVEL}）！`,
      };
    }
    if (availableFunds < cost) {
      return {
        ok: false,
        cost,
        newLevel: this.state.trainingLevel,
        message: `資金不足！升級間諜訓練 Lv.${this.state.trainingLevel + 1} 需要 ${cost.toLocaleString()} 萬元。`,
      };
    }
    this.state.trainingLevel += 1;
    return {
      ok: true,
      cost,
      newLevel: this.state.trainingLevel,
      message: `🕵️ 間諜訓練升級至 Lv.${this.state.trainingLevel}！任務成功率 +8%、被捕風險 -4%、任務冷卻縮短！`,
    };
  }

  public computeMissionOdds(
    missionType: SpyMissionType,
    fundingTier: SpyFundingTier,
    enemyAI: EnemyAISystem
  ): SpyMissionOdds {
    const def = SPY_MISSION_DEFS[missionType];
    const fund = SPY_FUNDING_CONFIGS[fundingTier];
    const mirror = enemyAI.ensureMirrorBase();
    const hasEnemySecurity = mirror.facilities.some(
      (f) => f.type === 'security' && f.built && !f.destroyed
    );
    const enemyVigilancePenalty = (mirror.developmentLevel - 1) * 3 + (hasEnemySecurity ? 6 : 0);

    const trainBonus = (this.state.trainingLevel - 1) * 8;
    const successPct = clamp(
      Math.round(def.baseSuccessPct + trainBonus + fund.successBonusPct - enemyVigilancePenalty),
      18,
      94
    );

    const trainRiskCut = (this.state.trainingLevel - 1) * 4;
    const captureRiskPct = clamp(
      Math.round(
        def.baseCaptureRiskPct -
          trainRiskCut -
          fund.captureRiskReductionPct +
          (hasEnemySecurity ? 6 : 0) +
          (mirror.developmentLevel - 1) * 2
      ),
      8,
      72
    );

    const cooldownHours = Math.max(
      6,
      Math.round(def.baseCooldownHours - (this.state.trainingLevel - 1) * 2)
    );

    return {
      missionType,
      successPct,
      captureRiskPct,
      cooldownHours,
      cost: fund.cost,
    };
  }

  public computeCounterSpyDefense(
    rooms: RoomInstance[],
    soldierCount: number,
    roster: PersonnelInstance[],
    securityEff = 1
  ): CounterSpyDefenseStatus {
    const operationalSecurityRooms = rooms.filter(
      (r) => r.type === 'security' && r.status === 'operational'
    );
    const securityRoomIds = new Set(operationalSecurityRooms.map((r) => r.id));
    const securityHeroesCount = roster.filter(
      (u) =>
        u.active &&
        u.category === 'hero' &&
        u.assignedRoomId !== null &&
        securityRoomIds.has(u.assignedRoomId)
    ).length;
    const hasInterrogationRoom = rooms.some(
      (r) => r.type === 'interrogation' && r.status === 'operational'
    );

    const eff = clamp(Number.isFinite(securityEff) ? securityEff : 1, 0.25, 1);
    const roomBonus = Math.min(36, Math.round(operationalSecurityRooms.length * 18 * eff));
    const soldierBonus = Math.min(36, Math.max(0, soldierCount) * 6);
    const heroBonus = Math.min(16, securityHeroesCount * 4);
    const trainBonus = (this.state.trainingLevel - 1) * 3;
    const interceptPct = clamp(18 + roomBonus + soldierBonus + heroBonus + trainBonus, 15, 92);

    return {
      securityRoomCount: operationalSecurityRooms.length,
      soldierCount: Math.max(0, soldierCount),
      securityHeroesCount,
      hasInterrogationRoom,
      interceptPct,
    };
  }

  public advanceTime(deltaGameHours: number, currentGameHours: number): void {
    if (deltaGameHours <= 0) return;
    if (this.state.cooldownHours > 0) {
      this.state.cooldownHours = Math.max(0, this.state.cooldownHours - deltaGameHours);
    }
    if (this.state.waveDelayHours > 0) {
      this.state.waveDelayHours = Math.max(0, this.state.waveDelayHours - deltaGameHours);
    }
    if (this.state.activeIntel && currentGameHours >= this.state.activeIntel.expiresAtHour) {
      this.state.activeIntel = null;
    }
  }

  public isWaveDelayed(): boolean {
    return this.state.waveDelayHours > 0.1;
  }

  private pushReport(
    gameHours: number,
    kind: SpyReportKind,
    title: string,
    summary: string
  ): SpyMissionReport {
    const totalH = Math.max(0, Math.floor(gameHours));
    const report: SpyMissionReport = {
      id: this.state.reportSeq,
      day: Math.floor(totalH / 24) + 1,
      hour: totalH % 24,
      kind,
      title,
      summary,
    };
    this.state.reportSeq += 1;
    this.state.lastReport = report;
    this.state.history.unshift(report);
    if (this.state.history.length > 6) {
      this.state.history.length = 6;
    }
    return report;
  }

  private buildIntelSnapshot(
    enemyAI: EnemyAISystem,
    gameHours: number,
    turretPower: number,
    wavesCleared: number
  ): SpyIntelReport {
    const day = Math.floor(Math.max(0, gameHours) / 24) + 1;
    const wave = enemyAI.buildNextIncomingWave(turretPower, { wavesCleared, day });
    const units = wave.enemies.map((e) => {
      const tag = e.size === 'giant' ? '巨型' : e.flying ? '飛行' : '地面';
      return `${e.name}（${tag}・HP ${e.hp}/ATK ${e.atk}）`;
    });

    const intactFacilities = enemyAI.getCounterattackFacilities();
    // 優先挑最關鍵或最低血量嘅設施作為弱點目標
    const priorityOrder: Record<EnemyBaseFacility['type'], number> = {
      power: 1,
      factory: 2,
      hangar: 3,
      command: 4,
      research: 5,
      security: 6,
    };
    const sorted = [...intactFacilities].sort((a, b) => {
      const ratioA = a.hp / Math.max(1, a.maxHp);
      const ratioB = b.hp / Math.max(1, b.maxHp);
      if (Math.abs(ratioA - ratioB) > 0.15) return ratioA - ratioB;
      return (priorityOrder[a.type] ?? 9) - (priorityOrder[b.type] ?? 9);
    });
    const weak = sorted[0] ?? null;
    const summary = enemyAI.getMirrorSummary();
    const res = enemyAI.getEnemyResourceSnapshot();

    return {
      obtainedAtHour: gameHours,
      expiresAtHour: gameHours + 48,
      nextWaveLabel: wave.label,
      nextWaveUnits: units,
      weakestFacilityId: weak?.id ?? null,
      weakestFacilityName: weak?.name ?? null,
      weakestFacilityHint: weak
        ? `${weak.name}（HP ${weak.hp}/${weak.maxHp}）：${FACILITY_WEAKNESS_HINTS[weak.type]}`
        : '敵方地下設施幾乎全毀，可直接準備總攻斬首！',
      enemyDevSummary: `${summary.codename} Lv.${summary.devLevel}（${summary.devPercent}%）｜軍費 ${res.warFunds}/${res.warFundsCap}（${res.stageLabel}）`,
    };
  }

  public dispatchMission(params: {
    missionType: SpyMissionType;
    fundingTier: SpyFundingTier;
    availableFunds: number;
    gameHours: number;
    turretPower: number;
    wavesCleared: number;
    enemyAI: EnemyAISystem;
    rng: () => number;
  }): SpyDispatchOutcome {
    const {
      missionType,
      fundingTier,
      availableFunds,
      gameHours,
      turretPower,
      wavesCleared,
      enemyAI,
      rng,
    } = params;

    if (this.state.cooldownHours > 0.1) {
      const rem = Math.ceil(this.state.cooldownHours);
      return {
        ok: false,
        onCooldown: true,
        succeeded: false,
        captured: false,
        costPaid: 0,
        message: `🕵️ 間諜網冷卻中，尚餘約 ${rem} 小時先可以再派人潛入！`,
      };
    }

    const odds = this.computeMissionOdds(missionType, fundingTier, enemyAI);
    if (availableFunds < odds.cost) {
      return {
        ok: false,
        insufficientFunds: true,
        succeeded: false,
        captured: false,
        costPaid: 0,
        message: `資金不足！【${SPY_FUNDING_CONFIGS[fundingTier].label}】需要 ${odds.cost.toLocaleString()} 萬元。`,
      };
    }

    const def = SPY_MISSION_DEFS[missionType];
    const roll = rng() * 100;
    const succeeded = roll < odds.successPct;

    if (succeeded) {
      this.state.missionsCompleted += 1;
      this.state.cooldownHours = odds.cooldownHours;

      if (missionType === 'intel_wave') {
        const intel = this.buildIntelSnapshot(enemyAI, gameHours, turretPower, wavesCleared);
        this.state.activeIntel = intel;
        const unitPreview = intel.nextWaveUnits.slice(0, 3).join('、');
        const summary = `成功截獲下波【${intel.nextWaveLabel}】陣容：${unitPreview}。我方提前佈防，下波敵軍 ATK -8%！`;
        const report = this.pushReport(gameHours, 'player_success', `情報成功・${def.shortLabel}`, summary);
        return {
          ok: true,
          succeeded: true,
          captured: false,
          costPaid: odds.cost,
          message: `🕵️ 情報到手！${summary}`,
          report,
          cutsceneHeader: '■ 間諜情報回傳 // 下波敵軍陣容鎖定',
          cutsceneLines: [
            `潛入組順利回報：下波敵軍【${intel.nextWaveLabel}】共 ${intel.nextWaveUnits.length} 支單位（${unitPreview}）。`,
            `敵基地狀態：${intel.enemyDevSummary}。我方已提前針對佈陣（下波敵軍攻擊 -8%）！`,
          ],
          nextWaveAtkMult: 0.92,
        };
      }

      if (missionType === 'intel_facility') {
        const intel = this.buildIntelSnapshot(enemyAI, gameHours, turretPower, wavesCleared);
        this.state.activeIntel = intel;
        const summary = `成功測繪敵基地弱點：${intel.weakestFacilityHint}（反攻破防加成 +1）`;
        const report = this.pushReport(gameHours, 'player_success', `情報成功・${def.shortLabel}`, summary);
        return {
          ok: true,
          succeeded: true,
          captured: false,
          costPaid: odds.cost,
          message: `🕵️ 弱點測繪完成！${summary}`,
          report,
          cutsceneHeader: '■ 間諜情報回傳 // 敵基地弱點鎖定',
          cutsceneLines: [
            `潛入組帶回敵基地結構圖：${intel.weakestFacilityHint}`,
            `所有反攻部隊已同步弱點座標，突襲與總攻破防火力獲得加成！`,
          ],
          sabotageBonusDelta: 1,
        };
      }

      if (missionType === 'sabotage_delay') {
        const delayAdd = 24;
        this.state.waveDelayHours = Math.min(72, this.state.waveDelayHours + delayAdd);
        const mirror = enemyAI.ensureMirrorBase();
        const drained = Math.min(mirror.warFunds ?? 0, 350);
        mirror.warFunds = Math.max(0, Math.round((mirror.warFunds ?? 0) - drained));
        const summary = `成功干擾敵軍通訊！敵方波次與擴張延遲 ${delayAdd}h（軍費 -${drained}），下波敵軍 HP -12%、ATK -10%！`;
        const report = this.pushReport(gameHours, 'player_success', `破壞成功・${def.shortLabel}`, summary);
        return {
          ok: true,
          succeeded: true,
          captured: false,
          costPaid: odds.cost,
          message: `💣 破壞大成功！${summary}`,
          report,
          cutsceneHeader: '■ 諜報破壞成功 // 敵軍通訊癱瘓',
          cutsceneLines: [
            `間諜成功喺敵方中繼站植入干擾程式，敵方擴張同襲擊節奏延遲 24 小時！`,
            `敵方前線補給混亂（軍費 -${drained}），下波來襲敵軍整體戰力大幅削弱！`,
          ],
          nextWaveHpMult: 0.88,
          nextWaveAtkMult: 0.9,
        };
      }

      // sabotage_facility
      const sabRes = enemyAI.sabotageFacilityBySpy(
        this.state.activeIntel?.weakestFacilityId ?? undefined,
        0.48 + (this.state.trainingLevel - 1) * 0.04
      );
      const summary = sabRes.message;
      const report = this.pushReport(gameHours, 'player_success', `破壞成功・${def.shortLabel}`, summary);
      return {
        ok: true,
        succeeded: true,
        captured: false,
        costPaid: odds.cost,
        message: `💣 ${summary}`,
        report,
        cutsceneHeader: '■ 諜報爆破成功 // 敵方設施受創',
        cutsceneLines: [
          sabRes.message,
          `突襲敵基地時該設施會維持受損狀態，趁勢反攻事半功倍！`,
        ],
        sabotageBonusDelta: 1,
      };
    }

    // 任務失敗：判定是否被捕
    this.state.missionsFailed += 1;
    const captureRoll = rng() * 100;
    const captured = captureRoll < odds.captureRiskPct;

    if (captured) {
      this.state.capturedCount += 1;
      const penaltyCooldown = odds.cooldownHours + 18;
      this.state.cooldownHours = penaltyCooldown;
      const mirror = enemyAI.ensureMirrorBase();
      mirror.warFunds = Math.min(
        mirror.warFundsCap ?? 2600,
        Math.round((mirror.warFunds ?? 0) + 150)
      );
      const summary = `間諜執行【${def.name}】失敗兼不幸被敵方保安捕獲！情報網需重整冷卻 ${penaltyCooldown}h，士氣微跌。`;
      const report = this.pushReport(gameHours, 'player_captured', `任務失敗・間諜被捕`, summary);
      return {
        ok: true,
        succeeded: false,
        captured: true,
        costPaid: odds.cost,
        message: `🚨 ${summary}`,
        report,
        cutsceneHeader: '▲ 緊急警報 // 我方間諜被捕',
        cutsceneLines: [
          `糟糕！派往敵基地執行【${def.name}】嘅間諜被敵方巡邏隊識破拘捕！`,
          `為免外洩秘密基地座標，情報網暫時靜默重整 ${penaltyCooldown} 小時（建議升級間諜訓練或加撥經費降低風險）。`,
        ],
        rebellionDelta: 4,
      };
    }

    this.state.cooldownHours = odds.cooldownHours;
    const summary = `間諜執行【${def.name}】遭敵方察覺，幸好及時撤離冇被捕（冷卻 ${odds.cooldownHours}h）。`;
    const report = this.pushReport(gameHours, 'player_failed', `任務失敗・安全撤離`, summary);
    return {
      ok: true,
      succeeded: false,
      captured: false,
      costPaid: odds.cost,
      message: `⚠ ${summary}`,
      report,
    };
  }

  /**
   * 隨時間檢查敵方派間諜滲透我方基地（保安室＋士兵＋駐守戰鬥員負責偵測攔截）
   */
  public checkEnemySpyInfiltration(params: {
    gameHours: number;
    missionId: number;
    rooms: RoomInstance[];
    soldierCount: number;
    roster: PersonnelInstance[];
    securityEff: number;
    enemyAI: EnemyAISystem;
    availableFunds: number;
    hasActiveResearch: boolean;
    rng: () => number;
  }): EnemySpyInfiltrationOutcome {
    const {
      gameHours,
      missionId,
      rooms,
      soldierCount,
      roster,
      securityEff,
      enemyAI,
      availableFunds,
      hasActiveResearch,
      rng,
    } = params;

    if (gameHours < this.state.nextEnemySpyCheckHour) {
      return { triggered: false, intercepted: false };
    }

    // 設定下一次敵方滲透檢查間隔（32–48h，隨關卡微調）
    const baseGap = Math.max(26, 38 - (missionId - 1) * 2);
    this.state.nextEnemySpyCheckHour = gameHours + baseGap + Math.floor(rng() * 14);

    // 若我方啱啱成功延遲敵波次，今次敵方間諜行動機率減半
    const mirror = enemyAI.ensureMirrorBase();
    let triggerChance = clamp(0.32 + (mirror.developmentLevel - 1) * 0.08, 0.3, 0.65);
    if (this.isWaveDelayed()) {
      triggerChance *= 0.5;
    }
    if (rng() >= triggerChance) {
      return { triggered: false, intercepted: false };
    }

    const defense = this.computeCounterSpyDefense(rooms, soldierCount, roster, securityEff);
    const intercepted = rng() * 100 < defense.interceptPct;

    if (intercepted) {
      this.state.enemySpiesIntercepted += 1;
      const bonusFunds = defense.hasInterrogationRoom ? 320 : 120;
      const detectorTag =
        defense.securityRoomCount > 0 && defense.soldierCount > 0
          ? `保安室（${defense.securityRoomCount}間）與巡邏士兵（${defense.soldierCount}名）`
          : defense.securityRoomCount > 0
            ? `保安室（${defense.securityRoomCount}間）`
            : defense.soldierCount > 0
              ? `巡邏士兵（${defense.soldierCount}名）`
              : '基地值班警戒組';
      const interrHint = defense.hasInterrogationRoom
        ? `押送尋問室審訊後繳獲黑金 +${bonusFunds} 萬！`
        : `沒收其隨身活動經費 +${bonusFunds} 萬！`;
      const summary = `${detectorTag}成功偵測並攔截敵方潛入間諜（攔截率 ${defense.interceptPct}%）！${interrHint}`;
      const report = this.pushReport(gameHours, 'enemy_intercepted', '反間諜成功・攔截敵諜', summary);
      return {
        triggered: true,
        intercepted: true,
        report,
        message: `🛡 反間諜捷報！${summary}`,
        cutsceneHeader: '★ 保安攔截 // 敵方間諜落網',
        cutsceneLines: [
          `${detectorTag}喺通道識破一名敵方間諜並即時拘捕（現時反間諜攔截率 ${defense.interceptPct}%）！`,
          `${interrHint} 全基地士氣微升！`,
        ],
        fundsDelta: bonusFunds,
        rebellionDelta: -3,
      };
    }

    // 攔截失敗：敵方間諜得手
    this.state.enemySpiesSucceeded += 1;
    const sabotageRoll = rng();
    let fundsDelta = 0;
    let roomDamage = 0;
    let researchDelayHours = 0;
    let rebellionDelta = 4;
    let detail = '';

    if (sabotageRoll < 0.42 && availableFunds >= 300) {
      const stolen = Math.min(Math.round(availableFunds * 0.14), 580);
      fundsDelta = -Math.max(220, stolen);
      detail = `被盜走機密經費 ${Math.abs(fundsDelta).toLocaleString()} 萬元`;
    } else if (sabotageRoll < 0.78) {
      roomDamage = 28;
      detail = '一間地下設施遭到微型炸彈破壞（受損 28 HP）';
    } else if (hasActiveResearch) {
      researchDelayHours = 3;
      detail = '研究室機密資料遭干擾（研究進度延誤 3h）';
    } else {
      rebellionDelta = 7;
      detail = '間諜散布謠言動搖軍心（反逆度 +7%）';
    }

    const hint =
      defense.securityRoomCount === 0
        ? '建議建造【保安室】並聘用【士兵】大幅提高攔截率！'
        : defense.soldierCount < 4
          ? '建議多聘【士兵】或派英雄駐守保安室強化反間諜防線！'
          : '可升級間諜訓練進一步強化反間諜警戒！';
    const summary = `敵方間諜繞過警戒潛入基地（攔截率 ${defense.interceptPct}%），${detail}！${hint}`;
    const report = this.pushReport(gameHours, 'enemy_breached', '保安失守・敵諜得手', summary);

    return {
      triggered: true,
      intercepted: false,
      report,
      message: `🚨 敵諜滲透警報！${summary}`,
      cutsceneHeader: '▲ SECURITY ALERT // 敵方間諜滲透得手',
      cutsceneLines: [
        `警報！一名敵方間諜避過巡邏滲入秘密基地，${detail}！`,
        `目前反間諜攔截率 ${defense.interceptPct}%（保安室 ${defense.securityRoomCount} 間・士兵 ${defense.soldierCount} 名）— ${hint}`,
      ],
      fundsDelta: fundsDelta !== 0 ? fundsDelta : undefined,
      roomDamage: roomDamage > 0 ? roomDamage : undefined,
      researchDelayHours: researchDelayHours > 0 ? researchDelayHours : undefined,
      rebellionDelta,
    };
  }

  public getHudSnapshot(params: {
    gameHours: number;
    rooms: RoomInstance[];
    soldierCount: number;
    roster: PersonnelInstance[];
    securityEff: number;
    enemyAI: EnemyAISystem;
  }): SpyHudSnapshot {
    const { gameHours, rooms, soldierCount, roster, securityEff, enemyAI } = params;
    const defense = this.computeCounterSpyDefense(rooms, soldierCount, roster, securityEff);

    const oddsByFunding = {} as Record<SpyFundingTier, Record<SpyMissionType, SpyMissionOdds>>;
    for (const tier of SPY_FUNDING_ORDER) {
      const byMission = {} as Record<SpyMissionType, SpyMissionOdds>;
      for (const m of SPY_MISSION_ORDER) {
        byMission[m] = this.computeMissionOdds(m, tier, enemyAI);
      }
      oddsByFunding[tier] = byMission;
    }

    const activeIntel =
      this.state.activeIntel && this.state.activeIntel.expiresAtHour > gameHours
        ? {
            ...this.state.activeIntel,
            nextWaveUnits: [...this.state.activeIntel.nextWaveUnits],
            remainingHours: Math.max(1, Math.ceil(this.state.activeIntel.expiresAtHour - gameHours)),
          }
        : null;

    return {
      trainingLevel: this.state.trainingLevel,
      maxTrainingLevel: MAX_SPY_TRAINING_LEVEL,
      nextTrainingCost: this.getNextTrainingCost(),
      cooldownHours: Math.ceil(this.state.cooldownHours),
      waveDelayHours: Math.ceil(this.state.waveDelayHours),
      capturedCount: this.state.capturedCount,
      missionsCompleted: this.state.missionsCompleted,
      missionsFailed: this.state.missionsFailed,
      enemySpiesIntercepted: this.state.enemySpiesIntercepted,
      enemySpiesSucceeded: this.state.enemySpiesSucceeded,
      activeIntel,
      lastReport: this.state.lastReport ? { ...this.state.lastReport } : null,
      history: this.state.history.slice(0, 4).map((r) => ({ ...r })),
      defense,
      oddsByFunding,
    };
  }
}
