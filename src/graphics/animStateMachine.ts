/**
 * 全角色程式化骨骼式動作狀態機（零配置熱迴圈）：
 * - 支援 8 種動作狀態：idle / walk / attack (melee & ranged) / block / hurt / special_charge / special_release / death
 * - 單張精靈以腳底錨點 (0.5, 1) 進行形態變化步行：重心前後轉移、左右腳交替感、身體前傾慣性、腳底貼地零跳動
 * - 支援載具（履帶／車輪貼地滾動滑行）與飛行單位平順滑翔
 * - 重量感分級：giant（巨機／怪獸）、hero（英雄／反派）、light（小單位／載具）
 * - 嚴格優先級與狀態轉換規則：death 最高優先不可打斷；hurt 可打斷 walk/idle 但不可打斷 special_release
 */

export type AnimState =
  | 'idle'
  | 'walk'
  | 'attack'
  | 'block'
  | 'hurt'
  | 'special_charge'
  | 'special_release'
  | 'death';

export type AttackStyle = 'melee' | 'ranged';
export type WeightClass = 'giant' | 'hero' | 'light';
export type LocomotionMode = 'biped' | 'ground_vehicle' | 'air_vehicle';
export type AnimQualityTier = 'high' | 'medium' | 'low';
export type AnimTintMode = 'none' | 'hit_white' | 'block_cyan';

export interface WeightProfile {
  readonly walkFreq: number;
  readonly idleBreatheFreq: number;
  readonly idleBreatheAmp: number;
  readonly walkLiftPx: number;
  readonly walkSinkPx: number;
  readonly walkForwardLeanDeg: number;
  readonly walkStridePushPx: number;
  readonly walkSquashAmp: number;
  readonly meleeDurationMs: number;
  readonly rangedDurationMs: number;
  readonly meleeWindupX: number;
  readonly meleeLungeX: number;
  readonly meleeWindupDeg: number;
  readonly meleeSwingDeg: number;
  readonly rangedRecoilX: number;
  readonly rangedRecoilDeg: number;
  readonly blockDurationMs: number;
  readonly blockPushX: number;
  readonly blockBraceDeg: number;
  readonly hurtDurationMs: number;
  readonly hurtKnockX: number;
  readonly hurtBackDeg: number;
  readonly specialReleaseDurationMs: number;
  readonly specialLungeX: number;
  readonly deathDurationMs: number;
  readonly deathSinkPx: number;
  readonly deathFallDeg: number;
  readonly triggersCameraThud: boolean;
}

export const WEIGHT_PROFILES: Readonly<Record<WeightClass, WeightProfile>> = {
  giant: {
    walkFreq: 4.0,
    idleBreatheFreq: 1.5,
    idleBreatheAmp: 0.022,
    walkLiftPx: 0,
    walkSinkPx: 0,
    walkForwardLeanDeg: 5.5,
    walkStridePushPx: 4.4,
    walkSquashAmp: 0.078,
    meleeDurationMs: 540,
    rangedDurationMs: 340,
    meleeWindupX: 12,
    meleeLungeX: 24,
    meleeWindupDeg: 11,
    meleeSwingDeg: 16,
    rangedRecoilX: 10,
    rangedRecoilDeg: 6.5,
    blockDurationMs: 340,
    blockPushX: 6.5,
    blockBraceDeg: 5.5,
    hurtDurationMs: 360,
    hurtKnockX: 10,
    hurtBackDeg: 11.5,
    specialReleaseDurationMs: 480,
    specialLungeX: 26,
    deathDurationMs: 860,
    deathSinkPx: 26,
    deathFallDeg: 84,
    triggersCameraThud: true,
  },
  hero: {
    walkFreq: 8.4,
    idleBreatheFreq: 2.4,
    idleBreatheAmp: 0.024,
    walkLiftPx: 0,
    walkSinkPx: 0,
    walkForwardLeanDeg: 7.0,
    walkStridePushPx: 3.6,
    walkSquashAmp: 0.055,
    meleeDurationMs: 340,
    rangedDurationMs: 225,
    meleeWindupX: 9,
    meleeLungeX: 19,
    meleeWindupDeg: 13,
    meleeSwingDeg: 18,
    rangedRecoilX: 6.5,
    rangedRecoilDeg: 4.8,
    blockDurationMs: 260,
    blockPushX: 5.0,
    blockBraceDeg: 6.5,
    hurtDurationMs: 270,
    hurtKnockX: 9,
    hurtBackDeg: 14,
    specialReleaseDurationMs: 360,
    specialLungeX: 22,
    deathDurationMs: 620,
    deathSinkPx: 16,
    deathFallDeg: 86,
    triggersCameraThud: false,
  },
  light: {
    walkFreq: 11.2,
    idleBreatheFreq: 3.1,
    idleBreatheAmp: 0.02,
    walkLiftPx: 0,
    walkSinkPx: 0,
    walkForwardLeanDeg: 6.8,
    walkStridePushPx: 2.8,
    walkSquashAmp: 0.044,
    meleeDurationMs: 260,
    rangedDurationMs: 185,
    meleeWindupX: 6,
    meleeLungeX: 14,
    meleeWindupDeg: 11,
    meleeSwingDeg: 15,
    rangedRecoilX: 5.0,
    rangedRecoilDeg: 4.2,
    blockDurationMs: 210,
    blockPushX: 4.0,
    blockBraceDeg: 5.5,
    hurtDurationMs: 230,
    hurtKnockX: 8,
    hurtBackDeg: 15,
    specialReleaseDurationMs: 300,
    specialLungeX: 16,
    deathDurationMs: 520,
    deathSinkPx: 12,
    deathFallDeg: 88,
    triggersCameraThud: false,
  },
};

