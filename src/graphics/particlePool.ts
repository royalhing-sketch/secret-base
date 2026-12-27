import Phaser from 'phaser';
import { PALETTE_HEX } from '../config';

export type ParticleShape = 'pixel' | 'streak' | 'ring' | 'bubble' | 'diamond';

interface ParticleSlot {
  active: boolean;
  shape: ParticleShape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  lifeMs: number;
  maxLifeMs: number;
  size: number;
  endSize: number;
  color: number;
  secondaryColor: number;
  alpha: number;
  wobblePhase: number;
  wobbleAmp: number;
  targetX: number;
  targetY: number;
  pullStrength: number;
}

/**
 * 零配置對象池像素粒子系統（嚴格遵守 16 色色板與上限控管）。
 * 單一 Graphics 批次繪製，避免熱迴圈記憶體配置與過多 DisplayObject 開銷。
 */
export class PixelParticlePool {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly slots: ParticleSlot[];
  private readonly capacity: number;
  private particleScale = 1;
  private activeCount = 0;
  private cursor = 0;
  private rngState = 0x517cc1b7;

  constructor(scene: Phaser.Scene, capacity: number, depth: number) {
    this.capacity = Math.max(16, capacity);
    this.graphics = scene.add.graphics().setDepth(depth);
    this.slots = new Array<ParticleSlot>(this.capacity);
    for (let i = 0; i < this.capacity; i += 1) {
      this.slots[i] = {
        active: false,
        shape: 'pixel',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        drag: 1,
        lifeMs: 0,
        maxLifeMs: 1,
        size: 2,
        endSize: 1,
        color: PALETTE_HEX.PURE_WHITE,
        secondaryColor: PALETTE_HEX.GOLD_BRIGHT,
        alpha: 1,
        wobblePhase: 0,
        wobbleAmp: 0,
        targetX: 0,
        targetY: 0,
        pullStrength: 0,
      };
    }
  }

  private nextRand(): number {
    let x = this.rngState | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return ((x >>> 0) % 10000) * 0.0001;
  }

  public setParticleScale(scale: number): void {
    this.particleScale = Math.max(0, Math.min(1, scale));
  }

  private getEffectiveCapacity(): number {
    if (this.particleScale <= 0) return 0;
    return Math.max(4, Math.round(this.capacity * this.particleScale));
  }

  private scaleCount(baseCount: number): number {
    if (this.particleScale <= 0 || baseCount <= 0) return 0;
    if (this.particleScale >= 0.99) return baseCount;
    return Math.max(1, Math.round(baseCount * this.particleScale));
  }

  private acquireSlot(): ParticleSlot | null {
    // 優先搵空槽；若已滿則直接拒收（嚴格控管上限並套用畫質倍率）
    if (this.activeCount >= this.getEffectiveCapacity()) return null;
    for (let i = 0; i < this.capacity; i += 1) {
      const idx = (this.cursor + i) % this.capacity;
      const slot = this.slots[idx];
      if (slot && !slot.active) {
        this.cursor = (idx + 1) % this.capacity;
        slot.active = true;
        this.activeCount += 1;
        return slot;
      }
    }
    return null;
  }

  public getActiveCount(): number {
    return this.activeCount;
  }

  public clear(): void {
    for (let i = 0; i < this.capacity; i += 1) {
      const slot = this.slots[i];
      if (slot) slot.active = false;
    }
    this.activeCount = 0;
    this.graphics.clear();
  }

  public destroy(): void {
    this.clear();
    this.graphics.destroy();
  }

