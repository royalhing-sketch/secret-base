import Phaser from 'phaser';

/**
 * R2 角色擴充（hero_h06–h10、villain_v06–v10）程式化半寫實精靈與立繪生成器
 * 使用 HTML5 Canvas 2D 漸層體積陰影、修長寫實比例、低飽和深沉色調、邊緣輪廓光（rim light）
 * 與各角色專屬剪影／服裝／能量特效，取代舊有 16×16 像素 fallback。
 *
 * 輸出貼圖：
 * - `roster-r2-heroes-sheet`（960×192, 5× 192×192 面向右）
 * - `roster-r2-villains-sheet`（960×192, 5× 192×192 面向左）
 * - `sprite-${id}`、`sprite-${id}-walk-0..3`、`sprite-${id}-attack-0..3`、`sprite-${id}-death-0..3`（128×128）
 * - `portrait-${id}`（128×128 半身立繪，供圖鑑與組合技切入使用）
 */

export const R2_HEROES_SHEET_KEY = 'roster-r2-heroes-sheet';
export const R2_VILLAINS_SHEET_KEY = 'roster-r2-villains-sheet';

export type R2HeroId = 'hero_h06' | 'hero_h07' | 'hero_h08' | 'hero_h09' | 'hero_h10';
export type R2VillainId =
  | 'villain_v06'
  | 'villain_v07'
  | 'villain_v08'
  | 'villain_v09'
  | 'villain_v10';
export type R2UnitId = R2HeroId | R2VillainId;

export const R2_HERO_SHEET_FRAME: Readonly<Record<string, number>> = {
  hero_h06: 0, // 雷霆戰神・霆
  hero_h07: 1, // 秘術法師・幻
  hero_h08: 2, // 黑豹戰士・影
  hero_h09: 3, // 星輝戰姬・耀
  hero_h10: 4, // 緋紅魔女・緋
};

export const R2_VILLAIN_SHEET_FRAME: Readonly<Record<string, number>> = {
  villain_v06: 0, // 機械主宰・械
  villain_v07: 1, // 赤骷統領・骷
  villain_v08: 2, // 黑液共生體・液
  villain_v09: 3, // 血紅共生體・屠
  villain_v10: 4, // 黑幫帝王・金
};

export function getR2HeroSheetFrame(unitId: string): number | undefined {
  return R2_HERO_SHEET_FRAME[unitId];
}

export function getR2VillainSheetFrame(unitId: string): number | undefined {
  return R2_VILLAIN_SHEET_FRAME[unitId];
}

const SHEET_FRAME_SIZE = 192;
const ANIM_FRAME_SIZE = 128;
const PORTRAIT_SIZE = 128;

interface R2CharacterMeta {
  readonly id: R2UnitId;
  readonly label: string;
  readonly faction: 'justice' | 'evil';
  readonly flying: boolean;
  readonly bulky: boolean;
  readonly primary: string;
  readonly primaryDark: string;
  readonly secondary: string;
  readonly accent: string;
  readonly rimLight: string;
  readonly energyCore: string;
  readonly energyGlow: string;
  readonly bgTop: string;
  readonly bgBottom: string;
}

const R2_HERO_METAS: readonly R2CharacterMeta[] = [
  {
    id: 'hero_h06',
    label: '雷霆戰神・霆',
    faction: 'justice',
    flying: true,
    bulky: false,
    primary: '#333e50',
    primaryDark: '#171d28',
    secondary: '#5e1d26',
    accent: '#9e8248',
    rimLight: '#6ec8db',
    energyCore: '#cceef5',
    energyGlow: '#2b8fb8',
    bgTop: '#16243a',
    bgBottom: '#0b101d',
  },
  {
    id: 'hero_h07',
    label: '秘術法師・幻',
    faction: 'justice',
    flying: true,
    bulky: false,
    primary: '#22304d',
    primaryDark: '#111829',
    secondary: '#7a2230',
    accent: '#cca24c',
    rimLight: '#ffd98a',
    energyCore: '#fff3c4',
    energyGlow: '#f59e0b',
    bgTop: '#241b35',
    bgBottom: '#0d101f',
  },
  {
    id: 'hero_h08',
    label: '黑豹戰士・影',
    faction: 'justice',
    flying: false,
    bulky: false,
    primary: '#1f2330',
    primaryDark: '#0e1017',
    secondary: '#33394d',
    accent: '#c7cfd9',
    rimLight: '#c4a3ff',
    energyCore: '#ede9fe',
    energyGlow: '#9333ea',
    bgTop: '#1e1633',
    bgBottom: '#0b0c14',
  },
  {
    id: 'hero_h09',
    label: '星輝戰姬・耀',
    faction: 'justice',
    flying: true,
    bulky: false,
    primary: '#872736',
    primaryDark: '#4a131c',
    secondary: '#26416b',
    accent: '#d9ab4e',
    rimLight: '#ffe899',
    energyCore: '#fffbeb',
    energyGlow: '#f59e0b',
    bgTop: '#2b1e36',
    bgBottom: '#101526',
  },
  {
    id: 'hero_h10',
    label: '緋紅魔女・緋',
    faction: 'justice',
    flying: true,
    bulky: false,
    primary: '#7d1e2b',
    primaryDark: '#420d15',
    secondary: '#2b1824',
    accent: '#c94153',
    rimLight: '#ff7a93',
    energyCore: '#ffe4e9',
    energyGlow: '#e11d48',
    bgTop: '#2e1222',
    bgBottom: '#100a14',
  },
];

const R2_VILLAIN_METAS: readonly R2CharacterMeta[] = [
  {
    id: 'villain_v06',
    label: '機械主宰・械',
    faction: 'evil',
    flying: true,
    bulky: false,
    primary: '#6f798a',
    primaryDark: '#2c323d',
    secondary: '#1d222b',
    accent: '#b83232',
    rimLight: '#ff6b6b',
    energyCore: '#ffd6d6',
    energyGlow: '#ef4444',
    bgTop: '#28171d',
    bgBottom: '#0d0f14',
  },
  {
    id: 'villain_v07',
    label: '赤骷統領・骷',
    faction: 'evil',
    flying: false,
    bulky: false,
    primary: '#232933',
    primaryDark: '#12151c',
    secondary: '#91222a',
    accent: '#4a3a32',
    rimLight: '#5eead4',
    energyCore: '#ccfbf1',
    energyGlow: '#06b6d4',
    bgTop: '#14262e',
    bgBottom: '#140c12',
  },
  {
    id: 'villain_v08',
    label: '黑液共生體・液',
    faction: 'evil',
    flying: false,
    bulky: true,
    primary: '#171a26',
    primaryDark: '#090b12',
    secondary: '#2d3752',
    accent: '#e2e8f0',
    rimLight: '#7da2e0',
    energyCore: '#dbeafe',
    energyGlow: '#4338ca',
    bgTop: '#161b2e',
    bgBottom: '#08090f',
  },
  {
    id: 'villain_v09',
    label: '血紅共生體・屠',
    faction: 'evil',
    flying: false,
    bulky: false,
    primary: '#8a1924',
    primaryDark: '#3d090f',
    secondary: '#160b0f',
    accent: '#eab354',
    rimLight: '#ff6b57',
    energyCore: '#fde68a',
    energyGlow: '#dc2626',
    bgTop: '#301015',
    bgBottom: '#0d070a',
  },
  {
    id: 'villain_v10',
    label: '黑幫帝王・金',
    faction: 'evil',
    flying: false,
    bulky: true,
    primary: '#cfd4de',
    primaryDark: '#7d8596',
    secondary: '#4b2354',
    accent: '#d4ab4e',
    rimLight: '#f3cf7a',
    energyCore: '#fef3c7',
    energyGlow: '#d97706',
    bgTop: '#2a1d33',
    bgBottom: '#110f17',
  },
];

const ALL_R2_METAS: readonly R2CharacterMeta[] = [...R2_HERO_METAS, ...R2_VILLAIN_METAS];

type AnimMode = 'sheet' | 'walk' | 'attack' | 'death';

interface PoseParams {
  readonly mode: AnimMode;
  readonly frame: number;
  readonly bobY: number;
  readonly stride: number;
  readonly lungeX: number;
  readonly armRaise: number;
  readonly energyPulse: number;
}

