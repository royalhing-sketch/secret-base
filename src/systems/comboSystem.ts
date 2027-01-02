/**
 * 批22：英雄連攜技計數與觸發管理系統
 * - 深化既有 pair_combo：兩名不同英雄於短時間內（WINDOW_MS）攻擊同一目標即累積連攜值
 * - 連攜值滿（100）時觸發連攜技：額外傷害＋「連攜技!」橫幅＋雙人特效線／閃光
 * - 內建雙層冷卻（配對冷卻＋全域防刷冷卻）避免無限連發
 */

export interface HeroComboHitInput {
  readonly heroId: string;
  readonly heroName: string;
  readonly heroAtk: number;
  readonly targetUid: number;
  readonly nowMs: number;
  /** 若兩人屬 HERO_PAIR_COMBOS 羈絆配對，累積效率更高 */
  readonly isPairComboPartner?: boolean;
}

export interface HeroComboTriggerEvent {
  readonly heroAId: string;
  readonly heroAName: string;
  readonly heroBId: string;
  readonly heroBName: string;
  readonly targetUid: number;
  readonly bonusDamage: number;
  readonly comboCount: number;
  readonly bannerTitle: string;
  readonly subtitle: string;
  readonly isPairPartnerBonus: boolean;
}

interface TargetComboTracker {
  lastHeroId: string;
  lastHeroName: string;
  lastHeroAtk: number;
  lastHitAtMs: number;
  gauge: number;
}

export interface DualHeroComboInput {
  readonly heroAId: string;
  readonly heroAName: string;
  readonly heroAAtk: number;
  readonly heroBId: string;
  readonly heroBName: string;
  readonly heroBAtk: number;
  readonly nowMs: number;
  readonly isPairComboPartner?: boolean;
  readonly bypassCooldown?: boolean;
}

export interface DualHeroComboEvent {
  readonly heroAId: string;
  readonly heroAName: string;
  readonly heroBId: string;
  readonly heroBName: string;
  readonly bonusDamage: number;
  readonly aoeRadiusPx: number;
  readonly comboCount: number;
  readonly bannerTitle: string;
  readonly subtitle: string;
  readonly isPairPartnerBonus: boolean;
  readonly cooldownMs: number;
}

export interface ComboSystemSnapshot {
  readonly totalTriggered: number;
  readonly dualComboCount: number;
  readonly dualComboCooldownMs: number;
  readonly dualComboMaxCooldownMs: number;
  readonly dualComboReady: boolean;
  readonly activeTrackers: Array<{
    readonly targetUid: number;
    readonly gauge: number;
    readonly lastHeroId: string;
  }>;
  readonly lastCombo: {
    readonly heroAId: string;
    readonly heroBId: string;
    readonly bonusDamage: number;
    readonly targetUid: number;
    readonly atMs: number;
  } | null;
}

const COMBO_WINDOW_MS = 2800;
const COMBO_GAUGE_MAX = 100;
const BASE_GAUGE_PER_COOP_HIT = 36;
const PARTNER_GAUGE_PER_COOP_HIT = 52;
const PAIR_COOLDOWN_MS = 4500;
const GLOBAL_COOLDOWN_MS = 2200;
export const DUAL_COMBO_COOLDOWN_MS = 18_000;

export class ComboSystem {
  private readonly trackers = new Map<number, TargetComboTracker>();
  private readonly pairCooldownUntil = new Map<string, number>();
  private globalCooldownUntilMs = 0;
  private dualComboCooldownUntilMs = 0;
  private totalTriggered = 0;
  private dualComboCount = 0;
  private lastCombo: ComboSystemSnapshot['lastCombo'] = null;

  public reset(): void {
    this.trackers.clear();
    this.pairCooldownUntil.clear();
    this.globalCooldownUntilMs = 0;
    this.dualComboCooldownUntilMs = 0;
    this.totalTriggered = 0;
    this.dualComboCount = 0;
    this.lastCombo = null;
  }

  public removeTarget(targetUid: number): void {
    this.trackers.delete(targetUid);
  }

  private getPairKey(a: string, b: string): string {
    return a < b ? `${a}|${b}` : `${b}|${a}`;
  }

