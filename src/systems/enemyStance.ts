/**
 * 批28：敵人攻防節奏狀態機（counterattack / defensive）
 *
 * 設計原則：
 * - 兩態狀態機：
 *   - `counterattack`（反擊態勢）：玩家攻勢弱或基地空虛時進入，冷卻結束後觸發敵人反擊波；
 *     發動後進入冷卻（COUNTERATTACK_COOLDOWN_MS），絕不無限刷兵。
 *   - `defensive`（防守增援）：玩家攻勢強／壓制敵基地時進入，敵方轉為防守增援、唔出反擊波；
 *     冷卻結束後觸發一次防守增援（補充敵基地防線／軍費）並進入防守冷卻。
 * - 狀態評估節流（STANCE_EVAL_INTERVAL_MS = 1000ms）＋量測（evalCount / lastEvalDurationMs），
 *   避免熱迴圈每幀重複計算，且不依賴 setTimeout 或外部 cache 拐杖。
 */

export type EnemyStance = 'counterattack' | 'defensive';

export interface EnemyStanceEvalInput {
  /** 模擬時間（毫秒） */
  simTimeMs: number;
  /** 經過的模擬毫秒數（用於冷卻倒數與節流計時） */
  deltaMs: number;
  /** 玩家目前是否處於戰鬥中（戰鬥中暫停反擊波觸發，避免疊波刷兵） */
  inBattle: boolean;
  /** 玩家可出擊英雄數 */
  aliveHeroCount: number;
  /** 玩家英雄平均血量比例（0..1） */
  heroAvgHpRatio: number;
  /** 玩家已部署／存活巨機數 */
  aliveGiantCount: number;
  /** 玩家反攻就緒度（0..100） */
  counterattackReadinessPct: number;
  /** 敵方基地目前血量比例（0..1） */
  enemyBaseHpRatio: number;
  /** 敵方完好設施數 */
  enemyIntactFacilities: number;
  /** 敵方總設施數 */
  enemyTotalFacilities: number;
  /** 玩家基地防禦力（砲台總火力） */
  playerTurretPower: number;
  /** 玩家保安室駐守人數 */
  playerSecurityAssigned: number;
  /** 玩家有效陷阱數 */
  playerActiveTrapCount: number;
  /** 玩家是否有運作中保安室 */
  hasOperationalSecurity: boolean;
}

export interface EnemyStanceTickResult {
  evaluated: boolean;
  stanceChanged: boolean;
  previousStance: EnemyStance;
  stance: EnemyStance;
  triggerCounterattackWave: boolean;
  triggerDefensiveReinforce: boolean;
  notification: string | null;
}

export interface EnemyStanceSnapshot {
  stance: EnemyStance;
  stanceLabel: string;
  cooldownRemainingMs: number;
  cooldownTotalMs: number;
  cooldownSec: number;
  playerOffenseScore: number;
  baseVulnerabilityScore: number;
  reason: string;
  wavesTriggered: number;
  reinforcementsTriggered: number;
  evalCount: number;
  lastEvalDurationMs: number;
  forced: boolean;
}

export const STANCE_EVAL_INTERVAL_MS = 1000;
export const COUNTERATTACK_COOLDOWN_MS = 90_000;
export const DEFENSIVE_REINFORCE_COOLDOWN_MS = 60_000;
/** 玩家剛進攻敵基後的壓制記憶窗（毫秒） */
const RECENT_PRESSURE_DECAY_MS = 45_000;

