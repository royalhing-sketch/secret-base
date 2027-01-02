/**
 * 批27 突發事件系統（SuddenEventSystem）
 *
 * 規格要點：
 * 1. 事件彈出時遊戲時間照行唔暫停；must-have 彈窗期間自動降速至 0.25x，關閉回復原速；
 *    nice-to-have 純通知唔降速（架構完整支援分級）。
 * 2. Must-have 四事件：
 *    - invasion_warning：敵人出發前 30 秒遊戲時間預警（方向＋規模），唔回應照入侵
 *    - resource_crisis：電力／糧食任一跌破上限 20% 彈窗一次，回復 >= 20% 後再跌破先再彈（hysteresis）
 *    - facility_fault：隨機一間已建成房間停工（最多同時一間，每遊戲日約 8% 機會，戰鬥中唔觸發），工程師到達修復倒數後回復 operational
 *    - hero_injured：戰鬥中英雄血量跌破 30% 彈窗（附撤退快捷掣），每場戰鬥每位英雄只彈一次
 * 3. 同一時間最多一個 must-have 彈窗，後續排隊唔疊窗、唔遺失。
 * 4. 熱路徑守則：定期檢查以 250ms 節流執行，附實測檢查耗時 telemetry。
 */

export type SuddenEventTier = 'must_have' | 'nice_to_have';

export type SuddenEventType =
  | 'invasion_warning'
  | 'resource_crisis'
  | 'facility_fault'
  | 'hero_injured';

export type SuddenEventActionId =
  | 'open_defense'
  | 'open_build'
  | 'dispatch_engineer'
  | 'retreat_hero'
  | 'dismiss';

export interface SuddenEventAction {
  id: SuddenEventActionId;
  label: string;
  hint?: string;
  primary?: boolean;
  payload?: Record<string, unknown>;
}

export interface SuddenEventModalPayload {
  uid: string;
  type: SuddenEventType;
  tier: SuddenEventTier;
  severity: 'info' | 'warning' | 'crisis';
  header: string;
  title: string;
  description: string;
  badgeText?: string;
  meta?: Record<string, unknown>;
  actions: SuddenEventAction[];
  createdAtSimMs: number;
}

export interface PendingInvasionState {
  direction: string;
  enemyCount: number;
  enemySummary: string;
  waveLabel: string;
  remainingGameMs: number;
  totalGameMs: number;
  triggeredFromDev: boolean;
}

export interface FacilityFaultState {
  roomId: number;
  roomName: string;
  roomType: string;
  tx: number;
  ty: number;
  engineerDispatched: boolean;
  engineerArrived: boolean;
  repairRemainingMs: number;
  repairTotalMs: number;
}

export interface SuddenEventCheckContext {
  simTimeMs: number;
  gameHours: number;
  inCombat: boolean;
  battleSessionId: number;
  /** 電力比例 0..1 */
  powerRatio: number;
  powerLabel: string;
  /** 糧食比例 0..1 */
  foodRatio: number;
  foodCurrent: number;
  foodMax: number;
  /** 戰鬥中我方英雄血量清單（僅戰鬥中非空） */
  battleHeroes: ReadonlyArray<{
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    retreated?: boolean;
  }>;
  /** 可發生故障嘅已建成運作中房間候選 */
  faultCandidateRooms: ReadonlyArray<{
    id: number;
    type: string;
    name: string;
    tx: number;
    ty: number;
  }>;
  rng: () => number;
}

export interface SuddenEventCheckResult {
  ran: boolean;
  durationMs: number;
  newlyShownModal: SuddenEventModalPayload | null;
  newlyQueuedCount: number;
  niceToHaveNotices: SuddenEventModalPayload[];
  faultedRoomId: number | null;
}

export interface SuddenEventTelemetry {
  activeModalType: SuddenEventType | null;
  activeModalUid: string | null;
  activeModalTier: SuddenEventTier | null;
  queueLength: number;
  queuedTypes: SuddenEventType[];
  timeScale: number;
  checkThrottleMs: number;
  totalChecks: number;
  lastCheckDurationMs: number;
  avgCheckDurationMs: number;
  maxCheckDurationMs: number;
  powerCrisisArmed: boolean;
  foodCrisisArmed: boolean;
  pendingInvasion: PendingInvasionState | null;
  facilityFault: FacilityFaultState | null;
  alertedHeroIds: string[];
  triggeredCount: number;
}

