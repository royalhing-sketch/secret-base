import Phaser from 'phaser';
import { GAME_CONSTANTS } from '../config';
import { ALL_ROOMS, RoomId } from '../data/rooms';

export const PAINTERLY_ROOM_TEXTURE_PREFIX = 'room-painterly-';

/** 2× 超採樣倍率，確保厚塗筆觸、金屬高光與光暈漸層縮放後依然細膩 */
const SUPERSAMPLE = 2;

export function getPainterlyRoomTextureKey(type: RoomId): string {
  return `${PAINTERLY_ROOM_TEXTURE_PREFIX}${type}`;
}

interface RoomPaintTheme {
  wallTop: string;
  wallMid: string;
  wallBot: string;
  panelTint: string;
  floorTop: string;
  floorBot: string;
  ambientLightRgb: string;
  accentLightRgb: string;
  rimHex: string;
  vignetteStrength: number;
}

/** 配合英雄／巨獸美術方向：低飽和沉穩工業色調＋戲劇性暖光／輪廓光 */
const ROOM_THEMES: Readonly<Record<RoomId, RoomPaintTheme>> = {
  command: {
    wallTop: '#141b26',
    wallMid: '#212b3a',
    wallBot: '#18202c',
    panelTint: '#2b384a',
    floorTop: '#242c38',
    floorBot: '#11161f',
    ambientLightRgb: '82, 168, 198',
    accentLightRgb: '226, 178, 102',
    rimHex: '#7cc6db',
    vignetteStrength: 0.62,
  },
  power: {
    wallTop: '#1c1714',
    wallMid: '#2d241d',
    wallBot: '#1d1713',
    panelTint: '#3a2e24',
    floorTop: '#2a221c',
    floorBot: '#130f0d',
    ambientLightRgb: '234, 152, 68',
    accentLightRgb: '246, 206, 118',
    rimHex: '#ebb467',
    vignetteStrength: 0.66,
  },
  research: {
    wallTop: '#141e24',
    wallMid: '#203038',
    wallBot: '#172329',
    panelTint: '#2c404a',
    floorTop: '#26343c',
    floorBot: '#11191e',
    ambientLightRgb: '78, 184, 196',
    accentLightRgb: '218, 184, 122',
    rimHex: '#89d4dc',
    vignetteStrength: 0.58,
  },
  factory: {
    wallTop: '#1b1817',
    wallMid: '#2c2623',
    wallBot: '#1c1816',
    panelTint: '#3c342f',
    floorTop: '#2c2622',
    floorBot: '#12100f',
    ambientLightRgb: '228, 126, 56',
    accentLightRgb: '242, 194, 108',
    rimHex: '#e39c5d',
    vignetteStrength: 0.68,
  },
  warehouse: {
    wallTop: '#1a1a18',
    wallMid: '#2c2b26',
    wallBot: '#1c1b18',
    panelTint: '#3a3830',
    floorTop: '#2e2c26',
    floorBot: '#151411',
    ambientLightRgb: '218, 174, 104',
    accentLightRgb: '164, 174, 162',
    rimHex: '#d4b483',
    vignetteStrength: 0.64,
  },
  security: {
    wallTop: '#141b1b',
    wallMid: '#202b2c',
    wallBot: '#161e1f',
    panelTint: '#2b393b',
    floorTop: '#222c2d',
    floorBot: '#101516',
    ambientLightRgb: '92, 176, 138',
    accentLightRgb: '214, 152, 86',
    rimHex: '#84c4a4',
    vignetteStrength: 0.64,
  },
  rest: {
    wallTop: '#201a16',
    wallMid: '#342921',
    wallBot: '#241c17',
    panelTint: '#45372d',
    floorTop: '#362a20',
    floorBot: '#19130e',
    ambientLightRgb: '238, 176, 102',
    accentLightRgb: '248, 214, 146',
    rimHex: '#ecc086',
    vignetteStrength: 0.56,
  },
  medical: {
    wallTop: '#1b2326',
    wallMid: '#2c373c',
    wallBot: '#1f282c',
    panelTint: '#3b484e',
    floorTop: '#333f44',
    floorBot: '#182024',
    ambientLightRgb: '104, 194, 164',
    accentLightRgb: '210, 92, 96',
    rimHex: '#b8d6d2',
    vignetteStrength: 0.52,
  },
  granary: {
    wallTop: '#1e1a15',
    wallMid: '#312a21',
    wallBot: '#211c16',
    panelTint: '#40372b',
    floorTop: '#332b21',
    floorBot: '#17130e',
    ambientLightRgb: '226, 180, 98',
    accentLightRgb: '188, 148, 92',
    rimHex: '#ddb978',
    vignetteStrength: 0.62,
  },
  interrogation: {
    wallTop: '#111317',
    wallMid: '#1d2026',
    wallBot: '#13151a',
    panelTint: '#262a32',
    floorTop: '#202329',
    floorBot: '#0c0d11',
    ambientLightRgb: '234, 194, 124',
    accentLightRgb: '158, 172, 190',
    rimHex: '#dec08a',
    vignetteStrength: 0.82,
  },
  aux_power: {
    wallTop: '#141a22',
    wallMid: '#212b38',
    wallBot: '#151c25',
    panelTint: '#2e3c4c',
    floorTop: '#242e3a',
    floorBot: '#0f141b',
    ambientLightRgb: '96, 188, 218',
    accentLightRgb: '236, 194, 102',
    rimHex: '#8dd2e8',
    vignetteStrength: 0.64,
  },
  hangar: {
    wallTop: '#13161e',
    wallMid: '#212734',
    wallBot: '#151923',
    panelTint: '#2c3444',
    floorTop: '#262c36',
    floorBot: '#101319',
    ambientLightRgb: '226, 156, 78',
    accentLightRgb: '104, 168, 206',
    rimHex: '#c8d2de',
    vignetteStrength: 0.72,
  },
};

