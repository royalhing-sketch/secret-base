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
  WEIGHT_PROFILES,
  WeightClass,
} from './animStateMachine';
import { PixelParticlePool } from './particlePool';

export type { AnimQualityTier, AnimState, AttackStyle, WeightClass };

/** 熱迴圈共用輸出緩衝（單執行緒同步呼叫，零每幀物件配置） */
const SCRATCH_POSE = createAnimPoseOutput();

/**
 * 單位程式化動畫狀態（零配置熱迴圈更新）：
 * 統一驅動英雄、反派、巨大機器人、巨大怪獸、戰隊載具與地底入侵者嘅完整動作狀態機：
 * - idle / walk / attack (melee & ranged) / block / hurt / special_charge / special_release / death
 * - 重量分級（giant / hero / light）：由狀態機驅動，重量參數（步頻、下沉、前傾、落腳塵土＋震屏）保留於 WEIGHT_PROFILES
 * - 重量感轉身（flip 前短暫停頓與水平縮放過渡，避免即時鏡像跳動）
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
  isStationary: boolean;
  lastAppliedOffsetX: number;
  heightOffsetY: number;
  baseTint: number | null;
  machine: AnimMachineState;
}

export function createProceduralMotionState(
  sprite: Phaser.GameObjects.Sprite,
  shadow: Phaser.GameObjects.Image,
  opts: {
    isGiant?: boolean;
    isFlying?: boolean;
    isStationary?: boolean;
    weightClass?: WeightClass;
    phaseOffset?: number;
    heightOffsetY?: number;
    baseTint?: number;
    defaultFacesLeft?: boolean;
  } = {}
): ProceduralMotionState {
  const isGiant = Boolean(opts.isGiant);
  const weightClass: WeightClass = opts.weightClass ?? (isGiant ? 'giant' : 'light');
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
    turnDurationMs: isGiant ? 260 : 95,
    turnFlipped: true,
    turnScaleX: 1,
    defaultFacesLeft: Boolean(opts.defaultFacesLeft),
    shakeTimeMs: 0,
    shakeMaxMs: 1,
    shakeAmp: 0,
    hitFlashMs: 0,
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
    isFlying: Boolean(opts.isFlying),
    isStationary: Boolean(opts.isStationary),
    lastAppliedOffsetX: 0,
    heightOffsetY: opts.heightOffsetY ?? (isGiant ? 76 : 26),
    baseTint: opts.baseTint ?? null,
    machine: createAnimMachineState(weightClass, phaseOffset),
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
  state.hitFlashMs = 115;
  state.shakeMaxMs = isGiant ? 175 : 155;
  state.shakeTimeMs = state.shakeMaxMs;
  state.shakeAmp = state.isStationary ? 2.5 : isGiant ? 4.0 : 5.2;
  if (!state.isStationary && knockbackDir !== 0 && state.machine.state !== 'special_release') {
    const dir = knockbackDir > 0 ? 1 : -1;
    state.recoilX += dir * (isGiant ? 3.5 : 5.2);
    state.recoilY = Math.max(state.recoilY, isGiant ? 2.4 : 1.2);
    state.recoilAngle += dir * (isGiant ? 2.4 : 3.6);
  }
  state.pulseScale = Math.max(state.pulseScale, isGiant ? 0.04 : 0.05);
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
  state.pulseScale = state.isGiant ? 0.14 : 0.11;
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

  // 0. 緩慢轉身過渡（flip 前短暫停頓與水平縮放過渡，避免即時鏡像跳）
  if (!state.isStationary) {
    const nextFlipX = state.defaultFacesLeft ? facingDir > 0 : facingDir < 0;
    if (nextFlipX !== state.desiredFlipX) {
      state.desiredFlipX = nextFlipX;
      state.turnDurationMs = state.isGiant ? 260 : 95;
      state.turnTimerMs = state.turnDurationMs;
      state.turnFlipped = false;
    }

    if (state.turnTimerMs > 0) {
      state.turnTimerMs = Math.max(0, state.turnTimerMs - deltaMs);
      const progress = 1 - state.turnTimerMs / Math.max(1, state.turnDurationMs);
      if (state.isGiant) {
        // 巨機／怪獸：0..0.18 沉重預備停頓 → 0.18..0.50 收窄轉體 → 0.50 翻轉 → 0.50..1.00 舒展回穩
        if (progress < 0.18) {
          state.turnScaleX = 1 - (progress / 0.18) * 0.06;
        } else if (progress < 0.5) {
          const t = (progress - 0.18) / 0.32;
          state.turnScaleX = 0.94 - t * 0.76;
        } else {
          if (!state.turnFlipped) {
            sprite.setFlipX(state.desiredFlipX);
            state.currentFlipX = state.desiredFlipX;
            state.turnFlipped = true;
          }
          const t = (progress - 0.5) / 0.5;
          // 緩出曲線回正
          const easeOut = 1 - (1 - t) * (1 - t);
          state.turnScaleX = 0.18 + easeOut * 0.82;
        }
      } else {
        // 小型英雄／反派：靈活快速 95ms 縮放轉身
        if (progress < 0.5) {
          const t = progress / 0.5;
          state.turnScaleX = 1 - t * 0.62;
        } else {
          if (!state.turnFlipped) {
            sprite.setFlipX(state.desiredFlipX);
            state.currentFlipX = state.desiredFlipX;
            state.turnFlipped = true;
          }
          const t = (progress - 0.5) / 0.5;
          state.turnScaleX = 0.38 + t * 0.62;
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
  const freq = state.isFlying ? 6.0 : profile.walkFreq;
  state.phase += dt * (state.isFlying ? freq : freq * (0.22 + 0.78 * state.walkBlend));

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
    SCRATCH_POSE
  );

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

  // 白閃／格擋青閃管理（避免重疊計時器閃爍）
  const wantHitFlash = state.hitFlashMs > 0 || SCRATCH_POSE.tintMode === 'hit_white';
  const wantBlockFlash = !wantHitFlash && SCRATCH_POSE.tintMode === 'block_cyan';

  if (wantHitFlash) {
    if (!state.hitFlashActive) {
      sprite.setTintFill(PALETTE_HEX.PURE_WHITE);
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
  state.leanAngle = SCRATCH_POSE.angleDeg;
  state.bobOffset = SCRATCH_POSE.offsetY;

  // 套用最終變換（寫回 logicalX + totalOffsetX 並記錄 lastAppliedOffsetX）
  const totalOffsetX = SCRATCH_POSE.offsetX + state.recoilX + shakeX;
  sprite.x = logicalX + totalOffsetX;
  state.lastAppliedOffsetX = totalOffsetX;
  sprite.y = baseY - SCRATCH_POSE.offsetY + state.recoilY;
  sprite.setAngle(SCRATCH_POSE.angleDeg + state.recoilAngle);

  // 重量感轉身水平縮放過渡疊加於狀態機姿態
  const scaleMultX = (SCRATCH_POSE.scaleMultX + state.pulseScale + chargeSwell) * state.turnScaleX;
  const scaleMultY = SCRATCH_POSE.scaleMultY + state.pulseScale + chargeSwell;
  sprite.setScale(state.baseScaleX * scaleMultX, state.baseScaleY * scaleMultY);
  sprite.setAlpha(SCRATCH_POSE.alpha);

  if (shadow.active) {
    shadow.x = logicalX + SCRATCH_POSE.offsetX * 0.5;
    shadow.setScale(state.baseShadowScale * SCRATCH_POSE.shadowScaleMult);
    shadow.setAlpha(SCRATCH_POSE.shadowAlpha);
  }
}
