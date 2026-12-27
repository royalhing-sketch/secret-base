import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE_HEX } from '../config';
import type { WeatherId } from '../systems/weatherCitizenNews';

interface WeatherDrop {
  /** 0..1 相對相機視窗 X 位置 */
  u: number;
  /** 0..1 相對地面帶高度 Y 位置 */
  v: number;
  speed: number;
  len: number;
  alpha: number;
}

interface FogBand {
  phase: number;
  yRatio: number;
  height: number;
  speed: number;
  alpha: number;
}

/**
 * 批16：地面程序化天氣視覺層（零貼圖依賴、零熱迴圈配置、跟隨相機可視範圍繪製）
 * 支援：晴朗（光束浮塵）、大雨（斜雨線＋地面水花）、濃霧（多層流動霧帶）、颱風（狂風斜雨＋風弧＋間歇閃電）
 */
export class WeatherVisualOverlay {
  private readonly scene: Phaser.Scene;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private weather: WeatherId = 'sunny';
  private elapsedMs = 0;
  private lightningAlpha = 0;
  private nextLightningMs = 3800;
  private readonly drops: WeatherDrop[] = [];
  private readonly fogBands: FogBand[] = [];

  constructor(scene: Phaser.Scene, depth = 5250) {
    this.scene = scene;
    this.gfx = scene.add.graphics();
    this.gfx.setDepth(depth);

    // 預先配置 90 條雨滴／浮塵粒子，避免 update 產生 GC
    for (let i = 0; i < 90; i += 1) {
      this.drops.push({
        u: ((i * 37) % 100) / 100,
        v: ((i * 53) % 100) / 100,
        speed: 0.55 + ((i * 19) % 45) / 100,
        len: 10 + (i % 14),
        alpha: 0.3 + ((i * 13) % 45) / 100,
      });
    }

    // 預先配置 6 條濃霧飄帶
    for (let i = 0; i < 6; i += 1) {
      this.fogBands.push({
        phase: i * 1.15,
        yRatio: 0.22 + i * 0.14,
        height: 44 + (i % 3) * 20,
        speed: 0.00022 + (i % 3) * 0.0001,
        alpha: 0.14 + (i % 2) * 0.06,
      });
    }
  }

  public setWeather(weather: WeatherId): void {
    this.weather = weather;
    if (weather !== 'typhoon') {
      this.lightningAlpha = 0;
    }
  }

  public update(
    deltaMs: number,
    mapOriginX: number,
    mapOriginY: number,
    groundY: number,
    densityScale = 1
  ): void {
    const dt = Math.min(0.1, Math.max(0, deltaMs / 1000));
    this.elapsedMs += deltaMs;

    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    const stripTop = mapOriginY - 24;
    const stripBottom = Math.max(groundY + 18, mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT);
    const stripH = Math.max(80, stripBottom - stripTop);

    this.gfx.clear();

    // 若相機完全喺深層地下，略過地面天氣繪製節省效能
    if (view.bottom < stripTop - 40 || view.y > stripBottom + 40) {
      return;
    }

    const leftX = Math.max(mapOriginX - 80, view.x - 40);
    const rightX = view.right + 40;
    const spanW = Math.max(120, rightX - leftX);
    const scaledCount = Math.max(
      14,
      Math.min(this.drops.length, Math.round(this.drops.length * Math.max(0.35, densityScale)))
    );

    if (this.weather === 'sunny') {
      this.renderSunny(dt, leftX, stripTop, spanW, stripH, Math.min(24, scaledCount));
    } else if (this.weather === 'rain') {
      this.renderRain(dt, leftX, stripTop, spanW, stripH, groundY, Math.min(64, scaledCount), false);
    } else if (this.weather === 'fog') {
      this.renderFog(leftX, stripTop, spanW, stripH);
    } else {
      this.renderTyphoon(dt, deltaMs, leftX, stripTop, spanW, stripH, groundY, scaledCount);
    }
  }