function buildPose(mode: AnimMode, frame: number, flying: boolean): PoseParams {
  if (mode === 'sheet') {
    return {
      mode,
      frame: 0,
      bobY: 0,
      stride: 0.25,
      lungeX: 0,
      armRaise: 0.2,
      energyPulse: 0.85,
    };
  }
  if (mode === 'walk') {
    const phases = [0, 1, 0, -1] as const;
    const p = phases[frame % 4] ?? 0;
    return {
      mode,
      frame,
      bobY: 0,
      stride: flying ? p * 0.35 : p * 0.9,
      lungeX: p * 1.5,
      armRaise: p * 0.2,
      energyPulse: 0.65 + (frame % 2) * 0.25,
    };
  }
  if (mode === 'attack') {
    const lunges = [-4, 8, 13, 3] as const;
    const raises = [-0.2, 0.7, 1.0, 0.35] as const;
    const pulses = [0.6, 1.1, 1.45, 0.7] as const;
    const idx = frame % 4;
    return {
      mode,
      frame,
      bobY: 0,
      stride: idx === 1 || idx === 2 ? 0.85 : 0.2,
      lungeX: lunges[idx] ?? 0,
      armRaise: raises[idx] ?? 0,
      energyPulse: pulses[idx] ?? 1,
    };
  }
  // death
  return {
    mode,
    frame,
    bobY: frame === 1 ? 14 : 0,
    stride: 0,
    lungeX: -4,
    armRaise: -0.3,
    energyPulse: 0.25,
  };
}

/**
 * 入口函式：生成 R2 英雄與反派精靈表、4 格行走／攻擊／死亡動畫貼圖與半身立繪。
 */
export function generateR2ProceduralSprites(scene: Phaser.Scene): void {
  buildSheetTexture(scene, R2_HEROES_SHEET_KEY, R2_HERO_METAS, false);
  buildSheetTexture(scene, R2_VILLAINS_SHEET_KEY, R2_VILLAIN_METAS, true);

  for (const meta of ALL_R2_METAS) {
    const faceLeft = meta.faction === 'evil';
    buildAnimSet(scene, meta, 'walk', faceLeft);
    buildAnimSet(scene, meta, 'attack', faceLeft);
    buildAnimSet(scene, meta, 'death', faceLeft);
    buildPortraitTexture(scene, meta);

    registerAnim(scene, `${meta.id}-walk`, `sprite-${meta.id}-walk`, 6, -1);
    registerAnim(scene, `${meta.id}-attack`, `sprite-${meta.id}-attack`, 8, 0);
    registerAnim(scene, `${meta.id}-death`, `sprite-${meta.id}-death`, 6, 0);
  }
}

function registerAnim(
  scene: Phaser.Scene,
  animKey: string,
  texPrefix: string,
  frameRate: number,
  repeat: number
): void {
  if (scene.anims.exists(animKey)) return;
  scene.anims.create({
    key: animKey,
    frames: [0, 1, 2, 3].map((f) => ({ key: `${texPrefix}-${f}` })),
    frameRate,
    repeat,
  });
}

function buildSheetTexture(
  scene: Phaser.Scene,
  sheetKey: string,
  metas: readonly R2CharacterMeta[],
  faceLeft: boolean
): void {
  if (scene.textures.exists(sheetKey)) {
    scene.textures.remove(sheetKey);
  }
  const totalW = SHEET_FRAME_SIZE * metas.length;
  const canvasTex = scene.textures.createCanvas(sheetKey, totalW, SHEET_FRAME_SIZE);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, totalW, SHEET_FRAME_SIZE);

  metas.forEach((meta, idx) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(idx * SHEET_FRAME_SIZE, 0, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
    ctx.clip();
    ctx.translate(idx * SHEET_FRAME_SIZE, 0);
    const pose = buildPose('sheet', 0, meta.flying);
    renderCharacterFullBody(ctx, meta, pose, faceLeft);
    ctx.restore();
    canvasTex.add(idx, 0, idx * SHEET_FRAME_SIZE, 0, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
  });

  canvasTex.refresh();
  canvasTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

function buildAnimSet(
  scene: Phaser.Scene,
  meta: R2CharacterMeta,
  mode: 'walk' | 'attack' | 'death',
  faceLeft: boolean
): void {
  const scale = ANIM_FRAME_SIZE / SHEET_FRAME_SIZE;
  for (let frame = 0; frame < 4; frame += 1) {
    const texKey = `sprite-${meta.id}-${mode}-${frame}`;
    if (scene.textures.exists(texKey)) {
      scene.textures.remove(texKey);
    }
    const canvasTex = scene.textures.createCanvas(texKey, ANIM_FRAME_SIZE, ANIM_FRAME_SIZE);
    if (!canvasTex) continue;
    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, ANIM_FRAME_SIZE, ANIM_FRAME_SIZE);
    ctx.save();
    ctx.scale(scale, scale);

    if (mode === 'death' && frame >= 2) {
      renderCollapsedSilhouette(ctx, meta, frame, faceLeft);
    } else {
      const pose = buildPose(mode, frame, meta.flying);
      renderCharacterFullBody(ctx, meta, pose, faceLeft);
      if (mode === 'death' && frame === 0) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.34)';
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillRect(0, 0, SHEET_FRAME_SIZE, SHEET_FRAME_SIZE);
      }
    }

    ctx.restore();
    canvasTex.refresh();
    canvasTex.setFilter(Phaser.Textures.FilterMode.NEAREST);

    if (mode === 'walk' && frame === 0) {
      const idleKey = `sprite-${meta.id}`;
      if (scene.textures.exists(idleKey)) {
        scene.textures.remove(idleKey);
      }
      const idleTex = scene.textures.createCanvas(idleKey, ANIM_FRAME_SIZE, ANIM_FRAME_SIZE);
      if (idleTex) {
        idleTex.getContext().drawImage(canvasTex.getCanvas(), 0, 0);
        idleTex.refresh();
        idleTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
  }
}

function buildPortraitTexture(scene: Phaser.Scene, meta: R2CharacterMeta): void {
  const key = `portrait-${meta.id}`;
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const canvasTex = scene.textures.createCanvas(key, PORTRAIT_SIZE, PORTRAIT_SIZE);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();

  // 深沉半寫實漸層背景
  const bgGrad = ctx.createLinearGradient(0, 0, 0, PORTRAIT_SIZE);
  bgGrad.addColorStop(0, meta.bgTop);
  bgGrad.addColorStop(1, meta.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);

  // 背後能量光暈
  const auraGrad = ctx.createRadialGradient(
    PORTRAIT_SIZE * 0.56,
    PORTRAIT_SIZE * 0.44,
    8,
    PORTRAIT_SIZE * 0.52,
    PORTRAIT_SIZE * 0.48,
    PORTRAIT_SIZE * 0.56
  );
  auraGrad.addColorStop(0, hexAlpha(meta.energyGlow, 0.42));
  auraGrad.addColorStop(0.6, hexAlpha(meta.rimLight, 0.14));
  auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = auraGrad;
  ctx.fillRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);

  // 裁切並放大全身繪圖的上半身構圖作為高質感半身立繪
  ctx.save();
  ctx.beginPath();
  ctx.rect(4, 4, PORTRAIT_SIZE - 8, PORTRAIT_SIZE - 8);
  ctx.clip();

  const zoom = meta.bulky ? 1.24 : 1.38;
  const offsetX = meta.faction === 'evil' ? -66 : -62;
  const offsetY = meta.bulky ? -12 : -8;
  ctx.translate(offsetX, offsetY);
  ctx.scale(zoom, zoom);

  const pose: PoseParams = {
    mode: 'sheet',
    frame: 0,
    bobY: 0,
    stride: 0,
    lungeX: 0,
    armRaise: 0.15,
    energyPulse: 0.95,
  };
  renderCharacterFullBody(ctx, meta, pose, meta.faction === 'evil');
  ctx.restore();

  // 底部暗角漸層增加戲劇感
  const vig = ctx.createLinearGradient(0, PORTRAIT_SIZE * 0.72, 0, PORTRAIT_SIZE);
  vig.addColorStop(0, 'rgba(8, 10, 18, 0)');
  vig.addColorStop(1, 'rgba(8, 10, 18, 0.65)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, PORTRAIT_SIZE * 0.72, PORTRAIT_SIZE, PORTRAIT_SIZE * 0.28);

  // 陣營金屬邊框＋邊緣輪廓高光
  ctx.strokeStyle = '#090c14';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, PORTRAIT_SIZE - 4, PORTRAIT_SIZE - 4);
  ctx.strokeStyle = meta.faction === 'justice' ? '#38bdf8' : '#b91c1c';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, PORTRAIT_SIZE - 8, PORTRAIT_SIZE - 8);
  ctx.strokeStyle = hexAlpha(meta.rimLight, 0.7);
  ctx.lineWidth = 1;
  ctx.strokeRect(6, 6, PORTRAIT_SIZE - 12, PORTRAIT_SIZE - 12);

  canvasTex.refresh();
  canvasTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

