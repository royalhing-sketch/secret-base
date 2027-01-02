import Phaser from 'phaser';
import { PALETTE_HEX } from '../config';
import {
  AnimMachineState,
  AnimQualityTier,
  AnimState,
  AttackStyle,
  createAnimMachineState,
  createAnimPoseOutput,
  enterAnimAttack,
  enterAnimBlock,
  enterAnimDeath,
  enterAnimHurt,
  enterAnimSpecialCharge,
  enterAnimSpecialRelease,
  evaluateAnimStateMachine,
  LocomotionMode,
  WEIGHT_PROFILES,
  WeightClass,
} from './animStateMachine';
import { PixelParticlePool } from './particlePool';

export type { AnimQualityTier, AnimState, AttackStyle, LocomotionMode, WeightClass };

/** 熱迴圈共用輸出緩衝（單執行緒同步呼叫，零每幀物件配置） */
const SCRATCH_POSE = createAnimPoseOutput();

/**
 * 單位程式化動畫狀態（零配置熱迴圈更新）：
 * 統一驅動英雄、反派、巨大機器人、巨大怪獸、戰隊載具與地底入侵者嘅完整動作狀態機：
 * - idle / walk / attack (melee & ranged) / block / hurt / special_charge / special_release / death
 * - 形態變化步行：腳底貼地（零垂直跳動）、重心前後轉移、左右腳交替感、載具貼地滾動滑行
 * - 全參數幀率無關指數平滑插值，狀態轉換（移動→停步攻擊／受擊／格擋／待機）零跳變
 * - 重量分級（giant / hero / light）：由狀態機驅動，重量參數（步頻、壓縮、前傾、落腳塵土＋震屏）保留於 WEIGHT_PROFILES
 * - 重量感轉身（flip 前平滑緩動水平縮放過渡，避免即時鏡像跳動）
 * - 畫質降級與離屏降頻
 */
export interface ProceduralMotionState {
  phase: number;
  walkBlend: number;
  leanAngle: number;
  bobOffset: number;
  recoilX: number;
  recoilY: number;
  recoilAngle: number;
  stompSinkMs: number;
  stompSinkMaxMs: number;
  lastStepIndex: number;
  footstepTriggered: boolean;
  currentFlipX: boolean;
  desiredFlipX: boolean;
  turnTimerMs: number;
  turnDurationMs: number;
  turnFlipped: boolean;
  turnScaleX: number;
  defaultFacesLeft: boolean;
  shakeTimeMs: number;
  shakeMaxMs: number;
  shakeAmp: number;
  hitFlashMs: number;
  hitFlashCooldownMs: number;
  hitFlashActive: boolean;
  blockFlashActive: boolean;
  pulseScale: number;
  chargeMs: number;
  chargeMaxMs: number;
  chargeColor: number;
  chargeMoteAccumMs: number;
  baseScaleX: number;
  baseScaleY: number;
  baseShadowScale: number;
  isGiant: boolean;
  isFlying: boolean;
  isVehicle: boolean;
  isStationary: boolean;
  hasWalkFrames: boolean;
  hasActionFrames: boolean;
  locomotionMode: LocomotionMode;
  trailAccumMs: number;
  trailColor: number;
  lastAppliedOffsetX: number;
  heightOffsetY: number;
  baseTint: number | null;
  smoothOffsetX: number;
  smoothOffsetY: number;
  smoothScaleX: number;
  smoothScaleY: number;
  smoothAngle: number;
  smoothShadowOffsetX: number;
  smoothShadowScale: number;
  smoothShadowScaleX: number;
  poseInitialized: boolean;
  machine: AnimMachineState;
}