export interface AnimMachineState {
  state: AnimState;
  weightClass: WeightClass;
  locomotionMode: LocomotionMode;
  attackStyle: AttackStyle;
  actionDir: 1 | -1;
  stateElapsedMs: number;
  stateDurationMs: number;
  stepCount: number;
  idleClock: number;
  deathDone: boolean;
  blockFlashMs: number;
  offscreenSkipCounter: number;
}

/** 複用輸出結構（呼叫方預配置或使用模組共用暫存，熱迴圈零 new） */
export interface AnimPoseOutput {
  offsetX: number;
  offsetY: number;
  scaleMultX: number;
  scaleMultY: number;
  angleDeg: number;
  alpha: number;
  shadowOffsetX: number;
  shadowScaleMult: number;
  shadowScaleMultX: number;
  shadowAlpha: number;
  tintMode: AnimTintMode;
  footstepImpact: boolean;
}

const STATE_PRIORITY: Readonly<Record<AnimState, number>> = {
  idle: 0,
  walk: 10,
  attack: 40,
  block: 45,
  hurt: 50,
  special_charge: 60,
  special_release: 80,
  death: 100,
};

export function createAnimMachineState(
  weightClass: WeightClass,
  phaseOffset = 0,
  locomotionMode: LocomotionMode = 'biped'
): AnimMachineState {
  return {
    state: 'idle',
    weightClass,
    locomotionMode,
    attackStyle: 'ranged',
    actionDir: 1,
    stateElapsedMs: 0,
    stateDurationMs: 0,
    stepCount: Math.floor(phaseOffset / Math.PI),
    idleClock: phaseOffset,
    deathDone: false,
    blockFlashMs: 0,
    offscreenSkipCounter: 0,
  };
}

export function createAnimPoseOutput(): AnimPoseOutput {
  return {
    offsetX: 0,
    offsetY: 0,
    scaleMultX: 1,
    scaleMultY: 1,
    angleDeg: 0,
    alpha: 1,
    shadowOffsetX: 0,
    shadowScaleMult: 1,
    shadowScaleMultX: 1,
    shadowAlpha: 1,
    tintMode: 'none',
    footstepImpact: false,
  };
}

export function canTransitionAnimState(
  current: AnimState,
  next: AnimState
): boolean {
  // death 最高優先，永不可打斷
  if (current === 'death') return false;
  if (next === 'death') return true;
  // special_release 不可被 hurt / block / attack / walk / idle 打斷
  if (current === 'special_release') return false;
  // special_charge 可轉入 special_release（不可被一般移動或輕擊打斷）
  if (current === 'special_charge') {
    return next === 'special_release';
  }
  // hurt 可打斷 idle / walk / block（但不會打斷 special_release / death）
  if (next === 'hurt') {
    return current === 'idle' || current === 'walk' || current === 'block' || current === 'hurt';
  }
  // block 可打斷 idle / walk / block
  if (next === 'block') {
    return current === 'idle' || current === 'walk' || current === 'block';
  }
  // attack 可打斷 idle / walk / block（移動中觸發 attack 會即時停步揮擊）
  if (next === 'attack') {
    return current === 'idle' || current === 'walk' || current === 'block';
  }
  return STATE_PRIORITY[next] >= STATE_PRIORITY[current];
}

