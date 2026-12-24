import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE_HEX } from '../config';
import { RoomId } from '../data/rooms';
import { RoomInstance } from '../systems/roomSystem';
import { PixelParticlePool } from './particlePool';

interface RoomMotionNode {
  type: RoomId;
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
  sparkTimerMs: number;
  arcFlashMs: number;
  bubbleTimerMs: number;
}

/**
 * 地下設施房間微動態渲染器（單一 Graphics 批次繪製、熱迴圈零配置）：
 * - 司令室：雷達掃描旋轉＋雙監控螢幕掃描線＋中央全息指揮桌光暈脈衝
 * - 保安室：雷達掃描旋轉＋警戒狀態指示燈＋監控牆微閃
 * - 動力室：發電機脈衝光暈＋旋轉核心線圈
 * - 輔助動力室：旋轉核心線圈＋蓄電池組間偶發高壓電弧
 * - 保健室／研究室：培養槽上升氣泡（透過對象池粒子）＋紅十字燈箱微光
 * - 倉庫／保養所／糧倉：暖色工業燈／檯燈柔和呼吸光暈
 * - 尋問室：單盞懸吊燈光錐微幅搖曳與偶發閃爍
 * - 格納庫：雙側工業警示燈交替閃爍＋底層暖色投射燈呼吸
 * - 工場：熔爐餘溫脈衝＋偶發焊接火花與電弧閃光
 * - 全室警報狀態（underAlert）：頂部猩紅警戒燈帶脈衝
 */
export class RoomMicroMotionRenderer {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly nodes: RoomMotionNode[] = [];
  private rngState = 0x243f6a88;
  private enabled = true;
  private updateIntervalMs = 0;
  private accumMs = 0;

  constructor(scene: Phaser.Scene, depth = 4110) {
    this.graphics = scene.add.graphics().setDepth(depth);
  }

  private nextRand(): number {
    let x = this.rngState | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return ((x >>> 0) % 10000) * 0.0001;
  }

  /** 當房間建造／完工／修復／拆除／讀檔時同步活躍微動態節點 */
  public syncRooms(
    rooms: readonly RoomInstance[],
    mapOriginX: number,
    mapOriginY: number
  ): void {
    this.nodes.length = 0;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const baseOy = mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;

    for (let i = 0; i < rooms.length; i += 1) {
      const room = rooms[i];
      if (!room || room.status !== 'operational') continue;

      const x = mapOriginX + room.tx * tw;
      const y = baseOy + room.ty * th;
      const w = room.width * tw;
      const h = room.height * th;
      const phase = ((room.id * 1.618 + room.tx * 0.37 + room.ty * 0.53) % 6.283);

      this.nodes.push({
        type: room.type,
        x,
        y,
        w,
        h,
        phase,
        sparkTimerMs: 900 + ((room.id * 431) % 1600),
        arcFlashMs: 0,
        bubbleTimerMs: 260 + ((room.id * 197) % 450),
      });
    }

    if (this.nodes.length === 0) {
      this.graphics.clear();
    }
  }

  public setQuality(enabled: boolean, updateIntervalMs = 0): void {
    this.enabled = enabled;
    this.updateIntervalMs = Math.max(0, updateIntervalMs);
    this.accumMs = 0;
    if (!this.enabled) {
      this.graphics.clear();
    }
  }

  public clear(): void {
    this.nodes.length = 0;
    this.graphics.clear();
  }

  public destroy(): void {
    this.clear();
    this.graphics.destroy();
  }

