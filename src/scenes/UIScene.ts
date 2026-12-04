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

const BASE_TOOLS: Array<{ tool: BaseToolMode; label: string }> = [
  { tool: 'move', label: '[1] 移動單位' },
  { tool: 'dig', label: '[2] 挖地' },
  { tool: 'corridor', label: '[3] 通路 (0萬)' },
  { tool: 'stairs', label: '[4] 樓梯 (10萬)' },
  { tool: 'elevator', label: '[5] 電梯 (100萬)' },
  { tool: 'repair', label: '[R] 修理（半價）' },
  { tool: 'demolish', label: '[X] 削除房／陷阱' },
  { tool: 'damage_test', label: '[T] 模擬受損' },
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
  private activeTab: RightTabId = 'strategy';
  private lang: 'zh' | 'en' = 'zh';

  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private cashflowText!: Phaser.GameObjects.Text;
  private tileInfoText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private portraitImg!: Phaser.GameObjects.Image;
  private sfxBtnText!: Phaser.GameObjects.Text;
  private bgmBtnText!: Phaser.GameObjects.Text;
  private langBtnText!: Phaser.GameObjects.Text;

  private surfaceSummaryText!: Phaser.GameObjects.Text;
  private researchSummaryText!: Phaser.GameObjects.Text;
  private giantsSummaryText!: Phaser.GameObjects.Text;
  private strategySummaryText!: Phaser.GameObjects.Text;
  private comboTransformText!: Phaser.GameObjects.Text;
  private evilOpsGroup!: Phaser.GameObjects.Container;

  private paletteBar!: Phaser.GameObjects.Container;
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
  private logBg!: Phaser.GameObjects.Rectangle;

  private toolRects = new Map<BaseToolMode, Phaser.GameObjects.Rectangle>();
  private toolTexts = new Map<BaseToolMode, Phaser.GameObjects.Text>();
  private speedRects = new Map<GameSpeedMode, Phaser.GameObjects.Rectangle>();
  private speedTexts = new Map<GameSpeedMode, Phaser.GameObjects.Text>();

  constructor() {
    super({ key: 'UIScene' });
  }

  public create(): void {
    this.registry.set('pointerOverUI', false);

    this.createLeftPanel();
    this.createPalettePreview();
    this.createRightTabbedPanel();
    this.createBottomLogBar();
    this.createCutsceneBanner();
    this.createTutorialOverlay();
    this.createCodexOverlay();
    this.createBankruptOverlay();
    this.createMissionClearOverlay();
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

    this.switchRightTab('strategy');
    this.game.events.emit('hud:request');
  }

  private bindUiHover(obj: Phaser.GameObjects.GameObject): void {
    obj.on('pointerover', () => this.registry.set('pointerOverUI', true));
    obj.on('pointerout', () => this.registry.set('pointerOverUI', false));
  }

  private createLeftPanel(): void {
    const panelW = 294;
    const panelH = 548;

    const panelBg = this.add.rectangle(16, 16, panelW, panelH, PALETTE_HEX.DEEP_NAVY, 0.94);
    panelBg.setOrigin(0, 0);
    panelBg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    panelBg.setInteractive();
    this.bindUiHover(panelBg);

    // T12 32x32 角色立繪
    this.portraitImg = this.add.image(42, 40, 'portrait-justice');
    this.portraitImg.setOrigin(0.5, 0.5);

    this.titleText = this.add.text(64, 24, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.GOLD_BRIGHT,
    });

    // T13 頂部快捷列：教學、圖鑑、音效、BGM、中/EN
    const topMeta: Array<{
      x: number;
      w: number;
      label: string;
      onClick: () => void;
      ref?: 'sfx' | 'bgm' | 'lang';
    }> = [
      {
        x: 64,
        w: 44,
        label: '教學',
        onClick: () => {
          audioSystem.playSfx('click');
          this.tutorialOverlay.setVisible(true);
        },
      },
      {
        x: 112,
        w: 44,
        label: '圖鑑',
        onClick: () => {
          audioSystem.playSfx('click');
          this.codexOverlay.setVisible(true);
        },
      },
      {
        x: 160,
        w: 42,
        label: '聲ON',
        ref: 'sfx',
        onClick: () => {
          const on = audioSystem.toggleMute();
          this.sfxBtnText.setText(on ? '聲ON' : '靜音');
        },
      },
      {
        x: 206,
        w: 44,
        label: 'BGM',
        ref: 'bgm',
        onClick: () => {
          const on = audioSystem.toggleBgm('base');
          this.bgmBtnText.setText(on ? '♪ON' : 'BGM');
        },
      },
      {
        x: 254,
        w: 42,
        label: '中/EN',
        ref: 'lang',
        onClick: () => {
          this.lang = this.lang === 'zh' ? 'en' : 'zh';
          this.langBtnText.setText(this.lang === 'zh' ? '中/EN' : 'EN/中');
          this.game.events.emit('hud:request');
        },
      },
    ];
    topMeta.forEach((m) => {
      const r = this.add.rectangle(m.x, 42, m.w, 18, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', m.onClick);
      const t = this.add.text(m.x + m.w / 2, 51, m.label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: PALETTE.PURE_WHITE,
      });
      t.setOrigin(0.5, 0.5);
      if (m.ref === 'sfx') this.sfxBtnText = t;
      if (m.ref === 'bgm') this.bgmBtnText = t;
      if (m.ref === 'lang') this.langBtnText = t;
    });

    // 速度控制＋快轉 +1 日
    SPEED_BUTTONS.forEach((sp, idx) => {
      const bx = 28 + idx * 38;
      const by = 68;
      const rect = this.add.rectangle(bx, by, 34, 20, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('speed:select', sp.mode));

      const txt = this.add.text(bx + 10, by + 3, sp.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      this.speedRects.set(sp.mode, rect);
      this.speedTexts.set(sp.mode, txt);
    });

    const skipDayRect = this.add.rectangle(186, 68, 108, 20, PALETTE_HEX.AMBER_ORANGE, 1);
    skipDayRect.setOrigin(0, 0);
    skipDayRect.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    skipDayRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(skipDayRect);
    skipDayRect.on('pointerdown', () => this.game.events.emit('time:skipDay'));
    this.add.text(196, 71, '快轉 +1日結算', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.VOID_BLACK,
    });

    const saveBtns: Array<{ label: string; event: string; w: number; x: number }> = [
      { label: '存檔', event: 'save:local', w: 50, x: 28 },
      { label: '讀檔', event: 'save:loadLocal', w: 50, x: 84 },
      { label: '匯出Save', event: 'save:export', w: 76, x: 140 },
      { label: '匯入Save', event: 'save:import', w: 72, x: 222 },
    ];
    saveBtns.forEach((sb) => {
      const rect = this.add.rectangle(sb.x, 94, sb.w, 20, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit(sb.event));
      this.add.text(sb.x + 8, 97, sb.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
    });

    this.statusText = this.add.text(28, 120, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
    });

    this.cashflowText = this.add.text(28, 186, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.AMBER_ORANGE,
      lineSpacing: 3,
    });

    BASE_TOOLS.forEach((btn, idx) => {
      const y = 226 + idx * 25;
      const rect = this.add.rectangle(28, y, 266, 21, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('tool:select', btn.tool));

      const txt = this.add.text(36, y + 4, btn.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
    });

    this.tileInfoText = this.add.text(28, 434, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.SILVER_MIST,
      lineSpacing: 4,
    });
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
      const bx = 8 + idx * 60;
      const rect = this.add.rectangle(bx, 8, 57, 24, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.switchRightTab(t.id));

      const txt = this.add.text(bx + 28, 20, t.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });
      txt.setOrigin(0.5, 0.5);

      this.rightPanel.add([rect, txt]);
      this.tabRects.set(t.id, rect);
      this.tabTexts.set(t.id, txt);
    });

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
      const y = 78 + idx * 28;
      const r = this.add.rectangle(10, y, 292, 24, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('research:start', p.id));
      c.add([
        r,
        this.add.text(16, y + 5, `研發 ${p.name} (${p.requiredDoctors}博/${p.cost}萬)`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: PALETTE.PURE_WHITE,
        }),
      ]);
    });

    c.add(
      this.add.text(12, 200, '工場生產排程（每間輔助動力室 -2h）', {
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
      const y = 220 + idx * 26;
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

  private createBottomLogBar(): void {
    this.logBg = this.add.rectangle(
      16,
      this.scale.height - 46,
      this.scale.width - 32,
      32,
      PALETTE_HEX.DEEP_NAVY,
      0.94
    );
    this.logBg.setOrigin(0, 0);
    this.logBg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);

    this.logText = this.add.text(28, this.scale.height - 37, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.GOLD_BRIGHT,
    });
  }

  private createPalettePreview(): void {
    this.paletteBar = this.add.container(0, 0);
    const colors = Object.values(PALETTE_HEX);
    const swatchSize = 14;
    const gap = 2;
    const totalW = colors.length * (swatchSize + gap) + 12;

    const bg = this.add.rectangle(0, 0, totalW, 28, PALETTE_HEX.DEEP_NAVY, 0.92);
    bg.setOrigin(0, 0);
    bg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    this.paletteBar.add(bg);

    colors.forEach((hex, idx) => {
      const rect = this.add.rectangle(8 + idx * (swatchSize + gap), 7, swatchSize, swatchSize, hex, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.VOID_BLACK, 1);
      this.paletteBar.add(rect);
    });
  }

  private layoutResponsiveElements(): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    const colorsCount = Object.keys(PALETTE_HEX).length;
    const totalW = colorsCount * 16 + 12;
    this.paletteBar.setPosition(this.scale.width - totalW - 16, 16);

    if (this.rightPanel) this.rightPanel.setPosition(this.scale.width - 312 - 16, 50);
    if (this.cutsceneBanner) this.cutsceneBanner.setPosition(cx, 36);
    if (this.tutorialOverlay) this.tutorialOverlay.setPosition(cx, cy);
    if (this.codexOverlay) this.codexOverlay.setPosition(cx, cy);
    if (this.bankruptOverlay) this.bankruptOverlay.setPosition(cx, cy);
    if (this.clearOverlay) this.clearOverlay.setPosition(cx, cy);

    if (this.logBg && this.logText) {
      this.logBg.setPosition(16, this.scale.height - 46);
      this.logBg.setSize(this.scale.width - 32, 32);
      this.logText.setPosition(28, this.scale.height - 37);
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
          : '正義方';
    this.titleText.setText(
      this.lang === 'en'
        ? `SECRET BASE [${factionLabel} M${state.missionId}]`
        : `秘密基地 [${factionLabel}｜第${state.missionId}關]`
    );

    const foodWarn = state.foodShortage ? ' [短缺!]' : '';
    this.statusText.setText(
      `Day ${day} ${hourStr}:00｜資金：${state.funds.toLocaleString()} 萬\n` +
        `糧食：${state.food}t${foodWarn}｜彈藥：${state.ammo}｜商品：${state.goods}\n` +
        `房間：${state.roomCount}/${state.maxRooms}｜陷阱：${state.trapCount}/${state.maxTraps}\n` +
        `特殊裝置：${state.hasSpecialDevice ? '已持有' : '未持有'}｜寶箱：${state.treasuresFound}`
    );

    this.cashflowText.setText(
      `日支出：薪-${state.dailySalary} 保-${state.dailyMaintenance}｜日收益 +${state.dailySurfaceIncome}\n` +
        `日耗糧：-${state.dailyFoodConsumption}t｜存檔：${state.hasLocalSave ? '已有' : '未存'}`
    );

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
        ? `房間：${h.roomName}（HP ${h.roomHp}）${h.roomStatus}`
        : `結構：${STRUCTURE_LABELS[h.structure]}`;
      this.tileInfoText.setText(
        `游標：(${h.tx}, ${h.ty})｜${GEOLOGY_LABELS[h.geology]}\n${roomLine}`
      );
    } else {
      this.tileInfoText.setText(`游標：(--, --)｜右鍵拖曳/WASD 移鏡`);
    }

    this.logText.setText(`訊息：${state.lastMessage}`);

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