export const SUDDEN_EVENT_CONSTANTS = {
  MUST_HAVE_SLOWDOWN_SCALE: 0.25,
  CHECK_THROTTLE_MS: 250,
  INVASION_WARNING_GAME_MS: 30_000,
  RESOURCE_CRISIS_THRESHOLD: 0.2,
  RESOURCE_CRISIS_GRACE_SIM_MS: 180_000,
  FACILITY_FAULT_DAILY_CHANCE: 0.08,
  FACILITY_REPAIR_GAME_MS: 6_000,
  HERO_INJURED_THRESHOLD: 0.3,
} as const;

export function normalizeSuddenEventType(input: string): SuddenEventType | null {
  const key = input.trim().toLowerCase();
  if (key === 'invasion_warning' || key === 'invasion') return 'invasion_warning';
  if (key === 'resource_crisis' || key === 'resource' || key === 'power' || key === 'food') {
    return 'resource_crisis';
  }
  if (key === 'facility_fault' || key === 'facility' || key === 'fault') {
    return 'facility_fault';
  }
  if (key === 'hero_injured' || key === 'hero' || key === 'injured') {
    return 'hero_injured';
  }
  return null;
}

export class SuddenEventSystem {
  private activeModal: SuddenEventModalPayload | null = null;
  private queue: SuddenEventModalPayload[] = [];
  private uidSeq = 1;

  // 節流與量測
  private checkAccumMs = 0;
  private totalChecks = 0;
  private totalCheckDurationMs = 0;
  private lastCheckDurationMs = 0;
  private maxCheckDurationMs = 0;
  private triggeredCount = 0;

  // 電力／糧食 hysteresis
  // 開局寬限：初始未武裝，首次回復 >=20% 先武裝；寬限期後仍低水位先補彈一次
  private powerCrisisArmed = false;
  private foodCrisisArmed = false;
  private powerGraceWarned = false;
  private foodGraceWarned = false;

  // 入侵 30 秒預警
  private pendingInvasion: PendingInvasionState | null = null;

  // 設施故障（最多同時一間，按遊戲日判定）
  private facilityFault: FacilityFaultState | null = null;
  private lastFaultRollDay = 1;

  // 英雄受傷（每場戰鬥每位只彈一次）
  private trackedBattleSessionId = -1;
  private alertedHeroIds = new Set<string>();

  public reset(): void {
    this.activeModal = null;
    this.queue = [];
    this.checkAccumMs = 0;
    this.totalChecks = 0;
    this.totalCheckDurationMs = 0;
    this.lastCheckDurationMs = 0;
    this.maxCheckDurationMs = 0;
    this.triggeredCount = 0;
    this.powerCrisisArmed = false;
    this.foodCrisisArmed = false;
    this.powerGraceWarned = false;
    this.foodGraceWarned = false;
    this.pendingInvasion = null;
    this.facilityFault = null;
    this.lastFaultRollDay = 1;
    this.trackedBattleSessionId = -1;
    this.alertedHeroIds.clear();
  }

  /**
   * 當前模擬時間倍率：must-have 彈窗開啟期間回傳 0.25，否則回傳 1.0。
   * nice-to-have 通知永不改變倍率。
   */
  public getTimeScale(): number {
    if (this.activeModal && this.activeModal.tier === 'must_have') {
      return SUDDEN_EVENT_CONSTANTS.MUST_HAVE_SLOWDOWN_SCALE;
    }
    return 1;
  }

  public getActiveModal(): SuddenEventModalPayload | null {
    return this.activeModal;
  }

  public getQueueLength(): number {
    return this.queue.length;
  }

  public getPendingInvasion(): PendingInvasionState | null {
    return this.pendingInvasion;
  }

  public clearPendingInvasion(): void {
    this.pendingInvasion = null;
  }

  public getFacilityFault(): FacilityFaultState | null {
    return this.facilityFault;
  }

  public markEngineerDispatched(): void {
    if (this.facilityFault) {
      this.facilityFault.engineerDispatched = true;
    }
  }

  public markEngineerArrived(): void {
    if (this.facilityFault) {
      this.facilityFault.engineerDispatched = true;
      this.facilityFault.engineerArrived = true;
    }
  }

  public clearFacilityFault(): void {
    this.facilityFault = null;
  }