function createSeededRand(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashRoomKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * 預先將 12 種地下房間嘅程式厚塗美術紋理一次生成並快取至 TextureManager（熱迴圈零配置）。
 */
export function ensurePainterlyRoomTextures(scene: Phaser.Scene): void {
  const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
  const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
  const roomIds = Object.keys(ALL_ROOMS) as RoomId[];

  for (let i = 0; i < roomIds.length; i += 1) {
    const type = roomIds[i];
    if (!type) continue;
    const key = getPainterlyRoomTextureKey(type);
    if (scene.textures.exists(key)) continue;

    const def = ALL_ROOMS[type];
    const w = def.width * tw;
    const h = def.height * th;

    let canvasTex: Phaser.Textures.CanvasTexture | null = null;
    try {
      canvasTex = scene.textures.createCanvas(key, w * SUPERSAMPLE, h * SUPERSAMPLE);
    } catch {
      canvasTex = null;
    }
    if (!canvasTex) continue;

    const ctx = canvasTex.getContext();
    ctx.save();
    ctx.clearRect(0, 0, w * SUPERSAMPLE, h * SUPERSAMPLE);
    ctx.scale(SUPERSAMPLE, SUPERSAMPLE);

    const theme = ROOM_THEMES[type];
    const rand = createSeededRand(hashRoomKey(type) ^ 0x9e3779b9);

    drawPainterlyShell(ctx, w, h, theme, rand);
    paintRoomSignatureProps(ctx, type, w, h, theme, rand);
    drawAtmosphericRimAndVignette(ctx, w, h, theme);
    drawStructuralForegroundFrame(ctx, w, h, theme);

    ctx.restore();
    canvasTex.refresh();
    canvasTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
}

/* -------------------------------------------------------------------------- */
/*  共用厚塗材質、金屬光澤、鉚釘、徑向暖光與地板倒影工具                        */
/* -------------------------------------------------------------------------- */

function drawPainterlyShell(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme,
  rand: () => number
): void {
  const floorY = h - 9;

  // 1. 牆面縱向明暗基底
  const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
  wallGrad.addColorStop(0, theme.wallTop);
  wallGrad.addColorStop(0.45, theme.wallMid);
  wallGrad.addColorStop(1, theme.wallBot);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, floorY);

  // 2. 分段裝甲牆板接縫與刷絲金屬光澤
  const panelW = w >= 200 ? 36 : w >= 120 ? 32 : 24;
  for (let px = 6; px < w - 6; px += panelW) {
    const pw = Math.min(panelW - 2, w - 6 - px);
    if (pw < 8) continue;

    const panelGrad = ctx.createLinearGradient(px, 6, px + pw, floorY - 2);
    panelGrad.addColorStop(0, 'rgba(220, 232, 245, 0.065)');
    panelGrad.addColorStop(0.35, 'rgba(180, 198, 214, 0.02)');
    panelGrad.addColorStop(0.7, 'rgba(12, 16, 24, 0.05)');
    panelGrad.addColorStop(1, 'rgba(210, 224, 238, 0.045)');
    ctx.fillStyle = panelGrad;
    ctx.fillRect(px, 7, pw, floorY - 10);

    // 牆板垂直凹縫＋微弱亮邊
    ctx.fillStyle = 'rgba(7, 9, 14, 0.52)';
    ctx.fillRect(px, 7, 1, floorY - 9);
    ctx.fillStyle = 'rgba(215, 228, 242, 0.11)';
    ctx.fillRect(px + 1, 7, 1, floorY - 9);

    // 上下鉚釘
    drawRivet(ctx, px + 3, 10);
    drawRivet(ctx, px + pw - 3, 10);
    drawRivet(ctx, px + 3, floorY - 5);
    drawRivet(ctx, px + pw - 3, floorY - 5);
  }

  // 牆身中段橫向護牆板接縫
  const dadoY = Math.round(floorY * 0.56);
  ctx.fillStyle = 'rgba(8, 10, 16, 0.42)';
  ctx.fillRect(5, dadoY, w - 10, 1.5);
  ctx.fillStyle = 'rgba(220, 232, 244, 0.1)';
  ctx.fillRect(5, dadoY + 1.5, w - 10, 1);

  // 3. 厚塗筆觸肌理（短闊低透明筆觸，營造半寫實油畫／厚塗手感）
  const dabCount = Math.round((w * h) / 210);
  for (let i = 0; i < dabCount; i += 1) {
    const bx = 4 + rand() * (w - 8);
    const by = 6 + rand() * (floorY - 10);
    const bw = 5 + rand() * 14;
    const bh = 2 + rand() * 5;
    const warm = rand() > 0.45;
    const alpha = 0.022 + rand() * 0.042;
    ctx.fillStyle = warm
      ? `rgba(${theme.ambientLightRgb}, ${alpha.toFixed(3)})`
      : `rgba(10, 13, 20, ${(alpha * 1.45).toFixed(3)})`;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate((rand() - 0.5) * 0.28);
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.restore();
  }

  // 4. 金屬拉絲高光斜帶
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const sheenGrad = ctx.createLinearGradient(0, 6, w * 0.85, floorY);
  sheenGrad.addColorStop(0, 'rgba(205, 222, 238, 0.0)');
  sheenGrad.addColorStop(0.28, 'rgba(205, 222, 238, 0.055)');
  sheenGrad.addColorStop(0.45, 'rgba(205, 222, 238, 0.0)');
  sheenGrad.addColorStop(0.72, 'rgba(225, 212, 190, 0.045)');
  sheenGrad.addColorStop(1, 'rgba(205, 222, 238, 0.0)');
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(5, 6, w - 10, floorY - 6);
  ctx.restore();

  // 5. 工業鋼構地板（具金屬邊緣高光與接縫）
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, theme.floorTop);
  floorGrad.addColorStop(0.35, theme.panelTint);
  floorGrad.addColorStop(1, theme.floorBot);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  // 地板頂緣反光線＋踢腳線陰影
  ctx.fillStyle = 'rgba(6, 8, 12, 0.72)';
  ctx.fillRect(0, floorY - 1, w, 1.5);
  ctx.fillStyle = 'rgba(225, 236, 248, 0.22)';
  ctx.fillRect(4, floorY + 0.5, w - 8, 1);

  for (let fx = 18; fx < w - 10; fx += 24) {
    ctx.fillStyle = 'rgba(8, 10, 16, 0.45)';
    ctx.fillRect(fx, floorY + 1, 1, h - floorY - 2);
    ctx.fillStyle = 'rgba(220, 232, 245, 0.09)';
    ctx.fillRect(fx + 1, floorY + 1, 1, h - floorY - 2);
  }
}

function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = 'rgba(6, 8, 12, 0.72)';
  ctx.fillRect(x, y, 1.6, 1.6);
  ctx.fillStyle = 'rgba(218, 228, 240, 0.34)';
  ctx.fillRect(x - 0.3, y - 0.3, 1.0, 1.0);
}

function drawRadialLight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  rgb: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
  g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  g.addColorStop(0.42, `rgba(${rgb}, ${(alpha * 0.45).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLightCone(
  ctx: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  botY: number,
  topHalfW: number,
  botHalfW: number,
  rgb: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(topX, topY, topX, botY);
  g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  g.addColorStop(0.65, `rgba(${rgb}, ${(alpha * 0.36).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb}, 0.02)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(topX - topHalfW, topY);
  ctx.lineTo(topX + topHalfW, topY);
  ctx.lineTo(topX + botHalfW, botY);
  ctx.lineTo(topX - botHalfW, botY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFloorGloss(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  radiusX: number,
  rgb: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(cx, floorY + 4);
  ctx.scale(1, 0.24);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, radiusX);
  g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
  g.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.38).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMetallicBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  darkHex: string,
  midHex: string,
  rimHex: string
): void {
  // 接觸陰影
  ctx.fillStyle = 'rgba(5, 7, 11, 0.52)';
  ctx.fillRect(x + 1.5, y + 1.5, w, h);

  // 主體立體金屬漸層
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, midHex);
  g.addColorStop(0.55, darkHex);
  g.addColorStop(1, '#0d1016');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // 頂面／左緣輪廓光
  ctx.fillStyle = rimHex;
  ctx.globalAlpha = 0.42;
  ctx.fillRect(x, y, w, 1.2);
  ctx.globalAlpha = 0.22;
  ctx.fillRect(x, y, 1.2, h);
  ctx.globalAlpha = 1;

  // 外框收邊
  ctx.strokeStyle = 'rgba(6, 8, 12, 0.78)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(x + 0.45, y + 0.45, w - 0.9, h - 0.9);
}

function drawOverheadLampFixture(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  bulbHex: string,
  glowRgb: string,
  glowRadius: number,
  glowAlpha: number
): void {
  ctx.fillStyle = '#181d26';
  ctx.fillRect(cx - 7, y, 14, 3);
  ctx.fillStyle = '#4f5a6b';
  ctx.fillRect(cx - 6, y, 12, 1);
  ctx.fillStyle = bulbHex;
  ctx.fillRect(cx - 4.5, y + 2.5, 9, 1.8);
  drawRadialLight(ctx, cx, y + 5, 1, glowRadius, glowRgb, glowAlpha);
}