/**
 * 192×192 虛擬座標系：統一面向右繪製，若 faceLeft=true 則水平鏡像，確保正派朝右、邪派朝左。
 */
function renderCharacterFullBody(
  ctx: CanvasRenderingContext2D,
  meta: R2CharacterMeta,
  pose: PoseParams,
  faceLeft: boolean
): void {
  ctx.save();
  if (faceLeft) {
    ctx.translate(SHEET_FRAME_SIZE, 0);
    ctx.scale(-1, 1);
  }
  ctx.translate(pose.lungeX, pose.bobY);

  // 飛行角色腳下微弱懸浮氣流光影
  if (meta.flying) {
    const hoverGrad = ctx.createRadialGradient(94, 178, 4, 94, 178, 36);
    hoverGrad.addColorStop(0, hexAlpha(meta.energyGlow, 0.34 * pose.energyPulse));
    hoverGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hoverGrad;
    ctx.beginPath();
    ctx.ellipse(94, 178, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (meta.id) {
    case 'hero_h06':
      drawThunderGod(ctx, meta, pose);
      break;
    case 'hero_h07':
      drawMysticMage(ctx, meta, pose);
      break;
    case 'hero_h08':
      drawPantherShadow(ctx, meta, pose);
      break;
    case 'hero_h09':
      drawStarValkyrie(ctx, meta, pose);
      break;
    case 'hero_h10':
      drawScarletWitch(ctx, meta, pose);
      break;
    case 'villain_v06':
      drawMechOverlord(ctx, meta, pose);
      break;
    case 'villain_v07':
      drawRedSkull(ctx, meta, pose);
      break;
    case 'villain_v08':
      drawBlackSymbiote(ctx, meta, pose);
      break;
    case 'villain_v09':
      drawCrimsonSymbiote(ctx, meta, pose);
      break;
    case 'villain_v10':
      drawCrimeKingpin(ctx, meta, pose);
      break;
  }

  ctx.restore();
}

function renderCollapsedSilhouette(
  ctx: CanvasRenderingContext2D,
  meta: R2CharacterMeta,
  frame: number,
  faceLeft: boolean
): void {
  ctx.save();
  if (faceLeft) {
    ctx.translate(SHEET_FRAME_SIZE, 0);
    ctx.scale(-1, 1);
  }
  const alpha = frame === 2 ? 0.92 : 0.55;
  ctx.globalAlpha = alpha;
  ctx.translate(96, 162);
  ctx.rotate(-0.18);
  const grad = ctx.createLinearGradient(-56, -16, 56, 16);
  grad.addColorStop(0, meta.primaryDark);
  grad.addColorStop(0.55, meta.primary);
  grad.addColorStop(1, meta.secondary);
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#090b12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, meta.bulky ? 62 : 52, meta.bulky ? 20 : 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 邊緣微光與昏迷星芒
  ctx.strokeStyle = hexAlpha(meta.rimLight, 0.55);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -4, 42, Math.PI * 1.1, Math.PI * 1.85);
  ctx.stroke();

  if (frame === 3) {
    drawSparkStar(ctx, -18, -24, 6, meta.rimLight);
    drawSparkStar(ctx, 16, -28, 5, meta.accent);
  }
  ctx.restore();
}

/* ============================================================================
 * 1. hero_h06 雷霆戰神・霆（銀翼頭盔、風化緋紅戰披風、重裝鎧甲、雷霆神鎚）
 * ============================================================================ */
function drawThunderGod(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 12;
  const armLift = pose.armRaise * 14;

  // 腳下接地接觸陰影（收緊立體層次）
  ctx.fillStyle = 'rgba(8, 11, 18, 0.42)';
  ctx.beginPath();
  ctx.ellipse(94, 180, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 飄揚戰披風（背後，低飽和深暗摺皺陰影）
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(84, 58);
      ctx.quadraticCurveTo(44 - s * 0.4, 88, 28 - s * 0.6, 152);
      ctx.quadraticCurveTo(54, 160, 78, 146);
      ctx.quadraticCurveTo(86, 108, 96, 66);
      ctx.closePath();
    },
    m.secondary,
    '#280a10',
    m.rimLight,
    34,
    60,
    96,
    150
  );
  // 披風深層摺線與底擺風化陰影
  ctx.strokeStyle = 'rgba(14, 8, 14, 0.58)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, 72);
  ctx.quadraticCurveTo(56 - s * 0.3, 108, 44 - s * 0.5, 149);
  ctx.moveTo(82, 82);
  ctx.quadraticCurveTo(70 - s * 0.2, 114, 62 - s * 0.3, 148);
  ctx.stroke();

  // 雙腿（修長英雄比例，前弓步）
  drawLimb(ctx, 86, 118, 72 - s, 150, 68 - s, 178, 13, 10, '#242c3b', '#11151e', m.rimLight);
  drawLimb(ctx, 100, 118, 114 + s, 148, 120 + s, 178, 14, 10, m.primary, m.primaryDark, m.rimLight);
  // 戰靴護脛金邊
  drawBootCap(ctx, 68 - s, 178, 16, '#1a202c', m.accent);
  drawBootCap(ctx, 120 + s, 178, 18, '#222a38', m.accent);

  // 裝甲軀幹＋圓形胸板＋裝甲接縫細節
  drawTorsoPlate(ctx, 94, 62, 42, 58, m.primary, m.primaryDark, m.rimLight);
  ctx.strokeStyle = 'rgba(10, 14, 22, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(95, 65);
  ctx.lineTo(95, 110);
  ctx.moveTo(78, 84);
  ctx.lineTo(111, 84);
  ctx.stroke();
  for (const [cx, cy] of [
    [86, 76],
    [104, 76],
    [88, 92],
    [102, 92],
  ] as const) {
    drawMetallicDisc(ctx, cx, cy, 5.2, '#738196', '#222938', m.rimLight);
  }
  // 腰帶、鉚釘與金屬扣
  ctx.fillStyle = '#1c1515';
  ctx.fillRect(77, 110, 34, 8);
  ctx.strokeStyle = '#0a0d14';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(77, 110, 34, 8);
  ctx.fillStyle = m.accent;
  ctx.fillRect(91, 110, 10, 8);
  ctx.fillStyle = '#6f7e91';
  ctx.fillRect(82, 113, 2, 2);
  ctx.fillRect(105, 113, 2, 2);

  // 後臂
  drawLimb(ctx, 78, 68, 66, 92, 72, 112, 11, 9, '#9f7c66', '#594032', m.rimLight);
  // 肩甲＋邊緣輪廓高光
  drawPauldron(ctx, 78, 64, 15, '#4c596e', '#1c222e', m.rimLight);
  drawPauldron(ctx, 108, 65, 16, '#54637a', '#1c222e', m.rimLight);

  // 頭部＋銀翼雷霆頭盔
  drawHeroHead(ctx, 96, 44, 12, 14, '#ae8871', '#694b3b', m.rimLight);
  // 暗金垂鬢
  ctx.fillStyle = '#997c44';
  ctx.beginPath();
  ctx.moveTo(84, 42);
  ctx.quadraticCurveTo(76, 54, 82, 62);
  ctx.lineTo(90, 56);
  ctx.closePath();
  ctx.fill();
  // 鋼盔與雙銀翼
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(84, 42);
      ctx.quadraticCurveTo(96, 24, 110, 41);
      ctx.lineTo(106, 46);
      ctx.lineTo(86, 46);
      ctx.closePath();
    },
    '#7a889c',
    '#2a3345',
    m.rimLight,
    84,
    26,
    110,
    46
  );
  // 頭盔側翼
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(86, 38);
      ctx.lineTo(68, 22);
      ctx.lineTo(74, 38);
      ctx.lineTo(66, 44);
      ctx.lineTo(86, 44);
      ctx.closePath();
    },
    '#b1bccb',
    '#4d5a6e',
    m.rimLight,
    66,
    22,
    88,
    44
  );
  // 頭盔鼻樑陰影與電光雙眼
  ctx.fillStyle = '#1f2633';
  ctx.fillRect(96, 42, 3, 6);
  ctx.fillStyle = m.energyCore;
  ctx.fillRect(100, 45, 5, 2.2);

  // 前臂與雷霆神鎚（神鎚指向右前方）
  const handX = 128 + armLift * 0.4;
  const handY = 92 - armLift;
  drawLimb(ctx, 108, 68, 120, 82 - armLift * 0.4, handX, handY, 12, 9, '#ae8871', '#694b3b', m.rimLight);

  // 神鎚木柄與符文鎚頭
  const hx = handX + 18;
  const hy = handY - 14;
  ctx.strokeStyle = '#4a3328';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 10, handY + 12);
  ctx.lineTo(hx, hy);
  ctx.stroke();

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.42 + pose.armRaise * 0.25);
  drawShadedPath(
    ctx,
    () => {
      traceRoundedRect(ctx, -14, -18, 28, 22, 4);
    },
    '#8290a6',
    '#2d3748',
    m.rimLight,
    -14,
    -18,
    14,
    4
  );
  // 鎚頭金屬倒角陰影與符文刻痕
  ctx.strokeStyle = 'rgba(10, 14, 22, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-11, -15, 22, 16);
  ctx.strokeStyle = m.energyCore;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.lineTo(7, -11);
  ctx.moveTo(0, -14);
  ctx.lineTo(0, -3);
  ctx.stroke();
  ctx.restore();

  // 收斂版雷霆電弧（低飽和邊緣光，避免過度卡通光球）
  drawGlowOrb(ctx, hx + 4, hy - 8, 18 * pose.energyPulse, m.energyGlow, 0.22);
  drawLightningBolt(ctx, hx + 2, hy - 10, hx + 22, hy - 26, m.energyGlow, m.energyCore);
  if (pose.mode === 'attack' && (pose.frame === 1 || pose.frame === 2)) {
    drawLightningBolt(ctx, hx + 8, hy - 8, 180, hy - 4, m.energyGlow, m.energyCore);
    drawLightningBolt(ctx, hx + 6, hy + 4, 174, hy + 22, m.energyGlow, m.energyCore);
  }
}

