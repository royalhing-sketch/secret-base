import { GAME_CONSTANTS, isValidTile } from '../config';

/**
 * 地質四種（設計文件 §5.1）＋已挖掘空間
 */
export type GeologyType = 'soft' | 'hard' | 'rock' | 'bedrock' | 'excavated';

/**
 * 通路結構（設計文件 §5.4）
 */
export type StructureType = 'none' | 'corridor' | 'stairs' | 'elevator';

export type TreasureKind =
  | 'special_device'
  | 'funds'
  | 'hero_intel'
  | 'giant_blueprint';

export interface TreasureReward {
  kind: TreasureKind;
  label: string;
  fundsDelta?: number;
  recruitUnitId?: string;
}

export interface MapTile {
  tx: number;
  ty: number;
  geology: GeologyType;
  structure: StructureType;
  elevatorGroupId: number | null;
  hiddenTreasure: TreasureReward | null;
  treasureRevealed: boolean;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  treasureFound?: TreasureReward;
  fundsDelta?: number;
}

export const STRUCTURE_COSTS: Record<Exclude<StructureType, 'none'>, number> = {
  corridor: 0,
  stairs: 10,
  elevator: 100,
};

export const MAX_ELEVATORS = 8; // 設計文件 §5.2：電梯上限 8

/**
 * Seeded PRNG (Mulberry32) — 設計文件 §13.3，確保同一關卡可重現
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORIGINAL_HERO_REWARDS = [
  '蒼穹騎士・零（情報）',
  '赤炎拳師・烈（情報）',
  '疾風遊俠・隼（情報）',
  '銀翼衛士・凪（情報）',
];

const ORIGINAL_GIANT_REWARDS = [
  '鐵甲巨人・泰坦一號（藍圖）',
  '雷霆機神・蒼龍（藍圖）',
];

export class MapSystem {
  public readonly seed: number;
  public readonly width: number;
  public readonly height: number;
  public readonly tiles: MapTile[][];

  public hasSpecialDevice = false;
  public elevatorCount = 0;
  public treasuresFound = 0;

  private nextElevatorGroupId = 1;

  constructor(seed: number, width = GAME_CONSTANTS.MAP_WIDTH, height = GAME_CONSTANTS.MAP_HEIGHT) {
    this.seed = seed >>> 0;
    this.width = width;
    this.height = height;
    this.tiles = [];
    this.generateMission1Map(this.seed);
  }

  public getTile(tx: number, ty: number): MapTile | null {
    if (!isValidTile(tx, ty)) {
      return null;
    }
    return this.tiles[ty]?.[tx] ?? null;
  }

  /**
   * 剛石為地圖邊界，指標去唔到（設計文件 §5.1）
   */
  public isPointerAllowed(tx: number, ty: number): boolean {
    const tile = this.getTile(tx, ty);
    return tile !== null && tile.geology !== 'bedrock';
  }

  public canWalkOn(tx: number, ty: number): boolean {
    const tile = this.getTile(tx, ty);
    return tile !== null && tile.geology === 'excavated';
  }

  /**
   * 挖地（設計文件 §5.1）
   */
  public dig(tx: number, ty: number): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile) {
      return { ok: false, message: '超出地圖範圍。' };
    }

    if (tile.geology === 'bedrock') {
      return { ok: false, message: '剛石係地圖邊界，無法選取。' };
    }

    if (tile.geology === 'rock') {
      return { ok: false, message: '岩石地質：任何情況都無法挖掘或建造。' };
    }

    if (tile.geology === 'excavated') {
      return { ok: false, message: '呢格已經挖空咗。' };
    }

    if (tile.geology === 'hard' && !this.hasSpecialDevice) {
      return {
        ok: false,
        message: '硬土地質：需要先喺寶箱搵到「特殊裝置」先可以挖掘！',
      };
    }

    const wasHard = tile.geology === 'hard';
    tile.geology = 'excavated';

    if (tile.hiddenTreasure && !tile.treasureRevealed) {
      tile.treasureRevealed = true;
      this.treasuresFound += 1;
      const reward = tile.hiddenTreasure;

      if (reward.kind === 'special_device') {
        this.hasSpecialDevice = true;
        return {
          ok: true,
          message: `挖開${wasHard ? '硬土' : '軟土'}！發現寶箱：【${reward.label}】— 而家可以挖掘硬土！`,
          treasureFound: reward,
        };
      }

      return {
        ok: true,
        message: `挖開${wasHard ? '硬土' : '軟土'}！發現寶箱：【${reward.label}】`,
        treasureFound: reward,
        fundsDelta: reward.fundsDelta ?? 0,
      };
    }

    return {
      ok: true,
      message: `已挖掘${wasHard ? '硬土' : '軟土'} (${tx}, ${ty})，開出可用空間。`,
    };
  }

  /**
   * 鋪設通路（1x1，0 萬）或樓梯（1x1，10 萬）
   */
  public buildPassage(
    tx: number,
    ty: number,
    type: 'corridor' | 'stairs',
    currentFunds: number
  ): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile) {
      return { ok: false, message: '超出地圖範圍。' };
    }
    if (tile.geology !== 'excavated') {
      return { ok: false, message: '請先挖開空間先可以鋪設通路／樓梯。' };
    }
    if (tile.structure !== 'none') {
      return { ok: false, message: '呢格已經有設施結構。' };
    }

    const cost = STRUCTURE_COSTS[type];
    if (currentFunds < cost) {
      return { ok: false, message: `資金不足（需要 ${cost} 萬元）。` };
    }

    tile.structure = type;
    const label = type === 'corridor' ? '通路' : '樓梯';
    return {
      ok: true,
      message: `已於 (${tx}, ${ty}) 建造${label}（-${cost} 萬元）。`,
      fundsDelta: -cost,
    };
  }

  /**
   * 建造或延伸普通電梯（設計文件 §5.4：(3+n)x1，成本 100 萬，上限 8 座）
   * - 如果上下相鄰已有電梯：延伸該電梯 1 格（不計新座數，免費延伸或收 20 萬；此處依伸縮特性免費延伸）
   * - 否則：建造新一座 3x1 縱向電梯（ty, ty+1, ty+2 必須為已挖掘且無其他結構）
   */
  public buildElevator(tx: number, ty: number, currentFunds: number): ActionResult {
    const tile = this.getTile(tx, ty);
    if (!tile || tile.geology !== 'excavated') {
      return { ok: false, message: '電梯必須建喺已挖掘嘅空間。' };
    }

    if (tile.structure !== 'none') {
      return { ok: false, message: '呢格已經有結構，無法放置電梯。' };
    }

    // 檢查可否伸縮延伸相鄰上下電梯
    const above = this.getTile(tx, ty - 1);
    const below = this.getTile(tx, ty + 1);
    const adjacentGroup =
      (above?.structure === 'elevator' ? above.elevatorGroupId : null) ??
      (below?.structure === 'elevator' ? below.elevatorGroupId : null);

    if (adjacentGroup !== null) {
      tile.structure = 'elevator';
      tile.elevatorGroupId = adjacentGroup;
      return {
        ok: true,
        message: `已伸縮延伸電梯 #${adjacentGroup} 至 (${tx}, ${ty})。`,
        fundsDelta: 0,
      };
    }

    if (this.elevatorCount >= MAX_ELEVATORS) {
      return {
        ok: false,
        message: `普通電梯已達上限（${MAX_ELEVATORS} 座）。`,
      };
    }

    const cost = STRUCTURE_COSTS.elevator;
    if (currentFunds < cost) {
      return { ok: false, message: `資金不足（建造電梯需要 ${cost} 萬元）。` };
    }

    // 檢查 3 格縱向空間 (ty, ty+1, ty+2)
    const span: MapTile[] = [];
    for (let dy = 0; dy < 3; dy += 1) {
      const t = this.getTile(tx, ty + dy);
      if (!t || t.geology !== 'excavated' || t.structure !== 'none') {
        return {
          ok: false,
          message: '新普通電梯需要連續 3 格縱向已挖掘空位（(3+n)x1）。',
        };
      }
      span.push(t);
    }

    const groupId = this.nextElevatorGroupId;
    this.nextElevatorGroupId += 1;
    this.elevatorCount += 1;

    for (const cell of span) {
      cell.structure = 'elevator';
      cell.elevatorGroupId = groupId;
    }

    return {
      ok: true,
      message: `已建造普通電梯 #${groupId}（3x1，-${cost} 萬元，目前 ${this.elevatorCount}/${MAX_ELEVATORS} 座）。`,
      fundsDelta: -cost,
    };
  }

  private generateMission1Map(seed: number): void {
    // 嚴格採用確定性 Seeded RNG，相同地圖種子必重現完全相同嘅地層、岩脈與地下寶箱分佈
    const runSeed = (seed >>> 0) || 0x9e3779b9;
    const rng = createSeededRng(runSeed);
    const phaseA = rng() * Math.PI * 2;
    const phaseB = rng() * Math.PI * 2;
    const hardLineBase = 4.2 + rng() * 1.4;
    const rockLineBase = 9.0 + rng() * 1.6;

    for (let ty = 0; ty < this.height; ty += 1) {
      const row: MapTile[] = [];
      for (let tx = 0; tx < this.width; tx += 1) {
        const isBorder =
          tx === 0 || ty === 0 || tx === this.width - 1 || ty === this.height - 1;

        let geology: GeologyType = 'soft';
        if (isBorder) {
          geology = 'bedrock';
        } else {
          // 自然沉積地層波浪：上層以軟土為主，中層過渡硬土，深層出現岩脈
          const wave =
            Math.sin(tx * 0.32 + phaseA) * 1.15 +
            Math.cos(tx * 0.17 + phaseB) * 0.85;
          const hardThreshold = hardLineBase + wave;
          const rockThreshold = rockLineBase + wave * 0.9;
          const r = rng();

          if (ty >= rockThreshold) {
            geology = r < 0.34 ? 'rock' : r < 0.84 ? 'hard' : 'soft';
          } else if (ty >= hardThreshold) {
            geology = r < 0.56 ? 'hard' : r < 0.62 ? 'rock' : 'soft';
          } else {
            geology = r < 0.08 ? 'hard' : 'soft';
          }
        }

        row.push({
          tx,
          ty,
          geology,
          structure: 'none',
          elevatorGroupId: null,
          hiddenTreasure: null,
          treasureRevealed: false,
        });
      }
      this.tiles.push(row);
    }

    // 喺中深層生成 5–7 組自然岩脈（2x2 / 3x2），取代零散單格噪點
    const clusterCount = 5 + Math.floor(rng() * 3);
    for (let i = 0; i < clusterCount; i += 1) {
      const cx = 2 + Math.floor(rng() * Math.max(1, this.width - 5));
      const cy = 3 + Math.floor(rng() * Math.max(1, this.height - 5));
      const cw = rng() < 0.45 ? 3 : 2;
      const ch = 2;
      for (let dy = 0; dy < ch; dy += 1) {
        for (let dx = 0; dx < cw; dx += 1) {
          const cell = this.getTile(cx + dx, cy + dy);
          if (!cell || cell.geology === 'bedrock') continue;
          if (dx === cw - 1 && dy === ch - 1 && rng() < 0.4) continue;
          cell.geology = 'rock';
        }
      }
    }

    // 初始已挖掘空間：由地面裝甲入口 (centerTx-1..centerTx, 0) 直接接通落 B1–B2，符合秘密基地由出口向下擴建邏輯
    const centerTx = Math.floor(this.width / 2);
    for (let tx = centerTx - 1; tx <= centerTx; tx += 1) {
      const shaft = this.getTile(tx, 0);
      if (shaft) {
        shaft.geology = 'excavated';
        shaft.structure = tx === centerTx ? 'elevator' : 'corridor';
        shaft.hiddenTreasure = null;
      }
    }
    for (let ty = 1; ty <= 2; ty += 1) {
      for (let tx = centerTx - 2; tx <= centerTx + 1; tx += 1) {
        const cell = this.getTile(tx, ty);
        if (cell) {
          cell.geology = 'excavated';
          cell.structure = tx === centerTx ? 'elevator' : 'none';
          cell.hiddenTreasure = null;
        }
      }
    }
    this.elevatorCount = 1;

    // 確保起點周邊既有軟土、硬土、岩石樣本，方便玩家即時體驗
    const sampleSoft = this.getTile(centerTx - 3, 1);
    if (sampleSoft) {
      sampleSoft.geology = 'soft';
      sampleSoft.hiddenTreasure = {
        kind: 'special_device',
        label: '特殊掘削裝置（解鎖硬土）',
      };
    }
    const sampleHard = this.getTile(centerTx + 2, 1);
    if (sampleHard) {
      sampleHard.geology = 'hard';
      sampleHard.hiddenTreasure = {
        kind: 'funds',
        label: '埋藏金塊（+1,000 萬元）',
        fundsDelta: 1000,
      };
    }
    const sampleRock = this.getTile(centerTx + 2, 2);
    if (sampleRock) {
      sampleRock.geology = 'rock';
      sampleRock.hiddenTreasure = null;
    }

    // 隨機喺軟土／硬土埋藏寶箱（約 16 個，含 R1 寶箱英雄金剛狼）
    let placedSpecial = 1;
    let placedWolverine = false;
    for (let ty = 1; ty < this.height - 1; ty += 1) {
      for (let tx = 1; tx < this.width - 1; tx += 1) {
        const cell = this.getTile(tx, ty);
        if (!cell || cell.hiddenTreasure !== null) {
          continue;
        }
        if (cell.geology !== 'soft' && cell.geology !== 'hard') {
          continue;
        }
        if (rng() < 0.055) {
          const roll = rng();
          if (roll < 0.18 && placedSpecial < 3 && cell.geology === 'soft') {
            placedSpecial += 1;
            cell.hiddenTreasure = {
              kind: 'special_device',
              label: '特殊掘削裝置（解鎖硬土）',
            };
          } else if (roll < 0.65) {
            const amount = rng() < 0.5 ? 500 : 1000;
            cell.hiddenTreasure = {
              kind: 'funds',
              label: `地下金庫（+${amount} 萬元）`,
              fundsDelta: amount,
            };
          } else if (roll < 0.88) {
            if (!placedWolverine) {
              placedWolverine = true;
              cell.hiddenTreasure = {
                kind: 'hero_intel',
                label: '金剛狼（X武器檔案・招募）',
                recruitUnitId: 'hero_wolverine',
              };
            } else {
              const hero =
                ORIGINAL_HERO_REWARDS[Math.floor(rng() * ORIGINAL_HERO_REWARDS.length)] ??
                '蒼穹騎士・零（情報）';
              cell.hiddenTreasure = { kind: 'hero_intel', label: hero };
            }
          } else {
            const giant =
              ORIGINAL_GIANT_REWARDS[Math.floor(rng() * ORIGINAL_GIANT_REWARDS.length)] ??
              '鐵甲巨人・泰坦一號（藍圖）';
            cell.hiddenTreasure = { kind: 'giant_blueprint', label: giant };
          }
        }
      }
    }
  }
}