function clamp100(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export class EnemyStanceSystem {
  private stance: EnemyStance = 'counterattack';
  private cooldownRemainingMs = 35_000; // 開局先給玩家緩衝，避免一開場就反擊
  private cooldownTotalMs = COUNTERATTACK_COOLDOWN_MS;
  private evalAccumMs = 0;

  private playerOffenseScore = 30;
  private baseVulnerabilityScore = 50;
  private reason = '開局警戒期，敵方觀察我方防務';

  private recentPlayerAssaultUntilMs = 0;
  private forcedUntilMs = 0;

  private wavesTriggered = 0;
  private reinforcementsTriggered = 0;
  private evalCount = 0;
  private lastEvalDurationMs = 0;

  public reset(): void {
    this.stance = 'counterattack';
    this.cooldownRemainingMs = 35_000;
    this.cooldownTotalMs = COUNTERATTACK_COOLDOWN_MS;
    this.evalAccumMs = 0;
    this.playerOffenseScore = 30;
    this.baseVulnerabilityScore = 50;
    this.reason = '開局警戒期，敵方觀察我方防務';
    this.recentPlayerAssaultUntilMs = 0;
    this.forcedUntilMs = 0;
    this.wavesTriggered = 0;
    this.reinforcementsTriggered = 0;
    this.evalCount = 0;
    this.lastEvalDurationMs = 0;
  }

  /**
   * 玩家主動突襲／總攻敵方基地時呼叫：即時標記強壓制，迫使敵方轉入防守增援
   */
  public notifyPlayerAssaultOnEnemyBase(simTimeMs: number): void {
    this.recentPlayerAssaultUntilMs = simTimeMs + RECENT_PRESSURE_DECAY_MS;
    if (this.stance !== 'defensive') {
      this.stance = 'defensive';
      this.cooldownTotalMs = DEFENSIVE_REINFORCE_COOLDOWN_MS;
      this.cooldownRemainingMs = Math.max(this.cooldownRemainingMs, 15_000);
      this.reason = '我方壓迫敵方基地，敵軍收縮轉為防守增援';
    }
  }

  /**
   * devMode 強制切換敵人態勢，立即生效並短暫鎖定避免下一秒被自動評估覆蓋
   */
  public forceStance(
    target: EnemyStance,
    simTimeMs: number,
    options?: { triggerImmediately?: boolean }
  ): EnemyStanceTickResult {
    const previousStance = this.stance;
    this.stance = target;
    this.forcedUntilMs = simTimeMs + 30_000;
    const triggerNow = options?.triggerImmediately ?? true;

    if (target === 'counterattack') {
      this.cooldownTotalMs = COUNTERATTACK_COOLDOWN_MS;
      this.cooldownRemainingMs = triggerNow ? COUNTERATTACK_COOLDOWN_MS : 0;
      this.reason = 'DEV 強制切換：敵軍進入反擊態勢';
      if (triggerNow) {
        this.wavesTriggered += 1;
      }
      return {
        evaluated: true,
        stanceChanged: previousStance !== target,
        previousStance,
        stance: target,
        triggerCounterattackWave: triggerNow,
        triggerDefensiveReinforce: false,
        notification: '⚔ 敵人態勢切換【反擊波】：偵測到敵軍發動反擊攻勢！',
      };
    }

    this.cooldownTotalMs = DEFENSIVE_REINFORCE_COOLDOWN_MS;
    this.cooldownRemainingMs = DEFENSIVE_REINFORCE_COOLDOWN_MS;
    this.reason = 'DEV 強制切換：敵軍轉入防守增援（停止反擊波）';
    if (triggerNow) {
      this.reinforcementsTriggered += 1;
    }
    return {
      evaluated: true,
      stanceChanged: previousStance !== target,
      previousStance,
      stance: target,
      triggerCounterattackWave: false,
      triggerDefensiveReinforce: triggerNow,
      notification: '🛡 敵人態勢切換【防守增援】：敵軍收縮防線並調派增援，暫停反擊波！',
    };
  }

  public tick(input: EnemyStanceEvalInput): EnemyStanceTickResult {
    const prevStance = this.stance;
    const empty: EnemyStanceTickResult = {
      evaluated: false,
      stanceChanged: false,
      previousStance: prevStance,
      stance: this.stance,
      triggerCounterattackWave: false,
      triggerDefensiveReinforce: false,
      notification: null,
    };

    if (input.deltaMs <= 0) return empty;

    // 戰鬥進行中不推進反擊波冷卻，防止戰鬥未完就刷出下一波
    if (!input.inBattle && this.cooldownRemainingMs > 0) {
      this.cooldownRemainingMs = Math.max(0, this.cooldownRemainingMs - input.deltaMs);
    }

    this.evalAccumMs += input.deltaMs;
    if (this.evalAccumMs < STANCE_EVAL_INTERVAL_MS) {
      return empty;
    }
    this.evalAccumMs %= STANCE_EVAL_INTERVAL_MS;

    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.evalCount += 1;

    // 1. 計算玩家攻勢分數（0..100）
    const pressureBonus = input.simTimeMs < this.recentPlayerAssaultUntilMs ? 35 : 0;
    const enemyDamagePressure = Math.round((1 - Math.max(0, Math.min(1, input.enemyBaseHpRatio))) * 35);
    const enemyFacilityRatio =
      input.enemyTotalFacilities > 0
        ? input.enemyIntactFacilities / input.enemyTotalFacilities
        : 1;
    const facilityLossPressure = Math.round((1 - enemyFacilityRatio) * 20);
    const forceOffense =
      Math.min(24, input.aliveHeroCount * 6) * Math.max(0.3, input.heroAvgHpRatio) +
      Math.min(18, input.aliveGiantCount * 10) +
      input.counterattackReadinessPct * 0.25;

    this.playerOffenseScore = clamp100(
      forceOffense + pressureBonus + enemyDamagePressure + facilityLossPressure
    );

    // 2. 計算我方基地空虛／脆弱分數（0..100，越高代表越空虛）
    const turretDef = Math.min(35, input.playerTurretPower * 4.5);
    const secDef =
      (input.hasOperationalSecurity ? 20 : 0) + Math.min(25, input.playerSecurityAssigned * 6);
    const trapDef = Math.min(20, input.playerActiveTrapCount * 4);
    const heroGuardDef = Math.min(20, input.aliveHeroCount * 4 * input.heroAvgHpRatio);
    const defenseTotal = turretDef + secDef + trapDef + heroGuardDef;
    this.baseVulnerabilityScore = clamp100(100 - defenseTotal);

    // 3. 兩態轉換（附遲滯帶避免邊界震盪；若為 dev 強制鎖定期則保留現態）
    let stanceChanged = false;
    let notification: string | null = null;
    const isForced = input.simTimeMs < this.forcedUntilMs;

    if (!isForced) {
      const playerPressingEnemy =
        this.playerOffenseScore >= 62 ||
        input.simTimeMs < this.recentPlayerAssaultUntilMs ||
        input.enemyBaseHpRatio <= 0.72;
      const playerWeakOrExposed =
        this.playerOffenseScore <= 46 || this.baseVulnerabilityScore >= 58;

      if (this.stance === 'counterattack' && playerPressingEnemy) {
        this.stance = 'defensive';
        stanceChanged = true;
        this.cooldownTotalMs = DEFENSIVE_REINFORCE_COOLDOWN_MS;
        this.cooldownRemainingMs = Math.max(this.cooldownRemainingMs, 18_000);
        this.reason = '我方攻勢強勁壓迫敵基，敵軍轉為防守增援（不出反擊波）';
        notification = '🛡 敵人態勢轉為【防守增援】：我方攻勢壓制敵基，敵軍停止反擊波並調兵固守！';
      } else if (this.stance === 'defensive' && playerWeakOrExposed && !playerPressingEnemy) {
        this.stance = 'counterattack';
        stanceChanged = true;
        this.cooldownTotalMs = COUNTERATTACK_COOLDOWN_MS;
        this.cooldownRemainingMs = Math.max(this.cooldownRemainingMs, 20_000);
        this.reason =
          this.baseVulnerabilityScore >= 58
            ? '我方基地防務空虛，敵軍伺機發動反擊波'
            : '我方攻勢減弱，敵軍轉入反擊態勢';
        notification = `⚔ 敵人態勢轉為【反擊準備】：${this.reason}！`;
      } else if (this.stance === 'counterattack') {
        this.reason =
          this.baseVulnerabilityScore >= 58
            ? '基地空虛（防禦不足），敵軍正蓄勢反擊'
            : '攻勢偏弱，敵軍維持反擊態勢';
      } else {
        this.reason = '我方壓制敵基地，敵軍專注防守增援';
      }
    }

    // 4. 冷卻歸零時執行對應態勢行動（且唔喺戰鬥中先觸發）
    let triggerCounterattackWave = false;
    let triggerDefensiveReinforce = false;

    if (!input.inBattle && this.cooldownRemainingMs <= 0) {
      if (this.stance === 'counterattack') {
        triggerCounterattackWave = true;
        this.wavesTriggered += 1;
        this.cooldownTotalMs = COUNTERATTACK_COOLDOWN_MS;
        this.cooldownRemainingMs = COUNTERATTACK_COOLDOWN_MS;
        notification = '🚨 敵軍反擊波發動！趁我方攻勢薄弱／基地空虛發起突襲！';
      } else {
        triggerDefensiveReinforce = true;
        this.reinforcementsTriggered += 1;
        this.cooldownTotalMs = DEFENSIVE_REINFORCE_COOLDOWN_MS;
        this.cooldownRemainingMs = DEFENSIVE_REINFORCE_COOLDOWN_MS;
        notification = '🛡 敵軍防守增援完成：敵基地強化防線與駐軍（未派出反擊波）。';
      }
    }

    if (typeof performance !== 'undefined') {
      this.lastEvalDurationMs = Math.round((performance.now() - t0) * 1000) / 1000;
    }

    return {
      evaluated: true,
      stanceChanged,
      previousStance: prevStance,
      stance: this.stance,
      triggerCounterattackWave,
      triggerDefensiveReinforce,
      notification,
    };
  }

  public getSnapshot(simTimeMs = 0): EnemyStanceSnapshot {
    return {
      stance: this.stance,
      stanceLabel: this.stance === 'counterattack' ? '反擊態勢' : '防守增援',
      cooldownRemainingMs: Math.round(this.cooldownRemainingMs),
      cooldownTotalMs: this.cooldownTotalMs,
      cooldownSec: Math.ceil(this.cooldownRemainingMs / 1000),
      playerOffenseScore: this.playerOffenseScore,
      baseVulnerabilityScore: this.baseVulnerabilityScore,
      reason: this.reason,
      wavesTriggered: this.wavesTriggered,
      reinforcementsTriggered: this.reinforcementsTriggered,
      evalCount: this.evalCount,
      lastEvalDurationMs: this.lastEvalDurationMs,
      forced: simTimeMs > 0 && simTimeMs < this.forcedUntilMs,
    };
  }
}