function drawAtmosphericRimAndVignette(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const s = theme.vignetteStrength;

  // 頂部天花壓暗（環境光遮蔽）
  const topAO = ctx.createLinearGradient(0, 0, 0, Math.min(22, h * 0.28));
  topAO.addColorStop(0, `rgba(6, 8, 13, ${(0.72 * s).toFixed(3)})`);
  topAO.addColorStop(1, 'rgba(6, 8, 13, 0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, w, Math.min(22, h * 0.28));

  // 左右牆柱內凹陰影
  const sideW = Math.min(22, w * 0.22);
  const leftAO = ctx.createLinearGradient(0, 0, sideW, 0);
  leftAO.addColorStop(0, `rgba(5, 7, 12, ${(0.74 * s).toFixed(3)})`);
  leftAO.addColorStop(1, 'rgba(5, 7, 12, 0)');
  ctx.fillStyle = leftAO;
  ctx.fillRect(0, 0, sideW, h);

  const rightAO = ctx.createLinearGradient(w, 0, w - sideW, 0);
  rightAO.addColorStop(0, `rgba(5, 7, 12, ${(0.74 * s).toFixed(3)})`);
  rightAO.addColorStop(1, 'rgba(5, 7, 12, 0)');
  ctx.fillStyle = rightAO;
  ctx.fillRect(w - sideW, 0, sideW, h);

  // 底部地板陰影
  const botAO = ctx.createLinearGradient(0, h - 14, 0, h);
  botAO.addColorStop(0, 'rgba(5, 7, 12, 0)');
  botAO.addColorStop(1, `rgba(5, 7, 12, ${(0.62 * s).toFixed(3)})`);
  ctx.fillStyle = botAO;
  ctx.fillRect(0, h - 14, w, 14);
}

function drawStructuralForegroundFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  // 頂部厚重鋼樑
  const beamGrad = ctx.createLinearGradient(0, 0, 0, 6);
  beamGrad.addColorStop(0, '#10141c');
  beamGrad.addColorStop(0.5, '#2b3444');
  beamGrad.addColorStop(1, '#0c0f16');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, w, 6);
  ctx.fillStyle = 'rgba(218, 230, 242, 0.2)';
  ctx.fillRect(2, 1, w - 4, 1);

  // 左右鋼構立柱
  for (const sx of [0, w - 4]) {
    const colGrad = ctx.createLinearGradient(sx, 0, sx + 4, 0);
    colGrad.addColorStop(0, '#10141c');
    colGrad.addColorStop(0.5, '#313b4d');
    colGrad.addColorStop(1, '#0d1017');
    ctx.fillStyle = colGrad;
    ctx.fillRect(sx, 0, 4, h);
  }

  // 樑柱鉚釘
  for (let rx = 10; rx < w - 8; rx += 22) {
    drawRivet(ctx, rx, 2.5);
  }
  for (let ry = 16; ry < h - 10; ry += 20) {
    drawRivet(ctx, 1.5, ry);
    drawRivet(ctx, w - 3, ry);
  }

  // 地板底部收邊＋微弱環境輪廓線
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, h - 2, w, 2);
  ctx.strokeStyle = theme.rimHex;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 1;
  ctx.strokeRect(4.5, 6.5, w - 9, h - 9);
  ctx.globalAlpha = 1;
}

/* -------------------------------------------------------------------------- */
/*  12 種地下房間專屬場景道具繪製（對齊 RoomMicroMotionRenderer 動態層座標）     */
/* -------------------------------------------------------------------------- */

function paintRoomSignatureProps(
  ctx: CanvasRenderingContext2D,
  type: RoomId,
  w: number,
  h: number,
  theme: RoomPaintTheme,
  rand: () => number
): void {
  switch (type) {
    case 'command':
      paintCommandRoom(ctx, w, h, theme);
      break;
    case 'power':
      paintPowerRoom(ctx, w, h, theme);
      break;
    case 'research':
      paintResearchRoom(ctx, w, h, theme);
      break;
    case 'factory':
      paintFactoryRoom(ctx, w, h, theme, rand);
      break;
    case 'warehouse':
      paintWarehouseRoom(ctx, w, h, theme, rand);
      break;
    case 'security':
      paintSecurityRoom(ctx, w, h, theme);
      break;
    case 'rest':
      paintRestRoom(ctx, w, h, theme);
      break;
    case 'medical':
      paintMedicalRoom(ctx, w, h, theme);
      break;
    case 'granary':
      paintGranaryRoom(ctx, w, h, theme, rand);
      break;
    case 'interrogation':
      paintInterrogationRoom(ctx, w, h, theme);
      break;
    case 'aux_power':
      paintAuxPowerRoom(ctx, w, h, theme);
      break;
    case 'hangar':
      paintHangarRoom(ctx, w, h, theme);
      break;
  }
}

/** 1. 司令室（3×1）：戰術大型螢幕光暈＋中央全息指揮桌＋雷達控制台 */
function paintCommandRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;

  // 頂部兩盞低調冷暖指揮燈
  drawOverheadLampFixture(ctx, w * 0.26, 6, '#e5c68a', theme.accentLightRgb, 48, 0.24);
  drawOverheadLampFixture(ctx, w * 0.72, 6, '#a8dce8', theme.ambientLightRgb, 52, 0.26);

  // 主牆大型戰術螢幕框架（配合微動態雙螢幕位置 0.16w & 0.42w）
  const scrX = w * 0.12;
  const scrY = h * 0.14;
  const scrW = w * 0.52;
  const scrH = h * 0.34;
  drawMetallicBox(ctx, scrX, scrY, scrW, scrH, '#16202d', '#29394d', '#86c8db');

  // 螢幕內部深青微光＋戰術等高線網格
  const scrGrad = ctx.createLinearGradient(scrX, scrY, scrX, scrY + scrH);
  scrGrad.addColorStop(0, '#102836');
  scrGrad.addColorStop(1, '#0b1924');
  ctx.fillStyle = scrGrad;
  ctx.fillRect(scrX + 3, scrY + 3, scrW - 6, scrH - 6);

  ctx.strokeStyle = 'rgba(92, 198, 218, 0.22)';
  ctx.lineWidth = 0.6;
  for (let gx = scrX + 10; gx < scrX + scrW - 6; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, scrY + 3);
    ctx.lineTo(gx, scrY + scrH - 3);
    ctx.stroke();
  }
  for (let gy = scrY + 8; gy < scrY + scrH - 4; gy += 7) {
    ctx.beginPath();
    ctx.moveTo(scrX + 3, gy);
    ctx.lineTo(scrX + scrW - 3, gy);
    ctx.stroke();
  }
  // 大螢幕溢出光暈
  drawRadialLight(ctx, scrX + scrW * 0.5, scrY + scrH * 0.5, 4, 64, theme.ambientLightRgb, 0.34);

  // 右側雷達座（配合微動態雷達 0.82w, 0.35h）
  const radX = w * 0.74;
  const radY = h * 0.16;
  const radW = w * 0.17;
  const radH = h * 0.38;
  drawMetallicBox(ctx, radX, radY, radW, radH, '#18212b', '#2c3948', '#89c4a6');
  drawRadialLight(ctx, w * 0.82, h * 0.35, 2, 24, '94, 186, 138', 0.24);

  // 左右操作控制台剪影
  drawMetallicBox(ctx, w * 0.06, floorY - 16, 26, 16, '#1a222d', '#313d4d', '#9bb0c4');
  drawMetallicBox(ctx, w * 0.77, floorY - 15, 34, 15, '#1a222d', '#313d4d', '#9bb0c4');
  // 控制台指示燈點
  ctx.fillStyle = '#e8b96a';
  ctx.fillRect(w * 0.08, floorY - 12, 4, 1.8);
  ctx.fillStyle = '#5cc6db';
  ctx.fillRect(w * 0.12, floorY - 12, 6, 1.8);
  ctx.fillStyle = '#5eb886';
  ctx.fillRect(w * 0.8, floorY - 11, 8, 1.8);

  // 中央全息投影指揮桌（核心視覺焦點）
  const tblX = w * 0.35;
  const tblW = w * 0.3;
  const tblTopY = floorY - 16;
  // 桌座斜撐
  drawMetallicBox(ctx, tblX + 8, tblTopY + 5, tblW - 16, 11, '#141a24', '#263242', '#7db6cc');
  // 桌面裝甲邊緣
  drawMetallicBox(ctx, tblX, tblTopY, tblW, 6, '#1c2635', '#394b61', '#a5d7e8');
  // 全息發射槽
  ctx.fillStyle = '#6bd8ee';
  ctx.fillRect(tblX + 8, tblTopY + 1.2, tblW - 16, 2.2);

  // 向上投射嘅全息立體光錐與基地線框山峰
  const holoCx = w * 0.5;
  drawLightCone(ctx, holoCx, tblTopY - 18, tblTopY + 1, 22, 12, '88, 212, 232', 0.32);
  drawRadialLight(ctx, holoCx, tblTopY - 6, 2, 34, '88, 212, 232', 0.44);
  ctx.strokeStyle = 'rgba(148, 236, 248, 0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(holoCx, tblTopY - 6, 14, 4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(holoCx - 11, tblTopY - 5);
  ctx.lineTo(holoCx - 3, tblTopY - 13);
  ctx.lineTo(holoCx + 4, tblTopY - 9);
  ctx.lineTo(holoCx + 10, tblTopY - 14);
  ctx.stroke();

  // 地板青藍＋暖金反光倒影
  drawFloorGloss(ctx, holoCx, floorY, 44, '86, 198, 222', 0.36);
  drawFloorGloss(ctx, w * 0.25, floorY, 26, theme.accentLightRgb, 0.18);
}

