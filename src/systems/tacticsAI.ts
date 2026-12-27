import { PALETTE, PALETTE_HEX } from '../config';
import type { DifficultyId } from '../data/events';

/**
 * 批22：敵 AI 戰術分工系統（佯攻 feint / 包抄 flank / 集火 focus / 普通 normal）
 * - 輕鬆（easy）：全 normal
 * - 普通（normal）：少量分工（部分單位獲得戰術角色）
 * - 地獄（hell）：全員分工（非固定建築敵軍全部分配戰術角色）
 */

export type TacticalRole = 'feint' | 'flank' | 'focus' | 'normal';

export interface TacticalRoleMeta {
  readonly role: TacticalRole;
  readonly shortLabel: string;
  readonly name: string;
  readonly colorHex: number;
  readonly colorCss: string;
}

export const TACTICAL_ROLE_META: Readonly<Record<TacticalRole, TacticalRoleMeta>> = {
  feint: {
    role: 'feint',
    shortLabel: '佯',
    name: '佯攻',
    colorHex: PALETTE_HEX.GOLD_BRIGHT,
    colorCss: PALETTE.GOLD_BRIGHT,
  },
  flank: {
    role: 'flank',
    shortLabel: '抄',
    name: '包抄',
    colorHex: PALETTE_HEX.ROYAL_PURPLE,
    colorCss: PALETTE.ROYAL_PURPLE,
  },
  focus: {
    role: 'focus',
    shortLabel: '集',
    name: '集火',
    colorHex: PALETTE_HEX.CRIMSON_RED,
    colorCss: PALETTE.CRIMSON_RED,
  },
  normal: {
    role: 'normal',
    shortLabel: '',
    name: '標準',
    colorHex: PALETTE_HEX.SILVER_MIST,
    colorCss: PALETTE.SILVER_MIST,
  },
};

export interface EnemyTacticState {
  role: TacticalRole;
  feintPhase: 'advance' | 'retreat' | 'cooldown';
  feintTimerMs: number;
  feintRetreatsDone: number;
  lockedTargetId: string | null;
}

export interface TacticalTargetCandidate {
  readonly id: string;
  readonly x: number;
  readonly hp: number;
  readonly maxHp: number;
  readonly def: number;
  readonly isMelee: boolean;
  readonly isMech: boolean;
}

export interface EnemyTacticalDecision {
  readonly targetId: string | null;
  readonly targetX: number;
  readonly desiredMoveDir: -1 | 0 | 1;
  readonly speedMult: number;
  readonly canFire: boolean;
}

const HELL_ROLE_CYCLE: readonly TacticalRole[] = ['feint', 'flank', 'focus'];

export function assignTacticalRole(
  difficulty: DifficultyId,
  unitIndex: number,
  isGiant: boolean,
  isStationary: boolean
): TacticalRole {
  if (isStationary) return 'normal';
  if (difficulty === 'easy') return 'normal';

  if (difficulty === 'hell') {
    if (isGiant) return 'focus';
    return HELL_ROLE_CYCLE[Math.abs(unitIndex) % HELL_ROLE_CYCLE.length] ?? 'focus';
  }

  // normal：少量分工（約 40% 單位帶戰術角色，令玩家明顯睇到分工同時保持節奏平衡）
  const mod = Math.abs(unitIndex) % 5;
  if (mod === 1) return 'focus';
  if (mod === 2) return isGiant ? 'focus' : 'feint';
  if (mod === 3) return isGiant ? 'focus' : 'flank';
  return 'normal';
}

export function createEnemyTacticState(role: TacticalRole): EnemyTacticState {
  return {
    role,
    feintPhase: 'advance',
    feintTimerMs: 0,
    feintRetreatsDone: 0,
    lockedTargetId: null,
  };
}

/**
 * 集火目標鎖定：全隊 focus 單位共同鎖定血量百分比最低嘅我方單位
 */
