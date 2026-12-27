import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE_HEX } from '../config';
import type { RoomId } from '../data/rooms';
import type { QualityProfile } from '../systems/qualitySystem';
import type { RoomInstance } from '../systems/roomSystem';

interface RoomLightAnchor {
  roomId: number;
  x: number;
  y: number;
  w: number;
  h: number;
  warmHex: number;
  accentHex: number;
  operational: boolean;
}

interface DustMote {
  active: boolean;
  roomId: number;
  roomIndex: number;
  u: number;
  v: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
  alpha: number;
  color: number;
}

const MAX_DUST_MOTES = 48;

const ROOM_LIGHT_COLORS: Readonly<Record<RoomId, { warm: number; accent: number }>> = {
  command: { warm: PALETTE_HEX.GOLD_BRIGHT, accent: PALETTE_HEX.CYBER_CYAN },
  power: { warm: PALETTE_HEX.AMBER_ORANGE, accent: PALETTE_HEX.GOLD_BRIGHT },
  research: { warm: PALETTE_HEX.CYBER_CYAN, accent: PALETTE_HEX.GOLD_BRIGHT },
  factory: { warm: PALETTE_HEX.AMBER_ORANGE, accent: PALETTE_HEX.GOLD_BRIGHT },
  warehouse: { warm: PALETTE_HEX.GOLD_BRIGHT, accent: PALETTE_HEX.SILVER_MIST },
  security: { warm: PALETTE_HEX.EMERALD_GREEN, accent: PALETTE_HEX.GOLD_BRIGHT },
  rest: { warm: PALETTE_HEX.GOLD_BRIGHT, accent: PALETTE_HEX.AMBER_ORANGE },
  medical: { warm: PALETTE_HEX.EMERALD_GREEN, accent: PALETTE_HEX.PURE_WHITE },
  granary: { warm: PALETTE_HEX.GOLD_BRIGHT, accent: PALETTE_HEX.AMBER_ORANGE },
  interrogation: { warm: PALETTE_HEX.GOLD_BRIGHT, accent: PALETTE_HEX.SILVER_MIST },
  aux_power: { warm: PALETTE_HEX.CYBER_CYAN, accent: PALETTE_HEX.GOLD_BRIGHT },
  hangar: { warm: PALETTE_HEX.AMBER_ORANGE, accent: PALETTE_HEX.CYBER_CYAN },
};

/**
 * 批22：房間半寫實光影＋浮塵粒子＋地面遠景視差層（遠山／雲層 scrollFactor < 1）
 * - 房間暖色光池（多層低 alpha 圓近似徑向漸層）＋房角暗角：深度 4090（房圖 4000 之上、員工 4600 與單位之下），絕不遮擋員工
 * - 浮塵粒子：固定容量 48 槽零配置更新，深度 4115（員工之下）
 * - 地面遠景視差層：程式繪製遠山與高空雲帶（scrollFactorX < 1），無需外部貼圖
 * - 跟隨 qualitySystem 自動降級：low 畫質或關閉特效時完全停用並清空
 */
export class RoomLightingOverlay {
  private readonly roomLightGfx: Phaser.GameObjects.Graphics;
  private readonly dustGfx: Phaser.GameObjects.Graphics;
  private readonly parallaxCloudGfx: Phaser.GameObjects.Graphics;
  private readonly parallaxMountainGfx: Phaser.GameObjects.Graphics;

  private readonly anchors: RoomLightAnchor[] = [];
  private readonly motes: DustMote[] = [];

  private enabled = true;
  private dustScale = 1;
  private dustUpdateIntervalMs = 0;
  private dustAccumMs = 0;
  private elapsedMs = 0;
  private cloudDriftX = 0;
  private readonly parallaxBaseX: number;