/** 2. 動力室（2×1）：反應爐核心強暖光暈＋粗重電纜＋左右渦輪機組 */
function paintPowerRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;
  const cx = w * 0.5;
  const cy = h * 0.47;

  // 粗重高壓懸吊電纜（左右弧形連入反應爐）
  ctx.lineCap = 'round';
  const cables: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [6, 12, w * 0.24, h * 0.36, cx - 18, cy - 4],
    [6, 20, w * 0.22, h * 0.52, cx - 16, cy + 8],
    [w - 6, 12, w * 0.76, h * 0.36, cx + 18, cy - 4],
    [w - 6, 20, w * 0.78, h * 0.52, cx + 16, cy + 8],
  ];
  for (let i = 0; i < cables.length; i += 1) {
    const c = cables[i];
    if (!c) continue;
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(c[0], c[1]);
    ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]);
    ctx.stroke();

    ctx.strokeStyle = i % 2 === 0 ? '#5c4b3d' : '#4a5462';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(c[0], c[1]);
    ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(244, 194, 118, 0.34)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(c[0], c[1] - 0.6);
    ctx.quadraticCurveTo(c[2], c[3] - 0.6, c[4], c[5] - 0.6);
    ctx.stroke();
  }

  // 左右輔助變壓器與冷卻散熱塔
  drawMetallicBox(ctx, 9, 20, 24, floorY - 20, '#201a16', '#3c3027', '#d8a566');
  drawMetallicBox(ctx, w - 33, 20, 24, floorY - 20, '#201a16', '#3c3027', '#d8a566');
  // 散熱鰭片
  ctx.fillStyle = 'rgba(10, 8, 7, 0.65)';
  for (let fy = 26; fy < floorY - 6; fy += 5) {
    ctx.fillRect(12, fy, 18, 2);
    ctx.fillRect(w - 30, fy, 18, 2);
  }
  // 壓力錶微光
  ctx.fillStyle = '#e5aa56';
  ctx.fillRect(15, 23, 5, 2.5);
  ctx.fillRect(w - 20, 23, 5, 2.5);

  // 中央反應爐核心座台與裝甲約束環（對齊微動態核心 0.50w, 0.47h）
  drawMetallicBox(ctx, cx - 22, floorY - 14, 44, 14, '#1b1512', '#3a2d24', '#eab46b');
  drawMetallicBox(ctx, cx - 18, 7, 36, 10, '#1b1512', '#382c24', '#d8a566');

  // 核心外圍厚重圓環
  ctx.fillStyle = '#14100e';
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c4939';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 18.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(246, 198, 118, 0.48)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // 多層反應爐熾熱暖光暈（核心→中層→全室漫反射）
  drawRadialLight(ctx, cx, cy, 2, 16, '255, 232, 168', 0.78);
  drawRadialLight(ctx, cx, cy, 6, 46, theme.ambientLightRgb, 0.58);
  drawRadialLight(ctx, cx, cy, 14, 78, theme.accentLightRgb, 0.22);

  // 反應爐下方地板強烈暖橙反光
  drawFloorGloss(ctx, cx, floorY, 46, '240, 166, 76', 0.48);
}