  /** 開火槍口／砲口火花粒子（方向性噴射＋亮芯） */
  public spawnMuzzleParticles(
    x: number,
    y: number,
    dir: number,
    heavy = false
  ): void {
    const core = this.acquireSlot();
    if (core) {
      core.shape = 'diamond';
      core.x = x;
      core.y = y;
      core.vx = dir * 24;
      core.vy = 0;
      core.gravity = 0;
      core.drag = 0.85;
      core.lifeMs = heavy ? 130 : 95;
      core.maxLifeMs = core.lifeMs;
      core.size = heavy ? 7 : 5;
      core.endSize = 1;
      core.color = PALETTE_HEX.PURE_WHITE;
      core.secondaryColor = PALETTE_HEX.GOLD_BRIGHT;
      core.alpha = 0.95;
      core.wobblePhase = 0;
      core.wobbleAmp = 0;
      core.pullStrength = 0;
    }

    const sparkCount = this.scaleCount(heavy ? 7 : 4);
    for (let i = 0; i < sparkCount; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const spread = (this.nextRand() - 0.5) * 1.1;
      const speed = (heavy ? 120 : 90) + this.nextRand() * (heavy ? 130 : 85);
      s.shape = i % 2 === 0 ? 'streak' : 'pixel';
      s.x = x;
      s.y = y + (this.nextRand() - 0.5) * 4;
      s.vx = Math.cos(spread) * speed * dir;
      s.vy = Math.sin(spread) * speed - 10;
      s.gravity = 190;
      s.drag = 0.93;
      s.lifeMs = 130 + this.nextRand() * 140;
      s.maxLifeMs = s.lifeMs;
      s.size = heavy ? 3 : 2;
      s.endSize = 1;
      s.color = i === 0 ? PALETTE_HEX.PURE_WHITE : i % 2 === 0 ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.AMBER_ORANGE;
      s.secondaryColor = PALETTE_HEX.AMBER_ORANGE;
      s.alpha = 0.95;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 受擊火花飛濺粒子（帶擊退方向性＋批22 強化亮芯與熱火花飛散） */
  public spawnHitSparks(
    x: number,
    y: number,
    knockbackDir: number,
    heavy = false
  ): void {
    const baseDir = knockbackDir === 0 ? 1 : knockbackDir;

    // 命中亮芯閃點（零配置物件池）
    const flash = this.acquireSlot();
    if (flash) {
      flash.shape = 'diamond';
      flash.x = x;
      flash.y = y;
      flash.vx = baseDir * 14;
      flash.vy = -8;
      flash.gravity = 0;
      flash.drag = 0.84;
      flash.lifeMs = heavy ? 145 : 105;
      flash.maxLifeMs = flash.lifeMs;
      flash.size = heavy ? 8 : 5.5;
      flash.endSize = 1;
      flash.color = PALETTE_HEX.PURE_WHITE;
      flash.secondaryColor = PALETTE_HEX.GOLD_BRIGHT;
      flash.alpha = 0.96;
      flash.wobblePhase = 0;
      flash.wobbleAmp = 0;
      flash.pullStrength = 0;
    }

    if (heavy) {
      const ring = this.acquireSlot();
      if (ring) {
        ring.shape = 'ring';
        ring.x = x;
        ring.y = y;
        ring.vx = 0;
        ring.vy = 0;
        ring.gravity = 0;
        ring.drag = 1;
        ring.lifeMs = 190;
        ring.maxLifeMs = 190;
        ring.size = 4;
        ring.endSize = 20;
        ring.color = PALETTE_HEX.GOLD_BRIGHT;
        ring.secondaryColor = PALETTE_HEX.PURE_WHITE;
        ring.alpha = 0.82;
        ring.wobblePhase = 0;
        ring.wobbleAmp = 0;
        ring.pullStrength = 0;
      }
    }

    const count = this.scaleCount(heavy ? 13 : 8);
    for (let i = 0; i < count; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const angle = (this.nextRand() - 0.5) * 2.4;
      const speed = (heavy ? 115 : 82) + this.nextRand() * (heavy ? 145 : 120);
      s.shape = i % 2 === 0 ? 'streak' : i % 5 === 0 ? 'diamond' : 'pixel';
      s.x = x + (this.nextRand() - 0.5) * 6;
      s.y = y + (this.nextRand() - 0.5) * 8;
      s.vx = Math.cos(angle) * speed * baseDir;
      s.vy = Math.sin(angle) * speed - 52;
      s.gravity = 310;
      s.drag = 0.93;
      s.lifeMs = (heavy ? 200 : 170) + this.nextRand() * 200;
      s.maxLifeMs = s.lifeMs;
      s.size = heavy ? 3.2 : 2.2;
      s.endSize = 1;
      s.color =
        i % 4 === 0
          ? PALETTE_HEX.PURE_WHITE
          : i % 2 === 0
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.AMBER_ORANGE;
      s.secondaryColor = PALETTE_HEX.CRIMSON_RED;
      s.alpha = 0.96;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 必殺技蓄力收斂粒子（由外向核心匯聚） */
  public spawnChargeMotes(
    cx: number,
    cy: number,
    color: number,
    radius: number,
    count = 3
  ): void {
    const scaledCount = this.scaleCount(count);
    for (let i = 0; i < scaledCount; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const angle = this.nextRand() * Math.PI * 2;
      const r = radius * (0.75 + this.nextRand() * 0.55);
      s.shape = i % 2 === 0 ? 'diamond' : 'pixel';
      s.x = cx + Math.cos(angle) * r;
      s.y = cy + Math.sin(angle) * r;
      // 切向微旋＋向內拉力
      s.vx = -Math.sin(angle) * 26;
      s.vy = Math.cos(angle) * 26;
      s.gravity = 0;
      s.drag = 0.92;
      s.lifeMs = 240 + this.nextRand() * 140;
      s.maxLifeMs = s.lifeMs;
      s.size = 2.5;
      s.endSize = 1;
      s.color = i === 0 ? PALETTE_HEX.PURE_WHITE : color;
      s.secondaryColor = color;
      s.alpha = 0.9;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.targetX = cx;
      s.targetY = cy;
      s.pullStrength = 10.5;
    }
  }

  /** 必殺技爆發衝擊波與放射粒子 */
  public spawnSpecialBurst(
    x: number,
    y: number,
    primaryColor: number,
    accentColor: number,
    isGiant = false
  ): void {
    const ring = this.acquireSlot();
    if (ring) {
      ring.shape = 'ring';
      ring.x = x;
      ring.y = y;
      ring.vx = 0;
      ring.vy = 0;
      ring.gravity = 0;
      ring.drag = 1;
      ring.lifeMs = isGiant ? 340 : 260;
      ring.maxLifeMs = ring.lifeMs;
      ring.size = isGiant ? 10 : 6;
      ring.endSize = isGiant ? 52 : 30;
      ring.color = primaryColor;
      ring.secondaryColor = PALETTE_HEX.PURE_WHITE;
      ring.alpha = 0.92;
      ring.wobblePhase = 0;
      ring.wobbleAmp = 0;
      ring.pullStrength = 0;
    }

    const burstCount = this.scaleCount(isGiant ? 16 : 10);
    for (let i = 0; i < burstCount; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const angle = (Math.PI * 2 * i) / burstCount + (this.nextRand() - 0.5) * 0.25;
      const speed = (isGiant ? 130 : 90) + this.nextRand() * (isGiant ? 140 : 90);
      s.shape = i % 3 === 0 ? 'diamond' : 'streak';
      s.x = x;
      s.y = y;
      s.vx = Math.cos(angle) * speed;
      s.vy = Math.sin(angle) * speed;
      s.gravity = 40;
      s.drag = 0.91;
      s.lifeMs = (isGiant ? 280 : 220) + this.nextRand() * 170;
      s.maxLifeMs = s.lifeMs;
      s.size = isGiant ? 4 : 3;
      s.endSize = 1;
      s.color =
        i % 3 === 0
          ? PALETTE_HEX.PURE_WHITE
          : i % 2 === 0
            ? primaryColor
            : accentColor;
      s.secondaryColor = accentColor;
      s.alpha = 0.95;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 巨大機甲／怪獸重踏落腳地面塵土粒子（零配置，自動跟隨畫質 particleScale 降級） */
  public spawnFootstepDust(
    x: number,
    y: number,
    facingDir: number,
    isGiant = true
  ): void {
    const count = this.scaleCount(isGiant ? 6 : 3);
    if (count <= 0) return;
    const footSpread = isGiant ? 20 : 8;
    for (let i = 0; i < count; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const side = i % 2 === 0 ? -1 : 1;
      const speedX = (isGiant ? 28 : 16) + this.nextRand() * (isGiant ? 48 : 24);
      s.shape = i === 0 && isGiant ? 'streak' : 'pixel';
      s.x = x + side * (footSpread * (0.35 + this.nextRand() * 0.65)) - facingDir * 4;
      s.y = y - 1 - this.nextRand() * 3;
      s.vx = side * speedX - facingDir * 10;
      s.vy = -(isGiant ? 18 : 10) - this.nextRand() * (isGiant ? 26 : 14);
      s.gravity = isGiant ? 95 : 70;
      s.drag = 0.91;
      s.lifeMs = (isGiant ? 260 : 180) + this.nextRand() * (isGiant ? 180 : 110);
      s.maxLifeMs = s.lifeMs;
      s.size = isGiant ? 3.5 + this.nextRand() * 2 : 2;
      s.endSize = isGiant ? 1.5 : 1;
      s.color =
        i % 3 === 0
          ? PALETTE_HEX.SILVER_MIST
          : i % 2 === 0
            ? PALETTE_HEX.EARTH_LIGHT
            : PALETTE_HEX.EARTH_MID;
      s.secondaryColor = PALETTE_HEX.EARTH_DARK;
      s.alpha = isGiant ? 0.78 : 0.6;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 五合一戰隊載具履帶塵土／輪胎尾煙或飛行噴射尾跡（零配置，自動跟隨畫質 particleScale 降級） */
  public spawnVehicleTrail(
    x: number,
    y: number,
    facingDir: number,
    isAir: boolean,
    accentColor = PALETTE_HEX.CYBER_CYAN
  ): void {
    const count = this.scaleCount(2);
    if (count <= 0) return;
    const rearX = x - facingDir * (isAir ? 15 : 14);
    for (let i = 0; i < count; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      if (isAir) {
        s.shape = i === 0 ? 'streak' : 'pixel';
        s.x = rearX - facingDir * (this.nextRand() * 4);
        s.y = y + (this.nextRand() - 0.5) * 4;
        s.vx = -facingDir * (58 + this.nextRand() * 42);
        s.vy = (this.nextRand() - 0.5) * 14;
        s.gravity = 0;
        s.drag = 0.9;
        s.lifeMs = 110 + this.nextRand() * 80;
        s.maxLifeMs = s.lifeMs;
        s.size = i === 0 ? 2.6 : 1.8;
        s.endSize = 1;
        s.color = i === 0 ? PALETTE_HEX.PURE_WHITE : accentColor;
        s.secondaryColor = accentColor;
        s.alpha = 0.72;
      } else {
        s.shape = 'pixel';
        s.x = rearX + (this.nextRand() - 0.5) * 6;
        s.y = y - 1 - this.nextRand() * 2.5;
        s.vx = -facingDir * (20 + this.nextRand() * 26);
        s.vy = -(5 + this.nextRand() * 12);
        s.gravity = 55;
        s.drag = 0.91;
        s.lifeMs = 170 + this.nextRand() * 110;
        s.maxLifeMs = s.lifeMs;
        s.size = 2.2 + this.nextRand() * 1.4;
        s.endSize = 1;
        s.color = i === 0 ? PALETTE_HEX.EARTH_LIGHT : PALETTE_HEX.SILVER_MIST;
        s.secondaryColor = PALETTE_HEX.EARTH_MID;
        s.alpha = 0.62;
      }
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 受擊格擋閃光與防禦火花（青白護盾波紋＋彈反火星） */
  public spawnBlockFlash(
    x: number,
    y: number,
    facingDir: number,
    isGiant = false
  ): void {
    const dir = facingDir >= 0 ? 1 : -1;
    const shieldX = x + dir * (isGiant ? 22 : 11);
    const ring = this.acquireSlot();
    if (ring) {
      ring.shape = 'ring';
      ring.x = shieldX;
      ring.y = y;
      ring.vx = 0;
      ring.vy = 0;
      ring.gravity = 0;
      ring.drag = 1;
      ring.lifeMs = isGiant ? 220 : 180;
      ring.maxLifeMs = ring.lifeMs;
      ring.size = isGiant ? 8 : 5;
      ring.endSize = isGiant ? 28 : 18;
      ring.color = PALETTE_HEX.CYBER_CYAN;
      ring.secondaryColor = PALETTE_HEX.PURE_WHITE;
      ring.alpha = 0.95;
      ring.wobblePhase = 0;
      ring.wobbleAmp = 0;
      ring.pullStrength = 0;
    }

    const sparkCount = this.scaleCount(isGiant ? 6 : 4);
    for (let i = 0; i < sparkCount; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const spread = (this.nextRand() - 0.5) * 2.4;
      const speed = (isGiant ? 95 : 70) + this.nextRand() * 85;
      s.shape = i % 2 === 0 ? 'streak' : 'diamond';
      s.x = shieldX;
      s.y = y + (this.nextRand() - 0.5) * 8;
      s.vx = Math.cos(spread) * speed * dir;
      s.vy = Math.sin(spread) * speed - 20;
      s.gravity = 180;
      s.drag = 0.92;
      s.lifeMs = 130 + this.nextRand() * 110;
      s.maxLifeMs = s.lifeMs;
      s.size = isGiant ? 3 : 2;
      s.endSize = 1;
      s.color = i === 0 ? PALETTE_HEX.PURE_WHITE : PALETTE_HEX.CYBER_CYAN;
      s.secondaryColor = PALETTE_HEX.GOLD_BRIGHT;
      s.alpha = 0.95;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 工場偶發焊接火花（帶重力與暖橘亮色） */
  public spawnFactorySparks(x: number, y: number, count = 4): void {
    const scaledCount = this.scaleCount(count);
    for (let i = 0; i < scaledCount; i += 1) {
      const s = this.acquireSlot();
      if (!s) break;
      const angle = -Math.PI * 0.85 + this.nextRand() * Math.PI * 0.7;
      const speed = 28 + this.nextRand() * 55;
      s.shape = i === 0 ? 'streak' : 'pixel';
      s.x = x + (this.nextRand() - 0.5) * 4;
      s.y = y;
      s.vx = Math.cos(angle) * speed;
      s.vy = Math.sin(angle) * speed - 12;
      s.gravity = 210;
      s.drag = 0.95;
      s.lifeMs = 260 + this.nextRand() * 240;
      s.maxLifeMs = s.lifeMs;
      s.size = i === 0 ? 2 : 1.6;
      s.endSize = 1;
      s.color = i === 0 ? PALETTE_HEX.PURE_WHITE : i % 2 === 0 ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.AMBER_ORANGE;
      s.secondaryColor = PALETTE_HEX.AMBER_ORANGE;
      s.alpha = 0.9;
      s.wobblePhase = 0;
      s.wobbleAmp = 0;
      s.pullStrength = 0;
    }
  }

  /** 保健室／研究室培養槽上升氣泡 */
  public spawnCultureBubble(
    x: number,
    y: number,
    riseHeightPx: number,
    color: number
  ): void {
    const s = this.acquireSlot();
    if (!s) return;
    const riseSpeed = 14 + this.nextRand() * 10;
    const lifeMs = Math.max(450, (riseHeightPx / riseSpeed) * 1000);
    s.shape = 'bubble';
    s.x = x + (this.nextRand() - 0.5) * 8;
    s.y = y;
    s.vx = 0;
    s.vy = -riseSpeed;
    s.gravity = 0;
    s.drag = 1;
    s.lifeMs = lifeMs;
    s.maxLifeMs = lifeMs;
    s.size = 1.6 + this.nextRand() * 1.4;
    s.endSize = s.size + 0.6;
    s.color = color;
    s.secondaryColor = PALETTE_HEX.PURE_WHITE;
    s.alpha = 0.72;
    s.wobblePhase = this.nextRand() * Math.PI * 2;
    s.wobbleAmp = 6 + this.nextRand() * 5;
    s.pullStrength = 0;
  }

  /** 零配置熱迴圈：更新並批次繪製全部活躍粒子 */
  public update(deltaMs: number): void {
    const g = this.graphics;
    if (this.activeCount === 0) {
      return;
    }
    g.clear();

    const dt = Math.min(deltaMs, 50) * 0.001;
    const dragStep = dt * 60;
    let alive = 0;

    for (let i = 0; i < this.capacity; i += 1) {
      const s = this.slots[i];
      if (!s || !s.active) continue;

      s.lifeMs -= deltaMs;
      if (s.lifeMs <= 0) {
        s.active = false;
        continue;
      }

      alive += 1;
      const t = 1 - s.lifeMs / s.maxLifeMs;

      if (s.pullStrength > 0) {
        const dx = s.targetX - s.x;
        const dy = s.targetY - s.y;
        s.vx += dx * s.pullStrength * dt;
        s.vy += dy * s.pullStrength * dt;
      }

      if (s.gravity !== 0) {
        s.vy += s.gravity * dt;
      }
      if (s.drag < 1) {
        const factor = Math.pow(s.drag, dragStep);
        s.vx *= factor;
        s.vy *= factor;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.wobbleAmp > 0) {
        s.wobblePhase += dt * 4.5;
        s.x += Math.sin(s.wobblePhase) * s.wobbleAmp * dt;
      }

      const fade = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      const curAlpha = s.alpha * Math.max(0, Math.min(1, fade));
      const curSize = s.size + (s.endSize - s.size) * t;

      if (s.shape === 'pixel') {
        g.fillStyle(s.color, curAlpha);
        const half = curSize * 0.5;
        g.fillRect(s.x - half, s.y - half, curSize, curSize);
      } else if (s.shape === 'streak') {
        const tailX = s.x - s.vx * 0.028;
        const tailY = s.y - s.vy * 0.028;
        g.lineStyle(Math.max(1, curSize * 0.7), s.color, curAlpha);
        g.lineBetween(tailX, tailY, s.x, s.y);
      } else if (s.shape === 'diamond') {
        const r = Math.max(1, curSize);
        g.fillStyle(s.color, curAlpha);
        g.fillRect(s.x - r * 0.5, s.y - r * 0.5, r, r);
        g.fillStyle(s.secondaryColor, curAlpha * 0.65);
        g.fillRect(s.x - r, s.y - 0.5, r * 2, 1);
        g.fillRect(s.x - 0.5, s.y - r, 1, r * 2);
      } else if (s.shape === 'ring') {
        g.lineStyle(2, s.color, curAlpha);
        g.strokeCircle(s.x, s.y, curSize);
        g.lineStyle(1, s.secondaryColor, curAlpha * 0.75);
        g.strokeCircle(s.x, s.y, Math.max(1, curSize * 0.65));
      } else {
        // bubble
        g.lineStyle(1, s.color, curAlpha);
        g.strokeCircle(s.x, s.y, curSize);
        g.fillStyle(s.secondaryColor, curAlpha * 0.8);
        g.fillRect(s.x - curSize * 0.45, s.y - curSize * 0.45, 1, 1);
      }
    }

    this.activeCount = alive;
    if (alive === 0) {
      g.clear();
    }
  }
}
