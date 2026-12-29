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
  /** 平滑阻尼後之垂直抬升（px，嚴格貼地為 0） */
  smoothBob: number;
  /** 平滑阻尼後之水平縮放倍率（相對 baseScaleX） */
  smoothScaleX: number;
  /** 平滑阻尼後之垂直縮放倍率（相對 baseScaleY） */
  smoothScaleY: number;
  /** 平滑阻尼後之陰影水平偏移（模擬左右腳重心交替） */
  smoothShadowOffsetX: number;
  /** 平滑轉身狀態（避免即時鏡像翻面） */
  currentFlipX: boolean;
  desiredFlipX: boolean;
  turnTimerMs: number;
  turnFlipped: boolean;
  turnScaleX: number;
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
    smoothShadowOffsetX: 0,
    currentFlipX: false,
    desiredFlipX: false,
    turnTimerMs: 0,
    turnFlipped: true,
    turnScaleX: 1,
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
  fullVisuals: boolean,
  footOffsetY = 0
): void {
  const spriteFloorY = floorY + footOffsetY;
  // 低畫質降級路徑：跳過所有三角函數與擠壓／傾斜微動態，維持腳底貼地與方向翻轉
  if (!fullVisuals) {
    sprite.setFlipX(facingDir < 0);
    sprite.y = spriteFloorY;
    shadow.setPosition(sprite.x, floorY + 1);
    if (!state.lowQualitySettled) {
      sprite.setScale(baseScaleX, baseScaleY);
      sprite.setAngle(0);
      shadow.setScale(baseShadowScale);
      state.smoothAngle = 0;
      state.smoothBob = 0;
      state.smoothScaleX = 1;
      state.smoothScaleY = 1;
      state.smoothShadowOffsetX = 0;
      state.turnTimerMs = 0;
      state.turnFlipped = true;
      state.turnScaleX = 1;
      state.currentFlipX = facingDir < 0;
      state.desiredFlipX = facingDir < 0;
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
  let targetScaleX = 1;
  let targetScaleY = 1;
  let targetShadowOffsetX = 0;
  let visualFlipDir: 1 | -1 = facingDir;

  if (mode === 'walk') {
    state.lookAroundHoldMs = 0;
    const spd = effectiveSpeed > 0 ? effectiveSpeed : 28;
    if (isSoldier) {
      // 士兵行軍：腳底貼地，節奏明快、微幅前傾與輕量重心壓縮（不壓過真步行幀）
      state.stridePhase += dt * spd * 0.24 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const strideSin = Math.sin(p);
      const plantWave = 0.5 + 0.5 * Math.cos(p * 2);
      const plantHeavy = plantWave * plantWave;
      targetScaleY = 1 - 0.022 * plantHeavy + 0.011 * (1 - plantWave);
      targetScaleX = 1 + 0.016 * plantHeavy - 0.007 * (1 - plantWave) + strideSin * 0.009;
      // 始終朝行進方向微前傾（絕不向後搖擺）
      targetAngle = facingDir * (1.1 + 0.42 * (1 - plantWave) + 0.18 * strideSin);
      targetShadowOffsetX = strideSin * 1.4;
    } else if (workStyle === 'carry_crate') {
      // 倉庫搬箱步行：腳底貼地、重心沉穩、輕微後仰配重
      state.stridePhase += dt * spd * 0.19 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const strideSin = Math.sin(p);
      const plantWave = 0.5 + 0.5 * Math.cos(p * 2);
      targetScaleY = 0.981 - 0.013 * plantWave;
      targetScaleX = 1.018 + 0.011 * plantWave + strideSin * 0.007;
      targetAngle = -facingDir * (0.9 + 0.22 * plantWave);
      targetShadowOffsetX = strideSin * 1.1;
    } else {
      // 文職／技師自然步行：腳底貼地、輕量前傾與減半擺動，突出真步行幀
      state.stridePhase += dt * spd * 0.21 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const strideSin = Math.sin(p);
      const plantWave = 0.5 + 0.5 * Math.cos(p * 2);
      const plantHeavy = plantWave * plantWave;
      targetScaleY = 1 - 0.018 * plantHeavy + 0.009 * (1 - plantWave);
      targetScaleX = 1 + 0.013 * plantHeavy - 0.006 * (1 - plantWave) + strideSin * 0.011;
      targetAngle = facingDir * (1.2 + 0.48 * (1 - plantWave) + 0.22 * strideSin);
      targetShadowOffsetX = strideSin * 1.4;
    }
  } else if (mode === 'work' && workStyle !== 'idle') {
    state.lookAroundHoldMs = 0;
    state.workPhase += dt * state.cadenceJitter;
    if (state.workPhase > 10000) state.workPhase %= TWO_PI;
    const w = state.workPhase;

    if (workStyle === 'console') {
      // 司令／研究／保安控制台：間歇性打字微震＋輕微前傾檢視螢幕
      const burst = 0.5 + 0.5 * Math.sin(w * 1.45);
      const typing = Math.sin(w * 18.5) * burst;
      targetAngle = facingDir * (1.75 + burst * 0.58) + typing * 0.42;
      targetScaleY = 0.992 + typing * 0.009;
      targetScaleX = 1.006 - typing * 0.006;
    } else if (workStyle === 'hammer_weld') {
      // 工場／動力／格納庫維護：減半幅度蓄力與敲擊回彈（嚴格貼地，兼容真 work 幀）
      const cycle = (w * 2.15) % TWO_PI;
      if (cycle < 2.2) {
        const u = Math.sin((cycle / 2.2) * HALF_PI);
        targetAngle = -facingDir * (1.6 * u);
        targetScaleY = 1 + 0.023 * u;
        targetScaleX = 1 - 0.016 * u;
      } else if (cycle < 3.4) {
        const s = Math.sin(((cycle - 2.2) / 1.2) * Math.PI);
        const vib = Math.sin(w * 34) * 0.35 * s;
        targetAngle = facingDir * (2.6 * s) + vib;
        targetScaleY = 1 - 0.033 * s;
        targetScaleX = 1 + 0.027 * s;
      } else {
        const breathe = Math.sin(w * 2.2) * 0.007;
        targetAngle = facingDir * 0.68;
        targetScaleY = 1 + breathe;
        targetScaleX = 1 - breathe * 0.6;
      }
    } else if (workStyle === 'stir_serve') {
      // 糧庫／保健／保養端送：柔順攪拌與照護擺動節奏（減半幅度）
      const sway = Math.sin(w * 3.4);
      const dip = Math.sin(w * 6.8);
      targetAngle = facingDir * 0.9 + sway * 1.6;
      targetScaleY = 1 + dip * 0.014;
      targetScaleX = 1 - dip * 0.009;
    } else {
      // carry_crate（倉庫崗位）：蹲身抱箱 → 抬舉配重起落（嚴格貼地，減半幅度）
      const heave = Math.sin(w * 2.1);
      if (heave < 0) {
        const q = -heave;
        targetAngle = facingDir * (1.7 * q);
        targetScaleY = 1 - 0.032 * q;
        targetScaleX = 1 + 0.027 * q;
      } else {
        targetAngle = -facingDir * (1.12 * heave);
        targetScaleY = 1 + 0.021 * heave;
        targetScaleX = 1 - 0.014 * heave;
      }
    }
  } else if (mode === 'flee') {
    state.lookAroundHoldMs = 0;
    if (effectiveSpeed > 1) {
      // 入侵文職逃竄：高步頻前傾貼地疾跑（減半上下擺動）
      state.stridePhase += dt * effectiveSpeed * 0.3 * state.cadenceJitter;
      if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
      const p = state.stridePhase;
      const strideSin = Math.sin(p);
      const plantWave = 0.5 + 0.5 * Math.cos(p * 2);
      targetAngle = facingDir * (3.6 + 0.9 * (1 - plantWave) + 0.45 * strideSin);
      targetScaleX = 1 + 0.018 * plantWave + strideSin * 0.016;
      targetScaleY = 0.978 - 0.017 * plantWave + 0.014 * (1 - plantWave);
      targetShadowOffsetX = strideSin * 1.8;
    } else {
      // 逃至死路受困：蹲縮發抖
      state.workPhase += dt * state.cadenceJitter;
      if (state.workPhase > 10000) state.workPhase %= TWO_PI;
      const shiver = Math.sin(state.workPhase * 28);
      const absShiver = shiver < 0 ? -shiver : shiver;
      targetAngle = shiver * 1.5;
      targetScaleY = 0.968;
      targetScaleX = 1.027 + absShiver * 0.01;
    }
  } else if (mode === 'intercept') {
    // 士兵／警衛攔截推進：低重心戰術貼地前傾衝刺（減半上下擺動）
    state.lookAroundHoldMs = 0;
    const spd = effectiveSpeed > 0 ? effectiveSpeed : 40;
    state.stridePhase += dt * spd * 0.27 * state.cadenceJitter;
    if (state.stridePhase > 10000) state.stridePhase %= TWO_PI;
    const p = state.stridePhase;
    const strideSin = Math.sin(p);
    const plantWave = 0.5 + 0.5 * Math.cos(p * 2);
    targetAngle = facingDir * (2.6 + 0.55 * (1 - plantWave) + 0.2 * strideSin);
    targetScaleY = 0.976 - 0.016 * plantWave + 0.011 * (1 - plantWave);
    targetScaleX = 1.02 + 0.011 * plantWave + strideSin * 0.009;
    targetShadowOffsetX = strideSin * 1.6;
  } else if (mode === 'engage_fire') {
    // 士兵／警衛交火架勢：紮馬穩固微前傾＋開火後座力反衝
    state.lookAroundHoldMs = 0;
    state.workPhase += dt * state.cadenceJitter;
    if (state.workPhase > 10000) state.workPhase %= TWO_PI;
    const readyBreath = Math.sin(state.workPhase * 3.8) * 0.006;
    const kick = state.recoilPulse;
    targetAngle = facingDir * 1.8 - facingDir * kick * 3.8;
    targetScaleX = 1.022 + kick * 0.024 - readyBreath * 0.5;
    targetScaleY = 0.978 - kick * 0.02 + readyBreath;
  } else {
    // 待機呼吸＋偶爾左右張望（減半呼吸幅度，兼容真 idle 幀）
    state.workPhase += dt * state.cadenceJitter;
    if (state.workPhase > 10000) state.workPhase %= TWO_PI;
    const w = state.workPhase;
    const breathe = Math.sin(w * 2.4) * 0.01;
    targetScaleY = 1 + breathe;
    targetScaleX = 1 - breathe * 0.55;

    if (state.lookAroundHoldMs > 0) {
      state.lookAroundHoldMs -= clampedDelta;
      visualFlipDir = state.lookAroundDir;
      targetAngle = state.lookAroundDir * 1.0;
      if (state.lookAroundHoldMs <= 0) {
        state.lookAroundHoldMs = 0;
        const hash = Math.floor(w * 1000) & 0x7fff;
        state.lookAroundTimerMs = 2600 + ((hash * 31) % 2400);
      }
    } else {
      state.lookAroundTimerMs -= clampedDelta;
      targetAngle = Math.sin(w * 1.1) * 0.32;
      if (state.lookAroundTimerMs <= 0) {
        state.lookAroundDir = facingDir === 1 ? -1 : 1;
        const hash = Math.floor(w * 1000) & 0x7fff;
        state.lookAroundHoldMs = 680 + ((hash * 17) % 420);
      }
    }
  }

  // 轉身直接切換 flipX，不做水平縮放擠壓變形
  const nextFlipX = visualFlipDir < 0;
  state.desiredFlipX = nextFlipX;
  state.turnTimerMs = 0;
  state.turnFlipped = true;
  state.turnScaleX = 1;
  if (sprite.flipX !== nextFlipX) {
    sprite.setFlipX(nextFlipX);
    state.currentFlipX = nextFlipX;
  }

  // 指數平滑阻尼：在步行／工作／逃跑／迎擊切換時無瞬間跳變
  const blend = 1 - Math.exp(-dt * 18);
  state.smoothAngle += (targetAngle - state.smoothAngle) * blend;
  state.smoothBob = 0;
  state.smoothScaleX += (targetScaleX - state.smoothScaleX) * blend;
  state.smoothScaleY += (targetScaleY - state.smoothScaleY) * blend;
  state.smoothShadowOffsetX += (targetShadowOffsetX - state.smoothShadowOffsetX) * blend;

  sprite.y = spriteFloorY;
  sprite.setAngle(state.smoothAngle);
  sprite.setScale(
    baseScaleX * state.smoothScaleX * state.turnScaleX,
    baseScaleY * state.smoothScaleY
  );

  shadow.setPosition(sprite.x + state.smoothShadowOffsetX, floorY + 1);
  shadow.setScale(baseShadowScale * (1 + Math.max(0, 1 - state.smoothScaleY) * 0.55));
}