export function selectFocusTargetId(
  candidates: readonly TacticalTargetCandidate[]
): string | null {
  let bestId: string | null = null;
  let bestHpRatio = Infinity;

  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (!c || c.hp <= 0) continue;
    const ratio = c.maxHp > 0 ? c.hp / c.maxHp : 1;
    if (ratio < bestHpRatio) {
      bestHpRatio = ratio;
      bestId = c.id;
    }
  }
  return bestId;
}

function pickNearestCandidate(
  enemyX: number,
  candidates: readonly TacticalTargetCandidate[]
): TacticalTargetCandidate | null {
  let best: TacticalTargetCandidate | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (!c || c.hp <= 0) continue;
    const d = Math.abs(enemyX - c.x);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/**
 * 包抄目標選擇：優先鎖定我方後排遠程／支援或最低防禦目標（非巨機優先，再依防禦與位置靠左排序）
 */
function pickFlankCandidate(
  candidates: readonly TacticalTargetCandidate[]
): TacticalTargetCandidate | null {
  let best: TacticalTargetCandidate | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (!c || c.hp <= 0) continue;
    // 分數愈低愈優先被包抄：非巨機 + 非近戰（後排支援）+ 低防禦 + 位置靠後（x 較細）
    const mechPenalty = c.isMech ? 180 : 0;
    const meleePenalty = c.isMelee ? 45 : 0;
    const score = mechPenalty + meleePenalty + c.def * 1.4 + c.x * 0.02;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

function findCandidateById(
  candidates: readonly TacticalTargetCandidate[],
  id: string | null
): TacticalTargetCandidate | null {
  if (!id) return null;
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (c && c.hp > 0 && c.id === id) return c;
  }
  return null;
}

/**
 * 計算單名敵軍本幀嘅戰術目標與移動決策（零配置熱迴圈）
 */
export function resolveEnemyTacticalDecision(params: {
  state: EnemyTacticState;
  enemyX: number;
  enemyRangePx: number;
  candidates: readonly TacticalTargetCandidate[];
  focusTargetId: string | null;
  entranceX: number;
  deltaMs: number;
}): EnemyTacticalDecision {
  const { state, enemyX, enemyRangePx, candidates, focusTargetId, entranceX, deltaMs } = params;

  if (candidates.length === 0) {
    state.lockedTargetId = null;
    const dir: -1 | 0 | 1 = enemyX > entranceX + 12 ? -1 : 0;
    return {
      targetId: null,
      targetX: entranceX,
      desiredMoveDir: dir,
      speedMult: 1,
      canFire: false,
    };
  }

  // 1. 集火（focus）：全隊鎖定同一最低 HP% 目標
  if (state.role === 'focus') {
    const focusTarget =
      findCandidateById(candidates, focusTargetId) ?? pickNearestCandidate(enemyX, candidates)!;
    state.lockedTargetId = focusTarget.id;
    const dx = focusTarget.x - enemyX;
    const absDx = Math.abs(dx);
    const stopDist = Math.max(40, enemyRangePx * 0.64);
    const moveDir: -1 | 0 | 1 = absDx > stopDist ? (dx >= 0 ? 1 : -1) : 0;
    return {
      targetId: focusTarget.id,
      targetX: focusTarget.x,
      desiredMoveDir: moveDir,
      speedMult: 1.16,
      canFire: absDx <= enemyRangePx,
    };
  }

  // 2. 包抄（flank）：繞過前排衝向後排／支援／最低防禦目標
  if (state.role === 'flank') {
    const flankTarget = pickFlankCandidate(candidates) ?? pickNearestCandidate(enemyX, candidates)!;
    state.lockedTargetId = flankTarget.id;
    const dx = flankTarget.x - enemyX;
    const absDx = Math.abs(dx);
    const stopDist = Math.max(38, enemyRangePx * 0.54);
    const moveDir: -1 | 0 | 1 = absDx > stopDist ? (dx >= 0 ? 1 : -1) : 0;
    return {
      targetId: flankTarget.id,
      targetX: flankTarget.x,
      desiredMoveDir: moveDir,
      speedMult: 1.28,
      canFire: absDx <= enemyRangePx,
    };
  }

  // 3. 佯攻（feint）：最多短暫後撤拉扯 2 次（且絕不退離射程外），之後全力壓上硬拼，杜絕無限後撤 loop
  if (state.role === 'feint') {
    const target = pickNearestCandidate(enemyX, candidates)!;
    state.lockedTargetId = target.id;
    const dx = target.x - enemyX;
    const absDx = Math.abs(dx);
    const MAX_FEINT_RETREATS = 2;
    const commitStopDist = Math.max(38, enemyRangePx * 0.62);

    // 已完成上限次數佯攻後直接轉為持續推進接戰，避免最後一敵無限拉扯
    if (state.feintRetreatsDone >= MAX_FEINT_RETREATS) {
      return {
        targetId: target.id,
        targetX: target.x,
        desiredMoveDir: absDx > commitStopDist ? (dx >= 0 ? 1 : -1) : 0,
        speedMult: 1.15,
        canFire: absDx <= enemyRangePx,
      };
    }

    const edgeDist = Math.max(54, enemyRangePx * 0.78);

    if (state.feintPhase === 'advance') {
      if (absDx <= edgeDist) {
        state.feintPhase = 'retreat';
        state.feintTimerMs = 380;
        state.feintRetreatsDone += 1;
        return {
          targetId: target.id,
          targetX: target.x,
          desiredMoveDir: dx >= 0 ? -1 : 1,
          speedMult: 0.92,
          canFire: absDx <= enemyRangePx,
        };
      }
      return {
        targetId: target.id,
        targetX: target.x,
        desiredMoveDir: dx >= 0 ? 1 : -1,
        speedMult: 1.18,
        canFire: absDx <= enemyRangePx,
      };
    }

    if (state.feintPhase === 'retreat') {
      state.feintTimerMs = Math.max(0, state.feintTimerMs - deltaMs);
      // 絕不退離有效射程之外，達到邊緣或計時結束即轉入進攻冷卻
      if (state.feintTimerMs <= 0 || absDx >= enemyRangePx * 0.9) {
        state.feintPhase = 'cooldown';
        state.feintTimerMs = 2400;
        return {
          targetId: target.id,
          targetX: target.x,
          desiredMoveDir: absDx > commitStopDist ? (dx >= 0 ? 1 : -1) : 0,
          speedMult: 1.12,
          canFire: absDx <= enemyRangePx,
        };
      }
      return {
        targetId: target.id,
        targetX: target.x,
        desiredMoveDir: dx >= 0 ? -1 : 1,
        speedMult: 0.92,
        canFire: absDx <= enemyRangePx,
      };
    }

    // cooldown：持續壓進射程內接戰，絕不企定發呆
    state.feintTimerMs = Math.max(0, state.feintTimerMs - deltaMs);
    if (state.feintTimerMs <= 0) {
      state.feintPhase = 'advance';
    }
    const holdMove: -1 | 0 | 1 =
      absDx > commitStopDist ? (dx >= 0 ? 1 : -1) : 0;
    return {
      targetId: target.id,
      targetX: target.x,
      desiredMoveDir: holdMove,
      speedMult: 1.12,
      canFire: absDx <= enemyRangePx,
    };
  }

  // 4. 標準（normal）：鎖定最近目標主動加速推進接戰
  const nearest = pickNearestCandidate(enemyX, candidates)!;
  state.lockedTargetId = nearest.id;
  const dx = nearest.x - enemyX;
  const absDx = Math.abs(dx);
  const stopDist = Math.max(38, enemyRangePx * 0.6);
  return {
    targetId: nearest.id,
    targetX: nearest.x,
    desiredMoveDir: absDx > stopDist ? (dx >= 0 ? 1 : -1) : 0,
    speedMult: 1.12,
    canFire: absDx <= enemyRangePx,
  };
}
