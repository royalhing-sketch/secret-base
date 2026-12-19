import Phaser from 'phaser';
import { PALETTE_HEX } from '../config';
import { PixelParticlePool } from './particlePool';

/**
 * 單位程式化動畫狀態（零配置熱迴圈更新）：
 * 統一驅動英雄、巨大機器人、巨大怪獸與地底入侵者嘅：
 * 1) 步行起伏＋前傾週期（平滑阻尼、無抖動）
 * 2) 開火後座力＋槍口火花粒子
 * 3) 受擊白閃＋擊退震盪
 * 4) 必殺技蓄力光環＋爆發粒子＋縮放脈衝
 */
export interface ProceduralMotionState {
  phase: number;
  walkBlend: number;
  leanAngle: number;
  bobOffset: number;
  recoilX: number;
  recoilAngle: number;
  shakeTimeMs: number;
  shakeMaxMs: number;
  shakeAmp: number;
  hitFlashMs: number;
  hitFlashActive: boolean;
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
}

export function createProceduralMotionState(
  sprite: Phaser.GameObjects.Sprite,
  shadow: Phaser.GameObjects.Image,
  opts: {
    isGiant?: boolean;
    isFlying?: boolean;
    isStationary?: boolean;
    phaseOffset?: number;
    heightOffsetY?: number;
    baseTint?: number;
  } = {}
): ProceduralMotionState {
  return {
    phase: opts.phaseOffset ?? 0,
    walkBlend: 0,
    leanAngle: 0,
    bobOffset: 0,
    recoilX: 0,
    recoilAngle: 0,
    shakeTimeMs: 0,
    shakeMaxMs: 1,
    shakeAmp: 0,
    hitFlashMs: 0,
    hitFlashActive: false,
    pulseScale: 0,
    chargeMs: 0,
    chargeMaxMs: 1,
    chargeColor: PALETTE_HEX.CYBER_CYAN,
    chargeMoteAccumMs: 0,
    baseScaleX: sprite.scaleX,
    baseScaleY: sprite.scaleY,
    baseShadowScale: shadow.scaleX,
    isGiant: Boolean(opts.isGiant),
    isFlying: Boolean(opts.isFlying),
    isStationary: Boolean(opts.isStationary),
    lastAppliedOffsetX: 0,
    heightOffsetY: opts.heightOffsetY ?? (opts.isGiant ? 76 : 26),
    baseTint: opts.baseTint ?? null,
  };
}

/** 觸發開火後座力與微縮放反衝 */
export function triggerProceduralRecoil(
  state: ProceduralMotionState,
  fireDir: number,
  heavy = false
): void {
  const dir = fireDir >= 0 ? 1 : -1;
  const kickX = state.isStationary ? 0 : heavy ? 7.5 : 4.5;
  const kickAngle = state.isStationary ? 0 : heavy ? 5.2 : 3.0;
  state.recoilX = -dir * kickX;
  state.recoilAngle = -dir * kickAngle;
  state.pulseScale = Math.max(state.pulseScale, heavy ? 0.065 : 0.035);
}

/** 觸發受擊白閃與擊退震盪 */
export function triggerProceduralHit(
  state: ProceduralMotionState,
  knockbackDir: number,
  isGiant: boolean
): void {
  state.hitFlashMs = 115;
  state.shakeMaxMs = isGiant ? 175 : 155;
  state.shakeTimeMs = state.shakeMaxMs;
  state.shakeAmp = state.isStationary ? 2.5 : isGiant ? 4.2 : 5.6;
  if (!state.isStationary && knockbackDir !== 0) {
    const dir = knockbackDir > 0 ? 1 : -1;
    state.recoilX += dir * (isGiant ? 4.5 : 7.0);
    state.recoilAngle += dir * (isGiant ? 3.2 : 5.0);
  }
  state.pulseScale = Math.max(state.pulseScale, isGiant ? 0.045 : 0.055);
}

/** 觸發必殺技蓄力光環與能量匯聚 */
export function startProceduralSpecialCharge(
  state: ProceduralMotionState,
  durationMs: number,
  color: number
): void {
  if (state.chargeMs > 0) return;
  state.chargeMaxMs = Math.max(120, durationMs);
  state.chargeMs = state.chargeMaxMs;
  state.chargeColor = color;
  state.chargeMoteAccumMs = 0;
}

/** 觸發必殺技釋放：縮放脈衝＋爆發粒子 */
export function triggerProceduralSpecialBurst(
  state: ProceduralMotionState,
  x: number,
  y: number,
  primaryColor: number,
  accentColor: number,
  particlePool: PixelParticlePool
): void {
  state.chargeMs = 0;
  state.pulseScale = state.isGiant ? 0.14 : 0.11;
  particlePool.spawnSpecialBurst(x, y, primaryColor, accentColor, state.isGiant);
}