/* ============================================================================
 * 2. hero_h07 秘術法師・幻（高領緋紅懸浮斗篷、深藍法袍、金色星門法陣）
 * ============================================================================ */
function drawMysticMage(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 8;
  const armLift = pose.armRaise * 12;

  // 高領不對稱懸浮斗篷（背後＋高領）
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(76, 46);
      ctx.lineTo(66, 26); // 左高領尖角
      ctx.quadraticCurveTo(88, 36, 114, 30); // 右高領
      ctx.lineTo(106, 56);
      ctx.quadraticCurveTo(48 - s, 96, 34 - s, 162);
      ctx.quadraticCurveTo(64, 154, 84, 166);
      ctx.quadraticCurveTo(96, 112, 102, 62);
      ctx.closePath();
    },
    m.secondary,
    '#3d0e16',
    m.rimLight,
    34,
    26,
    114,
    166
  );
  // 斗篷金色滾邊
  ctx.strokeStyle = m.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(67, 28);
  ctx.quadraticCurveTo(88, 38, 112, 32);
  ctx.stroke();

  // 懸浮雙腿與長袍下擺
  drawLimb(ctx, 88, 120, 82 - s * 0.4, 148, 78 - s * 0.5, 172, 11, 8, '#172036', '#0c111f', m.rimLight);
  drawLimb(ctx, 98, 120, 106 + s * 0.4, 146, 102 + s * 0.5, 170, 11, 8, '#1d2944', '#0e1424', m.rimLight);

  // 多層秘術法袍軀幹與前垂布
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(78, 60);
      ctx.lineTo(110, 60);
      ctx.lineTo(114, 122);
      ctx.lineTo(96, 156);
      ctx.lineTo(74, 124);
      ctx.closePath();
    },
    m.primary,
    m.primaryDark,
    m.rimLight,
    74,
    60,
    114,
    156
  );
  // 交叉腰帶與胸前秘術之眼墜飾
  ctx.strokeStyle = '#384b73';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 104);
  ctx.lineTo(111, 112);
  ctx.moveTo(78, 112);
  ctx.lineTo(111, 104);
  ctx.stroke();
  drawMetallicDisc(ctx, 95, 72, 6.5, m.accent, '#594218', m.energyCore);
  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(95, 72, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 頭部＋銀鬢黑髮
  drawHeroHead(ctx, 95, 45, 11, 13, '#c7a087', '#7d5c48', m.rimLight);
  ctx.fillStyle = '#151822';
  ctx.beginPath();
  ctx.moveTo(83, 44);
  ctx.quadraticCurveTo(94, 28, 106, 40);
  ctx.lineTo(104, 43);
  ctx.quadraticCurveTo(94, 36, 85, 46);
  ctx.closePath();
  ctx.fill();
  // 銀白鬢角
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(84, 42, 4, 5);
  ctx.fillRect(102, 41, 3, 4);

  // 雙手結印
  const h1x = 122;
  const h1y = 84 - armLift;
  const h2x = 114;
  const h2y = 104 - armLift * 0.5;
  drawLimb(ctx, 106, 66, 116, 78, h1x, h1y, 10, 7.5, m.primary, m.primaryDark, m.rimLight);
  drawLimb(ctx, 82, 68, 98, 94, h2x, h2y, 10, 7.5, m.primary, m.primaryDark, m.rimLight);

  // 秘術・星門：金色幾何曼荼羅法陣
  const ringR = (22 + pose.armRaise * 8) * pose.energyPulse;
  drawMandalaPortal(ctx, h1x + 22, h1y + 4, ringR, m.energyGlow, m.energyCore);
  drawMandalaPortal(ctx, h2x + 10, h2y + 2, ringR * 0.55, m.energyGlow, m.energyCore);
}

/* ============================================================================
 * 3. hero_h08 黑豹戰士・影（修長獵豹前傾姿態、振金紋路、銀爪與紫能斬光）
 * ============================================================================ */
function drawPantherShadow(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 15;
  const armLift = pose.armRaise * 12;

  // 低重心敏捷衝刺雙腿
  drawLimb(ctx, 82, 118, 62 - s, 148, 54 - s, 180, 12, 8.5, '#171a24', '#0a0c12', m.rimLight);
  drawLimb(ctx, 98, 118, 120 + s, 144, 114 + s, 180, 13, 9, m.primary, m.primaryDark, m.rimLight);

  // 精瘦前傾戰術軀幹
  ctx.save();
  ctx.translate(92, 92);
  ctx.rotate(0.18);
  drawTorsoPlate(ctx, 0, -28, 34, 56, m.primary, m.primaryDark, m.rimLight);
  // 振金紫能紋路
  ctx.strokeStyle = hexAlpha(m.energyGlow, 0.78 * pose.energyPulse);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-10, -18);
  ctx.lineTo(0, -10);
  ctx.lineTo(10, -18);
  ctx.moveTo(-12, -2);
  ctx.lineTo(0, 6);
  ctx.lineTo(12, -2);
  ctx.moveTo(-8, 14);
  ctx.lineTo(8, 14);
  ctx.stroke();
  ctx.restore();

  // 銀牙項鍊
  ctx.strokeStyle = m.accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(98, 68, 12, 0.2, Math.PI - 0.3);
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    const a = 0.45 + i * 0.5;
    const nx = 98 + Math.cos(a) * 12;
    const ny = 68 + Math.sin(a) * 12;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(nx - 1.5, ny);
    ctx.lineTo(nx + 1.5, ny);
    ctx.lineTo(nx, ny + 5.5);
    ctx.closePath();
    ctx.fill();
  }

  // 後臂與後爪
  drawLimb(ctx, 82, 74, 62, 96, 54, 110, 10, 7.5, '#1a1d29', '#0b0d14', m.rimLight);

  // 黑豹頭罩＋尖耳＋銳利白眼
  drawShadedPath(
    ctx,
    () => {
      ctx.ellipse(104, 50, 12, 13.5, 0.12, 0, Math.PI * 2);
    },
    '#252a3a',
    '#0d0f17',
    m.rimLight,
    92,
    36,
    118,
    64
  );
  // 雙尖耳
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(95, 40);
      ctx.lineTo(92, 28);
      ctx.lineTo(102, 36);
      ctx.closePath();
    },
    '#252a3a',
    '#0d0f17',
    m.rimLight,
    92,
    28,
    102,
    40
  );
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(107, 38);
      ctx.lineTo(112, 27);
      ctx.lineTo(114, 39);
      ctx.closePath();
    },
    '#252a3a',
    '#0d0f17',
    m.rimLight,
    107,
    27,
    115,
    39
  );
  // 銀線面紋與銳利白眼
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(106, 48);
  ctx.lineTo(114, 46);
  ctx.lineTo(112, 50);
  ctx.closePath();
  ctx.fill();

  // 前臂與振金利爪
  const clawX = 136 + armLift * 0.4;
  const clawY = 92 - armLift;
  drawLimb(ctx, 106, 74, 122, 86, clawX, clawY, 10.5, 8, '#232838', '#0e1017', m.rimLight);

  // 三連銀刃利爪＋紫能爪痕弧光
  for (let i = -1; i <= 1; i += 1) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(clawX, clawY + i * 3);
    ctx.lineTo(clawX + 16, clawY + i * 5 - 3);
    ctx.stroke();

    ctx.strokeStyle = hexAlpha(m.energyGlow, 0.78 * pose.energyPulse);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(clawX + 6, clawY + 14 + i * 7);
    ctx.quadraticCurveTo(clawX + 28, clawY + i * 6, clawX + 38, clawY - 16 + i * 7);
    ctx.stroke();
  }
}