export function createProceduralMotionState(
  sprite: Phaser.GameObjects.Sprite,
  shadow: Phaser.GameObjects.Image,
  opts: {
    isGiant?: boolean;
    isFlying?: boolean;
    isVehicle?: boolean;
    isStationary?: boolean;
    hasWalkFrames?: boolean;
    hasActionFrames?: boolean;
    weightClass?: WeightClass;
    locomotionMode?: LocomotionMode;
    trailColor?: number;
    phaseOffset?: number;
    heightOffsetY?: number;
    baseTint?: number;
    defaultFacesLeft?: boolean;
  } = {}
): ProceduralMotionState {
  const isGiant = Boolean(opts.isGiant);
  const isFlying = Boolean(opts.isFlying);
  const weightClass: WeightClass = opts.weightClass ?? (isGiant ? 'giant' : 'light');
  const locomotionMode: LocomotionMode =
    opts.locomotionMode ??
    (opts.isVehicle ? (isFlying ? 'air_vehicle' : 'ground_vehicle') : 'biped');
  const isVehicle = Boolean(opts.isVehicle) || locomotionMode === 'ground_vehicle';
  const phaseOffset = opts.phaseOffset ?? 0;
  return {
    phase: phaseOffset,
    walkBlend: 0,
    leanAngle: 0,
    bobOffset: 0,
    recoilX: 0,
    recoilY: 0,
    recoilAngle: 0,
    stompSinkMs: 0,
    stompSinkMaxMs: 160,
    lastStepIndex: Math.floor(phaseOffset / Math.PI),
    footstepTriggered: false,
    currentFlipX: sprite.flipX,
    desiredFlipX: sprite.flipX,
    turnTimerMs: 0,
    turnDurationMs: isGiant ? 260 : 105,
    turnFlipped: true,
    turnScaleX: 1,
    defaultFacesLeft: Boolean(opts.defaultFacesLeft),
    shakeTimeMs: 0,
    shakeMaxMs: 1,
    shakeAmp: 0,
    hitFlashMs: 0,
    hitFlashCooldownMs: 0,
    hitFlashActive: false,
    blockFlashActive: false,
    pulseScale: 0,
    chargeMs: 0,
    chargeMaxMs: 1,
    chargeColor: PALETTE_HEX.CYBER_CYAN,
    chargeMoteAccumMs: 0,
    baseScaleX: sprite.scaleX,
    baseScaleY: sprite.scaleY,
    baseShadowScale: shadow.scaleX,
    isGiant,
    isFlying,
    isVehicle,
    isStationary: Boolean(opts.isStationary),
    hasWalkFrames: Boolean(opts.hasWalkFrames),
    hasActionFrames: Boolean(opts.hasActionFrames),
    locomotionMode,
    trailAccumMs: 0,
    trailColor: opts.trailColor ?? PALETTE_HEX.CYBER_CYAN,
    lastAppliedOffsetX: 0,
    heightOffsetY: opts.heightOffsetY ?? (isGiant ? 76 : 26),
    baseTint: opts.baseTint ?? null,
    smoothOffsetX: 0,
    smoothOffsetY: 0,
    smoothScaleX: 1,
    smoothScaleY: 1,
    smoothAngle: 0,
    smoothShadowOffsetX: 0,
    smoothShadowScale: 1,
    smoothShadowScaleX: 1,
    poseInitialized: false,
    machine: createAnimMachineState(weightClass, phaseOffset, locomotionMode),
  };
}

/** 檢查單位是否處於近戰揮擊／必殺釋放／死亡狀態（供移動邏輯停步揮擊） */
export function isProceduralAttackLocked(state: ProceduralMotionState): boolean {
  const s = state.machine.state;
  return (
    s === 'death' ||
    s === 'special_release' ||
    (s === 'attack' && state.machine.attackStyle === 'melee')
  );
}

/** 檢查死亡倒下＋淡出動畫是否已完全播畢 */
export function isProceduralDeathDone(state: ProceduralMotionState): boolean {
  return state.machine.state === 'death' && state.machine.deathDone;
}

/** 觸發進攻動作（近戰前衝揮擊或遠程射擊後座） */
export function triggerProceduralAttack(
  state: ProceduralMotionState,
  attackDir: number,
  style: AttackStyle = 'ranged',
  heavy = false
): void {
  const dir = attackDir >= 0 ? 1 : -1;
  enterAnimAttack(state.machine, dir, style);
  if (state.hasActionFrames) {
    return;
  }
  if (style === 'ranged') {
    const kickX = state.isStationary ? 0 : heavy ? 4.5 : 2.8;
    const kickAngle = state.isStationary ? 0 : heavy ? 3.2 : 1.8;
    state.recoilX = -dir * kickX;
    state.recoilAngle = -dir * kickAngle;
  }
  state.pulseScale = Math.max(state.pulseScale, heavy ? 0.055 : 0.03);
}