  public getTelemetry(): SuddenEventTelemetry {
    return {
      activeModalType: this.activeModal?.type ?? null,
      activeModalUid: this.activeModal?.uid ?? null,
      activeModalTier: this.activeModal?.tier ?? null,
      queueLength: this.queue.length,
      queuedTypes: this.queue.map((e) => e.type),
      timeScale: this.getTimeScale(),
      checkThrottleMs: SUDDEN_EVENT_CONSTANTS.CHECK_THROTTLE_MS,
      totalChecks: this.totalChecks,
      lastCheckDurationMs: Math.round(this.lastCheckDurationMs * 1000) / 1000,
      avgCheckDurationMs:
        this.totalChecks > 0
          ? Math.round((this.totalCheckDurationMs / this.totalChecks) * 1000) / 1000
          : 0,
      maxCheckDurationMs: Math.round(this.maxCheckDurationMs * 1000) / 1000,
      powerCrisisArmed: this.powerCrisisArmed,
      foodCrisisArmed: this.foodCrisisArmed,
      pendingInvasion: this.pendingInvasion ? { ...this.pendingInvasion } : null,
      facilityFault: this.facilityFault ? { ...this.facilityFault } : null,
      alertedHeroIds: Array.from(this.alertedHeroIds),
      triggeredCount: this.triggeredCount,
    };
  }

  /**
   * 排入事件：must-have 嚴格遵守同時最多一個彈窗，第二個進入排隊唔疊窗、唔遺失；
   * nice-to-have 直接作為非阻塞通知回傳，唔入 must-have 隊列、唔降速。
   */
  public enqueueEvent(
    event: Omit<SuddenEventModalPayload, 'uid'>
  ): {
    payload: SuddenEventModalPayload;
    shownImmediately: boolean;
    queued: boolean;
  } {
    const payload: SuddenEventModalPayload = {
      ...event,
      uid: `se_${this.uidSeq++}_${event.type}`,
    };
    this.triggeredCount += 1;

    if (payload.tier === 'nice_to_have') {
      return { payload, shownImmediately: true, queued: false };
    }

    if (this.activeModal === null) {
      this.activeModal = payload;
      return { payload, shownImmediately: true, queued: false };
    }

    this.queue.push(payload);
    return { payload, shownImmediately: false, queued: true };
  }

  /**
   * 關閉當前彈窗並自動取出排隊中嘅下一個 must-have 事件（如有）。
   */
  public dismissActiveModal(uid?: string): {
    dismissed: SuddenEventModalPayload | null;
    nextModal: SuddenEventModalPayload | null;
  } {
    if (!this.activeModal) {
      return { dismissed: null, nextModal: null };
    }
    if (uid && this.activeModal.uid !== uid) {
      return { dismissed: null, nextModal: this.activeModal };
    }
    const dismissed = this.activeModal;
    this.activeModal = this.queue.length > 0 ? (this.queue.shift() ?? null) : null;
    return { dismissed, nextModal: this.activeModal };
  }

  /**
   * 推進預警倒數與設施維修倒數（使用已經過速度與 0.25x 降速縮放嘅遊戲時間 simDeltaMs）。
   */
  public advanceTimers(simDeltaMs: number): {
    invasionReadyToLaunch: PendingInvasionState | null;
    repairedRoomId: number | null;
  } {
    let invasionReadyToLaunch: PendingInvasionState | null = null;
    let repairedRoomId: number | null = null;

    if (simDeltaMs <= 0) {
      return { invasionReadyToLaunch, repairedRoomId };
    }

    if (this.pendingInvasion) {
      this.pendingInvasion.remainingGameMs = Math.max(
        0,
        this.pendingInvasion.remainingGameMs - simDeltaMs
      );
      if (this.pendingInvasion.remainingGameMs <= 0) {
        invasionReadyToLaunch = { ...this.pendingInvasion };
        this.pendingInvasion = null;
      }
    }

    if (this.facilityFault && this.facilityFault.engineerArrived) {
      this.facilityFault.repairRemainingMs = Math.max(
        0,
        this.facilityFault.repairRemainingMs - simDeltaMs
      );
      if (this.facilityFault.repairRemainingMs <= 0) {
        repairedRoomId = this.facilityFault.roomId;
        this.facilityFault = null;
      }
    }

    return { invasionReadyToLaunch, repairedRoomId };
  }

