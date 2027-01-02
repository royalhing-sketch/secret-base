import type { GeologyType, StructureType } from './mapSystem';

export type SpaceKind = 'connected' | 'cave';

export const CAVE_VARIANT_COUNT = 4;
export const CONNECTED_VARIANT_COUNT = 2;

export interface SpaceTileInfo {
  geology: GeologyType;
  structure: StructureType;
}

export interface SpaceConnectionGrid {
  width: number;
  height: number;
  seed: number;
  getTile: (tx: number, ty: number) => SpaceTileInfo | null;
  hasRoomAt: (tx: number, ty: number) => boolean;
}

export interface SpaceClassificationResult {
  kindGrid: (SpaceKind | null)[][];
  caveVariantGrid: (number | null)[][];
  connectedCount: number;
  caveCount: number;
  caveVariantCounts: Record<number, number>;
}

/**
 * 決定性座標雜湊（純函數，用於洞穴支撐樑變體與金屬壁板節奏）
 */
export function hashSpaceCell(tx: number, ty: number, seed: number, salt = 0): number {
  let h =
    (Math.imul(tx | 0, 374761393) +
      Math.imul(ty | 0, 668265263) +
      Math.imul(seed | 0, 1442695041) +
      Math.imul(salt | 0, 2246822519)) |
    0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * 判斷目前工具模式是否屬於「建造類」（需顯示虛線可建造提示）
 */
export function isBuildToolMode(tool: string): boolean {
  if (
    tool === 'dig' ||
    tool === 'corridor' ||
    tool === 'stairs' ||
    tool === 'elevator'
  ) {
    return true;
  }
  return tool.startsWith('room:') || tool.startsWith('trap:');
}

/**
 * 連通基地空間分類（BFS 連通分量）：
 * - 對所有 geology === 'excavated' 格做 4-鄰接 BFS。
 * - 分量內若包含任何 structure !== 'none'（corridor/stairs/elevator）、
 *   或任何房間格（hasRoomAt === true）、或位於地面入口列（ty === 0），
 *   則整個分量歸類為 'connected'（連通基地空間）。
 * - 其餘已挖掘分量歸類為 'cave'（未連通洞穴），並以決定性避重演算法分配
 *   CAVE_VARIANT_COUNT 種支撐樑變體，確保四鄰不同款。
 */
export function classifySpaceConnections(
  grid: SpaceConnectionGrid,
  variantCount = CAVE_VARIANT_COUNT
): SpaceClassificationResult {
  const { width, height, seed, getTile, hasRoomAt } = grid;
  const effectiveVariantCount = Math.max(1, Math.floor(variantCount));

  const kindGrid: (SpaceKind | null)[][] = new Array(height);
  const caveVariantGrid: (number | null)[][] = new Array(height);
  const totalCells = width * height;
  const visited = new Uint8Array(totalCells);
  const queue = new Int32Array(totalCells);

  for (let ty = 0; ty < height; ty += 1) {
    kindGrid[ty] = new Array<SpaceKind | null>(width).fill(null);
    caveVariantGrid[ty] = new Array<number | null>(width).fill(null);
  }

  let connectedCount = 0;
  let caveCount = 0;
  const caveVariantCounts: Record<number, number> = {};
  for (let v = 0; v < effectiveVariantCount; v += 1) {
    caveVariantCounts[v] = 0;
  }

  for (let ty = 0; ty < height; ty += 1) {
    const rowBase = ty * width;
    for (let tx = 0; tx < width; tx += 1) {
      const startIdx = rowBase + tx;
      if (visited[startIdx]) continue;
      const startTile = getTile(tx, ty);
      if (!startTile || startTile.geology !== 'excavated') continue;

      let head = 0;
      let tail = 0;
      queue[tail] = startIdx;
      tail += 1;
      visited[startIdx] = 1;
      let isConnected = false;

      while (head < tail) {
        const curIdx = queue[head]!;
        head += 1;
        const cx = curIdx % width;
        const cy = (curIdx - cx) / width;

        const curTile = getTile(cx, cy);
        if (
          !isConnected &&
          (cy === 0 ||
            (curTile !== null && curTile.structure !== 'none') ||
            hasRoomAt(cx, cy))
        ) {
          isConnected = true;
        }

        // 4-鄰接展開（右、左、下、上）
        if (cx + 1 < width) {
          const nIdx = curIdx + 1;
          if (!visited[nIdx]) {
            const nt = getTile(cx + 1, cy);
            if (nt && nt.geology === 'excavated') {
              visited[nIdx] = 1;
              queue[tail] = nIdx;
              tail += 1;
            }
          }
        }
        if (cx > 0) {
          const nIdx = curIdx - 1;
          if (!visited[nIdx]) {
            const nt = getTile(cx - 1, cy);
            if (nt && nt.geology === 'excavated') {
              visited[nIdx] = 1;
              queue[tail] = nIdx;
              tail += 1;
            }
          }
        }
        if (cy + 1 < height) {
          const nIdx = curIdx + width;
          if (!visited[nIdx]) {
            const nt = getTile(cx, cy + 1);
            if (nt && nt.geology === 'excavated') {
              visited[nIdx] = 1;
              queue[tail] = nIdx;
              tail += 1;
            }
          }
        }
        if (cy > 0) {
          const nIdx = curIdx - width;
          if (!visited[nIdx]) {
            const nt = getTile(cx, cy - 1);
            if (nt && nt.geology === 'excavated') {
              visited[nIdx] = 1;
              queue[tail] = nIdx;
              tail += 1;
            }
          }
        }
      }

      const kind: SpaceKind = isConnected ? 'connected' : 'cave';
      for (let i = 0; i < tail; i += 1) {
        const idx = queue[i]!;
        const cx = idx % width;
        const cy = (idx - cx) / width;
        kindGrid[cy]![cx] = kind;
      }
      if (isConnected) {
        connectedCount += tail;
      } else {
        caveCount += tail;
      }
    }
  }

  // 行優先決定性分配未連通洞穴變體，避開左鄰與上鄰（四變體時必有至少 2 種候選，再盡量避開左上／右上對角與隔一格重複）
  for (let ty = 0; ty < height; ty += 1) {
    const kindRow = kindGrid[ty]!;
    const varRow = caveVariantGrid[ty]!;
    const prevVarRow = ty > 0 ? caveVariantGrid[ty - 1]! : null;
    const prev2VarRow = ty > 1 ? caveVariantGrid[ty - 2]! : null;

    for (let tx = 0; tx < width; tx += 1) {
      if (kindRow[tx] !== 'cave') continue;

      const leftVar = tx > 0 ? varRow[tx - 1] : null;
      const topVar = prevVarRow ? prevVarRow[tx] : null;
      const topLeftVar = tx > 0 && prevVarRow ? prevVarRow[tx - 1] : null;
      const topRightVar = tx + 1 < width && prevVarRow ? prevVarRow[tx + 1] : null;
      const left2Var = tx > 1 ? varRow[tx - 2] : null;
      const top2Var = prev2VarRow ? prev2VarRow[tx] : null;

      const preferred = hashSpaceCell(tx, ty, seed, 73) % effectiveVariantCount;

      let chosen = preferred;
      let bestScore = Number.POSITIVE_INFINITY;
      for (let offset = 0; offset < effectiveVariantCount; offset += 1) {
        const candidate = (preferred + offset) % effectiveVariantCount;
        if (candidate === leftVar || candidate === topVar) continue;
        let score = 0;
        if (candidate === topLeftVar) score += 2;
        if (candidate === topRightVar) score += 2;
        if (candidate === left2Var) score += 3;
        if (candidate === top2Var) score += 3;
        if (score < bestScore) {
          bestScore = score;
          chosen = candidate;
          if (score === 0) break;
        }
      }

      varRow[tx] = chosen;
      caveVariantCounts[chosen] = (caveVariantCounts[chosen] ?? 0) + 1;
    }
  }

  return {
    kindGrid,
    caveVariantGrid,
    connectedCount,
    caveCount,
    caveVariantCounts,
  };
}

/**
 * 決定連通金屬走廊延續格嘅視覺變體（0 或 1），保持天花／管線／地板像素完全對齊，
 * 同時令燈具與背牆檢修板呈現自然交替節奏而無斷口。
 */
export function getConnectedCorridorVariant(tx: number, ty: number): number {
  return ((tx + ty * 3) & 1) === 0 ? 0 : 1;
}