/* ============================================================================
 * 4. hero_h09 星輝戰姬・耀（懸浮飛行姿態、紅藍金星戰服、雙拳極光砲能量）
 * ============================================================================ */
function drawStarValkyrie(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 10;
  const armLift = pose.armRaise * 12;

  // 背後金色極光光翼尾流
  drawGlowOrb(ctx, 94, 72, 42 * pose.energyPulse, m.energyGlow, 0.24);

  // 飄逸腰帶紅巾
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(86, 106);
      ctx.quadraticCurveTo(56, 114 - s * 0.3, 36, 134);
      ctx.quadraticCurveTo(54, 136, 84, 118);
      ctx.closePath();
    },
    m.primary,
    m.primaryDark,
    m.rimLight,
    36,
    106,
    86,
    136
  );

  // 修長飛行雙腿（紅靴藍褲）
  drawLimb(ctx, 88, 116, 76 - s * 0.5, 146, 66 - s * 0.5, 172, 10.5, 7.5, m.secondary, '#121f38', m.rimLight);
  drawLimb(ctx, 100, 116, 112 + s * 0.5, 144, 106 + s * 0.5, 174, 11, 7.5, m.secondary, '#162542', m.rimLight);
  drawBootCap(ctx, 66 - s * 0.5, 172, 15, m.primary, m.accent);
  drawBootCap(ctx, 106 + s * 0.5, 174, 16, m.primary, m.accent);

  // 紅藍戰術胸甲＋八芒金星
  drawTorsoPlate(ctx, 94, 62, 34, 54, m.primary, m.primaryDark, m.rimLight);
  // 側腹深藍線條
  ctx.fillStyle = m.secondary;
  ctx.fillRect(80, 84, 7, 26);
  ctx.fillRect(101, 84, 7, 26);
  // 胸口八芒星徽
  drawEightPointStar(ctx, 95, 78, 10, 4.2, m.accent, m.energyCore);

  // 飛行後掠金髮能量長髮
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(96, 32);
      ctx.quadraticCurveTo(64, 24, 42, 46);
      ctx.quadraticCurveTo(60, 52, 84, 52);
      ctx.closePath();
    },
    '#f3cf7a',
    '#b88228',
    '#ffffff',
    42,
    24,
    98,
    54
  );

  // 頭部＋金色發光雙眼
  drawHeroHead(ctx, 98, 44, 10.5, 12.5, '#d4aa90', '#8c6650', m.rimLight);
  ctx.fillStyle = m.energyCore;
  ctx.fillRect(102, 43, 5, 2.5);

  // 雙臂與星輝極光砲充能拳
  const fx = 136 + armLift * 0.4;
  const fy = 82 - armLift;
  drawLimb(ctx, 82, 68, 76, 88, 94, 96, 9.5, 7, m.primary, m.primaryDark, m.rimLight);
  drawLimb(ctx, 104, 68, 120, 76, fx, fy, 10, 7.5, m.primary, m.primaryDark, m.rimLight);
  // 金色護腕
  ctx.fillStyle = m.accent;
  ctx.beginPath();
  ctx.arc(fx, fy, 7, 0, Math.PI * 2);
  ctx.fill();

  // 星輝・極光砲能量球與放射星芒
  drawGlowOrb(ctx, fx + 6, fy, 24 * pose.energyPulse, m.energyGlow, 0.52);
  drawGlowOrb(ctx, fx + 6, fy, 10 * pose.energyPulse, m.energyCore, 0.92);
  drawSparkStar(ctx, fx + 6, fy, 18 * pose.energyPulse, m.energyCore);
  if (pose.mode === 'attack' && (pose.frame === 1 || pose.frame === 2)) {
    const beamGrad = ctx.createLinearGradient(fx + 6, fy, 190, fy);
    beamGrad.addColorStop(0, m.energyCore);
    beamGrad.addColorStop(0.5, m.energyGlow);
    beamGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(fx + 6, fy - 9, 186 - fx, 18);
  }
}

/* ============================================================================
 * 5. hero_h10 緋紅魔女・緋（雙角緋紅王冠、分叉長大衣、緋紅混沌波絲帶）
 * ============================================================================ */
function drawScarletWitch(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 9;
  const armLift = pose.armRaise * 12;

  // 飄逸暗紅褐長髮（背後）
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(92, 34);
      ctx.quadraticCurveTo(60, 44, 48 - s * 0.4, 96);
      ctx.quadraticCurveTo(72, 102, 86, 78);
      ctx.closePath();
    },
    '#4a1e24',
    '#210c10',
    m.rimLight,
    48,
    34,
    92,
    102
  );

  // 分叉長大衣後擺
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(82, 104);
      ctx.quadraticCurveTo(54 - s * 0.5, 134, 44 - s * 0.6, 168);
      ctx.lineTo(74, 162);
      ctx.quadraticCurveTo(86, 134, 96, 108);
      ctx.closePath();
    },
    m.primary,
    m.primaryDark,
    m.rimLight,
    44,
    104,
    96,
    168
  );

  // 修長懸浮雙腿
  drawLimb(ctx, 88, 114, 82 - s * 0.3, 146, 78 - s * 0.4, 174, 9.5, 7, '#22151e', '#100a0e', m.rimLight);
  drawLimb(ctx, 98, 114, 104 + s * 0.3, 144, 100 + s * 0.4, 172, 9.5, 7, '#2b1824', '#120a10', m.rimLight);

  // 緋紅緊身馬甲長衣
  drawTorsoPlate(ctx, 94, 64, 30, 52, m.primary, m.primaryDark, m.rimLight);
  ctx.strokeStyle = m.accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(84, 72);
  ctx.lineTo(94, 88);
  ctx.lineTo(104, 72);
  ctx.stroke();

  // 頭部＋標誌性雙角緋紅頭冠
  drawHeroHead(ctx, 96, 46, 10.5, 12.5, '#d1a892', '#8a6452', m.rimLight);
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(84, 42);
      ctx.lineTo(86, 24);
      ctx.lineTo(93, 36);
      ctx.lineTo(99, 36);
      ctx.lineTo(106, 24);
      ctx.lineTo(108, 42);
      ctx.lineTo(96, 39);
      ctx.closePath();
    },
    '#b82538',
    '#5e0f1a',
    m.rimLight,
    84,
    24,
    108,
    42
  );
  // 發光緋紅雙眼
  ctx.fillStyle = m.rimLight;
  ctx.fillRect(100, 45, 4.5, 2.2);

  // 雙手施放緋紅・混沌波
  const h1x = 132 + armLift * 0.3;
  const h1y = 78 - armLift;
  const h2x = 122;
  const h2y = 104 - armLift * 0.4;
  drawLimb(ctx, 104, 68, 118, 76, h1x, h1y, 8.5, 6.5, m.primary, m.primaryDark, m.rimLight);
  drawLimb(ctx, 84, 70, 102, 94, h2x, h2y, 8.5, 6.5, m.primary, m.primaryDark, m.rimLight);

  // 混沌球與扭曲能量絲帶
  drawGlowOrb(ctx, h1x + 12, h1y, 24 * pose.energyPulse, m.energyGlow, 0.55);
  drawGlowOrb(ctx, h1x + 12, h1y, 9 * pose.energyPulse, m.energyCore, 0.9);
  drawGlowOrb(ctx, h2x + 10, h2y, 16 * pose.energyPulse, m.energyGlow, 0.45);

  ctx.strokeStyle = m.rimLight;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(h2x + 6, h2y);
  ctx.bezierCurveTo(h2x + 36, h2y - 16, h1x - 8, h1y + 18, h1x + 28, h1y - 12);
  ctx.stroke();

  ctx.strokeStyle = hexAlpha(m.energyGlow, 0.85);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(h1x + 4, h1y + 6);
  ctx.bezierCurveTo(h1x + 30, h1y - 24, h1x + 42, h1y + 24, h1x + 48, h1y - 4);
  ctx.stroke();
}