/** 觸發開火後座力與微縮放反衝（相容舊介面，內部同步進入遠程 attack 狀態） */
export function triggerProceduralRecoil(
  state: ProceduralMotionState,
  fireDir: number,
  heavy = false
): void {
  triggerProceduralAttack(state, fireDir, 'ranged', heavy);
}

/** 觸發受擊格擋姿勢（收縮防禦＋微退＋青白格擋閃光） */
export function triggerProceduralBlock(
  state: ProceduralMotionState,
  knockbackDir: number,
  fxX?: number,
  fxY?: number,
  particlePool?: PixelParticlePool | null
): void {
  const entered = enterAnimBlock(state.machine, knockbackDir);
  if (!entered && state.machine.state !== 'death') {
    state.machine.blockFlashMs = Math.max(state.machine.blockFlashMs, 110);
  }
  state.shakeMaxMs = state.isGiant ? 120 : 100;
  state.shakeTimeMs = state.shakeMaxMs;
  state.shakeAmp = state.isStationary ? 1.5 : state.isGiant ? 2.4 : 3.2;
  if (particlePool && fxX !== undefined && fxY !== undefined) {
    const facingDir = knockbackDir > 0 ? -1 : 1;
    particlePool.spawnBlockFlash(fxX, fxY, facingDir, state.isGiant);
  }
}

/** 觸發受擊白閃、後仰與擊退震盪（唔會打斷 special_release / death） */
export function triggerProceduralHit(
  state: ProceduralMotionState,
  knockbackDir: number,
  isGiant: boolean
): void {
  if (state.machine.state === 'death') return;
  enterAnimHurt(state.machine, knockbackDir);
  if (state.hitFlashCooldownMs <= 0) {
    state.hitFlashMs = 70;
    state.hitFlashCooldownMs = 150;
  }
  state.shakeMaxMs = isGiant ? 175 : 155;
  state.shakeTimeMs = state.shakeMaxMs;
  state.shakeAmp = state.isStationary ? 2.5 : isGiant ? 4.0 : 5.2;
  if (
    !state.hasActionFrames &&
    !state.isStationary &&
    knockbackDir !== 0 &&
    state.machine.state !== 'special_release'
  ) {
    const dir = knockbackDir > 0 ? 1 : -1;
    state.recoilX += dir * (isGiant ? 3.5 : 5.2);
    state.recoilY = 0;
    state.recoilAngle += dir * (isGiant ? 2.4 : 3.6);
  }
  if (!state.hasActionFrames) {
    state.pulseScale = Math.max(state.pulseScale, isGiant ? 0.04 : 0.05);
  }
}

/** 觸發必殺技蓄力光環、下蹲蓄勢與能量匯聚 */
export function startProceduralSpecialCharge(
  state: ProceduralMotionState,
  durationMs: number,
  color: number,
  facingDir?: number
): void {
  if (state.machine.state === 'death' || state.machine.state === 'special_release') return;
  if (state.chargeMs > 0) return;
  state.chargeMaxMs = Math.max(120, durationMs);
  state.chargeMs = state.chargeMaxMs;
  state.chargeColor = color;
  state.chargeMoteAccumMs = 0;
  enterAnimSpecialCharge(
    state.machine,
    state.chargeMaxMs,
    facingDir ?? state.machine.actionDir
  );
}

/** 觸發必殺技釋放：爆發前衝＋縮放脈衝＋爆發粒子 */
export function triggerProceduralSpecialBurst(
  state: ProceduralMotionState,
  x: number,
  y: number,
  primaryColor: number,
  accentColor: number,
  particlePool: PixelParticlePool | null,
  facingDir?: number
): void {
  if (state.machine.state === 'death') return;
  state.chargeMs = 0;
  if (!state.hasActionFrames) {
    state.pulseScale = state.isGiant ? 0.14 : 0.11;
  }
  enterAnimSpecialRelease(state.machine, facingDir ?? state.machine.actionDir);
  if (particlePool) {
    particlePool.spawnSpecialBurst(x, y, primaryColor, accentColor, state.isGiant);
  }
}

