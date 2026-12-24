import Phaser from 'phaser';
import { RoomId } from '../data/rooms';
import { StaffCombatTier } from '../data/units';
import { AmbientStaffRole } from './rosterSprites';

/**
 * 基地人員程式化動畫引擎（零配置熱迴圈，支援上限 72 人）：
 * 1) 步行：以擠壓拉伸、細微重心起伏、輕微傾斜與方向翻轉營造擺臂邁步錯覺，步頻與移動速度同步；
 *    士兵採規律挺拔行軍步頻，與一般文職／技師自然步伐區隔。
 * 2) 房內崗位作業：依房型與職能呈現專屬動作——
 *    控制台打字前傾（司令／研究／保安／尋問）、敲擊焊接回彈（工場／動力／格納庫維護）、
 *    攪拌端送擺動（糧庫／保健／保養廚師）、負重搬箱起落（倉庫）、待機呼吸與偶爾左右張望。
 * 3) 入侵撤離與迎擊：文職高頻前傾逃跑＋驚慌擺臂錯覺（受困時發抖蹲伏）；
 *    士兵採低重心戰術衝刺攔截姿態與開火後座力回彈。
 * 4) 效能與防回歸：熱迴圈零物件／陣列配置、嚴格腳底貼地（origin 0.5, 1，bob >= 0 且受上限約束，
 *    絕不重現角色被切半或誇張跳躍回歸）、遵循畫質自動降級（低畫質略過細部微動態）。
 */

export type StaffMotionMode =
  | 'walk'
  | 'work'
  | 'idle'
  | 'flee'
  | 'intercept'
  | 'engage_fire';

export type StaffWorkPostStyle =
  | 'console'
  | 'hammer_weld'
  | 'stir_serve'
  | 'carry_crate'
  | 'idle';

export interface StaffAnimState {
  /** 連續累積步態相位（弧度），隨實時移速推進 */
  stridePhase: number;
  /** 連續累積崗位／待機相位（秒） */
  workPhase: number;
  /** 平滑阻尼後之角度（度） */
  smoothAngle: number;
  /** 平滑阻尼後之垂直抬升（px，嚴格 >= 0 防腳底穿地） */
  smoothBob: number;
  /** 平滑阻尼後之水平縮放倍率（相對 baseScaleX） */
  smoothScaleX: number;
  /** 平滑阻尼後之垂直縮放倍率（相對 baseScaleY） */
  smoothScaleY: number;
  /** 偶爾左右張望倒數計時（ms） */
  lookAroundTimerMs: number;
  /** 左右張望維持時間（ms） */
  lookAroundHoldMs: number;
  /** 張望時暫時朝向（不改動邏輯行進方向） */
  lookAroundDir: 1 | -1;
  /** 開火／近戰迎擊後座力脈衝（0..1 指數衰減） */
  recoilPulse: number;
  /** 個體步頻微差（0.92..1.08），避免 72 人完全同步 */
  cadenceJitter: number;
  /** 低畫質靜態重置旗標，避免每幀重複寫入縮放／角度 */
  lowQualitySettled: boolean;
}

const TWO_PI = Math.PI * 2;
const HALF_PI = Math.PI * 0.5;
/** 嚴格限制垂直抬升上限（px），確保 46px 精靈腳底貼地、絕不重現跳躍感 */
const MAX_GROUNDED_BOB_PX = 2.0;

export function createStaffAnimState(seedIdx: number): StaffAnimState {
  const safeSeed = seedIdx < 0 ? -seedIdx : seedIdx;
  const jitterStep = (safeSeed * 37) % 17;
  return {
    stridePhase: (safeSeed * 1.37) % TWO_PI,
    workPhase: (safeSeed * 0.91) % TWO_PI,
    smoothAngle: 0,
    smoothBob: 0,
    smoothScaleX: 1,
    smoothScaleY: 1,
    lookAroundTimerMs: 2200 + ((safeSeed * 613) % 2800),
    lookAroundHoldMs: 0,
    lookAroundDir: safeSeed % 2 === 0 ? 1 : -1,
    recoilPulse: 0,
    cadenceJitter: 0.92 + jitterStep * 0.01,
    lowQualitySettled: false,
  };
}

/** 判斷人員是否屬士兵／警衛／英雄（採軍姿行軍步頻與戰術攔截姿態） */
export function isSoldierStaffRole(
  roleKey: AmbientStaffRole,
  combatTier: StaffCombatTier
): boolean {
  return (
    combatTier !== 'civilian' ||
    roleKey === 'soldier_man' ||
    roleKey === 'soldier_woman' ||
    roleKey === 'staff-guard'
  );
}

