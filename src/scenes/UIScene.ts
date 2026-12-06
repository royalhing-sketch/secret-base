import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import { GIANT_WEAPONS } from '../data/giantWeapons';
import { EVIL_UNITS, JUSTICE_UNITS, R1_HERO_UNITS, R1_VILLAIN_UNITS, SQUAD_COMBOS } from '../data/units';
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
  private fontBtnText!: Phaser.GameObjects.Text;

  private topBarBg!: Phaser.GameObjects.Rectangle;
  private topBarRightGroup!: Phaser.GameObjects.Container;
  private topDrawerBtnRects = new Map<RightTabId, Phaser.GameObjects.Rectangle>();
  private topDrawerBtnTexts = new Map<RightTabId, Phaser.GameObjects.Text>();
  private bottomDockBg!: Phaser.GameObjects.Rectangle;
  private bottomToolGroup!: Phaser.GameObjects.Container;

  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private cashflowText!: Phaser.GameObjects.Text;
  private tileInfoText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private portraitImg!: Phaser.GameObjects.Image;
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
  private cutsceneText!: Phaser.GameObjects.Text;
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
    this.game.events.on('cutscene:show', (text: string) => {
      this.showCutsceneBanner(text);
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
        const isPanel = insideScaledPanel || obj === this.rightPanel;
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
   * Azito 風格頂部金屬狀態欄（50px 高，高解像大字清晰易讀）
   */
  private createTopStatusBar(): void {
    this.topBarBg = this.add.rectangle(0, 0, this.scale.width, 50, PALETTE_HEX.SLATE_BLUE, 0.96);
    this.topBarBg.setOrigin(0, 0);
    this.topBarBg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    this.topBarBg.setInteractive();
    this.bindUiHover(this.topBarBg);

    // 陣營縮圖
    this.portraitImg = this.add.image(26, 25, 'portrait-justice').setDisplaySize(36, 36);

    // 凹陷金屬數據顯示格（時間／糧食／資金／座標）
    const dataBg = this.add.rectangle(50, 5, 570, 40, PALETTE_HEX.VOID_BLACK, 0.92);
    dataBg.setOrigin(0, 0);
    dataBg.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);

    this.titleText = this.add.text(58, 7, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.statusText = this.add.text(58, 25, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.PURE_WHITE,
    });
    this.cashflowText = this.add.text(-999, -999, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.AMBER_ORANGE,
    });

    // 速度按鈕＋快轉 +1 日
    SPEED_BUTTONS.forEach((sp, idx) => {
      const bx = 628 + idx * 32;
      const rect = this.add.rectangle(bx, 9, 29, 32, PALETTE_HEX.DEEP_NAVY, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('speed:select', sp.mode));

      const txt = this.add.text(bx + 14.5, 25, sp.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      this.speedRects.set(sp.mode, rect);
      this.speedTexts.set(sp.mode, txt);
    });

    const skipDayRect = this.add.rectangle(760, 9, 56, 32, PALETTE_HEX.AMBER_ORANGE, 1);
    skipDayRect.setOrigin(0, 0);
    skipDayRect.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    skipDayRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(skipDayRect);
    skipDayRect.on('pointerdown', () => this.game.events.emit('time:skipDay'));
    this.add.text(788, 25, '+1日', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.VOID_BLACK,
    }).setOrigin(0.5, 0.5);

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
      r.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.toggleDrawerTab(t.id));
      const txt = this.add.text(rx + 26, 25, t.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      this.topBarRightGroup.add([r, txt]);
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
      r.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 0.8);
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
      this.topBarRightGroup.add([r, t]);
      rx += u.w + 4;
    });
  }

  /**
   * 底部精簡工具列＋單行訊息欄（44px 高，大字易讀）
   */
  private createBottomToolAndLogDock(): void {
    this.bottomDockBg = this.add.rectangle(0, 0, this.scale.width, 44, PALETTE_HEX.DEEP_NAVY, 0.94);
    this.bottomDockBg.setOrigin(0, 0);
    this.bottomDockBg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    this.bottomDockBg.setInteractive();
    this.bindUiHover(this.bottomDockBg);

    this.bottomToolGroup = this.add.container(0, 0);
    let tx = 10;
    BASE_TOOLS.forEach((btn) => {
      const bw = Math.max(58, btn.label.length * 13 + 14);
      const rect = this.add.rectangle(tx, 7, bw, 30, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('tool:select', btn.tool));

      const txt = this.add.text(tx + bw / 2, 22, btn.label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
      }).setOrigin(0.5, 0.5);
      this.bottomToolGroup.add([rect, txt]);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
      tx += bw + 5;
    });

    this.logText = this.add.text(tx + 12, 14, '', {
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

    const bg = this.add.rectangle(0, 0, panelW, panelH, PALETTE_HEX.DEEP_NAVY, 0.94);
    bg.setOrigin(0, 0);
    bg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    bg.setInteractive();
    this.bindUiHover(bg);
    this.rightPanel.add(bg);

    const tabs: Array<{ id: RightTabId; label: string }> = [
      { id: 'build', label: '建造' },
      { id: 'surface', label: '地上' },
      { id: 'research', label: '研產' },
      { id: 'giants', label: '兵器' },
      { id: 'strategy', label: '戰略' },
    ];

    tabs.forEach((t, idx) => {
      const bx = 8 + idx * 53;
      const rect = this.add.rectangle(bx, 8, 50, 24, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.switchRightTab(t.id));

      const txt = this.add.text(bx + 25, 20, t.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      txt.setOrigin(0.5, 0.5);

      this.rightPanel.add([rect, txt]);
      this.tabRects.set(t.id, rect);
      this.tabTexts.set(t.id, txt);
    });

    // 右上角收合抽屜按鈕
    const closeDrawer = this.add.rectangle(276, 8, 28, 24, PALETTE_HEX.CRIMSON_RED, 1);
    closeDrawer.setOrigin(0, 0);
    closeDrawer.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 0.9);
    closeDrawer.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeDrawer);
    closeDrawer.on('pointerdown', () => {
      this.drawerOpen = false;
      this.rightPanel.setVisible(false);
      this.registry.set('pointerOverUI', false);
      this.syncTopDrawerButtons();
    });
    const closeDrawerTxt = this.add.text(290, 20, '✕', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.PURE_WHITE,
    }).setOrigin(0.5, 0.5);
    this.rightPanel.add([closeDrawer, closeDrawerTxt]);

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
    const c = this.add.container(0, 38);
    c.add(
      this.add.text(12, 4, '12 種地下房間 ＋ 3 種陷阱（T8）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );

    ALL_ROOM_TOOLS.forEach((btn, idx) => {
      const y = 24 + idx * 24;
      const rect = this.add.rectangle(10, y, 292, 21, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('tool:select', btn.tool));
      const txt = this.add.text(18, y + 4, btn.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      c.add([rect, txt]);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
    });

    this.rightPanel.add(c);
    this.tabContainers.set('build', c);
  }

  private buildTabSurface(): void {
    const c = this.add.container(0, 38);
    this.surfaceSummaryText = this.add.text(12, 4, '', {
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
      r.setStrokeStyle(1, PALETTE_HEX.EMERALD_GREEN, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('facility:buildSurface', b.id));
      c.add([
        r,
        this.add.text(18, y + 4, b.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    });

    const delSurf = this.add.rectangle(10, 180, 292, 21, PALETTE_HEX.ROCK_DARK, 1);
    delSurf.setOrigin(0, 0);
    delSurf.setStrokeStyle(1, PALETTE_HEX.CRIMSON_RED, 1);
    delSurf.setInteractive({ useHandCursor: true });
    this.bindUiHover(delSurf);
    delSurf.on('pointerdown', () => this.game.events.emit('facility:demolishSurface'));
    c.add([
      delSurf,
      this.add.text(18, 184, '拆除最後一座地上偽裝設施', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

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
      r.setStrokeStyle(1, PALETTE_HEX.AMBER_ORANGE, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('facility:buildTurret', b.id));
      c.add([
        r,
        this.add.text(18, y + 4, b.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    });

    const delTur = this.add.rectangle(10, 360, 292, 21, PALETTE_HEX.ROCK_DARK, 1);
    delTur.setOrigin(0, 0);
    delTur.setStrokeStyle(1, PALETTE_HEX.CRIMSON_RED, 1);
    delTur.setInteractive({ useHandCursor: true });
    this.bindUiHover(delTur);
    delTur.on('pointerdown', () => this.game.events.emit('facility:demolishTurret'));
    c.add([
      delTur,
      this.add.text(18, 364, '拆除最後一座砲台', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

    this.rightPanel.add(c);
    this.tabContainers.set('surface', c);
  }

  private buildTabResearch(): void {
    const c = this.add.container(0, 38);
    this.researchSummaryText = this.add.text(12, 4, '', {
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
      r.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('research:start', p.id));
      c.add([
        r,
        this.add.text(16, y + 4, `研發 ${p.name} (${p.requiredDoctors}博/${p.cost}萬)`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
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
      r.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('production:enqueue', b.id));
      c.add([
        r,
        this.add.text(16, y + 4, b.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    });

    this.rightPanel.add(c);
    this.tabContainers.set('research', c);
  }

  private buildTabGiants(): void {
    const c = this.add.container(0, 38);
    this.giantsSummaryText = this.add.text(12, 4, '', {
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
      r.setStrokeStyle(1, PALETTE_HEX.ROYAL_PURPLE, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('giant:acquire', gw.id));
      const tag = gw.flying ? '飛行' : '地面';
      c.add([
        r,
        this.add.text(16, y + 5, `整備 ${gw.name} [${tag}/${gw.cost}萬]`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    });

    const drillBtn = this.add.rectangle(10, 246, 292, 28, PALETTE_HEX.CRIMSON_RED, 1);
    drillBtn.setOrigin(0, 0);
    drillBtn.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 1);
    drillBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(drillBtn);
    drillBtn.on('pointerdown', () => this.game.events.emit('giant:drillBombTest'));
    c.add([
      drillBtn,
      this.add.text(18, 253, '💥 模擬敵方鑽地彈擊中格納庫（T11）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

    c.add(
      this.add.text(
        12,
        286,
        '說明（設計文件 §5.3、§7.2）：\n• 出擊上限 4 架巨大兵器，會自動聯同小隊出戰。\n• 格納庫通電時每日自動回血 +60 HP。\n• 格納庫被鑽地彈命中即全毀，庫內兵器全死！',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: PALETTE.SILVER_MIST,
          lineSpacing: 5,
          wordWrap: { width: 288 },
        }
      )
    );

    this.rightPanel.add(c);
    this.tabContainers.set('giants', c);
  }

  private buildTabStrategy(): void {
    const c = this.add.container(0, 38);

    const jBtn = this.add.rectangle(10, 4, 142, 22, PALETTE_HEX.CYBER_CYAN, 1);
    jBtn.setOrigin(0, 0);
    jBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(jBtn);
    jBtn.on('pointerdown', () => this.game.events.emit('faction:switch', 'justice'));
    c.add([
      jBtn,
      this.add.text(28, 8, '正義方（英雄）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.VOID_BLACK,
      }),
    ]);

    const eBtn = this.add.rectangle(160, 4, 142, 22, PALETTE_HEX.ROYAL_PURPLE, 1);
    eBtn.setOrigin(0, 0);
    eBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(eBtn);
    eBtn.on('pointerdown', () => this.game.events.emit('faction:switch', 'evil'));
    c.add([
      eBtn,
      this.add.text(182, 8, '惡方（怪人）', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

    for (let m = 1; m <= 5; m += 1) {
      const bx = 10 + (m - 1) * 59;
      const r = this.add.rectangle(bx, 32, 55, 20, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('mission:select', m));
      c.add([
        r,
        this.add.text(bx + 12, 35, `第${m}關`, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    }

    this.strategySummaryText = this.add.text(12, 60, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
    });
    c.add(this.strategySummaryText);

    this.comboTransformText = this.add.text(12, 162, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 4,
    });
    c.add(this.comboTransformText);

    const assignBtn = this.add.rectangle(10, 208, 142, 22, PALETTE_HEX.SLATE_BLUE, 1);
    assignBtn.setOrigin(0, 0);
    assignBtn.setStrokeStyle(1, PALETTE_HEX.EMERALD_GREEN, 1);
    assignBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(assignBtn);
    assignBtn.on('pointerdown', () => this.game.events.emit('personnel:assignSecurity'));
    c.add([
      assignBtn,
      this.add.text(18, 212, '[P] 派駐保安室', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

    const restBtn = this.add.rectangle(160, 208, 142, 22, PALETTE_HEX.SLATE_BLUE, 1);
    restBtn.setOrigin(0, 0);
    restBtn.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
    restBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(restBtn);
    restBtn.on('pointerdown', () => this.game.events.emit('personnel:rest'));
    c.add([
      restBtn,
      this.add.text(168, 212, '[M] 休整降反逆', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

    const tfBtn = this.add.rectangle(10, 236, 292, 24, PALETTE_HEX.ROYAL_PURPLE, 1);
    tfBtn.setOrigin(0, 0);
    tfBtn.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    tfBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(tfBtn);
    tfBtn.on('pointerdown', () => this.game.events.emit('personnel:transform'));
    c.add([
      tfBtn,
      this.add.text(24, 241, '[U] 觸發英雄變身 ／ 怪人再改造', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

    const waveBtn = this.add.rectangle(10, 268, 292, 26, PALETTE_HEX.AMBER_ORANGE, 1);
    waveBtn.setOrigin(0, 0);
    waveBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    waveBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(waveBtn);
    waveBtn.on('pointerdown', () => this.game.events.emit('battle:startWave'));
    c.add([
      waveBtn,
      this.add.text(24, 274, '[K] 迎擊來襲小隊 ／ 中Boss 親征', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.VOID_BLACK,
      }),
    ]);

    const assaultBtn = this.add.rectangle(10, 300, 292, 28, PALETTE_HEX.CRIMSON_RED, 1);
    assaultBtn.setOrigin(0, 0);
    assaultBtn.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 1);
    assaultBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(assaultBtn);
    assaultBtn.on('pointerdown', () => this.game.events.emit('battle:assaultBase'));
    c.add([
      assaultBtn,
      this.add.text(24, 307, '[L] 總攻敵方主基地（斬首過關）', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: PALETTE.PURE_WHITE,
      }),
    ]);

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
      r.setStrokeStyle(1, PALETTE_HEX.CRIMSON_RED, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('evil:operation', op.id));
      this.evilOpsGroup.add([
        r,
        this.add.text(18, y + 3, op.label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    });
    c.add(this.evilOpsGroup);

    this.rightPanel.add(c);
    this.tabContainers.set('strategy', c);
  }

  private createCutsceneBanner(): void {
    this.cutsceneBanner = this.add.container(0, 0);
    this.cutsceneBanner.setDepth(9900);
    this.cutsceneBanner.setVisible(false);

    const bg = this.add.rectangle(0, 0, 440, 34, PALETTE_HEX.VOID_BLACK, 0.92);
    bg.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.cutsceneText = this.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.cutsceneText.setOrigin(0.5, 0.5);
    this.cutsceneBanner.add([bg, this.cutsceneText]);
  }

  private showCutsceneBanner(text: string): void {
    this.cutsceneText.setText(text);
    this.cutsceneBanner.setVisible(true);
    this.cutsceneBanner.setAlpha(1);
    this.tweens.killTweensOf(this.cutsceneBanner);
    this.tweens.add({
      targets: this.cutsceneBanner,
      alpha: 0,
      delay: 1900,
      duration: 500,
      onComplete: () => this.cutsceneBanner.setVisible(false),
    });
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
      '1. 挖地尋寶：揀選 [2] 挖地，點擊軟土開空間並搵「特殊裝置」解鎖硬土。\n\n' +
        '2. 建動力與房間：切去「建造」分頁，先起 動力室(0h)，再貼住起 研究室／保安室／格納庫（斷動力即停運！）。\n\n' +
        '3. 管理現金流：切去「地上」建 百貨店＋放送局 賺錢、建 農田 每 5 日補糧；資金跌穿 0 會破產！\n\n' +
        '4. 強化部隊：切去「戰略」按 [U] 觸發變身／再改造；切去「兵器」整備巨大兵器。\n\n' +
        '5. 擊敗敵司令過關：按 [K] 迎擊中Boss，按 [L] 總攻敵方主基地即可過關並解鎖第 2–5 關！',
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

    const title = this.add.text(0, -224, '📖 單位圖鑑（基礎陣容＋R1 擴充 10 名英雄／反派）', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
    });
    title.setOrigin(0.5, 0.5);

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
    const renderColumn = (list: typeof R1_HERO_UNITS, startX: number): void => {
      list.forEach((u, idx) => {
        const y = -94 + idx * 56;
        const rowBg = this.add.rectangle(startX + 165, y + 16, 332, 48, PALETTE_HEX.SLATE_BLUE, 0.55);
        rowBg.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.8);

        const useWolvArt =
          u.id === 'hero_wolverine' && this.textures.exists('sprite-wolverine-art');
        const portrait = this.add
          .image(startX + 20, y + 16, useWolvArt ? 'sprite-wolverine-art' : `portrait-${u.id}`)
          .setDisplaySize(32, 32);
        const animSpr = this.add
          .sprite(startX + 52, y + 16, useWolvArt ? 'sprite-wolverine-art' : `sprite-${u.id}-walk-0`)
          .setDisplaySize(28, 28);
        if (!useWolvArt) {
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
        r1Items.push(rowBg, portrait, animSpr, info);
      });
    };

    renderColumn(R1_HERO_UNITS, -346);
    renderColumn(R1_VILLAIN_UNITS, 10);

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

    this.codexOverlay.add([bg, card, title, body, r1Header, ...r1Items, closeBtn, closeTxt]);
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
    if (this.topBarRightGroup) {
      // 右側按鈕組總寬約 664px，緊貼右邊緣
      this.topBarRightGroup.setPosition(Math.max(826, w - 670), 0);
    }

    if (this.rightPanel) {
      this.rightPanel.setScale(drawerScale);
      this.rightPanel.setPosition(w - 312 * drawerScale - 10, 56);
    }
    if (this.cutsceneBanner) this.cutsceneBanner.setPosition(cx, 74);
    if (this.tutorialOverlay) this.tutorialOverlay.setPosition(cx, cy);
    if (this.codexOverlay) this.codexOverlay.setPosition(cx, cy);
    if (this.bankruptOverlay) this.bankruptOverlay.setPosition(cx, cy);
    if (this.clearOverlay) this.clearOverlay.setPosition(cx, cy);

    if (this.bottomDockBg && this.bottomToolGroup) {
      this.bottomDockBg.setPosition(0, h - 44);
      this.bottomDockBg.setSize(w, 44);
      this.bottomToolGroup.setPosition(0, h - 44);
      if (this.tileInfoText) {
        this.tileInfoText.setPosition(w - 14, 14);
      }
    }
  }

  private renderState(state: HudStatePayload): void {
    const totalHours = Math.floor(state.gameHours);
    const day = Math.floor(totalHours / 24) + 1;
    const hourStr = String(totalHours % 24).padStart(2, '0');

    this.portraitImg.setTexture(
      state.faction === 'evil' ? 'portrait-evil' : 'portrait-justice'
    );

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