  /** 零配置熱迴圈：更新並繪製所有運作中房間嘅微動態 */
  public update(
    deltaMs: number,
    nowMs: number,
    roomParticlePool: PixelParticlePool,
    underAlert: boolean
  ): void {
    if (!this.enabled) return;
    const count = this.nodes.length;
    if (count === 0) return;

    let stepDelta = deltaMs;
    if (this.updateIntervalMs > 0) {
      this.accumMs += deltaMs;
      if (this.accumMs < this.updateIntervalMs) return;
      stepDelta = Math.min(this.accumMs, 250);
      this.accumMs = 0;
    }

    const g = this.graphics;
    g.clear();

    for (let i = 0; i < count; i += 1) {
      const n = this.nodes[i];
      if (!n) continue;

      switch (n.type) {
        case 'command': {
          const radarR = Math.min(13, n.h * 0.19);
          this.drawRadarSweep(
            g,
            n.x + n.w * 0.82,
            n.y + n.h * 0.35,
            radarR,
            nowMs,
            n.phase,
            underAlert
          );
          this.drawMonitorScreen(
            g,
            n.x + n.w * 0.16,
            n.y + n.h * 0.19,
            Math.min(30, n.w * 0.18),
            Math.min(14, n.h * 0.21),
            nowMs,
            n.phase,
            PALETTE_HEX.CYBER_CYAN,
            underAlert
          );
          this.drawMonitorScreen(
            g,
            n.x + n.w * 0.42,
            n.y + n.h * 0.19,
            Math.min(28, n.w * 0.17),
            Math.min(14, n.h * 0.21),
            nowMs,
            n.phase + 2.1,
            PALETTE_HEX.EMERALD_GREEN,
            underAlert
          );
          // 中央全息指揮桌光暈與掃描環微動態
          const holoPulse = 0.5 + 0.5 * Math.sin(nowMs * 0.004 + n.phase);
          const holoX = n.x + n.w * 0.5;
          const holoY = n.y + n.h - 28;
          g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.1 + holoPulse * 0.12);
          g.fillEllipse(holoX, holoY, 26 + holoPulse * 4, 8);
          g.lineStyle(1, PALETTE_HEX.CYBER_CYAN, 0.35 + holoPulse * 0.35);
          g.strokeEllipse(holoX, holoY - holoPulse * 3, 22, 6);
          break;
        }
        case 'security': {
          const radarR = Math.min(12, n.h * 0.18);
          this.drawRadarSweep(
            g,
            n.x + n.w * 0.76,
            n.y + n.h * 0.34,
            radarR,
            nowMs,
            n.phase,
            underAlert
          );
          // 警戒狀態指示燈
          const blink = Math.sin(nowMs * (underAlert ? 0.014 : 0.004) + n.phase) > 0;
          g.fillStyle(
            underAlert ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN,
            blink ? 0.92 : 0.28
          );
          g.fillRect(n.x + 8, n.y + 8, 4, 4);
          // 監控牆微弱掃描線
          const cctvScanY = n.y + 15 + (((nowMs * 0.018 + n.phase * 10) % 20) + 20) % 20;
          g.fillStyle(
            underAlert ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.EMERALD_GREEN,
            0.22
          );
          g.fillRect(n.x + 13, cctvScanY, n.w * 0.44, 1.5);
          break;
        }
        case 'power':
        case 'aux_power': {
          const isAux = n.type === 'aux_power';
          this.drawGeneratorCore(
            g,
            n.x + n.w * 0.5,
            n.y + n.h * 0.47,
            Math.min(18, Math.min(n.w, n.h) * 0.24),
            nowMs,
            n.phase,
            isAux
          );
          if (isAux) {
            // 輔助動力室：左右高壓蓄電池組間偶發放電電弧
            n.sparkTimerMs -= stepDelta;
            if (n.sparkTimerMs <= 0) {
              n.sparkTimerMs = 1100 + this.nextRand() * 1400;
              n.arcFlashMs = 140;
            }
            if (n.arcFlashMs > 0) {
              n.arcFlashMs = Math.max(0, n.arcFlashMs - stepDelta);
              const ratio = n.arcFlashMs / 140;
              const cy = n.y + n.h * 0.47;
              const j1 = Math.sin(nowMs * 0.07 + n.phase) * 5;
              const j2 = Math.cos(nowMs * 0.09 + n.phase) * 5;
              g.lineStyle(1.8, PALETTE_HEX.CYBER_CYAN, 0.75 * ratio);
              g.lineBetween(n.x + 22, cy - 3, n.x + n.w * 0.38, cy + j1);
              g.lineBetween(n.x + n.w * 0.38, cy + j1, n.x + n.w * 0.62, cy + j2);
              g.lineBetween(n.x + n.w * 0.62, cy + j2, n.x + n.w - 22, cy - 2);
              g.lineStyle(1, PALETTE_HEX.PURE_WHITE, 0.9 * ratio);
              g.lineBetween(n.x + n.w * 0.38, cy + j1, n.x + n.w * 0.62, cy + j2);
            }
          }
          break;
        }
        case 'medical': {
          const tankX = n.x + n.w * 0.72;
          const tankTop = n.y + n.h * 0.22;
          const tankH = n.h * 0.5;
          this.drawCultureTankGlow(g, tankX, tankTop, 16, tankH, nowMs, n.phase, PALETTE_HEX.EMERALD_GREEN);
          // 紅十字燈箱柔和心跳微光
          const crossPulse = 0.08 + 0.08 * Math.sin(nowMs * 0.0032 + n.phase);
          g.fillStyle(PALETTE_HEX.CRIMSON_RED, crossPulse);
          g.fillCircle(n.x + n.w * 0.26, n.y + n.h * 0.28, 13);
          n.bubbleTimerMs -= stepDelta;
          if (n.bubbleTimerMs <= 0) {
            n.bubbleTimerMs = 420 + this.nextRand() * 340;
            roomParticlePool.spawnCultureBubble(
              tankX,
              tankTop + tankH - 3,
              tankH - 5,
              PALETTE_HEX.EMERALD_GREEN
            );
          }
          break;
        }
        case 'research': {
          const tankX = n.x + n.w * 0.24;
          const tankTop = n.y + n.h * 0.22;
          const tankH = n.h * 0.52;
          this.drawCultureTankGlow(g, tankX, tankTop, 16, tankH, nowMs, n.phase, PALETTE_HEX.CYBER_CYAN);
          n.bubbleTimerMs -= stepDelta;
          if (n.bubbleTimerMs <= 0) {
            n.bubbleTimerMs = 380 + this.nextRand() * 320;
            roomParticlePool.spawnCultureBubble(
              tankX,
              tankTop + tankH - 3,
              tankH - 5,
              PALETTE_HEX.CYBER_CYAN
            );
          }
          this.drawMonitorScreen(
            g,
            n.x + n.w * 0.58,
            n.y + n.h * 0.2,
            Math.min(28, n.w * 0.28),
            Math.min(14, n.h * 0.21),
            nowMs,
            n.phase + 1.3,
            PALETTE_HEX.CYBER_CYAN,
            underAlert
          );
          break;
        }
        case 'hangar': {
          this.drawHangarWarningLights(g, n.x, n.y, n.w, n.h, nowMs, n.phase, underAlert);
          // 格納庫底層仰角暖光微幅呼吸
          const uplight = 0.07 + 0.06 * Math.sin(nowMs * 0.0028 + n.phase);
          g.fillStyle(PALETTE_HEX.AMBER_ORANGE, uplight);
          g.fillCircle(n.x + n.w * 0.5, n.y + n.h - 14, 24);
          break;
        }
        case 'factory': {
          const sparkX = n.x + n.w * 0.64;
          const sparkY = n.y + n.h * 0.62;
          // 微弱爐火餘溫脈衝
          const furnacePulse = 0.14 + 0.09 * Math.sin(nowMs * 0.0055 + n.phase);
          g.fillStyle(PALETTE_HEX.AMBER_ORANGE, furnacePulse);
          g.fillCircle(n.x + n.w * 0.28, n.y + n.h * 0.62, 11);

          n.sparkTimerMs -= stepDelta;
          if (n.sparkTimerMs <= 0) {
            n.sparkTimerMs = 1500 + this.nextRand() * 1900;
            n.arcFlashMs = 115;
            roomParticlePool.spawnFactorySparks(sparkX, sparkY, 4);
          }
          if (n.arcFlashMs > 0) {
            n.arcFlashMs = Math.max(0, n.arcFlashMs - stepDelta);
            const ratio = n.arcFlashMs / 115;
            g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.45 * ratio);
            g.fillCircle(sparkX, sparkY, 6 * ratio + 2);
            g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.85 * ratio);
            g.fillCircle(sparkX, sparkY, 2.5 * ratio + 1);
          }
          break;
        }
        case 'warehouse': {
          const hum = 0.06 + 0.04 * Math.sin(nowMs * 0.0024 + n.phase);
          g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, hum);
          g.fillCircle(n.x + n.w * 0.28, n.y + 13, 14);
          g.fillCircle(n.x + n.w * 0.74, n.y + 13, 13);
          break;
        }
        case 'rest': {
          const warmBreath = 0.09 + 0.06 * Math.sin(nowMs * 0.0022 + n.phase);
          g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, warmBreath);
          g.fillCircle(n.x + n.w * 0.58, n.y + n.h * 0.5, 18);
          break;
        }
        case 'granary': {
          const warmGlow = 0.07 + 0.04 * Math.sin(nowMs * 0.0021 + n.phase);
          g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, warmGlow);
          g.fillCircle(n.x + n.w * 0.5, n.y + 13, 13);
          break;
        }
        case 'interrogation': {
          // 單盞懸吊燈微幅搖曳與戲劇性光錐微閃
          const sway = Math.sin(nowMs * 0.0018 + n.phase) * 3.5;
          const flicker =
            Math.sin(nowMs * 0.029 + n.phase * 4.1) * Math.sin(nowMs * 0.008 + n.phase) > 0.82
              ? 0.05
              : 0.13;
          const topX = n.x + n.w * 0.5;
          const topY = n.y + 19;
          const botY = n.y + n.h - 9;
          g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, flicker);
          g.fillTriangle(topX, topY, topX - 30 + sway, botY, topX + 30 + sway, botY);
          break;
        }
        default:
          break;
      }

      // 警報狀態：運作中房間頂部微弱猩紅警戒脈衝條（不遮擋道具）
      if (underAlert) {
        const alertPulse = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(nowMs * 0.011 + n.phase));
        g.fillStyle(PALETTE_HEX.CRIMSON_RED, alertPulse);
        g.fillRect(n.x + 5, n.y + 6, n.w - 10, 3);
      }
    }
  }

  private drawRadarSweep(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    nowMs: number,
    phase: number,
    underAlert: boolean
  ): void {
    const color = underAlert ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN;
    const speed = underAlert ? 0.0048 : 0.0023;
    const angle = nowMs * speed + phase;

    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.62);
    g.fillCircle(cx, cy, radius);
    g.lineStyle(1, color, 0.55);
    g.strokeCircle(cx, cy, radius);
    g.lineStyle(1, color, 0.26);
    g.strokeCircle(cx, cy, radius * 0.52);

    // 十字刻度線
    g.lineBetween(cx - radius + 1, cy, cx + radius - 1, cy);
    g.lineBetween(cx, cy - radius + 1, cx, cy + radius - 1);

    // 掃描餘暉尾影（3 條遞減透明度線段，零配置）
    const rLine = radius - 1;
    g.lineStyle(1.5, color, 0.16);
    g.lineBetween(cx, cy, cx + Math.cos(angle - 0.55) * rLine, cy + Math.sin(angle - 0.55) * rLine);
    g.lineStyle(1.5, color, 0.34);
    g.lineBetween(cx, cy, cx + Math.cos(angle - 0.25) * rLine, cy + Math.sin(angle - 0.25) * rLine);
    g.lineStyle(1.5, PALETTE_HEX.PURE_WHITE, 0.85);
    g.lineBetween(cx, cy, cx + Math.cos(angle) * rLine, cy + Math.sin(angle) * rLine);

    // 雷達目標微點（隨掃描掃過時亮起）
    const blipAngle = phase * 1.7;
    const diff = Math.abs(Math.sin((angle - blipAngle) * 0.5));
    const blipAlpha = diff < 0.32 ? (1 - diff / 0.32) * 0.9 : 0.12;
    g.fillStyle(underAlert ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN, blipAlpha);
    g.fillRect(
      cx + Math.cos(blipAngle) * (radius * 0.58) - 1,
      cy + Math.sin(blipAngle) * (radius * 0.58) - 1,
      2,
      2
    );
  }

  private drawGeneratorCore(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    nowMs: number,
    phase: number,
    isAux: boolean
  ): void {
    const primary = isAux ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.GOLD_BRIGHT;
    const accent = isAux ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.AMBER_ORANGE;
    const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.0046 + phase);
    const spin = nowMs * (isAux ? 0.0042 : 0.0031) + phase;

    // 外環脈衝光暈
    g.fillStyle(primary, 0.12 + pulse * 0.14);
    g.fillCircle(cx, cy, radius + pulse * 3);
    g.lineStyle(1.5, accent, 0.45 + pulse * 0.35);
    g.strokeCircle(cx, cy, radius * 0.82);

    // 4 支旋轉核心線圈葉片
    const spokeR = radius * 0.72;
    g.lineStyle(2, primary, 0.78);
    for (let k = 0; k < 4; k += 1) {
      const a = spin + k * (Math.PI * 0.5);
      g.lineBetween(
        cx + Math.cos(a) * 3,
        cy + Math.sin(a) * 3,
        cx + Math.cos(a) * spokeR,
        cy + Math.sin(a) * spokeR
      );
    }

    // 中心高能核心
    g.fillStyle(primary, 0.65 + pulse * 0.3);
    g.fillCircle(cx, cy, 4 + pulse * 1.4);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.75 + pulse * 0.25);
    g.fillCircle(cx, cy, 2);
  }

  private drawCultureTankGlow(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    topY: number,
    w: number,
    h: number,
    nowMs: number,
    phase: number,
    color: number
  ): void {
    const shimmer = 0.16 + 0.08 * Math.sin(nowMs * 0.0034 + phase);
    const left = cx - w * 0.5;
    g.fillStyle(color, shimmer);
    g.fillRect(left, topY, w, h);
    g.lineStyle(1, color, 0.42);
    g.strokeRect(left, topY, w, h);
    // 左側玻璃高光條
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.25);
    g.fillRect(left + 2, topY + 2, 2, h - 4);
  }

  private drawMonitorScreen(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    nowMs: number,
    phase: number,
    color: number,
    underAlert: boolean
  ): void {
    const screenColor = underAlert ? PALETTE_HEX.AMBER_ORANGE : color;
    // 輕微螢幕閃爍（偶發微抖，唔刺眼）
    const flickerWave = Math.sin(nowMs * 0.023 + phase * 3.1) * Math.sin(nowMs * 0.007 + phase);
    const baseAlpha = flickerWave > 0.78 ? 0.34 : 0.2;

    g.fillStyle(screenColor, baseAlpha);
    g.fillRect(x, y, w, h);
    g.lineStyle(1, screenColor, 0.52);
    g.strokeRect(x, y, w, h);

    // 捲動掃描線
    const scanNorm = ((nowMs * 0.00055 + phase) % 1 + 1) % 1;
    const scanY = y + 1 + scanNorm * Math.max(1, h - 3);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.55);
    g.fillRect(x + 1, scanY, Math.max(1, w - 2), 1.5);

    // 迷你動態訊號條
    const barW = Math.max(2, Math.floor((w - 6) / 4));
    g.fillStyle(screenColor, 0.65);
    for (let b = 0; b < 3; b += 1) {
      const barH = 2 + Math.floor((0.5 + 0.5 * Math.sin(nowMs * 0.006 + phase + b * 1.7)) * Math.max(2, h - 5));
      g.fillRect(x + 3 + b * (barW + 2), y + h - 2 - barH, barW, barH);
    }
  }

  private drawHangarWarningLights(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    nowMs: number,
    phase: number,
    underAlert: boolean
  ): void {
    const rate = underAlert ? 0.013 : 0.0055;
    const waveA = 0.5 + 0.5 * Math.sin(nowMs * rate + phase);
    const waveB = 0.5 + 0.5 * Math.sin(nowMs * rate + phase + Math.PI);
    const colorA = underAlert ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.AMBER_ORANGE;
    const colorB = underAlert ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CRIMSON_RED;

    const lx = x + 10;
    const rx = x + w - 10;
    const topY = y + 10;

    // 左上警示燈
    g.fillStyle(colorA, 0.14 + waveA * 0.32);
    g.fillCircle(lx, topY, 6 + waveA * 3);
    g.fillStyle(colorA, 0.4 + waveA * 0.6);
    g.fillRect(lx - 2, topY - 2, 4, 4);

    // 右上警示燈（交替閃爍）
    g.fillStyle(colorB, 0.14 + waveB * 0.32);
    g.fillCircle(rx, topY, 6 + waveB * 3);
    g.fillStyle(colorB, 0.4 + waveB * 0.6);
    g.fillRect(rx - 2, topY - 2, 4, 4);

    // 若格納庫高度超過 1 格，加設下層發射軌側邊微燈
    if (h >= GAME_CONSTANTS.CROSS_TILE_HEIGHT * 1.5) {
      const botY = y + h - 14;
      g.fillStyle(colorB, 0.12 + waveB * 0.25);
      g.fillCircle(lx, botY, 5 + waveB * 2);
      g.fillStyle(colorA, 0.12 + waveA * 0.25);
      g.fillCircle(rx, botY, 5 + waveA * 2);
    }
  }
}