export function enterAnimAttack(
  machine: AnimMachineState,
  dir: number,
  style: AttackStyle
): boolean {
  if (!canTransitionAnimState(machine.state, 'attack')) return false;
  const profile = WEIGHT_PROFILES[machine.weightClass];
  machine.state = 'attack';
  machine.attackStyle = style;
  machine.actionDir = dir >= 0 ? 1 : -1;
  machine.stateElapsedMs = 0;
  machine.stateDurationMs =
    style === 'melee' ? profile.meleeDurationMs : profile.rangedDurationMs;
  return true;
}

export function enterAnimBlock(
  machine: AnimMachineState,
  knockbackDir: number
): boolean {
  if (!canTransitionAnimState(machine.state, 'block')) return false;
  const profile = WEIGHT_PROFILES[machine.weightClass];
  machine.state = 'block';
  machine.actionDir = knockbackDir >= 0 ? 1 : -1;
  machine.stateElapsedMs = 0;
  machine.stateDurationMs = profile.blockDurationMs;
  machine.blockFlashMs = 135;
  return true;
}

export function enterAnimHurt(
  machine: AnimMachineState,
  knockbackDir: number
): boolean {
  if (!canTransitionAnimState(machine.state, 'hurt')) return false;
  const profile = WEIGHT_PROFILES[machine.weightClass];
  machine.state = 'hurt';
  machine.actionDir = knockbackDir >= 0 ? 1 : -1;
  machine.stateElapsedMs = 0;
  machine.stateDurationMs = profile.hurtDurationMs;
  return true;
}

export function enterAnimSpecialCharge(
  machine: AnimMachineState,
  durationMs: number,
  facingDir: number
): boolean {
  if (machine.state === 'death' || machine.state === 'special_release') return false;
  if (machine.state === 'special_charge') return false;
  machine.state = 'special_charge';
  machine.actionDir = facingDir >= 0 ? 1 : -1;
  machine.stateElapsedMs = 0;
  machine.stateDurationMs = Math.max(120, durationMs);
  return true;
}

export function enterAnimSpecialRelease(
  machine: AnimMachineState,
  facingDir: number
): boolean {
  if (machine.state === 'death') return false;
  const profile = WEIGHT_PROFILES[machine.weightClass];
  machine.state = 'special_release';
  machine.actionDir = facingDir >= 0 ? 1 : -1;
  machine.stateElapsedMs = 0;
  machine.stateDurationMs = profile.specialReleaseDurationMs;
  return true;
}

export function enterAnimDeath(
  machine: AnimMachineState,
  knockbackDir: number
): boolean {
  if (machine.state === 'death') return false;
  const profile = WEIGHT_PROFILES[machine.weightClass];
  machine.state = 'death';
  machine.actionDir = knockbackDir >= 0 ? 1 : -1;
  machine.stateElapsedMs = 0;
  machine.stateDurationMs = profile.deathDurationMs;
  machine.deathDone = false;
  machine.blockFlashMs = 0;
  return true;
}

