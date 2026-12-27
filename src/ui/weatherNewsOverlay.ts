import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import type {
  NewsCategory,
  WeatherCitizenNewsHudSnapshot,
} from '../systems/weatherCitizenNews';

const TICKER_HEIGHT = 30;
const UI_FONT = '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace';

const CATEGORY_META: Record<NewsCategory, { tag: string; color: string }> = {
  weather: { tag: '天氣', color: PALETTE.CYBER_CYAN },
  citizen: { tag: '市民', color: PALETTE.EMERALD_GREEN },
  battle: { tag: '戰況', color: PALETTE.CRIMSON_RED },
  facility: { tag: '設施', color: PALETTE.GOLD_BRIGHT },
};

/**
 * 批16：天氣與市民 HUD 狀態條＋繁中廣東話新聞跑馬燈＋《基地日報》詳情視窗
 */
export class WeatherNewsOverlay {
  private readonly scene: Phaser.Scene;
  private readonly tickerContainer: Phaser.GameObjects.Container;
  private readonly tickerBg: Phaser.GameObjects.Rectangle;
  private readonly tickerBorder: Phaser.GameObjects.Graphics;
  private readonly statusPillBg: Phaser.GameObjects.Rectangle;
  private readonly statusPillText: Phaser.GameObjects.Text;
  private readonly paperBtnBg: Phaser.GameObjects.Rectangle;
  private readonly paperBtnText: Phaser.GameObjects.Text;
  private readonly tickerText: Phaser.GameObjects.Text;
  private readonly tickerMaskGfx: Phaser.GameObjects.Graphics;
  private readonly tickerMask: Phaser.Display.Masks.GeometryMask;

  private readonly modalContainer: Phaser.GameObjects.Container;
  private readonly modalBackdrop: Phaser.GameObjects.Rectangle;
  private readonly modalPanelGfx: Phaser.GameObjects.Graphics;
  private readonly modalTitleText: Phaser.GameObjects.Text;
  private readonly modalCloseBg: Phaser.GameObjects.Rectangle;
  private readonly modalCloseText: Phaser.GameObjects.Text;
  private readonly weatherHeaderText: Phaser.GameObjects.Text;
  private readonly weatherDetailText: Phaser.GameObjects.Text;
  private readonly citizenHeaderText: Phaser.GameObjects.Text;
  private readonly citizenBarsGfx: Phaser.GameObjects.Graphics;
  private readonly citizenDetailText: Phaser.GameObjects.Text;
  private readonly newsHeaderText: Phaser.GameObjects.Text;
  private readonly newsRowTexts: Phaser.GameObjects.Text[] = [];

  private snapshot: WeatherCitizenNewsHudSnapshot | null = null;
  private tickerViewportLeft = 240;
  private tickerViewportWidth = 400;
  private tickerScrollX = 0;
  private tickerString = '';
  private modalOpen = false;
  private lastScreenW = 1280;
  private lastScreenH = 720;
  private lastBottomDockH = 54;
  private hiddenForPhoto = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // 1. 底部上方跑馬燈＋天氣市民 HUD 條
    this.tickerContainer = scene.add.container(0, 0).setDepth(9680);

    this.tickerBg = scene.add
      .rectangle(0, 0, 1280, TICKER_HEIGHT, PALETTE_HEX.VOID_BLACK, 0.9)
      .setOrigin(0, 0)
      .setInteractive();
    this.bindUiHover(this.tickerBg);

    this.tickerBorder = scene.add.graphics();

    this.statusPillBg = scene.add
      .rectangle(6, 3, 250, TICKER_HEIGHT - 6, PALETTE_HEX.DEEP_NAVY, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.statusPillBg);
    this.statusPillBg.on('pointerdown', () => this.toggleModal());