  private renderSunny(
    dt: number,
    leftX: number,
    stripTop: number,
    spanW: number,
    stripH: number,
    count: number
  ): void {
    // 淡淡暖金日光斜射
    const pulse = 0.045 + Math.sin(this.elapsedMs * 0.0012) * 0.015;
    this.gfx.fillStyle(PALETTE_HEX.GOLD_BRIGHT, pulse);
    for (let i = 0; i < 3; i += 1) {
      const bx = leftX + spanW * (0.18 + i * 0.28);
      this.gfx.beginPath();
      this.gfx.moveTo(bx, stripTop);
      this.gfx.lineTo(bx + 76, stripTop);
      this.gfx.lineTo(bx + 150, stripTop + stripH);
      this.gfx.lineTo(bx + 44, stripTop + stripH);
      this.gfx.closePath();
      this.gfx.fillPath();
    }

    // 輕盈浮塵微光
    for (let i = 0; i < count; i += 1) {
      const d = this.drops[i]!;
      d.u = (d.u + dt * 0.015 * d.speed) % 1;
      d.v = (d.v + Math.sin(this.elapsedMs * 0.001 + i) * dt * 0.01 + 1) % 1;
      const x = leftX + d.u * spanW;
      const y = stripTop + 20 + d.v * (stripH - 36);
      this.gfx.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.25 + (i % 3) * 0.08);
      this.gfx.fillRect(x, y, 2, 2);
    }
  }

  private renderRain(
    dt: number,
    leftX: number,
    stripTop: number,
    spanW: number,
    stripH: number,
    groundY: number,
    count: number,
    isTyphoon: boolean
  ): void {
    // 冷色雨幕底層
    this.gfx.fillStyle(
      isTyphoon ? PALETTE_HEX.VOID_BLACK : PALETTE_HEX.DEEP_NAVY,
      isTyphoon ? 0.26 : 0.14
    );
    this.gfx.fillRect(leftX, stripTop, spanW, stripH);

    const windDx = isTyphoon ? -14 : -4;
    const fallMult = isTyphoon ? 1.85 : 1.15;
    this.gfx.lineStyle(isTyphoon ? 1.6 : 1.2, PALETTE_HEX.CYBER_CYAN, isTyphoon ? 0.55 : 0.42);

    for (let i = 0; i < count; i += 1) {
      const d = this.drops[i]!;
      d.v += dt * d.speed * fallMult;
      d.u -= dt * (isTyphoon ? 0.42 : 0.09) * d.speed;
      if (d.v >= 1) {
        d.v -= 1;
        d.u = (d.u + 0.37) % 1;
      }
      if (d.u < 0) d.u += 1;

      const x = leftX + d.u * spanW;
      const y = stripTop + d.v * stripH;
      const len = isTyphoon ? d.len * 1.45 : d.len;
      this.gfx.beginPath();
      this.gfx.moveTo(x, y);
      this.gfx.lineTo(x + windDx, y + len);
      this.gfx.strokePath();

      // 落地水花
      if (d.v > 0.92 && i % 3 === 0) {
        this.gfx.lineStyle(1, PALETTE_HEX.SILVER_MIST, 0.35);
        this.gfx.strokeEllipse(x + windDx, groundY - 1, 7, 2.5);
        this.gfx.lineStyle(isTyphoon ? 1.6 : 1.2, PALETTE_HEX.CYBER_CYAN, isTyphoon ? 0.55 : 0.42);
      }
    }
  }

  private renderFog(
    leftX: number,
    stripTop: number,
    spanW: number,
    stripH: number
  ): void {
    // 濃霧灰白底罩
    this.gfx.fillStyle(PALETTE_HEX.SILVER_MIST, 0.22);
    this.gfx.fillRect(leftX, stripTop, spanW, stripH);

    // 多層橫向流動霧帶
    for (let i = 0; i < this.fogBands.length; i += 1) {
      const b = this.fogBands[i]!;
      const drift = Math.sin(this.elapsedMs * b.speed + b.phase) * 90;
      const y = stripTop + b.yRatio * stripH;
      const bandColor = i % 2 === 0 ? PALETTE_HEX.PURE_WHITE : PALETTE_HEX.SILVER_MIST;
      this.gfx.fillStyle(bandColor, b.alpha);
      this.gfx.fillRoundedRect(leftX - 80 + drift, y, spanW * 0.65, b.height, 22);
      this.gfx.fillRoundedRect(
        leftX + spanW * 0.45 - drift * 0.7,
        y + 10,
        spanW * 0.62,
        b.height * 0.85,
        20
      );
    }
  }

  private renderTyphoon(
    dt: number,
    deltaMs: number,
    leftX: number,
    stripTop: number,
    spanW: number,
    stripH: number,
    groundY: number,
    count: number
  ): void {
    this.renderRain(dt, leftX, stripTop, spanW, stripH, groundY, count, true);

    // 強風橫掃氣流弧線
    this.gfx.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.22);
    for (let i = 0; i < 4; i += 1) {
      const t = ((this.elapsedMs * 0.00075 + i * 0.27) % 1);
      const wx = leftX + (1 - t) * spanW;
      const wy = stripTop + 60 + i * 64 + Math.sin(this.elapsedMs * 0.006 + i) * 10;
      this.gfx.beginPath();
      this.gfx.moveTo(wx + 70, wy - 6);
      this.gfx.lineTo(wx, wy);
      this.gfx.lineTo(wx - 50, wy + 8);
      this.gfx.strokePath();
    }

    // 間歇閃電
    this.nextLightningMs -= deltaMs;
    if (this.nextLightningMs <= 0) {
      this.lightningAlpha = 0.34;
      this.nextLightningMs = 4200 + ((this.elapsedMs * 17) % 3600);
    }
    if (this.lightningAlpha > 0.01) {
      this.gfx.fillStyle(PALETTE_HEX.PURE_WHITE, this.lightningAlpha);
      this.gfx.fillRect(leftX, stripTop, spanW, stripH);
      this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.6);
    }
  }

  public destroy(): void {
    this.gfx.destroy();
  }
}