  constructor(
    scene: Phaser.Scene,
    mapOriginX: number,
    mapOriginY: number,
    mapTileWidth: number
  ) {
    this.parallaxBaseX = mapOriginX - 320;
    const totalW = mapTileWidth * GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const surfH = GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;

    // 1. 地面遠景視差層（雲層 scrollFactor 0.18、遠山 scrollFactor 0.34，均 < 1 且置於前景建築之下）
    this.parallaxCloudGfx = scene.add
      .graphics()
      .setDepth(504)
      .setScrollFactor(0.18, 1);
    this.parallaxMountainGfx = scene.add
      .graphics()
      .setDepth(506)
      .setScrollFactor(0.34, 1);
    this.buildParallaxSkyLayers(mapOriginX, mapOriginY, totalW, surfH);

    // 2. 房間暖色光池＋房角暗角（深度 4080：在房圖 4000 之上、格納庫巨機／維修員 4200 與員工 4600 之下）
    this.roomLightGfx = scene.add.graphics().setDepth(4080);

    // 3. 浮塵粒子層（深度 4115：在微動態 4110 之上、格納庫單位 4200 與員工 4600 之下）
    this.dustGfx = scene.add.graphics().setDepth(4115);

    // 預配置固定容量浮塵池（零熱迴圈配置）
    for (let i = 0; i < MAX_DUST_MOTES; i += 1) {
      this.motes.push({
        active: false,
        roomId: -1,
        roomIndex: 0,
        u: ((i * 37) % 100) / 100,
        v: ((i * 61) % 100) / 100,
        vx: (i % 2 === 0 ? 1 : -1) * (0.012 + ((i * 17) % 15) * 0.001),
        vy: -0.008 - ((i * 13) % 10) * 0.0008,
        phase: i * 0.87,
        size: i % 4 === 0 ? 2 : 1.5,
        alpha: 0.16 + ((i * 19) % 18) * 0.01,
        color: PALETTE_HEX.GOLD_BRIGHT,
      });
    }
  }

