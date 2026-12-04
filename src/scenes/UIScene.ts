import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE, PALETTE_HEX } from '../config';
import type { BaseToolMode, GameSpeedMode, HudStatePayload } from './BaseScene';
import type { GeologyType, StructureType } from '../systems/mapSystem';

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

interface ToolButtonDef {
  tool: BaseToolMode;
  label: string;
}

const BASE_TOOLS: ToolButtonDef[] = [
  { tool: 'move', label: '[1] 移動單位' },
  { tool: 'dig', label: '[2] 挖地' },
  { tool: 'corridor', label: '[3] 通路 (0萬)' },
  { tool: 'stairs', label: '[4] 樓梯 (10萬)' },
  { tool: 'elevator', label: '[5] 電梯 (100萬)' },
  { tool: 'repair', label: '[R] 修理（建造費一半）' },
  { tool: 'demolish', label: '[X] 削除房間／結構' },
  { tool: 'damage_test', label: '[T] 模擬受損（測修理）' },
];

const ROOM_TOOLS: ToolButtonDef[] = [
  { tool: 'room:command', label: '[Q] 司令室 1x3 (100萬/2h)' },
  { tool: 'room:power', label: '[E] 動力室 1x2 (100萬/0h)' },
  { tool: 'room:research', label: '[F] 研究室 1x2 (500萬/6h)' },
  { tool: 'room:factory', label: '[G] 工場   1x2 (500萬/6h)' },
  { tool: 'room:warehouse', label: '[H] 倉庫   1x2 (200萬/2h)' },
  { tool: 'room:security', label: '[J] 保安室 1x2 (1000萬/8h)' },
];

const SPEED_BUTTONS: Array<{ mode: GameSpeedMode; label: string }> = [
  { mode: 'SLOW', label: '慢' },
  { mode: 'NORMAL', label: '中' },
  { mode: 'FAST', label: '快' },
];

/**
 * UIScene：16-bit HUD 覆蓋層（左：資源／速度／基礎工具；右：6 種房間／建造隊列／供電狀態；底：訊息欄）。
 */
export class UIScene extends Phaser.Scene {
  private statusText!: Phaser.GameObjects.Text;
  private tileInfoText!: Phaser.GameObjects.Text;
  private queueText!: Phaser.GameObjects.Text;
  private powerText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;

  private paletteBar!: Phaser.GameObjects.Container;
  private rightPanel!: Phaser.GameObjects.Container;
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
    this.createRightRoomPanel();
    this.createBottomLogBar();

    this.game.events.on('hud:update', (payload: HudStatePayload) => {
      this.renderState(payload);
    });

    this.scale.on('resize', () => {
      this.layoutResponsiveElements();
    });