  /**
   * 節流檢查（每 250ms 執行一次），避免每幀全掃熱路徑。
   */
  public tickThrottledChecks(
    realDeltaMs: number,
    ctx: SuddenEventCheckContext
  ): SuddenEventCheckResult {
    this.checkAccumMs += realDeltaMs;
    if (this.checkAccumMs < SUDDEN_EVENT_CONSTANTS.CHECK_THROTTLE_MS) {
      return {
        ran: false,
        durationMs: 0,
        newlyShownModal: null,
        newlyQueuedCount: 0,
        niceToHaveNotices: [],
        faultedRoomId: null,
      };
    }
    this.checkAccumMs = this.checkAccumMs % SUDDEN_EVENT_CONSTANTS.CHECK_THROTTLE_MS;

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let newlyShownModal: SuddenEventModalPayload | null = null;
    let newlyQueuedCount = 0;
    const niceToHaveNotices: SuddenEventModalPayload[] = [];
    let faultedRoomId: number | null = null;

    const pushMustHave = (evt: Omit<SuddenEventModalPayload, 'uid'>): void => {
      const res = this.enqueueEvent(evt);
      if (res.shownImmediately) {
        newlyShownModal = res.payload;
      } else if (res.queued) {
        newlyQueuedCount += 1;
      }
    };

    // 1. 電力／糧食危機（hysteresis：<20% 觸發一次，>=20% 回復後重新武裝）
    const graceOver = ctx.simTimeMs >= SUDDEN_EVENT_CONSTANTS.RESOURCE_CRISIS_GRACE_SIM_MS;
    if (ctx.powerRatio >= SUDDEN_EVENT_CONSTANTS.RESOURCE_CRISIS_THRESHOLD) {
      this.powerCrisisArmed = true;
    } else if (this.powerCrisisArmed || (graceOver && !this.powerGraceWarned)) {
      this.powerGraceWarned = true;
      this.powerCrisisArmed = false;
      pushMustHave(
        this.buildResourceCrisisEvent({
          kind: 'power',
          ratio: ctx.powerRatio,
          detailLabel: ctx.powerLabel,
          simTimeMs: ctx.simTimeMs,
        })
      );
    }

    if (ctx.foodRatio >= SUDDEN_EVENT_CONSTANTS.RESOURCE_CRISIS_THRESHOLD) {
      this.foodCrisisArmed = true;
    } else if (this.foodCrisisArmed || (graceOver && !this.foodGraceWarned)) {
      this.foodGraceWarned = true;
      this.foodCrisisArmed = false;
      pushMustHave(
        this.buildResourceCrisisEvent({
          kind: 'food',
          ratio: ctx.foodRatio,
          detailLabel: `${Math.round(ctx.foodCurrent)}t / ${Math.round(ctx.foodMax)}t`,
          simTimeMs: ctx.simTimeMs,
        })
      );
    }

    // 2. 英雄受傷（戰鬥中血量 < 30%，每場戰鬥每位英雄只彈一次）
    if (ctx.battleSessionId !== this.trackedBattleSessionId) {
      this.trackedBattleSessionId = ctx.battleSessionId;
      this.alertedHeroIds.clear();
    }
    if (ctx.inCombat && ctx.battleHeroes.length > 0) {
      for (let i = 0; i < ctx.battleHeroes.length; i += 1) {
        const h = ctx.battleHeroes[i]!;
        if (h.retreated || h.hp <= 0 || h.maxHp <= 0) continue;
        const ratio = h.hp / h.maxHp;
        if (
          ratio < SUDDEN_EVENT_CONSTANTS.HERO_INJURED_THRESHOLD &&
          !this.alertedHeroIds.has(h.id)
        ) {
          this.alertedHeroIds.add(h.id);
          pushMustHave(
            this.buildHeroInjuredEvent({
              heroId: h.id,
              heroName: h.name,
              hp: Math.round(h.hp),
              maxHp: Math.round(h.maxHp),
              simTimeMs: ctx.simTimeMs,
            })
          );
        }
      }
    }

    // 3. 設施故障（每遊戲日約 8% 機會，最多同時一間，戰鬥中唔觸發）
    const currentDay = Math.floor(ctx.gameHours / 24) + 1;
    if (currentDay > this.lastFaultRollDay) {
      this.lastFaultRollDay = currentDay;
      if (
        !ctx.inCombat &&
        this.facilityFault === null &&
        ctx.faultCandidateRooms.length > 0 &&
        ctx.rng() < SUDDEN_EVENT_CONSTANTS.FACILITY_FAULT_DAILY_CHANCE
      ) {
        const pickIdx = Math.floor(ctx.rng() * ctx.faultCandidateRooms.length);
        const target = ctx.faultCandidateRooms[pickIdx] ?? ctx.faultCandidateRooms[0]!;
        const faultEvt = this.triggerFacilityFault(target, ctx.simTimeMs);
        faultedRoomId = target.id;
        if (faultEvt.shownImmediately) {
          newlyShownModal = faultEvt.payload;
        } else if (faultEvt.queued) {
          newlyQueuedCount += 1;
        }
      }
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const durationMs = Math.max(0, t1 - t0);
    this.totalChecks += 1;
    this.totalCheckDurationMs += durationMs;
    this.lastCheckDurationMs = durationMs;
    if (durationMs > this.maxCheckDurationMs) {
      this.maxCheckDurationMs = durationMs;
    }

    return {
      ran: true,
      durationMs,
      newlyShownModal,
      newlyQueuedCount,
      niceToHaveNotices,
      faultedRoomId,
    };
  }

  /**
   * 啟動入侵 30 秒預警階段並建立 must-have 彈窗。
   */
  public triggerInvasionWarning(params: {
    direction: string;
    enemyCount: number;
    enemySummary: string;
    waveLabel: string;
    simTimeMs: number;
    triggeredFromDev?: boolean;
  }): {
    payload: SuddenEventModalPayload;
    shownImmediately: boolean;
    queued: boolean;
  } {
    const totalMs = SUDDEN_EVENT_CONSTANTS.INVASION_WARNING_GAME_MS;
    this.pendingInvasion = {
      direction: params.direction,
      enemyCount: params.enemyCount,
      enemySummary: params.enemySummary,
      waveLabel: params.waveLabel,
      remainingGameMs: totalMs,
      totalGameMs: totalMs,
      triggeredFromDev: Boolean(params.triggeredFromDev),
    };
    const secs = Math.round(totalMs / 1000);
    return this.enqueueEvent({
      type: 'invasion_warning',
      tier: 'must_have',
      severity: 'crisis',
      header: '▲ INVASION ALERT // 入侵預警（降速 0.25x）',
      title: `敵軍來襲預警：${params.waveLabel}`,
      description:
        `雷達偵測到敵軍將於 ${secs} 秒遊戲時間後抵達地面防線！\n` +
        `• 來襲方向：${params.direction}\n` +
        `• 敵軍規模：共 ${params.enemyCount} 名（${params.enemySummary}）\n` +
        `請立即調兵佈防；若未回應，敵軍將於倒數結束後照常發動入侵。`,
      badgeText: `倒數 ${secs}s 抵達`,
      meta: {
        direction: params.direction,
        enemyCount: params.enemyCount,
        enemySummary: params.enemySummary,
        waveLabel: params.waveLabel,
      },
      actions: [
        {
          id: 'open_defense',
          label: '前往調兵／防禦介面',
          hint: '開啟戰略調兵與防禦面板，立即整軍備戰',
          primary: true,
        },
        {
          id: 'dismiss',
          label: '知道了（繼續警戒）',
          hint: '關閉視窗回復原速，30 秒遊戲時間後敵軍照常入侵',
        },
      ],
      createdAtSimMs: params.simTimeMs,
    });
  }

  public buildResourceCrisisEvent(params: {
    kind: 'power' | 'food';
    ratio: number;
    detailLabel: string;
    simTimeMs: number;
  }): Omit<SuddenEventModalPayload, 'uid'> {
    const pct = Math.max(0, Math.round(params.ratio * 100));
    const isPower = params.kind === 'power';
    return {
      type: 'resource_crisis',
      tier: 'must_have',
      severity: 'crisis',
      header: isPower
        ? '▲ POWER CRISIS // 電力危機警報（降速 0.25x）'
        : '▲ FOOD CRISIS // 糧食危機警報（降速 0.25x）',
      title: isPower
        ? `基地電力嚴重不足（${pct}%）`
        : `基地糧食儲備跌破警戒線（${pct}%）`,
      description: isPower
        ? `警告！目前基地供電比率已跌破 20%（${params.detailLabel}）。\n` +
          `未供電設施將暫停研究與生產，請盡快建造【動力室／輔助動力室】或檢查電力通路！`
        : `警告！基地糧食儲備已跌破上限 20%（${params.detailLabel}）。\n` +
          `糧食耗盡將導致全體人員反逆度上升與士氣暴跌，請立即建造農田或於工場生產食糧！`,
      badgeText: isPower ? `電力 ${pct}%` : `糧食 ${pct}%`,
      meta: {
        resourceKind: params.kind,
        ratio: params.ratio,
      },
      actions: [
        {
          id: 'open_build',
          label: isPower ? '前往建造動力設施' : '前往建造／採購糧食',
          hint: isPower ? '開啟建造介面以興建動力室或鋪設通路' : '開啟地上／研產介面建造農田或生產食糧',
          primary: true,
          payload: { tab: isPower ? 'build' : 'surface' },
        },
        {
          id: 'dismiss',
          label: '知道了',
          hint: '關閉視窗回復原速（回復至 20% 以上前不會重複彈窗）',
        },
      ],
      createdAtSimMs: params.simTimeMs,
    };
  }

  public triggerFacilityFault(
    room: { id: number; type: string; name: string; tx: number; ty: number },
    simTimeMs: number
  ): {
    payload: SuddenEventModalPayload;
    shownImmediately: boolean;
    queued: boolean;
  } {
    const repairMs = SUDDEN_EVENT_CONSTANTS.FACILITY_REPAIR_GAME_MS;
    this.facilityFault = {
      roomId: room.id,
      roomName: room.name,
      roomType: room.type,
      tx: room.tx,
      ty: room.ty,
      engineerDispatched: false,
      engineerArrived: false,
      repairRemainingMs: repairMs,
      repairTotalMs: repairMs,
    };

    return this.enqueueEvent({
      type: 'facility_fault',
      tier: 'must_have',
      severity: 'warning',
      header: '▲ FACILITY FAULT // 設施故障停工（降速 0.25x）',
      title: `【${room.name}】發生故障並停工`,
      description:
        `位於 (${room.tx}, ${room.ty}) 的【${room.name}】發生機件故障，狀態已轉為停工，相關產出與運作已暫停。\n` +
        `請派遣【工程師】前往該房間進行搶修；工程師抵達後需約 ${Math.round(repairMs / 1000)} 秒遊戲時間修復並恢復運作。`,
      badgeText: '停工待修',
      meta: {
        roomId: room.id,
        roomName: room.name,
        tx: room.tx,
        ty: room.ty,
      },
      actions: [
        {
          id: 'dispatch_engineer',
          label: '立即派工程師前往維修',
          hint: '指派工程師前往故障房間並切換鏡頭檢視',
          primary: true,
          payload: { roomId: room.id, tx: room.tx, ty: room.ty },
        },
        {
          id: 'dismiss',
          label: '稍後處理',
          hint: '關閉視窗回復原速（設施於修復前持續停工）',
        },
      ],
      createdAtSimMs: simTimeMs,
    });
  }

  public buildHeroInjuredEvent(params: {
    heroId: string;
    heroName: string;
    hp: number;
    maxHp: number;
    simTimeMs: number;
  }): Omit<SuddenEventModalPayload, 'uid'> {
    const pct = params.maxHp > 0 ? Math.max(1, Math.round((params.hp / params.maxHp) * 100)) : 0;
    return {
      type: 'hero_injured',
      tier: 'must_have',
      severity: 'crisis',
      header: '▲ HERO CRITICAL // 英雄重傷緊急通知（降速 0.25x）',
      title: `【${params.heroName}】血量跌破 30%！`,
      description:
        `前線急報！英雄【${params.heroName}】目前生命值僅剩 ${params.hp} / ${params.maxHp}（${pct}%），隨時有戰敗危險！\n` +
        `可立即下達緊急撤退指令讓該英雄脫離戰場返基地療傷，或繼續留守作戰。`,
      badgeText: `HP ${pct}%`,
      meta: {
        heroId: params.heroId,
        heroName: params.heroName,
        hp: params.hp,
        maxHp: params.maxHp,
      },
      actions: [
        {
          id: 'retreat_hero',
          label: `命令【${params.heroName}】緊急撤退`,
          hint: '安全撤出目前戰鬥並保留剩餘血量返回基地',
          primary: true,
          payload: { heroId: params.heroId },
        },
        {
          id: 'dismiss',
          label: '繼續作戰',
          hint: '關閉視窗回復原速，英雄維持目前位置繼續戰鬥',
        },
      ],
      createdAtSimMs: params.simTimeMs,
    };
  }
}
