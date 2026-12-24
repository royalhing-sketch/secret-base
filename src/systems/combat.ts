import type { ElementType, SquadComboDef, UnitSize } from '../data/units';

/**
 * 戰鬥判定系統（設計文件 §7.3、§7.4、§8 — T5＋T10 部隊組合技）
 */

export const MAX_ACTIVE_FRONT = 4;

export interface Combatant {
  id: string;
  name: string;
  side: 'player' | 'enemy';
  size: UnitSize;
  flying: boolean;
  element: ElementType;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  staggerRemaining: number;
  canTriggerGiantHit: boolean;
}

export interface AttackResolution {
  attackerId: string;
  defenderId: string;
  damage: number;
  usedSpecial: boolean;
  usedCombo: boolean;
  staggerBlocked: boolean;
  causedStagger: boolean;
  elementMod: 'advantage' | 'disadvantage' | 'neutral';
  logLine: string;
}

const ELEMENT_ADVANTAGE: Partial<Record<ElementType, ElementType>> = {
  light: 'dark',
  fire: 'water',
  earth: 'wind',
};

export function getElementMultiplier(
  atkElem: ElementType,
  defElem: ElementType
): { multiplier: number; relation: 'advantage' | 'disadvantage' | 'neutral' } {
  if (ELEMENT_ADVANTAGE[atkElem] === defElem) {
    return { multiplier: 1.15, relation: 'advantage' };
  }
  if (ELEMENT_ADVANTAGE[defElem] === atkElem) {
    return { multiplier: 0.9, relation: 'disadvantage' };
  }
  return { multiplier: 1.0, relation: 'neutral' };
}

export function getSpecialTriggerRate(hp: number, maxHp: number): number {
  if (maxHp <= 0) return 0.15;
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  return Math.min(0.85, 0.15 + (1 - ratio) * 0.7);
}

export function calculateBaseDamage(atk: number, def: number): number {
  return Math.max(1, atk - def);
}

export function resolveAttack(
  attacker: Combatant,
  defender: Combatant,
  rng: () => number,
  activeCombo: SquadComboDef | null = null
): AttackResolution {
  if (defender.size === 'giant' && defender.staggerRemaining > 0) {
    return {
      attackerId: attacker.id,
      defenderId: defender.id,
      damage: 0,
      usedSpecial: false,
      usedCombo: false,
      staggerBlocked: true,
      causedStagger: false,
      elementMod: 'neutral',
      logLine: `${attacker.name} 攻擊 ${defender.name} → 【硬直無效！】（0 傷害）`,
    };
  }

  const isGiantAttack = attacker.size === 'giant' || attacker.canTriggerGiantHit;
  if (defender.flying && !isGiantAttack) {
    return {
      attackerId: attacker.id,
      defenderId: defender.id,
      damage: 0,
      usedSpecial: false,
      usedCombo: false,
      staggerBlocked: false,
      causedStagger: false,
      elementMod: 'neutral',
      logLine: `${attacker.name} 小型攻擊無法命中飛行中嘅 ${defender.name}！`,
    };
  }

  const specialRate = getSpecialTriggerRate(attacker.hp, attacker.maxHp);
  const usedSpecial = attacker.special > 0 && rng() < specialRate;
  const usedCombo =
    usedSpecial &&
    activeCombo !== null &&
    attacker.side === 'player' &&
    activeCombo.memberIds.includes(attacker.id);

  let rawBase = usedSpecial
    ? Math.max(1, Math.round(attacker.special * 1.15 - defender.def * 0.45))
    : calculateBaseDamage(attacker.atk, defender.def);
  if (usedCombo && activeCombo) {
    rawBase = Math.round(rawBase * activeCombo.bonusMultiplier);
  }

  const { multiplier, relation } = getElementMultiplier(
    attacker.element,
    defender.element
  );
  const damage = Math.max(1, Math.round(rawBase * multiplier));
  defender.hp = Math.max(0, defender.hp - damage);

  let causedStagger = false;
  if (
    defender.hp > 0 &&
    defender.size === 'giant' &&
    (isGiantAttack || usedSpecial)
  ) {
    defender.staggerRemaining = 1;
    causedStagger = true;
  }

  const elemTag =
    relation === 'advantage'
      ? ' [剋制+15%]'
      : relation === 'disadvantage'
        ? ' [被剋-10%]'
        : '';
  const specialTag = usedCombo && activeCombo
    ? ` ★組合必殺【${activeCombo.specialName}】★`
    : usedSpecial
      ? ` ★必殺技(${Math.round(specialRate * 100)}%)★`
      : '';
  const staggerTag = causedStagger ? ' → 陷入硬直！' : '';

  return {
    attackerId: attacker.id,
    defenderId: defender.id,
    damage,
    usedSpecial,
    usedCombo,
    staggerBlocked: false,
    causedStagger,
    elementMod: relation,
    logLine: `${attacker.name}${specialTag} 命中 ${defender.name} 造成 ${damage} 傷害${elemTag}${staggerTag}`,
  };
}

export interface BattleSnapshot {
  round: number;
  finished: boolean;
  victory: boolean | null;
  playerFront: Combatant[];
  playerReserveCount: number;
  enemyFront: Combatant[];
  enemyReserveCount: number;
  comboActive: boolean;
  comboLabel: string | null;
  logs: string[];
}