/** 3. 研究室（2×1）：雙培養槽＋分析監控螢幕＋實驗工作台 */
function paintResearchRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;

  drawOverheadLampFixture(ctx, w * 0.3, 6, '#b8eef2', theme.ambientLightRgb, 48, 0.24);
  drawOverheadLampFixture(ctx, w * 0.72, 6, '#ead09e', theme.accentLightRgb, 44, 0.22);

  // 主培養槽（對齊微動態 0.24w, 0.22h..0.74h）＋副培養槽（0.39w）
  const tanks: ReadonlyArray<{ cx: number; tw: number; topY: number; th: number }> = [
    { cx: w * 0.24, tw: 18, topY: h * 0.21, th: h * 0.54 },
    { cx: w * 0.39, tw: 12, topY: h * 0.29, th: h * 0.46 },
  ];
  for (let i = 0; i < tanks.length; i += 1) {
    const t = tanks[i];
    if (!t) continue;
    const left = t.cx - t.tw * 0.5;
    // 上下鋼蓋與基座
    drawMetallicBox(ctx, left - 2, t.topY - 5, t.tw + 4, 6, '#1a272e', '#394f5c', '#9adbe2');
    drawMetallicBox(ctx, left - 2.5, t.topY + t.th - 1, t.tw + 5, floorY - (t.topY + t.th) + 1, '#18242a', '#354a56', '#8ecfd6');

    // 培養液內部發光漸層
    const liqGrad = ctx.createLinearGradient(left, t.topY, left + t.tw, t.topY + t.th);
    liqGrad.addColorStop(0, '#2a7c8c');
    liqGrad.addColorStop(0.5, '#195461');
    liqGrad.addColorStop(1, '#0e323c');
    ctx.fillStyle = liqGrad;
    ctx.fillRect(left, t.topY, t.tw, t.th);

    // 槽內懸浮樣本剪影
    ctx.fillStyle = 'rgba(10, 28, 34, 0.58)';
    ctx.beginPath();
    ctx.ellipse(t.cx, t.topY + t.th * 0.52, t.tw * 0.22, t.th * 0.22, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // 玻璃圓柱高光與邊緣暗部
    ctx.fillStyle = 'rgba(218, 250, 255, 0.34)';
    ctx.fillRect(left + 2, t.topY + 2, 2.2, t.th - 4);
    ctx.strokeStyle = 'rgba(130, 218, 228, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(left + 0.4, t.topY + 0.4, t.tw - 0.8, t.th - 0.8);

    drawRadialLight(ctx, t.cx, t.topY + t.th * 0.5, 2, 32, '72, 198, 212', i === 0 ? 0.36 : 0.22);
  }

  // 右側掛牆分析螢幕群（對齊微動態 0.58w, 0.20h）
  const monX = w * 0.55;
  const monY = h * 0.17;
  const monW = w * 0.35;
  const monH = h * 0.28;
  drawMetallicBox(ctx, monX, monY, monW, monH, '#162028', '#2c3d4a', '#8fd2de');
  ctx.fillStyle = '#0d222c';
  ctx.fillRect(monX + 2.5, monY + 2.5, monW - 5, monH - 5);
  // 波形線
  ctx.strokeStyle = 'rgba(108, 218, 228, 0.55)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(monX + 5, monY + monH * 0.55);
  ctx.lineTo(monX + 12, monY + monH * 0.35);
  ctx.lineTo(monX + 18, monY + monH * 0.68);
  ctx.lineTo(monX + 26, monY + monH * 0.42);
  ctx.lineTo(monX + monW - 6, monY + monH * 0.5);
  ctx.stroke();

  // 下方實驗工作台＋燒瓶／顯微鏡剪影
  const benchX = w * 0.53;
  const benchW = w * 0.39;
  drawMetallicBox(ctx, benchX, floorY - 16, benchW, 16, '#1a2329', '#31414b', '#a8c2cc');
  // 顯微鏡
  ctx.fillStyle = '#12181e';
  ctx.fillRect(benchX + 8, floorY - 24, 5, 8);
  ctx.fillRect(benchX + 7, floorY - 26, 7, 2.5);
  // 發光燒瓶
  ctx.fillStyle = '#5ac6b0';
  ctx.beginPath();
  ctx.arc(benchX + 24, floorY - 18.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2b562';
  ctx.beginPath();
  ctx.arc(benchX + 32, floorY - 18.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  drawFloorGloss(ctx, w * 0.28, floorY, 34, '76, 198, 212', 0.34);
  drawFloorGloss(ctx, w * 0.72, floorY, 26, theme.accentLightRgb, 0.2);
}

/** 4. 工場（2×1）：熔煉高爐＋頂部天車吊臂＋焊接火花工作座 */
function paintFactoryRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme,
  rand: () => number
): void {
  const floorY = h - 9;

  // 頂部工業天車橫樑與吊鉤
  const craneY = 10;
  drawMetallicBox(ctx, 8, craneY, w - 16, 5.5, '#3b301c', '#7a612e', '#d9b56c');
  // 警示斜紋點綴
  ctx.fillStyle = 'rgba(15, 13, 10, 0.55)';
  for (let cx = 12; cx < w - 16; cx += 10) {
    ctx.fillRect(cx, craneY + 1, 4, 3.5);
  }
  // 天車滑車與吊鏈
  const trolleyX = w * 0.58;
  drawMetallicBox(ctx, trolleyX - 7, craneY + 4, 14, 6, '#1e1b18', '#3c3630', '#b8a894');
  ctx.strokeStyle = '#6c665e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(trolleyX, craneY + 10);
  ctx.lineTo(trolleyX, craneY + 23);
  ctx.stroke();
  ctx.strokeStyle = '#c8a86a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(trolleyX, craneY + 25.5, 3, -Math.PI * 0.3, Math.PI * 1.15);
  ctx.stroke();

  // 左側熔煉高爐（爐火中心對齊微動態 0.28w, 0.62h）
  const furX = w * 0.09;
  const furW = w * 0.3;
  const furY = h * 0.28;
  drawMetallicBox(ctx, furX, furY, furW, floorY - furY, '#1c1816', '#372e29', '#d48d55');
  // 排煙管
  drawMetallicBox(ctx, furX + 8, 6, 12, furY - 5, '#191614', '#332c28', '#8f7d6e');

  // 爐口熾熱鐵水
  const mouthX = w * 0.28;
  const mouthY = h * 0.62;
  const fireGrad = ctx.createRadialGradient(mouthX, mouthY, 1, mouthX, mouthY, 12);
  fireGrad.addColorStop(0, '#fff2c4');
  fireGrad.addColorStop(0.45, '#e87e2e');
  fireGrad.addColorStop(1, '#5c1d0c');
  ctx.fillStyle = fireGrad;
  ctx.fillRect(mouthX - 11, mouthY - 7, 22, 13);
  // 爐口鋼條格柵
  ctx.fillStyle = '#181210';
  for (let bx = mouthX - 7; bx <= mouthX + 7; bx += 4.5) {
    ctx.fillRect(bx, mouthY - 7, 1.5, 13);
  }

  // 熔爐戲劇性暖橙放射光
  drawRadialLight(ctx, mouthX, mouthY, 2, 54, theme.ambientLightRgb, 0.56);

  // 右側重型焊接組裝台（對齊微動態焊接火花 0.64w, 0.62h）
  const benchX = w * 0.5;
  const benchW = w * 0.4;
  drawMetallicBox(ctx, benchX, floorY - 17, benchW, 17, '#1d1a18', '#38322e', '#d6b084');
  // 夾具與待加工裝甲件
  drawMetallicBox(ctx, benchX + 10, floorY - 24, 24, 7, '#282d36', '#4c5666', '#e6c594');
  // 靜態餘燼火花基底微點
  for (let s = 0; s < 6; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? 'rgba(248, 210, 124, 0.7)' : 'rgba(228, 122, 54, 0.65)';
    const sx = w * 0.64 + (rand() - 0.5) * 18;
    const sy = h * 0.62 + (rand() - 0.5) * 10;
    ctx.fillRect(sx, sy, 1.4, 1.4);
  }
  drawRadialLight(ctx, w * 0.64, h * 0.62, 1, 24, theme.accentLightRgb, 0.28);

  // 地板熔爐與焊接反光
  drawFloorGloss(ctx, mouthX + 6, floorY, 44, '236, 132, 54', 0.45);
  drawFloorGloss(ctx, w * 0.66, floorY, 26, '238, 186, 102', 0.24);
}

/** 5. 倉庫（2×1）：重型貨架＋堆疊木箱鐵箱＋叉車剪影＋鈉燈光池 */
function paintWarehouseRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme,
  rand: () => number
): void {
  const floorY = h - 9;

  // 頂部兩盞暖黃工業鈉燈
  drawOverheadLampFixture(ctx, w * 0.28, 6, '#ebd094', theme.ambientLightRgb, 52, 0.34);
  drawOverheadLampFixture(ctx, w * 0.74, 6, '#ebd094', theme.ambientLightRgb, 48, 0.3);

  // 左側重型鋼製貨架背框
  ctx.fillStyle = '#1b1d1c';
  ctx.fillRect(10, 18, 2.5, floorY - 18);
  ctx.fillRect(w * 0.52, 18, 2.5, floorY - 18);
  ctx.fillRect(10, 36, w * 0.52 - 8, 2.2);

  // 堆疊軍需木箱與金屬貨箱
  const crates: ReadonlyArray<{ x: number; y: number; cw: number; ch: number; metal: boolean }> = [
    { x: 13, y: 22, cw: 18, ch: 14, metal: false },
    { x: 33, y: 24, cw: 16, ch: 12, metal: true },
    { x: 51, y: 23, cw: 18, ch: 13, metal: false },
    { x: 12, y: floorY - 18, cw: 22, ch: 18, metal: false },
    { x: 36, y: floorY - 22, cw: 20, ch: 22, metal: true },
    { x: 58, y: floorY - 15, cw: 19, ch: 15, metal: false },
    { x: 18, y: floorY - 31, cw: 16, ch: 13, metal: true },
  ];
  for (let i = 0; i < crates.length; i += 1) {
    const c = crates[i];
    if (!c) continue;
    if (c.metal) {
      drawMetallicBox(ctx, c.x, c.y, c.cw, c.ch, '#2a332e', '#46544b', '#b8c4b4');
    } else {
      drawMetallicBox(ctx, c.x, c.y, c.cw, c.ch, '#3b2d1f', '#5e4832', '#d2b082');
      // 木箱斜撐條
      ctx.strokeStyle = 'rgba(20, 14, 9, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c.x + 2, c.y + 2);
      ctx.lineTo(c.x + c.cw - 2, c.y + c.ch - 2);
      ctx.stroke();
    }
    // 標籤貼紙點綴
    if (rand() > 0.3) {
      ctx.fillStyle = 'rgba(224, 198, 146, 0.55)';
      ctx.fillRect(c.x + 3, c.y + 3, 4, 2);
    }
  }

  // 右側叉車剪影（含門架、貨叉、防滾籠與低飽和黃褐車身）
  const fx = w * 0.65;
  const fy = floorY;
  // 貨叉與門架（朝左）
  ctx.fillStyle = '#181a1e';
  ctx.fillRect(fx - 10, fy - 4, 12, 2);
  ctx.fillRect(fx, fy - 28, 3, 25);
  ctx.fillStyle = '#7c8692';
  ctx.fillRect(fx + 0.5, fy - 27, 1, 23);
  // 車身主體
  drawMetallicBox(ctx, fx + 3, fy - 14, 24, 10, '#4f3a1e', '#8b6832', '#e0be78');
  // 防滾籠駕駛艙
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 2;
  ctx.strokeRect(fx + 6, fy - 26, 15, 12);
  // 輪胎
  ctx.fillStyle = '#0e1014';
  ctx.beginPath();
  ctx.arc(fx + 8, fy - 3.5, 3.8, 0, Math.PI * 2);
  ctx.arc(fx + 22, fy - 3.5, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6c737c';
  ctx.beginPath();
  ctx.arc(fx + 8, fy - 3.5, 1.5, 0, Math.PI * 2);
  ctx.arc(fx + 22, fy - 3.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // 叉車頭燈微光
  ctx.fillStyle = '#f2da9e';
  ctx.fillRect(fx + 2, fy - 12, 2, 2);
  drawRadialLight(ctx, fx, fy - 11, 1, 18, theme.ambientLightRgb, 0.28);

  drawFloorGloss(ctx, w * 0.32, floorY, 36, theme.ambientLightRgb, 0.24);
  drawFloorGloss(ctx, w * 0.74, floorY, 28, theme.ambientLightRgb, 0.22);
}

/** 6. 保安室（2×1）：多畫面監控螢幕牆＋裝甲武器架＋雷達座 */
function paintSecurityRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;

  drawOverheadLampFixture(ctx, w * 0.34, 6, '#9cdbb8', theme.ambientLightRgb, 48, 0.24);

  // 左側 2×3 監控螢幕牆
  const wallX = 10;
  const wallY = 12;
  const wallW = w * 0.48;
  const wallH = 26;
  drawMetallicBox(ctx, wallX, wallY, wallW, wallH, '#141c1d', '#283638', '#86c4a4');

  const cols = 3;
  const rows = 2;
  const cellW = (wallW - 8) / cols;
  const cellH = (wallH - 6) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const mx = wallX + 3 + c * cellW;
      const my = wallY + 2.5 + r * cellH;
      ctx.fillStyle = (r + c) % 2 === 0 ? '#16342c' : '#1b2c34';
      ctx.fillRect(mx, my, cellW - 2, cellH - 2);
      ctx.fillStyle = 'rgba(126, 224, 174, 0.28)';
      ctx.fillRect(mx + 1, my + 1, cellW - 4, 2);
    }
  }
  drawRadialLight(ctx, wallX + wallW * 0.5, wallY + wallH * 0.5, 3, 44, theme.ambientLightRgb, 0.32);

  // 監控牆下方值班台
  drawMetallicBox(ctx, 10, floorY - 15, w * 0.44, 15, '#171f21', '#2c393c', '#8eb4a6');
  ctx.fillStyle = '#5eb886';
  ctx.fillRect(16, floorY - 12, 8, 1.8);
  ctx.fillStyle = '#d98a4a';
  ctx.fillRect(28, floorY - 12, 5, 1.8);

  // 右上雷達座框（對齊微動態 0.76w, 0.34h）
  drawMetallicBox(ctx, w * 0.64, 11, w * 0.25, 25, '#151d1e', '#283638', '#86c4a4');

  // 右下裝甲武器架（立式步槍剪影＋防爆盾）
  const rackX = w * 0.6;
  const rackW = w * 0.33;
  const rackY = floorY - 23;
  drawMetallicBox(ctx, rackX, rackY, rackW, 23, '#181c20', '#2e353d', '#9eaab8');
  for (let g = 0; g < 4; g += 1) {
    const gx = rackX + 6 + g * 8;
    ctx.fillStyle = '#0e1115';
    ctx.fillRect(gx, rackY + 3, 2.2, 17);
    ctx.fillRect(gx - 0.6, rackY + 11, 3.4, 4);
    ctx.fillStyle = 'rgba(186, 204, 220, 0.35)';
    ctx.fillRect(gx, rackY + 4, 0.8, 13);
  }
  // 戰術盾牌
  drawMetallicBox(ctx, rackX + rackW - 11, rackY + 4, 8, 15, '#222b36', '#425266', '#b8c8d8');

  drawFloorGloss(ctx, w * 0.3, floorY, 36, theme.ambientLightRgb, 0.28);
  drawFloorGloss(ctx, w * 0.75, floorY, 24, theme.accentLightRgb, 0.16);
}