/* ============================================================================
 * 6. villain_v06 機械主宰・械（拉絲鈦鋼機甲、紅光裂口面甲、胸核熔爐、殲滅波）
 * ============================================================================ */
function drawMechOverlord(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 10;
  const armLift = pose.armRaise * 13;

  // 背後推進器噴口尾焰
  drawGlowOrb(ctx, 64, 78, 22 * pose.energyPulse, m.energyGlow, 0.4);

  // 機械雙腿（多關節重裝鈦鋼）
  drawLimb(ctx, 84, 118, 72 - s * 0.5, 148, 66 - s * 0.5, 176, 13, 10, '#4d5563', '#1c2029', m.rimLight);
  drawLimb(ctx, 102, 118, 114 + s * 0.5, 146, 110 + s * 0.5, 176, 14, 10, m.primary, m.primaryDark, m.rimLight);

  // 裝甲胸廓＋紅光熔爐反應核
  drawTorsoPlate(ctx, 94, 58, 46, 62, m.primary, m.primaryDark, m.rimLight);
  // 肋部深色機械骨架
  ctx.fillStyle = m.secondary;
  ctx.fillRect(78, 92, 32, 22);
  // 胸口發光反應核
  drawGlowOrb(ctx, 96, 78, 16 * pose.energyPulse, m.energyGlow, 0.65);
  ctx.fillStyle = m.energyCore;
  ctx.beginPath();
  ctx.moveTo(96, 70);
  ctx.lineTo(104, 78);
  ctx.lineTo(96, 86);
  ctx.lineTo(88, 78);
  ctx.closePath();
  ctx.fill();

  // 尖銳裝甲肩甲
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(64, 56);
      ctx.lineTo(86, 54);
      ctx.lineTo(84, 74);
      ctx.lineTo(66, 70);
      ctx.closePath();
    },
    '#8590a3',
    '#2a303b',
    m.rimLight,
    64,
    54,
    86,
    74
  );
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(102, 54);
      ctx.lineTo(126, 58);
      ctx.lineTo(122, 74);
      ctx.lineTo(104, 72);
      ctx.closePath();
    },
    '#94a0b5',
    '#2c3340',
    m.rimLight,
    102,
    54,
    126,
    74
  );

  // 機械天線頭盔＋紅光裂口目鏡與鋸齒口部
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(84, 34);
      ctx.lineTo(96, 26);
      ctx.lineTo(110, 34);
      ctx.lineTo(112, 52);
      ctx.lineTo(96, 58);
      ctx.lineTo(82, 52);
      ctx.closePath();
    },
    '#9aa6ba',
    '#343b47',
    m.rimLight,
    82,
    26,
    112,
    58
  );
  // 兩側角狀天線
  ctx.strokeStyle = '#9aa6ba';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(84, 38);
  ctx.lineTo(74, 24);
  ctx.moveTo(108, 38);
  ctx.lineTo(118, 26);
  ctx.stroke();
  // 紅光目鏡與口部格柵
  ctx.fillStyle = '#ff3b3b';
  ctx.fillRect(94, 40, 14, 4);
  ctx.fillStyle = '#ffd6d6';
  ctx.fillRect(99, 41, 6, 2);
  ctx.fillStyle = '#ff4d4d';
  ctx.fillRect(95, 49, 12, 4);

  // 前伸掌心殲滅砲臂
  const px = 140 + armLift * 0.35;
  const py = 84 - armLift;
  drawLimb(ctx, 74, 68, 66, 94, 76, 112, 11, 8.5, '#596273', '#232833', m.rimLight);
  drawLimb(ctx, 112, 68, 126, 78, px, py, 12, 9, '#8590a3', '#2d3442', m.rimLight);

  // 機械・殲滅波充能環與紅光電漿束
  drawGlowOrb(ctx, px + 8, py, 24 * pose.energyPulse, m.energyGlow, 0.55);
  drawGlowOrb(ctx, px + 8, py, 9 * pose.energyPulse, m.energyCore, 0.95);
  if (pose.mode === 'attack' && (pose.frame === 1 || pose.frame === 2)) {
    const beam = ctx.createLinearGradient(px + 6, py, 190, py);
    beam.addColorStop(0, '#ffffff');
    beam.addColorStop(0.25, '#ff4d4d');
    beam.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(px + 6, py - 8, 186 - px, 16);
  }
}

/* ============================================================================
 * 7. villain_v07 赤骷統領・骷（深灰軍大衣、赤紅骷髏頭、懸浮青光魔方陣）
 * ============================================================================ */
function drawRedSkull(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 11;
  const armLift = pose.armRaise * 10;

  // 長大衣後擺
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(76, 98);
      ctx.lineTo(60 - s * 0.4, 164);
      ctx.lineTo(116 + s * 0.2, 162);
      ctx.lineTo(108, 98);
      ctx.closePath();
    },
    '#1b2029',
    '#0d1017',
    m.rimLight,
    60,
    98,
    116,
    164
  );

  // 軍靴雙腿
  drawLimb(ctx, 84, 124, 78 - s * 0.6, 154, 74 - s * 0.7, 180, 11, 8.5, '#191d26', '#0a0c12', m.rimLight);
  drawLimb(ctx, 100, 124, 108 + s * 0.6, 154, 112 + s * 0.7, 180, 11.5, 9, '#222834', '#0d1017', m.rimLight);

  // 筆挺深灰軍官雙排扣大衣
  drawTorsoPlate(ctx, 92, 60, 40, 62, m.primary, m.primaryDark, m.rimLight);
  // 紅滾邊領口與肩章
  ctx.strokeStyle = m.secondary;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(80, 62);
  ctx.lineTo(94, 82);
  ctx.lineTo(106, 62);
  ctx.stroke();
  // 皮革武裝帶
  ctx.strokeStyle = m.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(76, 64);
  ctx.lineTo(108, 108);
  ctx.moveTo(74, 108);
  ctx.lineTo(110, 108);
  ctx.stroke();

  // 赤紅骷髏頭（高辨識度顴骨＋深凹眼窩）
  drawShadedPath(
    ctx,
    () => {
      ctx.ellipse(96, 44, 11.5, 14, 0, 0, Math.PI * 2);
    },
    '#ad2630',
    '#520f15',
    m.rimLight,
    84,
    30,
    108,
    58
  );
  // 深凹黑眼窩與鼻腔、齒紋
  ctx.fillStyle = '#0d090c';
  ctx.beginPath();
  ctx.ellipse(93, 43, 3, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(102, 43, 3.2, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(98, 47, 2.2, 3);
  ctx.fillStyle = '#d6c8c0';
  ctx.fillRect(92, 52, 10, 3);
  ctx.fillStyle = '#0d090c';
  for (let gx = 94; gx <= 100; gx += 2) {
    ctx.fillRect(gx, 52, 1, 3);
  }

  // 後手與前手托舉青光宇宙魔方
  const cx = 136 + armLift * 0.3;
  const cy = 84 - armLift;
  drawLimb(ctx, 76, 68, 68, 94, 74, 114, 10, 8, m.primary, m.primaryDark, m.rimLight);
  drawLimb(ctx, 108, 68, 122, 82, cx - 6, cy + 8, 10.5, 8, m.primary, m.primaryDark, m.rimLight);

  // 赤骷・魔方陣（懸浮立方體＋幾何折射光環）
  drawGlowOrb(ctx, cx + 8, cy - 2, 26 * pose.energyPulse, m.energyGlow, 0.5);
  ctx.save();
  ctx.translate(cx + 8, cy - 2);
  ctx.rotate(0.25 + pose.frame * 0.12);
  ctx.fillStyle = hexAlpha(m.energyGlow, 0.72);
  ctx.strokeStyle = m.energyCore;
  ctx.lineWidth = 2;
  ctx.fillRect(-10, -10, 20, 20);
  ctx.strokeRect(-10, -10, 20, 20);
  ctx.strokeStyle = hexAlpha(m.rimLight, 0.65);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-16, -16, 32, 32);
  ctx.restore();
}

