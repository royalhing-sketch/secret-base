import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import type { FactionId } from '../data/goods';
import { GIANT_WEAPONS } from '../data/giantWeapons';
import {
  EVIL_UNITS,
  GIANT_HERO_UNITS,
  GIANT_MONSTER_UNITS,
  JUSTICE_UNITS,
  R1_HERO_UNITS,
  R1_VILLAIN_UNITS,
  R2_HERO_UNITS,
  R2_VILLAIN_UNITS,
  SQUAD_COMBOS,
} from '../data/units';
import {
  getGiantMonsterSheetFrame,
  getGiantRobotSheetFrame,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  GIANT_MONSTERS_SHEET_KEY,
  GIANT_ROBOTS_SHEET_KEY,
  R1_HEROES_SHEET_KEY,
  R1_VILLAINS_SHEET_KEY,
} from '../graphics/rosterSprites';
import { audioSystem } from '../systems/audioSystem';
import { RESEARCH_CATALOG } from '../systems/research';
import type { BaseToolMode, GameSpeedMode, HudStatePayload } from './BaseScene';
import type { GeologyType, StructureType } from '../systems/mapSystem';
import type { SurfaceFacilityId, TurretId } from '../data/rooms';

const GEOLOGY_LABELS: Record<GeologyType, string> = {
  soft: '軟土（可挖）',
  hard: '硬土（需特殊裝置）',
  rock: '岩石（不可挖）',
  bedrock: '剛石（邊界）',
  excavated: '已挖掘空間',
};

const STRUCTURE_LABELS: Record<StructureType, string> = {
  none: '無',
  corridor: '通路',
  stairs: '樓梯',
  elevator: '普通電梯',
};

type RightTabId = 'build' | 'surface' | 'research' | 'giants' | 'strategy';
type UiFontPreset = 'S' | 'M' | 'L';

const UI_FONT_FAMILY = '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif';
const UI_FONT_STORAGE_KEY = 'secret_base_ui_font_preset';
const UI_FONT_LABEL: Record<UiFontPreset, string> = {
  S: '字:細',
  M: '字:中',
  L: '字:大',
};
const UI_FONT_SCALE: Record<UiFontPreset, number> = {
  S: 0.98,
  M: 1.14,
  L: 1.28,
};

const BASE_TOOLS: Array<{ tool: BaseToolMode; label: string }> = [
  { tool: 'move', label: '[1]移' },
  { tool: 'dig', label: '[2]挖地' },
  { tool: 'corridor', label: '[3]通路' },
  { tool: 'stairs', label: '[4]樓梯' },
  { tool: 'elevator', label: '[5]電梯' },
  { tool: 'repair', label: '[R]修' },
  { tool: 'demolish', label: '[X]拆' },
  { tool: 'damage_test', label: '[T]傷' },
];

const ALL_ROOM_TOOLS: Array<{ tool: BaseToolMode; label: string }> = [
  { tool: 'room:command', label: '司令室 1x3 (100萬)' },
  { tool: 'room:power', label: '動力室 1x2 (100萬)' },
  { tool: 'room:research', label: '研究室 1x2 (500萬)' },
  { tool: 'room:factory', label: '工場   1x2 (500萬)' },
  { tool: 'room:warehouse', label: '倉庫   1x2 (200萬)' },
  { tool: 'room:security', label: '保安室 1x2 (1000萬)' },
  { tool: 'room:rest', label: '保養所 1x2 (2萬萬)' },
  { tool: 'room:medical', label: '保健室 1x2 (2.5萬萬)' },
  { tool: 'room:granary', label: '食糧庫 1x1 (200萬)' },
  { tool: 'room:interrogation', label: '尋問室 1x2 (10萬)' },
  { tool: 'room:aux_power', label: '輔助動力 1x1 (10萬萬)' },
  { tool: 'room:hangar', label: '格納庫 2x2 (5000萬)' },
  { tool: 'trap:damage_trap', label: '傷害陷阱 (3000萬)' },
  { tool: 'trap:capture_trap', label: '捕獲陷阱 (1500萬)' },
  { tool: 'trap:instakill_trap', label: '即死陷阱 (1000萬)' },
];

const SPEED_BUTTONS: Array<{ mode: GameSpeedMode; label: string }> = [
  { mode: 'PAUSED', label: '停' },
  { mode: 'SLOW', label: '慢' },
  { mode: 'NORMAL', label: '中' },
  { mode: 'FAST', label: '快' },
];

/**
 * UIScene（T0–T13 最終完整版）：
 * - T11：獨立「兵器」分頁（全套巨大兵器＋格納庫回血＋鑽地彈全毀實測）
 * - T12：32x32 原創角色立繪、過場橫幅動畫
 * - T13：WebAudio SFX/BGM 開關、繁體／English 切換、新手教學彈窗、單位圖鑑彈窗
 */
export class UIScene extends Phaser.Scene {
  private activeTab: RightTabId = 'build';
  private drawerOpen = false;
  private lang: 'zh' | 'en' = 'zh';
  private fontPreset: UiFontPreset = 'M';
  private currentFaction: FactionId = 'justice';
  private fontBtnText!: Phaser.GameObjects.Text;

  private topBarBg!: Phaser.GameObjects.Rectangle;
  private topBarChrome!: Phaser.GameObjects.Graphics;
  private topLedGraphics!: Phaser.GameObjects.Graphics;
  private topBarRightGroup!: Phaser.GameObjects.Container;
  private topDrawerBtnRects = new Map<RightTabId, Phaser.GameObjects.Rectangle>();
  private topDrawerBtnTexts = new Map<RightTabId, Phaser.GameObjects.Text>();
  private bottomDockBg!: Phaser.GameObjects.Rectangle;
  private bottomDockChrome!: Phaser.GameObjects.Graphics;
  private bottomLedGraphics!: Phaser.GameObjects.Graphics;
  private bottomToolGroup!: Phaser.GameObjects.Container;
  private bottomLogWellX = 560;

  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private cashflowText!: Phaser.GameObjects.Text;
  private tileInfoText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private portraitImg!: Phaser.GameObjects.Image;
  private enemyIntelPortrait!: Phaser.GameObjects.Image;
  private sfxBtnText!: Phaser.GameObjects.Text;
  private bgmBtnText!: Phaser.GameObjects.Text;

  private surfaceSummaryText!: Phaser.GameObjects.Text;
  private researchSummaryText!: Phaser.GameObjects.Text;
  private giantsSummaryText!: Phaser.GameObjects.Text;
  private strategySummaryText!: Phaser.GameObjects.Text;
  private comboTransformText!: Phaser.GameObjects.Text;
  private evilOpsGroup!: Phaser.GameObjects.Container;

  private rightPanel!: Phaser.GameObjects.Container;
  private tabContainers = new Map<RightTabId, Phaser.GameObjects.Container>();
  private tabRects = new Map<RightTabId, Phaser.GameObjects.Rectangle>();
  private tabTexts = new Map<RightTabId, Phaser.GameObjects.Text>();

  private cutsceneBanner!: Phaser.GameObjects.Container;
  private cutsceneChrome!: Phaser.GameObjects.Graphics;
  private cutscenePortrait!: Phaser.GameObjects.Image;
  private cutsceneHeaderText!: Phaser.GameObjects.Text;
  private cutsceneText!: Phaser.GameObjects.Text;
  private cutsceneBaseY = 0;
  private cutsceneQueue: Array<{ text: string; header?: string; durationMs: number }> = [];
  private cutsceneTimer: Phaser.Time.TimerEvent | null = null;
  private tutorialOverlay!: Phaser.GameObjects.Container;
  private codexOverlay!: Phaser.GameObjects.Container;
  private bankruptOverlay!: Phaser.GameObjects.Container;
  private bankruptReasonText!: Phaser.GameObjects.Text;
  private clearOverlay!: Phaser.GameObjects.Container;
  private clearDetailText!: Phaser.GameObjects.Text;
  private nextMissionBtn!: Phaser.GameObjects.Rectangle;
  private nextMissionBtnText!: Phaser.GameObjects.Text;

  private toolRects = new Map<BaseToolMode, Phaser.GameObjects.Rectangle>();
  private toolTexts = new Map<BaseToolMode, Phaser.GameObjects.Text>();
  private speedRects = new Map<GameSpeedMode, Phaser.GameObjects.Rectangle>();
  private speedTexts = new Map<GameSpeedMode, Phaser.GameObjects.Text>();

  constructor() {
    super({ key: 'UIScene' });
  }

  public create(): void {
    this.registry.set('pointerOverUI', false);
    try {
      const saved = window.localStorage.getItem(UI_FONT_STORAGE_KEY);
      if (saved === 'S' || saved === 'M' || saved === 'L') {
        this.fontPreset = saved;
      }
    } catch {
      // ignore storage errors
    }

    this.createTopStatusBar();
    this.createRightTabbedPanel();
    this.createBottomToolAndLogDock();
    this.createCutsceneBanner();
    this.createTutorialOverlay();
    this.createCodexOverlay();
    this.createBankruptOverlay();
    this.createMissionClearOverlay();

    // 默認收合右側抽屜，將 90%+ 畫面還返畀秘密基地
    this.drawerOpen = false;
    this.rightPanel.setVisible(false);

    // 統一將全部 UI 文字升級做高解像清淅字體（解決 pixelArt 模式下中文發矇問題）
    this.applyCrispFontPreset();
    this.layoutResponsiveElements();

    this.game.events.on('hud:update', (payload: HudStatePayload) => {
      this.renderState(payload);
    });
    this.game.events.on(
      'cutscene:show',
      (payload: string | { lines: string[]; header?: string; durationMs?: number }) => {
        this.enqueueCutsceneBanner(payload);
      }
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.clearCutsceneQueue();
    });

    this.scale.on('resize', () => {
      this.layoutResponsiveElements();
    });

