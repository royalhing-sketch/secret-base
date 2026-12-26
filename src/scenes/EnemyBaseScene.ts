import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import { formatBossWeaknesses, resolveBossProfileByNameOrId } from '../data/bossAI';
import type { FactionId } from '../data/goods';
import {
  getGiantRobotSheetFrame,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  GIANT_ROBOTS_SHEET_KEY,
  R1_HEROES_SHEET_KEY,
  R1_VILLAINS_SHEET_KEY,
} from '../graphics/rosterSprites';
import { PixelParticlePool } from '../graphics/particlePool';
import { audioSystem } from '../systems/audioSystem';
import { isScreenShakeEnabled } from '../systems/screenShake';
import type { Combatant } from '../systems/combat';
import type {
  EnemyBaseFacility,
  EnemyFacilityType,
  EnemyMirrorSummary,
} from '../systems/enemyAI';
import { createSeededRng } from '../systems/mapSystem';
import type { PersonnelInstance } from '../systems/personnelSystem';
import { BossIntroOverlay } from '../ui/storyPresentation';

export type EnemyBaseAssaultMode = 'counterattack' | 'commander_assault';

export interface EnemyBaseLaunchData {
  mode: EnemyBaseAssaultMode;
  faction: FactionId;
  missionId: number;
  seed: number;
  mirrorSummary: EnemyMirrorSummary;
  facilities: EnemyBaseFacility[];
  commander?: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    atk: number;
    def: number;
  };
  squad: PersonnelInstance[];
  giantCombatants: Combatant[];
  enemyHpMult: number;
  enemyAtkMult: number;
}

export interface EnemyBaseFinishedPayload {
  mode: EnemyBaseAssaultMode;
  victory: boolean;
  retreated: boolean;
  commanderDefeated: boolean;
  destroyedFacilityIds: string[];
  guardsDefeated: number;
  survivors: Array<{ id: string; hp: number; survived: boolean }>;
}

interface AssaultAllyUnit {
  id: string;
  name: string;
  isGiant: boolean;
  isMelee: boolean;
  floor: number; // 0 = surface, 1 = B1, 2 = B2
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  rangePx: number;
  cooldownMs: number;
  attackIntervalMs: number;
  dir: 1 | -1;
  sprite: Phaser.GameObjects.GameObject;
  hitFlashMs: number;
}

interface AssaultEnemyUnit {
  id: string;
  name: string;
  kind: 'turret' | 'guard' | 'commander';
  floor: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  rangePx: number;
  cooldownMs: number;
  attackIntervalMs: number;
  dir: 1 | -1;
  sprite: Phaser.GameObjects.GameObject;
  hitFlashMs: number;
}

interface AssaultFacilityNode {
  data: EnemyBaseFacility;
  floor: number; // 1 or 2
  cx: number;
  cy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  intact: boolean;
  destroyedNow: boolean;
  roomContainer: Phaser.GameObjects.Container;
  rubbleOverlay: Phaser.GameObjects.Container;
  hitFlashMs: number;
}

interface EvilAmbientStaff {
  role: 'engineer' | 'soldier' | 'clerk';
  floor: number;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  dir: 1 | -1;
  speed: number;
  bobPhase: number;
  fleeing: boolean;
  visual: Phaser.GameObjects.Container;
  panicTag: Phaser.GameObjects.Text;
}

interface EvilRoomSmokePuff {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  ageMs: number;
  maxAgeMs: number;
  ember: boolean;
}

interface AssaultProjectile {
  active: boolean;
  fromAlly: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: number;
  radius: number;
  lifeMs: number;
  floor: number;
}

interface FloatingPopup {
  text: Phaser.GameObjects.Text;
  active: boolean;
  x: number;
  y: number;
  vy: number;
  elapsedMs: number;
  durationMs: number;
}

const UI_FONT =
  '"Noto Sans TC", "PingFang HK", "Microsoft JhengHei", monospace';

// 邪惡基地專屬暗黑紫紅色系（與我方深藍/青色基地形成鮮明對比）
const EVIL_COLORS = {
  SKY_TOP: 0x0b0812,
  SKY_MID: 0x1b0e24,
  SKY_LOW: 0x2d1228,
  BLOOD_MOON: 0x8f1d35,
  BASALT_DARK: 0x16101c,
  BASALT_MID: 0x24172d,
  BASALT_VEIN: 0x5c204e,
  CRIMSON_NEON: 0xc9363d,
  PURPLE_NEON: 0x7c4dff,
  MAGENTA_GLOW: 0xa62c6c,
  STEEL_DARK: 0x2b2436,
  STEEL_EDGE: 0x5d4b6e,
} as const;

const WORLD_W = 1120;
const WORLD_H = 600;
const SURFACE_Y = 210;
const FLOOR1_Y = 365;
const FLOOR2_Y = 515;
const SHAFT_X = 250;
const FACILITY_X_SLOTS = [455, 695, 935] as const;
const FACILITY_W = 204;
const FACILITY_H = 118;

const MAX_PROJECTILES = 48;
const MAX_POPUPS = 20;
const MAX_EVIL_ROOM_SMOKE = 24;
const MAX_EVIL_AMBIENT_STAFF = 10;

/**
 * EnemyBaseScene：獨立敵方邪惡剖面基地突襲場景
 * - 暗黑紫紅邪惡建築風格，地面層 + B1/B2 兩層地底剖面
 * - 完整承接 enemyAI 6 種設施（暗動力/敵司令/敵工場/敵研究/敵兵營/巨獸庫），血條與摧毀永久削弱
 * - 我方英雄、巨機、士兵突入敵基作戰，支援暫停、1x/2x 加速、隨時撤退、過場標題卡
 */
export class EnemyBaseScene extends Phaser.Scene {
  private launchData!: EnemyBaseLaunchData;
  private rng!: () => number;

  private worldContainer!: Phaser.GameObjects.Container;
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private animRoomGraphics!: Phaser.GameObjects.Graphics;
  private unitLayer!: Phaser.GameObjects.Container;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private hpGraphics!: Phaser.GameObjects.Graphics;
  private particlePool!: PixelParticlePool;

  private allies: AssaultAllyUnit[] = [];
  private enemies: AssaultEnemyUnit[] = [];
  private facilities: AssaultFacilityNode[] = [];
  private evilStaff: EvilAmbientStaff[] = [];
  private roomSmokePool: EvilRoomSmokePuff[] = [];
  private roomSmokeAccumMs = 0;
  private projectiles: AssaultProjectile[] = [];
  private popups: FloatingPopup[] = [];
  private popupCursor = 0;

  private destroyedFacilityIds: string[] = [];
  private guardsDefeated = 0;
  private commanderDefeated = false;

  private phase: 'intro' | 'fighting' | 'result' | 'exiting' = 'intro';
  private paused = false;
  private speedMult: 1 | 2 = 1;
  private simTimeMs = 0;
  private shakeMs = 0;
  private shakeIntensity = 0;
  private resultVictory = false;
  private resultRetreated = false;

  // HUD
  private hudContainer!: Phaser.GameObjects.Container;
  private headerTitleText!: Phaser.GameObjects.Text;
  private headerStatsText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private pauseBtnRect!: Phaser.GameObjects.Rectangle;
  private pauseBtnText!: Phaser.GameObjects.Text;
  private speedBtnText!: Phaser.GameObjects.Text;
  private retreatBtnRect!: Phaser.GameObjects.Rectangle;
  private retreatBtnText!: Phaser.GameObjects.Text;

  // 過場與結算覆蓋層
  private transitionOverlay!: Phaser.GameObjects.Container;
  private transitionBg!: Phaser.GameObjects.Rectangle;
  private transitionTitle!: Phaser.GameObjects.Text;
  private transitionSub!: Phaser.GameObjects.Text;

  private resultOverlay!: Phaser.GameObjects.Container;
  private resultTitleText!: Phaser.GameObjects.Text;
  private resultDetailText!: Phaser.GameObjects.Text;
  private bossIntroOverlay: BossIntroOverlay | null = null;

  private readonly onResize = (): void => {
    this.layoutScene();
  };

  constructor() {
    super({ key: 'EnemyBaseScene' });
  }

  public init(data: EnemyBaseLaunchData): void {
    this.launchData = data;
    this.rng = createSeededRng(data.seed || 20261224);
    this.allies = [];
    this.enemies = [];
    this.facilities = [];
    this.evilStaff = [];
    this.roomSmokePool = [];
    this.roomSmokeAccumMs = 0;
    this.projectiles = [];
    this.popups = [];
    this.popupCursor = 0;
    this.destroyedFacilityIds = [];
    this.guardsDefeated = 0;
    this.commanderDefeated = false;
    this.phase = 'intro';
    this.paused = false;
    this.speedMult = 1;
    this.simTimeMs = 0;
    this.shakeMs = 0;
    this.shakeIntensity = 0;
    this.resultVictory = false;
    this.resultRetreated = false;
  }