/* ============================================================================
 * 8. villain_v08 黑液共生體・液（龐大駝背巨漢剪影、銳利白眼胸紋、黑液觸手）
 * ============================================================================ */
function drawBlackSymbiote(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 13;
  const armLift = pose.armRaise * 14;

  // 背後狂舞黑液觸手
  drawSymbioteTendril(ctx, 74, 62, 34, 34 - s * 0.5, 22, 52, '#141826', m.rimLight);
  drawSymbioteTendril(ctx, 70, 78, 30, 86, 20, 118, '#111420', m.rimLight);
  drawSymbioteTendril(ctx, 96, 48, 72, 18, 52, 26, '#171c2c', m.rimLight);

  // 粗壯怪獸雙腿
  drawLimb(ctx, 80, 120, 62 - s, 150, 56 - s, 182, 18, 13, '#121520', '#07090f', m.rimLight);
  drawLimb(ctx, 106, 120, 122 + s, 148, 124 + s, 182, 19, 14, m.primary, m.primaryDark, m.rimLight);

  // 寬闊駝背肌肉胸廓
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(60, 64);
      ctx.quadraticCurveTo(92, 38, 126, 62);
      ctx.quadraticCurveTo(132, 98, 114, 124);
      ctx.lineTo(74, 124);
      ctx.quadraticCurveTo(54, 96, 60, 64);
      ctx.closePath();
    },
    '#23293d',
    '#090b12',
    m.rimLight,
    56,
    40,
    132,
    124
  );

  // 標誌性白色銳角胸紋
  ctx.fillStyle = m.accent;
  ctx.beginPath();
  ctx.moveTo(96, 72);
  ctx.lineTo(106, 86);
  ctx.lineTo(96, 104);
  ctx.lineTo(86, 86);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = m.accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(86, 82);
  ctx.lineTo(70, 74);
  ctx.moveTo(86, 92);
  ctx.lineTo(72, 100);
  ctx.moveTo(106, 82);
  ctx.lineTo(120, 74);
  ctx.moveTo(106, 92);
  ctx.lineTo(118, 100);
  ctx.stroke();

  // 前傾怪獸頭顱＋大片鋸齒白眼＋獠牙
  drawShadedPath(
    ctx,
    () => {
      ctx.ellipse(110, 54, 16, 15, 0.25, 0, Math.PI * 2);
    },
    '#242b40',
    '#080a10',
    m.rimLight,
    94,
    38,
    126,
    70
  );
  // 銳利上揚白眼
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(106, 51);
  ctx.quadraticCurveTo(116, 42, 124, 46);
  ctx.quadraticCurveTo(118, 54, 106, 53);
  ctx.closePath();
  ctx.fill();
  // 猙獰獠牙嘴
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(108, 60);
  ctx.lineTo(124, 58);
  ctx.lineTo(118, 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(110, 59, 12, 2.2);

  // 巨型雙臂與黑液吞噬利爪
  const clawX = 148 + armLift * 0.35;
  const clawY = 104 - armLift;
  drawLimb(ctx, 68, 72, 54, 104, 62, 130, 15, 11, '#1a2030', '#080a10', m.rimLight);
  drawLimb(ctx, 116, 70, 136, 88, clawX, clawY, 16, 12, '#242b40', '#0a0d14', m.rimLight);

  // 黑液・吞噬爪紫藍暗影斬弧
  for (let i = -1; i <= 1; i += 1) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(clawX, clawY + i * 4);
    ctx.lineTo(clawX + 18, clawY + i * 7 + 4);
    ctx.stroke();
  }
  drawGlowOrb(ctx, clawX + 12, clawY + 2, 20 * pose.energyPulse, m.energyGlow, 0.38);
}

/* ============================================================================
 * 9. villain_v09 血紅共生體・屠（細瘦狂暴前傾、黑紅血管紋理、前臂變形血刃鐮刀）
 * ============================================================================ */
function drawCrimsonSymbiote(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 16;
  const armLift = pose.armRaise * 15;

  // 背後尖刺血紅觸手
  drawSymbioteTendril(ctx, 82, 58, 44, 30, 26, 48, '#7a141e', m.rimLight);
  drawSymbioteTendril(ctx, 76, 84, 38, 92, 24, 118, '#540c13', m.rimLight);

  // 細瘦狂野衝刺雙腿
  drawLimb(ctx, 84, 118, 62 - s, 148, 52 - s, 180, 10.5, 7, '#5c0e16', '#210508', m.rimLight);
  drawLimb(ctx, 98, 118, 122 + s, 144, 118 + s, 180, 11, 7.5, m.primary, m.primaryDark, m.rimLight);

  // 細瘦前傾軀幹＋黑色共生體血管紋
  ctx.save();
  ctx.translate(92, 92);
  ctx.rotate(0.22);
  drawTorsoPlate(ctx, 0, -28, 30, 56, m.primary, m.primaryDark, m.rimLight);
  ctx.strokeStyle = '#12070a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, -22);
  ctx.quadraticCurveTo(4, -6, -8, 14);
  ctx.moveTo(8, -20);
  ctx.quadraticCurveTo(-4, 0, 10, 18);
  ctx.moveTo(-12, 2);
  ctx.lineTo(12, -4);
  ctx.stroke();
  ctx.restore();

  // 尖銳頭部＋金黃鋸齒眼
  drawShadedPath(
    ctx,
    () => {
      ctx.ellipse(106, 48, 11.5, 13.5, 0.2, 0, Math.PI * 2);
    },
    '#9c1c28',
    '#38070d',
    m.rimLight,
    94,
    34,
    118,
    62
  );
  ctx.fillStyle = m.accent;
  ctx.beginPath();
  ctx.moveTo(106, 46);
  ctx.lineTo(116, 42);
  ctx.lineTo(113, 49);
  ctx.closePath();
  ctx.fill();

  // 後臂利爪
  drawLimb(ctx, 80, 74, 62, 96, 52, 112, 8.5, 6.5, '#6e121b', '#260609', m.rimLight);

  // 前臂變形為巨大鋸齒血紅鐮刃（血刃・狂亂殺）
  const elbowX = 122;
  const elbowY = 82 - armLift * 0.4;
  drawLimb(ctx, 106, 72, elbowX, elbowY, elbowX + 12, elbowY + 4, 9.5, 8, m.primary, m.primaryDark, m.rimLight);

  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(elbowX + 8, elbowY - 4);
      ctx.quadraticCurveTo(elbowX + 44, elbowY - 22 - armLift * 0.6, elbowX + 56, elbowY + 12 - armLift * 0.2);
      ctx.quadraticCurveTo(elbowX + 34, elbowY + 6, elbowX + 12, elbowY + 10);
      ctx.closePath();
    },
    '#b81d2c',
    '#40080e',
    m.rimLight,
    elbowX + 8,
    elbowY - 24,
    elbowX + 58,
    elbowY + 16
  );

  // 狂亂血光斬弧
  ctx.strokeStyle = hexAlpha(m.rimLight, 0.85 * pose.energyPulse);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(elbowX + 24, elbowY + 4, 32, -1.1, 0.7);
  ctx.stroke();
}

/* ============================================================================
 * 10. villain_v10 黑幫帝王・金（寬厚巨漢白西裝、深紫馬甲領巾、金柄鑽石拐杖、重壓拳）
 * ============================================================================ */