/**
 * 單幀更新單位程式化動態（零配置）：
 * - 透過 lastAppliedOffsetX 還原邏輯座標，確保後座力／震盪絕唔造成位置漂移或抖動
 * - 平滑阻尼步行起伏與前傾角度
 * - 繪製蓄力光環至共享 auraGraphics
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
  particlePool: PixelParticlePool | null
): void {
  if (!sprite.active) return;

  const dt = Math.min(deltaMs, 50) * 0.001;
  // 先還原上幀附加嘅水平位移，取得精確邏輯 X
  const logicalX = sprite.x - state.lastAppliedOffsetX;

  // 1. 平滑混合移動／待機權重，避免啟停瞬間跳變
  const targetWalk = isMoving && !state.isStationary ? 1 : 0;
  const walkAlpha = 1 - Math.exp(-dt * 12);
  state.walkBlend += (targetWalk - state.walkBlend) * walkAlpha;

  const freq = state.isFlying ? 6.2 : state.isGiant ? 7.6 : 12.4;
  state.phase += dt * (state.isFlying ? freq : freq * (0.28 + 0.72 * state.walkBlend));

  let bobY = 0;
  let targetLean = 0;
  let stretchY = 0;

  if (state.isStationary) {
    bobY = 0;
    targetLean = 0;
    stretchY = 0;
  } else if (state.isFlying) {
    bobY = Math.sin(state.phase) * 4.5;
    targetLean = facingDir * (2.5 + 4.0 * state.walkBlend);
    stretchY = Math.sin(state.phase * 1.5) * 0.015;
  } else {
    const stride = Math.abs(Math.sin(state.phase));
    const maxBob = state.isGiant ? 4.4 : 3.2;
    bobY = stride * maxBob * state.walkBlend;
    const strideSwing = Math.sin(state.phase) * (state.isGiant ? 1.4 : 1.8) * state.walkBlend;
    targetLean = facingDir * (state.isGiant ? 3.4 : 4.8) * state.walkBlend + strideSwing;
    const idleBreathe = Math.sin(state.phase * 1.4) * (state.isGiant ? 0.014 : 0.018) * (1 - state.walkBlend);
    const stepSquash = (stride - 0.5) * (state.isGiant ? 0.038 : 0.028) * state.walkBlend;
    stretchY = idleBreathe + stepSquash;
  }

  // 平滑阻尼前傾角與起伏
  const leanDamp = 1 - Math.exp(-dt * 14);
  state.leanAngle += (targetLean - state.leanAngle) * leanDamp;
  state.bobOffset += (bobY - state.bobOffset) * (1 - Math.exp(-dt * 18));

  // 2. 後座力與縮放脈衝指數衰減回彈
  const recoilDecay = Math.exp(-dt * 14);
  state.recoilX *= recoilDecay;
  state.recoilAngle *= recoilDecay;
  if (Math.abs(state.recoilX) < 0.05) state.recoilX = 0;
  if (Math.abs(state.recoilAngle) < 0.05) state.recoilAngle = 0;

  state.pulseScale *= Math.exp(-dt * 11);
  if (state.pulseScale < 0.002) state.pulseScale = 0;

  // 3. 受擊擊退震盪（衰減高頻橫向震動）
  let shakeX = 0;
  if (state.shakeTimeMs > 0) {
    state.shakeTimeMs = Math.max(0, state.shakeTimeMs - deltaMs);
    const ratio = state.shakeTimeMs / state.shakeMaxMs;
    shakeX = Math.sin(state.shakeTimeMs * 0.095) * state.shakeAmp * ratio;
  }

  // 4. 受擊白閃管理（無重疊計時器閃爍）
  if (state.hitFlashMs > 0) {
    state.hitFlashMs = Math.max(0, state.hitFlashMs - deltaMs);
    if (!state.hitFlashActive) {
      sprite.setTintFill(PALETTE_HEX.PURE_WHITE);
      state.hitFlashActive = true;
    }
  } else if (state.hitFlashActive) {
    if (state.baseTint !== null) {
      sprite.setTint(state.baseTint);
    } else {
      sprite.clearTint();
    }
    state.hitFlashActive = false;
  }

  // 5. 必殺技蓄力光環與能量匯聚粒子
  let chargeSwell = 0;
  if (state.chargeMs > 0) {
    state.chargeMs = Math.max(0, state.chargeMs - deltaMs);
    const progress = 1 - state.chargeMs / state.chargeMaxMs;
    const pulse = 0.5 + 0.5 * Math.sin(progress * Math.PI * 6);
    chargeSwell = (0.025 + progress * 0.045) * (0.7 + 0.3 * pulse);

    const auraY = baseY - state.heightOffsetY;
    if (auraGraphics) {
      const baseRadius = state.isGiant ? 34 : 18;
      const outerR = baseRadius * (1.25 - progress * 0.45) + pulse * 3;
      const innerR = Math.max(4, outerR * 0.52);
      auraGraphics.lineStyle(state.isGiant ? 3 : 2, state.chargeColor, 0.35 + progress * 0.55);
      auraGraphics.strokeCircle(logicalX, auraY, outerR);
      auraGraphics.lineStyle(1.5, PALETTE_HEX.PURE_WHITE, 0.45 + progress * 0.45);
      auraGraphics.strokeCircle(logicalX, auraY, innerR);
      auraGraphics.fillStyle(state.chargeColor, 0.14 + progress * 0.16);
      auraGraphics.fillCircle(logicalX, auraY, innerR);
    }

    if (particlePool) {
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

  // 6. 套用最終平滑變換（寫回 logicalX + totalOffsetX 並記錄 lastAppliedOffsetX）
  const totalOffsetX = state.recoilX + shakeX;
  sprite.x = logicalX + totalOffsetX;
  state.lastAppliedOffsetX = totalOffsetX;
  sprite.y = baseY - state.bobOffset;
  sprite.setAngle(state.leanAngle + state.recoilAngle);

  const scaleMultX = 1 - stretchY * 0.5 + state.pulseScale + chargeSwell;
  const scaleMultY = 1 + stretchY + state.pulseScale + chargeSwell;
  sprite.setScale(state.baseScaleX * scaleMultX, state.baseScaleY * scaleMultY);

  if (shadow.active) {
    shadow.x = logicalX;
    const shadowScaleFactor = Math.max(0.75, 1 - state.bobOffset * 0.025);
    shadow.setScale(state.baseShadowScale * shadowScaleFactor);
  }
}