/** 觸發死亡倒下旋轉＋下沉＋淡出（最高優先，不可打斷） */
export function triggerProceduralDeath(
  state: ProceduralMotionState,
  knockbackDir: number
): void {
  state.chargeMs = 0;
  state.shakeTimeMs = 0;
  state.recoilX = 0;
  state.recoilAngle = 0;
  enterAnimDeath(state.machine, knockbackDir);
}

/**
 * 單幀更新單位程式化骨骼動態（零配置）：
 * - 透過 lastAppliedOffsetX 還原邏輯座標，確保後座力／前衝／擊退絕唔造成位置漂移
 * - 驅動 8 態動作狀態機（idle / walk / attack / block / hurt / special_charge / special_release / death）
 * - 依重量分級於落腳瞬間生成塵土＋巨機震屏
 * - 支援畫質降級與離屏單位降頻
 * - 轉身採短暫停頓＋水平縮放過渡再 flipX（重量感轉身），避免即時鏡像跳動
 */
export function stepProceduralMotion(
  sprite: Phaser.GameObjects.Sprite,
  shadow: Phaser.GameObjects.Image,
  state: ProceduralMotionState,
  deltaMs: number,
  baseY: number,
  isMoving: boolean,
  facingDir: 1 | -1,
  auraGraphics: Phaser.GameObjects.Graphics | null,
  particlePool: PixelParticlePool | null,
  qualityTier: AnimQualityTier = 'high',
  isOffscreen = false,
  onHeavyFootstep?: () => void
): void {
  if (!sprite.active) return;

  const dt = Math.min(deltaMs, 50) * 0.001;
  // 先還原上幀附加嘅水平位移，取得精確邏輯 X
  const logicalX = sprite.x - state.lastAppliedOffsetX;
  state.footstepTriggered = false;

  // 0. 平滑轉身過渡（flip 前以 smoothstep 緩動水平縮放，避免即時鏡像翻面）
  if (!state.isStationary) {
    const nextFlipX = state.defaultFacesLeft ? facingDir > 0 : facingDir < 0;
    if (nextFlipX !== state.desiredFlipX) {
      state.desiredFlipX = nextFlipX;
      state.turnDurationMs = state.isGiant ? 260 : 105;
      state.turnTimerMs = state.turnDurationMs;
      state.turnFlipped = false;
    }

    if (state.turnTimerMs > 0) {
      state.turnTimerMs = Math.max(0, state.turnTimerMs - deltaMs);
      const progress = 1 - state.turnTimerMs / Math.max(1, state.turnDurationMs);
      if (state.isGiant) {
        // 巨機／怪獸：0..0.18 沉重預備 → 0.18..0.50 緩動收窄 → 0.50 翻轉 → 0.50..1.00 緩動舒展
        if (progress < 0.18) {
          const u = progress / 0.18;
          const ease = u * u * (3 - 2 * u);
          state.turnScaleX = 1 - ease * 0.06;
        } else if (progress < 0.5) {
          const t = (progress - 0.18) / 0.32;
          const ease = t * t * (3 - 2 * t);
          state.turnScaleX = 0.94 - ease * 0.7;
        } else {
          if (!state.turnFlipped) {
            sprite.setFlipX(state.desiredFlipX);
            state.currentFlipX = state.desiredFlipX;
            state.turnFlipped = true;
          }
          const t = (progress - 0.5) / 0.5;
          const easeOut = t * t * (3 - 2 * t);
          state.turnScaleX = 0.24 + easeOut * 0.76;
        }
      } else {
        // 英雄／小單位／載具：105ms 平滑緩動轉身
        if (progress < 0.5) {
          const t = progress / 0.5;
          const ease = t * t * (3 - 2 * t);
          state.turnScaleX = 1 - ease * 0.62;
        } else {
          if (!state.turnFlipped) {
            sprite.setFlipX(state.desiredFlipX);
            state.currentFlipX = state.desiredFlipX;
            state.turnFlipped = true;
          }
          const t = (progress - 0.5) / 0.5;
          const ease = t * t * (3 - 2 * t);
          state.turnScaleX = 0.38 + ease * 0.62;
        }
      }
      if (state.turnTimerMs <= 0) {
        if (!state.turnFlipped) {
          sprite.setFlipX(state.desiredFlipX);
          state.currentFlipX = state.desiredFlipX;
          state.turnFlipped = true;
        }
        state.turnScaleX = 1;
      }
    } else {
      state.turnScaleX = 1;
    }
  } else {
    state.turnScaleX = 1;
  }

  // 1. 狀態機驅動步行混合權重（攻擊／格擋／受擊／蓄力／必殺／死亡時收斂，停步揮擊）；
  //    巨機走較慢嘅混合速率保留慣性重量感
  // 若單位正處於攻擊／格擋／受擊／蓄力／必殺／死亡，立即平滑收斂步行混合權重（停步揮擊）
  const animState = state.machine.state;
  const locomotionAllowed =
    animState === 'idle' || animState === 'walk';
  const targetWalk = isMoving && locomotionAllowed && !state.isStationary ? 1 : 0;
  const walkAlpha = 1 - Math.exp(-dt * (state.isGiant ? 6.5 : 14));
  state.walkBlend += (targetWalk - state.walkBlend) * walkAlpha;

  const profile = WEIGHT_PROFILES[state.machine.weightClass];
  const hasVehicleTrail = state.locomotionMode !== 'biped' || state.isVehicle;
  const freq =
    state.isFlying || state.locomotionMode === 'air_vehicle'
      ? 4.2
      : state.locomotionMode === 'ground_vehicle' || state.isVehicle
        ? 10.5
        : profile.walkFreq;
  state.phase +=
    dt *
    (state.isFlying || state.locomotionMode === 'air_vehicle'
      ? freq
      : freq * (0.22 + 0.78 * state.walkBlend));

  // 後座力與縮放脈衝指數衰減
  const recoilDecay = Math.exp(-dt * (state.isGiant ? 9.5 : 14));
  state.recoilX *= recoilDecay;
  state.recoilY *= recoilDecay;
  state.recoilAngle *= recoilDecay;
  if (Math.abs(state.recoilX) < 0.05) state.recoilX = 0;
  if (Math.abs(state.recoilY) < 0.05) state.recoilY = 0;
  if (Math.abs(state.recoilAngle) < 0.05) state.recoilAngle = 0;

  state.pulseScale *= Math.exp(-dt * 11);
  if (state.pulseScale < 0.002) state.pulseScale = 0;

  let shakeX = 0;
  if (state.shakeTimeMs > 0) {
    state.shakeTimeMs = Math.max(0, state.shakeTimeMs - deltaMs);
    if (!isOffscreen) {
      const ratio = state.shakeTimeMs / state.shakeMaxMs;
      shakeX = Math.sin(state.shakeTimeMs * 0.095) * state.shakeAmp * ratio;
    }
  }

  if (state.hitFlashMs > 0) {
    state.hitFlashMs = Math.max(0, state.hitFlashMs - deltaMs);
  }
  if (state.hitFlashCooldownMs > 0) {
    state.hitFlashCooldownMs = Math.max(0, state.hitFlashCooldownMs - deltaMs);
  }
  if (state.chargeMs > 0) {
    state.chargeMs = Math.max(0, state.chargeMs - deltaMs);
  }

  // 評估狀態機骨骼姿態（即使離屏亦持續推進計時，確保狀態轉換準確）
  evaluateAnimStateMachine(
    state.machine,
    deltaMs,
    state.phase,
    state.walkBlend,
    isMoving,
    facingDir,
    state.isFlying,
    state.isStationary,
    qualityTier,
    SCRATCH_POSE,
    state.isVehicle,
    state.hasWalkFrames,
    state.hasActionFrames
  );

  // 全參數幀率無關指數平滑插值：確保所有狀態轉換（idle/walk/attack/block/hurt/special/death）零跳變
  if (!state.poseInitialized) {
    state.smoothOffsetX = SCRATCH_POSE.offsetX;
    state.smoothOffsetY = SCRATCH_POSE.offsetY;
    state.smoothScaleX = SCRATCH_POSE.scaleMultX;
    state.smoothScaleY = SCRATCH_POSE.scaleMultY;
    state.smoothAngle = SCRATCH_POSE.angleDeg;
    state.smoothShadowOffsetX = SCRATCH_POSE.shadowOffsetX;
    state.smoothShadowScale = SCRATCH_POSE.shadowScaleMult;
    state.smoothShadowScaleX = SCRATCH_POSE.shadowScaleMultX;
    state.poseInitialized = true;
  } else {
    const curState = state.machine.state;
    const isActionState =
      curState === 'attack' ||
      curState === 'hurt' ||
      curState === 'block' ||
      curState === 'special_release' ||
      curState === 'death';
    const smoothRate = isActionState
      ? state.isGiant
        ? 22
        : 28
      : state.isGiant
        ? 10.5
        : state.isVehicle
          ? 14
          : 16;
    const poseAlpha = 1 - Math.exp(-dt * smoothRate);
    state.smoothOffsetX += (SCRATCH_POSE.offsetX - state.smoothOffsetX) * poseAlpha;
    state.smoothOffsetY += (SCRATCH_POSE.offsetY - state.smoothOffsetY) * poseAlpha;
    state.smoothScaleX += (SCRATCH_POSE.scaleMultX - state.smoothScaleX) * poseAlpha;
    state.smoothScaleY += (SCRATCH_POSE.scaleMultY - state.smoothScaleY) * poseAlpha;
    state.smoothAngle += (SCRATCH_POSE.angleDeg - state.smoothAngle) * poseAlpha;
    state.smoothShadowOffsetX += (SCRATCH_POSE.shadowOffsetX - state.smoothShadowOffsetX) * poseAlpha;
    state.smoothShadowScale += (SCRATCH_POSE.shadowScaleMult - state.smoothShadowScale) * poseAlpha;
    state.smoothShadowScaleX +=
      (SCRATCH_POSE.shadowScaleMultX - state.smoothShadowScaleX) * poseAlpha;
  }

  // 離屏單位降頻：每 3 幀只更新一次變換，並略過粒子／光環繪製
  if (isOffscreen && state.machine.state !== 'death') {
    state.machine.offscreenSkipCounter = (state.machine.offscreenSkipCounter + 1) % 3;
    if (state.machine.offscreenSkipCounter !== 0) {
      sprite.x = logicalX + state.lastAppliedOffsetX;
      return;
    }
  }

  // 落腳塵土與巨機／怪獸輕微震屏（僅於畫面內觸發）
  if (SCRATCH_POSE.footstepImpact && !isOffscreen) {
    if (particlePool && (state.isGiant || qualityTier === 'high')) {
      particlePool.spawnFootstepDust(logicalX, baseY, facingDir, state.isGiant);
    }
    if (profile.triggersCameraThud && onHeavyFootstep && qualityTier !== 'low') {
      onHeavyFootstep();
    }
  }

  // 五合一戰隊載具履帶塵土／飛行噴射尾跡（低畫質與離屏自動略過）
  if (
    hasVehicleTrail &&
    !isOffscreen &&
    particlePool &&
    qualityTier !== 'low' &&
    (state.walkBlend > 0.25 || state.locomotionMode === 'air_vehicle')
  ) {
    state.trailAccumMs += deltaMs;
    const isAirVeh = state.locomotionMode === 'air_vehicle';
    const intervalMs =
      qualityTier === 'high' ? (isAirVeh ? 95 : 130) : isAirVeh ? 155 : 200;
    if (state.trailAccumMs >= intervalMs) {
      state.trailAccumMs = 0;
      particlePool.spawnVehicleTrail(
        logicalX,
        isAirVeh ? baseY - state.heightOffsetY * 0.45 : baseY,
        facingDir,
        isAirVeh,
        state.trailColor
      );
    }
  }

  // 白閃／格擋青閃管理（避免重疊計時器閃爍）
  const wantHitFlash = state.hitFlashMs > 0 || SCRATCH_POSE.tintMode === 'hit_white';
  const wantBlockFlash = !wantHitFlash && SCRATCH_POSE.tintMode === 'block_cyan';

  if (wantHitFlash) {
    if (!state.hitFlashActive) {
      // 使用相乘受擊著色而非純白填滿，保留單位輪廓與細節避免全白過曝
      sprite.setTint(0xff9c9c);
      state.hitFlashActive = true;
      state.blockFlashActive = false;
    }
  } else if (wantBlockFlash) {
    if (!state.blockFlashActive) {
      sprite.setTint(PALETTE_HEX.CYBER_CYAN);
      state.blockFlashActive = true;
      state.hitFlashActive = false;
    }
  } else if (state.hitFlashActive || state.blockFlashActive) {
    if (state.baseTint !== null) {
      sprite.setTint(state.baseTint);
    } else {
      sprite.clearTint();
    }
    state.hitFlashActive = false;
    state.blockFlashActive = false;
  }

  // 必殺技蓄力光環與能量匯聚粒子（下蹲姿態由狀態機 special_charge 驅動）
  let chargeSwell = 0;
  if (state.chargeMs > 0 && !isOffscreen) {
    const progress = 1 - state.chargeMs / state.chargeMaxMs;
    const pulse = 0.5 + 0.5 * Math.sin(progress * Math.PI * 6);
    chargeSwell = pulse * 0.012;

    const auraY = baseY - state.heightOffsetY - SCRATCH_POSE.offsetY;
    if (auraGraphics) {
      const baseRadius = state.isGiant ? 36 : 19;
      const outerR = baseRadius * (1.28 - progress * 0.45) + pulse * 3;
      const innerR = Math.max(4, outerR * 0.52);
      auraGraphics.lineStyle(state.isGiant ? 3 : 2, state.chargeColor, 0.35 + progress * 0.55);
      auraGraphics.strokeCircle(logicalX, auraY, outerR);
      auraGraphics.lineStyle(1.5, PALETTE_HEX.PURE_WHITE, 0.45 + progress * 0.45);
      auraGraphics.strokeCircle(logicalX, auraY, innerR);
      if (qualityTier !== 'low') {
        auraGraphics.fillStyle(state.chargeColor, 0.14 + progress * 0.16);
        auraGraphics.fillCircle(logicalX, auraY, innerR);
      }
    }

    if (particlePool && qualityTier !== 'low') {
      state.chargeMoteAccumMs += deltaMs;
      if (state.chargeMoteAccumMs >= 65) {
        state.chargeMoteAccumMs = 0;
        particlePool.spawnChargeMotes(
          logicalX,
          auraY,
          state.chargeColor,
          state.isGiant ? 48 : 26,
          state.isGiant ? 3 : 2
        );
      }
    }
  }

  // 平滑記錄角度與起伏（方便外部或除錯參考）
  state.leanAngle = state.smoothAngle;
  state.bobOffset = state.smoothOffsetY;

  // 套用最終平滑變換（寫回 logicalX + totalOffsetX 並記錄 lastAppliedOffsetX）
  const totalOffsetX = state.smoothOffsetX + state.recoilX + shakeX;
  sprite.x = logicalX + totalOffsetX;
  state.lastAppliedOffsetX = totalOffsetX;
  sprite.y = baseY - state.smoothOffsetY + state.recoilY;
  sprite.setAngle(state.smoothAngle + state.recoilAngle);

  // 重量感轉身水平縮放過渡疊加於狀態機姿態
  const scaleMultX = (state.smoothScaleX + state.pulseScale + chargeSwell) * state.turnScaleX;
  const scaleMultY = state.smoothScaleY + state.pulseScale + chargeSwell;
  sprite.setScale(state.baseScaleX * scaleMultX, state.baseScaleY * scaleMultY);
  sprite.setAlpha(SCRATCH_POSE.alpha);

  if (shadow.active) {
    shadow.x = logicalX + state.smoothShadowOffsetX;
    const shScaleY = state.baseShadowScale * state.smoothShadowScale;
    const shScaleX = shScaleY * state.smoothShadowScaleX;
    shadow.setScale(shScaleX, shScaleY);
    shadow.setAlpha(SCRATCH_POSE.shadowAlpha);
  }
}