/** 7. 保養所（2×1）：上下鋪雙層床架＋暖黃檯燈＋休憩區 */
function paintRestRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;

  // 左側雙層鋼架床鋪（0.08w..0.46w）
  const bunkX = 11;
  const bunkW = w * 0.38;
  const topY = 18;
  // 床柱
  ctx.fillStyle = '#25201c';
  ctx.fillRect(bunkX, topY, 2.5, floorY - topY);
  ctx.fillRect(bunkX + bunkW - 2.5, topY, 2.5, floorY - topY);

  // 上下兩層床板＋低飽和橄欖／深藍被褥＋枕頭
  const tiers: ReadonlyArray<{ y: number; blanket: string }> = [
    { y: topY + 13, blanket: '#4c594b' },
    { y: floorY - 12, blanket: '#44505e' },
  ];
  for (let i = 0; i < tiers.length; i += 1) {
    const t = tiers[i];
    if (!t) continue;
    drawMetallicBox(ctx, bunkX + 2, t.y, bunkW - 4, 4, '#241e19', '#4a3d33', '#b89f82');
    // 枕頭
    ctx.fillStyle = '#c8beae';
    ctx.fillRect(bunkX + 4, t.y - 4.5, 11, 4.5);
    // 被子厚塗色塊
    ctx.fillStyle = t.blanket;
    ctx.fillRect(bunkX + 14, t.y - 5, bunkW - 18, 5);
    ctx.fillStyle = 'rgba(246, 206, 146, 0.22)';
    ctx.fillRect(bunkX + 14, t.y - 5, bunkW - 18, 1.5);
  }
  // 爬梯
  ctx.fillStyle = '#5c4f42';
  ctx.fillRect(bunkX + bunkW - 11, topY + 10, 1.4, floorY - topY - 12);
  ctx.fillRect(bunkX + bunkW - 5, topY + 10, 1.4, floorY - topY - 12);
  for (let ly = topY + 15; ly < floorY - 4; ly += 6) {
    ctx.fillRect(bunkX + bunkW - 11, ly, 7, 1.2);
  }

  // 中央偏右暖黃檯燈與休憩桌（核心溫暖氛圍光源）
  const lampX = w * 0.58;
  const lampY = h * 0.48;
  drawMetallicBox(ctx, lampX - 11, floorY - 14, 22, 14, '#2c2017', '#543c2a', '#d8ae78');
  // 檯燈底座＋燈罩
  ctx.fillStyle = '#3c3026';
  ctx.fillRect(lampX - 1.2, lampY + 4, 2.4, floorY - 14 - (lampY + 4));
  ctx.fillStyle = '#c88c42';
  ctx.beginPath();
  ctx.moveTo(lampX - 5, lampY - 2);
  ctx.lineTo(lampX + 5, lampY - 2);
  ctx.lineTo(lampX + 7.5, lampY + 5);
  ctx.lineTo(lampX - 7.5, lampY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fae2ad';
  ctx.fillRect(lampX - 5, lampY + 4, 10, 1.8);

  // 濃郁多層暖光暈
  drawLightCone(ctx, lampX, lampY + 5, floorY, 6, 26, theme.ambientLightRgb, 0.34);
  drawRadialLight(ctx, lampX, lampY + 3, 2, 54, theme.ambientLightRgb, 0.52);
  drawRadialLight(ctx, lampX, lampY + 3, 6, 84, theme.accentLightRgb, 0.22);

  // 右側儲物櫃與休息椅
  drawMetallicBox(ctx, w * 0.74, 22, 24, floorY - 22, '#241e19', '#3d332a', '#c9a980');
  ctx.fillStyle = 'rgba(10, 8, 7, 0.55)';
  ctx.fillRect(w * 0.74 + 12, 23, 1.2, floorY - 24);
  drawRivet(ctx, w * 0.74 + 9, 36);
  drawRivet(ctx, w * 0.74 + 15, 36);

  drawFloorGloss(ctx, lampX, floorY, 44, theme.ambientLightRgb, 0.38);
}