/** 簡易平滑曲線工具（無配置） */
function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeInQuad(t: number): number {
  return t * t;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * 推進動作狀態機並計算該幀骨骼式變形姿態，直接寫入 out（零配置）。
 */
export function evaluateAnimStateMachine(
  machine: AnimMachineState,
  deltaMs: number,
  walkPhase: number,
  walkBlend: number,
  isMoving: boolean,
  facingDir: 1 | -1,
  isFlying: boolean,
  isStationary: boolean,
  qualityTier: AnimQualityTier,
  out: AnimPoseOutput,
  isVehicle = false,
  hasWalkFrames = false,
  hasActionFrames = false
): void {
  const profile = WEIGHT_PROFILES[machine.weightClass];
  const dt = (deltaMs > 50 ? 50 : deltaMs) * 0.001;
  machine.idleClock += dt;

  if (machine.blockFlashMs > 0) {
    machine.blockFlashMs = machine.blockFlashMs > deltaMs ? machine.blockFlashMs - deltaMs : 0;
  }

  out.offsetX = 0;
  out.offsetY = 0;
  out.scaleMultX = 1;
  out.scaleMultY = 1;
  out.angleDeg = 0;
  out.alpha = 1;
  out.shadowOffsetX = 0;
  out.shadowScaleMult = 1;
  out.shadowScaleMultX = 1;
  out.shadowAlpha = 1;
  out.tintMode = 'none';
  out.footstepImpact = false;

  // 1. 推進一次性狀態計時並處理自然回返
  if (machine.state === 'death') {
    machine.stateElapsedMs += deltaMs;
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;

    if (t < 0.22) {
      // 致命一擊瞬間後仰白閃（腳底貼地，不垂直跳起）
      const u = t / 0.22;
      const hitEase = easeOutCubic(u);
      out.offsetX = dir * (profile.hurtKnockX * 0.85) * hitEase;
      out.offsetY = 0;
      out.angleDeg = dir * 16 * hitEase;
      out.scaleMultX = 1 - 0.08 * hitEase;
      out.scaleMultY = 1 + 0.06 * hitEase;
      out.tintMode = u < 0.7 ? 'hit_white' : 'none';
      out.alpha = 1;
      out.shadowOffsetX = out.offsetX * 0.5;
      out.shadowScaleMult = 1;
      out.shadowAlpha = 1;
    } else if (t < 0.72) {
      // 重力加速倒下旋轉＋下沉
      const u = (t - 0.22) / 0.5;
      const fall = easeInQuad(u);
      out.offsetX = dir * (profile.hurtKnockX * 0.85 + fall * (machine.weightClass === 'giant' ? 18 : 11));
      out.offsetY = -profile.deathSinkPx * fall;
      out.angleDeg = dir * (16 + (profile.deathFallDeg - 16) * fall);
      out.scaleMultX = 0.92 + 0.16 * fall;
      out.scaleMultY = 1.06 - 0.22 * fall;
      out.alpha = 1 - 0.15 * fall;
      out.shadowOffsetX = out.offsetX * 0.6;
      out.shadowScaleMult = 1 + 0.28 * fall;
      out.shadowAlpha = 1 - 0.35 * fall;
    } else {
      // 倒地後平滑淡出（唔會瞬間消失）
      const u = (t - 0.72) / 0.28;
      const fade = easeOutCubic(u);
      out.offsetX = dir * (profile.hurtKnockX * 0.85 + (machine.weightClass === 'giant' ? 18 : 11));
      out.offsetY = -profile.deathSinkPx;
      out.angleDeg = dir * profile.deathFallDeg;
      out.scaleMultX = 1.08;
      out.scaleMultY = 0.84;
      out.alpha = Math.max(0, 0.85 * (1 - fade));
      out.shadowOffsetX = out.offsetX * 0.6;
      out.shadowScaleMult = 1.28;
      out.shadowAlpha = Math.max(0, 0.65 * (1 - fade));
    }

    if (t >= 1) {
      machine.deathDone = true;
    }
    return;
  }

  if (
    machine.state === 'attack' ||
    machine.state === 'block' ||
    machine.state === 'hurt' ||
    machine.state === 'special_charge' ||
    machine.state === 'special_release'
  ) {
    machine.stateElapsedMs += deltaMs;
    if (machine.stateDurationMs > 0 && machine.stateElapsedMs >= machine.stateDurationMs) {
      machine.state = isMoving && !isStationary ? 'walk' : 'idle';
      machine.stateElapsedMs = 0;
      machine.stateDurationMs = 0;
    }
  } else {
    machine.state = isMoving && !isStationary ? 'walk' : 'idle';
  }

  // 2. 依當前狀態計算骨骼式變形（所有地面動作嚴格 offsetY = 0 腳底貼地，分段完全連續無跳變）
  if (machine.state === 'special_release') {
    if (hasActionFrames) {
      // 有真動作幀單位取消打斜向前衝嘅程式化 lunge/tilt，由實圖必殺幀承擔表現
      return;
    }
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    if (t < 0.28) {
      // 貼地爆發前衝
      const u = easeOutCubic(t / 0.28);
      out.offsetX = isStationary ? 0 : dir * profile.specialLungeX * u;
      out.offsetY = 0;
      out.angleDeg = isStationary ? 0 : dir * 13.5 * u;
      out.scaleMultX = 1 + 0.12 * u;
      out.scaleMultY = 1 + 0.08 * u;
    } else {
      // 威勢平滑收招
      const rem = 1 - smoothstep((t - 0.28) / 0.72);
      out.offsetX = isStationary ? 0 : dir * profile.specialLungeX * rem;
      out.offsetY = 0;
      out.angleDeg = isStationary ? 0 : dir * 13.5 * rem;
      out.scaleMultX = 1 + 0.12 * rem;
      out.scaleMultY = 1 + 0.08 * rem;
    }
    out.shadowOffsetX = out.offsetX * 0.55;
    out.shadowScaleMult = 1 + 0.05 * Math.abs(out.offsetX) / Math.max(1, profile.specialLungeX);
    return;
  }

  if (machine.state === 'special_charge') {
    const progress = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    const tremble =
      qualityTier === 'low' ? 0 : Math.sin(machine.stateElapsedMs * 0.075) * (1.0 + progress * 1.2);
    if (hasActionFrames) {
      out.offsetX = tremble;
      out.shadowOffsetX = tremble * 0.45;
      return;
    }
    const crouch = smoothstep(progress);
    out.offsetX = (isStationary ? 0 : -dir * 3.5 * crouch) + tremble;
    out.offsetY = 0;
    out.angleDeg = isStationary ? 0 : -dir * (4.0 + 4.5 * crouch);
    // 以垂直壓縮＋橫向擴張呈現深蹲蓄勢，腳底始終緊貼地面
    out.scaleMultX = 1 + (0.07 + 0.07 * crouch);
    out.scaleMultY = 1 - (0.07 + 0.08 * crouch);
    out.shadowOffsetX = out.offsetX * 0.45;
    out.shadowScaleMult = 1 + 0.12 * crouch;
    return;
  }

  if (machine.state === 'hurt') {
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    if (hasActionFrames) {
      out.tintMode = t < 0.42 ? 'hit_white' : 'none';
      return;
    }
    const dir = machine.actionDir;
    if (t < 0.28) {
      const u = easeOutCubic(t / 0.28);
      out.offsetX = isStationary ? 0 : dir * profile.hurtKnockX * u;
      out.offsetY = 0;
      out.angleDeg = isStationary ? 0 : dir * profile.hurtBackDeg * u;
      out.scaleMultX = 1 - 0.08 * u;
      out.scaleMultY = 1 + 0.06 * u;
      out.tintMode = 'hit_white';
    } else {
      const rem = 1 - smoothstep((t - 0.28) / 0.72);
      const jitter = qualityTier === 'low' ? 0 : Math.sin(machine.stateElapsedMs * 0.085) * 1.8 * rem;
      out.offsetX = (isStationary ? 0 : dir * profile.hurtKnockX * rem) + jitter;
      out.offsetY = 0;
      out.angleDeg = isStationary ? 0 : dir * profile.hurtBackDeg * rem;
      out.scaleMultX = 1 - 0.08 * rem;
      out.scaleMultY = 1 + 0.06 * rem;
      out.tintMode = t < 0.42 ? 'hit_white' : 'none';
    }
    out.shadowOffsetX = out.offsetX * 0.5;
    out.shadowScaleMult = 1;
    return;
  }

  if (machine.state === 'block') {
    if (hasActionFrames) {
      out.tintMode = machine.blockFlashMs > 0 ? 'block_cyan' : 'none';
      return;
    }
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    let guardFactor: number;
    if (t < 0.22) {
      guardFactor = smoothstep(t / 0.22);
    } else if (t < 0.68) {
      guardFactor = 1;
    } else {
      guardFactor = 1 - smoothstep((t - 0.68) / 0.32);
    }
    out.offsetX = isStationary ? 0 : dir * profile.blockPushX * guardFactor;
    out.offsetY = 0;
    out.angleDeg = isStationary ? 0 : dir * profile.blockBraceDeg * guardFactor;
    // 防禦下蹲穩姿：腳底貼地壓縮加寬
    out.scaleMultX = 1 + 0.06 * guardFactor;
    out.scaleMultY = 1 - 0.11 * guardFactor;
    out.shadowOffsetX = out.offsetX * 0.5;
    out.shadowScaleMult = 1 + 0.09 * guardFactor;
    out.tintMode = machine.blockFlashMs > 0 ? 'block_cyan' : 'none';
    return;
  }

  if (machine.state === 'attack') {
    if (hasActionFrames) {
      // 有真動作幀單位取消打斜向前撞嘅程式化 attack tilt/lunge，保留原位實圖揮擊幀
      return;
    }
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;

    if (machine.attackStyle === 'melee') {
      // 近戰連貫 3 段（全段 C1 連續、腳底貼地無離地跳躍）：
      // 蓄勢後拉 (0..0.28) → 爆發前衝揮擊 (0.28..0.56) → 收招回穩 (0.56..1.0)
      if (t < 0.28) {
        const u = smoothstep(t / 0.28);
        out.offsetX = isStationary ? 0 : -dir * profile.meleeWindupX * u;
        out.offsetY = 0;
        out.angleDeg = isStationary ? 0 : -dir * profile.meleeWindupDeg * u;
        out.scaleMultX = 1 + 0.09 * u;
        out.scaleMultY = 1 - 0.11 * u;
      } else if (t < 0.56) {
        const u = easeOutCubic((t - 0.28) / 0.28);
        const startX = -dir * profile.meleeWindupX;
        const endX = dir * profile.meleeLungeX;
        out.offsetX = isStationary ? 0 : startX + (endX - startX) * u;
        out.offsetY = 0;
        const startDeg = -dir * profile.meleeWindupDeg;
        const endDeg = dir * profile.meleeSwingDeg;
        out.angleDeg = isStationary ? 0 : startDeg + (endDeg - startDeg) * u;
        out.scaleMultX = 1.09 - 0.15 * u;
        out.scaleMultY = 0.89 + 0.19 * u;
      } else {
        const rem = 1 - smoothstep((t - 0.56) / 0.44);
        out.offsetX = isStationary ? 0 : dir * profile.meleeLungeX * rem;
        out.offsetY = 0;
        out.angleDeg = isStationary ? 0 : dir * profile.meleeSwingDeg * rem;
        out.scaleMultX = 1 - 0.06 * rem;
        out.scaleMultY = 1 + 0.08 * rem;
      }
      out.shadowOffsetX = out.offsetX * 0.55;
      out.shadowScaleMult = 1 + 0.06 * (1 - out.scaleMultY);
      return;
    }

    // 遠程射擊後座（全段連續、腳底貼地）：瞬間後退壓低穩姿 → 平滑歸位
    if (t < 0.18) {
      const u = easeOutCubic(t / 0.18);
      out.offsetX = isStationary ? 0 : -dir * profile.rangedRecoilX * u;
      out.offsetY = 0;
      out.angleDeg = isStationary ? 0 : -dir * profile.rangedRecoilDeg * u;
      out.scaleMultX = 1 + 0.05 * u;
      out.scaleMultY = 1 - 0.05 * u;
    } else {
      const rem = 1 - smoothstep((t - 0.18) / 0.82);
      out.offsetX = isStationary ? 0 : -dir * profile.rangedRecoilX * rem;
      out.offsetY = 0;
      out.angleDeg = isStationary ? 0 : -dir * profile.rangedRecoilDeg * rem;
      out.scaleMultX = 1 + 0.05 * rem;
      out.scaleMultY = 1 - 0.05 * rem;
    }
    out.shadowOffsetX = out.offsetX * 0.5;
    out.shadowScaleMult = 1 + 0.04 * (1 - out.scaleMultY);
    return;
  }

  // 3. 持續狀態：walk / idle
  if (isStationary) {
    return;
  }

  // 3A. 飛行載具／飛行單位：穩定懸浮前傾＋微推進脈衝，嚴格取消垂直 bob／上下跳動
  if (isFlying || machine.locomotionMode === 'air_vehicle') {
    const isAirVehicle = machine.locomotionMode === 'air_vehicle';
    const baseBank = isAirVehicle ? 2.4 + 4.4 * walkBlend : 2.0 + 3.4 * walkBlend;
    const trim =
      qualityTier === 'low' ? 0 : Math.sin(walkPhase * 0.55) * (isAirVehicle ? 0.85 : 0.6);
    const thrustSurge =
      walkBlend > 0.01
        ? facingDir *
          (1.35 * walkBlend +
            (qualityTier === 'low' ? 0 : Math.sin(walkPhase * 0.9) * 0.95 * walkBlend))
        : 0;
    const pulse = qualityTier === 'low' ? 0 : Math.sin(walkPhase * 1.6) * 0.012;
    out.offsetX = thrustSurge;
    out.offsetY = 0;
    out.angleDeg = facingDir * baseBank + trim;
    out.scaleMultX = 1 + 0.022 * walkBlend + pulse;
    // 飛行英雄保持垂直等高（scaleMultY = 1），嚴禁上下彈跳
    out.scaleMultY = isAirVehicle ? 1 - 0.016 * walkBlend - pulse * 0.65 : 1;
    out.shadowOffsetX = -facingDir * 2.8 * walkBlend;
    out.shadowScaleMult = 0.86;
    out.shadowScaleMultX = 1.05 + 0.04 * walkBlend;
    return;
  }

  // 3B. 地面載具（重戰車／突擊跑車／裝甲列車潛艦）：履帶與車輪貼地滾動滑行、零垂直彈跳
  if (machine.locomotionMode === 'ground_vehicle' || isVehicle) {
    const curRollStep = Math.floor(walkPhase / (Math.PI * 1.6));
    if (walkBlend > 0.35 && curRollStep !== machine.stepCount) {
      machine.stepCount = curRollStep;
      out.footstepImpact = true;
    }

    const treadVib = qualityTier === 'low' ? 0 : Math.sin(walkPhase * 3.0);
    const treadRipple = qualityTier === 'low' ? 0 : 0.5 + 0.5 * Math.cos(walkPhase * 6.0);
    const idleEngine =
      qualityTier === 'low' ? 0 : Math.sin(machine.idleClock * 16.0) * 0.005 * (1 - walkBlend);

    out.offsetX = facingDir * (1.2 + 0.5 * treadVib) * walkBlend;
    out.offsetY = 0;
    // 推進微前傾＋懸吊微幅俯仰，永不向後紙牌搖晃
    out.angleDeg = facingDir * (1.2 + 0.45 * treadVib) * walkBlend;
    out.scaleMultY = 1 - 0.015 * treadRipple * walkBlend + idleEngine;
    out.scaleMultX = 1 + (0.012 * treadRipple + 0.01) * walkBlend - idleEngine * 0.5;
    out.shadowOffsetX = out.offsetX * 0.6;
    out.shadowScaleMult = 1 + 0.025 * walkBlend;
    out.shadowScaleMultX = 1.04 + 0.04 * walkBlend;
    return;
  }

  // 3C. 雙足步行（巨機／怪獸／英雄／反派／步兵）：落腳瞬間偵測（每半週期 PI 踏地一次，保留巨機落腳塵土與震屏）
  const curStep = Math.floor(walkPhase / Math.PI);
  if (walkBlend > 0.35 && curStep !== machine.stepCount) {
    machine.stepCount = curStep;
    out.footstepImpact = true;
  }

  // 形態變化步行（Azito 3 風格）：
  // 嚴格腳底貼地 (out.offsetY = 0)，以重心前後轉移、左右腳交替輪廓變化、
  // 踏地壓縮→蹬地伸展、前傾慣性與陰影位移伸縮呈現厚實步行感，徹底消除上下跳動與紙牌搖擺
  let walkOffsetX = 0;
  let walkAngle = 0;
  let walkScaleX = 0;
  let walkScaleY = 0;
  let walkShadowOffsetX = 0;
  let walkShadowScale = 0;
  let walkShadowScaleMultX = 1;

  if (walkBlend > 0.01 && !hasWalkFrames) {
    const strideSin = Math.sin(walkPhase); // 左右腳平滑交替 (+1 / -1)
    const plantWave = 0.5 + 0.5 * Math.cos(walkPhase * 2); // 0..1，落腳瞬間達 1
    const plantHeavy = plantWave * plantWave; // 沉重著地壓縮曲線（C1 連續）
    const driveWave = 1 - plantWave; // 蹬地推進伸展曲線
    const stridePush = 0.5 + 0.5 * Math.sin(walkPhase * 2 - Math.PI * 0.35);

    if (machine.weightClass === 'giant') {
      // 巨機／巨大怪獸（無幀 fallback）：腳底貼地，透過微幅重心沉降→蹬地舒展呈現重量感
      walkScaleY = -profile.walkSquashAmp * plantHeavy + profile.walkSquashAmp * 0.46 * driveWave;
      const shoulderShift = qualityTier === 'low' ? 0 : strideSin * 0.032;
      walkScaleX =
        profile.walkSquashAmp * 0.76 * plantHeavy -
        profile.walkSquashAmp * 0.3 * driveWave +
        shoulderShift;
    } else {
      // 英雄／雙足步兵（無幀 fallback）：嚴格貼地且取消垂直伸縮（walkScaleY = 0），
      // 以水平步伐脈衝＋前傾＋scaleX 交替呈現行進感，徹底消除「upup 向前」上下跳動
      walkScaleY = 0;
      const strideScaleAlt = qualityTier === 'low' ? 0 : strideSin * 0.042;
      walkScaleX = strideScaleAlt + profile.walkSquashAmp * 0.32 * plantHeavy;
    }

    // 重心隨步伐前後轉移（始終朝行進方向推進）
    walkOffsetX = facingDir * profile.walkStridePushPx * (0.25 + 0.75 * stridePush);

    // 身體前傾慣性＋左右步態韻律（始終為正向面對方向，絕不向後搖晃）
    walkAngle =
      facingDir *
      profile.walkForwardLeanDeg *
      (0.72 + 0.28 * driveWave + (machine.weightClass === 'giant' ? 0.14 * strideSin : 0.08 * strideSin));

    // 陰影隨左右腳交替與踏地重量感微調位置、大小與橫向伸縮
    const footSpread = machine.weightClass === 'giant' ? 4.5 : 2.4;
    walkShadowOffsetX =
      walkOffsetX * 0.45 + (qualityTier === 'low' ? 0 : strideSin * footSpread);
    walkShadowScale = (machine.weightClass === 'giant' ? 0.075 : 0.045) * plantHeavy;
    walkShadowScaleMultX =
      qualityTier === 'low'
        ? 1
        : 1 + (0.08 * (strideSin < 0 ? -strideSin : strideSin) - 0.03);
  }

  // 待機呼吸＋微重心（英雄雙足取消垂直伸縮，僅保留微弱水平重心；低畫質自動略過）
  const idleWeight = 1 - walkBlend;
  let idleOffsetX = 0;
  let idleAngle = 0;
  let idleScaleX = 0;
  let idleScaleY = 0;

  if (idleWeight > 0.01 && qualityTier !== 'low') {
    const breathe = Math.sin(machine.idleClock * profile.idleBreatheFreq * Math.PI);
    const weightShift = Math.sin(machine.idleClock * profile.idleBreatheFreq * Math.PI * 0.5);
    if (machine.weightClass === 'giant') {
      idleScaleY = breathe * profile.idleBreatheAmp;
      idleScaleX = -breathe * profile.idleBreatheAmp * 0.58;
    } else {
      idleScaleY = 0;
      idleScaleX = breathe * profile.idleBreatheAmp * 0.45;
    }
    idleOffsetX =
      facingDir * (0.4 + 0.4 * weightShift) * (machine.weightClass === 'giant' ? 1.1 : 0.65);
    idleAngle = facingDir * (0.9 + 0.45 * weightShift);
  }

  out.offsetX = walkOffsetX * walkBlend + idleOffsetX * idleWeight;
  out.offsetY = 0;
  out.angleDeg = walkAngle * walkBlend + idleAngle * idleWeight;
  out.scaleMultX = 1 + walkScaleX * walkBlend + idleScaleX * idleWeight;
  out.scaleMultY = 1 + walkScaleY * walkBlend + idleScaleY * idleWeight;
  out.shadowOffsetX = walkShadowOffsetX * walkBlend + idleOffsetX * 0.4 * idleWeight;
  out.shadowScaleMult = 1 + walkShadowScale * walkBlend;
  out.shadowScaleMultX = 1 + (walkShadowScaleMultX - 1) * walkBlend;
}