  public recordHeroHit(input: HeroComboHitInput): HeroComboTriggerEvent | null {
    const { heroId, heroName, heroAtk, targetUid, nowMs, isPairComboPartner } = input;
    const existing = this.trackers.get(targetUid);

    if (!existing || nowMs - existing.lastHitAtMs > COMBO_WINDOW_MS) {
      this.trackers.set(targetUid, {
        lastHeroId: heroId,
        lastHeroName: heroName,
        lastHeroAtk: heroAtk,
        lastHitAtMs: nowMs,
        gauge: 18,
      });
      return null;
    }

    // 同一名英雄連續攻擊僅刷新計時窗，不大幅疊加連攜值
    if (existing.lastHeroId === heroId) {
      existing.lastHitAtMs = nowMs;
      existing.lastHeroAtk = heroAtk;
      existing.gauge = Math.min(COMBO_GAUGE_MAX - 10, existing.gauge + 6);
      return null;
    }

    const prevHeroId = existing.lastHeroId;
    const prevHeroName = existing.lastHeroName;
    const prevHeroAtk = existing.lastHeroAtk;

    const gain = isPairComboPartner ? PARTNER_GAUGE_PER_COOP_HIT : BASE_GAUGE_PER_COOP_HIT;
    existing.gauge = Math.min(COMBO_GAUGE_MAX, existing.gauge + gain);
    existing.lastHeroId = heroId;
    existing.lastHeroName = heroName;
    existing.lastHeroAtk = heroAtk;
    existing.lastHitAtMs = nowMs;

    if (existing.gauge < COMBO_GAUGE_MAX) {
      return null;
    }

    const pairKey = this.getPairKey(prevHeroId, heroId);
    const pairReadyAt = this.pairCooldownUntil.get(pairKey) ?? 0;
    if (nowMs < this.globalCooldownUntilMs || nowMs < pairReadyAt) {
      // 冷卻中保持於 95，待冷卻結束後下一次協同即發動
      existing.gauge = COMBO_GAUGE_MAX - 5;
      return null;
    }

    // 觸發連攜技！
    existing.gauge = 0;
    this.globalCooldownUntilMs = nowMs + GLOBAL_COOLDOWN_MS;
    this.pairCooldownUntil.set(pairKey, nowMs + PAIR_COOLDOWN_MS);
    this.totalTriggered += 1;

    const avgAtk = Math.max(18, (prevHeroAtk + heroAtk) * 0.5);
    const bonusMult = isPairComboPartner ? 1.45 : 1.15;
    const bonusDamage = Math.max(24, Math.round(avgAtk * bonusMult));

    this.lastCombo = {
      heroAId: prevHeroId,
      heroBId: heroId,
      bonusDamage,
      targetUid,
      atMs: Math.round(nowMs),
    };

    const shortA = prevHeroName.split('・')[0] ?? prevHeroName;
    const shortB = heroName.split('・')[0] ?? heroName;

    return {
      heroAId: prevHeroId,
      heroAName: prevHeroName,
      heroBId: heroId,
      heroBName: heroName,
      targetUid,
      bonusDamage,
      comboCount: this.totalTriggered,
      bannerTitle: '連攜技!',
      subtitle: `${shortA} × ${shortB} 協同追擊 +${bonusDamage}`,
      isPairPartnerBonus: Boolean(isPairComboPartner),
    };
  }

  public getDualComboCooldownRemainingMs(nowMs: number): number {
    return Math.max(0, Math.round(this.dualComboCooldownUntilMs - nowMs));
  }

  public isDualComboReady(nowMs: number): boolean {
    return nowMs >= this.dualComboCooldownUntilMs;
  }

  /**
   * 批28：兩位英雄同時在場觸發連攜技（含獨立冷卻與羈絆加成）
   */
  public triggerDualHeroCombo(input: DualHeroComboInput): DualHeroComboEvent | null {
    const {
      heroAId,
      heroAName,
      heroAAtk,
      heroBId,
      heroBName,
      heroBAtk,
      nowMs,
      isPairComboPartner,
      bypassCooldown,
    } = input;

    if (heroAId === heroBId) return null;
    if (!bypassCooldown && nowMs < this.dualComboCooldownUntilMs) {
      return null;
    }

    this.dualComboCooldownUntilMs = nowMs + DUAL_COMBO_COOLDOWN_MS;
    this.globalCooldownUntilMs = Math.max(this.globalCooldownUntilMs, nowMs + GLOBAL_COOLDOWN_MS);
    this.totalTriggered += 1;
    this.dualComboCount += 1;

    const avgAtk = Math.max(22, (heroAAtk + heroBAtk) * 0.5);
    const bonusMult = isPairComboPartner ? 2.15 : 1.75;
    const bonusDamage = Math.max(48, Math.round(avgAtk * bonusMult));

    this.lastCombo = {
      heroAId,
      heroBId,
      bonusDamage,
      targetUid: -1,
      atMs: Math.round(nowMs),
    };

    const shortA = heroAName.split('・')[0] ?? heroAName;
    const shortB = heroBName.split('・')[0] ?? heroBName;

    return {
      heroAId,
      heroAName,
      heroBId,
      heroBName,
      bonusDamage,
      aoeRadiusPx: isPairComboPartner ? 260 : 210,
      comboCount: this.totalTriggered,
      bannerTitle: isPairComboPartner ? '雙雄羈絆連攜技！' : '雙英雄連攜技！',
      subtitle: `${shortA} × ${shortB} 協同奧義（範圍傷害 ${bonusDamage}）`,
      isPairPartnerBonus: Boolean(isPairComboPartner),
      cooldownMs: DUAL_COMBO_COOLDOWN_MS,
    };
  }

  public getSnapshot(nowMs = 0): ComboSystemSnapshot {
    const activeTrackers: ComboSystemSnapshot['activeTrackers'] = [];
    this.trackers.forEach((tr, targetUid) => {
      if (tr.gauge > 0) {
        activeTrackers.push({
          targetUid,
          gauge: Math.round(tr.gauge),
          lastHeroId: tr.lastHeroId,
        });
      }
    });
    const dualComboCooldownMs = nowMs > 0 ? this.getDualComboCooldownRemainingMs(nowMs) : 0;
    return {
      totalTriggered: this.totalTriggered,
      dualComboCount: this.dualComboCount,
      dualComboCooldownMs,
      dualComboMaxCooldownMs: DUAL_COMBO_COOLDOWN_MS,
      dualComboReady: dualComboCooldownMs <= 0,
      activeTrackers,
      lastCombo: this.lastCombo ? { ...this.lastCombo } : null,
    };
  }
}
