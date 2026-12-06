/**
 * 《秘密基地》核心設定與 16-bit 固定色板
 * 所有 sprite / tile / UI 必須嚴格使用 PALETTE 內嘅 16 種顏色。
 */

export const PALETTE = {
  VOID_BLACK: '#0d0e15',     // 01 背景、深陰影、描邊
  DEEP_NAVY: '#1b2236',      // 02 UI 底色、暗鋼鐵、深層陰影
  SLATE_BLUE: '#31415c',     // 03 基地鋼構、牆壁、剛石底色
  STEEL_GRAY: '#62738c',     // 04 金屬亮面、UI 邊框、岩石
  SILVER_MIST: '#aebbc9',    // 05 淺金屬、次要文字、格線
  PURE_WHITE: '#f0f4f8',     // 06 主要文字、高光
  EARTH_DARK: '#3b251e',     // 07 硬土、深層泥土
  EARTH_MID: '#6b4432',      // 08 軟土、普通泥土
  EARTH_LIGHT: '#a67451',    // 09 已挖掘空間地面、泥土亮面
  ROCK_DARK: '#4a424d',      // 10 岩石（不可建造）
  GOLD_BRIGHT: '#f2c14e',    // 11 寶箱、資金、電力高亮
  AMBER_ORANGE: '#d96b27',   // 12 建造中、警告、能源
  CRIMSON_RED: '#c9363d',    // 13 英雄紅、敵襲、危險
  EMERALD_GREEN: '#3ea85b',  // 14 可建造、供電正常、糧食、HP
  CYBER_CYAN: '#38b6d9',     // 15 選取格、研發、玩家單位
  ROYAL_PURPLE: '#7c4dff',   // 16 特殊裝置、電梯、中Boss
} as const;

export type PaletteKey = keyof typeof PALETTE;

export const PALETTE_HEX: Record<PaletteKey, number> = {
  VOID_BLACK: 0x0d0e15,
  DEEP_NAVY: 0x1b2236,
  SLATE_BLUE: 0x31415c,
  STEEL_GRAY: 0x62738c,
  SILVER_MIST: 0xaebbc9,
  PURE_WHITE: 0xf0f4f8,
  EARTH_DARK: 0x3b251e,
  EARTH_MID: 0x6b4432,
  EARTH_LIGHT: 0xa67451,
  ROCK_DARK: 0x4a424d,
  GOLD_BRIGHT: 0xf2c14e,
  AMBER_ORANGE: 0xd96b27,
  CRIMSON_RED: 0xc9363d,
  EMERALD_GREEN: 0x3ea85b,
  CYBER_CYAN: 0x38b6d9,
  ROYAL_PURPLE: 0x7c4dff,
};

export const GAME_CONSTANTS = {
  GAME_TITLE: '秘密基地',
  MAP_WIDTH: 24,
  MAP_HEIGHT: 24,
  TILE_WIDTH: 48,
  TILE_HEIGHT: 24,
  /** 剖面圖（Cross-Section View — 路線 A 大比例微縮模型規格，72x72 正方形，保留充足天空空域畀戰機／飛行單位參戰） */
  CROSS_TILE_WIDTH: 72,
  CROSS_TILE_HEIGHT: 72,
  SURFACE_STRIP_HEIGHT: 260,
  MAX_SPRITES: 150,
  SPEED_MULTIPLIERS: {
    SLOW: 0.5,
    NORMAL: 1,
    FAST: 2,
  },
  /** 1 遊戲小時 ＝ 幾多現實秒（中速基準） */
  GAME_HOUR_SECONDS: 2,
} as const;

export interface WorldPoint {
  x: number;
  y: number;
}

export interface TileCoord {
  tx: number;
  ty: number;
}

/**
 * 等角座標換算：格子 (tx, ty) → 世界座標中心點 (x, y)
 */
export function tileToWorld(
  tx: number,
  ty: number,
  originX = 0,
  originY = 0
): WorldPoint {
  const halfW = GAME_CONSTANTS.TILE_WIDTH / 2;
  const halfH = GAME_CONSTANTS.TILE_HEIGHT / 2;
  return {
    x: originX + (tx - ty) * halfW,
    y: originY + (tx + ty) * halfH,
  };
}

/**
 * 等角座標反算：世界座標 (wx, wy) → 格子座標 (tx, ty)
 */
export function worldToTile(
  wx: number,
  wy: number,
  originX = 0,
  originY = 0
): TileCoord {
  const halfW = GAME_CONSTANTS.TILE_WIDTH / 2;
  const halfH = GAME_CONSTANTS.TILE_HEIGHT / 2;
  const dx = wx - originX;
  const dy = wy - originY;
  const tx = Math.floor((dx / halfW + dy / halfH) / 2);
  const ty = Math.floor((dy / halfH - dx / halfW) / 2);
  return { tx, ty };
}

export function isValidTile(tx: number, ty: number): boolean {
  return (
    tx >= 0 &&
    ty >= 0 &&
    tx < GAME_CONSTANTS.MAP_WIDTH &&
    ty < GAME_CONSTANTS.MAP_HEIGHT
  );
}

/**
 * 剖面圖正交座標換算：格子 (tx, ty) → 世界座標中心點 (x, y)
 * tx = 橫向位置（左→右）；ty = 地下深度（上淺→下深）；上方保留地面帶高度。
 */
export function crossTileToWorld(
  tx: number,
  ty: number,
  originX = 0,
  originY = 0
): WorldPoint {
  const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
  const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
  return {
    x: originX + tx * tw + tw / 2,
    y: originY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + ty * th + th / 2,
  };
}

/**
 * 剖面圖正交座標反算：世界座標 (wx, wy) → 格子座標 (tx, ty)
 */
export function worldToCrossTile(
  wx: number,
  wy: number,
  originX = 0,
  originY = 0
): TileCoord {
  const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
  const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
  const tx = Math.floor((wx - originX) / tw);
  const ty = Math.floor((wy - originY - GAME_CONSTANTS.SURFACE_STRIP_HEIGHT) / th);
  return { tx, ty };
}