    // 主動請求初始狀態，避免首次載入文字短暫空白
    this.game.events.emit('hud:request');
  }

  private bindUiHover(obj: Phaser.GameObjects.GameObject): void {
    obj.on('pointerover', () => this.registry.set('pointerOverUI', true));
    obj.on('pointerout', () => this.registry.set('pointerOverUI', false));
  }

  private createLeftPanel(): void {
    const panelW = 286;
    const panelH = 442;

    const panelBg = this.add.rectangle(16, 16, panelW, panelH, PALETTE_HEX.DEEP_NAVY, 0.94);
    panelBg.setOrigin(0, 0);
    panelBg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    panelBg.setInteractive();
    this.bindUiHover(panelBg);

    this.add.text(28, 24, `${GAME_CONSTANTS.GAME_TITLE} [T2 房間系統]`, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
    });

    // 速度三檔按鈕（慢／中／快）
    SPEED_BUTTONS.forEach((sp, idx) => {
      const bx = 28 + idx * 44;
      const by = 48;
      const rect = this.add.rectangle(bx, by, 38, 20, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.game.events.emit('speed:select', sp.mode);
      });

      const txt = this.add.text(bx + 12, by + 3, sp.label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: PALETTE.PURE_WHITE,
      });

      this.speedRects.set(sp.mode, rect);
      this.speedTexts.set(sp.mode, txt);
    });

    this.statusText = this.add.text(28, 74, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
    });

    BASE_TOOLS.forEach((btn, idx) => {
      const y = 148 + idx * 26;
      const rect = this.add.rectangle(28, y, 262, 22, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.game.events.emit('tool:select', btn.tool);
      });

      const txt = this.add.text(36, y + 4, btn.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });

      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
    });

    this.tileInfoText = this.add.text(28, 364, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.SILVER_MIST,
      lineSpacing: 4,
    });
  }

  private createRightRoomPanel(): void {
    this.rightPanel = this.add.container(0, 0);
    const panelW = 286;
    const panelH = 356;

    const bg = this.add.rectangle(0, 0, panelW, panelH, PALETTE_HEX.DEEP_NAVY, 0.94);
    bg.setOrigin(0, 0);
    bg.setStrokeStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    bg.setInteractive();
    this.bindUiHover(bg);
    this.rightPanel.add(bg);

    const title = this.add.text(12, 10, '建造房間（Phase 1 限 6 種）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.rightPanel.add(title);

    ROOM_TOOLS.forEach((btn, idx) => {
      const y = 32 + idx * 26;
      const rect = this.add.rectangle(12, y, 262, 22, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.game.events.emit('tool:select', btn.tool);
      });

      const txt = this.add.text(20, y + 4, btn.label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: PALETTE.PURE_WHITE,
      });

      this.rightPanel.add(rect);
      this.rightPanel.add(txt);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
    });

    this.powerText = this.add.text(12, 196, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 4,
    });
    this.rightPanel.add(this.powerText);

    this.queueText = this.add.text(12, 266, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.SILVER_MIST,
      lineSpacing: 4,
    });
    this.rightPanel.add(this.queueText);

    this.layoutResponsiveElements();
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
      const rect = this.add.rectangle(
        8 + idx * (swatchSize + gap),
        7,
        swatchSize,
        swatchSize,
        hex,
        1
      );
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.VOID_BLACK, 1);
      this.paletteBar.add(rect);
    });

    this.layoutResponsiveElements();
  }

  private layoutResponsiveElements(): void {
    const colorsCount = Object.keys(PALETTE_HEX).length;
    const totalW = colorsCount * 16 + 12;
    this.paletteBar.setPosition(this.scale.width - totalW - 16, 16);

    if (this.rightPanel) {
      this.rightPanel.setPosition(this.scale.width - 286 - 16, 52);
    }

    if (this.logBg && this.logText) {
      this.logBg.setPosition(16, this.scale.height - 46);
      this.logBg.setSize(this.scale.width - 32, 32);
      this.logText.setPosition(28, this.scale.height - 37);
    }
  }

  private renderState(state: HudStatePayload): void {
    const totalHours = Math.floor(state.gameHours);
    const day = Math.floor(totalHours / 24) + 1;
    const hour = totalHours % 24;
    const hourStr = String(hour).padStart(2, '0');

    const deviceLabel = state.hasSpecialDevice ? '已持有（可挖硬土）' : '未持有';
    this.statusText.setText(
      `時間：Day ${day} ${hourStr}:00｜資金：${state.funds.toLocaleString()} 萬\n` +
        `房間：${state.roomCount}/${state.maxRooms}｜電梯：${state.elevatorCount}/${state.maxElevators}\n` +
        `特殊裝置：${deviceLabel}\n` +
        `寶箱：${state.treasuresFound}｜單位：(${state.unitTile.tx}, ${state.unitTile.ty})`
    );

    SPEED_BUTTONS.forEach(({ mode }) => {
      const rect = this.speedRects.get(mode);
      const txt = this.speedTexts.get(mode);
      if (!rect || !txt) return;
      const active = state.speedMode === mode;
      rect.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      txt.setColor(active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    const allTools = [...BASE_TOOLS, ...ROOM_TOOLS];
    allTools.forEach(({ tool }) => {
      const rect = this.toolRects.get(tool);
      const txt = this.toolTexts.get(tool);
      if (!rect || !txt) return;
      const isActive = state.tool === tool;
      rect.setFillStyle(isActive ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.SLATE_BLUE, 1);
      rect.setStrokeStyle(
        isActive ? 2 : 1,
        isActive ? PALETTE_HEX.PURE_WHITE : PALETTE_HEX.STEEL_GRAY,
        1
      );
      txt.setColor(isActive ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    // 動力與研究／生產狀態
    const p = state.powerSummary;
    const powerHeader = p.unpoweredRooms > 0
      ? `⚠ 動力警告：${p.unpoweredRooms} 間停運中`
      : p.hasPowerSource
        ? `⚡ 供電正常（${p.poweredRooms} 間運作中）`
        : '⚡ 尚未建造動力室';
    this.powerText.setColor(
      p.unpoweredRooms > 0
        ? PALETTE.CRIMSON_RED
        : p.hasPowerSource
          ? PALETTE.EMERALD_GREEN
          : PALETTE.SILVER_MIST
    );
    this.powerText.setText(
      `${powerHeader}\n` +
        `研究狀態：運作 ${p.researchActive}｜停運 ${p.researchPaused}\n` +
        `生產狀態：運作 ${p.factoryActive}｜停運 ${p.factoryPaused}`
    );

    // 建造隊列
    if (state.buildQueue.length === 0) {
      this.queueText.setText('建造隊列：目前無建造中項目');
    } else {
      const lines = state.buildQueue
        .slice(0, 4)
        .map((q) => `• ${q.name}（剩 ${q.remainingHours.toFixed(1)}h / ${q.totalHours}h）`);
      this.queueText.setText(`建造隊列（${state.buildQueue.length}）：\n${lines.join('\n')}`);
    }

    // 游標格仔與房間詳情
    if (state.hoverTile) {
      const h = state.hoverTile;
      const roomLine = h.roomName
        ? `房間：${h.roomName}（HP ${h.roomHp}）\n狀態：${h.roomStatus}`
        : `結構：${STRUCTURE_LABELS[h.structure]}\n右鍵拖曳/WASD 移鏡｜滾輪縮放`;
      this.tileInfoText.setText(
        `游標：(${h.tx}, ${h.ty})｜${GEOLOGY_LABELS[h.geology]}\n${roomLine}`
      );
    } else {
      this.tileInfoText.setText(
        `游標：(--, --)｜剛石邊界不可選取\n右鍵拖曳/WASD 移鏡｜滾輪縮放`
      );
    }

    this.logText.setText(`訊息：${state.lastMessage}`);
  }
}