export class BattleSimulator {
  public readonly players: Combatant[];
  public readonly enemies: Combatant[];
  public round = 0;
  public finished = false;
  public victory: boolean | null = null;
  public logs: string[] = [];
  public lastRoundEvents: AttackResolution[] = [];

  private activeCombo: SquadComboDef | null;
  private comboBrokenLogged = false;
  private readonly rng: () => number;

  constructor(
    players: Combatant[],
    enemies: Combatant[],
    rng: () => number,
    combo: SquadComboDef | null = null
  ) {
    this.players = players;
    this.enemies = enemies;
    this.rng = rng;
    this.activeCombo = combo;
    this.logs.push(
      `戰鬥開始！我方出動 ${players.length} 人（頭 ${Math.min(MAX_ACTIVE_FRONT, players.length)} 人先行）vs 敵方 ${enemies.length} 體。`
    );
    if (combo) {
      this.logs.push(
        `⚡ 部隊組合技啟動：【${combo.name}】— 必殺「${combo.specialName}」（威力 ×${combo.bonusMultiplier}）！`
      );
    }
  }

  public getFrontline(side: 'player' | 'enemy'): Combatant[] {
    const list = side === 'player' ? this.players : this.enemies;
    return list.filter((c) => c.hp > 0).slice(0, MAX_ACTIVE_FRONT);
  }

  public getReserveCount(side: 'player' | 'enemy'): number {
    const list = side === 'player' ? this.players : this.enemies;
    const alive = list.filter((c) => c.hp > 0).length;
    return Math.max(0, alive - MAX_ACTIVE_FRONT);
  }

  private checkComboIntegrity(): void {
    if (!this.activeCombo) return;
    const aliveIds = new Set(
      this.players.filter((p) => p.hp > 0).map((p) => p.id)
    );
    const intact = this.activeCombo.memberIds.every((id) => aliveIds.has(id));
    if (!intact && !this.comboBrokenLogged) {
      this.comboBrokenLogged = true;
      this.logs.push(`⚠ 組合【${this.activeCombo.name}】有成員倒下，組合技瓦解！`);
      this.activeCombo = null;
    }
  }

  public stepRound(): BattleSnapshot {
    this.lastRoundEvents.length = 0;
    if (this.finished) return this.getSnapshot();

    this.round += 1;
    this.checkComboIntegrity();

    const pFront = this.getFrontline('player');
    const eFront = this.getFrontline('enemy');
    if (pFront.length === 0 || eFront.length === 0) {
      this.checkEnd();
      return this.getSnapshot();
    }

    for (const attacker of pFront) {
      if (attacker.hp <= 0) continue;
      const aliveEnemies = this.getFrontline('enemy');
      if (aliveEnemies.length === 0) break;
      const target = aliveEnemies[Math.floor(this.rng() * aliveEnemies.length)];
      if (!target) break;
      const res = resolveAttack(attacker, target, this.rng, this.activeCombo);
      this.lastRoundEvents.push(res);
      this.logs.push(`R${this.round} ${res.logLine}`);
    }

    for (const attacker of this.getFrontline('enemy')) {
      if (attacker.hp <= 0) continue;
      const alivePlayers = this.getFrontline('player');
      if (alivePlayers.length === 0) break;
      const target = alivePlayers[Math.floor(this.rng() * alivePlayers.length)];
      if (!target) break;
      const res = resolveAttack(attacker, target, this.rng, null);
      this.lastRoundEvents.push(res);
      this.logs.push(`R${this.round} ${res.logLine}`);
      this.checkComboIntegrity();
    }

    for (const c of [...this.players, ...this.enemies]) {
      if (c.staggerRemaining > 0) {
        c.staggerRemaining = Math.max(0, c.staggerRemaining - 1);
      }
    }

    if (this.logs.length > 40) {
      this.logs = this.logs.slice(this.logs.length - 40);
    }

    this.checkEnd();
    return this.getSnapshot();
  }

  public skipToEnd(): BattleSnapshot {
    let guard = 0;
    while (!this.finished && guard < 100) {
      this.stepRound();
      guard += 1;
    }
    return this.getSnapshot();
  }

  public getSnapshot(): BattleSnapshot {
    return {
      round: this.round,
      finished: this.finished,
      victory: this.victory,
      playerFront: this.getFrontline('player'),
      playerReserveCount: this.getReserveCount('player'),
      enemyFront: this.getFrontline('enemy'),
      enemyReserveCount: this.getReserveCount('enemy'),
      comboActive: this.activeCombo !== null,
      comboLabel: this.activeCombo
        ? `${this.activeCombo.name}（${this.activeCombo.specialName}）`
        : null,
      logs: this.logs.slice(-6),
    };
  }

  private checkEnd(): void {
    const pAlive = this.players.some((c) => c.hp > 0);
    const eAlive = this.enemies.some((c) => c.hp > 0);
    if (!eAlive) {
      this.finished = true;
      this.victory = true;
      this.logs.push('🎉 勝利！成功殲滅全部敵方目標！');
    } else if (!pAlive) {
      this.finished = true;
      this.victory = false;
      this.logs.push('💀 戰敗！我方出擊小隊全滅，退回基地重整。');
    }
  }
}
