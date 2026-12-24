/**
 * 全角色程式化骨骼式動作狀態機（零配置熱迴圈）：
 * - 支援 8 種動作狀態：idle / walk / attack (melee & ranged) / block / hurt / special_charge / special_release / death
 * - 單張精靈以腳底錨點 (0.5, 1) 進行非等比縮放、旋轉、重心位移與分段蓄勢／爆發曲線變形，無紙牌左右搖晃感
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
    walkFreq: 4.5,
    idleBreatheFreq: 1.55,
    idleBreatheAmp: 0.022,
    walkLiftPx: 4.0,
    walkSinkPx: 3.8,
    walkForwardLeanDeg: 5.2,
    walkStridePushPx: 3.0,
    walkSquashAmp: 0.068,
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
    walkFreq: 9.2,
    idleBreatheFreq: 2.55,
    idleBreatheAmp: 0.024,
    walkLiftPx: 3.8,
    walkSinkPx: 1.9,
    walkForwardLeanDeg: 6.4,
    walkStridePushPx: 2.6,
    walkSquashAmp: 0.05,
    meleeDurationMs: 330,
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
    walkFreq: 12.6,
    idleBreatheFreq: 3.3,
    idleBreatheAmp: 0.02,
    walkLiftPx: 3.2,
    walkSinkPx: 1.1,
    walkForwardLeanDeg: 7.2,
    walkStridePushPx: 2.0,
    walkSquashAmp: 0.04,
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
  shadowScaleMult: number;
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
  phaseOffset = 0
): AnimMachineState {
  return {
    state: 'idle',
    weightClass,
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
    shadowScaleMult: 1,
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
  out: AnimPoseOutput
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
  out.shadowScaleMult = 1;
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
      // 致命一擊瞬間後仰白閃
      const u = t / 0.22;
      const hitEase = easeOutCubic(u);
      out.offsetX = dir * (profile.hurtKnockX * 0.85) * hitEase;
      out.offsetY = 2.5 * Math.sin(u * Math.PI);
      out.angleDeg = dir * 16 * hitEase;
      out.scaleMultX = 1 - 0.1 * hitEase;
      out.scaleMultY = 1 + 0.08 * hitEase;
      out.tintMode = u < 0.7 ? 'hit_white' : 'none';
      out.alpha = 1;
      out.shadowScaleMult = 1;
      out.shadowAlpha = 1;
    } else if (t < 0.72) {
      // 重力加速倒下旋轉＋下沉
      const u = (t - 0.22) / 0.5;
      const fall = easeInQuad(u);
      out.offsetX = dir * (profile.hurtKnockX * 0.85 + fall * (machine.weightClass === 'giant' ? 18 : 11));
      out.offsetY = -profile.deathSinkPx * fall;
      out.angleDeg = dir * (16 + (profile.deathFallDeg - 16) * fall);
      out.scaleMultX = 0.9 + 0.18 * fall;
      out.scaleMultY = 1.08 - 0.24 * fall;
      out.alpha = 1 - 0.15 * fall;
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

  // 2. 依當前狀態計算骨骼式變形
  if (machine.state === 'special_release') {
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    if (t < 0.3) {
      // 爆發前衝
      const u = easeOutCubic(t / 0.3);
      out.offsetX = isStationary ? 0 : dir * profile.specialLungeX * u;
      out.offsetY = isStationary ? 0 : (machine.weightClass === 'giant' ? 6 : 4.5) * u;
      out.angleDeg = isStationary ? 0 : dir * 13.5 * u;
      out.scaleMultX = 1 + 0.14 * u;
      out.scaleMultY = 1 + 0.1 * u;
    } else {
      // 威勢收招
      const u = easeOutCubic((t - 0.3) / 0.7);
      const rem = 1 - u;
      out.offsetX = isStationary ? 0 : dir * profile.specialLungeX * rem;
      out.offsetY = isStationary ? 0 : (machine.weightClass === 'giant' ? 6 : 4.5) * rem;
      out.angleDeg = isStationary ? 0 : dir * 13.5 * rem;
      out.scaleMultX = 1 + 0.14 * rem;
      out.scaleMultY = 1 + 0.1 * rem;
    }
    out.shadowScaleMult = Math.max(0.75, 1 - Math.max(0, out.offsetY) * 0.025);
    return;
  }

  if (machine.state === 'special_charge') {
    const progress = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    const tremble =
      qualityTier === 'low' ? 0 : Math.sin(machine.stateElapsedMs * 0.075) * (1.2 + progress * 1.4);
    const crouch = easeOutCubic(progress);
    out.offsetX = (isStationary ? 0 : -dir * 3.5 * crouch) + tremble;
    out.offsetY = isStationary ? 0 : -(machine.weightClass === 'giant' ? 5.5 : 3.8) * crouch;
    out.angleDeg = isStationary ? 0 : -dir * (4.5 + 4.5 * crouch);
    out.scaleMultX = 1 + (0.09 + 0.05 * crouch);
    out.scaleMultY = 1 - (0.09 + 0.05 * crouch);
    out.shadowScaleMult = 1 + 0.12 * crouch;
    return;
  }

  if (machine.state === 'hurt') {
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    if (t < 0.3) {
      const u = easeOutCubic(t / 0.3);
      out.offsetX = isStationary ? 0 : dir * profile.hurtKnockX * u;
      out.offsetY = isStationary ? 0 : 2.0 * Math.sin(u * Math.PI);
      out.angleDeg = isStationary ? 0 : dir * profile.hurtBackDeg * u;
      out.scaleMultX = 1 - 0.1 * u;
      out.scaleMultY = 1 + 0.09 * u;
      out.tintMode = 'hit_white';
    } else {
      const rem = 1 - easeOutCubic((t - 0.3) / 0.7);
      const jitter = qualityTier === 'low' ? 0 : Math.sin(machine.stateElapsedMs * 0.09) * 2.2 * rem;
      out.offsetX = (isStationary ? 0 : dir * profile.hurtKnockX * rem) + jitter;
      out.offsetY = isStationary ? 0 : -1.5 * rem;
      out.angleDeg = isStationary ? 0 : dir * profile.hurtBackDeg * rem;
      out.scaleMultX = 1 + 0.04 * rem;
      out.scaleMultY = 1 - 0.04 * rem;
      out.tintMode = t < 0.44 ? 'hit_white' : 'none';
    }
    return;
  }

  if (machine.state === 'block') {
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;
    let guardFactor: number;
    if (t < 0.22) {
      guardFactor = easeOutCubic(t / 0.22);
    } else if (t < 0.68) {
      guardFactor = 1;
    } else {
      guardFactor = 1 - easeOutCubic((t - 0.68) / 0.32);
    }
    out.offsetX = isStationary ? 0 : dir * profile.blockPushX * guardFactor;
    out.offsetY = isStationary ? 0 : -(machine.weightClass === 'giant' ? 4.2 : 2.8) * guardFactor;
    out.angleDeg = isStationary ? 0 : dir * profile.blockBraceDeg * guardFactor;
    // 防禦收縮姿勢：略縮窄加厚重下沉
    out.scaleMultX = 1 - 0.1 * guardFactor;
    out.scaleMultY = 1 - 0.11 * guardFactor;
    out.shadowScaleMult = 1 + 0.08 * guardFactor;
    out.tintMode = machine.blockFlashMs > 0 ? 'block_cyan' : 'none';
    return;
  }

  if (machine.state === 'attack') {
    const t = clamp01(
      machine.stateDurationMs > 0 ? machine.stateElapsedMs / machine.stateDurationMs : 1
    );
    const dir = machine.actionDir;

    if (machine.attackStyle === 'melee') {
      // 近戰 4 段：蓄勢後拉 (0-0.24) → 前衝 (0.24-0.50) → 揮擊弧線 (0.50-0.72) → 收招 (0.72-1.0)
      if (t < 0.24) {
        const u = easeOutCubic(t / 0.24);
        out.offsetX = isStationary ? 0 : -dir * profile.meleeWindupX * u;
        out.offsetY = isStationary ? 0 : -(machine.weightClass === 'giant' ? 4.0 : 2.5) * u;
        out.angleDeg = isStationary ? 0 : -dir * profile.meleeWindupDeg * u;
        out.scaleMultX = 1 + 0.08 * u;
        out.scaleMultY = 1 - 0.09 * u;
      } else if (t < 0.5) {
        const u = easeOutCubic((t - 0.24) / 0.26);
        const startX = -dir * profile.meleeWindupX;
        const endX = dir * profile.meleeLungeX;
        out.offsetX = isStationary ? 0 : startX + (endX - startX) * u;
        out.offsetY = isStationary ? 0 : (machine.weightClass === 'giant' ? 4.5 : 3.5) * Math.sin(u * Math.PI);
        const startDeg = -dir * profile.meleeWindupDeg;
        const endDeg = dir * (profile.meleeSwingDeg * 0.72);
        out.angleDeg = isStationary ? 0 : startDeg + (endDeg - startDeg) * u;
        out.scaleMultX = 1.08 + 0.05 * u;
        out.scaleMultY = 0.91 + 0.05 * u;
      } else if (t < 0.72) {
        const u = (t - 0.5) / 0.22;
        const arc = Math.sin(u * Math.PI);
        out.offsetX = isStationary ? 0 : dir * (profile.meleeLungeX * (1 + 0.08 * arc));
        out.offsetY = isStationary ? 0 : -(machine.weightClass === 'giant' ? 2.0 : 1.0) * u;
        out.angleDeg = isStationary ? 0 : dir * (profile.meleeSwingDeg * (0.72 + 0.28 * arc));
        out.scaleMultX = 1 - 0.04 * arc;
        out.scaleMultY = 1 + 0.07 * arc;
      } else {
        const rem = 1 - easeOutCubic((t - 0.72) / 0.28);
        out.offsetX = isStationary ? 0 : dir * profile.meleeLungeX * rem;
        out.offsetY = isStationary ? 0 : -(machine.weightClass === 'giant' ? 2.0 : 1.0) * rem;
        out.angleDeg = isStationary ? 0 : dir * (profile.meleeSwingDeg * 0.72) * rem;
        out.scaleMultX = 1;
        out.scaleMultY = 1;
      }
      out.shadowScaleMult = Math.max(0.76, 1 - Math.max(0, out.offsetY) * 0.025);
      return;
    }

    // 遠程射擊後座：瞬間後退仰角 → 壓縮穩姿 → 歸位
    if (t < 0.18) {
      const u = easeOutCubic(t / 0.18);
      out.offsetX = isStationary ? 0 : -dir * profile.rangedRecoilX * u;
      out.angleDeg = isStationary ? 0 : -dir * profile.rangedRecoilDeg * u;
      out.scaleMultX = 1 - 0.07 * u;
      out.scaleMultY = 1 + 0.06 * u;
    } else if (t < 0.55) {
      const u = (t - 0.18) / 0.37;
      const rem = 1 - easeOutCubic(u);
      out.offsetX = isStationary ? 0 : -dir * profile.rangedRecoilX * rem;
      out.offsetY = isStationary ? 0 : -1.5 * Math.sin(u * Math.PI);
      out.angleDeg = isStationary ? 0 : -dir * profile.rangedRecoilDeg * rem;
      out.scaleMultX = 1 + 0.04 * Math.sin(u * Math.PI);
      out.scaleMultY = 1 - 0.04 * Math.sin(u * Math.PI);
    } else {
      const rem = 1 - easeOutCubic((t - 0.55) / 0.45);
      out.offsetX = isStationary ? 0 : -dir * (profile.rangedRecoilX * 0.1) * rem;
      out.angleDeg = 0;
      out.scaleMultX = 1;
      out.scaleMultY = 1;
    }
    return;
  }

  // 3. 持續狀態：walk / idle
  if (isStationary) {
    return;
  }

  if (isFlying) {
    const hover = Math.sin(walkPhase) * (machine.weightClass === 'giant' ? 5.5 : 4.2);
    const bank = facingDir * (3.0 + 4.5 * walkBlend);
    const pulse = qualityTier === 'low' ? 0 : Math.sin(walkPhase * 1.5) * 0.018;
    out.offsetY = hover;
    out.angleDeg = bank;
    out.scaleMultX = 1 - pulse * 0.5;
    out.scaleMultY = 1 + pulse;
    out.shadowScaleMult = Math.max(0.72, 1 - (hover + 4) * 0.02);
    return;
  }

  // 步行偵測落腳瞬間（每半週期 PI 踏地一次）
  const curStep = Math.floor(walkPhase / Math.PI);
  if (walkBlend > 0.35 && curStep !== machine.stepCount) {
    machine.stepCount = curStep;
    out.footstepImpact = true;
  }

  // 步行分量（非對稱跨步：蓄力落腳下沉 → 蹬地前推 → 空中微伸展，絕不後仰紙牌搖晃）
  let walkOffsetX = 0;
  let walkOffsetY = 0;
  let walkAngle = 0;
  let walkScaleX = 0;
  let walkScaleY = 0;

  if (walkBlend > 0.01) {
    const rawU = (walkPhase % Math.PI) / Math.PI;
    const u = rawU < 0 ? rawU + 1 : rawU;
    const parity = (curStep & 1) === 0 ? 1 : -1;

    if (u < 0.2) {
      // 落腳著地壓縮下沉
      const p = Math.sin((u / 0.2) * Math.PI);
      walkOffsetY = -profile.walkSinkPx * p;
      walkScaleY = -profile.walkSquashAmp * p;
      walkScaleX = profile.walkSquashAmp * 0.72 * p;
      walkOffsetX = facingDir * profile.walkStridePushPx * 0.25 * (1 - u / 0.2);
      walkAngle = facingDir * (profile.walkForwardLeanDeg * (1.05 + 0.25 * p));
    } else {
      // 蹬地跨步＋擺臂重心前送（角度始終正向朝面向方向，避免紙牌式左右搖擺）
      const s = (u - 0.2) / 0.8;
      const liftArc = Math.sin(s * Math.PI);
      walkOffsetY = profile.walkLiftPx * liftArc;
      walkOffsetX = facingDir * profile.walkStridePushPx * liftArc;
      walkScaleY = profile.walkSquashAmp * 0.52 * liftArc;
      // 交替左右肩微轉的 2.5D 輪廓寬度變化（非低畫質啟用）
      const shoulderTwist = qualityTier === 'low' ? 0 : parity * 0.022 * liftArc;
      walkScaleX = -profile.walkSquashAmp * 0.32 * liftArc + shoulderTwist;
      walkAngle = facingDir * (profile.walkForwardLeanDeg * (0.72 + 0.45 * liftArc));
    }
  }

  // 待機呼吸＋微重心（低畫質自動略過微動態，保留清晰主要動作）
  const idleWeight = 1 - walkBlend;
  let idleOffsetX = 0;
  let idleAngle = 0;
  let idleScaleX = 0;
  let idleScaleY = 0;

  if (idleWeight > 0.01 && qualityTier !== 'low') {
    const breathe = Math.sin(machine.idleClock * profile.idleBreatheFreq * Math.PI);
    const weightShift = Math.sin(machine.idleClock * profile.idleBreatheFreq * Math.PI * 0.5);
    idleScaleY = breathe * profile.idleBreatheAmp;
    idleScaleX = -breathe * profile.idleBreatheAmp * 0.58;
    idleOffsetX = facingDir * (0.5 + 0.5 * weightShift) * (machine.weightClass === 'giant' ? 1.2 : 0.75);
    idleAngle = facingDir * (1.1 + 0.55 * weightShift);
  }

  out.offsetX = walkOffsetX * walkBlend + idleOffsetX * idleWeight;
  out.offsetY = walkOffsetY * walkBlend;
  out.angleDeg = walkAngle * walkBlend + idleAngle * idleWeight;
  out.scaleMultX = 1 + walkScaleX * walkBlend + idleScaleX * idleWeight;
  out.scaleMultY = 1 + walkScaleY * walkBlend + idleScaleY * idleWeight;
  out.shadowScaleMult = Math.max(0.75, 1 - out.offsetY * 0.025);
}