    this.switchRightTab('build');
    this.game.events.emit('hud:request');
  }

  private bindUiHover(obj: Phaser.GameObjects.GameObject): void {
    obj.on('pointerover', () => this.registry.set('pointerOverUI', true));
    obj.on('pointerout', () => this.registry.set('pointerOverUI', false));
  }

  private cycleFontPreset(): void {
    this.fontPreset = this.fontPreset === 'S' ? 'M' : this.fontPreset === 'M' ? 'L' : 'S';
    try {
      window.localStorage.setItem(UI_FONT_STORAGE_KEY, this.fontPreset);
    } catch {
      // ignore
    }
    this.applyCrispFontPreset();
    this.layoutResponsiveElements();
    audioSystem.playSfx('click');
  }

  /**
   * 將 UIScene 內所有文字統一設為高解像 HiDPI + LINEAR 濾鏡清晰繁體字型（解決 pixelArt NEAREST 濾鏡令中文起格發矇嘅 bug）
   */
  private applyCrispFontPreset(): void {
    const dpr = Math.max(2, Math.min(3, Math.ceil(window.devicePixelRatio || 2)));
    const scale = UI_FONT_SCALE[this.fontPreset];
    if (this.fontBtnText) {
      this.fontBtnText.setText(UI_FONT_LABEL[this.fontPreset]);
    }

    const upgradeText = (obj: Phaser.GameObjects.GameObject, insideScaledPanel: boolean): void => {
      if (obj instanceof Phaser.GameObjects.Text) {
        const stored = obj.getData('baseFontSize') as number | undefined;
        let basePx = stored;
        if (!basePx) {
          const parsed = parseFloat(String(obj.style.fontSize || '12'));
          basePx = Number.isFinite(parsed) ? parsed : 12;
          obj.setData('baseFontSize', basePx);
        }
        // 右側抽屜靠整體 container scale 放大，文字保持基準字號避免重疊裁切；頂欄/底欄直接放大字號
        const nextPx = insideScaledPanel ? Math.round(basePx * 1.05) : Math.round(basePx * scale);
        obj.setResolution(dpr);
        obj.setFontFamily(UI_FONT_FAMILY);
        obj.setFontSize(nextPx);
        obj.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      } else if (obj instanceof Phaser.GameObjects.Container) {
        const isPanel =
          insideScaledPanel || obj === this.rightPanel || obj === this.cutsceneBanner;
        for (const child of obj.list) {
          upgradeText(child, isPanel);
        }
      }
    };

    for (const child of this.children.list) {
      upgradeText(child, false);
    }
  }

  private toggleDrawerTab(tab: RightTabId): void {
    audioSystem.playSfx('click');
    if (this.drawerOpen && this.activeTab === tab) {
      this.drawerOpen = false;
      this.rightPanel.setVisible(false);
      this.registry.set('pointerOverUI', false);
    } else {
      this.drawerOpen = true;
      this.rightPanel.setVisible(true);
      this.switchRightTab(tab);
    }
    this.syncTopDrawerButtons();
  }

  private syncTopDrawerButtons(): void {
    this.topDrawerBtnRects.forEach((r, id) => {
      const isOpenTab = this.drawerOpen && this.activeTab === id;
      r.setFillStyle(isOpenTab ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.topDrawerBtnTexts.get(id)?.setColor(isOpenTab ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });
  }

  /**
   * 繪製 3×3 工業金屬鉚釘（左上高光＋中灰本體＋右下暗影）
   */
  private drawRivet(g: Phaser.GameObjects.Graphics, cx: number, cy: number): void {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    g.fillRect(cx - 1, cy - 1, 4, 4);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.fillRect(cx - 1, cy - 1, 3, 3);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.95);
    g.fillRect(cx - 1, cy - 1, 1, 1);
  }

  /**
   * 繪製工業警示斜紋條（嚴格限縮於 [x, x+w] 內，僅局部點綴使用）
   */
  private drawHazardStrip(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    primaryColor: number = PALETTE_HEX.GOLD_BRIGHT
  ): void {
    if (w <= 0 || h <= 0) return;
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
    g.fillRect(x, y, w, h);
    g.fillStyle(primaryColor, 0.92);
    const step = 12;
    for (let sx = 0; sx < w; sx += step) {
      const segW = Math.min(6, w - sx);
      if (segW > 0) {
        g.fillRect(x + sx, y, segW, h);
      }
    }
  }

  /**
   * 繪製 Azito 立體斜面工業金屬控制台面板（雙層亮暗邊框＋拉絲高光＋角落鉚釘）
   */
  private drawMetalPanel(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    opts?: {
      baseColor?: number;
      alpha?: number;
      rivets?: boolean;
      hazardTop?: boolean;
      hazardColor?: number;
      accentBorder?: number;
    }
  ): void {
    const baseColor = opts?.baseColor ?? PALETTE_HEX.SLATE_BLUE;
    const alpha = opts?.alpha ?? 0.96;

    // 主金屬底板
    g.fillStyle(baseColor, alpha);
    g.fillRect(x, y, w, h);

    // 上部微弱拉絲金屬受光帶
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.16);
    g.fillRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(2, Math.floor(h * 0.34)));

    // 雙層斜面亮面（上／左）
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.85);
    g.fillRect(x + 1, y + 1, Math.max(0, w - 2), 1);
    g.fillRect(x + 1, y + 1, 1, Math.max(0, h - 2));
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.9);
    g.fillRect(x + 2, y + 2, Math.max(0, w - 4), 1);
    g.fillRect(x + 2, y + 2, 1, Math.max(0, h - 4));

    // 雙層斜面暗面（下／右）
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.92);
    g.fillRect(x + 2, y + h - 3, Math.max(0, w - 4), 1);
    g.fillRect(x + w - 3, y + 2, 1, Math.max(0, h - 4));
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
    g.fillRect(x + 1, y + h - 2, Math.max(0, w - 2), 1);
    g.fillRect(x + w - 2, y + 1, 1, Math.max(0, h - 2));

    // 外層深黑裝甲描邊
    g.lineStyle(1, PALETTE_HEX.VOID_BLACK, 1);
    g.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));

    if (opts?.accentBorder !== undefined) {
      g.lineStyle(1, opts.accentBorder, 0.85);
      g.strokeRect(x + 2.5, y + 2.5, Math.max(0, w - 5), Math.max(0, h - 5));
    }

    if (opts?.hazardTop) {
      this.drawHazardStrip(
        g,
        x + 3,
        y + 3,
        Math.max(0, w - 6),
        4,
        opts.hazardColor ?? PALETTE_HEX.GOLD_BRIGHT
      );
    }

    if (opts?.rivets) {
      const inset = 6;
      const topRivetY = opts?.hazardTop ? y + 10 : y + inset;
      this.drawRivet(g, x + inset, topRivetY);
      this.drawRivet(g, x + w - inset - 1, topRivetY);
      this.drawRivet(g, x + inset, y + h - inset - 1);
      this.drawRivet(g, x + w - inset - 1, y + h - inset - 1);
    }
  }

  /**
   * 繪製內凹深黑 LCD 數字／訊息槽（上左陰影、下右反光邊、微弱掃描線）
   */
  private drawRecessedWell(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    fillColor: number = PALETTE_HEX.VOID_BLACK,
    fillAlpha: number = 0.94,
    scanlines: boolean = true
  ): void {
    if (w <= 4 || h <= 4) return;
    g.fillStyle(fillColor, fillAlpha);
    g.fillRect(x, y, w, h);

    if (scanlines) {
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.28);
      for (let sy = y + 3; sy < y + h - 2; sy += 3) {
        g.fillRect(x + 2, sy, w - 4, 1);
      }
    }

    // 內凹上左深影
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
    g.fillRect(x, y, w, 2);
    g.fillRect(x, y, 2, h);

    // 內凹下右金屬反光邊
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.85);
    g.fillRect(x + 1, y + h - 1, w - 1, 1);
    g.fillRect(x + w - 1, y + 1, 1, h - 1);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.35);
    g.fillRect(x + 2, y + h - 2, w - 3, 1);
  }

  /**
   * 繪製工業控制台狀態指示燈（紅／綠／黃／青 LED＋高光點）
   */
  private drawIndicatorLight(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    color: number,
    active: boolean = true
  ): void {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
    g.fillCircle(cx, cy, 4);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.9);
    g.fillCircle(cx, cy, 3.2);
    g.fillStyle(color, active ? 1 : 0.3);
    g.fillCircle(cx, cy, 2.3);
    if (active) {
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.9);
      g.fillRect(cx - 1, cy - 1, 1, 1);
    }
  }

  /**
   * 為按鈕加上立體工業金屬斜面邊框與按下凹陷狀態（保留既有 Rectangle 動態變色）
   */
  private attachButtonBevel(
    rect: Phaser.GameObjects.Rectangle,
    text: Phaser.GameObjects.Text,
    container?: Phaser.GameObjects.Container,
    accentColor?: number
  ): Phaser.GameObjects.Graphics {
    rect.setStrokeStyle(0, PALETTE_HEX.VOID_BLACK, 0);
    const bx = rect.x - rect.width * rect.originX;
    const by = rect.y - rect.height * rect.originY;
    const bw = rect.width;
    const bh = rect.height;

    const g = this.add.graphics();
    const renderBevel = (pressed: boolean): void => {
      g.clear();
      if (!pressed) {
        // 凸起金屬按鈕：上方受光面＋亮邊＋暗底
        g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.14);
        g.fillRect(bx + 2, by + 2, Math.max(0, bw - 4), Math.max(2, Math.floor(bh * 0.32)));
        g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.85);
        g.fillRect(bx + 1, by + 1, Math.max(0, bw - 2), 1);
        g.fillRect(bx + 1, by + 1, 1, Math.max(0, bh - 2));
        g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.78);
        g.fillRect(bx + 2, by + bh - 2, Math.max(0, bw - 3), 1);
        g.fillRect(bx + bw - 2, by + 2, 1, Math.max(0, bh - 3));
      } else {
        // 按下凹陷態：反轉亮暗斜面
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.24);
        g.fillRect(bx + 1, by + 1, Math.max(0, bw - 2), Math.max(0, bh - 2));
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
        g.fillRect(bx + 1, by + 1, Math.max(0, bw - 2), 1);
        g.fillRect(bx + 1, by + 1, 1, Math.max(0, bh - 2));
        g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.6);
        g.fillRect(bx + 2, by + bh - 2, Math.max(0, bw - 3), 1);
        g.fillRect(bx + bw - 2, by + 2, 1, Math.max(0, bh - 3));
      }

      if (accentColor !== undefined) {
        g.fillStyle(accentColor, 0.95);
        g.fillRect(bx + 2, by + 2, 2, Math.max(0, bh - 4));
      }

      g.lineStyle(1, PALETTE_HEX.VOID_BLACK, 0.95);
      g.strokeRect(bx + 0.5, by + 0.5, Math.max(0, bw - 1), Math.max(0, bh - 1));
    };

    renderBevel(false);

    const baseTextX = text.x;
    const baseTextY = text.y;
    rect.on('pointerdown', () => {
      renderBevel(true);
      text.setPosition(baseTextX + 1, baseTextY + 1);
    });
    const resetPressed = (): void => {
      renderBevel(false);
      text.setPosition(baseTextX, baseTextY);
    };
    rect.on('pointerup', resetPressed);
    rect.on('pointerout', resetPressed);

    if (container) {
      container.add(g);
    } else {
      this.children.moveBelow(g, text);
    }
    return g;
  }

  /**
   * 切換原創 16-bit 陣營通訊員立繪（優先使用 Segment 6 PNG，保留程式頭盔 fallback）
   */
  private applyOperatorPortrait(
    img: Phaser.GameObjects.Image,
    faction: FactionId,
    boxW: number,
    boxH: number
  ): void {
    if (faction === 'evil') {
      if (this.textures.exists('portrait-operator-evil')) {
        img.setTexture('portrait-operator-evil');
        const size = Math.min(boxW, boxH);
        img.setDisplaySize(size, size);
        return;
      }
      img.setTexture('portrait-evil');
      img.setDisplaySize(boxW, boxH);
      return;
    }

    if (this.textures.exists('portrait-operator-justice')) {
      const tex = this.textures.get('portrait-operator-justice');
      if (tex.has('clean')) {
        img.setTexture('portrait-operator-justice', 'clean');
        const scale = Math.min(boxW / 210, boxH / 256);
        img.setDisplaySize(Math.round(210 * scale), Math.round(256 * scale));
        return;
      }
      img.setTexture('portrait-operator-justice');
      const size = Math.min(boxW, boxH);
      img.setDisplaySize(size, size);
      return;
    }

    img.setTexture('portrait-justice');
    img.setDisplaySize(boxW, boxH);
  }

  private redrawTopBarChrome(w: number): void {
    if (!this.topBarChrome) return;
    const g = this.topBarChrome;
    g.clear();

    // 頂部工業金屬主機殼
    this.drawMetalPanel(g, 0, 0, w, 50, {
      baseColor: PALETTE_HEX.SLATE_BLUE,
      alpha: 0.97,
      rivets: true,
    });

    // 金屬面板垂直接縫凹槽
    for (const seamX of [49, 618, 821]) {
      if (seamX < w - 12) {
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.75);
        g.fillRect(seamX, 4, 1, 42);
        g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.35);
        g.fillRect(seamX + 1, 4, 1, 42);
      }
    }

    // 左上角通訊員立繪內凹儀表框＋陣營底條
    this.drawRecessedWell(g, 6, 4, 41, 42, PALETTE_HEX.DEEP_NAVY, 0.96, true);
    g.fillStyle(
      this.currentFaction === 'evil' ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.CYBER_CYAN,
      0.95
    );
    g.fillRect(8, 43, 37, 2);

    // 主 LCD 數據顯示槽（時間／糧食／資金／座標）
    this.drawRecessedWell(g, 52, 4, 564, 42, PALETTE_HEX.VOID_BLACK, 0.95, true);

    // 狀態指示燈窄槽（電力／糧食經濟／模擬速度）
    this.drawRecessedWell(g, 620, 5, 11, 40, PALETTE_HEX.DEEP_NAVY, 0.92, false);
  }

  private updateTopLeds(powerColor: number, econColor: number, speedColor: number): void {
    if (!this.topLedGraphics) return;
    const g = this.topLedGraphics;
    g.clear();
    this.drawIndicatorLight(g, 625.5, 13, powerColor, true);
    this.drawIndicatorLight(g, 625.5, 25, econColor, true);
    this.drawIndicatorLight(g, 625.5, 37, speedColor, true);
  }

  private redrawBottomDockChrome(w: number, h: number): void {
    if (!this.bottomDockChrome) return;
    const g = this.bottomDockChrome;
    g.clear();

    const y = h - 44;
    this.drawMetalPanel(g, 0, y, w, 44, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.96,
      rivets: true,
    });

    const wellW = w - this.bottomLogWellX - 10;
    if (wellW > 64) {
      this.drawRecessedWell(g, this.bottomLogWellX, y + 6, wellW, 32, PALETTE_HEX.VOID_BLACK, 0.94, true);
    }
  }

  private updateBottomLed(color: number): void {
    if (!this.bottomLedGraphics) return;
    const g = this.bottomLedGraphics;
    g.clear();
    this.drawIndicatorLight(g, this.bottomLogWellX + 10, 22, color, true);
  }

  /**
   * Azito 風格頂部工業金屬控制台狀態欄（50px 高，高解像大字清晰易讀）
   */
  private createTopStatusBar(): void {
    this.topBarBg = this.add.rectangle(0, 0, this.scale.width, 50, PALETTE_HEX.SLATE_BLUE, 0.001);
    this.topBarBg.setOrigin(0, 0);
    this.topBarBg.setInteractive();
    this.bindUiHover(this.topBarBg);

    this.topBarChrome = this.add.graphics();
    this.topLedGraphics = this.add.graphics();
    this.redrawTopBarChrome(this.scale.width);
    this.updateTopLeds(PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.CYBER_CYAN);

    // 左上角原創 16-bit 通訊員立繪
    this.portraitImg = this.add.image(26.5, 24, 'portrait-justice');
    this.applyOperatorPortrait(this.portraitImg, this.currentFaction, 36, 38);

    this.titleText = this.add.text(60, 7, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.statusText = this.add.text(60, 25, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.PURE_WHITE,
    });
    this.cashflowText = this.add.text(-999, -999, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.AMBER_ORANGE,
    });

    // 速度按鈕＋快轉 +1 日（立體金屬斜面＋按下態）
    SPEED_BUTTONS.forEach((sp, idx) => {
      const bx = 635 + idx * 30;
      const rect = this.add.rectangle(bx, 9, 28, 32, PALETTE_HEX.DEEP_NAVY, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('speed:select', sp.mode));

      const txt = this.add.text(bx + 14, 25, sp.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      this.attachButtonBevel(rect, txt);
      this.speedRects.set(sp.mode, rect);
      this.speedTexts.set(sp.mode, txt);
    });

    const skipDayRect = this.add.rectangle(759, 9, 56, 32, PALETTE_HEX.AMBER_ORANGE, 1);
    skipDayRect.setOrigin(0, 0);
    skipDayRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(skipDayRect);
    skipDayRect.on('pointerdown', () => this.game.events.emit('time:skipDay'));
    const skipDayTxt = this.add.text(787, 25, '+1日', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.VOID_BLACK,
    }).setOrigin(0.5, 0.5);
    this.attachButtonBevel(skipDayRect, skipDayTxt, undefined, PALETTE_HEX.GOLD_BRIGHT);

    // 右側可折疊選單按鈕＋常用捷徑
    this.topBarRightGroup = this.add.container(0, 0);
    const drawerTabs: Array<{ id: RightTabId; label: string }> = [
      { id: 'build', label: '建造' },
      { id: 'surface', label: '地上' },
      { id: 'research', label: '研產' },
      { id: 'giants', label: '兵器' },
      { id: 'strategy', label: '戰略' },
    ];
    let rx = 0;
    drawerTabs.forEach((t) => {
      const r = this.add.rectangle(rx, 9, 52, 32, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.toggleDrawerTab(t.id));
      const txt = this.add.text(rx + 26, 25, t.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      this.topBarRightGroup.add(r);
      this.attachButtonBevel(r, txt, this.topBarRightGroup, PALETTE_HEX.GOLD_BRIGHT);
      this.topBarRightGroup.add(txt);
      this.topDrawerBtnRects.set(t.id, r);
      this.topDrawerBtnTexts.set(t.id, txt);
      rx += 56;
    });

    rx += 6;
    const utilBtns: Array<{ label: string; w: number; onClick: () => void; ref?: 'sfx' | 'bgm' | 'font' }> = [
      {
        label: UI_FONT_LABEL[this.fontPreset],
        w: 50,
        ref: 'font',
        onClick: () => this.cycleFontPreset(),
      },
      {
        label: '地面/基地',
        w: 80,
        onClick: () => {
          audioSystem.playSfx('click');
          this.game.events.emit('camera:toggleSurface');
        },
      },
      {
        label: '圖鑑',
        w: 46,
        onClick: () => {
          audioSystem.playSfx('click');
          this.codexOverlay.setVisible(true);
        },
      },
      {
        label: '存',
        w: 32,
        onClick: () => this.game.events.emit('save:local'),
      },
      {
        label: '讀',
        w: 32,
        onClick: () => this.game.events.emit('save:loadLocal'),
      },
      {
        label: '教學',
        w: 46,
        onClick: () => {
          audioSystem.playSfx('click');
          this.tutorialOverlay.setVisible(true);
        },
      },
      {
        label: '聲',
        w: 30,
        ref: 'sfx',
        onClick: () => {
          const on = audioSystem.toggleMute();
          this.sfxBtnText.setText(on ? '聲' : '靜');
        },
      },
      {
        label: '♪',
        w: 30,
        ref: 'bgm',
        onClick: () => {
          const on = audioSystem.toggleBgm('base');
          this.bgmBtnText.setText(on ? '♪' : '✕');
        },
      },
    ];
    utilBtns.forEach((u) => {
      const r = this.add.rectangle(rx, 9, u.w, 32, PALETTE_HEX.DEEP_NAVY, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', u.onClick);
      const t = this.add.text(rx + u.w / 2, 25, u.label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      if (u.ref === 'sfx') this.sfxBtnText = t;
      if (u.ref === 'bgm') this.bgmBtnText = t;
      if (u.ref === 'font') this.fontBtnText = t;
      this.topBarRightGroup.add(r);
      this.attachButtonBevel(r, t, this.topBarRightGroup, PALETTE_HEX.CYBER_CYAN);
      this.topBarRightGroup.add(t);
      rx += u.w + 4;
    });
  }

  /**
   * 底部精簡工業金屬工具列＋內凹 LCD 訊息欄（44px 高，大字易讀）
   */
  private createBottomToolAndLogDock(): void {
    this.bottomDockBg = this.add.rectangle(0, 0, this.scale.width, 44, PALETTE_HEX.DEEP_NAVY, 0.001);
    this.bottomDockBg.setOrigin(0, 0);
    this.bottomDockBg.setInteractive();
    this.bindUiHover(this.bottomDockBg);

    this.bottomDockChrome = this.add.graphics();

    this.bottomToolGroup = this.add.container(0, 0);
    let tx = 12;
    BASE_TOOLS.forEach((btn) => {
      const bw = Math.max(58, btn.label.length * 13 + 14);
      const rect = this.add.rectangle(tx, 7, bw, 30, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('tool:select', btn.tool));

      const txt = this.add.text(tx + bw / 2, 22, btn.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      this.bottomToolGroup.add(rect);
      this.attachButtonBevel(rect, txt, this.bottomToolGroup);
      this.bottomToolGroup.add(txt);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
      tx += bw + 5;
    });

    this.bottomLogWellX = tx + 4;
    this.bottomLedGraphics = this.add.graphics();
    this.bottomToolGroup.add(this.bottomLedGraphics);
    this.updateBottomLed(PALETTE_HEX.EMERALD_GREEN);

    this.logText = this.add.text(this.bottomLogWellX + 20, 14, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.bottomToolGroup.add(this.logText);

    this.tileInfoText = this.add.text(0, 14, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.SILVER_MIST,
    }).setOrigin(1, 0);
    this.bottomToolGroup.add(this.tileInfoText);
  }

  private createRightTabbedPanel(): void {
    this.rightPanel = this.add.container(0, 0);
    const panelW = 312;
    const panelH = 568;

    const bg = this.add.rectangle(0, 0, panelW, panelH, PALETTE_HEX.DEEP_NAVY, 0.001);
    bg.setOrigin(0, 0);
    bg.setInteractive();
    this.bindUiHover(bg);
    this.rightPanel.add(bg);

    const drawerChrome = this.add.graphics();
    this.drawMetalPanel(drawerChrome, 0, 0, panelW, panelH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.96,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
    });
    // 分頁槽分隔凹槽線＋右下角狀態指示燈
    drawerChrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.85);
    drawerChrome.fillRect(6, 36, panelW - 12, 2);
    drawerChrome.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.5);
    drawerChrome.fillRect(6, 38, panelW - 12, 1);
    this.drawIndicatorLight(drawerChrome, panelW - 26, panelH - 10, PALETTE_HEX.EMERALD_GREEN, true);
    this.drawIndicatorLight(drawerChrome, panelW - 16, panelH - 10, PALETTE_HEX.CYBER_CYAN, true);
    this.rightPanel.add(drawerChrome);

    const tabs: Array<{ id: RightTabId; label: string }> = [
      { id: 'build', label: '建造' },
      { id: 'surface', label: '地上' },
      { id: 'research', label: '研產' },
      { id: 'giants', label: '兵器' },
      { id: 'strategy', label: '戰略' },
    ];

    tabs.forEach((t, idx) => {
      const bx = 8 + idx * 53;
      const rect = this.add.rectangle(bx, 10, 50, 23, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.switchRightTab(t.id));

      const txt = this.add.text(bx + 25, 21.5, t.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      txt.setOrigin(0.5, 0.5);

      this.rightPanel.add(rect);
      this.attachButtonBevel(rect, txt, this.rightPanel);
      this.rightPanel.add(txt);
      this.tabRects.set(t.id, rect);
      this.tabTexts.set(t.id, txt);
    });

    // 右上角收合抽屜按鈕
    const closeDrawer = this.add.rectangle(276, 10, 28, 23, PALETTE_HEX.CRIMSON_RED, 1);
    closeDrawer.setOrigin(0, 0);
    closeDrawer.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeDrawer);
    closeDrawer.on('pointerdown', () => {
      this.drawerOpen = false;
      this.rightPanel.setVisible(false);
      this.registry.set('pointerOverUI', false);
      this.syncTopDrawerButtons();
    });
    const closeDrawerTxt = this.add.text(290, 21.5, '✕', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.PURE_WHITE,
    }).setOrigin(0.5, 0.5);
    this.rightPanel.add(closeDrawer);
    this.attachButtonBevel(closeDrawer, closeDrawerTxt, this.rightPanel);
    this.rightPanel.add(closeDrawerTxt);

    this.buildTabBuild();
    this.buildTabSurface();
    this.buildTabResearch();
    this.buildTabGiants();
    this.buildTabStrategy();
  }

  private switchRightTab(tab: RightTabId): void {
    this.activeTab = tab;
    this.tabContainers.forEach((c, id) => c.setVisible(id === tab));
    this.tabRects.forEach((r, id) => {
      const active = id === tab;
      r.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.tabTexts.get(id)?.setColor(active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });
    this.syncTopDrawerButtons();
  }

  private buildTabBuild(): void {
    const c = this.add.container(0, 40);
    const headerWell = this.add.graphics();
    this.drawRecessedWell(headerWell, 10, 1, 292, 20, PALETTE_HEX.VOID_BLACK, 0.9, false);
    c.add(headerWell);
    c.add(
      this.add.text(16, 4, '12 種地下房間 ＋ 3 種陷阱（T8）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );

    ALL_ROOM_TOOLS.forEach((btn, idx) => {
      const y = 25 + idx * 24;
      const isTrap = btn.tool.startsWith('trap:');
      const rect = this.add.rectangle(10, y, 292, 21, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('tool:select', btn.tool));
      const txt = this.add.text(18, y + 4, btn.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(rect);
      this.attachButtonBevel(
        rect,
        txt,
        c,
        isTrap ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT
      );
      c.add(txt);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
    });

    this.rightPanel.add(c);
    this.tabContainers.set('build', c);
  }

  private buildTabSurface(): void {
    const c = this.add.container(0, 40);
    const summaryWell = this.add.graphics();
    this.drawRecessedWell(summaryWell, 10, 1, 292, 46, PALETTE_HEX.VOID_BLACK, 0.92, true);
    c.add(summaryWell);
    this.surfaceSummaryText = this.add.text(16, 5, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 4,
    });
    c.add(this.surfaceSummaryText);

    const surfaceBtns: Array<{ id: SurfaceFacilityId; label: string }> = [
      { id: 'dept_store', label: '建 百貨店 (500萬｜日賺450萬)' },
      { id: 'farm', label: '建 農田   (1000萬｜每5日+500t)' },
      { id: 'hospital', label: '建 醫院   (2.5萬萬｜日賺1200萬)' },
      { id: 'broadcast', label: '建 放送局 (2.5萬萬｜百貨+50%)' },
      { id: 'onsen', label: '建 溫泉   (10萬萬｜第3關解鎖)' },
    ];
    surfaceBtns.forEach((b, idx) => {
      const y = 52 + idx * 25;
      const r = this.add.rectangle(10, y, 292, 21, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('facility:buildSurface', b.id));
      const txt = this.add.text(18, y + 4, b.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.EMERALD_GREEN);
      c.add(txt);
    });

    const delSurf = this.add.rectangle(10, 180, 292, 21, PALETTE_HEX.ROCK_DARK, 1);
    delSurf.setOrigin(0, 0);
    delSurf.setInteractive({ useHandCursor: true });
    this.bindUiHover(delSurf);
    delSurf.on('pointerdown', () => this.game.events.emit('facility:demolishSurface'));
    const delSurfTxt = this.add.text(18, 184, '拆除最後一座地上偽裝設施', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(delSurf);
    this.attachButtonBevel(delSurf, delSurfTxt, c, PALETTE_HEX.CRIMSON_RED);
    c.add(delSurfTxt);

    c.add(
      this.add.text(12, 212, '防禦砲台（上限 10 座）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );

    const turretBtns: Array<{ id: TurretId; label: string }> = [
      { id: 'machine_gun', label: '建 機槍塔   (800萬｜射程2)' },
      { id: 'laser', label: '建 鐳射槍塔 (2500萬｜硬直)' },
      { id: 'missile', label: '建 導彈塔   (6000萬｜遠程)' },
      { id: 'drill_bomb', label: '建 鑽地彈塔 (1.5萬萬｜破防)' },
      { id: 'shield', label: '建 防護場   (4000萬｜減傷)' },
    ];
    turretBtns.forEach((b, idx) => {
      const y = 232 + idx * 25;
      const r = this.add.rectangle(10, y, 292, 21, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('facility:buildTurret', b.id));
      const txt = this.add.text(18, y + 4, b.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.AMBER_ORANGE);
      c.add(txt);
    });

    const delTur = this.add.rectangle(10, 360, 292, 21, PALETTE_HEX.ROCK_DARK, 1);
    delTur.setOrigin(0, 0);
    delTur.setInteractive({ useHandCursor: true });
    this.bindUiHover(delTur);
    delTur.on('pointerdown', () => this.game.events.emit('facility:demolishTurret'));
    const delTurTxt = this.add.text(18, 364, '拆除最後一座砲台', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(delTur);
    this.attachButtonBevel(delTur, delTurTxt, c, PALETTE_HEX.CRIMSON_RED);
    c.add(delTurTxt);

    this.rightPanel.add(c);
    this.tabContainers.set('surface', c);
  }

  private buildTabResearch(): void {
    const c = this.add.container(0, 40);
    const summaryWell = this.add.graphics();
    this.drawRecessedWell(summaryWell, 10, 1, 292, 70, PALETTE_HEX.VOID_BLACK, 0.92, true);
    c.add(summaryWell);
    this.researchSummaryText = this.add.text(16, 5, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.CYBER_CYAN,
      lineSpacing: 4,
    });
    c.add(this.researchSummaryText);

    RESEARCH_CATALOG.forEach((p, idx) => {
      const y = 76 + idx * 25;
      const r = this.add.rectangle(10, y, 292, 22, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('research:start', p.id));
      const txt = this.add.text(18, y + 4, `研發 ${p.name} (${p.requiredDoctors}博/${p.cost}萬)`, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.CYBER_CYAN);
      c.add(txt);
    });

    const prodHeaderY = 82 + RESEARCH_CATALOG.length * 25 + 6;
    c.add(
      this.add.text(12, prodHeaderY, '工場生產排程（每間輔助動力室 -2h）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );

    const prodBtns = [
      { id: 'food_ration_30', label: '排程 壓縮軍糧 +30t (80萬/24h)' },
      { id: 'ammo_mg', label: '排程 機關砲彈 +30發 (300萬/24h)' },
      { id: 'merch_auto', label: '排程 陣營原創商品 (依陣營)' },
    ];
    prodBtns.forEach((b, idx) => {
      const y = prodHeaderY + 20 + idx * 25;
      const r = this.add.rectangle(10, y, 292, 22, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('production:enqueue', b.id));
      const txt = this.add.text(18, y + 4, b.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.GOLD_BRIGHT);
      c.add(txt);
    });

    this.rightPanel.add(c);
    this.tabContainers.set('research', c);
  }

  private buildTabGiants(): void {
    const c = this.add.container(0, 40);
    const summaryWell = this.add.graphics();
    this.drawRecessedWell(summaryWell, 10, 1, 292, 52, PALETTE_HEX.VOID_BLACK, 0.92, true);
    c.add(summaryWell);
    this.giantsSummaryText = this.add.text(16, 5, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.ROYAL_PURPLE,
      lineSpacing: 4,
    });
    c.add(this.giantsSummaryText);

    GIANT_WEAPONS.forEach((gw, idx) => {
      const y = 60 + idx * 28;
      const r = this.add.rectangle(10, y, 292, 24, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('giant:acquire', gw.id));
      const tag = gw.flying ? '飛行' : '地面';
      const txt = this.add.text(18, y + 5, `整備 ${gw.name} [${tag}/${gw.cost}萬]`, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.ROYAL_PURPLE);
      c.add(txt);
    });

    const drillBtn = this.add.rectangle(10, 246, 292, 28, PALETTE_HEX.CRIMSON_RED, 1);
    drillBtn.setOrigin(0, 0);
    drillBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(drillBtn);
    drillBtn.on('pointerdown', () => this.game.events.emit('giant:drillBombTest'));
    const drillTxt = this.add.text(18, 253, '💥 模擬敵方鑽地彈擊中格納庫（T11）', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(drillBtn);
    this.attachButtonBevel(drillBtn, drillTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(drillTxt);

    const noteWell = this.add.graphics();
    this.drawRecessedWell(noteWell, 10, 282, 292, 86, PALETTE_HEX.VOID_BLACK, 0.88, false);
    c.add(noteWell);
    c.add(
      this.add.text(
        16,
        288,
        '說明（設計文件 §5.3、§7.2）：\n• 出擊上限 4 架巨大兵器，會自動聯同小隊出戰。\n• 格納庫通電時每日自動回血 +60 HP。\n• 格納庫被鑽地彈命中即全毀，庫內兵器全死！',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: PALETTE.SILVER_MIST,
          lineSpacing: 5,
          wordWrap: { width: 280 },
        }
      )
    );

    this.rightPanel.add(c);
    this.tabContainers.set('giants', c);
  }

  private buildTabStrategy(): void {
    const c = this.add.container(0, 40);

    const jBtn = this.add.rectangle(10, 4, 142, 22, PALETTE_HEX.CYBER_CYAN, 1);
    jBtn.setOrigin(0, 0);
    jBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(jBtn);
    jBtn.on('pointerdown', () => this.game.events.emit('faction:switch', 'justice'));
    const jTxt = this.add.text(28, 8, '正義方（英雄）', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.VOID_BLACK,
    });
    c.add(jBtn);
    this.attachButtonBevel(jBtn, jTxt, c);
    c.add(jTxt);

    const eBtn = this.add.rectangle(160, 4, 142, 22, PALETTE_HEX.ROYAL_PURPLE, 1);
    eBtn.setOrigin(0, 0);
    eBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(eBtn);
    eBtn.on('pointerdown', () => this.game.events.emit('faction:switch', 'evil'));
    const eTxt = this.add.text(182, 8, '惡方（怪人）', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(eBtn);
    this.attachButtonBevel(eBtn, eTxt, c);
    c.add(eTxt);

    for (let m = 1; m <= 5; m += 1) {
      const bx = 10 + (m - 1) * 59;
      const r = this.add.rectangle(bx, 32, 55, 20, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('mission:select', m));
      const txt = this.add.text(bx + 12, 35, `第${m}關`, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.GOLD_BRIGHT);
      c.add(txt);
    }

    const intelWell = this.add.graphics();
    this.drawRecessedWell(intelWell, 10, 56, 292, 96, PALETTE_HEX.VOID_BLACK, 0.92, true);
    // 敵方情報立繪內凹槽＋紅色警戒燈（常態顯示敵對陣營指揮／通訊員立繪）
    this.drawRecessedWell(intelWell, 256, 60, 42, 44, PALETTE_HEX.DEEP_NAVY, 0.95, true);
    this.drawIndicatorLight(intelWell, 292, 66, PALETTE_HEX.CRIMSON_RED, true);
    c.add(intelWell);

    this.enemyIntelPortrait = this.add.image(277, 82, 'portrait-evil');
    this.applyOperatorPortrait(this.enemyIntelPortrait, 'evil', 36, 38);
    c.add(this.enemyIntelPortrait);

    this.strategySummaryText = this.add.text(16, 60, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
    });
    c.add(this.strategySummaryText);

    const comboWell = this.add.graphics();
    this.drawRecessedWell(comboWell, 10, 158, 292, 44, PALETTE_HEX.VOID_BLACK, 0.9, false);
    c.add(comboWell);
    this.comboTransformText = this.add.text(16, 162, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 4,
    });
    c.add(this.comboTransformText);

    const assignBtn = this.add.rectangle(10, 208, 142, 22, PALETTE_HEX.SLATE_BLUE, 1);
    assignBtn.setOrigin(0, 0);
    assignBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(assignBtn);
    assignBtn.on('pointerdown', () => this.game.events.emit('personnel:assignSecurity'));
    const assignTxt = this.add.text(18, 212, '[P] 派駐保安室', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(assignBtn);
    this.attachButtonBevel(assignBtn, assignTxt, c, PALETTE_HEX.EMERALD_GREEN);
    c.add(assignTxt);

    const restBtn = this.add.rectangle(160, 208, 142, 22, PALETTE_HEX.SLATE_BLUE, 1);
    restBtn.setOrigin(0, 0);
    restBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(restBtn);
    restBtn.on('pointerdown', () => this.game.events.emit('personnel:rest'));
    const restTxt = this.add.text(168, 212, '[M] 休整降反逆', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(restBtn);
    this.attachButtonBevel(restBtn, restTxt, c, PALETTE_HEX.CYBER_CYAN);
    c.add(restTxt);

    const tfBtn = this.add.rectangle(10, 236, 292, 24, PALETTE_HEX.ROYAL_PURPLE, 1);
    tfBtn.setOrigin(0, 0);
    tfBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(tfBtn);
    tfBtn.on('pointerdown', () => this.game.events.emit('personnel:transform'));
    const tfTxt = this.add.text(24, 241, '[U] 觸發英雄變身 ／ 怪人再改造', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(tfBtn);
    this.attachButtonBevel(tfBtn, tfTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(tfTxt);

    const waveBtn = this.add.rectangle(10, 268, 292, 26, PALETTE_HEX.AMBER_ORANGE, 1);
    waveBtn.setOrigin(0, 0);
    waveBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(waveBtn);
    waveBtn.on('pointerdown', () => this.game.events.emit('battle:startWave'));
    const waveTxt = this.add.text(24, 274, '[K] 迎擊來襲小隊 ／ 中Boss 親征', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.VOID_BLACK,
    });
    c.add(waveBtn);
    this.attachButtonBevel(waveBtn, waveTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(waveTxt);

    const assaultBtn = this.add.rectangle(10, 300, 292, 28, PALETTE_HEX.CRIMSON_RED, 1);
    assaultBtn.setOrigin(0, 0);
    assaultBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(assaultBtn);
    assaultBtn.on('pointerdown', () => this.game.events.emit('battle:assaultBase'));
    const assaultTxt = this.add.text(24, 307, '[L] 總攻敵方主基地（斬首過關）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.PURE_WHITE,
    });
    c.add(assaultBtn);
    this.attachButtonBevel(assaultBtn, assaultTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(assaultTxt);

    this.evilOpsGroup = this.add.container(0, 340);
    this.evilOpsGroup.add(
      this.add.text(12, 0, '😈 惡方專屬作戰計劃（T9）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.CRIMSON_RED,
      })
    );
    const ops: Array<{ id: 'steal_funds' | 'kidnap_doctor' | 'sabotage'; label: string }> = [
      { id: 'steal_funds', label: '作戰：暗影劫金 (+2500萬)' },
      { id: 'kidnap_doctor', label: '作戰：擄拐教授 (+3博士)' },
      { id: 'sabotage', label: '作戰：潛入爆破 (弱化敵軍)' },
    ];
    ops.forEach((op, idx) => {
      const y = 20 + idx * 24;
      const r = this.add.rectangle(10, y, 292, 20, PALETTE_HEX.ROCK_DARK, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('evil:operation', op.id));
      const txt = this.add.text(18, y + 3, op.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      this.evilOpsGroup.add(r);
      this.attachButtonBevel(r, txt, this.evilOpsGroup, PALETTE_HEX.CRIMSON_RED);
      this.evilOpsGroup.add(txt);
    });
    c.add(this.evilOpsGroup);

    this.rightPanel.add(c);
    this.tabContainers.set('strategy', c);
  }

  private redrawCutsceneChrome(isCrisis: boolean): void {
    if (!this.cutsceneChrome) return;
    const g = this.cutsceneChrome;
    g.clear();

    const w = 540;
    const h = 86;
    const x = -w / 2;
    const y = -h / 2;

    // 半透明工業金屬通訊對話框（不遮死地面主戰場，同時透出底層基地輪廓）
    this.drawMetalPanel(g, x, y, w, h, {
      baseColor: isCrisis ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE,
      alpha: 0.88,
      rivets: true,
      hazardTop: true,
      hazardColor: isCrisis ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: isCrisis ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.CYBER_CYAN,
    });

    // 底部細警示條點綴
    this.drawHazardStrip(
      g,
      x + 4,
      y + h - 7,
      w - 8,
      3,
      isCrisis ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.STEEL_GRAY
    );

    // 左側立繪內凹監控窗
    this.drawRecessedWell(g, x + 10, y + 10, 72, 66, PALETTE_HEX.DEEP_NAVY, 0.92, true);
    g.fillStyle(
      isCrisis ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.CYBER_CYAN,
      0.92
    );
    g.fillRect(x + 12, y + 73, 68, 2);

    // 右側通訊頻道標題列＋內凹深黑 LCD 警告訊息槽
    this.drawIndicatorLight(
      g,
      x + 96,
      y + 19,
      isCrisis ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN,
      true
    );
    this.drawRecessedWell(g, x + 88, y + 29, w - 98, 47, PALETTE_HEX.VOID_BLACK, 0.9, true);
  }

  private createCutsceneBanner(): void {
    this.cutsceneBanner = this.add.container(0, 0);
    this.cutsceneBanner.setDepth(9900);
    this.cutsceneBanner.setVisible(false);

    this.cutsceneChrome = this.add.graphics();
    this.redrawCutsceneChrome(false);

    this.cutscenePortrait = this.add.image(-224, 0, 'portrait-justice');
    this.applyOperatorPortrait(this.cutscenePortrait, this.currentFaction, 64, 64);

    this.cutsceneHeaderText = this.add.text(-164, -24, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.CYBER_CYAN,
    });
    this.cutsceneHeaderText.setOrigin(0, 0.5);

    this.cutsceneText = this.add.text(-172, 9, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.GOLD_BRIGHT,
      wordWrap: { width: 424 },
      lineSpacing: 3,
    });
    this.cutsceneText.setOrigin(0, 0.5);

    this.cutsceneBanner.add([
      this.cutsceneChrome,
      this.cutscenePortrait,
      this.cutsceneHeaderText,
      this.cutsceneText,
    ]);
  }

  private clearCutsceneQueue(): void {
    this.cutsceneQueue = [];
    if (this.cutsceneTimer) {
      this.cutsceneTimer.remove(false);
      this.cutsceneTimer = null;
    }
  }

  private enqueueCutsceneBanner(
    payload: string | { lines: string[]; header?: string; durationMs?: number }
  ): void {
    if (typeof payload === 'string') {
      this.clearCutsceneQueue();
      this.showCutsceneBanner(payload);
      return;
    }
    const cleanLines = payload.lines.filter((line) => line.trim().length > 0);
    if (cleanLines.length === 0) return;

    const baseDuration = payload.durationMs ?? 2600;
    this.clearCutsceneQueue();
    this.cutsceneQueue = cleanLines.map((text, idx) => ({
      text,
      header:
        payload.header !== undefined
          ? `${payload.header} (${idx + 1}/${cleanLines.length})`
          : undefined,
      durationMs: baseDuration,
    }));
    this.playNextCutsceneFromQueue();
  }

  private playNextCutsceneFromQueue(): void {
    const next = this.cutsceneQueue.shift();
    if (!next) return;
    const hasMore = this.cutsceneQueue.length > 0;
    this.showCutsceneBanner(next.text, next.header, next.durationMs, hasMore);
    if (hasMore) {
      this.cutsceneTimer = this.time.delayedCall(next.durationMs, () => {
        this.cutsceneTimer = null;
        if (!this.scene.isActive()) return;
        this.playNextCutsceneFromQueue();
      });
    }
  }

  private showCutsceneBanner(
    text: string,
    customHeader?: string,
    durationMs?: number,
    keepOpenForNext = false
  ): void {
    const isCombine = /五機合體/.test(text);
    const isCounterattackWin = /反攻成功/.test(text);
    const isCrisis =
      !isCombine &&
      !isCounterattackWin &&
      /⚠|緊急|💥|直擊|撤退|進攻|低於\s*30%|警報/.test(text);
    const opName = this.currentFaction === 'evil' ? '通訊員・黑咲' : '通訊員・小嵐';

    this.redrawCutsceneChrome(isCrisis);
    this.applyOperatorPortrait(this.cutscenePortrait, this.currentFaction, 64, 64);
    this.cutsceneHeaderText.setText(
      customHeader
        ? `${customHeader} // ${opName}`
        : isCounterattackWin
          ? `★ COUNTERATTACK VICTORY // ${opName}`
          : isCombine
            ? `★ SUPER COMBINE // ${opName}`
            : isCrisis
              ? `▲ EMERGENCY COMMS // ${opName}`
              : `■ HQ COMMS // ${opName}`
    );
    this.cutsceneHeaderText.setColor(
      isCombine || isCounterattackWin
        ? PALETTE.GOLD_BRIGHT
        : isCrisis
          ? PALETTE.CRIMSON_RED
          : PALETTE.CYBER_CYAN
    );
    this.cutsceneText.setText(text);
    this.cutsceneText.setColor(
      isCombine || isCounterattackWin || isCrisis ? PALETTE.GOLD_BRIGHT : PALETTE.PURE_WHITE
    );

    const targetY = this.cutsceneBaseY || this.scale.height - 96;
    this.cutsceneBanner.setVisible(true);
    this.cutsceneBanner.setAlpha(0.96);
    this.cutsceneBanner.setY(targetY + 12);
    this.tweens.killTweensOf(this.cutsceneBanner);
    this.tweens.add({
      targets: this.cutsceneBanner,
      y: targetY,
      duration: 180,
      ease: 'Cubic.easeOut',
    });
    if (!keepOpenForNext) {
      this.tweens.add({
        targets: this.cutsceneBanner,
        alpha: 0,
        delay: durationMs ?? (isCrisis ? 2800 : 2000),
        duration: 500,
        onComplete: () => this.cutsceneBanner.setVisible(false),
      });
    }
  }

  private createTutorialOverlay(): void {
    this.tutorialOverlay = this.add.container(0, 0);
    this.tutorialOverlay.setDepth(10002);
    this.tutorialOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 2000, 1400, PALETTE_HEX.VOID_BLACK, 0.82);
    bg.setInteractive();
    this.bindUiHover(bg);

    const card = this.add.rectangle(0, 0, 560, 340, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setStrokeStyle(3, PALETTE_HEX.CYBER_CYAN, 1);

    const title = this.add.text(0, -140, '📘 新手教學 — 第一關快速通關指南', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: PALETTE.GOLD_BRIGHT,
    });
    title.setOrigin(0.5, 0.5);

    const body = this.add.text(
      -250,
      -106,
      '1. 挖掘尋寶：選用 [2] 挖地工具點擊地下軟土，開闢基地空間並尋找「特殊裝置」解鎖硬土。\n\n' +
        '2. 建造供電：開啟右上「建造」分頁，優先興建【動力室】，再相鄰建造研究室／保安室（斷動力即停運！）。\n\n' +
        '3. 格納庫與巨大兵器：建造 2×2【格納庫】並於「兵器」分頁整備巨大機器人，開戰時自動升空出擊。\n\n' +
        '4. 地上經營：於「地上」分頁興建百貨店＋放送局賺取資金、建農田補糧，並架設防禦砲台。\n\n' +
        '5. 迎擊與反攻：按 [K] 迎擊來襲敵軍（擊退後有機會自動發動反攻敵方據點！），按 [L] 總攻敵司令通關！',
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 500 },
        lineSpacing: 4,
      }
    );

    const closeBtn = this.add.rectangle(0, 134, 150, 32, PALETTE_HEX.GOLD_BRIGHT, 1);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      this.tutorialOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const closeTxt = this.add.text(0, 134, '明白，開始遊戲！', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.VOID_BLACK,
    });
    closeTxt.setOrigin(0.5, 0.5);

    this.tutorialOverlay.add([bg, card, title, body, closeBtn, closeTxt]);
  }

  private createCodexOverlay(): void {
    this.codexOverlay = this.add.container(0, 0);
    this.codexOverlay.setDepth(10002);
    this.codexOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 2000, 1400, PALETTE_HEX.VOID_BLACK, 0.82);
    bg.setInteractive();
    this.bindUiHover(bg);

    const card = this.add.rectangle(0, 0, 740, 500, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setStrokeStyle(3, PALETTE_HEX.GOLD_BRIGHT, 1);

    const title = this.add.text(-346, -226, '📖 單位圖鑑（基礎＋R1＋R2＋巨大機＆怪獸）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.GOLD_BRIGHT,
    });
    title.setOrigin(0, 0.5);

    const rosterPage = this.add.container(0, 0);
    const r2Page = this.add.container(0, 0);
    const giantPage = this.add.container(0, 0);
    r2Page.setVisible(false);
    giantPage.setVisible(false);

    const tabRosterRect = this.add.rectangle(76, -226, 88, 24, PALETTE_HEX.GOLD_BRIGHT, 1);
    tabRosterRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabRosterRect);
    const tabRosterTxt = this.add
      .text(76, -226, '基礎＆R1', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const tabR2Rect = this.add.rectangle(172, -226, 88, 24, PALETTE_HEX.SLATE_BLUE, 1);
    tabR2Rect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabR2Rect);
    const tabR2Txt = this.add
      .text(172, -226, 'R2新角', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const tabGiantRect = this.add.rectangle(282, -226, 116, 24, PALETTE_HEX.SLATE_BLUE, 1);
    tabGiantRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabGiantRect);
    const tabGiantTxt = this.add
      .text(282, -226, '巨大機＆怪獸', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const switchCodexTab = (tab: 'r1' | 'r2' | 'giant'): void => {
      rosterPage.setVisible(tab === 'r1');
      r2Page.setVisible(tab === 'r2');
      giantPage.setVisible(tab === 'giant');
      tabRosterRect.setFillStyle(tab === 'r1' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      tabRosterTxt.setColor(tab === 'r1' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      tabR2Rect.setFillStyle(tab === 'r2' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      tabR2Txt.setColor(tab === 'r2' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      tabGiantRect.setFillStyle(tab === 'giant' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      tabGiantTxt.setColor(tab === 'giant' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      audioSystem.playSfx('click');
    };
    tabRosterRect.on('pointerdown', () => switchCodexTab('r1'));
    tabR2Rect.on('pointerdown', () => switchCodexTab('r2'));
    tabGiantRect.on('pointerdown', () => switchCodexTab('giant'));

    const jHeroes = JUSTICE_UNITS.filter((u) => u.category === 'hero')
      .map((u) => `${u.name}(攻${u.atk}/防${u.def})`)
      .join('、');
    const eHeroes = EVIL_UNITS.filter((u) => u.category === 'hero')
      .map((u) => `${u.name}(攻${u.atk}/防${u.def})`)
      .join('、');
    const giants = GIANT_WEAPONS.map(
      (g) => `• ${g.name} [${g.flying ? '飛' : '地'}] HP${g.maxHp} 攻${g.atk}`
    ).join('  ');
    const combos = SQUAD_COMBOS.map(
      (c) => `[${c.faction === 'justice' ? '正' : '惡'}]${c.name}(×${c.bonusMultiplier})`
    ).join('  ');

    const body = this.add.text(
      -346,
      -202,
      `【初始英雄】${jHeroes}\n` +
        `【初始怪人】${eHeroes}\n` +
        `【巨大兵器】${giants}\n` +
        `【組合技】${combos}`,
      {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: 692 },
        lineSpacing: 2,
      }
    );

    const r1Header = this.add.text(-346, -126, '★ R1 新增正派英雄（H01–H05）                ★ R1 新增邪派反派（V01–V05）', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.CYBER_CYAN,
    });

    const methodLabel: Record<string, string> = {
      research: '研究',
      espionage: '諜報',
      treasure: '寶箱',
      event: '事件',
    };

    const r1Items: Phaser.GameObjects.GameObject[] = [];
    const r2Items: Phaser.GameObjects.GameObject[] = [];
    const renderColumn = (
      list: typeof R1_HERO_UNITS,
      startX: number,
      target: Phaser.GameObjects.GameObject[],
      startY = -94,
      rowStep = 56
    ): void => {
      list.forEach((u, idx) => {
        const y = startY + idx * rowStep;
        const rowBg = this.add.rectangle(startX + 165, y + 16, 332, 48, PALETTE_HEX.SLATE_BLUE, 0.55);
        rowBg.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.8);

        const heroFrame = getR1HeroSheetFrame(u.id);
        const villainFrame = getR1VillainSheetFrame(u.id);
        const r1Sheet: { key: string; frame: number } | null =
          heroFrame !== undefined && this.textures.exists(R1_HEROES_SHEET_KEY)
            ? { key: R1_HEROES_SHEET_KEY, frame: heroFrame }
            : villainFrame !== undefined && this.textures.exists(R1_VILLAINS_SHEET_KEY)
              ? { key: R1_VILLAINS_SHEET_KEY, frame: villainFrame }
              : null;
        const useWolvArt =
          r1Sheet === null &&
          u.id === 'hero_wolverine' &&
          this.textures.exists('sprite-wolverine-art');
        const portrait = r1Sheet
          ? this.add
              .image(startX + 20, y + 16, r1Sheet.key, r1Sheet.frame)
              .setDisplaySize(36, 36)
          : this.add
              .image(startX + 20, y + 16, useWolvArt ? 'sprite-wolverine-art' : `portrait-${u.id}`)
              .setDisplaySize(32, 32);
        const animSpr = r1Sheet
          ? this.add
              .sprite(startX + 52, y + 16, r1Sheet.key, r1Sheet.frame)
              .setDisplaySize(32, 32)
          : this.add
              .sprite(startX + 52, y + 16, useWolvArt ? 'sprite-wolverine-art' : `sprite-${u.id}-walk-0`)
              .setDisplaySize(28, 28);
        if (!r1Sheet && !useWolvArt && this.anims.exists(`${u.id}-walk`)) {
          animSpr.play(`${u.id}-walk`);
        }

        const method = methodLabel[u.acquireMethod ?? 'event'] ?? '事件';
        const gate = u.unlockMission && u.unlockMission > 1 ? `・關${u.unlockMission}` : '';
        const info = this.add.text(
          startX + 70,
          y - 2,
          `${u.name} [${u.flying ? '飛行' : '地面'}]  取得:${method}${gate}\n` +
            `HP${u.maxHp} 攻${u.atk} 防${u.def} 必殺${u.special}「${u.specialName ?? ''}」`,
          {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: PALETTE.PURE_WHITE,
            lineSpacing: 3,
          }
        );
        target.push(rowBg, portrait, animSpr, info);
      });
    };

    renderColumn(R1_HERO_UNITS, -346, r1Items);
    renderColumn(R1_VILLAIN_UNITS, 10, r1Items);
    rosterPage.add([body, r1Header, ...r1Items]);

    const r2Header = this.add.text(
      -346,
      -196,
      '★ R2 最終擴充正派英雄（H06–H10）            ★ R2 最終擴充邪派反派（V06–V10）',
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.CYBER_CYAN,
      }
    );
    renderColumn(R2_HERO_UNITS, -346, r2Items, -162, 64);
    renderColumn(R2_VILLAIN_UNITS, 10, r2Items, -162, 64);
    r2Page.add([r2Header, ...r2Items]);

    const giantHeader = this.add.text(
      -346,
      -198,
      '★ 我方巨大機器人（G01–G04）                  ★ 敵方巨大怪獸 Boss（M01–M04）',
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.CYBER_CYAN,
      }
    );
    const giantItems: Phaser.GameObjects.GameObject[] = [giantHeader];
    const renderGiantColumn = (
      list: typeof GIANT_HERO_UNITS,
      startX: number,
      isMonster: boolean
    ): void => {
      list.forEach((u, idx) => {
        const y = -168 + idx * 88;
        const rowBg = this.add.rectangle(
          startX + 165,
          y + 32,
          332,
          78,
          isMonster ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE,
          0.65
        );
        rowBg.setStrokeStyle(
          1,
          isMonster ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT,
          0.85
        );

        const sheetKey = isMonster ? GIANT_MONSTERS_SHEET_KEY : GIANT_ROBOTS_SHEET_KEY;
        const frame = isMonster
          ? getGiantMonsterSheetFrame(u.id)
          : getGiantRobotSheetFrame(u.id);
        const fallbackKey = isMonster
          ? this.textures.exists('enemy-mech-sheet')
            ? 'enemy-mech-sheet'
            : 'enemy-mech-0'
          : this.textures.exists('hero-mech-sheet')
            ? 'hero-mech-sheet'
            : 'hero-mech-0';
        const icon =
          frame !== undefined && this.textures.exists(sheetKey)
            ? this.add.image(startX + 36, y + 32, sheetKey, frame).setDisplaySize(64, 64)
            : this.add.image(startX + 36, y + 32, fallbackKey, 0).setDisplaySize(54, 58);

        const roleTag = isMonster ? '怪獸Boss' : u.id === 'giant_g03' ? '五機合體' : '巨大英雄';
        const info = this.add.text(
          startX + 76,
          y + 4,
          `${u.name} [${roleTag}]\n` +
            `HP ${u.maxHp}  攻 ${u.atk}  防 ${u.def}  必殺 ${u.special}\n` +
            `絕招：「${u.specialName ?? ''}」  ${u.flying ? '空戰可' : '陸戰型'}`,
          {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: PALETTE.PURE_WHITE,
            lineSpacing: 4,
          }
        );
        giantItems.push(rowBg, icon, info);
      });
    };
    renderGiantColumn(GIANT_HERO_UNITS, -346, false);
    renderGiantColumn(GIANT_MONSTER_UNITS, 10, true);
    giantPage.add(giantItems);

    const closeBtn = this.add.rectangle(0, 222, 140, 30, PALETTE_HEX.CYBER_CYAN, 1);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      this.codexOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const closeTxt = this.add.text(0, 222, '關閉圖鑑', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.VOID_BLACK,
    });
    closeTxt.setOrigin(0.5, 0.5);

    this.codexOverlay.add([
      bg,
      card,
      title,
      tabRosterRect,
      tabRosterTxt,
      tabR2Rect,
      tabR2Txt,
      tabGiantRect,
      tabGiantTxt,
      rosterPage,
      r2Page,
      giantPage,
      closeBtn,
      closeTxt,
    ]);
  }

  private createBankruptOverlay(): void {
    this.bankruptOverlay = this.add.container(0, 0);
    this.bankruptOverlay.setDepth(10000);
    this.bankruptOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 2000, 1400, PALETTE_HEX.VOID_BLACK, 0.8);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    const card = this.add.rectangle(0, 0, 480, 210, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setOrigin(0.5, 0.5);
    card.setStrokeStyle(3, PALETTE_HEX.CRIMSON_RED, 1);

    const heading = this.add.text(0, -68, '破產失敗 — GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: PALETTE.CRIMSON_RED,
    });
    heading.setOrigin(0.5, 0.5);

    this.bankruptReasonText = this.add.text(0, -10, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.PURE_WHITE,
      align: 'center',
      wordWrap: { width: 430 },
    });
    this.bankruptReasonText.setOrigin(0.5, 0.5);

    const restartBtn = this.add.rectangle(0, 62, 180, 36, PALETTE_HEX.GOLD_BRIGHT, 1);
    restartBtn.setOrigin(0.5, 0.5);
    restartBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(restartBtn);
    restartBtn.on('pointerdown', () => {
      this.registry.set('pointerOverUI', false);
      this.game.events.emit('game:restart');
    });

    const restartText = this.add.text(0, 62, '重新開始本關', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.VOID_BLACK,
    });
    restartText.setOrigin(0.5, 0.5);

    this.bankruptOverlay.add([backdrop, card, heading, this.bankruptReasonText, restartBtn, restartText]);
  }

  private createMissionClearOverlay(): void {
    this.clearOverlay = this.add.container(0, 0);
    this.clearOverlay.setDepth(10001);
    this.clearOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 2000, 1400, PALETTE_HEX.VOID_BLACK, 0.8);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    const card = this.add.rectangle(0, 0, 500, 230, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setOrigin(0.5, 0.5);
    card.setStrokeStyle(3, PALETTE_HEX.GOLD_BRIGHT, 1);

    const heading = this.add.text(0, -76, '🏆 關卡過關！MISSION CLEAR', {
      fontFamily: 'monospace',
      fontSize: '19px',
      color: PALETTE.GOLD_BRIGHT,
    });
    heading.setOrigin(0.5, 0.5);

    this.clearDetailText = this.add.text(0, -8, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.PURE_WHITE,
      align: 'center',
      lineSpacing: 6,
    });
    this.clearDetailText.setOrigin(0.5, 0.5);

    this.nextMissionBtn = this.add.rectangle(0, 74, 210, 36, PALETTE_HEX.EMERALD_GREEN, 1);
    this.nextMissionBtn.setOrigin(0.5, 0.5);
    this.nextMissionBtn.setStrokeStyle(2, PALETTE_HEX.PURE_WHITE, 1);
    this.nextMissionBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.nextMissionBtn);
    this.nextMissionBtn.on('pointerdown', () => {
      this.registry.set('pointerOverUI', false);
      this.game.events.emit('mission:next');
    });

    this.nextMissionBtnText = this.add.text(0, 74, '進入下一關', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.VOID_BLACK,
    });
    this.nextMissionBtnText.setOrigin(0.5, 0.5);

    this.clearOverlay.add([
      backdrop,
      card,
      heading,
      this.clearDetailText,
      this.nextMissionBtn,
      this.nextMissionBtnText,
    ]);
  }

  private layoutResponsiveElements(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const cy = h / 2;
    const drawerScale = this.fontPreset === 'L' ? 1.3 : this.fontPreset === 'M' ? 1.15 : 1.0;

    if (this.topBarBg) {
      this.topBarBg.setSize(w, 50);
    }
    this.redrawTopBarChrome(w);
    if (this.topBarRightGroup) {
      // 右側按鈕組總寬約 664px，緊貼右邊緣
      this.topBarRightGroup.setPosition(Math.max(826, w - 670), 0);
    }

    if (this.rightPanel) {
      this.rightPanel.setScale(drawerScale);
      this.rightPanel.setPosition(w - 312 * drawerScale - 10, 56);
    }
    if (this.cutsceneBanner) {
      const bannerScale = Math.min(1, Math.max(0.72, (w - 24) / 540));
      this.cutsceneBanner.setScale(bannerScale);
      this.cutsceneBaseY = h - 44 - Math.round(50 * bannerScale);
      this.cutsceneBanner.setPosition(cx, this.cutsceneBaseY);
    }
    if (this.tutorialOverlay) this.tutorialOverlay.setPosition(cx, cy);
    if (this.codexOverlay) this.codexOverlay.setPosition(cx, cy);
    if (this.bankruptOverlay) this.bankruptOverlay.setPosition(cx, cy);
    if (this.clearOverlay) this.clearOverlay.setPosition(cx, cy);

    if (this.bottomDockBg && this.bottomToolGroup) {
      this.bottomDockBg.setPosition(0, h - 44);
      this.bottomDockBg.setSize(w, 44);
      this.redrawBottomDockChrome(w, h);
      this.bottomToolGroup.setPosition(0, h - 44);
      if (this.tileInfoText) {
        this.tileInfoText.setPosition(w - 16, 14);
      }
    }
  }

  private renderState(state: HudStatePayload): void {
    const totalHours = Math.floor(state.gameHours);
    const day = Math.floor(totalHours / 24) + 1;
    const hourStr = String(totalHours % 24).padStart(2, '0');

    const factionChanged = this.currentFaction !== state.faction;
    this.currentFaction = state.faction;
    this.applyOperatorPortrait(this.portraitImg, state.faction, 36, 38);
    if (this.enemyIntelPortrait) {
      this.applyOperatorPortrait(
        this.enemyIntelPortrait,
        state.faction === 'evil' ? 'justice' : 'evil',
        36,
        38
      );
    }
    if (factionChanged) {
      this.redrawTopBarChrome(this.scale.width);
    }

    // 更新頂部工業控制台狀態指示燈（電力／糧食經濟／模擬速度）
    const powerLed = !state.powerSummary.hasPowerSource
      ? PALETTE_HEX.CRIMSON_RED
      : state.powerSummary.unpoweredRooms > 0
        ? PALETTE_HEX.AMBER_ORANGE
        : PALETTE_HEX.EMERALD_GREEN;
    const econLed = state.bankrupt
      ? PALETTE_HEX.CRIMSON_RED
      : state.foodShortage || state.funds < 300
        ? PALETTE_HEX.AMBER_ORANGE
        : PALETTE_HEX.EMERALD_GREEN;
    const speedLed =
      state.speedMode === 'PAUSED'
        ? PALETTE_HEX.AMBER_ORANGE
        : state.speedMode === 'FAST'
          ? PALETTE_HEX.GOLD_BRIGHT
          : PALETTE_HEX.CYBER_CYAN;
    this.updateTopLeds(powerLed, econLed, speedLed);

    const logIsWarn = /⚠|破產|不足|停電|受創|失敗|全毀/.test(state.lastMessage);
    this.updateBottomLed(logIsWarn ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN);

    const factionLabel =
      this.lang === 'en'
        ? state.faction === 'evil'
          ? 'EVIL'
          : 'JUSTICE'
        : state.faction === 'evil'
          ? '惡方'
          : '正義';
    const coordStr = state.hoverTile
      ? `(${state.hoverTile.tx},${state.hoverTile.ty})`
      : `(${state.unitTile.tx},${state.unitTile.ty})`;
    this.titleText.setText(
      `[${factionLabel} 關${state.missionId}] Day ${day} ${hourStr}:00 │ 房 ${state.roomCount}/${state.maxRooms} │ 寶箱 ${state.treasuresFound} │ ${coordStr}`
    );

    const foodWarn = state.foodShortage ? '!' : '';
    this.statusText.setText(
      `糧 ${state.food}t${foodWarn} │ 資金 ${state.funds.toLocaleString()}萬 │ 彈${state.ammo} 商${state.goods} │ 日收+${state.dailySurfaceIncome} 支-${state.dailySalary + state.dailyMaintenance}`
    );

    this.cashflowText.setText('');

    SPEED_BUTTONS.forEach(({ mode }) => {
      const rect = this.speedRects.get(mode);
      const txt = this.speedTexts.get(mode);
      if (!rect || !txt) return;
      const active = state.speedMode === mode;
      rect.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      txt.setColor(active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    [...BASE_TOOLS, ...ALL_ROOM_TOOLS].forEach(({ tool }) => {
      const rect = this.toolRects.get(tool);
      const txt = this.toolTexts.get(tool);
      if (!rect || !txt) return;
      const isActive = state.tool === tool;
      rect.setFillStyle(isActive ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.SLATE_BLUE, 1);
      txt.setColor(isActive ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    this.surfaceSummaryText.setText(
      `地上偽裝：${state.surfaceCount}/${state.maxSurface}（農田 ${state.farmCount}）｜日收益 +${state.dailySurfaceIncome} 萬\n` +
        `防禦砲台：${state.turretCount}/${state.maxTurrets}｜總火力評級：${state.turretPower}`
    );

    const rq = state.researchQueue[0];
    const pq = state.productionQueue[0];
    this.researchSummaryText.setText(
      `博士研究力：${state.personnel.doctorCapacity} 單位（Lv99 需 8 博士）\n` +
        `輔助動力室：${state.auxPowerCount} 間（研-${state.auxPowerCount * 4}h／產-${state.auxPowerCount * 2}h）\n` +
        `研究隊列：${rq ? `${rq.name} ${rq.remainingHours.toFixed(1)}h${rq.paused ? '[停電]' : ''}` : '空閒'}（已完 ${state.researchCompletedCount}）\n` +
        `生產隊列：${pq ? `${pq.name} ${pq.remainingHours.toFixed(1)}h${pq.paused ? '[停電]' : ''}` : '空閒'}`
    );

    this.giantsSummaryText.setText(
      `格納庫：${state.hangarCount} 座｜巨大兵器存活：${state.giantAliveCount} 架\n` +
        `編入出擊：${state.giantDeployedCount}/${state.maxDeployedGiants} 架（自動參戰）`
    );

    const ps = state.personnel;
    const es = state.enemySummary;
    this.strategySummaryText.setText(
      `關卡：${state.missionTitle}\n` +
        `敵方司令：${es.commanderName} (Lv${es.commanderLevel})\n` +
        `中Boss：${es.activeMidBossLabel} (${es.defeatedMidBosses}/${es.totalMidBosses})\n` +
        `人員：${ps.totalActive}｜小隊：${ps.heroesInSquad}/8｜最高反逆：${ps.maxRebellion}%`
    );

    this.comboTransformText.setText(
      `組合技：${ps.activeComboName ?? '無'}\n` +
        `變身／再改造：已進化 ${ps.transformedCount}（可進化 ${ps.canTransformCount}）`
    );

    this.evilOpsGroup.setVisible(state.faction === 'evil');

    if (state.hoverTile) {
      const h = state.hoverTile;
      const roomLine = h.roomName
        ? `${h.roomName} ${h.roomStatus}`
        : STRUCTURE_LABELS[h.structure];
      this.tileInfoText.setText(
        `(${h.tx},${h.ty}) ${GEOLOGY_LABELS[h.geology]} │ ${roomLine}`
      );
    } else {
      this.tileInfoText.setText('WASD/右鍵移鏡 │ 滾輪縮放');
    }

    const shortLog =
      state.lastMessage.length > 42
        ? `${state.lastMessage.slice(0, 41)}…`
        : state.lastMessage;
    this.logText.setText(shortLog);

    this.bankruptOverlay.setVisible(state.bankrupt);
    if (state.bankrupt) {
      this.bankruptReasonText.setText(state.bankruptReason ?? '資金耗盡，秘密基地破產！');
    }

    const score = state.missionClearScore;
    this.clearOverlay.setVisible(score !== null);
    if (score) {
      this.clearDetailText.setText(
        `${score.missionTitle} — 通關評級：【${score.grade}】\n` +
          `用時：${score.daysTaken} 日｜剩餘資金：${score.fundsRemaining.toLocaleString()} 萬｜陣亡：${score.casualties} 人`
      );
      this.nextMissionBtnText.setText(
        score.hasNextMission ? `進入第 ${score.missionId + 1} 關 >>` : '🎉 全 5 關制霸！（重玩第 5 關）'
      );
    }

    void this.activeTab;
  }
}
