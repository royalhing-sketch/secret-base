import { PALETTE_HEX } from '../config';
import { TRAP_DEFS, type TrapId } from '../data/rooms';
import type { TrapInstance } from './roomSystem';

/**
 * 批22：相鄰陷阱組合加成系統
 * - damage_trap + capture_trap：捕獲傷害提升（+35% 傷害、+10% 捕獲率）
 * - capture_trap + instakill_trap：即死率／捕獲率提升（+18% 捕獲率與即死率）
 * - damage_trap + damage_trap：連鎖爆炸濺射（+20% 傷害、對鄰近敵人造成 55% 濺射傷害）
 * - 三連唔同陷阱（相鄰連通集包含全部 3 種陷阱）：全加成（+45% 傷害、+22% 捕獲／即死率、65% 連鎖濺射）
 */

export type TrapComboId =
  | 'damage_capture'
  | 'capture_instakill'
  | 'damage_chain'
  | 'trinity';

export interface TrapComboBonus {
  readonly active: boolean;
  readonly combos: readonly TrapComboId[];
  readonly damageMult: number;
  readonly captureChanceBonus: number;
  readonly instakillChanceBonus: number;
  readonly chainSplashDamageRatio: number;
  readonly chainSplashRadiusPx: number;
  readonly shortTag: string;
  readonly label: string;
  readonly glowColor: number;
  readonly partnerTrapIds: readonly number[];
}

export interface TrapPlacementLike {
  readonly id: number;
  readonly type: TrapId;
  readonly tx: number;
  readonly ty: number;
}

const NO_COMBO: TrapComboBonus = {
  active: false,
  combos: [],
  damageMult: 1,
  captureChanceBonus: 0,
  instakillChanceBonus: 0,
  chainSplashDamageRatio: 0,
  chainSplashRadiusPx: 0,
  shortTag: '',
  label: '',
  glowColor: PALETTE_HEX.STEEL_GRAY,
  partnerTrapIds: [],
};

function getTrapOccupiedTiles(trap: TrapPlacementLike): Array<{ tx: number; ty: number }> {
  const width = TRAP_DEFS[trap.type]?.width ?? 1;
  const tiles: Array<{ tx: number; ty: number }> = [];
  for (let dx = 0; dx < width; dx += 1) {
    tiles.push({ tx: trap.tx + dx, ty: trap.ty });
  }
  return tiles;
}

export function areTrapsAdjacent(a: TrapPlacementLike, b: TrapPlacementLike): boolean {
  if (a.id === b.id && a.tx === b.tx && a.ty === b.ty) return false;
  const tilesA = getTrapOccupiedTiles(a);
  const tilesB = getTrapOccupiedTiles(b);
  for (let i = 0; i < tilesA.length; i += 1) {
    const ta = tilesA[i]!;
    for (let j = 0; j < tilesB.length; j += 1) {
      const tb = tilesB[j]!;
      const manhattan = Math.abs(ta.tx - tb.tx) + Math.abs(ta.ty - tb.ty);
      if (manhattan === 1) return true;
    }
  }
  return false;
}

/**
 * 計算單個陷阱喺現有陷阱群中嘅組合加成
 */