    this.statusPillText = scene.add
      .text(14, TICKER_HEIGHT / 2, '☀ 晴朗｜滿意65 恐慌15', {
        fontFamily: UI_FONT,
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0, 0.5)
      .setResolution(2);

    this.tickerText = scene.add
      .text(270, TICKER_HEIGHT / 2, '【基地日報】天氣晴朗，市面一片祥和。', {
        fontFamily: UI_FONT,
        fontSize: '13px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5)
      .setResolution(2);

    this.tickerMaskGfx = scene.make.graphics({ x: 0, y: 0 }, false);
    this.tickerMask = this.tickerMaskGfx.createGeometryMask();
    this.tickerText.setMask(this.tickerMask);

    this.paperBtnBg = scene.add
      .rectangle(0, 3, 74, TICKER_HEIGHT - 6, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.paperBtnBg);
    this.paperBtnBg.on('pointerdown', () => this.toggleModal());

    this.paperBtnText = scene.add
      .text(0, TICKER_HEIGHT / 2, '📰 日報', {
        fontFamily: UI_FONT,
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);

    this.tickerContainer.add([
      this.tickerBg,
      this.tickerBorder,
      this.statusPillBg,
      this.statusPillText,
      this.tickerText,
      this.paperBtnBg,
      this.paperBtnText,
    ]);

    // 2. 《基地日報》詳情彈窗
    this.modalContainer = scene.add.container(0, 0).setDepth(9850).setVisible(false);

    this.modalBackdrop = scene.add
      .rectangle(0, 0, 1280, 720, PALETTE_HEX.VOID_BLACK, 0.65)
      .setOrigin(0, 0)
      .setInteractive();
    this.bindUiHover(this.modalBackdrop);
    this.modalBackdrop.on('pointerdown', () => this.closeModal());

    this.modalPanelGfx = scene.add.graphics();

    this.modalTitleText = scene.add
      .text(0, 0, '📰 《基地日報》— 天氣・市民・前線快訊', {
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5)
      .setResolution(2);

    this.modalCloseBg = scene.add
      .rectangle(0, 0, 72, 26, PALETTE_HEX.CRIMSON_RED, 0.95)
      .setOrigin(0.5, 0.5)
      .setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 0.7)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.modalCloseBg);
    this.modalCloseBg.on('pointerdown', () => this.closeModal());

    this.modalCloseText = scene.add
      .text(0, 0, '✕ 關閉', {
        fontFamily: UI_FONT,
        fontSize: '12.5px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);

    this.weatherHeaderText = scene.add
      .text(0, 0, '', {
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.CYBER_CYAN,
      })
      .setResolution(2);

    this.weatherDetailText = scene.add
      .text(0, 0, '', {
        fontFamily: UI_FONT,
        fontSize: '12.5px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 580 },
        lineSpacing: 4,
      })
      .setResolution(2);

    this.citizenHeaderText = scene.add
      .text(0, 0, '', {
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.EMERALD_GREEN,
      })
      .setResolution(2);

    this.citizenBarsGfx = scene.add.graphics();

    this.citizenDetailText = scene.add
      .text(0, 0, '', {
        fontFamily: UI_FONT,
        fontSize: '12.5px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: 580 },
        lineSpacing: 3,
      })
      .setResolution(2);

    this.newsHeaderText = scene.add
      .text(0, 0, '🗞 最新《基地日報》快訊（自動連動天氣・市民・戰況・設施）', {
        fontFamily: UI_FONT,
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setResolution(2);

    this.modalContainer.add([
      this.modalBackdrop,
      this.modalPanelGfx,
      this.modalTitleText,
      this.modalCloseBg,
      this.modalCloseText,
      this.weatherHeaderText,
      this.weatherDetailText,
      this.citizenHeaderText,
      this.citizenBarsGfx,
      this.citizenDetailText,
      this.newsHeaderText,
    ]);

    for (let i = 0; i < 7; i += 1) {
      const row = scene.add
        .text(0, 0, '', {
          fontFamily: UI_FONT,
          fontSize: '12px',
          color: PALETTE.PURE_WHITE,
          wordWrap: { width: 580 },
        })
        .setResolution(2);
      this.newsRowTexts.push(row);
      this.modalContainer.add(row);
    }
  }

  private bindUiHover(obj: Phaser.GameObjects.GameObject): void {
    obj.on('pointerover', () => {
      this.scene.registry.set('pointerOverUI', true);
    });
    obj.on('pointerout', () => {
      this.scene.registry.set('pointerOverUI', false);
    });
  }

  public isModalOpen(): boolean {
    return this.modalOpen;
  }

  public closeModal(): void {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.modalContainer.setVisible(false);
    this.scene.registry.set('pointerOverUI', false);
  }

  public toggleModal(): void {
    this.modalOpen = !this.modalOpen;
    this.modalContainer.setVisible(this.modalOpen && !this.hiddenForPhoto);
    if (this.modalOpen) {
      this.renderModalContent();
      this.layoutModal();
    } else {
      this.scene.registry.set('pointerOverUI', false);
    }
  }

  public setPhotoModeHidden(hidden: boolean): void {
    this.hiddenForPhoto = hidden;
    this.tickerContainer.setVisible(!hidden);
    this.modalContainer.setVisible(!hidden && this.modalOpen);
  }

  public render(snap: WeatherCitizenNewsHudSnapshot): void {
    this.snapshot = snap;
    const compact = this.lastScreenW < 760;
    const pillLabel = compact
      ? `${snap.weather.icon}${snap.weather.label}｜滿${snap.satisfaction} ×${snap.combinedSurfaceIncomeMult.toFixed(2)}`
      : `${snap.weather.icon} ${snap.weather.label}｜滿意${snap.satisfaction} 恐慌${snap.panic} 收入×${snap.combinedSurfaceIncomeMult.toFixed(2)}`;
    this.statusPillText.setText(pillLabel);
    this.statusPillText.setColor(
      snap.panic >= 60 ? PALETTE.CRIMSON_RED : snap.weather.accentCss
    );

    const pillW = Math.min(
      compact ? 215 : 345,
      Math.max(compact ? 158 : 240, Math.ceil(this.statusPillText.width + 18))
    );
    this.statusPillBg.setSize(pillW, TICKER_HEIGHT - 6);
    if (this.statusPillBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
      this.statusPillBg.input.hitArea.setSize(pillW, TICKER_HEIGHT - 6);
    }
    this.statusPillBg.setStrokeStyle(
      1,
      snap.panic >= 60 ? PALETTE_HEX.CRIMSON_RED : snap.weather.accentHex,
      0.95
    );

    // 組合最新 5 則新聞為跑馬燈字串
    const headlines = snap.news
      .slice(0, 5)
      .map((item) => `Day${item.day} ${item.headline}`);
    const nextTicker =
      headlines.length > 0
        ? headlines.join('　　✦　　')
        : '【基地日報】市面一切正常，天氣晴朗。';

    const wasEmpty = this.tickerString.length === 0;
    this.layout(this.lastScreenW, this.lastScreenH, this.lastBottomDockH);

    if (nextTicker !== this.tickerString) {
      const hasUrgent = snap.news[0]?.urgent === true;
      this.tickerString = nextTicker;
      this.tickerText.setText(nextTicker);
      this.tickerText.setColor(hasUrgent ? PALETTE.AMBER_ORANGE : PALETTE.GOLD_BRIGHT);
      this.tickerScrollX = wasEmpty
        ? this.tickerViewportLeft + 16
        : this.tickerViewportLeft + this.tickerViewportWidth + 16;
      this.tickerText.setX(this.tickerScrollX);
    }

    if (this.modalOpen) {
      this.renderModalContent();
    }
  }

  public layout(screenW: number, screenH: number, bottomDockH: number): void {
    this.lastScreenW = screenW;
    this.lastScreenH = screenH;
    this.lastBottomDockH = bottomDockH;

    const barY = Math.max(40, screenH - bottomDockH - TICKER_HEIGHT);
    this.tickerContainer.setPosition(0, barY);
    this.tickerBg.setSize(screenW, TICKER_HEIGHT);
    if (this.tickerBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
      this.tickerBg.input.hitArea.setSize(screenW, TICKER_HEIGHT);
    }

    this.tickerBorder.clear();
    this.tickerBorder.lineStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
    this.tickerBorder.beginPath();
    this.tickerBorder.moveTo(0, 0.5);
    this.tickerBorder.lineTo(screenW, 0.5);
    this.tickerBorder.strokePath();

    const btnW = screenW < 640 ? 64 : 80;
    const btnX = screenW - btnW - 8;
    this.paperBtnBg.setPosition(btnX, 3);
    this.paperBtnBg.setSize(btnW, TICKER_HEIGHT - 6);
    if (this.paperBtnBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
      this.paperBtnBg.input.hitArea.setSize(btnW, TICKER_HEIGHT - 6);
    }
    this.paperBtnText.setPosition(btnX + btnW / 2, TICKER_HEIGHT / 2);

    const pillW = this.statusPillBg.width;
    this.tickerViewportLeft = 6 + pillW + 10;
    this.tickerViewportWidth = Math.max(60, btnX - 12 - this.tickerViewportLeft);

    this.tickerMaskGfx.clear();
    this.tickerMaskGfx.fillStyle(0xffffff, 1);
    this.tickerMaskGfx.fillRect(
      this.tickerViewportLeft,
      barY,
      this.tickerViewportWidth,
      TICKER_HEIGHT
    );

    if (this.tickerScrollX === 0) {
      this.tickerScrollX = this.tickerViewportLeft + 12;
      this.tickerText.setX(this.tickerScrollX);
    }

    if (this.modalOpen) {
      this.layoutModal();
    }
  }

  public update(deltaMs: number): void {
    if (this.hiddenForPhoto || !this.tickerContainer.visible) return;
    const dt = Math.min(0.1, Math.max(0, deltaMs / 1000));
    const speedPxPerSec = 52;
    this.tickerScrollX -= speedPxPerSec * dt;
    const textW = Math.max(120, this.tickerText.width);
    if (this.tickerScrollX + textW < this.tickerViewportLeft - 16) {
      this.tickerScrollX = this.tickerViewportLeft + this.tickerViewportWidth + 24;
    }
    this.tickerText.setX(Math.round(this.tickerScrollX));
  }

  private renderModalContent(): void {
    const snap = this.snapshot;
    if (!snap) return;

    const w = snap.weather;
    const f = snap.forecastWeather;
    this.weatherHeaderText.setText(
      `${w.icon} 今日天氣：${w.label}　｜　明日預報：${f.icon} ${f.label}`
    );
    this.weatherHeaderText.setColor(w.accentCss);
    this.weatherDetailText.setText(
      `即時效果：${w.shortEffect}\n街坊實況：${w.cantoneseFlavor}`
    );

    this.citizenHeaderText.setText(
      `👥 市民反應：${snap.citizenMoodLabel}（滿意 ${snap.satisfaction}/100　恐慌 ${snap.panic}/100）`
    );
    this.citizenHeaderText.setColor(snap.citizenMoodColor);

    const prText = snap.hasBroadcastPr
      ? '放送局維穩：運作中（減緩恐慌升幅）'
      : '放送局維穩：未建造（建醫院／放送局可大幅降恐慌）';
    this.citizenDetailText.setText(
      `地上收入倍率：×${snap.combinedSurfaceIncomeMult.toFixed(2)}（滿意線性 ×${snap.citizenIncomeMult.toFixed(2)} [0.70–1.30] × 天氣 ×${w.surfaceIncomeMult.toFixed(2)}）｜勝仗・地上設施↑ 敗仗・城市遭毀↓｜${prText}`
    );

    for (let i = 0; i < this.newsRowTexts.length; i += 1) {
      const row = this.newsRowTexts[i]!;
      const item = snap.news[i];
      if (!item) {
        row.setVisible(false);
        continue;
      }
      const meta = CATEGORY_META[item.category];
      row.setVisible(true);
      row.setText(`Day ${item.day} [${meta.tag}] ${item.headline}`);
      row.setColor(item.urgent ? PALETTE.GOLD_BRIGHT : meta.color);
    }

    this.drawCitizenBars();
  }

  private getModalRect(): { x: number; y: number; w: number; h: number } {
    const w = Math.min(640, Math.max(320, this.lastScreenW - 36));
    const h = Math.min(460, Math.max(340, this.lastScreenH - 96));
    const x = Math.round((this.lastScreenW - w) / 2);
    const y = Math.round((this.lastScreenH - h) / 2);
    return { x, y, w, h };
  }

  private layoutModal(): void {
    const { x, y, w, h } = this.getModalRect();
    const pad = 18;
    const innerW = w - pad * 2;

    this.modalBackdrop.setSize(this.lastScreenW, this.lastScreenH);
    if (this.modalBackdrop.input?.hitArea instanceof Phaser.Geom.Rectangle) {
      this.modalBackdrop.input.hitArea.setSize(this.lastScreenW, this.lastScreenH);
    }

    this.modalPanelGfx.clear();
    this.modalPanelGfx.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.97);
    this.modalPanelGfx.fillRoundedRect(x, y, w, h, 8);
    this.modalPanelGfx.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.95);
    this.modalPanelGfx.strokeRoundedRect(x, y, w, h, 8);

    // 標題底條
    this.modalPanelGfx.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.95);
    this.modalPanelGfx.fillRoundedRect(x + 2, y + 2, w - 4, 38, { tl: 6, tr: 6, bl: 0, br: 0 });

    this.modalTitleText.setPosition(x + pad, y + 21);
    this.modalCloseBg.setPosition(x + w - 46, y + 21);
    this.modalCloseText.setPosition(x + w - 46, y + 21);

    let cy = y + 50;
    this.weatherHeaderText.setPosition(x + pad, cy);
    cy += 22;
    this.weatherDetailText.setWordWrapWidth(innerW);
    this.weatherDetailText.setPosition(x + pad, cy);
    cy += 44;

    this.citizenHeaderText.setPosition(x + pad, cy);
    cy += 24;
    // 進度條留白 26px
    cy += 28;
    this.citizenDetailText.setWordWrapWidth(innerW);
    this.citizenDetailText.setPosition(x + pad, cy);
    cy += 38;

    this.newsHeaderText.setPosition(x + pad, cy);
    cy += 22;

    const rowH = Math.max(22, Math.floor((y + h - 14 - cy) / this.newsRowTexts.length));
    for (let i = 0; i < this.newsRowTexts.length; i += 1) {
      const row = this.newsRowTexts[i]!;
      row.setWordWrapWidth(innerW);
      row.setPosition(x + pad, cy + i * rowH);
    }

    this.drawCitizenBars();
  }

  private drawCitizenBars(): void {
    this.citizenBarsGfx.clear();
    if (!this.snapshot) return;
    const { x, y, w } = this.getModalRect();
    const pad = 18;
    const innerW = w - pad * 2;
    const halfW = Math.floor((innerW - 14) / 2);
    const barY = y + 140;
    const barH = 14;

    // 左：滿意度條
    this.citizenBarsGfx.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    this.citizenBarsGfx.fillRoundedRect(x + pad, barY, halfW, barH, 3);
    const satFill = Math.round((halfW * this.snapshot.satisfaction) / 100);
    if (satFill > 0) {
      this.citizenBarsGfx.fillStyle(PALETTE_HEX.EMERALD_GREEN, 0.95);
      this.citizenBarsGfx.fillRoundedRect(x + pad, barY, satFill, barH, 3);
    }
    this.citizenBarsGfx.lineStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
    this.citizenBarsGfx.strokeRoundedRect(x + pad, barY, halfW, barH, 3);

    // 右：恐慌值條
    const rightX = x + pad + halfW + 14;
    this.citizenBarsGfx.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    this.citizenBarsGfx.fillRoundedRect(rightX, barY, halfW, barH, 3);
    const panicFill = Math.round((halfW * this.snapshot.panic) / 100);
    if (panicFill > 0) {
      const panicColor =
        this.snapshot.panic >= 60 ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.AMBER_ORANGE;
      this.citizenBarsGfx.fillStyle(panicColor, 0.95);
      this.citizenBarsGfx.fillRoundedRect(rightX, barY, panicFill, barH, 3);
    }
    this.citizenBarsGfx.lineStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
    this.citizenBarsGfx.strokeRoundedRect(rightX, barY, halfW, barH, 3);
  }

  public destroy(): void {
    this.tickerMaskGfx.destroy();
    this.tickerContainer.destroy(true);
    this.modalContainer.destroy(true);
  }
}