  public create(): void {
    this.scene.bringToTop('EnemyBaseScene');
    this.registry.set('pointerOverUI', true);

    // 底部全屏阻斷背景，完全遮蔽我方基地畫面
    const fullBackdrop = this.add
      .rectangle(0, 0, 4000, 3000, EVIL_COLORS.SKY_TOP, 1)
      .setOrigin(0.5, 0.5)
      .setInteractive();
    fullBackdrop.setDepth(0);

    this.worldContainer = this.add.container(0, 0).setDepth(10);
    this.bgGraphics = this.add.graphics();
    this.animRoomGraphics = this.add.graphics();
    this.unitLayer = this.add.container(0, 0);
    this.fxGraphics = this.add.graphics();
    this.hpGraphics = this.add.graphics();
    this.worldContainer.add([
      this.bgGraphics,
      this.animRoomGraphics,
      this.unitLayer,
      this.fxGraphics,
      this.hpGraphics,
    ]);

    this.particlePool = new PixelParticlePool(this, 110, 40);

    this.initPools();
    this.buildEvilBaseCrossSection();
    this.spawnEnemyForces();
    this.spawnPlayerAssaultForces();
    this.createTacticalHud();
    this.createResultOverlay();
    this.createTransitionOverlay();
    this.bossIntroOverlay = new BossIntroOverlay(this, 130);

    const onKeyEsc = (): void => {
      if (this.bossIntroOverlay?.isActive()) {
        this.bossIntroOverlay.skipImmediate();
      }
    };
    const onKeyAdvance = (): void => {
      if (this.bossIntroOverlay?.isActive()) {
        this.bossIntroOverlay.skipOrAdvance();
      }
    };
    this.input.keyboard?.on('keydown-ESC', onKeyEsc);
    this.input.keyboard?.on('keydown-SPACE', onKeyAdvance);
    this.input.keyboard?.on('keydown-ENTER', onKeyAdvance);

    this.layoutScene();
    this.scale.on('resize', this.onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize);
      this.input.keyboard?.off('keydown-ESC', onKeyEsc);
      this.input.keyboard?.off('keydown-SPACE', onKeyAdvance);
      this.input.keyboard?.off('keydown-ENTER', onKeyAdvance);
      this.tweens.killAll();
      this.bossIntroOverlay?.destroy();
      this.bossIntroOverlay = null;
      this.particlePool?.destroy();
      this.allies = [];
      this.enemies = [];
      this.facilities = [];
      this.projectiles = [];
      this.popups = [];
      this.roomSmokePool = [];
      this.evilStaff = [];
    });

    this.playIntroTransition();
  }

  private initPools(): void {
    this.projectiles = [];
    for (let i = 0; i < MAX_PROJECTILES; i += 1) {
      this.projectiles.push({
        active: false,
        fromAlly: true,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        damage: 0,
        color: PALETTE_HEX.CYBER_CYAN,
        radius: 4,
        lifeMs: 0,
        floor: 0,
      });
    }
    this.popups = [];
    this.roomSmokePool = [];
    for (let i = 0; i < MAX_EVIL_ROOM_SMOKE; i += 1) {
      this.roomSmokePool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 6,
        ageMs: 0,
        maxAgeMs: 900,
        ember: false,
      });
    }
    for (let i = 0; i < MAX_POPUPS; i += 1) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: UI_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
          stroke: PALETTE.VOID_BLACK,
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0.5)
        .setVisible(false);
      this.worldContainer.add(txt);
      this.popups.push({
        text: txt,
        active: false,
        x: 0,
        y: 0,
        vy: -36,
        elapsedMs: 0,
        durationMs: 850,
      });
    }
  }

  private layoutScene(): void {
    const sw = this.scale.width;
    const sh = this.scale.height;
    const topPad = 56;
    const botPad = 42;
    const availW = Math.max(320, sw - 24);
    const availH = Math.max(240, sh - topPad - botPad - 12);
    const fitScale = Phaser.Math.Clamp(
      Math.min(availW / WORLD_W, availH / WORLD_H),
      0.42,
      1.35
    );
    const worldX = Math.round((sw - WORLD_W * fitScale) * 0.5);
    const worldY = Math.round(topPad + (availH - WORLD_H * fitScale) * 0.5);
    this.worldContainer.setPosition(worldX, worldY);
    this.worldContainer.setScale(fitScale);

    if (this.hudContainer) {
      this.layoutHud(sw, sh);
    }
    if (this.resultOverlay) {
      this.resultOverlay.setPosition(sw * 0.5, sh * 0.5);
    }
    if (this.transitionOverlay) {
      this.transitionOverlay.setPosition(sw * 0.5, sh * 0.5);
      this.transitionBg.setSize(sw + 40, sh + 40);
    }
    if (this.bossIntroOverlay) {
      this.bossIntroOverlay.resize(sw, sh);
    }
  }

  /**
   * 繪製暗黑紫紅邪惡基地剖面（天空、血月、要塞尖塔、地表裝甲層、地底兩層玄武岩與電梯豎井、6 座設施格）
   */
  private buildEvilBaseCrossSection(): void {
    const g = this.bgGraphics;
    g.clear();

    // 1. 暗黑紫紅邪惡夜空漸層
    g.fillStyle(EVIL_COLORS.SKY_TOP, 1);
    g.fillRect(0, 0, WORLD_W, 68);
    g.fillStyle(EVIL_COLORS.SKY_MID, 1);
    g.fillRect(0, 68, WORLD_W, 74);
    g.fillStyle(EVIL_COLORS.SKY_LOW, 1);
    g.fillRect(0, 142, WORLD_W, SURFACE_Y - 142);

    // 血月與暗紫星雲光暈
    g.fillStyle(EVIL_COLORS.BLOOD_MOON, 0.22);
    g.fillCircle(940, 74, 52);
    g.fillStyle(EVIL_COLORS.BLOOD_MOON, 0.72);
    g.fillCircle(940, 74, 30);
    g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.45);
    g.fillCircle(932, 68, 22);

    // 遠景邪惡尖塔剪影與暗紫山脊
    g.fillStyle(0x140b1d, 0.92);
    for (let x = 0; x < WORLD_W; x += 110) {
      const h = 34 + ((x * 13) % 58);
      g.fillTriangle(x, SURFACE_Y, x + 55, SURFACE_Y - h, x + 110, SURFACE_Y);
    }
    // 右側邪惡要塞塔樓剪影＋紅眼窗格
    g.fillStyle(0x1f1228, 1);
    g.fillRect(760, 108, 42, SURFACE_Y - 108);
    g.fillTriangle(756, 108, 781, 68, 806, 108);
    g.fillRect(830, 86, 56, SURFACE_Y - 86);
    g.fillTriangle(824, 86, 858, 44, 892, 86);
    g.fillRect(920, 122, 48, SURFACE_Y - 122);
    g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.85);
    g.fillRect(776, 126, 10, 6);
    g.fillRect(850, 106, 16, 7);
    g.fillRect(850, 124, 16, 7);
    g.fillRect(938, 138, 12, 6);

    // 1.5 地面層偽裝建築、砲塔底座、雷達站與裝甲入口結構
    // 左側偽裝工廠（「黑鐵物流」偽裝外殼＋透出紅光裝甲縫）
    g.fillStyle(0x282233, 1);
    g.fillRect(46, SURFACE_Y - 62, 118, 54);
    g.fillStyle(0x1b1624, 1);
    g.fillRect(42, SURFACE_Y - 70, 126, 10);
    // 鋸齒屋頂與煙囪
    g.fillTriangle(46, SURFACE_Y - 70, 74, SURFACE_Y - 86, 102, SURFACE_Y - 70);
    g.fillTriangle(102, SURFACE_Y - 70, 132, SURFACE_Y - 86, 164, SURFACE_Y - 70);
    g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
    g.fillRect(142, SURFACE_Y - 104, 14, 34);
    g.lineStyle(1.5, EVIL_COLORS.STEEL_EDGE, 0.9);
    g.strokeRect(46, SURFACE_Y - 62, 118, 54);
    // 偽裝窗與露出嘅暗紅裝甲縫
    for (let wx = 56; wx <= 136; wx += 24) {
      g.fillStyle(0x120d1a, 1);
      g.fillRect(wx, SURFACE_Y - 48, 14, 12);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.45);
      g.fillRect(wx + 2, SURFACE_Y - 46, 10, 3);
    }
    const fakeSign1 = this.add
      .text(105, SURFACE_Y - 22, '黑鐵物流倉', {
        fontFamily: UI_FONT,
        fontSize: '9px',
        color: PALETTE.SILVER_MIST,
        backgroundColor: 'rgba(18, 13, 26, 0.85)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 0.5);
    this.worldContainer.add(fakeSign1);

    // 右側偽裝通訊塔／變電所與雷達天線
    g.fillStyle(0x231b30, 1);
    g.fillRect(700, SURFACE_Y - 56, 104, 48);
    g.lineStyle(1.5, EVIL_COLORS.STEEL_EDGE, 0.85);
    g.strokeRect(700, SURFACE_Y - 56, 104, 48);
    g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.55);
    g.fillRect(712, SURFACE_Y - 44, 24, 10);
    g.fillRect(744, SURFACE_Y - 44, 24, 10);
    g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
    g.fillRect(776, SURFACE_Y - 94, 8, 38);
    g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.85);
    g.strokeCircle(780, SURFACE_Y - 98, 12);
    g.lineBetween(780, SURFACE_Y - 98, 792, SURFACE_Y - 110);
    const fakeSign2 = this.add
      .text(752, SURFACE_Y - 20, '暗影變電站', {
        fontFamily: UI_FONT,
        fontSize: '9px',
        color: PALETTE.SILVER_MIST,
        backgroundColor: 'rgba(18, 13, 26, 0.85)',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 0.5);
    this.worldContainer.add(fakeSign2);

    // 地表 2 座防禦砲塔強化裝甲底座（對應 turretXs = [410, 610]）
    const turretPlinthXs = [410, 610];
    for (let ti = 0; ti < turretPlinthXs.length; ti += 1) {
      const px = turretPlinthXs[ti]!;
      g.fillStyle(0x241c30, 1);
      g.fillRect(px - 28, SURFACE_Y - 18, 56, 12);
      g.lineStyle(1.5, EVIL_COLORS.CRIMSON_NEON, 0.85);
      g.strokeRect(px - 28, SURFACE_Y - 18, 56, 12);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.75);
      g.fillRect(px - 22, SURFACE_Y - 12, 10, 3);
      g.fillRect(px + 12, SURFACE_Y - 12, 10, 3);
    }

    // 2. 地表裝甲路面與紅紫警示帶
    g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
    g.fillRect(0, SURFACE_Y - 8, WORLD_W, 14);
    g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.85);
    g.fillRect(0, SURFACE_Y - 8, WORLD_W, 3);
    g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.55);
    g.fillRect(0, SURFACE_Y + 4, WORLD_W, 2);

    // 3. 地底暗黑玄武岩剖面（B1 與 B2）
    g.fillStyle(EVIL_COLORS.BASALT_DARK, 1);
    g.fillRect(0, SURFACE_Y + 6, WORLD_W, WORLD_H - (SURFACE_Y + 6));

    // 地層紋理與暗紫能量礦脈
    g.fillStyle(EVIL_COLORS.BASALT_MID, 0.7);
    g.fillRect(0, SURFACE_Y + 6, WORLD_W, 18);
    g.fillRect(0, FLOOR1_Y + 14, WORLD_W, 18);
    g.fillRect(0, FLOOR2_Y + 18, WORLD_W, WORLD_H - (FLOOR2_Y + 18));

    g.lineStyle(2, EVIL_COLORS.BASALT_VEIN, 0.5);
    for (let i = 0; i < 6; i += 1) {
      const vx = 40 + i * 190;
      g.lineBetween(vx, SURFACE_Y + 24, vx + 42, FLOOR1_Y - 18);
      g.lineBetween(vx + 60, FLOOR1_Y + 26, vx + 18, FLOOR2_Y + 34);
    }

    // 4. B1 與 B2 橫向裝甲走廊（含結構樑柱、走廊門框、管線橋與各房結構連接）
    const drawCorridor = (floorY: number, label: string): void => {
      const topY = floorY - 126;
      const corridorLeft = SHAFT_X - 36;
      const corridorW = WORLD_W - SHAFT_X + 16;
      // 走廊背牆與裝甲分節
      g.fillStyle(0x110c18, 0.96);
      g.fillRect(corridorLeft, topY, corridorW, 132);
      g.lineStyle(2, EVIL_COLORS.STEEL_EDGE, 0.85);
      g.strokeRect(corridorLeft, topY, corridorW, 132);

      // 頂部承重工字鋼樑與管線托架（橫貫整條走廊連接各房）
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(corridorLeft, topY, corridorW, 10);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.4);
      g.fillRect(corridorLeft, topY + 9, corridorW, 2);

      // 房與房之間嘅結構隔牆支柱＋連接氣閘門框（唔再係浮空格仔）
      const connectorXs = [318, 575, 815, 1054];
      for (let ci = 0; ci < connectorXs.length; ci += 1) {
        const cx = connectorXs[ci]!;
        g.fillStyle(0x1d1629, 1);
        g.fillRect(cx - 16, topY + 10, 32, 112);
        g.lineStyle(1.5, EVIL_COLORS.STEEL_EDGE, 0.85);
        g.strokeRect(cx - 16, topY + 10, 32, 112);
        // 走廊連接氣閘門洞
        g.fillStyle(0x0b0710, 1);
        g.fillRect(cx - 9, floorY - 56, 18, 52);
        g.lineStyle(1.5, EVIL_COLORS.PURPLE_NEON, 0.75);
        g.strokeRect(cx - 9, floorY - 56, 18, 52);
        // 門頂小指示燈
        g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.85);
        g.fillRect(cx - 5, floorY - 64, 10, 3);
      }

      // 地板裝甲鋼板條＋格柵紋
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(corridorLeft, floorY - 4, corridorW, 10);
      g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.45);
      g.fillRect(corridorLeft, floorY - 4, corridorW, 2);
      g.lineStyle(1, EVIL_COLORS.STEEL_EDGE, 0.4);
      for (let gx = corridorLeft + 24; gx < WORLD_W - 24; gx += 32) {
        g.lineBetween(gx, floorY - 2, gx, floorY + 5);
      }

      const floorTag = this.add
        .text(SHAFT_X - 66, floorY - 60, label, {
          fontFamily: UI_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: PALETTE.CRIMSON_RED,
          backgroundColor: PALETTE.VOID_BLACK,
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 0.5);
      this.worldContainer.add(floorTag);
    };
    drawCorridor(FLOOR1_Y, '敵B1');
    drawCorridor(FLOOR2_Y, '敵B2');

    // 4.5 右側緊急裝甲樓梯井（連接 B1 ↔ B2，含階梯與扶手結構）
    const stairX = 1068;
    const stairTop = FLOOR1_Y - 116;
    const stairH = FLOOR2_Y - stairTop + 6;
    g.fillStyle(0x161022, 0.96);
    g.fillRect(stairX - 18, stairTop, 36, stairH);
    g.lineStyle(2, EVIL_COLORS.STEEL_EDGE, 0.9);
    g.strokeRect(stairX - 18, stairTop, 36, stairH);
    // 樓梯斜梁與階梯踏板
    g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.75);
    g.lineBetween(stairX - 12, FLOOR1_Y - 4, stairX + 12, FLOOR1_Y + 72);
    g.lineBetween(stairX + 12, FLOOR1_Y + 72, stairX - 12, FLOOR2_Y - 4);
    g.fillStyle(EVIL_COLORS.STEEL_EDGE, 0.85);
    for (let step = 0; step < 8; step += 1) {
      const sy = FLOOR1_Y + 4 + step * 18;
      const sx = step < 4 ? stairX - 10 + step * 4 : stairX + 6 - (step - 4) * 4;
      g.fillRect(sx - 6, sy, 14, 3);
    }

    // 5. 中央裝甲垂直電梯／突入豎井（連接地表 → B1 → B2）
    g.fillStyle(0x1c1229, 0.96);
    g.fillRect(SHAFT_X - 28, SURFACE_Y - 26, 56, FLOOR2_Y - SURFACE_Y + 32);
    g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.9);
    g.strokeRect(SHAFT_X - 28, SURFACE_Y - 26, 56, FLOOR2_Y - SURFACE_Y + 32);
    // 豎井雙導軌、曳引鋼纜與樓層橫樑
    g.lineStyle(2, EVIL_COLORS.PURPLE_NEON, 0.7);
    g.lineBetween(SHAFT_X - 14, SURFACE_Y - 10, SHAFT_X - 14, FLOOR2_Y);
    g.lineBetween(SHAFT_X + 14, SURFACE_Y - 10, SHAFT_X + 14, FLOOR2_Y);
    g.lineStyle(1, EVIL_COLORS.STEEL_EDGE, 0.7);
    g.lineBetween(SHAFT_X - 4, SURFACE_Y - 10, SHAFT_X - 4, FLOOR2_Y);
    g.lineBetween(SHAFT_X + 4, SURFACE_Y - 10, SHAFT_X + 4, FLOOR2_Y);
    // 電梯井道橫檔與樓層閘門框（B1 / B2）
    for (const fy of [FLOOR1_Y, FLOOR2_Y]) {
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(SHAFT_X + 20, fy - 54, 12, 50);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.85);
      g.fillRect(SHAFT_X + 22, fy - 52, 4, 46);
    }
    // 井道內升降平台剪影
    g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
    g.fillRect(SHAFT_X - 18, FLOOR1_Y - 8, 36, 8);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.8);
    g.fillRect(SHAFT_X - 14, FLOOR1_Y - 6, 28, 2);

    // 地表裝甲入口堡壘結構（含防爆頂蓋、防撞護墩與警戒閘門）
    g.fillStyle(0x22182f, 1);
    g.fillRect(SHAFT_X - 44, SURFACE_Y - 62, 88, 54);
    g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
    g.fillTriangle(SHAFT_X - 48, SURFACE_Y - 62, SHAFT_X, SURFACE_Y - 78, SHAFT_X + 48, SURFACE_Y - 62);
    g.fillRect(SHAFT_X - 30, SURFACE_Y - 48, 60, 40);
    g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 1);
    g.strokeRect(SHAFT_X - 44, SURFACE_Y - 62, 88, 54);
    // 閘門條紋
    g.fillStyle(0x0f0a16, 1);
    g.fillRect(SHAFT_X - 22, SURFACE_Y - 42, 44, 34);
    g.lineStyle(1, EVIL_COLORS.PURPLE_NEON, 0.75);
    for (let gy = SURFACE_Y - 36; gy <= SURFACE_Y - 14; gy += 7) {
      g.lineBetween(SHAFT_X - 20, gy, SHAFT_X + 20, gy);
    }
    const gateTxt = this.add
      .text(SHAFT_X, SURFACE_Y - 82, '▼ 敵基裝甲突入口 ▼', {
        fontFamily: UI_FONT,
        fontSize: '10px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5, 1);
    this.worldContainer.add(gateTxt);

    // 整體外框
    g.lineStyle(3, EVIL_COLORS.CRIMSON_NEON, 0.95);
    g.strokeRect(1, 1, WORLD_W - 2, WORLD_H - 2);

    // 6. 渲染 6 個敵方設施格（沿用 enemyAI 6 種設施資料）
    const facilities = this.launchData.facilities;
    for (let i = 0; i < facilities.length; i += 1) {
      const fac = facilities[i]!;
      const floor = fac.floor === 2 ? 2 : 1;
      const slotIdx = Math.max(0, Math.min(2, fac.slot));
      const cx = FACILITY_X_SLOTS[slotIdx]!;
      const floorY = floor === 1 ? FLOOR1_Y : FLOOR2_Y;
      const cy = floorY - FACILITY_H * 0.5 - 4;

      const roomContainer = this.add.container(cx, cy);
      const rubbleOverlay = this.add.container(cx, cy);
      this.worldContainer.add([roomContainer, rubbleOverlay]);

      const intact = fac.built && !fac.destroyed;
      const scaledMaxHp = Math.max(
        60,
        Math.round(fac.maxHp * this.launchData.enemyHpMult)
      );
      const scaledHp = intact ? scaledMaxHp : 0;

      if (intact) {
        this.populateEvilFacilityVisual(roomContainer, fac);
        rubbleOverlay.setVisible(false);
      } else {
        this.populateInactiveFacilityVisual(roomContainer, fac);
        rubbleOverlay.setVisible(false);
      }

      // 預備被摧毀後嘅焦黑瓦礫暗房層（與我方基地摧毀視覺一致）
      const rubG = this.add.graphics();
      rubG.fillStyle(0x0a0710, 0.95);
      rubG.fillRect(-FACILITY_W / 2, -FACILITY_H / 2, FACILITY_W, FACILITY_H);
      rubG.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.6);
      rubG.strokeRect(-FACILITY_W / 2, -FACILITY_H / 2, FACILITY_W, FACILITY_H);
      // 焦黑瓦礫堆＋斷裂鋼筋＋碎塊
      rubG.fillStyle(0x24192a, 1);
      rubG.fillTriangle(-78, FACILITY_H / 2 - 4, -30, 6, 18, FACILITY_H / 2 - 4);
      rubG.fillTriangle(-6, FACILITY_H / 2 - 4, 42, 12, 86, FACILITY_H / 2 - 4);
      rubG.fillStyle(0x3a2a42, 0.9);
      rubG.fillRect(-52, FACILITY_H / 2 - 14, 24, 9);
      rubG.fillRect(26, FACILITY_H / 2 - 12, 22, 8);
      rubG.lineStyle(2, EVIL_COLORS.STEEL_EDGE, 0.85);
      rubG.lineBetween(-44, 14, -56, -12);
      rubG.lineBetween(36, 16, 52, -8);
      rubG.lineBetween(-10, 26, 4, 4);
      const rubTxt = this.add
        .text(0, -14, `${fac.shortLabel}\n【瓦礫暗房・已摧毀】`, {
          fontFamily: UI_FONT,
          fontSize: '11px',
          fontStyle: 'bold',
          color: PALETTE.CRIMSON_RED,
          backgroundColor: 'rgba(10, 7, 16, 0.82)',
          padding: { x: 4, y: 2 },
          align: 'center',
        })
        .setOrigin(0.5, 0.5);
      rubbleOverlay.add([rubG, rubTxt]);

      this.facilities.push({
        data: fac,
        floor,
        cx,
        cy,
        w: FACILITY_W,
        h: FACILITY_H,
        hp: scaledHp,
        maxHp: scaledMaxHp,
        intact,
        destroyedNow: false,
        roomContainer,
        rubbleOverlay,
        hitFlashMs: 0,
      });
    }
  }

  private populateInactiveFacilityVisual(
    container: Phaser.GameObjects.Container,
    fac: EnemyBaseFacility
  ): void {
    const g = this.add.graphics();
    const w = FACILITY_W;
    const h = FACILITY_H;
    g.fillStyle(fac.destroyed ? 0x120a14 : 0x1b1424, 0.92);
    g.fillRect(-w / 2, -h / 2, w, h);
    g.lineStyle(1.5, fac.destroyed ? EVIL_COLORS.CRIMSON_NEON : EVIL_COLORS.STEEL_EDGE, 0.55);
    g.strokeRect(-w / 2, -h / 2, w, h);
    const lbl = this.add
      .text(0, 0, fac.destroyed ? `${fac.name}\n[已被摧毀]` : `${fac.shortLabel} 區\n[未開挖]`, {
        fontFamily: UI_FONT,
        fontSize: '11px',
        color: fac.destroyed ? PALETTE.CRIMSON_RED : PALETTE.STEEL_GRAY,
        align: 'center',
      })
      .setOrigin(0.5, 0.5);
    container.add([g, lbl]);
  }

  private populateEvilFacilityVisual(
    container: Phaser.GameObjects.Container,
    fac: EnemyBaseFacility
  ): void {
    const w = FACILITY_W;
    const h = FACILITY_H;
    const g = this.add.graphics();

    // 暗黑紫紅房內牆底色
    g.fillStyle(0x1b1026, 0.96);
    g.fillRect(-w / 2, -h / 2, w, h);

    // 若現有房間貼圖已載入，疊加暗紫紅染色作為底紋（無貼圖則純程式繪製）
    const artKey = `room-art-${fac.type}`;
    if (this.textures.exists(artKey)) {
      const bgImg = this.add
        .image(0, 0, artKey)
        .setDisplaySize(w - 6, h - 6)
        .setTint(0xc86490)
        .setAlpha(0.45);
      container.add(bgImg);
    }

    // 各設施專屬邪惡程式建築風格細節
    this.drawEvilRoomInterior(g, fac.type, w, h);

    // 共通工業管道與接頭（頂部橫管＋左右垂直導管＋金屬法蘭）
    g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
    g.fillRect(-w / 2 + 6, -h / 2 + 12, w - 12, 6);
    g.fillRect(-w / 2 + 8, -h / 2 + 12, 6, h - 20);
    g.fillRect(w / 2 - 14, -h / 2 + 12, 6, h - 20);
    g.fillStyle(EVIL_COLORS.STEEL_EDGE, 0.9);
    g.fillRect(-w / 2 + 6, -h / 2 + 12, w - 12, 2);
    for (let px = -w / 2 + 28; px <= w / 2 - 28; px += 46) {
      g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.8);
      g.fillRect(px - 2, -h / 2 + 10, 4, 10);
    }

    // 邪惡裝甲外框＋頂部紅紫警示條
    g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.85);
    g.fillRect(-w / 2, -h / 2, w, 4);
    g.lineStyle(2, EVIL_COLORS.PURPLE_NEON, 0.9);
    g.strokeRect(-w / 2, -h / 2, w, h);

    const floorCode = `B${fac.floor === 2 ? 2 : 1}-0${Math.max(1, fac.slot + 1)}`;
    const badge = this.add
      .text(-w / 2 + 8, -h / 2 + 7, `[${floorCode}] ${fac.name}`, {
        fontFamily: UI_FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: 'rgba(13, 14, 21, 0.88)',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0, 0);

    container.add([g, badge]);
  }

  private drawEvilRoomInterior(
    g: Phaser.GameObjects.Graphics,
    type: EnemyFacilityType,
    w: number,
    h: number
  ): void {
    const hw = w / 2;
    const hh = h / 2;
    if (type === 'power') {
      // 暗黑動力爐：雙側蓄電容柱＋中央高壓反應爐核心＋約束環
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(-76, -hh + 26, 24, h - 36);
      g.fillRect(52, -hh + 26, 24, h - 36);
      g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.45);
      g.fillRect(-72, -hh + 34, 16, 12);
      g.fillRect(-72, 2, 16, 12);
      g.fillRect(56, -hh + 34, 16, 12);
      g.fillRect(56, 2, 16, 12);
      // 中央反應爐護罩與電漿核心柱
      g.fillStyle(0x160c24, 1);
      g.fillRect(-34, -hh + 20, 68, h - 28);
      g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.78);
      g.fillRect(-16, -hh + 26, 32, h - 40);
      g.fillStyle(EVIL_COLORS.MAGENTA_GLOW, 0.85);
      g.fillRect(-8, -hh + 28, 16, h - 44);
      g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.95);
      g.strokeCircle(0, 2, 24);
      g.lineStyle(2, EVIL_COLORS.STEEL_EDGE, 0.95);
      for (let ry = -20; ry <= 24; ry += 14) {
        g.lineBetween(-34, ry, 34, ry);
      }
    } else if (type === 'command') {
      // 敵方司令室：三聯血紅監控大屏＋戰術全息指揮桌＋通訊座席
      g.fillStyle(0x280d1b, 1);
      g.fillRect(-78, -hh + 24, 34, 34);
      g.fillRect(-40, -hh + 22, 80, 38);
      g.fillRect(44, -hh + 24, 34, 34);
      g.lineStyle(1.5, EVIL_COLORS.CRIMSON_NEON, 0.95);
      g.strokeRect(-78, -hh + 24, 34, 34);
      g.strokeRect(-40, -hh + 22, 80, 38);
      g.strokeRect(44, -hh + 24, 34, 34);
      // 側屏數據條與主屏雷達圓
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.65);
      g.fillRect(-74, -hh + 32, 22, 3);
      g.fillRect(-74, -hh + 40, 16, 3);
      g.fillRect(48, -hh + 32, 24, 3);
      g.fillRect(48, -hh + 42, 18, 3);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.65);
      g.fillCircle(0, -hh + 41, 13);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.9);
      g.fillCircle(0, -hh + 41, 4);
      // 戰術指揮桌＋全息投影座
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(-58, hh - 28, 116, 18);
      g.lineStyle(1.5, EVIL_COLORS.PURPLE_NEON, 0.9);
      g.strokeRect(-58, hh - 28, 116, 18);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.35);
      g.fillTriangle(-24, hh - 28, 0, hh - 46, 24, hh - 28);
    } else if (type === 'factory') {
      // 邪惡兵器工場：左側高溫熔爐＋右側龍門裝配機械臂＋輸送帶半成品機甲
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(-82, -hh + 22, 58, h - 32);
      g.fillStyle(0x160b10, 1);
      g.fillRect(-72, -4, 38, 42);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 0.85);
      g.fillRect(-68, 4, 30, 32);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.8);
      g.fillRect(-62, 16, 18, 18);
      // 熔爐鐵柵
      g.lineStyle(1.5, EVIL_COLORS.STEEL_DARK, 0.95);
      for (let gx = -64; gx <= -44; gx += 6) {
        g.lineBetween(gx, 4, gx, 36);
      }
      // 輸送帶與未完成敵機剪影
      g.fillStyle(0x261d33, 1);
      g.fillRect(-16, hh - 20, 96, 10);
      g.fillStyle(EVIL_COLORS.STEEL_EDGE, 0.9);
      g.fillRect(14, hh - 46, 32, 26);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.85);
      g.fillRect(22, hh - 40, 16, 5);
      // 裝配機械臂
      g.lineStyle(3, EVIL_COLORS.STEEL_EDGE, 1);
      g.lineBetween(4, -hh + 18, 44, -6);
      g.lineBetween(44, -6, 30, 14);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.95);
      g.fillCircle(44, -6, 4);
    } else if (type === 'research') {
      // 邪惡研究室：三支高壓怪人培養槽（內含暗影標本剪影）＋底部檢驗控制台
      for (let i = -1; i <= 1; i += 1) {
        const tx = i * 52;
        g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
        g.fillRect(tx - 18, -hh + 22, 36, 7);
        g.fillRect(tx - 18, hh - 20, 36, 9);
        g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.44);
        g.fillRect(tx - 15, -hh + 29, 30, h - 49);
        // 槽內怪人標本剪影
        g.fillStyle(0x13081e, 0.88);
        g.fillCircle(tx, -6, 7);
        g.fillRect(tx - 6, 1, 12, 18);
        g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.8);
        g.fillRect(tx - 4, -8, 3, 2);
        g.fillRect(tx + 1, -8, 3, 2);
        g.lineStyle(1.5, EVIL_COLORS.MAGENTA_GLOW, 0.95);
        g.strokeRect(tx - 15, -hh + 29, 30, h - 49);
      }
    } else if (type === 'security') {
      // 改造兵兵營：左右雙重武器架（槍械/盾牌剪影）＋中央紅外線雷射警戒網
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(-hw + 14, -hh + 24, 48, h - 34);
      g.fillRect(hw - 62, -hh + 24, 48, h - 34);
      g.lineStyle(1.5, EVIL_COLORS.STEEL_EDGE, 0.9);
      g.strokeRect(-hw + 14, -hh + 24, 48, h - 34);
      g.strokeRect(hw - 62, -hh + 24, 48, h - 34);
      // 武器架橫桿與槍械剪影
      g.fillStyle(0x110b19, 1);
      for (let ry = -22; ry <= 22; ry += 14) {
        g.fillRect(-hw + 20, ry, 36, 4);
        g.fillRect(hw - 56, ry, 36, 4);
        g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.7);
        g.fillRect(-hw + 46, ry, 6, 4);
        g.fillRect(hw - 56, ry, 6, 4);
        g.fillStyle(0x110b19, 1);
      }
      // 中央紅外線雷射柵欄
      g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.85);
      for (let ly = -22; ly <= 28; ly += 12) {
        g.lineBetween(-30, ly, 30, ly);
      }
    } else {
      // 巨獸格納庫：重型發射導軌＋液壓固定鉗＋巨獸／黑鐵巨影剪影＋地面警戒斑馬紋
      g.fillStyle(0x110918, 1);
      g.fillRect(-78, -hh + 20, 156, h - 26);
      // 左右發射導軌與支架
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(-68, -hh + 20, 12, h - 28);
      g.fillRect(56, -hh + 20, 12, h - 28);
      g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.85);
      g.lineBetween(-62, -hh + 20, -62, hh - 10);
      g.lineBetween(62, -hh + 20, 62, hh - 10);
      // 巨獸／黑鐵巨影剪影
      g.fillStyle(0x231331, 1);
      g.fillRect(-30, -hh + 30, 60, 64);
      g.fillTriangle(-44, -4, -26, -26, -26, 26);
      g.fillTriangle(44, -4, 26, -26, 26, 26);
      g.fillStyle(EVIL_COLORS.MAGENTA_GLOW, 0.32);
      g.fillCircle(0, 2, 34);
      // 液壓固定鉗
      g.lineStyle(3, EVIL_COLORS.STEEL_EDGE, 0.95);
      g.lineBetween(-56, -12, -30, -6);
      g.lineBetween(56, -12, 30, -6);
      // 底部發射台警示條
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.85);
      for (let sx = -70; sx <= 56; sx += 18) {
        g.fillRect(sx, hh - 11, 10, 5);
      }
    }
  }

  private createUnitVisual(
    side: 'ally' | 'enemy',
    label: string,
    isGiant: boolean,
    unitId?: string,
    isTurret = false,
    isCommander = false
  ): Phaser.GameObjects.GameObject {
    const c = this.add.container(0, 0);

    if (isTurret) {
      const g = this.add.graphics();
      g.fillStyle(EVIL_COLORS.STEEL_DARK, 1);
      g.fillRect(-18, -28, 36, 28);
      g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 1);
      g.fillRect(-28, -22, 18, 6);
      g.lineStyle(2, EVIL_COLORS.PURPLE_NEON, 1);
      g.strokeRect(-18, -28, 36, 28);
      c.add(g);
      return c;
    }

    let usedSprite = false;
    if (side === 'ally') {
      if (isGiant && this.textures.exists(GIANT_ROBOTS_SHEET_KEY)) {
        const frame = (unitId ? getGiantRobotSheetFrame(unitId) : undefined) ?? 0;
        const spr = this.add
          .sprite(0, 0, GIANT_ROBOTS_SHEET_KEY, frame)
          .setOrigin(0.5, 1)
          .setDisplaySize(96, 96);
        c.add(spr);
        usedSprite = true;
      } else if (unitId) {
        const hFrame = getR1HeroSheetFrame(unitId);
        const vFrame = getR1VillainSheetFrame(unitId);
        if (hFrame !== undefined && this.textures.exists(R1_HEROES_SHEET_KEY)) {
          const spr = this.add
            .sprite(0, 0, R1_HEROES_SHEET_KEY, hFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(48, 48);
          c.add(spr);
          usedSprite = true;
        } else if (vFrame !== undefined && this.textures.exists(R1_VILLAINS_SHEET_KEY)) {
          const spr = this.add
            .sprite(0, 0, R1_VILLAINS_SHEET_KEY, vFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(48, 48);
          c.add(spr);
          usedSprite = true;
        } else if (this.textures.exists('wolverine-sheet')) {
          const spr = this.add
            .sprite(0, 0, 'wolverine-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(46, 46);
          c.add(spr);
          usedSprite = true;
        }
      }
    } else {
      if (isCommander && this.textures.exists(R1_VILLAINS_SHEET_KEY)) {
        const spr = this.add
          .sprite(0, 0, R1_VILLAINS_SHEET_KEY, 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(66, 66)
          .setFlipX(true);
        c.add(spr);
        usedSprite = true;
      } else if (this.textures.exists('enemy-trooper-sheet')) {
        const spr = this.add
          .sprite(0, 0, 'enemy-trooper-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(44, 40)
          .setFlipX(true);
        c.add(spr);
        usedSprite = true;
      }
    }

    // 程式色塊／像素造型 fallback（零素材依賴）
    if (!usedSprite) {
      const g = this.add.graphics();
      const bodyCol =
        side === 'ally'
          ? isGiant
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.CYBER_CYAN
          : isCommander
            ? EVIL_COLORS.PURPLE_NEON
            : EVIL_COLORS.CRIMSON_NEON;
      const w = isGiant ? 44 : isCommander ? 30 : 20;
      const h = isGiant ? 74 : isCommander ? 48 : 34;
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(-w / 2 - 2, -h - 2, w + 4, h + 4);
      g.fillStyle(bodyCol, 1);
      g.fillRect(-w / 2, -h, w, h);
      // 護目鏡／頭部高光
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.9);
      g.fillRect(-w / 2 + 4, -h + 5, w - 8, 5);
      c.add(g);
    }

    if (isCommander || isGiant) {
      const tag = this.add
        .text(0, isGiant ? -100 : -68, label, {
          fontFamily: UI_FONT,
          fontSize: '10px',
          fontStyle: 'bold',
          color: isCommander ? PALETTE.CRIMSON_RED : PALETTE.GOLD_BRIGHT,
          backgroundColor: 'rgba(13, 14, 21, 0.82)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 1);
      c.add(tag);
    }

    return c;
  }

  private spawnEnemyForces(): void {
    const missionScale = 1 + (this.launchData.missionId - 1) * 0.22;
    const hpMult = this.launchData.enemyHpMult;
    const atkMult = this.launchData.enemyAtkMult;

    // 1. 地表 2 座邪惡防禦砲塔
    const turretXs = [410, 610];
    for (let i = 0; i < turretXs.length; i += 1) {
      const tx = turretXs[i]!;
      const spr = this.createUnitVisual('enemy', `敵砲塔${i + 1}`, false, undefined, true, false);
      (spr as Phaser.GameObjects.Container).setPosition(tx, SURFACE_Y - 8);
      this.unitLayer.add(spr);
      const maxHp = Math.round(95 * missionScale * hpMult);
      this.enemies.push({
        id: `enemy_turret_${i}`,
        name: i === 0 ? '暗黑鐳射砲塔' : '邪惡機槍碉堡',
        kind: 'turret',
        floor: 0,
        x: tx,
        y: SURFACE_Y - 8,
        hp: maxHp,
        maxHp,
        atk: Math.round(16 * missionScale * atkMult),
        def: 8,
        speed: 0,
        rangePx: 250,
        cooldownMs: 700 + i * 350,
        attackIntervalMs: 1150,
        dir: -1,
        sprite: spr,
        hitFlashMs: 0,
      });
    }

    // 2. 地表與地底守衛（B1、B2）
    const guardConfigs: Array<{ floor: number; x: number; name: string }> = [
      { floor: 0, x: 520, name: '暗影哨兵・甲' },
      { floor: 1, x: 530, name: '基地守衛兵・乙' },
      { floor: 1, x: 800, name: '改造重裝兵・丙' },
      { floor: 2, x: 560, name: '深層親衛兵・丁' },
      { floor: 2, x: 860, name: '暗黑精銳衛兵・戊' },
    ];
    for (let i = 0; i < guardConfigs.length; i += 1) {
      const cfg = guardConfigs[i]!;
      // 若該層已無完好設施且非司令總攻，減少多餘守衛
      const floorHasFacility = this.facilities.some((f) => f.floor === cfg.floor && f.intact);
      if (cfg.floor > 0 && !floorHasFacility && this.launchData.mode !== 'commander_assault') {
        continue;
      }
      const fy = cfg.floor === 0 ? SURFACE_Y - 8 : cfg.floor === 1 ? FLOOR1_Y - 4 : FLOOR2_Y - 4;
      const spr = this.createUnitVisual('enemy', cfg.name, false);
      (spr as Phaser.GameObjects.Container).setPosition(cfg.x, fy);
      this.unitLayer.add(spr);
      const maxHp = Math.round((78 + cfg.floor * 16) * missionScale * hpMult);
      this.enemies.push({
        id: `enemy_guard_${i}`,
        name: cfg.name,
        kind: 'guard',
        floor: cfg.floor,
        x: cfg.x,
        y: fy,
        hp: maxHp,
        maxHp,
        atk: Math.round((20 + cfg.floor * 4) * missionScale * atkMult),
        def: 10,
        speed: 44,
        rangePx: 145,
        cooldownMs: 600 + i * 200,
        attackIntervalMs: 1100,
        dir: -1,
        sprite: spr,
        hitFlashMs: 0,
      });
    }

    // 3. 總攻模式：敵方司令 Boss 鎮守核心層
    if (this.launchData.mode === 'commander_assault' && this.launchData.commander) {
      const cmd = this.launchData.commander;
      const cmdFloor = 2;
      const cmdX = 910;
      const cmdY = FLOOR2_Y - 4;
      const spr = this.createUnitVisual('enemy', `${cmd.name} [司令]`, false, cmd.id, false, true);
      (spr as Phaser.GameObjects.Container).setPosition(cmdX, cmdY);
      this.unitLayer.add(spr);
      this.enemies.push({
        id: cmd.id,
        name: `${cmd.name} [司令]`,
        kind: 'commander',
        floor: cmdFloor,
        x: cmdX,
        y: cmdY,
        hp: cmd.hp,
        maxHp: cmd.maxHp,
        atk: cmd.atk,
        def: cmd.def,
        speed: 52,
        rangePx: 195,
        cooldownMs: 800,
        attackIntervalMs: 1050,
        dir: -1,
        sprite: spr,
        hitFlashMs: 0,
      });
    }

    // 4. 敵方地底工作人員（按房間職種色分：工程／士兵／文職；房內行走＋遇襲逃跑，保留上限 MAX_EVIL_AMBIENT_STAFF）
    for (let i = 0; i < this.facilities.length; i += 1) {
      if (this.evilStaff.length >= MAX_EVIL_AMBIENT_STAFF) break;
      const fac = this.facilities[i]!;
      if (!fac.intact) continue;
      const fy = fac.floor === 1 ? FLOOR1_Y - 4 : FLOOR2_Y - 4;
      const staffRole: EvilAmbientStaff['role'] =
        fac.data.type === 'security'
          ? 'soldier'
          : fac.data.type === 'command' || fac.data.type === 'research'
            ? 'clerk'
            : 'engineer';
      const uniformCol =
        staffRole === 'engineer'
          ? PALETTE_HEX.AMBER_ORANGE
          : staffRole === 'soldier'
            ? EVIL_COLORS.CRIMSON_NEON
            : 0x8f7cc4;
      const helmetCol =
        staffRole === 'engineer'
          ? PALETTE_HEX.GOLD_BRIGHT
          : staffRole === 'soldier'
            ? 0x45121e
            : PALETTE_HEX.SILVER_MIST;
      const staffInRoom = this.evilStaff.length + 2 <= MAX_EVIL_AMBIENT_STAFF ? 2 : 1;
      for (let s = 0; s < staffInRoom; s += 1) {
        const minX = fac.cx - fac.w * 0.5 + 20;
        const maxX = fac.cx + fac.w * 0.5 - 20;
        const sx = Phaser.Math.Clamp(fac.cx + (s === 0 ? -36 : 36), minX, maxX);
        const c = this.add.container(sx, fy);
        const g = this.add.graphics();
        // 敵方人員剪影（依職種色分：頭盔/帽＋制服＋手持裝備）
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
        g.fillRect(-6, -24, 12, 24);
        g.fillStyle(helmetCol, 1);
        g.fillRect(-5, -24, 10, 5);
        g.fillStyle(uniformCol, 1);
        g.fillRect(-5, -19, 10, 11);
        g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
        g.fillRect(0, -21, 5, 3);
        // 職種特徵小物：士兵槍管 / 工程師工具 / 文職檔案板
        if (staffRole === 'soldier') {
          g.fillStyle(EVIL_COLORS.STEEL_EDGE, 1);
          g.fillRect(4, -15, 7, 3);
        } else if (staffRole === 'engineer') {
          g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.9);
          g.fillRect(4, -14, 5, 2);
        } else {
          g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.85);
          g.fillRect(4, -16, 4, 6);
        }
        g.fillStyle(EVIL_COLORS.STEEL_EDGE, 1);
        g.fillRect(-4, -8, 3, 8);
        g.fillRect(1, -8, 3, 8);
        const panicTag = this.add
          .text(0, -34, '!', {
            fontFamily: UI_FONT,
            fontSize: '12px',
            fontStyle: 'bold',
            color: PALETTE.GOLD_BRIGHT,
            backgroundColor: PALETTE.CRIMSON_RED,
            padding: { x: 3, y: 0 },
          })
          .setOrigin(0.5, 0.5)
          .setVisible(false);
        c.add([g, panicTag]);
        this.unitLayer.add(c);
        const dir: 1 | -1 = s % 2 === 0 ? 1 : -1;
        c.setScale(dir, 1);
        this.evilStaff.push({
          role: staffRole,
          floor: fac.floor,
          x: sx,
          y: fy,
          minX,
          maxX,
          dir,
          speed: (staffRole === 'soldier' ? 30 : 25) + (i % 3) * 4,
          bobPhase: i * 1.1 + s * 2.3,
          fleeing: false,
          visual: c,
          panicTag,
        });
      }
    }
  }

  private spawnPlayerAssaultForces(): void {
    const squad = this.launchData.squad.slice(0, 6);
    const giants = this.launchData.giantCombatants.slice(0, 1);

    // 巨大兵器於地表前線壓制砲塔與入口守衛
    for (let i = 0; i < giants.length; i += 1) {
      const g = giants[i]!;
      const gx = 92;
      const gy = SURFACE_Y - 8;
      const spr = this.createUnitVisual('ally', g.name, true, g.id);
      (spr as Phaser.GameObjects.Container).setPosition(gx, gy);
      this.unitLayer.add(spr);
      this.allies.push({
        id: g.id,
        name: g.name,
        isGiant: true,
        isMelee: false,
        floor: 0,
        x: gx,
        y: gy,
        hp: g.hp,
        maxHp: g.maxHp,
        atk: g.atk,
        def: g.def,
        speed: 52,
        rangePx: 260,
        cooldownMs: 350,
        attackIntervalMs: 950,
        dir: 1,
        sprite: spr,
        hitFlashMs: 0,
      });
    }

    // 英雄小隊由左側地表入場並突入地底剖面
    for (let i = 0; i < squad.length; i += 1) {
      const u = squad[i]!;
      const sx = 64 + i * 28;
      const sy = SURFACE_Y - 8;
      const isMelee = i % 2 === 0;
      const spr = this.createUnitVisual('ally', u.name, false, u.id);
      (spr as Phaser.GameObjects.Container).setPosition(sx, sy);
      this.unitLayer.add(spr);
      this.allies.push({
        id: u.id,
        name: u.name,
        isGiant: false,
        isMelee,
        floor: 0,
        x: sx,
        y: sy,
        hp: Math.max(20, u.hp),
        maxHp: Math.max(20, u.maxHp),
        atk: Math.max(14, u.atk),
        def: u.def,
        speed: isMelee ? 86 : 74,
        rangePx: isMelee ? 54 : 155,
        cooldownMs: 250 + i * 110,
        attackIntervalMs: isMelee ? 680 : 880,
        dir: 1,
        sprite: spr,
        hitFlashMs: 0,
      });
    }

    // 若無任何單位（保底支援特遣兵）
    if (this.allies.length === 0) {
      const spr = this.createUnitVisual('ally', '突擊先鋒兵', false);
      (spr as Phaser.GameObjects.Container).setPosition(80, SURFACE_Y - 8);
      this.unitLayer.add(spr);
      this.allies.push({
        id: 'assault_trooper_fallback',
        name: '突擊先鋒兵',
        isGiant: false,
        isMelee: false,
        floor: 0,
        x: 80,
        y: SURFACE_Y - 8,
        hp: 120,
        maxHp: 120,
        atk: 26,
        def: 12,
        speed: 78,
        rangePx: 145,
        cooldownMs: 300,
        attackIntervalMs: 850,
        dir: 1,
        sprite: spr,
        hitFlashMs: 0,
      });
    }
  }

  private createTacticalHud(): void {
    this.hudContainer = this.add.container(0, 0).setDepth(60);

    const topBar = this.add
      .rectangle(0, 0, this.scale.width, 52, 0x160c1f, 0.96)
      .setOrigin(0, 0)
      .setStrokeStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.9);
    topBar.setName('topBar');

    const s = this.launchData.mirrorSummary;
    const modeLabel =
      this.launchData.mode === 'commander_assault' ? '總攻斬首作戰' : '敵方基地突襲';
    this.headerTitleText = this.add.text(
      14,
      8,
      `☠ ${modeLabel}：${s.codename} [Lv.${s.devLevel}・${s.threatLabel}]`,
      {
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.CRIMSON_RED,
      }
    );

    this.headerStatsText = this.add.text(14, 29, '', {
      fontFamily: UI_FONT,
      fontSize: '12px',
      color: PALETTE.GOLD_BRIGHT,
    });

    // 暫停掣
    this.pauseBtnRect = this.add
      .rectangle(0, 10, 74, 32, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setInteractive({ useHandCursor: true });
    this.pauseBtnText = this.add
      .text(0, 26, '⏸ 暫停', {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.pauseBtnRect.on('pointerdown', () => {
      if (this.phase !== 'fighting') return;
      this.paused = !this.paused;
      audioSystem.playSfx('click');
      this.pauseBtnRect.setFillStyle(
        this.paused ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.pauseBtnText.setText(this.paused ? '▶ 繼續' : '⏸ 暫停');
      this.pauseBtnText.setColor(this.paused ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    // 1x/2x 加速掣
    const speedBtnRect = this.add
      .rectangle(0, 10, 74, 32, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, PALETTE_HEX.CYBER_CYAN, 1)
      .setInteractive({ useHandCursor: true });
    speedBtnRect.setName('speedBtn');
    this.speedBtnText = this.add
      .text(0, 26, '速度 1x', {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    speedBtnRect.on('pointerdown', () => {
      this.speedMult = this.speedMult === 1 ? 2 : 1;
      audioSystem.playSfx('click');
      this.speedBtnText.setText(`速度 ${this.speedMult}x`);
    });

    // 緊急撤退掣
    this.retreatBtnRect = this.add
      .rectangle(0, 10, 126, 32, PALETTE_HEX.CRIMSON_RED, 1)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setInteractive({ useHandCursor: true });
    this.retreatBtnText = this.add
      .text(0, 26, '↩ 撤退返回基地', {
        fontFamily: UI_FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.retreatBtnRect.on('pointerdown', () => {
      if (this.phase !== 'fighting') return;
      audioSystem.playSfx('alert');
      this.setLog('⚠ 收到司令官撤退命令！突襲部隊帶同戰果撤返秘密基地！');
      this.enterResultPhase(false, true);
    });

    // 底部戰況日誌條
    const botBar = this.add
      .rectangle(0, 0, this.scale.width, 38, 0x120a1a, 0.95)
      .setOrigin(0, 0)
      .setStrokeStyle(1.5, EVIL_COLORS.PURPLE_NEON, 0.85);
    botBar.setName('botBar');
    this.logText = this.add
      .text(14, 0, '⚔ 我方突襲小隊抵達敵方邪惡基地外圍，準備強行突破！', {
        fontFamily: UI_FONT,
        fontSize: '12px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0, 0.5);

    this.hudContainer.add([
      topBar,
      this.headerTitleText,
      this.headerStatsText,
      this.pauseBtnRect,
      this.pauseBtnText,
      speedBtnRect,
      this.speedBtnText,
      this.retreatBtnRect,
      this.retreatBtnText,
      botBar,
      this.logText,
    ]);
    this.refreshHeaderStats();
  }

  private layoutHud(sw: number, sh: number): void {
    const topBar = this.hudContainer.getByName('topBar') as Phaser.GameObjects.Rectangle | null;
    const botBar = this.hudContainer.getByName('botBar') as Phaser.GameObjects.Rectangle | null;
    const speedBtn = this.hudContainer.getByName('speedBtn') as Phaser.GameObjects.Rectangle | null;
    if (topBar) topBar.setSize(sw, 52);
    if (botBar) {
      botBar.setPosition(0, sh - 38);
      botBar.setSize(sw, 38);
    }
    this.logText.setPosition(14, sh - 19);

    const retreatX = sw - 138;
    const speedX = retreatX - 82;
    const pauseX = speedX - 82;
    this.retreatBtnRect.setPosition(retreatX, 10);
    this.retreatBtnText.setPosition(retreatX + 63, 26);
    if (speedBtn) speedBtn.setPosition(speedX, 10);
    this.speedBtnText.setPosition(speedX + 37, 26);
    this.pauseBtnRect.setPosition(pauseX, 10);
    this.pauseBtnText.setPosition(pauseX + 37, 26);
  }

  private createTransitionOverlay(): void {
    this.transitionOverlay = this.add
      .container(this.scale.width * 0.5, this.scale.height * 0.5)
      .setDepth(120);
    this.transitionBg = this.add
      .rectangle(0, 0, this.scale.width + 40, this.scale.height + 40, PALETTE_HEX.VOID_BLACK, 1)
      .setOrigin(0.5, 0.5);
    const card = this.add
      .rectangle(0, 0, 520, 136, 0x1a0c24, 0.96)
      .setStrokeStyle(3, EVIL_COLORS.CRIMSON_NEON, 1);
    this.transitionTitle = this.add
      .text(0, -22, '', {
        fontFamily: UI_FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);
    this.transitionSub = this.add
      .text(0, 22, '', {
        fontFamily: UI_FONT,
        fontSize: '14px',
        color: PALETTE.SILVER_MIST,
      })
      .setOrigin(0.5, 0.5);
    this.transitionOverlay.add([
      this.transitionBg,
      card,
      this.transitionTitle,
      this.transitionSub,
    ]);
  }

  private createResultOverlay(): void {
    this.resultOverlay = this.add
      .container(this.scale.width * 0.5, this.scale.height * 0.5)
      .setDepth(100)
      .setVisible(false);
    const dim = this.add
      .rectangle(0, 0, 2400, 1600, PALETTE_HEX.VOID_BLACK, 0.65)
      .setInteractive();
    const box = this.add
      .rectangle(0, 0, 480, 240, 0x180e24, 0.98)
      .setStrokeStyle(3, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.resultTitleText = this.add
      .text(0, -76, '', {
        fontFamily: UI_FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);
    this.resultDetailText = this.add
      .text(0, -8, '', {
        fontFamily: UI_FONT,
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
        align: 'center',
        lineSpacing: 8,
        wordWrap: { width: 420 },
      })
      .setOrigin(0.5, 0.5);
    const returnBtn = this.add
      .rectangle(0, 78, 220, 38, PALETTE_HEX.EMERALD_GREEN, 1)
      .setStrokeStyle(2, PALETTE_HEX.PURE_WHITE, 1)
      .setInteractive({ useHandCursor: true });
    const returnTxt = this.add
      .text(0, 78, '返回秘密基地', {
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    returnBtn.on('pointerdown', () => {
      this.playExitTransition();
    });
    this.resultOverlay.add([
      dim,
      box,
      this.resultTitleText,
      this.resultDetailText,
      returnBtn,
      returnTxt,
    ]);
  }

  private playIntroTransition(): void {
    const s = this.launchData.mirrorSummary;
    const isCmd = this.launchData.mode === 'commander_assault';
    this.transitionTitle.setText(
      isCmd ? '☠ 敵方主基地總攻 ☠' : '⚔ 敵方基地突襲 ⚔'
    );
    this.transitionSub.setText(
      isCmd
        ? `目標：${s.codename} — 擊破【${this.launchData.commander?.name ?? '敵方司令'}】`
        : `目標：${s.codename} [Lv.${s.devLevel}] — 摧毀敵方設施削弱敵勢！`
    );
    this.transitionOverlay.setAlpha(1).setVisible(true);
    audioSystem.playSfx('alarm');

    this.time.delayedCall(950, () => {
      if (!this.scene.isActive()) return;
      this.tweens.add({
        targets: this.transitionOverlay,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.transitionOverlay.setVisible(false);
          const cmd = this.launchData.commander;
          if (
            this.launchData.mode === 'commander_assault' &&
            cmd &&
            this.bossIntroOverlay
          ) {
            const profile = resolveBossProfileByNameOrId(
              cmd.id,
              cmd.name,
              this.launchData.missionId
            );
            this.bossIntroOverlay.play(
              {
                bossId: profile.id,
                bossName: cmd.name,
                bossTitle: profile.title ?? '敵方最高指揮官',
                introLine: profile.introLine ?? profile.weaknessHint,
                weaknessSummary: formatBossWeaknesses(profile.weaknesses),
                accentColor: profile.accentColor,
                isGiantMonster: false,
              },
              () => {
                if (this.scene.isActive() && this.phase === 'intro') {
                  this.phase = 'fighting';
                }
              }
            );
          } else {
            this.phase = 'fighting';
          }
        },
      });
    });
  }

  private playExitTransition(): void {
    if (this.phase === 'exiting') return;
    this.phase = 'exiting';
    audioSystem.playSfx('click');
    this.transitionTitle.setText('返回我方秘密基地');
    this.transitionSub.setText(
      this.destroyedFacilityIds.length > 0
        ? `戰果同步中：已摧毀 ${this.destroyedFacilityIds.length} 座敵方設施`
        : '突襲部隊安全返航'
    );
    this.transitionOverlay.setAlpha(0).setVisible(true);
    this.tweens.add({
      targets: this.transitionOverlay,
      alpha: 1,
      duration: 340,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.finishAndReturn();
      },
    });
  }

  private finishAndReturn(): void {
    this.registry.set('pointerOverUI', false);
    const payload: EnemyBaseFinishedPayload = {
      mode: this.launchData.mode,
      victory: this.resultVictory,
      retreated: this.resultRetreated,
      commanderDefeated: this.commanderDefeated,
      destroyedFacilityIds: [...this.destroyedFacilityIds],
      guardsDefeated: this.guardsDefeated,
      survivors: this.allies.map((a) => ({
        id: a.id,
        hp: Math.max(0, Math.round(a.hp)),
        survived: a.hp > 0,
      })),
    };
    this.game.events.emit('enemyBase:finished', payload);
    this.scene.stop('EnemyBaseScene');
  }

  private setLog(msg: string): void {
    if (this.logText && this.logText.active) {
      this.logText.setText(msg);
    }
  }

  private refreshHeaderStats(): void {
    const aliveAllies = this.allies.filter((a) => a.hp > 0).length;
    const intactFac = this.facilities.filter((f) => f.intact).length;
    const totalBuilt = this.facilities.filter(
      (f) => f.intact || f.destroyedNow
    ).length;
    const destroyedCount = this.destroyedFacilityIds.length;
    this.headerStatsText.setText(
      `我方存活：${aliveAllies}/${this.allies.length} ｜ 完好敵設施：${intactFac}/${totalBuilt}（本次摧毀 ${destroyedCount} 座）｜ 擊破守衛：${this.guardsDefeated}`
    );
  }

  public update(_time: number, rawDelta: number): void {
    const baseDelta = rawDelta > 50 ? 50 : rawDelta;
    this.bossIntroOverlay?.update(baseDelta);
    if (this.phase !== 'fighting' || this.paused) {
      return;
    }

    const delta = baseDelta * this.speedMult;
    const dt = delta * 0.001;
    this.simTimeMs += delta;

    // 輕微螢幕震動（預設關閉，受設定閘門控制）
    if (this.shakeMs > 0) {
      if (!isScreenShakeEnabled()) {
        this.shakeMs = 0;
        this.shakeIntensity = 0;
        this.cameras.main.setScroll(0, 0);
      } else {
        this.shakeMs = Math.max(0, this.shakeMs - baseDelta);
        const mag = (this.shakeMs / 240) * this.shakeIntensity;
        this.cameras.main.setScroll(
          (this.rng() - 0.5) * mag * 2,
          (this.rng() - 0.5) * mag * 2
        );
        if (this.shakeMs <= 0) {
          this.cameras.main.setScroll(0, 0);
        }
      }
    }

    this.updateEvilRoomAmbience(delta);
    this.updateEvilStaff(dt);
    this.updateAllies(delta, dt);
    this.updateEnemies(delta, dt);
    this.updateProjectiles(delta, dt);
    this.updatePopups(delta, dt);
    this.particlePool.update(delta);
    this.renderHpBarsAndProjectiles();
    this.checkEndConditions();
  }

  private spawnEvilRoomSmoke(x: number, y: number, ember: boolean): void {
    for (let i = 0; i < this.roomSmokePool.length; i += 1) {
      const p = this.roomSmokePool[i]!;
      if (!p.active) {
        p.active = true;
        p.x = x + (this.rng() - 0.5) * 44;
        p.y = y + (this.rng() - 0.5) * 18;
        p.vx = (this.rng() - 0.5) * 14;
        p.vy = -(22 + this.rng() * 18);
        p.radius = ember ? 3 + this.rng() * 2.5 : 6 + this.rng() * 5;
        p.ageMs = 0;
        p.maxAgeMs = ember ? 560 : 950;
        p.ember = ember;
        return;
      }
    }
  }

  private updateEvilRoomAmbience(delta: number): void {
    const g = this.animRoomGraphics;
    g.clear();
    const dt = delta * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(this.simTimeMs * 0.006);
    this.roomSmokeAccumMs += delta;
    const emitSmokeNow = this.roomSmokeAccumMs >= 260;
    if (emitSmokeNow) {
      this.roomSmokeAccumMs = 0;
    }

    for (let i = 0; i < this.facilities.length; i += 1) {
      const f = this.facilities[i]!;
      if (!f.intact) continue;
      const hpRatio = f.maxHp > 0 ? f.hp / f.maxHp : 1;
      const left = f.cx - f.w / 2;
      const top = f.cy - f.h / 2;

      if (f.hitFlashMs > 0) {
        f.hitFlashMs = Math.max(0, f.hitFlashMs - 16);
        g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.28);
        g.fillRect(left, top, f.w, f.h);
      }

      // 1. 閃爍指示燈（每間房右上角三盞狀態燈，依受損程度變紅閃爍）
      for (let led = 0; led < 3; led += 1) {
        const blink = Math.sin(this.simTimeMs * (0.007 + led * 0.003) + i * 1.4 + led) > 0;
        const ledX = f.cx + f.w / 2 - 42 + led * 12;
        const ledY = top + 15;
        const ledCol =
          hpRatio < 0.5
            ? EVIL_COLORS.CRIMSON_NEON
            : led === 0
              ? PALETTE_HEX.EMERALD_GREEN
              : led === 1
                ? PALETTE_HEX.GOLD_BRIGHT
                : EVIL_COLORS.PURPLE_NEON;
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
        g.fillCircle(ledX, ledY, 4);
        g.fillStyle(ledCol, blink ? 0.95 : 0.25);
        g.fillCircle(ledX, ledY, 2.5);
      }

      // 2. 六類設施專屬動態光效（動力核心脈衝／司令掃描雷達／工場熔爐火光／培養槽氣泡／兵營雷射警示／巨獸庫雙眼與導軌燈）
      if (f.data.type === 'command') {
        const scrX = f.cx - 38;
        const scrY = top + 24;
        const scrW = 76;
        const scrH = 34;
        for (let sy = scrY + 3; sy < scrY + scrH; sy += 6) {
          g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.14);
          g.fillRect(scrX, sy, scrW, 1);
        }
        const scanY = scrY + ((this.simTimeMs * 0.045 + i * 19) % scrH);
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.45);
        g.fillRect(scrX, scanY, scrW, 2);
        const angle = this.simTimeMs * 0.003;
        g.lineStyle(2, EVIL_COLORS.CRIMSON_NEON, 0.85);
        g.lineBetween(
          f.cx,
          top + 41,
          f.cx + Math.cos(angle) * 13,
          top + 41 + Math.sin(angle) * 9
        );
        // 指揮桌全息閃爍
        g.fillStyle(EVIL_COLORS.PURPLE_NEON, 0.14 + pulse * 0.2);
        g.fillTriangle(f.cx - 22, top + f.h - 28, f.cx, top + f.h - 46, f.cx + 22, top + f.h - 28);
      } else if (f.data.type === 'power') {
        g.lineStyle(2, EVIL_COLORS.PURPLE_NEON, 0.4 + pulse * 0.55);
        g.strokeCircle(f.cx, f.cy + 2, 14 + pulse * 11);
        g.fillStyle(EVIL_COLORS.MAGENTA_GLOW, 0.22 + pulse * 0.28);
        g.fillRect(f.cx - 12, top + 28, 24, f.h - 44);
      } else if (f.data.type === 'research') {
        // 培養槽上升氣泡與生物掃描線
        for (let tank = -1; tank <= 1; tank += 1) {
          const tx = f.cx + tank * 52;
          const by = top + f.h - 24 - ((this.simTimeMs * 0.03 + (tank + 2) * 17) % (f.h - 56));
          g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.55);
          g.fillCircle(tx - 5 + ((tank + 1) % 2) * 8, by, 2);
        }
        const scanH = f.h - 48;
        const scanY = top + 29 + ((this.simTimeMs * 0.032 + i * 23) % Math.max(12, scanH));
        g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.34);
        g.fillRect(f.cx - 66, scanY, 132, 2);
      } else if (f.data.type === 'factory') {
        const glowAlpha = 0.25 + pulse * 0.4;
        g.fillStyle(PALETTE_HEX.AMBER_ORANGE, glowAlpha);
        g.fillRect(f.cx - 68, f.cy + 4, 30, 32);
        // 機械臂電焊火花
        if (Math.sin(this.simTimeMs * 0.02 + i) > 0.65) {
          g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.9);
          g.fillCircle(f.cx + 30, f.cy + 14, 3.5);
        }
      } else if (f.data.type === 'security') {
        const laserSweep = Math.sin(this.simTimeMs * 0.008 + i) * 14;
        g.lineStyle(1.5, EVIL_COLORS.CRIMSON_NEON, 0.45 + pulse * 0.45);
        g.lineBetween(f.cx - 28, f.cy + laserSweep, f.cx + 28, f.cy - laserSweep);
      } else {
        // 巨獸格納庫：巨獸紅眼發光＋發射軌導引燈
        g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.55 + pulse * 0.45);
        g.fillRect(f.cx - 12, f.cy - 18, 7, 4);
        g.fillRect(f.cx + 5, f.cy - 18, 7, 4);
        const railY = top + f.h - 14 - ((this.simTimeMs * 0.05) % (f.h - 34));
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.85);
        g.fillRect(f.cx - 65, railY, 6, 4);
        g.fillRect(f.cx + 59, railY, 6, 4);
      }

      // 3. 房間受損分級視覺（與我方基地一致：輕損火花 <85%、中損冒煙 <65%、重損起火 <35%）
      if (hpRatio < 0.85) {
        // 輕損：間歇電火花
        const sparkTick = Math.sin(this.simTimeMs * 0.025 + i * 2.7);
        if (sparkTick > 0.55) {
          const sx = f.cx + Math.cos(i * 1.9 + this.simTimeMs * 0.004) * (f.w * 0.28);
          const sy = f.cy - 10 + Math.sin(i * 2.3) * 18;
          g.lineStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 0.95);
          g.lineBetween(sx - 6, sy - 4, sx + 4, sy + 5);
          g.lineBetween(sx + 5, sy - 5, sx - 4, sy + 4);
          g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.9);
          g.fillCircle(sx, sy, 2.5);
        }
      }
      if (hpRatio < 0.65) {
        // 中損：暗色裂紋＋持續冒煙
        g.lineStyle(1.5, 0x09060d, 0.85);
        g.lineBetween(f.cx - 34, top + 18, f.cx - 12, f.cy + 4);
        g.lineBetween(f.cx - 12, f.cy + 4, f.cx - 22, f.cy + 28);
        if (emitSmokeNow) {
          this.spawnEvilRoomSmoke(f.cx, f.cy - 10, false);
        }
      }
      if (hpRatio < 0.35) {
        // 重損：紅色警報閃光＋底部／結構明火＋飛濺火星
        g.fillStyle(EVIL_COLORS.CRIMSON_NEON, 0.08 + pulse * 0.14);
        g.fillRect(left + 2, top + 2, f.w - 4, f.h - 4);
        const flameH = 12 + pulse * 10;
        g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 0.78);
        g.fillTriangle(f.cx - 38, top + f.h - 6, f.cx - 28, top + f.h - 6 - flameH, f.cx - 18, top + f.h - 6);
        g.fillTriangle(f.cx + 14, top + f.h - 6, f.cx + 26, top + f.h - 6 - flameH * 1.1, f.cx + 38, top + f.h - 6);
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.85);
        g.fillTriangle(f.cx - 33, top + f.h - 6, f.cx - 28, top + f.h - 6 - flameH * 0.55, f.cx - 23, top + f.h - 6);
        if (emitSmokeNow) {
          this.spawnEvilRoomSmoke(f.cx, f.cy + 6, true);
        }
      }
    }

    // 已摧毀瓦礫暗房亦間歇飄出餘煙
    if (emitSmokeNow) {
      for (let i = 0; i < this.facilities.length; i += 1) {
        const f = this.facilities[i]!;
        if (!f.intact && (f.destroyedNow || f.data.destroyed)) {
          this.spawnEvilRoomSmoke(f.cx, f.cy + 8, false);
        }
      }
    }

    // 更新與繪製上限 18 顆嘅受損房煙霧／火星（零配置）
    for (let i = 0; i < this.roomSmokePool.length; i += 1) {
      const p = this.roomSmokePool[i]!;
      if (!p.active) continue;
      p.ageMs += delta;
      if (p.ageMs >= p.maxAgeMs) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = p.ageMs / p.maxAgeMs;
      const alpha = (1 - t) * (p.ember ? 0.9 : 0.55);
      const rad = p.ember ? p.radius * (1 - t * 0.4) : p.radius * (1 + t * 0.7);
      g.fillStyle(p.ember ? PALETTE_HEX.AMBER_ORANGE : 0x3a3246, alpha);
      g.fillCircle(p.x, p.y, rad);
    }
  }

  private updateEvilStaff(dt: number): void {
    for (let i = 0; i < this.evilStaff.length; i += 1) {
      const st = this.evilStaff[i]!;
      const allyOnFloor = this.allies.some((a) => a.hp > 0 && a.floor === st.floor);
      st.fleeing = allyOnFloor;
      st.panicTag.setVisible(st.fleeing);
      const spd = st.fleeing ? st.speed * 2.1 : st.speed;
      if (st.fleeing) {
        st.dir = 1;
      }
      st.x += st.dir * spd * dt;
      const leftBound = st.fleeing ? SHAFT_X + 40 : st.minX;
      const rightBound = st.fleeing ? WORLD_W - 44 : st.maxX;
      if (st.x < leftBound) {
        st.x = leftBound;
        st.dir = 1;
      } else if (st.x > rightBound) {
        st.x = rightBound;
        if (!st.fleeing) st.dir = -1;
      }
      st.bobPhase += dt * (st.fleeing ? 16 : 8);
      const bobY = Math.abs(Math.sin(st.bobPhase)) * (st.fleeing ? 3.5 : 1.8);
      st.visual.setPosition(st.x, st.y - bobY);
      st.visual.setScale(st.dir, 1);
      // 避免翻轉時把 ! 文字左右倒轉
      st.panicTag.setScale(st.dir, 1);
    }
  }

  private getTargetFloorForAlly(ally: AssaultAllyUnit): number {
    if (ally.isGiant) return 0; // 巨大兵器守在地表火力壓制
    const hasSurfaceEnemy = this.enemies.some((e) => e.hp > 0 && e.floor === 0);
    if (hasSurfaceEnemy) return 0;
    const hasB1Target =
      this.enemies.some((e) => e.hp > 0 && e.floor === 1) ||
      this.facilities.some((f) => f.intact && f.floor === 1);
    if (hasB1Target) return 1;
    const hasB2Target =
      this.enemies.some((e) => e.hp > 0 && e.floor === 2) ||
      this.facilities.some((f) => f.intact && f.floor === 2);
    if (hasB2Target) return 2;
    return ally.floor;
  }

  private getFloorY(floor: number): number {
    return floor === 0 ? SURFACE_Y - 8 : floor === 1 ? FLOOR1_Y - 4 : FLOOR2_Y - 4;
  }

  private updateAllies(delta: number, dt: number): void {
    for (let i = 0; i < this.allies.length; i += 1) {
      const a = this.allies[i]!;
      if (a.hp <= 0) continue;
      if (a.cooldownMs > 0) a.cooldownMs = Math.max(0, a.cooldownMs - delta);
      if (a.hitFlashMs > 0) a.hitFlashMs = Math.max(0, a.hitFlashMs - delta);

      const desiredFloor = this.getTargetFloorForAlly(a);

      // 需要換層：走向豎井並垂直下降
      if (a.floor !== desiredFloor) {
        const dxShaft = SHAFT_X - a.x;
        if (Math.abs(dxShaft) > 10) {
          a.dir = dxShaft >= 0 ? 1 : -1;
          a.x += a.dir * a.speed * dt;
        } else {
          a.x = SHAFT_X;
          const targetY = this.getFloorY(desiredFloor);
          const dy = targetY - a.y;
          const vStep = 150 * dt;
          if (Math.abs(dy) <= vStep) {
            a.y = targetY;
            a.floor = desiredFloor;
            if (desiredFloor === 1) {
              this.setLog('⚔ 我方突襲小隊經豎井強行突入敵基地 B1 層！');
            } else if (desiredFloor === 2) {
              this.setLog('⚔ 我方突襲小隊攻入敵基地最深層 B2！');
            }
          } else {
            a.y += Math.sign(dy) * vStep;
          }
        }
        (a.sprite as Phaser.GameObjects.Container).setPosition(a.x, a.y);
        continue;
      }

      // 在目標樓層搵最近目標（優先敵軍單位，其次該層完好設施；巨機地表清場後可由地表轟擊 B1 設施）
      let bestEnemy: AssaultEnemyUnit | null = null;
      let bestEnemyDist = Infinity;
      for (let ei = 0; ei < this.enemies.length; ei += 1) {
        const e = this.enemies[ei]!;
        if (e.hp <= 0 || e.floor !== a.floor) continue;
        const d = Math.abs(e.x - a.x);
        if (d < bestEnemyDist) {
          bestEnemyDist = d;
          bestEnemy = e;
        }
      }

      let bestFac: AssaultFacilityNode | null = null;
      let bestFacDist = Infinity;
      if (!bestEnemy) {
        for (let fi = 0; fi < this.facilities.length; fi += 1) {
          const f = this.facilities[fi]!;
          if (!f.intact) continue;
          if (!a.isGiant && f.floor !== a.floor) continue;
          const d = Math.abs(f.cx - a.x);
          if (d < bestFacDist) {
            bestFacDist = d;
            bestFac = f;
          }
        }
      }

      if (bestEnemy) {
        const dx = bestEnemy.x - a.x;
        a.dir = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > a.rangePx) {
          a.x += a.dir * a.speed * dt;
        } else if (a.cooldownMs <= 0) {
          a.cooldownMs = a.attackIntervalMs;
          if (a.isMelee) {
            this.damageEnemy(bestEnemy, a.atk, a.dir);
          } else {
            this.fireProjectile(
              true,
              a.x + a.dir * 18,
              a.y - (a.isGiant ? 52 : 24),
              bestEnemy.x,
              bestEnemy.y - 24,
              a.atk,
              a.isGiant ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN,
              a.isGiant ? 6 : 4,
              a.floor
            );
          }
        }
      } else if (bestFac) {
        const dx = bestFac.cx - a.x;
        a.dir = dx >= 0 ? 1 : -1;
        const stopDist = a.isGiant ? 320 : a.isMelee ? 72 : a.rangePx;
        if (Math.abs(dx) > stopDist) {
          a.x += a.dir * a.speed * dt;
        } else if (a.cooldownMs <= 0) {
          a.cooldownMs = a.attackIntervalMs;
          if (a.isMelee && !a.isGiant) {
            this.damageFacility(bestFac, Math.round(a.atk * 1.15));
          } else {
            this.fireProjectile(
              true,
              a.x + a.dir * 18,
              a.y - (a.isGiant ? 52 : 24),
              bestFac.cx,
              bestFac.cy,
              Math.round(a.atk * (a.isGiant ? 0.85 : 1.05)),
              a.isGiant ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN,
              a.isGiant ? 6 : 4,
              bestFac.floor
            );
          }
        }
      }

      const bob = Math.abs(Math.sin(this.simTimeMs * 0.012 + i)) * 2.5;
      (a.sprite as Phaser.GameObjects.Container).setPosition(a.x, a.y - bob);
    }
  }

  private updateEnemies(delta: number, dt: number): void {
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i]!;
      if (e.hp <= 0) continue;
      if (e.cooldownMs > 0) e.cooldownMs = Math.max(0, e.cooldownMs - delta);
      if (e.hitFlashMs > 0) e.hitFlashMs = Math.max(0, e.hitFlashMs - delta);

      let nearestAlly: AssaultAllyUnit | null = null;
      let nearestDist = Infinity;
      for (let ai = 0; ai < this.allies.length; ai += 1) {
        const a = this.allies[ai]!;
        if (a.hp <= 0 || a.floor !== e.floor) continue;
        const d = Math.abs(a.x - e.x);
        if (d < nearestDist) {
          nearestDist = d;
          nearestAlly = a;
        }
      }
      if (!nearestAlly) continue;

      const dx = nearestAlly.x - e.x;
      e.dir = dx >= 0 ? 1 : -1;
      if (e.speed > 0 && Math.abs(dx) > e.rangePx * 0.8) {
        e.x += e.dir * e.speed * dt;
        e.x = Phaser.Math.Clamp(e.x, SHAFT_X + 36, WORLD_W - 42);
      }
      if (Math.abs(dx) <= e.rangePx && e.cooldownMs <= 0) {
        e.cooldownMs = e.attackIntervalMs;
        this.fireProjectile(
          false,
          e.x + e.dir * 16,
          e.y - (e.kind === 'commander' ? 36 : 22),
          nearestAlly.x,
          nearestAlly.y - 24,
          e.atk,
          e.kind === 'commander' ? EVIL_COLORS.PURPLE_NEON : EVIL_COLORS.CRIMSON_NEON,
          e.kind === 'commander' ? 6 : 4,
          e.floor
        );
      }

      (e.sprite as Phaser.GameObjects.Container).setPosition(e.x, e.y);
    }
  }

  private fireProjectile(
    fromAlly: boolean,
    x: number,
    y: number,
    tx: number,
    ty: number,
    damage: number,
    color: number,
    radius: number,
    floor: number
  ): void {
    let slot: AssaultProjectile | undefined;
    for (let i = 0; i < this.projectiles.length; i += 1) {
      if (!this.projectiles[i]!.active) {
        slot = this.projectiles[i]!;
        break;
      }
    }
    if (!slot) return;
    const dx = tx - x;
    const dy = ty - y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const speed = fromAlly ? 340 : 270;
    slot.active = true;
    slot.fromAlly = fromAlly;
    slot.x = x;
    slot.y = y;
    slot.vx = (dx / len) * speed;
    slot.vy = (dy / len) * speed;
    slot.damage = damage;
    slot.color = color;
    slot.radius = radius;
    slot.lifeMs = 1900;
    slot.floor = floor;
    audioSystem.playSfx('click');
  }

  private updateProjectiles(delta: number, dt: number): void {
    for (let i = 0; i < this.projectiles.length; i += 1) {
      const p = this.projectiles[i]!;
      if (!p.active) continue;
      p.lifeMs -= delta;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.lifeMs <= 0) {
        p.active = false;
        continue;
      }

      if (p.fromAlly) {
        let hit = false;
        for (let ei = 0; ei < this.enemies.length; ei += 1) {
          const e = this.enemies[ei]!;
          if (e.hp <= 0 || e.floor !== p.floor) continue;
          if (Math.abs(p.x - e.x) < 26 && Math.abs(p.y - (e.y - 24)) < 36) {
            this.damageEnemy(e, p.damage, p.vx >= 0 ? 1 : -1);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (let fi = 0; fi < this.facilities.length; fi += 1) {
            const f = this.facilities[fi]!;
            if (!f.intact || f.floor !== p.floor) continue;
            if (Math.abs(p.x - f.cx) < f.w * 0.45 && Math.abs(p.y - f.cy) < f.h * 0.48) {
              this.damageFacility(f, p.damage);
              hit = true;
              break;
            }
          }
        }
        if (hit) p.active = false;
      } else {
        for (let ai = 0; ai < this.allies.length; ai += 1) {
          const a = this.allies[ai]!;
          if (a.hp <= 0 || a.floor !== p.floor) continue;
          const hitW = a.isGiant ? 38 : 22;
          if (Math.abs(p.x - a.x) < hitW && Math.abs(p.y - (a.y - 24)) < 40) {
            this.damageAlly(a, p.damage, p.vx >= 0 ? 1 : -1);
            p.active = false;
            break;
          }
        }
      }
    }
  }

  private damageAlly(ally: AssaultAllyUnit, rawDmg: number, knockDir: number): void {
    const dmg = Math.max(3, Math.round(rawDmg - ally.def * 0.25));
    ally.hp = Math.max(0, ally.hp - dmg);
    ally.hitFlashMs = 140;
    this.spawnPopup(ally.x, ally.y - 46, `-${dmg}`, PALETTE.CRIMSON_RED);
    this.particlePool.spawnHitSparks(
      this.worldContainer.x + ally.x * this.worldContainer.scaleX,
      this.worldContainer.y + (ally.y - 24) * this.worldContainer.scaleY,
      knockDir,
      false
    );
    if (ally.hp <= 0) {
      (ally.sprite as Phaser.GameObjects.Container).setVisible(false);
      this.setLog(`⚠ 【${ally.name}】重傷撤離戰線！`);
      this.refreshHeaderStats();
    }
  }

  private damageEnemy(enemy: AssaultEnemyUnit, rawDmg: number, knockDir: number): void {
    const dmg = Math.max(6, Math.round(rawDmg - enemy.def * 0.2));
    enemy.hp = Math.max(0, enemy.hp - dmg);
    enemy.hitFlashMs = 140;
    this.spawnPopup(enemy.x, enemy.y - 46, `${dmg}`, PALETTE.GOLD_BRIGHT);
    this.particlePool.spawnHitSparks(
      this.worldContainer.x + enemy.x * this.worldContainer.scaleX,
      this.worldContainer.y + (enemy.y - 24) * this.worldContainer.scaleY,
      knockDir,
      enemy.kind === 'commander'
    );
    if (enemy.hp <= 0) {
      (enemy.sprite as Phaser.GameObjects.Container).setVisible(false);
      this.guardsDefeated += 1;
      audioSystem.playSfx('explosion');
      this.triggerShake(enemy.kind === 'commander' ? 8 : 4);
      if (enemy.kind === 'commander') {
        this.commanderDefeated = true;
        this.setLog(`🏆 敵方司令【${enemy.name}】已被擊破！敵方主基地宣告攻陷！`);
      } else {
        this.setLog(`💥 擊破【${enemy.name}】！`);
      }
      this.refreshHeaderStats();
    }
  }

  private damageFacility(fac: AssaultFacilityNode, rawDmg: number): void {
    if (!fac.intact) return;
    const dmg = Math.max(8, Math.round(rawDmg));
    fac.hp = Math.max(0, fac.hp - dmg);
    fac.hitFlashMs = 140;
    this.spawnPopup(fac.cx, fac.cy - 24, `${dmg}`, PALETTE.GOLD_BRIGHT);
    this.particlePool.spawnHitSparks(
      this.worldContainer.x + fac.cx * this.worldContainer.scaleX,
      this.worldContainer.y + fac.cy * this.worldContainer.scaleY,
      1,
      true
    );

    if (fac.hp <= 0) {
      fac.intact = false;
      fac.destroyedNow = true;
      fac.roomContainer.setVisible(false);
      fac.rubbleOverlay.setVisible(true);
      this.destroyedFacilityIds.push(fac.data.id);
      audioSystem.playSfx('explosion');
      this.triggerShake(7);
      this.spawnPopup(
        fac.cx,
        fac.cy - 44,
        `💥 敵勢 -${fac.data.devValue}%`,
        PALETTE.GOLD_BRIGHT
      );
      this.setLog(
        `💥 成功摧毀【${fac.data.name}】！敵方發展度將永久削弱 -${fac.data.devValue}%！`
      );
      this.refreshHeaderStats();
    }
  }

  private triggerShake(intensity: number): void {
    if (!isScreenShakeEnabled()) return;
    this.shakeMs = 240;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnPopup(x: number, y: number, label: string, color: string): void {
    const slot = this.popups[this.popupCursor];
    this.popupCursor = (this.popupCursor + 1) % this.popups.length;
    if (!slot) return;
    slot.active = true;
    slot.x = x + (this.rng() - 0.5) * 18;
    slot.y = y;
    slot.vy = -34;
    slot.elapsedMs = 0;
    slot.durationMs = 820;
    slot.text.setText(label).setColor(color).setPosition(slot.x, slot.y).setAlpha(1).setVisible(true);
  }

  private updatePopups(delta: number, dt: number): void {
    for (let i = 0; i < this.popups.length; i += 1) {
      const p = this.popups[i]!;
      if (!p.active) continue;
      p.elapsedMs += delta;
      if (p.elapsedMs >= p.durationMs) {
        p.active = false;
        p.text.setVisible(false);
        continue;
      }
      p.y += p.vy * dt;
      const t = p.elapsedMs / p.durationMs;
      p.text.setPosition(p.x, p.y).setAlpha(t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45);
    }
  }

  private renderHpBarsAndProjectiles(): void {
    const fx = this.fxGraphics;
    fx.clear();
    for (let i = 0; i < this.projectiles.length; i += 1) {
      const p = this.projectiles[i]!;
      if (!p.active) continue;
      fx.fillStyle(p.color, 0.95);
      fx.fillCircle(p.x, p.y, p.radius);
      fx.fillStyle(PALETTE_HEX.PURE_WHITE, 0.9);
      fx.fillCircle(p.x, p.y, Math.max(1.5, p.radius * 0.45));
    }

    const hp = this.hpGraphics;
    hp.clear();

    const drawBar = (
      x: number,
      y: number,
      w: number,
      h: number,
      ratio: number,
      fillCol: number
    ): void => {
      hp.fillStyle(PALETTE_HEX.VOID_BLACK, 0.88);
      hp.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
      hp.fillStyle(fillCol, 1);
      hp.fillRect(x - w / 2, y, Math.max(1, Math.round(w * Phaser.Math.Clamp(ratio, 0, 1))), h);
    };

    // 敵方設施血條
    for (let i = 0; i < this.facilities.length; i += 1) {
      const f = this.facilities[i]!;
      if (!f.intact) continue;
      drawBar(f.cx, f.cy + f.h / 2 - 12, f.w - 24, 7, f.hp / Math.max(1, f.maxHp), EVIL_COLORS.CRIMSON_NEON);
    }

    // 敵方單位血條
    for (let i = 0; i < this.enemies.length; i += 1) {
      const e = this.enemies[i]!;
      if (e.hp <= 0) continue;
      const barW = e.kind === 'commander' ? 72 : 34;
      const barY = e.y - (e.kind === 'commander' ? 76 : 44);
      drawBar(
        e.x,
        barY,
        barW,
        e.kind === 'commander' ? 6 : 4,
        e.hp / Math.max(1, e.maxHp),
        e.kind === 'commander' ? EVIL_COLORS.PURPLE_NEON : EVIL_COLORS.CRIMSON_NEON
      );
    }

    // 我方單位血條
    for (let i = 0; i < this.allies.length; i += 1) {
      const a = this.allies[i]!;
      if (a.hp <= 0) continue;
      const barW = a.isGiant ? 68 : 34;
      const barY = a.y - (a.isGiant ? 104 : 52);
      drawBar(
        a.x,
        barY,
        barW,
        a.isGiant ? 6 : 4,
        a.hp / Math.max(1, a.maxHp),
        PALETTE_HEX.EMERALD_GREEN
      );
    }
  }

  private checkEndConditions(): void {
    const aliveAllies = this.allies.some((a) => a.hp > 0);
    if (!aliveAllies) {
      this.enterResultPhase(false, false);
      return;
    }

    if (this.launchData.mode === 'commander_assault') {
      if (this.commanderDefeated) {
        this.enterResultPhase(true, false);
      }
      return;
    }

    const anyIntactFacility = this.facilities.some((f) => f.intact);
    const anyAliveEnemy = this.enemies.some((e) => e.hp > 0);
    if (!anyIntactFacility && !anyAliveEnemy) {
      this.enterResultPhase(true, false);
    } else if (!anyIntactFacility && this.destroyedFacilityIds.length > 0) {
      this.enterResultPhase(true, false);
    }
  }

  private enterResultPhase(victory: boolean, retreated: boolean): void {
    if (this.phase !== 'fighting') return;
    this.phase = 'result';
    this.resultVictory = victory;
    this.resultRetreated = retreated;

    const destroyedCount = this.destroyedFacilityIds.length;
    if (victory) {
      audioSystem.playSfx('victory');
      this.resultTitleText
        .setText(
          this.launchData.mode === 'commander_assault'
            ? '🏆 敵方主基地攻陷！'
            : '🏆 敵方基地突襲大捷！'
        )
        .setColor(PALETTE.GOLD_BRIGHT);
      this.resultDetailText.setText(
        `成功重創【${this.launchData.mirrorSummary.codename}】！\n` +
          `摧毀敵方設施：${destroyedCount} 座（永久削弱敵方發展）\n` +
          `擊破敵方守衛：${this.guardsDefeated} 名\n` +
          `點擊下方按鈕帶同戰利品返回我方秘密基地。`
      );
    } else if (retreated) {
      this.resultTitleText.setText('↩ 突襲部隊撤退').setColor(PALETTE.AMBER_ORANGE);
      this.resultDetailText.setText(
        `部隊已安全撤離【${this.launchData.mirrorSummary.codename}】。\n` +
          (destroyedCount > 0
            ? `本次突襲仍成功摧毀 ${destroyedCount} 座敵方設施，敵方發展已受削弱！`
            : `尚未摧毀敵方設施，整備後可隨時再次突襲。`)
      );
    } else {
      audioSystem.playSfx('alert');
      this.resultTitleText.setText('✖ 突襲小隊受挫').setColor(PALETTE.CRIMSON_RED);
      this.resultDetailText.setText(
        `我方突襲部隊於敵方基地內全數負傷撤回。\n` +
          (destroyedCount > 0
            ? `但已摧毀 ${destroyedCount} 座敵方設施，敵方戰力有所削弱！`
            : `建議於保安室休整並強化兵力後再行反攻。`)
      );
    }

    this.resultOverlay.setVisible(true);
  }
}