export function evaluateTrapCombo(
  target: TrapPlacementLike,
  allTraps: readonly TrapPlacementLike[]
): TrapComboBonus {
  const directNeighbors: TrapPlacementLike[] = [];
  for (let i = 0; i < allTraps.length; i += 1) {
    const other = allTraps[i];
    if (!other) continue;
    if (areTrapsAdjacent(target, other)) {
      directNeighbors.push(other);
    }
  }

  if (directNeighbors.length === 0) {
    return NO_COMBO;
  }

  // BFS 找出包含 target 嘅相鄰陷阱連通群，判斷是否達成「三連唔同陷阱」
  const visited = new Set<number>([target.id]);
  const queue: TrapPlacementLike[] = [target];
  const typesInCluster = new Set<TrapId>([target.type]);
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head]!;
    head += 1;
    for (let i = 0; i < allTraps.length; i += 1) {
      const cand = allTraps[i];
      if (!cand || visited.has(cand.id)) continue;
      if (areTrapsAdjacent(cur, cand)) {
        visited.add(cand.id);
        typesInCluster.add(cand.type);
        queue.push(cand);
      }
    }
  }

  const hasTrinity =
    typesInCluster.has('damage_trap') &&
    typesInCluster.has('capture_trap') &&
    typesInCluster.has('instakill_trap');

  let hasDamageNeighbor = false;
  let hasCaptureNeighbor = false;
  let hasInstakillNeighbor = false;
  for (let i = 0; i < directNeighbors.length; i += 1) {
    const nt = directNeighbors[i]!.type;
    if (nt === 'damage_trap') hasDamageNeighbor = true;
    else if (nt === 'capture_trap') hasCaptureNeighbor = true;
    else if (nt === 'instakill_trap') hasInstakillNeighbor = true;
  }

  const combos: TrapComboId[] = [];
  if (hasTrinity) {
    combos.push('trinity');
  }
  if (
    (target.type === 'damage_trap' && hasCaptureNeighbor) ||
    (target.type === 'capture_trap' && hasDamageNeighbor)
  ) {
    combos.push('damage_capture');
  }
  if (
    (target.type === 'capture_trap' && hasInstakillNeighbor) ||
    (target.type === 'instakill_trap' && hasCaptureNeighbor)
  ) {
    combos.push('capture_instakill');
  }
  if (target.type === 'damage_trap' && hasDamageNeighbor) {
    combos.push('damage_chain');
  }

  if (combos.length === 0) {
    return NO_COMBO;
  }

  let damageMult = 1;
  let captureChanceBonus = 0;
  let instakillChanceBonus = 0;
  let chainSplashDamageRatio = 0;
  let chainSplashRadiusPx = 0;

  if (combos.includes('damage_capture')) {
    damageMult = Math.max(damageMult, 1.35);
    captureChanceBonus = Math.max(captureChanceBonus, 0.1);
  }
  if (combos.includes('capture_instakill')) {
    captureChanceBonus = Math.max(captureChanceBonus, 0.18);
    instakillChanceBonus = Math.max(instakillChanceBonus, 0.18);
  }
  if (combos.includes('damage_chain')) {
    damageMult = Math.max(damageMult, 1.2);
    chainSplashDamageRatio = Math.max(chainSplashDamageRatio, 0.55);
    chainSplashRadiusPx = Math.max(chainSplashRadiusPx, 128);
  }
  if (combos.includes('trinity')) {
    damageMult = Math.max(damageMult, 1.45);
    captureChanceBonus = Math.max(captureChanceBonus, 0.22);
    instakillChanceBonus = Math.max(instakillChanceBonus, 0.22);
    chainSplashDamageRatio = Math.max(chainSplashDamageRatio, 0.65);
    chainSplashRadiusPx = Math.max(chainSplashRadiusPx, 140);
  }

  const primary = combos[0]!;
  let shortTag = '連動';
  let label = '陷阱連動';
  let glowColor: number = PALETTE_HEX.CYBER_CYAN;
  if (primary === 'trinity') {
    shortTag = '★三連';
    label = '三連全加成';
    glowColor = PALETTE_HEX.GOLD_BRIGHT;
  } else if (primary === 'damage_chain') {
    shortTag = '💥連爆';
    label = '連鎖爆炸濺射';
    glowColor = PALETTE_HEX.AMBER_ORANGE;
  } else if (primary === 'capture_instakill') {
    shortTag = '⚡絕殺';
    label = '即死捕獲提升';
    glowColor = PALETTE_HEX.ROYAL_PURPLE;
  } else if (primary === 'damage_capture') {
    shortTag = '🪤捕傷';
    label = '捕獲傷害提升';
    glowColor = PALETTE_HEX.CYBER_CYAN;
  }

  return {
    active: true,
    combos,
    damageMult,
    captureChanceBonus,
    instakillChanceBonus,
    chainSplashDamageRatio,
    chainSplashRadiusPx,
    shortTag,
    label,
    glowColor,
    partnerTrapIds: directNeighbors.map((n) => n.id),
  };
}

/**
 * 建造／放置陷阱前嘅即時預覽計算：回傳放置於 (tx, ty) 後可形成嘅組合加成
 */
export function evaluateTrapComboForPlacement(
  type: TrapId,
  tx: number,
  ty: number,
  existingTraps: readonly TrapInstance[]
): TrapComboBonus {
  const ghost: TrapPlacementLike = { id: -999, type, tx, ty };
  const combined: TrapPlacementLike[] = [...existingTraps, ghost];
  return evaluateTrapCombo(ghost, combined);
}