  private buildParallaxSkyLayers(
    ox: number,
    oy: number,
    totalW: number,
    surfH: number
  ): void {
    const spanW = totalW + 960;
    const startX = ox - 320;
    const groundLineY = oy + surfH - 18;

    // 雲層（柔和低透明多層雲帶，不蓋過原日景天空）
    const cg = this.parallaxCloudGfx;
    cg.clear();
    for (let x = 0, idx = 0; x < spanW; x += 260, idx += 1) {
      const cx = startX + x;
      const cy = oy + 48 + (idx % 3) * 34;
      const w = 110 + (idx % 4) * 28;
      cg.fillStyle(PALETTE_HEX.PURE_WHITE, 0.12);
      cg.fillRoundedRect(cx, cy, w, 14, 7);
      cg.fillStyle(PALETTE_HEX.SILVER_MIST, 0.14);
      cg.fillRoundedRect(cx + 22, cy - 8, w * 0.58, 10, 5);
      cg.fillStyle(PALETTE_HEX.PURE_WHITE, 0.08);
      cg.fillRoundedRect(cx + 10, cy + 8, w * 0.78, 8, 4);
    }

    // 遠山視差層（雙重山脊剪影＋淡霧底層，增強地面景深）
    const mg = this.parallaxMountainGfx;
    mg.clear();
    // 遠景高峰（較淡較高）
    mg.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.24);
    for (let x = 0, idx = 0; x < spanW; x += 220, idx += 1) {
      const px = startX + x;
      const peakH = 58 + ((idx * 37) % 44);
      const halfW = 135 + ((idx * 23) % 45);
      mg.fillTriangle(
        px - halfW,
        groundLineY,
        px,
        groundLineY - peakH,
        px + halfW,
        groundLineY
      );
    }
    // 中遠景山脊（較深較低）
    mg.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.22);
    for (let x = 80, idx = 0; x < spanW; x += 190, idx += 1) {
      const px = startX + x;
      const peakH = 34 + ((idx * 29) % 30);
      const halfW = 110 + ((idx * 19) % 36);
      mg.fillTriangle(
        px - halfW,
        groundLineY,
        px,
        groundLineY - peakH,
        px + halfW,
        groundLineY
      );
    }
  }

  public setQuality(profile: QualityProfile, visualEffectsEnabled: boolean): void {
    // 批22 QA 修復：靜態光池＋暗角係平價 Graphics（唔每幀重繪），
    // low 畫質都保留，唔好令畫面升級喺低階機完全睇唔到；
    // 只關浮塵同視差呢啲每幀成本。關閉特效先全關。
    const allowStatic = visualEffectsEnabled;
    const allowMotion = visualEffectsEnabled && profile.tier !== 'low';
    this.enabled = allowStatic;
    this.dustScale = profile.tier === 'high' ? 1 : profile.tier === 'medium' ? 0.5 : 0;
    this.dustUpdateIntervalMs = profile.tier === 'high' ? 0 : 66;
    this.dustAccumMs = 0;

    this.parallaxCloudGfx.setVisible(allowMotion);
    this.parallaxMountainGfx.setVisible(allowMotion);
    this.roomLightGfx.setVisible(allowStatic);
    if (!allowMotion) {
      this.dustGfx.clear();
      this.dustGfx.setVisible(false);
    } else {
      this.dustGfx.setVisible(true);
    }
    if (allowStatic) {
      this.redrawStaticRoomLights();
    } else {
      this.roomLightGfx.clear();
    }
  }

  public syncRooms(
    rooms: readonly RoomInstance[],
    mapOriginX: number,
    mapOriginY: number
  ): void {
    this.anchors.length = 0;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const baseOy = mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;

    for (let i = 0; i < rooms.length; i += 1) {
      const r = rooms[i];
      if (!r || r.status === 'constructing') continue;
      const palette = ROOM_LIGHT_COLORS[r.type] ?? {
        warm: PALETTE_HEX.GOLD_BRIGHT,
        accent: PALETTE_HEX.CYBER_CYAN,
      };
      this.anchors.push({
        roomId: r.id,
        x: mapOriginX + r.tx * tw,
        y: baseOy + r.ty * th,
        w: r.width * tw,
        h: r.height * th,
        warmHex: palette.warm,
        accentHex: palette.accent,
        operational: r.status === 'operational',
      });
    }

    // 穩定槽位同步：保留仍處於運作中房間嘅現有浮塵（唔重置 u/v/phase），只釋放失效房間與補位新房間，避免 rebuild 時跳位閃爍
    const opAnchorByRoomId = new Map<number, number>();
    const opAnchorIndices: number[] = [];
    for (let i = 0; i < this.anchors.length; i += 1) {
      const a = this.anchors[i]!;
      if (a.operational) {
        opAnchorByRoomId.set(a.roomId, i);
        opAnchorIndices.push(i);
      }
    }

    const opCount = opAnchorIndices.length;
    if (opCount === 0) {
      for (let i = 0; i < this.motes.length; i += 1) {
        const m = this.motes[i];
        if (m) {
          m.active = false;
          m.roomId = -1;
        }
      }
      this.dustGfx.clear();
    } else {
      const perRoomTarget = Math.max(1, Math.min(4, Math.floor(MAX_DUST_MOTES / opCount)));
      const countByRoomId = new Map<number, number>();

      // 第一階段：原地保留仍然有效嘅浮塵槽位（若超出單房配額則只裁剪尾端多餘槽位）
      for (let i = 0; i < this.motes.length; i += 1) {
        const m = this.motes[i]!;
        if (!m.active) continue;
        const nextAnchorIdx = opAnchorByRoomId.get(m.roomId);
        if (nextAnchorIdx === undefined) {
          m.active = false;
          m.roomId = -1;
          continue;
        }
        const owned = countByRoomId.get(m.roomId) ?? 0;
        if (owned >= perRoomTarget) {
          m.active = false;
          m.roomId = -1;
          continue;
        }
        m.roomIndex = nextAnchorIdx;
        const anchor = this.anchors[nextAnchorIdx]!;
        m.color = i % 3 === 0 ? anchor.accentHex : anchor.warmHex;
        countByRoomId.set(m.roomId, owned + 1);
      }

      // 第二階段：僅將空閒槽位分配給尚未滿配額嘅運作中房間
      for (let oi = 0; oi < opAnchorIndices.length; oi += 1) {
        const anchorIdx = opAnchorIndices[oi]!;
        const anchor = this.anchors[anchorIdx]!;
        let owned = countByRoomId.get(anchor.roomId) ?? 0;
        if (owned >= perRoomTarget) continue;
        for (let i = 0; i < this.motes.length && owned < perRoomTarget; i += 1) {
          const m = this.motes[i]!;
          if (m.active) continue;
          m.active = true;
          m.roomId = anchor.roomId;
          m.roomIndex = anchorIdx;
          m.color = i % 3 === 0 ? anchor.accentHex : anchor.warmHex;
          owned += 1;
        }
        countByRoomId.set(anchor.roomId, owned);
      }
    }

    this.redrawStaticRoomLights();
  }

  private redrawStaticRoomLights(): void {
    const g = this.roomLightGfx;
    g.clear();
    if (!this.enabled || this.anchors.length === 0) return;

    for (let i = 0; i < this.anchors.length; i += 1) {
      const a = this.anchors[i]!;
      const cx = a.x + a.w * 0.5;
      const lampY = a.y + Math.min(20, a.h * 0.28);
      const baseR = Math.max(a.w * 0.42, a.h * 0.55);

      // 1. 暖色光池（4 層極低 alpha 同心圓近似 radial gradient，唔會遮蓋員工或機體）
      if (a.operational) {
        g.fillStyle(a.warmHex, 0.032);
        g.fillCircle(cx, lampY + 8, baseR * 0.95);
        g.fillStyle(a.warmHex, 0.045);
        g.fillCircle(cx, lampY + 5, baseR * 0.66);
        g.fillStyle(a.warmHex, 0.055);
        g.fillCircle(cx, lampY + 2, baseR * 0.38);
        g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.06);
        g.fillCircle(cx, lampY, Math.min(14, baseR * 0.16));
      }

      // 2. 房角暗角（僅壓暗四角邊緣，中央保持清亮通透）
      const cornerW = Math.min(22, a.w * 0.22);
      const cornerH = Math.min(18, a.h * 0.28);
      const vigAlpha = a.operational ? 0.18 : 0.3;
      g.fillStyle(PALETTE_HEX.VOID_BLACK, vigAlpha);
      // 左上角
      g.fillTriangle(a.x, a.y, a.x + cornerW, a.y, a.x, a.y + cornerH);
      // 右上角
      g.fillTriangle(a.x + a.w, a.y, a.x + a.w - cornerW, a.y, a.x + a.w, a.y + cornerH);
      // 左下角
      g.fillTriangle(a.x, a.y + a.h, a.x + cornerW, a.y + a.h, a.x, a.y + a.h - cornerH);
      // 右下角
      g.fillTriangle(
        a.x + a.w,
        a.y + a.h,
        a.x + a.w - cornerW,
        a.y + a.h,
        a.x + a.w,
        a.y + a.h - cornerH
      );
    }
  }

  public update(deltaMs: number): void {
    if (!this.enabled) return;
    const clamped = deltaMs > 50 ? 50 : deltaMs < 0 ? 0 : deltaMs;
    const dt = clamped * 0.001;
    this.elapsedMs += clamped;

    // 雲層緩慢橫移（零重繪，只平移 Graphics X）
    this.cloudDriftX = (this.cloudDriftX + dt * 5.5) % 260;
    this.parallaxCloudGfx.setX(this.cloudDriftX - 130);

    if (this.dustScale <= 0 || this.anchors.length === 0) return;

    let stepDt = dt;
    if (this.dustUpdateIntervalMs > 0) {
      this.dustAccumMs += clamped;
      if (this.dustAccumMs < this.dustUpdateIntervalMs) return;
      stepDt = Math.min(0.2, this.dustAccumMs * 0.001);
      this.dustAccumMs = 0;
    }

    const g = this.dustGfx;
    g.clear();

    const maxDraw = Math.max(1, Math.round(this.motes.length * this.dustScale));
    for (let i = 0; i < maxDraw; i += 1) {
      const m = this.motes[i];
      if (!m || !m.active) continue;
      const room = this.anchors[m.roomIndex];
      if (!room || !room.operational) continue;

      m.u += m.vx * stepDt;
      m.v += m.vy * stepDt;
      if (m.u < 0.08) m.u = 0.92;
      else if (m.u > 0.92) m.u = 0.08;
      if (m.v < 0.12) m.v = 0.88;
      else if (m.v > 0.88) m.v = 0.12;

      const sway = Math.sin(this.elapsedMs * 0.0018 + m.phase) * 3;
      const px = room.x + m.u * room.w + sway;
      const py = room.y + m.v * room.h;
      const twinkle = 0.55 + 0.45 * Math.sin(this.elapsedMs * 0.003 + m.phase);

      g.fillStyle(m.color, m.alpha * twinkle);
      g.fillRect(px, py, m.size, m.size);
    }
  }

  public getDiagnostics(): {
    enabled: boolean;
    litRoomCount: number;
    activeDustCount: number;
    parallaxEnabled: boolean;
    parallaxBaseX: number;
  } {
    let activeDustCount = 0;
    for (let i = 0; i < this.motes.length; i += 1) {
      if (this.motes[i]?.active) activeDustCount += 1;
    }
    return {
      enabled: this.enabled,
      litRoomCount: this.anchors.length,
      activeDustCount: this.enabled ? Math.round(activeDustCount * this.dustScale) : 0,
      parallaxEnabled: this.enabled && this.parallaxCloudGfx.visible,
      parallaxBaseX: this.parallaxBaseX,
    };
  }

  public destroy(): void {
    this.anchors.length = 0;
    this.roomLightGfx.destroy();
    this.dustGfx.destroy();
    this.parallaxCloudGfx.destroy();
    this.parallaxMountainGfx.destroy();
  }
}