/** 8. 保健室（2×1）：病床＋發光紅十字燈箱＋生物復原培養槽 */
function paintMedicalRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;

  drawOverheadLampFixture(ctx, w * 0.32, 6, '#e8f5f2', '212, 238, 234', 52, 0.28);

  // 背牆發光紅十字標誌燈箱（0.26w, 0.28h）
  const crossX = w * 0.26;
  const crossY = h * 0.28;
  drawMetallicBox(ctx, crossX - 11, crossY - 9, 22, 18, '#232c30', '#3d4c52', '#d2e2e4');
  ctx.fillStyle = '#c44248';
  ctx.fillRect(crossX - 2.2, crossY - 6, 4.4, 12);
  ctx.fillRect(crossX - 6, crossY - 2.2, 12, 4.4);
  drawRadialLight(ctx, crossX, crossY, 2, 28, theme.accentLightRgb, 0.32);

  // 兩張臨床醫療病床＋點滴架
  const beds: ReadonlyArray<number> = [12, 45];
  for (let i = 0; i < beds.length; i += 1) {
    const bx = beds[i];
    if (bx === undefined) continue;
    drawMetallicBox(ctx, bx, floorY - 12, 28, 12, '#242e33', '#43545c', '#c6d8de');
    // 床墊與白被單
    ctx.fillStyle = '#c8d2d4';
    ctx.fillRect(bx + 2, floorY - 15.5, 24, 4);
    ctx.fillStyle = '#8fa4a8';
    ctx.fillRect(bx + 2, floorY - 13, 24, 1.5);
    // 枕頭
    ctx.fillStyle = '#e4ecee';
    ctx.fillRect(bx + 3, floorY - 17, 7, 2.5);
  }
  // 點滴架
  ctx.fillStyle = '#7e9098';
  ctx.fillRect(40, floorY - 30, 1.4, 30);
  ctx.fillRect(37, floorY - 30, 7, 1.2);
  ctx.fillStyle = '#88d4c0';
  ctx.fillRect(38, floorY - 28, 2.5, 4);

  // 右側醫療復原培養槽（對齊微動態 0.72w, 0.22h..0.72h）
  const tankCx = w * 0.72;
  const tankW = 19;
  const tankTop = h * 0.21;
  const tankH = h * 0.52;
  const left = tankCx - tankW * 0.5;
  drawMetallicBox(ctx, left - 2.5, tankTop - 5, tankW + 5, 6, '#1b262a', '#394f56', '#a4e0ce');
  drawMetallicBox(ctx, left - 3, tankTop + tankH - 1, tankW + 6, floorY - (tankTop + tankH) + 1, '#1b262a', '#394f56', '#a4e0ce');

  const medGrad = ctx.createLinearGradient(left, tankTop, left + tankW, tankTop + tankH);
  medGrad.addColorStop(0, '#349474');
  medGrad.addColorStop(0.55, '#1e624e');
  medGrad.addColorStop(1, '#10382e');
  ctx.fillStyle = medGrad;
  ctx.fillRect(left, tankTop, tankW, tankH);
  ctx.fillStyle = 'rgba(220, 255, 242, 0.34)';
  ctx.fillRect(left + 2, tankTop + 2, 2.2, tankH - 4);

  drawRadialLight(ctx, tankCx, tankTop + tankH * 0.5, 2, 38, theme.ambientLightRgb, 0.42);
  drawFloorGloss(ctx, tankCx, floorY, 34, theme.ambientLightRgb, 0.34);
  drawFloorGloss(ctx, w * 0.28, floorY, 30, '210, 232, 232', 0.2);
}