function drawCrimeKingpin(
  ctx: CanvasRenderingContext2D,
  m: R2CharacterMeta,
  pose: PoseParams
): void {
  const s = pose.stride * 9;
  const armLift = pose.armRaise * 11;

  // 厚重深灰西裝褲雙腿
  drawLimb(ctx, 78, 126, 72 - s * 0.5, 154, 70 - s * 0.6, 182, 18, 14, '#2a2e3b', '#13161e', m.rimLight);
  drawLimb(ctx, 106, 126, 114 + s * 0.5, 154, 116 + s * 0.6, 182, 18, 14, '#323747', '#161924', m.rimLight);

  // 龐大寬肩雙排扣象牙白西裝外廓
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(54, 62);
      ctx.quadraticCurveTo(92, 46, 130, 62);
      ctx.lineTo(126, 132);
      ctx.lineTo(58, 132);
      ctx.closePath();
    },
    m.primary,
    m.primaryDark,
    m.rimLight,
    54,
    46,
    130,
    132
  );

  // 深紫馬甲與領巾（V 字領口）
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(80, 58);
      ctx.lineTo(106, 58);
      ctx.lineTo(96, 102);
      ctx.closePath();
    },
    m.secondary,
    '#28112e',
    m.accent,
    80,
    58,
    106,
    102
  );
  // 領針與西裝釦
  drawMetallicDisc(ctx, 94, 74, 4, m.accent, '#6e521b', '#ffffff');
  ctx.fillStyle = '#474f61';
  ctx.beginPath();
  ctx.arc(84, 106, 2.5, 0, Math.PI * 2);
  ctx.arc(104, 106, 2.5, 0, Math.PI * 2);
  ctx.arc(84, 118, 2.5, 0, Math.PI * 2);
  ctx.arc(104, 118, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 低嵌於巨肩之間的禿頂威嚴頭顱
  drawHeroHead(ctx, 94, 46, 13.5, 15, '#c29880', '#7a5846', m.rimLight);
  // 嚴厲眉眼
  ctx.fillStyle = '#1f1918';
  ctx.fillRect(96, 44, 8, 2);
  ctx.fillRect(96, 53, 7, 2);

  // 後臂持金柄鑽石權杖
  const caneX = 62;
  const caneY = 114;
  drawLimb(ctx, 64, 68, 56, 94, caneX, caneY, 16, 12, m.primary, m.primaryDark, m.rimLight);
  ctx.strokeStyle = '#1a1c24';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(caneX, caneY - 4);
  ctx.lineTo(caneX - 8, 180);
  ctx.stroke();
  drawMetallicDisc(ctx, caneX, caneY - 6, 6, m.accent, '#73541c', '#ffffff');

  // 前臂重壓鐵拳（帝王・重壓拳）
  const fistX = 140 + armLift * 0.35;
  const fistY = 98 - armLift;
  drawLimb(ctx, 120, 68, 132, 86, fistX, fistY, 17, 13, m.primary, m.primaryDark, m.rimLight);
  // 巨型握拳＋金戒
  drawMetallicDisc(ctx, fistX + 4, fistY + 2, 10.5, '#c29880', '#755342', m.rimLight);
  ctx.fillStyle = m.accent;
  ctx.fillRect(fistX + 2, fistY - 2, 6, 4);

  // 重壓拳金琥珀震盪波環
  drawGlowOrb(ctx, fistX + 6, fistY + 2, 22 * pose.energyPulse, m.energyGlow, 0.42);
  ctx.strokeStyle = hexAlpha(m.rimLight, 0.78 * pose.energyPulse);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(fistX + 6, fistY + 2, 16 + pose.armRaise * 8, -0.9, 0.9);
  ctx.stroke();
  if (pose.mode === 'attack' && (pose.frame === 1 || pose.frame === 2)) {
    ctx.strokeStyle = hexAlpha(m.energyCore, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fistX + 10, fistY + 2, 28, -1.0, 1.0);
    ctx.stroke();
  }
}

/* ============================================================================
 * 半寫實 Canvas 2D 通用著色與幾何繪製工具
 * ============================================================================ */

function drawShadedPath(
  ctx: CanvasRenderingContext2D,
  definePath: () => void,
  lightColor: string,
  darkColor: string,
  rimColor: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, darkColor);
  grad.addColorStop(0.55, lightColor);
  grad.addColorStop(1, darkColor);

  ctx.save();
  ctx.beginPath();
  definePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // 柔和深墨輪廓線
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.88)';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // 右上方向邊緣輪廓光（rim light）
  ctx.clip();
  ctx.strokeStyle = hexAlpha(rimColor, 0.52);
  ctx.lineWidth = 2.4;
  ctx.translate(-1.5, 1);
  ctx.stroke();
  ctx.restore();
}

function drawTorsoPlate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  width: number,
  height: number,
  lightColor: string,
  darkColor: string,
  rimColor: string
): void {
  const hw = width / 2;
  const waistW = hw * 0.72;
  drawShadedPath(
    ctx,
    () => {
      ctx.moveTo(cx - hw, topY);
      ctx.quadraticCurveTo(cx, topY - 5, cx + hw, topY);
      ctx.lineTo(cx + waistW, topY + height);
      ctx.quadraticCurveTo(cx, topY + height + 4, cx - waistW, topY + height);
      ctx.closePath();
    },
    lightColor,
    darkColor,
    rimColor,
    cx - hw,
    topY,
    cx + hw,
    topY + height
  );
}

function drawHeroHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lightColor: string,
  darkColor: string,
  rimColor: string
): void {
  drawShadedPath(
    ctx,
    () => {
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    },
    lightColor,
    darkColor,
    rimColor,
    cx - rx,
    cy - ry,
    cx + rx,
    cy + ry
  );
}

function drawPauldron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  lightColor: string,
  darkColor: string,
  rimColor: string
): void {
  drawShadedPath(
    ctx,
    () => {
      ctx.ellipse(cx, cy, r, r * 0.72, -0.15, 0, Math.PI * 2);
    },
    lightColor,
    darkColor,
    rimColor,
    cx - r,
    cy - r,
    cx + r,
    cy + r
  );
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  mx: number,
  my: number,
  x1: number,
  y1: number,
  upperW: number,
  lowerW: number,
  lightColor: string,
  darkColor: string,
  rimColor: string
): void {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, lightColor);
  grad.addColorStop(1, darkColor);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 深墨外廓
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.88)';
  ctx.lineWidth = upperW + 3.6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(mx, my);
  ctx.stroke();

  ctx.lineWidth = lowerW + 3.4;
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  // 主體色塊
  ctx.strokeStyle = grad;
  ctx.lineWidth = upperW;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(mx, my);
  ctx.stroke();

  ctx.lineWidth = lowerW;
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  // 邊緣高光線
  ctx.strokeStyle = hexAlpha(rimColor, 0.42);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x0 + upperW * 0.28, y0);
  ctx.lineTo(mx + lowerW * 0.25, my);
  ctx.lineTo(x1 + lowerW * 0.22, y1);
  ctx.stroke();
  ctx.restore();
}

function drawBootCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  trimColor: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0a0c12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x + width * 0.2, y, width * 0.6, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = trimColor;
  ctx.fillRect(x - width * 0.3, y - 9, width * 0.65, 3);
  ctx.restore();
}

function drawMetallicDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  lightColor: string,
  darkColor: string,
  specColor: string
): void {
  const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
  grad.addColorStop(0, specColor);
  grad.addColorStop(0.4, lightColor);
  grad.addColorStop(1, darkColor);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(10, 12, 18, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGlowOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
): void {
  if (r <= 1) return;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, hexAlpha(color, alpha));
  grad.addColorStop(0.55, hexAlpha(color, alpha * 0.42));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLightningBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  glowColor: string,
  coreColor: string
): void {
  const mx1 = x0 + (x1 - x0) * 0.35 + (y1 - y0) * 0.12;
  const my1 = y0 + (y1 - y0) * 0.35 - (x1 - x0) * 0.14;
  const mx2 = x0 + (x1 - x0) * 0.7 - (y1 - y0) * 0.1;
  const my2 = y0 + (y1 - y0) * 0.7 + (x1 - x0) * 0.12;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = hexAlpha(glowColor, 0.65);
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(mx1, my1);
  ctx.lineTo(mx2, my2);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function drawMandalaPortal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  glowColor: string,
  coreColor: string
): void {
  if (r <= 2) return;
  drawGlowOrb(ctx, cx, cy, r * 1.25, glowColor, 0.35);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // 內接雙重幾何方陣
  const sq = r * 0.68;
  ctx.strokeRect(-sq / 2, -sq / 2, sq, sq);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-sq / 2, -sq / 2, sq, sq);
  ctx.restore();
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fillColor: string,
  rimColor: string
): void {
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const a = (i * Math.PI) / 8;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSparkStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSymbioteTendril(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  color: string,
  rimColor: string
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#08090f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.strokeStyle = hexAlpha(rimColor, 0.55);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - 1.5);
  ctx.quadraticCurveTo(cx, cy - 1.5, x1, y1);
  ctx.stroke();
  ctx.restore();
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function hexAlpha(hex: string, alpha: number): string {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}