/** 依所在房間與職能決定房內崗位專屬動作風格（零配置） */
export function resolveStaffWorkStyle(
  roomType: RoomId | null,
  roleKey: AmbientStaffRole
): StaffWorkPostStyle {
  if (roomType === null) return 'idle';
  switch (roomType) {
    case 'command':
    case 'research':
    case 'security':
    case 'interrogation':
      return 'console';
    case 'factory':
    case 'power':
    case 'aux_power':
    case 'hangar':
      return 'hammer_weld';
    case 'granary':
    case 'medical':
      return 'stir_serve';
    case 'rest':
      return roleKey === 'cook' ? 'stir_serve' : 'idle';
    case 'warehouse':
      return 'carry_crate';
    default:
      return 'idle';
  }
}

/** 觸發保安／士兵開火或近戰攔截後座力脈衝 */
export function triggerStaffAttackRecoil(state: StaffAnimState): void {
  state.recoilPulse = 1;
}

/**
 * 單幀更新基地人員程式化動態（熱迴圈零配置）：
 * 以 origin(0.5, 1) 腳底錨定為基礎，透過縮放、傾角與極微起伏表現各類姿態。
 */
export function stepStaffProceduralAnim(
  sprite: Phaser.GameObjects.Sprite,
  shadow: Phaser.GameObjects.Image,
  state: StaffAnimState,
  deltaMs: number,
  floorY: number,
  baseScaleX: number,
  baseScaleY: number,
  baseShadowScale: number,
  facingDir: 1 | -1,
  mode: StaffMotionMode,
  workStyle: StaffWorkPostStyle,
  effectiveSpeed: number,
  isSoldier: boolean,
  fullVisuals: boolean
): void {
  // 低畫質降級路徑：跳過所有三角函數與擠壓／傾斜微動態，維持腳底貼地與方向翻轉
  if (!fullVisuals) {
    sprite.setFlipX(facingDir < 0);
    sprite.y = floorY;
    shadow.setPosition(sprite.x, floorY + 1);
    if (!state.lowQualitySettled) {
      sprite.setScale(baseScaleX, baseScaleY);
      sprite.setAngle(0);
      shadow.setScale(baseShadowScale);
      state.smoothAngle = 0;
      state.smoothBob = 0;
      state.smoothScaleX = 1;
      state.smoothScaleY = 1;
      state.lookAroundHoldMs = 0;
      state.recoilPulse = 0;
      state.lowQualitySettled = true;
    }
    return;
  }

  state.lowQualitySettled = false;
  const clampedDelta = deltaMs > 120 ? 120 : deltaMs < 0 ? 0 : deltaMs;
  const dt = clampedDelta * 0.001;

  if (state.recoilPulse > 0) {
    state.recoilPulse *= Math.exp(-dt * 16);
    if (state.recoilPulse < 0.01) state.recoilPulse = 0;
  }

  let targetAngle = 0;
  let targetBob = 0;
  let targetScaleX = 1;
  let targetScaleY = 1;
  let visualFlipDir: 1 | -1 = facingDir;

  if (mode === 'walk') {
    state.lookAroundHoldMs = 0;
    const spd = effectiveSpeed > 0 ? effectiveSpeed : 28;
    if (isSoldier) {
      // 士兵行軍：節奏明快、挺直微前傾、落地壓縮感清晰、擺動收斂
      state.stridePhase += dt * spd * 0.245 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const sinP = Math.sin(p);
      const stepWave = sinP < 0 ? -sinP : sinP;
      targetBob = stepWave * stepWave * 1.15;
      const flex = (stepWave - 0.52) * 0.056;
      targetScaleY = 1 + flex;
      targetScaleX = 1 - flex * 0.65;
      targetAngle = facingDir * 1.35 + sinP * 1.6;
    } else if (workStyle === 'carry_crate') {
      // 倉庫搬箱步行：重心略沉、微後仰配重、步伐穩健低伏
      state.stridePhase += dt * spd * 0.195 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const sinP = Math.sin(p);
      const doubleCos = Math.cos(p * 2);
      targetBob = (0.5 - 0.5 * doubleCos) * 0.72;
      const flex = doubleCos * 0.024;
      targetScaleY = 0.966 + flex;
      targetScaleX = 1.032 - flex * 0.65;
      targetAngle = -facingDir * 1.85 + sinP * 1.85;
    } else {
      // 文職／技師自然步行：左右擺臂邁步傾角＋體積守恆擠壓拉伸＋輕微起伏
      state.stridePhase += dt * spd * 0.215 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const sinP = Math.sin(p);
      const doubleCos = Math.cos(p * 2);
      targetBob = (0.5 - 0.5 * doubleCos) * 1.05;
      const flex = doubleCos * 0.032;
      targetScaleY = 1 + flex;
      targetScaleX = 1 - flex * 0.65;
      targetAngle = facingDir * 1.15 + sinP * 2.85;
    }
  } else if (mode === 'work' && workStyle !== 'idle') {
    state.lookAroundHoldMs = 0;
    state.workPhase += dt * state.cadenceJitter;
    if (state.workPhase > 10000) state.workPhase %= TWO_PI;
    const w = state.workPhase;

    if (workStyle === 'console') {
      // 司令／研究／保安控制台：間歇性高速打字微震＋前傾檢視螢幕
      const burst = 0.5 + 0.5 * Math.sin(w * 1.45);
      const typing = Math.sin(w * 18.5) * burst;
      targetAngle = facingDir * (3.5 + burst * 1.15) + typing * 0.85;
      targetScaleY = 0.985 + typing * 0.018;
      targetScaleX = 1.012 - typing * 0.012;
      targetBob = 0;
    } else if (workStyle === 'hammer_weld') {
      // 工場／動力／格納庫維護：蓄力後仰拉長 → 敲擊／焊接前傾壓縮＋電弧微震
      const cycle = (w * 2.15) % TWO_PI;
      if (cycle < 2.2) {
        const u = Math.sin((cycle / 2.2) * HALF_PI);
        targetAngle = -facingDir * (3.2 * u);
        targetScaleY = 1 + 0.046 * u;
        targetScaleX = 1 - 0.032 * u;
        targetBob = 0.45 * u;
      } else if (cycle < 3.4) {
        const s = Math.sin(((cycle - 2.2) / 1.2) * Math.PI);
        const vib = Math.sin(w * 34) * 0.7 * s;
        targetAngle = facingDir * (5.2 * s) + vib;
        targetScaleY = 1 - 0.066 * s;
        targetScaleX = 1 + 0.054 * s;
        targetBob = 0;
      } else {
        const breathe = Math.sin(w * 2.2) * 0.014;
        targetAngle = facingDir * 1.35;
        targetScaleY = 1 + breathe;
        targetScaleX = 1 - breathe * 0.6;
        targetBob = 0;
      }
    } else if (workStyle === 'stir_serve') {
      // 糧庫／保健／保養端送：柔順攪拌與照護擺動節奏
      const sway = Math.sin(w * 3.4);
      const dip = Math.sin(w * 6.8);
      targetAngle = facingDir * 1.8 + sway * 3.25;
      targetScaleY = 1 + dip * 0.028;
      targetScaleX = 1 - dip * 0.019;
      targetBob = 0;
    } else {
      // carry_crate（倉庫崗位）：蹲身抱箱 → 抬舉配重起落
      const heave = Math.sin(w * 2.1);
      if (heave < 0) {
        const q = -heave;
        targetAngle = facingDir * (3.4 * q);
        targetScaleY = 1 - 0.064 * q;
        targetScaleX = 1 + 0.054 * q;
        targetBob = 0;
      } else {
        targetAngle = -facingDir * (2.25 * heave);
        targetScaleY = 1 + 0.036 * heave;
        targetScaleX = 1 - 0.024 * heave;
        targetBob = 0.55 * heave;
      }
    }
  } else if (mode === 'flee') {
    state.lookAroundHoldMs = 0;
    if (effectiveSpeed > 1) {
      // 入侵文職逃竄：急促高步頻、明顯前傾、高頻慌亂揮臂擺動錯覺
      state.stridePhase += dt * effectiveSpeed * 0.31 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const flail = Math.sin(p * 1.85);
      const absFlail = flail < 0 ? -flail : flail;
      const doubleCos = Math.cos(p * 2);
      targetAngle = facingDir * 6.8 + flail * 4.3;
      targetScaleX = 1 + absFlail * 0.054 - doubleCos * 0.022;
      targetScaleY = 0.97 + doubleCos * 0.04;
      targetBob = (0.5 - 0.5 * doubleCos) * 1.8;
    } else {
      // 逃至死路受困：蹲縮發抖
      state.workPhase += dt * state.cadenceJitter;
      if (state.workPhase > 10000) state.workPhase %= TWO_PI;
      const shiver = Math.sin(state.workPhase * 28);
      const absShiver = shiver < 0 ? -shiver : shiver;
      targetAngle = shiver * 3.3;
      targetScaleY = 0.936;
      targetScaleX = 1.054 + absShiver * 0.02;
      targetBob = 0;
    }
  } else if (mode === 'intercept') {
    // 士兵／警衛攔截推進：低重心戰術前傾衝刺，穩健持槍減少晃動
    state.lookAroundHoldMs = 0;
    const spd = effectiveSpeed > 0 ? effectiveSpeed : 40;
    state.stridePhase += dt * spd * 0.275 * state.cadenceJitter;
    if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
    const p = state.stridePhase;
    const sinP = Math.sin(p);
    const stepWave = sinP < 0 ? -sinP : sinP;
    targetAngle = facingDir * 5.2 + sinP * 1.35;
    targetScaleY = 0.956 + (stepWave - 0.5) * 0.044;
    targetScaleX = 1.038 - (stepWave - 0.5) * 0.03;
    targetBob = stepWave * stepWave * 1.25;
  } else if (mode === 'engage_fire') {
    // 士兵／警衛交火架勢：紮馬穩固微前傾＋開火後座力反衝
    state.lookAroundHoldMs = 0;
    state.workPhase += dt * state.cadenceJitter;
    if (state.workPhase > 10000) state.workPhase %= TWO_PI;
    const readyBreath = Math.sin(state.workPhase * 3.8) * 0.012;
    const kick = state.recoilPulse;
    targetAngle = facingDir * 3.2 - facingDir * kick * 6.0;
    targetScaleX = 1.045 + kick * 0.045 - readyBreath * 0.5;
    targetScaleY = 0.955 - kick * 0.038 + readyBreath;
    targetBob = 0;
  } else {
    // 待機呼吸＋偶爾左右張望（idle 或無專屬動作之工作暫停）
    state.workPhase += dt * state.cadenceJitter;
    if (state.workPhase > 10000) state.workPhase %= TWO_PI;
    const w = state.workPhase;
    const breathe = Math.sin(w * 2.4) * 0.02;
    targetScaleY = 1 + breathe;
    targetScaleX = 1 - breathe * 0.55;
    targetBob = 0;

    if (state.lookAroundHoldMs > 0) {
      state.lookAroundHoldMs -= clampedDelta;
      visualFlipDir = state.lookAroundDir;
      targetAngle = state.lookAroundDir * 2.1;
      if (state.lookAroundHoldMs <= 0) {
        state.lookAroundHoldMs = 0;
        const hash = Math.floor(w * 1000) & 0x7fff;
        state.lookAroundTimerMs = 2600 + ((hash * 31) % 2400);
      }
    } else {
      state.lookAroundTimerMs -= clampedDelta;
      targetAngle = Math.sin(w * 1.1) * 0.65;
      if (state.lookAroundTimerMs <= 0) {
        state.lookAroundDir = facingDir === 1 ? -1 : 1;
        const hash = Math.floor(w * 1000) & 0x7fff;
        state.lookAroundHoldMs = 680 + ((hash * 17) % 420);
      }
    }
  }

  // 指數平滑阻尼：在步行／工作／逃跑／迎擊切換時無瞬間跳變
  const blend = 1 - Math.exp(-dt * 18);
  state.smoothAngle += (targetAngle - state.smoothAngle) * blend;
  state.smoothBob += (targetBob - state.smoothBob) * blend;
  state.smoothScaleX += (targetScaleX - state.smoothScaleX) * blend;
  state.smoothScaleY += (targetScaleY - state.smoothScaleY) * blend;

  const clampedBob =
    state.smoothBob < 0
      ? 0
      : state.smoothBob > MAX_GROUNDED_BOB_PX
        ? MAX_GROUNDED_BOB_PX
        : state.smoothBob;

  sprite.setFlipX(visualFlipDir < 0);
  sprite.y = floorY - clampedBob;
  sprite.setAngle(state.smoothAngle);
  sprite.setScale(baseScaleX * state.smoothScaleX, baseScaleY * state.smoothScaleY);

  shadow.setPosition(sprite.x, floorY + 1);
  shadow.setScale(baseShadowScale * (1 - clampedBob * 0.03));
}