/** 9. 糧倉／食糧庫（1×1）：雙鉚釘金屬糧倉筒＋堆疊麻布糧袋 */
function paintGranaryRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme,
  rand: () => number
): void {
  const floorY = h - 9;

  drawOverheadLampFixture(ctx, w * 0.5, 6, '#f0d494', theme.ambientLightRgb, 44, 0.36);

  // 雙圓柱形鉚釘儲糧筒（帶圓柱立體金屬漸層）
  const silos: ReadonlyArray<{ x: number; sw: number }> = [
    { x: 10, sw: 24 },
    { x: 38, sw: 24 },
  ];
  for (let i = 0; i < silos.length; i += 1) {
    const s = silos[i];
    if (!s) continue;
    const siloTop = 14;
    const siloH = 34;
    const cylGrad = ctx.createLinearGradient(s.x, 0, s.x + s.sw, 0);
    cylGrad.addColorStop(0, '#201c16');
    cylGrad.addColorStop(0.32, '#5c5040');
    cylGrad.addColorStop(0.55, '#786852');
    cylGrad.addColorStop(0.85, '#342c22');
    cylGrad.addColorStop(1, '#16130f');
    ctx.fillStyle = cylGrad;
    ctx.fillRect(s.x, siloTop, s.sw, siloH);

    // 筒身加強箍帶與鉚釘
    for (const bandY of [siloTop + 6, siloTop + 18, siloTop + 30]) {
      ctx.fillStyle = 'rgba(12, 10, 8, 0.58)';
      ctx.fillRect(s.x, bandY, s.sw, 2);
      ctx.fillStyle = 'rgba(232, 206, 152, 0.26)';
      ctx.fillRect(s.x, bandY - 0.8, s.sw, 0.8);
      drawRivet(ctx, s.x + 4, bandY + 0.5);
      drawRivet(ctx, s.x + s.sw - 5, bandY + 0.5);
    }
    // 錐形出料斗
    ctx.fillStyle = '#2d261e';
    ctx.beginPath();
    ctx.moveTo(s.x + 2, siloTop + siloH);
    ctx.lineTo(s.x + s.sw - 2, siloTop + siloH);
    ctx.lineTo(s.x + s.sw * 0.5 + 4, siloTop + siloH + 7);
    ctx.lineTo(s.x + s.sw * 0.5 - 4, siloTop + siloH + 7);
    ctx.closePath();
    ctx.fill();
  }

  // 底部堆疊麻布糧袋（厚塗暖赭色＋頂部受光輪廓）
  const sacks: ReadonlyArray<readonly [number, number, number, number]> = [
    [16, floorY - 5, 11, 5.5],
    [32, floorY - 5, 12, 5.8],
    [50, floorY - 5, 11, 5.5],
    [24, floorY - 11, 10.5, 5.2],
    [42, floorY - 11, 10.5, 5.2],
  ];
  for (let i = 0; i < sacks.length; i += 1) {
    const sk = sacks[i];
    if (!sk) continue;
    const [sx, sy, rx, ry] = sk;
    ctx.fillStyle = 'rgba(8, 6, 4, 0.55)';
    ctx.beginPath();
    ctx.ellipse(sx + 1, sy + 1.5, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(sx, sy - ry, sx, sy + ry);
    g.addColorStop(0, rand() > 0.5 ? '#b38d58' : '#a4814e');
    g.addColorStop(0.6, '#6e5434');
    g.addColorStop(1, '#3b2c1a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(244, 212, 148, 0.34)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(sx, sy - 0.5, rx - 1, ry - 1, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }

  drawFloorGloss(ctx, w * 0.5, floorY, 26, theme.ambientLightRgb, 0.28);
}

/** 10. 尋問室（2×1）：強烈明暗對比＋單盞懸吊燈光錐＋螺栓鋼桌與雙椅 */
function paintInterrogationRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;
  const cx = w * 0.5;

  // 背牆單面鏡觀察窗（冷灰陰暗）
  drawMetallicBox(ctx, 14, 17, 34, 15, '#11151b', '#222a34', '#728496');
  ctx.fillStyle = '#0a0f15';
  ctx.fillRect(16, 19, 30, 11);
  ctx.fillStyle = 'rgba(140, 168, 192, 0.14)';
  ctx.beginPath();
  ctx.moveTo(18, 29);
  ctx.lineTo(26, 19);
  ctx.lineTo(31, 19);
  ctx.lineTo(23, 29);
  ctx.closePath();
  ctx.fill();

  // 中央單盞懸吊工業燈（電線＋錐形金屬燈罩）
  const lampY = 14;
  ctx.strokeStyle = '#181b20';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, 6);
  ctx.lineTo(cx, lampY);
  ctx.stroke();

  ctx.fillStyle = '#2a2f38';
  ctx.beginPath();
  ctx.moveTo(cx - 4, lampY);
  ctx.lineTo(cx + 4, lampY);
  ctx.lineTo(cx + 8, lampY + 5);
  ctx.lineTo(cx - 8, lampY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff0c8';
  ctx.fillRect(cx - 5, lampY + 4.2, 10, 1.8);

  // 戲劇性單一聚光光錐（從燈罩直射至鋼桌與地面）
  drawLightCone(ctx, cx, lampY + 5, floorY + 2, 7, 38, theme.ambientLightRgb, 0.44);
  drawRadialLight(ctx, cx, lampY + 7, 2, 26, '250, 224, 162', 0.52);

  // 兩側鐵椅剪影
  ctx.fillStyle = '#181c22';
  // 左椅
  ctx.fillRect(cx - 34, floorY - 21, 2.4, 21);
  ctx.fillRect(cx - 34, floorY - 11, 10, 2.2);
  ctx.fillRect(cx - 26, floorY - 11, 2, 11);
  // 右椅
  ctx.fillRect(cx + 31.6, floorY - 21, 2.4, 21);
  ctx.fillRect(cx + 24, floorY - 11, 10, 2.2);
  ctx.fillRect(cx + 24, floorY - 11, 2, 11);

  // 中央固定螺栓鋼桌（桌面受聚光燈強烈反光）
  const tblW = 42;
  const tblX = cx - tblW * 0.5;
  drawMetallicBox(ctx, tblX + 5, floorY - 13, 3.2, 13, '#14171c', '#2b303a', '#a8a090');
  drawMetallicBox(ctx, tblX + tblW - 8.2, floorY - 13, 3.2, 13, '#14171c', '#2b303a', '#a8a090');
  drawMetallicBox(ctx, tblX, floorY - 16, tblW, 4, '#1c2028', '#424854', '#f2da9c');
  // 桌面聚光高光條
  ctx.fillStyle = 'rgba(255, 236, 186, 0.55)';
  ctx.fillRect(tblX + 5, floorY - 15.5, tblW - 10, 1.4);

  // 聚光區地板亮光倒影
  drawFloorGloss(ctx, cx, floorY, 34, theme.ambientLightRgb, 0.42);
}

/** 11. 輔助動力室（1×1）：左右高壓蓄電池組＋中央電弧線圈與微電弧 */
function paintAuxPowerRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 9;
  const cx = w * 0.5;
  const cy = h * 0.47;

  // 左右高壓蓄電池組（銅匯流排＋電量格條）
  const banks: ReadonlyArray<number> = [7, w - 23];
  for (let i = 0; i < banks.length; i += 1) {
    const bx = banks[i];
    if (bx === undefined) continue;
    drawMetallicBox(ctx, bx, 16, 16, floorY - 16, '#18212c', '#314254', '#8fd2e8');
    // 銅製頂部電極柱
    ctx.fillStyle = '#c48646';
    ctx.fillRect(bx + 3, 12, 3, 4);
    ctx.fillRect(bx + 10, 12, 3, 4);
    // 電量 LED 刻度條
    for (let bar = 0; bar < 4; bar += 1) {
      ctx.fillStyle = bar === 0 ? '#f0c66e' : '#5acae0';
      ctx.fillRect(bx + 3, 22 + bar * 8, 10, 3);
    }
  }

  // 中央高壓線圈柱（配合微動態旋轉核心 0.50w, 0.47h）
  drawMetallicBox(ctx, cx - 7, floorY - 14, 14, 14, '#141c26', '#2c3d4f', '#9be2f4');
  drawMetallicBox(ctx, cx - 6, 7, 12, 10, '#141c26', '#2c3d4f', '#9be2f4');

  // 靜態放電光暈與細微電弧絲
  drawRadialLight(ctx, cx, cy, 2, 28, theme.ambientLightRgb, 0.54);
  drawRadialLight(ctx, cx, cy, 3, 16, theme.accentLightRgb, 0.36);

  ctx.strokeStyle = 'rgba(182, 242, 255, 0.72)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(23, cy - 4);
  ctx.lineTo(cx - 7, cy - 1);
  ctx.lineTo(cx, cy - 5);
  ctx.lineTo(cx + 8, cy + 2);
  ctx.lineTo(w - 23, cy - 2);
  ctx.stroke();

  drawFloorGloss(ctx, cx, floorY, 26, theme.ambientLightRgb, 0.42);
}

/** 12. 格納庫（2×2）：雙側巨型發射軌＋背景巨大兵器剪影＋黃黑警示斜紋＋整備天橋 */
function paintHangarRoom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: RoomPaintTheme
): void {
  const floorY = h - 10;
  const cx = w * 0.5;

  // 背景深層機庫凹槽與上層發射井背光
  drawLightCone(ctx, cx, 6, floorY - 8, 26, 56, theme.accentLightRgb, 0.2);

  // 背景巨大機器人／兵器巍峨剪影（低飽和冷鋼＋底層暖光輪廓）
  ctx.save();
  const mechGrad = ctx.createLinearGradient(cx, 18, cx, floorY - 6);
  mechGrad.addColorStop(0, '#18202c');
  mechGrad.addColorStop(0.55, '#111620');
  mechGrad.addColorStop(1, '#0b0e14');
  ctx.fillStyle = mechGrad;

  // 雙腿
  ctx.fillRect(cx - 26, floorY - 46, 18, 42);
  ctx.fillRect(cx + 8, floorY - 46, 18, 42);
  // 裝甲軀幹與寬闊肩甲
  ctx.fillRect(cx - 28, floorY - 94, 56, 50);
  ctx.fillRect(cx - 42, floorY - 98, 16, 28);
  ctx.fillRect(cx + 26, floorY - 98, 16, 28);
  // 頭部與天線角飾
  ctx.fillRect(cx - 13, floorY - 114, 26, 18);
  ctx.beginPath();
  ctx.moveTo(cx - 10, floorY - 112);
  ctx.lineTo(cx - 22, floorY - 124);
  ctx.lineTo(cx - 6, floorY - 114);
  ctx.moveTo(cx + 10, floorY - 112);
  ctx.lineTo(cx + 22, floorY - 124);
  ctx.lineTo(cx + 6, floorY - 114);
  ctx.fill();

  // 巨大剪影輪廓高光（左右肩與胸甲邊緣受光）
  ctx.strokeStyle = 'rgba(148, 198, 224, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(cx - 41.5, floorY - 97.5, 15, 27);
  ctx.strokeRect(cx + 26.5, floorY - 97.5, 15, 27);
  ctx.strokeRect(cx - 27.5, floorY - 93.5, 55, 49);

  // 巨大兵器發光護目眼與胸口反應爐微光
  ctx.fillStyle = '#7adcf0';
  ctx.fillRect(cx - 8, floorY - 107, 16, 3);
  drawRadialLight(ctx, cx, floorY - 105.5, 1, 18, '106, 212, 236', 0.44);
  ctx.fillStyle = '#e8a852';
  ctx.fillRect(cx - 8, floorY - 76, 16, 7);
  drawRadialLight(ctx, cx, floorY - 72.5, 2, 26, theme.ambientLightRgb, 0.36);
  ctx.restore();

  // 左右雙層整備鋼構天橋（跳出剪影前方增加層次深度）
  for (const catY of [48, 92]) {
    drawMetallicBox(ctx, 6, catY, 26, 4.5, '#1c222c', '#3c485c', '#aebccc');
    drawMetallicBox(ctx, w - 32, catY, 26, 4.5, '#1c222c', '#3c485c', '#aebccc');
    // 護欄
    ctx.strokeStyle = 'rgba(168, 182, 198, 0.36)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(7, catY - 5, 24, 5);
    ctx.strokeRect(w - 31, catY - 5, 24, 5);
  }

  // 左右雙條重型垂直發射軌
  for (const railX of [18, w - 26]) {
    drawMetallicBox(ctx, railX, 6, 8, floorY - 6, '#1c222d', '#424e62', '#c8d4e2');
    ctx.fillStyle = 'rgba(8, 10, 15, 0.58)';
    for (let ry = 14; ry < floorY - 8; ry += 12) {
      ctx.fillRect(railX + 1.5, ry, 5, 2.5);
    }
  }

  // 底部仰角暖色投射燈（由下照亮巨大兵器）
  drawRadialLight(ctx, cx - 28, floorY - 2, 2, 46, theme.ambientLightRgb, 0.44);
  drawRadialLight(ctx, cx + 28, floorY - 2, 2, 46, theme.ambientLightRgb, 0.44);

  // 格納庫地板黃黑工業警示斜紋條
  const stripeY = floorY + 1;
  const stripeH = 6.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(5, stripeY, w - 10, stripeH);
  ctx.clip();
  ctx.fillStyle = '#14161a';
  ctx.fillRect(5, stripeY, w - 10, stripeH);
  ctx.fillStyle = '#cfa03c';
  for (let sx = -10; sx < w + 10; sx += 12) {
    ctx.beginPath();
    ctx.moveTo(sx, stripeY + stripeH);
    ctx.lineTo(sx + 5, stripeY);
    ctx.lineTo(sx + 10, stripeY);
    ctx.lineTo(sx + 5, stripeY + stripeH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  drawFloorGloss(ctx, cx, floorY, 56, theme.ambientLightRgb, 0.34);
}
