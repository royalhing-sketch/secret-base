import Phaser from 'phaser';
import {
  crossTileToWorld,
  GAME_CONSTANTS,
  PALETTE,
  PALETTE_HEX,
  TileCoord,
  worldToCrossTile,
} from '../config';
import { EVENT_POOL } from '../data/events';
import { FactionId, MERCHANDISE_RECIPES } from '../data/goods';
import { getMissionById } from '../data/missions';
import {
  ALL_ROOMS,
  RoomId,
  SurfaceFacilityId,
  TrapId,
  TurretId,
} from '../data/rooms';
import {
  getStaffCombatSpec,
  R1_HERO_UNITS,
  R1_VILLAIN_UNITS,
  STAFF_COMBAT_TIERS,
  StaffCombatTier,
  StaffInvasionBehavior,
  StaffRoleId,
} from '../data/units';
import {
  AmbientStaffRole,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  LegacyStaffRoleKey,
  R1_HEROES_SHEET_KEY,
  R1_VILLAINS_SHEET_KEY,
  resolveStaffSpriteVisual,
} from '../graphics/rosterSprites';
import { audioSystem } from '../systems/audioSystem';
import { ECONOMY_LIMITS, EconomySystem } from '../systems/economy';
import { EnemyAISystem, MissionClearScore } from '../systems/enemyAI';
import {
  FacilitySystem,
  MAX_SURFACE_FACILITIES,
  MAX_TURRETS,
} from '../systems/facilitySystem';
import {
  GiantWeaponSystem,
  MAX_DEPLOYED_GIANTS,
} from '../systems/giantWeaponSystem';
import {
  createSeededRng,
  GeologyType,
  MapSystem,
  MAX_ELEVATORS,
  StructureType,
} from '../systems/mapSystem';
import { EvilOperationType, executeEvilOperation } from '../systems/operations';
import { PersonnelSummary, PersonnelSystem } from '../systems/personnelSystem';
import { ProductionSystem, ProductionTask } from '../systems/production';
import { RESEARCH_CATALOG, ResearchSystem, ResearchTask } from '../systems/research';
import {
  MAX_TRAPS,
  MAX_UNDERGROUND_ROOMS,
  RoomInstance,
  RoomSystem,
} from '../systems/roomSystem';
import {
  exportSaveFile,
  hasSavedGame,
  loadFromLocalStorage,
  pickAndImportSaveFile,
  SaveDataV1,
  saveToLocalStorage,
} from '../systems/save';
import type { BattleFinishedPayload, BattleLaunchData } from './BattleScene';

export type BaseToolMode =
  | 'move'
  | 'dig'
  | 'corridor'
  | 'stairs'
  | 'elevator'
  | `room:${RoomId}`
  | `trap:${TrapId}`
  | 'repair'
  | 'demolish'
  | 'damage_test';

export type GameSpeedMode = 'PAUSED' | 'SLOW' | 'NORMAL' | 'FAST';

export interface HudStatePayload {
  faction: FactionId;
  missionId: number;
  missionTitle: string;
  tool: BaseToolMode;
  speedMode: GameSpeedMode;
  gameHours: number;
  funds: number;
  food: number;
  ammo: number;
  goods: number;
  dailySalary: number;
  dailyMaintenance: number;
  dailySurfaceIncome: number;
  dailyFoodConsumption: number;
  farmCount: number;
  farmBuildingCount: number;
  maxFarms: number;
  surfaceCount: number;
  maxSurface: number;
  turretCount: number;
  maxTurrets: number;
  turretPower: number;
  trapCount: number;
  maxTraps: number;
  auxPowerCount: number;
  hangarCount: number;
  giantAliveCount: number;
  giantDeployedCount: number;
  maxDeployedGiants: number;
  activeFoodRecipeName: string;
  foodShortage: boolean;
  bankrupt: boolean;
  bankruptReason: string | null;
  missionClearScore: MissionClearScore | null;
  hasSpecialDevice: boolean;
  elevatorCount: number;
  maxElevators: number;
  roomCount: number;
  maxRooms: number;
  treasuresFound: number;
  wavesCleared: number;
  hasLocalSave: boolean;
  personnel: PersonnelSummary;
  enemySummary: {
    commanderName: string;
    commanderLevel: number;
    activeMidBossLabel: string;
    defeatedMidBosses: number;
    totalMidBosses: number;
  };
  researchQueue: ResearchTask[];
  researchCompletedCount: number;
  productionQueue: ProductionTask[];
  unitTile: TileCoord;
  buildQueue: Array<{
    id: number;
    name: string;
    remainingHours: number;
    totalHours: number;
  }>;
  powerSummary: {
    hasPowerSource: boolean;
    poweredRooms: number;
    unpoweredRooms: number;
    researchActive: number;
    researchPaused: number;
    factoryActive: number;
    factoryPaused: number;
  };
  hoverTile: {
    tx: number;
    ty: number;
    geology: GeologyType;
    structure: StructureType;
    roomName: string | null;
    roomStatus: string | null;
    roomHp: string | null;
  } | null;
  lastMessage: string;
}

const ROOM_SHORT_LABEL: Record<RoomId, string> = {
  command: '司令',
  power: '動力',
  research: '研究',
  factory: '工場',
  warehouse: '倉庫',
  security: '保安',
  rest: '保養',
  medical: '保健',
  granary: '糧庫',
  interrogation: '尋問',
  aux_power: '輔動',
  hangar: '格納',
};

const ROOM_WORK_INDICATOR: Record<
  RoomId,
  { color: number; kind: 'pulse' | 'spark' | 'cross' | 'gear' }
> = {
  command: { color: PALETTE_HEX.CYBER_CYAN, kind: 'pulse' },
  power: { color: PALETTE_HEX.GOLD_BRIGHT, kind: 'spark' },
  research: { color: PALETTE_HEX.CYBER_CYAN, kind: 'pulse' },
  factory: { color: PALETTE_HEX.AMBER_ORANGE, kind: 'gear' },
  warehouse: { color: PALETTE_HEX.SILVER_MIST, kind: 'gear' },
  security: { color: PALETTE_HEX.EMERALD_GREEN, kind: 'pulse' },
  rest: { color: PALETTE_HEX.EMERALD_GREEN, kind: 'cross' },
  medical: { color: PALETTE_HEX.CRIMSON_RED, kind: 'cross' },
  granary: { color: PALETTE_HEX.GOLD_BRIGHT, kind: 'gear' },
  interrogation: { color: PALETTE_HEX.CRIMSON_RED, kind: 'spark' },
  aux_power: { color: PALETTE_HEX.GOLD_BRIGHT, kind: 'spark' },
  hangar: { color: PALETTE_HEX.ROYAL_PURPLE, kind: 'gear' },
};

/** 路線 A 統一工業像素畫風房間（全部 12/12 間房統一接入！） */
const AI_ART_ROOMS: ReadonlySet<RoomId> = new Set<RoomId>([
  'command',
  'power',
  'research',
  'hangar',
  'factory',
  'warehouse',
  'security',
  'rest',
  'medical',
  'granary',
  'interrogation',
  'aux_power',
]);

/** LIVELY BASE：地下動態人員效能上限與各房型專屬人員配置 */
const MAX_AMBIENT_STAFF = 16;

const ROOM_STAFF_ROLES: Readonly<Record<RoomId, readonly AmbientStaffRole[]>> = {
  command: ['clerk_woman', 'clerk_man'],
  power: ['engineer', 'staff-worker'],
  research: ['staff-scientist', 'clerk_woman', 'clerk_man'],
  factory: ['engineer', 'staff-worker'],
  warehouse: ['janitor', 'staff-worker', 'clerk_man'],
  security: ['soldier_man', 'soldier_woman', 'staff-guard'],
  rest: ['cook', 'clerk_woman', 'janitor'],
  medical: ['medic', 'staff-scientist'],
  granary: ['cook', 'clerk_man'],
  interrogation: ['soldier_woman', 'staff-guard'],
  aux_power: ['engineer', 'staff-worker'],
  hangar: ['engineer', 'staff-worker', 'soldier_man'],
};

function ambientRoleToStaffRoleId(role: AmbientStaffRole): StaffRoleId {
  switch (role) {
    case 'staff-worker':
      return 'worker';
    case 'staff-scientist':
      return 'researcher';
    case 'staff-guard':
      return 'guard';
    default:
      return role;
  }
}

export interface UndergroundInvaderTarget {
  id: string;
  x: number;
  ty: number;
  hp: number;
  maxHp: number;
  atk: number;
}

export interface AmbientStaffCombatSnapshot {
  roleKey: AmbientStaffRole;
  combatRoleId: StaffRoleId;
  tier: StaffCombatTier;
  behavior: StaffInvasionBehavior;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  ty: number;
  x: number;
  reaction: 'ambient' | 'flee' | 'engage';
}

interface AmbientStaffAgent {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  roleKey: AmbientStaffRole;
  combatRoleId: StaffRoleId;
  legacyRole: LegacyStaffRoleKey;
  isVarietySheet: boolean;
  useLegacyAiSheet: boolean;
  combatTier: StaffCombatTier;
  behavior: StaffInvasionBehavior;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  engageRangePx: number;
  attackCooldownMs: number;
  attackTimerMs: number;
  homeRoomId: number | null;
  ty: number;
  dir: 1 | -1;
  speed: number;
  pauseMs: number;
  emoteCooldownMs: number;
  bobPhase: number;
  baseScaleX: number;
  baseScaleY: number;
  reaction: 'ambient' | 'flee' | 'engage';
}

const SURFACE_SHORT_LABEL: Record<SurfaceFacilityId, string> = {
  dept_store: '百貨',
  farm: '農田',
  hospital: '醫院',
  broadcast: '放送',
  onsen: '溫泉',
};

const TURRET_SHORT_LABEL: Record<TurretId, string> = {
  machine_gun: '機槍',
  laser: '鐳射',
  missile: '導彈',
  drill_bomb: '鑽地',
  shield: '防護',
};

/** Segment 5 綜合戰鬥特效表影格索引（fx-combat-sheet.png, 6x 192x192） */
const FX_COMBAT_FRAME = {
  ENERGY_ORB: 0,
  MUZZLE_FLASH: 1,
  MISSILE: 2,
  STEAM_PUFF: 3,
  SCORCH_DECAL: 4,
  SPARK_BURST: 5,
} as const;

/**
 * BaseScene：完整版（T0–T13 全系統整合：含巨大兵器＋格納庫、粒子特效、4 格像素動畫、WebAudio SFX、過場橫幅與存讀檔）。
 */
export class BaseScene extends Phaser.Scene {
  private readonly mapOriginX = 0;
  private readonly mapOriginY = 0;

  private faction: FactionId = 'justice';
  private missionId = 1;

  private mapSystem!: MapSystem;
  private roomSystem!: RoomSystem;
  private facilitySystem!: FacilitySystem;
  private giantWeaponSystem!: GiantWeaponSystem;
  private economySystem!: EconomySystem;
  private personnelSystem!: PersonnelSystem;
  private researchSystem!: ResearchSystem;
  private productionSystem!: ProductionSystem;
  private enemyAISystem!: EnemyAISystem;

  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private structureSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private undergroundPropSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private geologyBlendGraphics!: Phaser.GameObjects.Graphics;
  private excavationEdgeGraphics!: Phaser.GameObjects.Graphics;
  private surfaceBgLayer!: Phaser.GameObjects.Container;
  private surfaceSkyTile: Phaser.GameObjects.TileSprite | null = null;
  private surfaceObjectLayer!: Phaser.GameObjects.Container;
  private roomVisualLayer!: Phaser.GameObjects.Container;
  private staffLayer!: Phaser.GameObjects.Container;
  private surfaceBattleLayer!: Phaser.GameObjects.Container;
  private battleHpGraphics!: Phaser.GameObjects.Graphics;
  private liveBattleActive = false;
  private liveWaveIsMidBoss = false;
  private lowHpAlertShown = false;
  private turretFireCooldowns: number[] = [];
  private turretSprites: Array<{ img: Phaser.GameObjects.Image; baseX: number } | null> = [];
  private lastShakeAtMs = 0;
  private liveEnemies: Array<{
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    name: string;
    isGiant: boolean;
    isR1Villain: boolean;
    flying: boolean;
    hp: number;
    maxHp: number;
    atk: number;
    speed: number;
    fireCooldownMs: number;
    rangePx: number;
  }> = [];
  private liveDefenders: Array<{
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    id: string;
    name: string;
    isWolverine: boolean;
    isR1Hero: boolean;
    flying: boolean;
    isMelee: boolean;
    hp: number;
    maxHp: number;
    atk: number;
    def: number;
    speed: number;
    attackCooldownMs: number;
  }> = [];
  private liveProjectiles: Array<{
    sprite: Phaser.GameObjects.Image;
    vx: number;
    vy: number;
    fromSide: 'player' | 'enemy';
    damage: number;
    explosive: boolean;
    lifeMs: number;
    kind?: 'missile' | 'orb' | 'tracer';
    smokeAccumMs?: number;
  }> = [];
  private liveJet: {
    sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
    dir: 1 | -1;
    fireCooldownMs: number;
    divingMs: number;
  } | null = null;
  private liveHeroMech: {
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    launching: boolean;
    hp: number;
    maxHp: number;
    atk: number;
    fireCooldownMs: number;
  } | null = null;
  private ambientStaff: AmbientStaffAgent[] = [];
  private undergroundInvaders: UndergroundInvaderTarget[] = [];
  private lastFarmVisualSig = -1;
  private viewingSurface = false;

  private hoverMarker!: Phaser.GameObjects.Image;
  private targetMarker!: Phaser.GameObjects.Image;
  private testUnit!: Phaser.GameObjects.Sprite;
  private wolverineShadow!: Phaser.GameObjects.Image;
  private wolverineBaseY = 0;
  private wolverineIdleMs = 0;
  private wolverinePatrolDir: 1 | -1 = 1;
  private wolverinePatrolPauseMs = 1500;
  private wolverineAnimClock = 0;
  private wolverineDustAccum = 0;

  private unitTile: TileCoord = { tx: Math.floor(GAME_CONSTANTS.MAP_WIDTH / 2) - 1, ty: 1 };
  private moveTween: Phaser.Tweens.Tween | null = null;

  private currentTool: BaseToolMode = 'dig';
  private speedMode: GameSpeedMode = 'NORMAL';
  private gameHours = 0;
  private wavesCleared = 0;
  private inBattle = false;
  private sabotageBonus = 0;
  private firedEventDays = new Set<number>();
  private hudSyncAccumMs = 0;

  private lastMessage = '';
  private lastHoverCoord: TileCoord | null = null;
  private rng!: () => number;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
  };

  private isPanning = false;
  private panStartX = 0;
  private panStartY = 0;
  private camStartX = 0;
  private camStartY = 0;

  constructor() {
    super({ key: 'BaseScene' });
  }

  public init(data?: { faction?: FactionId; missionId?: number }): void {
    this.faction = data?.faction ?? this.faction ?? 'justice';
    this.missionId = data?.missionId ?? this.missionId ?? 1;
  }

  public create(): void {
    const mission = getMissionById(this.missionId);
    this.rng = createSeededRng(mission.seed + (this.faction === 'evil' ? 777 : 0));

    this.gameHours = 0;
    this.wavesCleared = 0;
    this.inBattle = false;
    this.sabotageBonus = 0;
    this.firedEventDays.clear();
    this.speedMode = 'NORMAL';
    this.currentTool = 'dig';
    this.unitTile = { tx: Math.floor(GAME_CONSTANTS.MAP_WIDTH / 2) - 1, ty: 1 };
    this.moveTween = null;
    this.liveBattleActive = false;
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.undergroundInvaders = [];
    this.turretFireCooldowns = [];
    this.turretSprites = [];
    this.lastShakeAtMs = 0;
    this.lastHoverCoord = null;
    this.surfaceSkyTile = null;

    const opName = this.faction === 'evil' ? '通訊員・黑咲' : '通訊員・小嵐';
    this.lastMessage = `${opName}：【${mission.title}】開始！${mission.briefing}`;

    this.mapSystem = new MapSystem(
      mission.seed,
      GAME_CONSTANTS.MAP_WIDTH,
      GAME_CONSTANTS.MAP_HEIGHT
    );
    this.roomSystem = new RoomSystem();
    this.facilitySystem = new FacilitySystem();
    this.giantWeaponSystem = new GiantWeaponSystem();
    this.economySystem = new EconomySystem(
      mission.startingFunds,
      mission.startingFood
    );
    this.personnelSystem = new PersonnelSystem(this.faction);
    this.researchSystem = new ResearchSystem();
    this.productionSystem = new ProductionSystem();
    this.enemyAISystem = new EnemyAISystem(mission.id);
    this.syncPersonnelToEconomy();

    this.buildSurfaceBackdrop();
    this.buildCrossSectionMap();
    this.surfaceObjectLayer = this.add.container(0, 0);
    this.surfaceObjectLayer.setDepth(3500);
    this.rebuildSurfaceVisuals();

    this.roomVisualLayer = this.add.container(0, 0);
    this.roomVisualLayer.setDepth(4000);

    this.staffLayer = this.add.container(0, 0);
    this.staffLayer.setDepth(4600);
    this.spawnAmbientStaff();

    this.surfaceBattleLayer = this.add.container(0, 0);
    this.surfaceBattleLayer.setDepth(4900);
    this.battleHpGraphics = this.add.graphics().setDepth(9530);

    this.createMarkers();
    this.createTestUnit();
    this.setupCamera();
    this.setupInput();
    this.setupUiBridge();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.teardownUiBridge();
    });

    this.emitHudState();
    this.game.events.emit('cutscene:show', `【${mission.title}】作戰開始！`);
  }

  public update(_time: number, delta: number): void {
    const cam = this.cameras.main;
    const panSpeed = (360 / cam.zoom) * (delta / 1000);

    if (!this.inBattle) {
      if (this.cursors.left.isDown || this.wasd.a.isDown) cam.scrollX -= panSpeed;
      if (this.cursors.right.isDown || this.wasd.d.isDown) cam.scrollX += panSpeed;
      if (this.cursors.up.isDown || this.wasd.w.isDown) cam.scrollY -= panSpeed;
      if (this.cursors.down.isDown || this.wasd.s.isDown) cam.scrollY += panSpeed;
    }

    if (this.surfaceSkyTile) {
      const worldCenterX =
        this.mapOriginX + (this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH) / 2;
      const camCenterX = cam.scrollX + cam.width / 2;
      this.surfaceSkyTile.tilePositionX = -(camCenterX - worldCenterX) * 0.12;
    }

    if (
      !this.inBattle &&
      !this.economySystem.state.bankrupt &&
      !this.enemyAISystem.state.missionCleared &&
      this.speedMode !== 'PAUSED'
    ) {
      const speedMult =
        this.speedMode === 'FAST'
          ? 4
          : GAME_CONSTANTS.SPEED_MULTIPLIERS[this.speedMode];
      const deltaGameHours =
        (delta / 1000 / GAME_CONSTANTS.GAME_HOUR_SECONDS) * speedMult;
      this.advanceSimulation(deltaGameHours);
    }

    this.hudSyncAccumMs += delta;
    if (this.hudSyncAccumMs >= 250) {
      this.hudSyncAccumMs = 0;
      if (this.roomSystem.getBuildQueue().length > 0) {
        this.rebuildRoomVisuals();
      }
      this.emitHudState();
    }

    if (!this.inBattle) {
      this.updateAmbientStaff(delta);
      this.updateWolverineLife(delta);
      if (this.liveBattleActive) {
        this.updateLiveSurfaceBattle(delta);
      }
    }

    this.testUnit.setDepth(this.testUnit.y + 5000);
    if (this.wolverineShadow) {
      this.wolverineShadow.setPosition(this.testUnit.x, this.wolverineBaseY + 1);
      this.wolverineShadow.setDepth(this.testUnit.depth - 1);
    }
  }

  private spawnPixelBurst(tx: number, ty: number, key: string, count = 6): void {
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    for (let i = 0; i < count; i += 1) {
      const p = this.add.image(pos.x, pos.y - 4, key);
      p.setDepth(9600);
      const angle = (Math.PI * 2 * i) / count + (this.rng() - 0.5) * 0.5;
      const dist = 12 + this.rng() * 18;
      this.tweens.add({
        targets: p,
        x: pos.x + Math.cos(angle) * dist,
        y: pos.y - 8 + Math.sin(angle) * dist,
        alpha: 0,
        duration: 420 + this.rng() * 200,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private syncPersonnelToEconomy(): void {
    const active = this.personnelSystem.getActiveRoster();
    this.economySystem.state.staffCount = active.length;
    this.economySystem.state.dailySalary = this.personnelSystem.getDailyPayroll();
  }

  private advanceSimulation(deltaGameHours: number): void {
    if (
      deltaGameHours <= 0 ||
      this.economySystem.state.bankrupt ||
      this.enemyAISystem.state.missionCleared
    ) {
      return;
    }

    this.syncPersonnelToEconomy();
    this.gameHours += deltaGameHours;

    const completedRooms = this.roomSystem.advanceBuildQueue(
      deltaGameHours,
      this.mapSystem
    );
    if (completedRooms.length > 0) {
      const names = completedRooms.map((r) => ALL_ROOMS[r.type].name).join('、');
      this.lastMessage = `建造完成：【${names}】已投入運作！`;
      audioSystem.playSfx('build');
      this.rebuildRoomVisuals();
      this.syncAmbientStaffPopulation();
    }

    const completedResearch = this.researchSystem.advance(
      deltaGameHours,
      this.roomSystem.rooms
    );
    for (const res of completedResearch) {
      if (res.id === 'res_ammo_mg') this.personnelSystem.applyResearchBuff(3, 0, 0);
      else if (res.id === 'res_giant_armor') this.personnelSystem.applyResearchBuff(6, 4, 0);
      else if (res.id === 'res_apex_99') this.personnelSystem.applyResearchBuff(20, 15, 30);
      if (res.unlockUnitId) {
        const rec = this.personnelSystem.recruitExpandedUnit(res.unlockUnitId);
        this.syncPersonnelToEconomy();
        this.lastMessage = `🔬 研究完成：【${res.name}】— ${rec.message}`;
      } else {
        this.lastMessage = `🔬 研究完成：【${res.name}】— ${res.rewardSummary}！`;
      }
      audioSystem.playSfx('victory');
    }

    const completedProd = this.productionSystem.advance(
      deltaGameHours,
      this.roomSystem.rooms
    );
    for (const prod of completedProd) {
      if (prod.category === 'food') {
        this.economySystem.state.food = Math.min(
          ECONOMY_LIMITS.MAX_FOOD,
          this.economySystem.state.food + prod.batchOutput
        );
      } else if (prod.category === 'ammo') {
        this.economySystem.state.ammo = Math.min(
          ECONOMY_LIMITS.MAX_AMMO,
          this.economySystem.state.ammo + prod.batchOutput
        );
      } else if (prod.category === 'merchandise') {
        this.economySystem.state.goods = Math.min(
          ECONOMY_LIMITS.MAX_GOODS,
          this.economySystem.state.goods + prod.batchOutput
        );
      }
      this.personnelSystem.onFactoryProductionCompleted();
      this.lastMessage = `🏭 生產完成：【${prod.name}】+${prod.batchOutput}！`;
    }

    const econResult = this.economySystem.advance(
      deltaGameHours,
      this.gameHours,
      this.roomSystem.rooms
    );

    const farmSig =
      this.economySystem.state.farmCount * 100 +
      this.economySystem.state.farmQueue.length;
    if (farmSig !== this.lastFarmVisualSig) {
      this.rebuildSurfaceVisuals();
    }

    if (econResult.daySettled) {
      const currentDay = Math.floor(this.gameHours / 24) + 1;

      const surf = this.facilitySystem.calculateDailySurfaceIncome();
      if (surf.income > 0 && !this.economySystem.state.bankrupt) {
        this.economySystem.addFunds(surf.income);
        econResult.events.push(
          `地上設施收入 +${surf.income.toLocaleString()} 萬${surf.hasBroadcastBoost ? '（放送局廣告加成!）' : ''}。`
        );
      }

      const staffLogs = this.personnelSystem.onNewDay(
        this.economySystem.state.foodShortage,
        this.roomSystem.rooms
      );
      econResult.events.push(...staffLogs);

      const giantHeal = this.giantWeaponSystem.onNewDay(this.roomSystem.rooms);
      if (giantHeal) econResult.events.push(giantHeal);

      const evtMsg = this.tryTriggerDailyEvent(currentDay);
      if (evtMsg) econResult.events.push(evtMsg);

      this.syncPersonnelToEconomy();
    }

    if (econResult.events.length > 0) {
      const latest = econResult.events[econResult.events.length - 1];
      if (latest) this.lastMessage = latest;
    }

    if (
      econResult.daySettled ||
      econResult.bankruptTriggered ||
      completedRooms.length > 0 ||
      completedResearch.length > 0 ||
      completedProd.length > 0
    ) {
      this.emitHudState();
    }
  }

  private tryTriggerDailyEvent(day: number): string | null {
    if (this.firedEventDays.has(day)) return null;
    const eligible = EVENT_POOL.filter((e) => (e.minMission ?? 1) <= this.missionId);
    const fixed = eligible.find((e) => e.triggerDay === day);
    const randomPool = eligible.filter((e) => !e.triggerDay);
    const chosen =
      fixed ??
      (this.rng() < 0.25
        ? randomPool[Math.floor(this.rng() * randomPool.length)]
        : undefined);

    if (!chosen) return null;
    this.firedEventDays.add(day);

    if (chosen.fundsDelta) this.economySystem.addFunds(chosen.fundsDelta);
    if (chosen.foodDelta) {
      this.economySystem.state.food = Math.min(
        ECONOMY_LIMITS.MAX_FOOD,
        this.economySystem.state.food + chosen.foodDelta
      );
    }
    if (chosen.rebellionDelta) {
      this.personnelSystem.adjustAllRebellion(chosen.rebellionDelta);
    }
    if (chosen.recruitsDoctor) {
      this.personnelSystem.recruitProfessor('投靠原創教授');
    }
    if (chosen.recruitUnitId) {
      this.personnelSystem.recruitExpandedUnit(chosen.recruitUnitId);
      this.syncPersonnelToEconomy();
    }

    return `📢 事件【${chosen.title}】：${chosen.description}`;
  }

  private createSaveSnapshot(): SaveDataV1 {
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      gameHours: this.gameHours,
      wavesCleared: this.wavesCleared,
      faction: this.faction,
      missionId: this.missionId,
      map: {
        tiles: JSON.parse(JSON.stringify(this.mapSystem.tiles)),
        hasSpecialDevice: this.mapSystem.hasSpecialDevice,
        elevatorCount: this.mapSystem.elevatorCount,
        treasuresFound: this.mapSystem.treasuresFound,
      },
      rooms: JSON.parse(JSON.stringify(this.roomSystem.rooms)),
      traps: JSON.parse(JSON.stringify(this.roomSystem.traps)),
      surface: JSON.parse(JSON.stringify(this.facilitySystem.surface)),
      turrets: JSON.parse(JSON.stringify(this.facilitySystem.turrets)),
      giantWeapons: JSON.parse(JSON.stringify(this.giantWeaponSystem.units)),
      research: {
        queue: JSON.parse(JSON.stringify(this.researchSystem.queue)),
        completedIds: [...this.researchSystem.completedIds],
      },
      production: {
        queue: JSON.parse(JSON.stringify(this.productionSystem.queue)),
      },
      enemyAI: JSON.parse(JSON.stringify(this.enemyAISystem.state)),
      economy: JSON.parse(JSON.stringify(this.economySystem.state)),
      personnel: JSON.parse(JSON.stringify(this.personnelSystem.roster)),
    };
  }

  private applySaveSnapshot(data: SaveDataV1): void {
    this.faction = data.faction ?? 'justice';
    this.missionId = data.missionId ?? 1;
    this.gameHours = data.gameHours;
    this.wavesCleared = data.wavesCleared ?? 0;

    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const savedTile = data.map.tiles[ty]?.[tx];
        const currTile = this.mapSystem.tiles[ty]?.[tx];
        if (savedTile && currTile) {
          Object.assign(currTile, savedTile);
          this.refreshTileVisual(tx, ty, true);
        }
      }
    }
    this.rebuildExcavationEdgeShadows();
    this.mapSystem.hasSpecialDevice = data.map.hasSpecialDevice;
    this.mapSystem.elevatorCount = data.map.elevatorCount;
    this.mapSystem.treasuresFound = data.map.treasuresFound;

    this.roomSystem.rooms.splice(0, this.roomSystem.rooms.length, ...data.rooms);
    this.roomSystem.traps.splice(0, this.roomSystem.traps.length, ...(data.traps ?? []));
    this.roomSystem.recomputePower(this.mapSystem);
    this.rebuildRoomVisuals();
    this.syncAmbientStaffPopulation();

    this.facilitySystem.surface = data.surface ? [...data.surface] : [];
    this.facilitySystem.turrets = data.turrets ? [...data.turrets] : [];
    this.giantWeaponSystem.units = data.giantWeapons ? [...data.giantWeapons] : [];

    if (data.research) {
      this.researchSystem.queue = [...data.research.queue];
      this.researchSystem.completedIds = [...data.research.completedIds];
    }
    if (data.production) this.productionSystem.queue = [...data.production.queue];
    if (data.enemyAI) this.enemyAISystem.state = { ...data.enemyAI };

    this.economySystem.state = { ...data.economy };
    this.personnelSystem.faction = this.faction;
    this.personnelSystem.roster = [...data.personnel];
    this.syncPersonnelToEconomy();
    this.rebuildSurfaceVisuals();

    this.lastMessage = `已成功讀取存檔（第 ${this.missionId} 關 Day ${Math.floor(this.gameHours / 24) + 1}，資金 ${this.economySystem.state.funds.toLocaleString()} 萬）。`;
    audioSystem.playSfx('click');
    this.emitHudState();
  }

  private readonly onHudRequest = (): void => this.emitHudState();
  private readonly onToolSelect = (tool: BaseToolMode): void => {
    this.currentTool = tool;
    audioSystem.playSfx('click');
    this.emitHudState();
  };
  private readonly onSpeedSelect = (speed: GameSpeedMode): void => {
    this.speedMode = speed;
    audioSystem.playSfx('click');
    this.emitHudState();
  };
  private readonly onSkipDay = (): void => {
    if (this.economySystem.state.bankrupt || this.inBattle) return;
    this.advanceSimulation(24);
    this.rebuildRoomVisuals();
    this.emitHudState();
  };
  private readonly onBuildFarm = (): void => {
    const res = this.economySystem.buildFarm();
    if (res.ok) {
      audioSystem.playSfx('build');
      this.rebuildSurfaceVisuals();
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onCycleFood = (): void => {
    const res = this.economySystem.cycleFoodRecipe();
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onBuildSurface = (id: SurfaceFacilityId): void => {
    if (id === 'farm') {
      this.onBuildFarm();
      return;
    }
    const res = this.facilitySystem.buildSurface(id, this.missionId, this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
      audioSystem.playSfx('build');
      this.rebuildSurfaceVisuals();
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onDemolishSurface = (): void => {
    const res = this.facilitySystem.demolishLastSurface();
    if (res.ok) this.rebuildSurfaceVisuals();
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onBuildTurret = (id: TurretId): void => {
    const res = this.facilitySystem.buildTurret(id, this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
      audioSystem.playSfx('build');
      this.rebuildSurfaceVisuals();
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onDemolishTurret = (): void => {
    const res = this.facilitySystem.demolishLastTurret();
    if (res.ok) this.rebuildSurfaceVisuals();
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onAcquireGiant = (defId: string): void => {
    const res = this.giantWeaponSystem.acquireWeapon(
      defId,
      this.roomSystem.rooms,
      this.economySystem.state.funds
    );
    if (res.ok) {
      if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
      audioSystem.playSfx('build');
      this.game.events.emit('cutscene:show', '🤖 新型巨大兵器整備完成！');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onDrillBombHangar = (): void => {
    const hangar = this.roomSystem.rooms.find((r) => r.type === 'hangar');
    const res = this.giantWeaponSystem.strikeHangarWithDrillBomb(
      this.roomSystem,
      this.mapSystem
    );
    if (res.ok && hangar) {
      this.spawnPixelBurst(hangar.tx, hangar.ty, 'fx-boom', 12);
      audioSystem.playSfx('explosion');
      this.rebuildRoomVisuals();
      this.game.events.emit('cutscene:show', '💥 敵方鑽地彈直擊格納庫！全毀！');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onStartResearch = (projectId: string): void => {
    const res = this.researchSystem.startResearch(
      projectId,
      this.personnelSystem.getDoctorCapacity(),
      this.roomSystem.rooms,
      this.economySystem.state.funds
    );
    if (res.ok && res.fundsDelta) {
      this.economySystem.addFunds(res.fundsDelta);
      audioSystem.playSfx('click');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onEnqueueProduction = (goodsId: string): void => {
    let targetId = goodsId;
    if (goodsId === 'merch_auto') {
      const factionMerch = MERCHANDISE_RECIPES.find((m) => m.faction === this.faction);
      targetId = factionMerch?.id ?? 'merch_j_sausage';
    }
    const res = this.productionSystem.enqueueItem(
      targetId,
      this.roomSystem.rooms,
      this.economySystem.state.funds
    );
    if (res.ok && res.fundsDelta) {
      this.economySystem.addFunds(res.fundsDelta);
      audioSystem.playSfx('click');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onAssignSecurity = (): void => {
    const res = this.personnelSystem.assignHeroesToSecurity(this.roomSystem.rooms);
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onRestStaff = (): void => {
    const res = this.personnelSystem.restAndBoostMorale();
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onTransformUnits = (): void => {
    const res = this.personnelSystem.triggerTransformations();
    if (res.ok) {
      audioSystem.playSfx('special');
      this.spawnPixelBurst(this.unitTile.tx, this.unitTile.ty, 'fx-gold', 10);
      this.game.events.emit(
        'cutscene:show',
        this.faction === 'evil' ? '😈 怪人再改造完成！' : '✨ 英雄變身進化！'
      );
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onEvilOperation = (opType: EvilOperationType): void => {
    if (this.faction !== 'evil') {
      this.lastMessage = '作戰計劃只係惡方陣營專屬系統！';
      this.emitHudState();
      return;
    }
    const res = executeEvilOperation(opType, this.rng);
    if (res.ok) {
      if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
      if (res.recruitedDoctor) {
        this.personnelSystem.recruitProfessor('被拐教授');
        this.syncPersonnelToEconomy();
      }
      if (res.enemyWeakened) {
        this.sabotageBonus += 2;
        // 諜報作戰成功時，有機會招募 R1 諜報反派（綠魔／洛基）
        const espIds = ['villain_green_goblin', 'villain_loki'];
        for (const eid of espIds) {
          const rec = this.personnelSystem.recruitExpandedUnit(eid);
          if (rec.ok) {
            this.syncPersonnelToEconomy();
            res.message = `${res.message} ${rec.message}`;
            break;
          }
        }
      }
      audioSystem.playSfx('treasure');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onSwitchFaction = (faction: FactionId): void => {
    this.scene.restart({ faction, missionId: 1 });
  };
  private readonly onSelectMission = (missionId: number): void => {
    this.scene.restart({ faction: this.faction, missionId });
  };
  private readonly onStartWaveBattle = (): void => {
    if (this.inBattle || this.liveBattleActive || this.economySystem.state.bankrupt) return;
    const squad = this.personnelSystem.getSquadMembers();
    const giants = this.giantWeaponSystem.getDeployedCombatants();
    if (squad.length === 0 && giants.length === 0) {
      this.lastMessage = '目前沒有可出擊嘅健康戰鬥員或巨大兵器！';
      this.emitHudState();
      return;
    }

    const turretPower = this.facilitySystem.getTotalTurretPower();
    const wave = this.enemyAISystem.buildNextIncomingWave(turretPower);
    this.startLiveSurfaceWave(wave, squad);
  };
  private readonly onAssaultEnemyBase = (): void => {
    if (this.inBattle || this.economySystem.state.bankrupt) return;
    const squad = this.personnelSystem.getSquadMembers();
    const giants = this.giantWeaponSystem.getDeployedCombatants();
    if (squad.length === 0 && giants.length === 0) {
      this.lastMessage = '目前沒有可出擊嘅健康戰鬥員或巨大兵器！';
      this.emitHudState();
      return;
    }

    const turretPower = this.facilitySystem.getTotalTurretPower() + this.sabotageBonus;
    const assault = this.enemyAISystem.buildEnemyBaseAssault(turretPower);
    this.inBattle = true;
    this.lastMessage = assault.announcement;
    this.emitHudState();

    const launchData: BattleLaunchData = {
      squad,
      giantCombatants: giants,
      enemies: assault.enemies,
      battleTitle: assault.label,
      isBaseAssault: true,
      isMidBossDirect: false,
      activeCombo: this.personnelSystem.getActiveCombo(),
      seed: 20261299 + this.missionId * 53,
    };
    this.scene.launch('BattleScene', launchData);
  };
  private readonly onBattleFinished = (payload: BattleFinishedPayload): void => {
    this.inBattle = false;
    const casualties = payload.survivors.filter((s) => !s.survived).length;
    this.personnelSystem.applyBattleResults(payload.survivors, payload.victory);
    this.giantWeaponSystem.applyBattleResults(payload.survivors);

    if (payload.victory && payload.isBaseAssault) {
      const daysTaken = Math.floor(this.gameHours / 24) + 1;
      const score = this.enemyAISystem.recordEnemyCommanderDefeated(
        daysTaken,
        this.economySystem.state.funds,
        casualties
      );
      audioSystem.playSfx('victory');
      this.lastMessage = `🏆 過關成功！【${score.missionTitle}】評級 ${score.grade}（用時 ${score.daysTaken} 日）！`;
    } else if (payload.victory) {
      this.wavesCleared += 1;
      this.economySystem.addFunds(2000);
      audioSystem.playSfx('victory');
      const aiMsg = this.enemyAISystem.recordWaveVictory(payload.isMidBossDirect);
      this.lastMessage = `🎉 擊退敵襲（+2,000 萬，英雄升級）！${aiMsg}`;
    } else {
      audioSystem.playSfx('alert');
      this.lastMessage = '小隊撤退返基地，請派駐保安室回血或變身強化後再戰！';
    }
    this.emitHudState();
  };
  private readonly onSaveLocal = (): void => {
    const res = saveToLocalStorage(this.createSaveSnapshot());
    audioSystem.playSfx('click');
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onLoadLocal = (): void => {
    const data = loadFromLocalStorage();
    if (!data) {
      this.lastMessage = '尚未有本地存檔，請先按「存檔」。';
      this.emitHudState();
      return;
    }
    this.applySaveSnapshot(data);
  };
  private readonly onExportSave = (): void => {
    const res = exportSaveFile(this.createSaveSnapshot());
    audioSystem.playSfx('click');
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onImportSave = (): void => {
    pickAndImportSaveFile((data, err) => {
      if (data) this.applySaveSnapshot(data);
      else if (err) {
        this.lastMessage = err;
        this.emitHudState();
      }
    });
  };
  private readonly onGameRestart = (): void => {
    this.scene.restart({ faction: this.faction, missionId: this.missionId });
  };
  private readonly onNextMission = (): void => {
    const nextId = Math.min(5, this.missionId + 1);
    this.scene.restart({ faction: this.faction, missionId: nextId });
  };
  private readonly onToggleSurfaceCamera = (): void => {
    this.viewingSurface = !this.viewingSurface;
    const cam = this.cameras.main;
    const totalW = this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;
    if (this.viewingSurface) {
      cam.pan(
        this.mapOriginX + totalW / 2,
        this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 60,
        350,
        'Sine.easeInOut'
      );
    } else {
      const center = crossTileToWorld(
        this.unitTile.tx,
        this.unitTile.ty,
        this.mapOriginX,
        this.mapOriginY
      );
      cam.pan(center.x, center.y, 350, 'Sine.easeInOut');
    }
  };

  private setupUiBridge(): void {
    this.game.events.on('hud:request', this.onHudRequest);
    this.game.events.on('tool:select', this.onToolSelect);
    this.game.events.on('speed:select', this.onSpeedSelect);
    this.game.events.on('time:skipDay', this.onSkipDay);
    this.game.events.on('economy:buildFarm', this.onBuildFarm);
    this.game.events.on('economy:cycleFood', this.onCycleFood);
    this.game.events.on('facility:buildSurface', this.onBuildSurface);
    this.game.events.on('facility:demolishSurface', this.onDemolishSurface);
    this.game.events.on('facility:buildTurret', this.onBuildTurret);
    this.game.events.on('facility:demolishTurret', this.onDemolishTurret);
    this.game.events.on('giant:acquire', this.onAcquireGiant);
    this.game.events.on('giant:drillBombTest', this.onDrillBombHangar);
    this.game.events.on('research:start', this.onStartResearch);
    this.game.events.on('production:enqueue', this.onEnqueueProduction);
    this.game.events.on('personnel:assignSecurity', this.onAssignSecurity);
    this.game.events.on('personnel:rest', this.onRestStaff);
    this.game.events.on('personnel:transform', this.onTransformUnits);
    this.game.events.on('evil:operation', this.onEvilOperation);
    this.game.events.on('faction:switch', this.onSwitchFaction);
    this.game.events.on('mission:select', this.onSelectMission);
    this.game.events.on('battle:startWave', this.onStartWaveBattle);
    this.game.events.on('battle:assaultBase', this.onAssaultEnemyBase);
    this.game.events.on('battle:finished', this.onBattleFinished);
    this.game.events.on('save:local', this.onSaveLocal);
    this.game.events.on('save:loadLocal', this.onLoadLocal);
    this.game.events.on('save:export', this.onExportSave);
    this.game.events.on('save:import', this.onImportSave);
    this.game.events.on('game:restart', this.onGameRestart);
    this.game.events.on('mission:next', this.onNextMission);
    this.game.events.on('camera:toggleSurface', this.onToggleSurfaceCamera);
  }

  private teardownUiBridge(): void {
    this.game.events.off('hud:request', this.onHudRequest);
    this.game.events.off('tool:select', this.onToolSelect);
    this.game.events.off('speed:select', this.onSpeedSelect);
    this.game.events.off('time:skipDay', this.onSkipDay);
    this.game.events.off('economy:buildFarm', this.onBuildFarm);
    this.game.events.off('economy:cycleFood', this.onCycleFood);
    this.game.events.off('facility:buildSurface', this.onBuildSurface);
    this.game.events.off('facility:demolishSurface', this.onDemolishSurface);
    this.game.events.off('facility:buildTurret', this.onBuildTurret);
    this.game.events.off('facility:demolishTurret', this.onDemolishTurret);
    this.game.events.off('giant:acquire', this.onAcquireGiant);
    this.game.events.off('giant:drillBombTest', this.onDrillBombHangar);
    this.game.events.off('research:start', this.onStartResearch);
    this.game.events.off('production:enqueue', this.onEnqueueProduction);
    this.game.events.off('personnel:assignSecurity', this.onAssignSecurity);
    this.game.events.off('personnel:rest', this.onRestStaff);
    this.game.events.off('personnel:transform', this.onTransformUnits);
    this.game.events.off('evil:operation', this.onEvilOperation);
    this.game.events.off('faction:switch', this.onSwitchFaction);
    this.game.events.off('mission:select', this.onSelectMission);
    this.game.events.off('battle:startWave', this.onStartWaveBattle);
    this.game.events.off('battle:assaultBase', this.onAssaultEnemyBase);
    this.game.events.off('battle:finished', this.onBattleFinished);
    this.game.events.off('save:local', this.onSaveLocal);
    this.game.events.off('save:loadLocal', this.onLoadLocal);
    this.game.events.off('save:export', this.onExportSave);
    this.game.events.off('save:import', this.onImportSave);
    this.game.events.off('game:restart', this.onGameRestart);
    this.game.events.off('mission:next', this.onNextMission);
    this.game.events.off('camera:toggleSurface', this.onToggleSurfaceCamera);
  }

  private getGeologyTextureKey(geology: GeologyType): string {
    switch (geology) {
      case 'soft':
        return this.textures.exists('tile-art-soft-rich')
          ? 'tile-art-soft-rich'
          : this.textures.exists('tile-art-soft-dark')
            ? 'tile-art-soft-dark'
            : this.textures.exists('tile-art-soft')
              ? 'tile-art-soft'
              : 'tile-soft';
      case 'hard':
        return this.textures.exists('tile-art-hard-rich')
          ? 'tile-art-hard-rich'
          : this.textures.exists('tile-art-hard-dark')
            ? 'tile-art-hard-dark'
            : this.textures.exists('tile-art-hard')
              ? 'tile-art-hard'
              : 'tile-hard';
      case 'rock':
        return this.textures.exists('tile-art-rock-rich')
          ? 'tile-art-rock-rich'
          : this.textures.exists('tile-art-rock-dark')
            ? 'tile-art-rock-dark'
            : this.textures.exists('tile-art-rock')
              ? 'tile-art-rock'
              : 'tile-rock';
      case 'bedrock':
        return this.textures.exists('tile-art-bedrock-rich')
          ? 'tile-art-bedrock-rich'
          : this.textures.exists('tile-art-bedrock-dark')
            ? 'tile-art-bedrock-dark'
            : this.textures.exists('tile-art-bedrock')
              ? 'tile-art-bedrock'
              : 'tile-bedrock';
      case 'excavated':
        return 'tile-excavated';
    }
  }

  private resolveStructureVisual(
    structure: StructureType,
    tx: number,
    ty: number
  ): { key: string; frame?: string; flipX: boolean } {
    if (structure === 'corridor') {
      if (this.textures.exists('struct-art-corridor')) {
        const tex = this.textures.get('struct-art-corridor');
        return tex.has('clean')
          ? { key: 'struct-art-corridor', frame: 'clean', flipX: false }
          : { key: 'struct-art-corridor', flipX: false };
      }
      return { key: 'struct-corridor', flipX: false };
    }

    if (structure === 'stairs') {
      if (this.textures.exists('struct-art-stairs')) {
        const tex = this.textures.get('struct-art-stairs');
        const aboveStairs = this.mapSystem.getTile(tx, ty - 1)?.structure === 'stairs';
        const belowStairs = this.mapSystem.getTile(tx, ty + 1)?.structure === 'stairs';
        let flipX = false;
        if (aboveStairs || belowStairs) {
          flipX = ty % 2 === 1;
        } else {
          const upperLeftOpen = this.mapSystem.getTile(tx - 1, ty - 1)?.geology === 'excavated';
          const upperRightOpen = this.mapSystem.getTile(tx + 1, ty - 1)?.geology === 'excavated';
          flipX = upperLeftOpen && !upperRightOpen;
        }
        return tex.has('clean')
          ? { key: 'struct-art-stairs', frame: 'clean', flipX }
          : { key: 'struct-art-stairs', flipX };
      }
      return { key: 'struct-stairs', flipX: false };
    }

    if (structure === 'elevator') {
      if (this.textures.exists('struct-art-elevator')) {
        const tex = this.textures.get('struct-art-elevator');
        const aboveElev = this.mapSystem.getTile(tx, ty - 1)?.structure === 'elevator';
        const belowElev = this.mapSystem.getTile(tx, ty + 1)?.structure === 'elevator';
        const desiredFrame = !aboveElev && belowElev
          ? 'shaft-top'
          : aboveElev && belowElev
            ? 'shaft-mid'
            : aboveElev && !belowElev
              ? 'shaft-bot'
              : 'cabin';
        return tex.has(desiredFrame)
          ? { key: 'struct-art-elevator', frame: desiredFrame, flipX: false }
          : { key: 'struct-art-elevator', flipX: false };
      }
      return { key: 'struct-elevator', flipX: false };
    }

    return { key: `struct-${structure}`, flipX: false };
  }

  private applyStructureSpriteVisual(
    sprite: Phaser.GameObjects.Image,
    structure: StructureType,
    tx: number,
    ty: number
  ): void {
    const spec = this.resolveStructureVisual(structure, tx, ty);
    if (spec.frame !== undefined) {
      sprite.setTexture(spec.key, spec.frame);
    } else {
      sprite.setTexture(spec.key);
    }
    sprite.setFlipX(spec.flipX);
    sprite.setDisplaySize(
      GAME_CONSTANTS.CROSS_TILE_WIDTH,
      GAME_CONSTANTS.CROSS_TILE_HEIGHT
    );
  }

  private rebuildExcavationEdgeShadows(): void {
    if (!this.excavationEdgeGraphics) return;
    const g = this.excavationEdgeGraphics;
    g.clear();

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const baseOx = this.mapOriginX;
    const baseOy = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;

    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tile = this.mapSystem.getTile(tx, ty);
        if (!tile || tile.geology !== 'excavated') continue;

        const x = baseOx + tx * tw;
        const y = baseOy + ty * th;
        const topTile = this.mapSystem.getTile(tx, ty - 1);
        const bottomTile = this.mapSystem.getTile(tx, ty + 1);
        const leftTile = this.mapSystem.getTile(tx - 1, ty);
        const rightTile = this.mapSystem.getTile(tx + 1, ty);

        // 僅在「已開挖空間 ↔ 未開挖泥岩」交界畫上深暗凹槽陰影與細鋼邊，令基地從深色泥層跳出
        if (topTile && topTile.geology !== 'excavated') {
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.34);
          g.fillRect(x, y - 4, tw, 4);
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.78);
          g.fillRect(x, y - 1, tw, 2);
          g.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.32);
          g.fillRect(x, y + 1, tw, 1);
        }
        if (bottomTile && bottomTile.geology !== 'excavated') {
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.34);
          g.fillRect(x, y + th, tw, 4);
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.78);
          g.fillRect(x, y + th - 1, tw, 2);
          g.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.32);
          g.fillRect(x, y + th - 2, tw, 1);
        }
        if (leftTile && leftTile.geology !== 'excavated') {
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.34);
          g.fillRect(x - 4, y, 4, th);
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.78);
          g.fillRect(x - 1, y, 2, th);
          g.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.32);
          g.fillRect(x + 1, y, 1, th);
        }
        if (rightTile && rightTile.geology !== 'excavated') {
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.34);
          g.fillRect(x + tw, y, 4, th);
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.78);
          g.fillRect(x + tw - 1, y, 2, th);
          g.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.32);
          g.fillRect(x + tw - 2, y, 1, th);
        }
      }
    }

    this.rebuildGeologyBoundaryShading();
  }

  private hashCell(tx: number, ty: number, salt = 0): number {
    let h = (tx * 374761393 + ty * 668265263 + salt * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  private getDepthGeologyTint(tx: number, ty: number): number {
    const t = Phaser.Math.Clamp(ty / Math.max(1, this.mapSystem.height - 1), 0, 1);
    const micro = (this.hashCell(tx, ty, 3) % 13) - 6;
    const r = Phaser.Math.Clamp(Math.round(Phaser.Math.Linear(255, 148, t)) + micro, 0, 255);
    const g = Phaser.Math.Clamp(Math.round(Phaser.Math.Linear(250, 158, t)) + micro, 0, 255);
    const b = Phaser.Math.Clamp(Math.round(Phaser.Math.Linear(242, 192, t)) + micro, 0, 255);
    return (r << 16) | (g << 8) | b;
  }

  /**
   * 柔化未開挖地質層之間嘅方格接縫，並以微弱橫向地層陰影強化剖面層次（唔影響已開挖邊界辨識）
   */
  private rebuildGeologyBoundaryShading(): void {
    if (!this.geologyBlendGraphics) return;
    const g = this.geologyBlendGraphics;
    g.clear();

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const baseOx = this.mapOriginX;
    const baseOy = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;

    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tile = this.mapSystem.getTile(tx, ty);
        if (!tile || tile.geology === 'excavated') continue;

        const x = baseOx + tx * tw;
        const y = baseOy + ty * th;

        const rightTile = this.mapSystem.getTile(tx + 1, ty);
        if (rightTile && rightTile.geology !== 'excavated' && rightTile.geology !== tile.geology) {
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.16);
          g.fillRect(x + tw - 3, y, 6, th);
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.24);
          g.fillRect(x + tw - 1, y, 2, th);
        }

        const bottomTile = this.mapSystem.getTile(tx, ty + 1);
        if (bottomTile && bottomTile.geology !== 'excavated' && bottomTile.geology !== tile.geology) {
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.16);
          g.fillRect(x, y + th - 3, tw, 6);
          g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.24);
          g.fillRect(x, y + th - 1, tw, 2);
        }

        // 每 3 層喺未開挖地層加上微弱橫向地層陰影，強化沉積帶層次感
        if (ty > 1 && ty % 3 === 0) {
          const aboveTile = this.mapSystem.getTile(tx, ty - 1);
          if (aboveTile && aboveTile.geology !== 'excavated') {
            g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.1);
            g.fillRect(x, y - 2, tw, 4);
          }
        }
      }
    }
  }

  private applyTileSpriteLayout(
    sprite: Phaser.GameObjects.Image,
    geology: GeologyType,
    tx: number,
    ty: number
  ): void {
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    if (geology === 'excavated') {
      sprite.setDisplaySize(tw, th);
      sprite.setFlip(false, false);
      sprite.setAngle(0);
      sprite.clearTint();
      return;
    }

    const isRichSubTiled =
      sprite.texture.key.endsWith('-rich') && sprite.texture.has('sub-0-0');
    if (isRichSubTiled) {
      if (geology === 'rock' || geology === 'bedrock') {
        // 3×3 巨型區塊鏡像無縫平鋪（6×6 週期），消除重複感與格線
        const blockX = Math.floor(tx / 3);
        const blockY = Math.floor(ty / 3);
        const flipX = (blockX & 1) === 1;
        const flipY = (blockY & 1) === 1;
        const col = flipX ? 2 - (tx % 3) : tx % 3;
        const row = flipY ? 2 - (ty % 3) : ty % 3;
        sprite.setFrame(`sub-${col}-${row}`);
        sprite.setFlip(flipX, flipY);
      } else {
        // 軟土／硬土保留垂直方向（樹根與沉積層自然朝向），橫向跨層錯位＋鏡像無縫平鋪
        const blockY = Math.floor(ty / 3);
        const txShifted = tx + blockY * 2;
        const blockX = Math.floor(txShifted / 3);
        const flipX = (blockX & 1) === 1;
        const col = flipX ? 2 - (txShifted % 3) : txShifted % 3;
        const row = ty % 3;
        sprite.setFrame(`sub-${col}-${row}`);
        sprite.setFlip(flipX, false);
      }
    } else {
      // Fallback 舊版地質磚：決定性翻轉打破相鄰重複接縫
      const hash = (tx * 7 + ty * 13) & 3;
      sprite.setFlip((hash & 1) === 1, (hash & 2) === 2);
    }

    // 1px 微重疊消除高縮放下的地質格細縫（setFrame 後再設尺寸）
    sprite.setDisplaySize(tw + 2, th + 2);
    sprite.setAngle(0);
    sprite.setTint(this.getDepthGeologyTint(tx, ty));
  }

  /**
   * 喺未開挖泥岩格上決定性散布低密度地下裝飾（約 8% 格），置於房間／結構／單位之下；
   * 淺層偏重樹根／水晶／菇，深層偏重化石／石板／巨岩。
   */
  private syncUndergroundPropAt(tx: number, ty: number): void {
    const existing = this.undergroundPropSprites[ty]?.[tx] ?? null;
    if (existing) {
      existing.destroy();
      if (this.undergroundPropSprites[ty]) this.undergroundPropSprites[ty][tx] = null;
    }

    if (!this.textures.exists('underground-props-sheet')) return;
    if (tx <= 0 || tx >= this.mapSystem.width - 1 || ty <= 0) return;

    const tileData = this.mapSystem.getTile(tx, ty);
    if (!tileData || tileData.geology === 'excavated' || tileData.structure !== 'none') return;
    if (this.roomSystem.getRoomAt(tx, ty)) return;

    if (this.hashCell(tx, ty, 11) % 100 >= 8) return;

    let pool: readonly number[];
    if (tileData.geology === 'soft' || ty <= 7) {
      pool = [2, 2, 3, 3, 7, 1, 5];
    } else if (tileData.geology === 'bedrock' || ty >= 16) {
      pool = [4, 4, 6, 6, 0, 3, 5];
    } else {
      pool = [1, 3, 4, 0, 6, 5, 7];
    }
    const frame = pool[this.hashCell(tx, ty, 19) % pool.length]!;

    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const sizePx = 34 + (this.hashCell(tx, ty, 23) % 15);
    const jitterX = (this.hashCell(tx, ty, 37) % 19) - 9;
    const jitterY =
      frame === 2
        ? -6 - (this.hashCell(tx, ty, 53) % 6)
        : (this.hashCell(tx, ty, 53) % 17) - 8;
    const flipX = (this.hashCell(tx, ty, 71) & 1) === 1;

    const prop = this.add.image(
      pos.x + jitterX,
      pos.y + jitterY,
      'underground-props-sheet',
      frame
    );
    prop.setOrigin(0.5, 0.5);
    prop.setDisplaySize(sizePx, sizePx);
    prop.setFlipX(flipX);
    prop.setDepth(1350);
    if (frame === 3) {
      prop.setTint(this.getDepthGeologyTint(tx, Math.floor(ty * 0.5)));
      prop.setAlpha(0.94);
    } else {
      prop.setTint(this.getDepthGeologyTint(tx, ty));
      prop.setAlpha(0.88);
    }

    if (this.undergroundPropSprites[ty]) {
      this.undergroundPropSprites[ty][tx] = prop;
    }
  }

  private getSurfaceGroundY(): number {
    return this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 10;
  }

  /**
   * 地面帶背景（日景晴空＋橫向視差＋草皮／表土剖面過渡條＋地下層數標尺）
   * 保留舊版夜空背景與程式草皮條作為 fallback。
   */
  private buildSurfaceBackdrop(): void {
    this.surfaceBgLayer = this.add.container(0, 0);
    this.surfaceBgLayer.setDepth(500);

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const totalW = this.mapSystem.width * tw;
    const surfH = GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;
    const ox = this.mapOriginX;
    const oy = this.mapOriginY;

    const hasDaylightSky = this.textures.exists('bg-sky-daylight');
    const hasLegacyBg = this.textures.exists('bg-sky-mountain-city');
    const hasBgArt = hasDaylightSky || hasLegacyBg;
    if (hasDaylightSky) {
      this.surfaceSkyTile = this.add
        .tileSprite(ox, oy, totalW, surfH, 'bg-sky-daylight')
        .setOrigin(0, 0);
      this.surfaceBgLayer.add(this.surfaceSkyTile);
    } else if (hasLegacyBg) {
      const bgImg = this.add
        .image(ox, oy, 'bg-sky-mountain-city')
        .setOrigin(0, 0)
        .setDisplaySize(totalW, surfH);
      this.surfaceBgLayer.add(bgImg);
    }

    const g = this.add.graphics();
    if (!hasBgArt) {
      // 路線 A 寬闊天空空域（340px 高：預留充裕上層空域畀戰機與飛行英雄／怪獸空戰！）
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(ox, oy, totalW, 56);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(ox, oy + 56, totalW, 108);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(ox, oy + 164, totalW, surfH - 186);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.45);
      g.fillRect(ox, oy + surfH - 54, totalW, 34);

      // 沉實高空像素雲帶（動態鋪滿整個寬闊天空）
      for (let cxOff = 120, i = 0; cxOff < totalW - 140; cxOff += 290, i += 1) {
        const cx = ox + cxOff;
        const cy = oy + 62 + (i % 3) * 34;
        g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.45);
        g.fillRect(cx, cy, 96, 10);
        g.fillRect(cx + 18, cy - 8, 56, 8);
      }

      // 遠景山脈與城市建築剪影
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.78);
      for (let x = 0; x < totalW; x += 96) {
        const hillH = 26 + ((x * 7) % 28);
        g.fillRect(ox + x, oy + surfH - 18 - hillH, 80, hillH);
      }
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.5);
      for (let x = 36; x < totalW; x += 144) {
        g.fillRect(ox + x, oy + surfH - 42, 26, 24);
        g.fillRect(ox + x + 30, oy + surfH - 52, 20, 34);
      }

      // 左右山坡土堤斜坡（僅佔底部 110px，上方保留完整寬闊空域）
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillTriangle(ox, oy + surfH - 118, ox + tw * 2.4, oy + surfH - 16, ox, oy + surfH - 16);
      g.fillTriangle(
        ox + totalW,
        oy + surfH - 118,
        ox + totalW - tw * 2.4,
        oy + surfH - 16,
        ox + totalW,
        oy + surfH - 16
      );
      g.fillStyle(PALETTE_HEX.EARTH_MID, 0.8);
      g.fillTriangle(ox, oy + surfH - 102, ox + tw * 2.1, oy + surfH - 16, ox, oy + surfH - 16);
      g.fillTriangle(
        ox + totalW,
        oy + surfH - 102,
        ox + totalW - tw * 2.1,
        oy + surfH - 16,
        ox + totalW,
        oy + surfH - 16
      );
    }

    const hasGroundTile = this.textures.exists('tile-surface-ground');
    if (hasGroundTile) {
      // 地表草皮／表土剖面過渡條（1024x72 以 0.5x NEAREST 橫向平鋪，高 35px 裁去底緣 2px 雜邊；
      // 置於 depth 1500：覆蓋地質磚接縫，同時低於入口豎井結構 2000 與地上建築 3500）
      this.add
        .tileSprite(ox, oy + surfH - 16, totalW, 35, 'tile-surface-ground')
        .setOrigin(0, 0)
        .setTileScale(0.5, 0.5)
        .setDepth(1500);
      // 底緣微暗泥土過渡陰影，令深棕表土自然融入地下地質層
      const groundBlend = this.add.graphics().setDepth(1501);
      groundBlend.fillStyle(PALETTE_HEX.EARTH_DARK, 0.45);
      groundBlend.fillRect(ox, oy + surfH + 17, totalW, 3);
    } else {
      // Fallback：舊版 16px 沉實地面草皮與厚表土條
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 0.85);
      g.fillRect(ox, oy + surfH - 16, totalW, 5);
      g.fillStyle(PALETTE_HEX.EARTH_MID, 1);
      g.fillRect(ox, oy + surfH - 11, totalW, 5);
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(ox, oy + surfH - 6, totalW, 4);
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(ox, oy + surfH - 2, totalW, 2);
    }

    // 基地整體外框線
    const totalH = surfH + this.mapSystem.height * th;
    g.lineStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    g.strokeRect(ox - 1, oy - 1, totalW + 2, totalH + 2);
    this.surfaceBgLayer.add(g);

    // 地下樓層深度標尺（B1–B22，畫喺左側剛石邊界上）
    const floorLayer = this.add.container(0, 0);
    floorLayer.setDepth(3200);
    for (let ty = 1; ty < this.mapSystem.height - 1; ty += 1) {
      const pos = crossTileToWorld(0, ty, ox, oy);
      const lbl = this.add.text(pos.x, pos.y, `B${ty}`, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: PALETTE.SILVER_MIST,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 2, y: 0 },
      });
      lbl.setOrigin(0.5, 0.5);
      floorLayer.add(lbl);
    }
  }

  /**
   * 渲染地面帶設施（百貨店／農田／醫院／放送局／溫泉）＋砲台（5 種）＋未建空地裝飾
   */
  private rebuildSurfaceVisuals(): void {
    this.surfaceObjectLayer.removeAll(true);
    this.turretSprites = [];

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();

    // 組合所有地上偽裝設施（FacilitySystem.surface + EconomySystem 農田／建造中農田）
    const surfaceEntries: Array<{ type: SurfaceFacilityId; constructing: boolean }> = [];
    for (const s of this.facilitySystem.surface) {
      surfaceEntries.push({ type: s.type, constructing: false });
    }
    for (let i = 0; i < this.economySystem.state.farmCount; i += 1) {
      surfaceEntries.push({ type: 'farm', constructing: false });
    }
    for (let i = 0; i < this.economySystem.state.farmQueue.length; i += 1) {
      surfaceEntries.push({ type: 'farm', constructing: true });
    }

    this.lastFarmVisualSig =
      this.economySystem.state.farmCount * 100 +
      this.economySystem.state.farmQueue.length;

    // 寬闊地面：左右外圍樹林 + 左區 10 個地上設施位 + 中央秘密入口 + 右區 10 個砲台位
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const surfScale = 1.45;
    const leftSlotStart = centerTx - 11;
    const rightSlotStart = centerTx + 1;
    const hasDecorSheet = this.textures.exists('surf-decor-sheet');
    for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
      if (tx < leftSlotStart || tx >= rightSlotStart + MAX_TURRETS) {
        const tree = hasDecorSheet
          ? this.add
              .image(ox + (tx + 0.5) * tw, groundY + 2, 'surf-decor-sheet', tx % 3)
              .setOrigin(0.5, 1)
              .setDisplaySize(44, 56)
          : this.add
              .image(ox + (tx + 0.5) * tw, groundY, `surf-empty-${tx % 3}`)
              .setOrigin(0.5, 1)
              .setScale(surfScale);
        this.surfaceObjectLayer.add(tree);
      }
    }

    // 左區 10 個地上設施位
    for (let slot = 0; slot < MAX_SURFACE_FACILITIES; slot += 1) {
      const cx = ox + (leftSlotStart + slot) * tw + tw / 2;
      const entry = surfaceEntries[slot];
      if (entry) {
        const aiKey = `surf-art-${entry.type}`;
        const hasAi = this.textures.exists(aiKey);
        const img = hasAi
          ? this.add.image(cx, groundY + 2, aiKey).setOrigin(0.5, 1).setDisplaySize(76, 76)
          : this.add.image(cx, groundY, `surf-${entry.type}`).setOrigin(0.5, 1).setScale(surfScale);
        if (entry.constructing) {
          img.setAlpha(0.7);
        }
        const badgeText = entry.constructing
          ? `${SURFACE_SHORT_LABEL[entry.type]}*`
          : SURFACE_SHORT_LABEL[entry.type];
        const lbl = this.add
          .text(cx, groundY + 4, badgeText, {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: entry.constructing ? PALETTE.GOLD_BRIGHT : PALETTE.SILVER_MIST,
            backgroundColor: 'rgba(11, 16, 32, 0.52)',
            padding: { x: 2, y: 0 },
          })
          .setOrigin(0.5, 0)
          .setAlpha(entry.constructing ? 0.9 : 0.72)
          .setResolution(2);
        this.surfaceObjectLayer.add([img, lbl]);
      } else {
        const decor = hasDecorSheet
          ? this.add
              .image(cx, groundY + 2, 'surf-decor-sheet', slot % 3)
              .setOrigin(0.5, 1)
              .setDisplaySize(44, 56)
          : this.add.image(cx, groundY, `surf-empty-${slot % 3}`).setOrigin(0.5, 1).setScale(surfScale);
        this.surfaceObjectLayer.add(decor);
      }
    }

    // 中央基地秘密入口（tx = centerTx-1..centerTx）
    const hasAiEntrance = this.textures.exists('surf-art-entrance');
    const entrance = hasAiEntrance
      ? this.add.image(ox + centerTx * tw, groundY + 2, 'surf-art-entrance').setOrigin(0.5, 1).setDisplaySize(108, 92)
      : this.add.image(ox + centerTx * tw, groundY, 'surf-entrance').setOrigin(0.5, 1).setScale(surfScale);
    this.surfaceObjectLayer.add(entrance);

    // 右區 10 個砲台位
    for (let slot = 0; slot < MAX_TURRETS; slot += 1) {
      const cx = ox + (rightSlotStart + slot) * tw + tw / 2;
      const turret = this.facilitySystem.turrets[slot];
      if (turret) {
        const aiKey = `turret-art-${turret.type}`;
        const hasAi = this.textures.exists(aiKey);
        const img = hasAi
          ? this.add.image(cx, groundY + 2, aiKey).setOrigin(0.5, 1).setDisplaySize(76, 76)
          : this.add.image(cx, groundY, `turret-${turret.type}`).setOrigin(0.5, 1).setScale(surfScale);
        const lbl = this.add
          .text(cx, groundY + 4, TURRET_SHORT_LABEL[turret.type], {
            fontFamily: 'monospace',
            fontSize: '8px',
            color: PALETTE.CYBER_CYAN,
            backgroundColor: 'rgba(11, 16, 32, 0.52)',
            padding: { x: 2, y: 0 },
          })
          .setOrigin(0.5, 0)
          .setAlpha(0.72)
          .setResolution(2);
        this.surfaceObjectLayer.add([img, lbl]);
        this.turretSprites[slot] = { img, baseX: cx };
      } else {
        this.turretSprites[slot] = null;
        const decor = hasDecorSheet
          ? this.add
              .image(cx, groundY + 2, 'surf-decor-sheet', (slot + 1) % 3)
              .setOrigin(0.5, 1)
              .setDisplaySize(44, 56)
          : this.add.image(cx, groundY, `surf-empty-${(slot + 1) % 3}`).setOrigin(0.5, 1).setScale(surfScale);
        this.surfaceObjectLayer.add(decor);
      }
    }
  }

  private buildCrossSectionMap(): void {
    this.tileSprites = [];
    this.structureSprites = [];
    this.undergroundPropSprites = [];
    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      const spriteRow: Phaser.GameObjects.Image[] = [];
      const structRow: (Phaser.GameObjects.Image | null)[] = [];
      const propRow: (Phaser.GameObjects.Image | null)[] = [];
      this.undergroundPropSprites.push(propRow);
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tileData = this.mapSystem.getTile(tx, ty);
        const geology = tileData?.geology ?? 'bedrock';
        const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
        const sprite = this.add.image(
          pos.x,
          pos.y,
          this.getGeologyTextureKey(geology)
        );
        sprite.setOrigin(0.5, 0.5);
        this.applyTileSpriteLayout(sprite, geology, tx, ty);
        sprite.setDepth(1000 + ty);
        spriteRow.push(sprite);
        if (tileData && tileData.structure !== 'none') {
          const spec = this.resolveStructureVisual(tileData.structure, tx, ty);
          const structImg =
            spec.frame !== undefined
              ? this.add.image(pos.x, pos.y, spec.key, spec.frame)
              : this.add.image(pos.x, pos.y, spec.key);
          structImg.setOrigin(0.5, 0.5);
          structImg.setFlipX(spec.flipX);
          structImg.setDisplaySize(
            GAME_CONSTANTS.CROSS_TILE_WIDTH,
            GAME_CONSTANTS.CROSS_TILE_HEIGHT
          );
          structImg.setDepth(2000 + ty);
          structRow.push(structImg);
        } else {
          structRow.push(null);
        }
        propRow.push(null);
        this.syncUndergroundPropAt(tx, ty);
      }
      this.tileSprites.push(spriteRow);
      this.structureSprites.push(structRow);
    }

    this.geologyBlendGraphics = this.add.graphics();
    this.geologyBlendGraphics.setDepth(1200);
    this.excavationEdgeGraphics = this.add.graphics();
    this.excavationEdgeGraphics.setDepth(4050);
    this.rebuildExcavationEdgeShadows();
  }

  private refreshTileVisual(tx: number, ty: number, skipNeighborSync = false): void {
    const tileData = this.mapSystem.getTile(tx, ty);
    const sprite = this.tileSprites[ty]?.[tx];
    if (!tileData || !sprite) return;
    sprite.setTexture(this.getGeologyTextureKey(tileData.geology));
    this.applyTileSpriteLayout(sprite, tileData.geology, tx, ty);

    const existingStruct = this.structureSprites[ty]?.[tx] ?? null;
    if (tileData.structure === 'none') {
      if (existingStruct) {
        existingStruct.destroy();
        if (this.structureSprites[ty]) this.structureSprites[ty][tx] = null;
      }
    } else if (existingStruct) {
      this.applyStructureSpriteVisual(existingStruct, tileData.structure, tx, ty);
    } else {
      const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
      const spec = this.resolveStructureVisual(tileData.structure, tx, ty);
      const structImg =
        spec.frame !== undefined
          ? this.add.image(pos.x, pos.y, spec.key, spec.frame)
          : this.add.image(pos.x, pos.y, spec.key);
      structImg.setOrigin(0.5, 0.5);
      structImg.setFlipX(spec.flipX);
      structImg.setDisplaySize(
        GAME_CONSTANTS.CROSS_TILE_WIDTH,
        GAME_CONSTANTS.CROSS_TILE_HEIGHT
      );
      structImg.setDepth(2000 + ty);
      if (this.structureSprites[ty]) this.structureSprites[ty][tx] = structImg;
    }
    this.syncUndergroundPropAt(tx, ty);

    if (!skipNeighborSync) {
      // 同步上下相鄰電梯井節段與轉折樓梯朝向，並重繪開挖邊緣陰影
      for (const ny of [ty - 1, ty + 1]) {
        const neighbor = this.mapSystem.getTile(tx, ny);
        if (neighbor && (neighbor.structure === 'elevator' || neighbor.structure === 'stairs')) {
          this.refreshTileVisual(tx, ny, true);
        }
      }
      this.rebuildExcavationEdgeShadows();
    }
  }

  private rebuildRoomVisuals(): void {
    this.roomVisualLayer.removeAll(true);

    for (const trap of this.roomSystem.traps) {
      const pos = crossTileToWorld(trap.tx, trap.ty, this.mapOriginX, this.mapOriginY);
      const img = this.add.image(pos.x, pos.y, `trap-${trap.type}`);
      img.setOrigin(0.5, 0.5);
      this.roomVisualLayer.add(img);
    }

    for (const room of this.roomSystem.rooms) {
      const artKey = `room-art-${room.type}`;
      const useAiArt = AI_ART_ROOMS.has(room.type) && this.textures.exists(artKey);

      if (useAiArt) {
        const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
        const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
        const boxW = room.width * tw;
        const boxH = room.height * th;
        const centerX = this.mapOriginX + room.tx * tw + boxW / 2;
        const centerY =
          this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + room.ty * th + boxH / 2;

        // 格納庫專用：自動向上鋪設貫通至地表嘅「巨型垂直發射井」（優先使用新工業像素素材，保留程式 fallback）
        const hasArtShaft = this.textures.exists('hangar-art-launch-shaft');
        const hasFallbackShaft = this.textures.exists('hangar-launch-shaft');
        if (room.type === 'hangar' && (hasArtShaft || hasFallbackShaft)) {
          const shaftTexKey = hasArtShaft ? 'hangar-art-launch-shaft' : 'hangar-launch-shaft';
          const shaftFrame =
            hasArtShaft && this.textures.get(shaftTexKey).has('segment') ? 'segment' : undefined;
          for (let sy = 0; sy < room.ty; sy += 1) {
            const shaftY =
              this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + sy * th + th / 2;
            const shaftImg =
              shaftFrame !== undefined
                ? this.add.image(centerX, shaftY, shaftTexKey, shaftFrame)
                : this.add.image(centerX, shaftY, shaftTexKey);
            shaftImg.setOrigin(0.5, 0.5);
            shaftImg.setDisplaySize(boxW, th);
            this.roomVisualLayer.add(shaftImg);
          }
          if (room.ty > 0) {
            const shaftTotalH = room.ty * th;
            const shaftTopY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;
            const shaftOutline = this.add
              .rectangle(centerX, shaftTopY + shaftTotalH / 2, boxW + 2, shaftTotalH)
              .setOrigin(0.5, 0.5)
              .setStrokeStyle(2, PALETTE_HEX.VOID_BLACK, 0.72);
            this.roomVisualLayer.add(shaftOutline);
          }
          // 地表隱藏發射井裝甲邊框
          const hatchY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 12;
          const hatchRim = this.add
            .rectangle(centerX, hatchY, boxW + 6, 10, PALETTE_HEX.SLATE_BLUE, 1)
            .setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.9);
          this.roomVisualLayer.add(hatchRim);
        }

        // 路線 A 統一無泥邊房間圖：3×1 司令室使用裁切影格避免橫向壓扁，其餘按房間實際長方形貼滿顯示
        const useCommandWideFrame =
          room.type === 'command' &&
          room.width === 3 &&
          room.height === 1 &&
          this.textures.get(artKey).has('wide-3x1');
        const img = useCommandWideFrame
          ? this.add.image(centerX, centerY, artKey, 'wide-3x1')
          : this.add.image(centerX, centerY, artKey);
        img.setOrigin(0.5, 0.5);
        img.setDisplaySize(boxW, boxH);
        this.roomVisualLayer.add(img);

        // 深暗外框陰影＋細鋼構邊線，令房間由深沉泥層中清晰跳出並與相鄰走廊銜接
        const shadowFrame = this.add.rectangle(centerX, centerY, boxW + 2, boxH + 2);
        shadowFrame.setOrigin(0.5, 0.5);
        shadowFrame.setStrokeStyle(2, PALETTE_HEX.VOID_BLACK, 0.72);
        this.roomVisualLayer.add(shadowFrame);

        const frame = this.add.rectangle(centerX, centerY, boxW - 1, boxH - 1);
        frame.setOrigin(0.5, 0.5);
        frame.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
        this.roomVisualLayer.add(frame);
      }

      const roomTex = `room-${room.type}`;
      for (let dx = 0; dx < room.width; dx += 1) {
        for (let dy = 0; dy < room.height; dy += 1) {
          const pos = crossTileToWorld(
            room.tx + dx,
            room.ty + dy,
            this.mapOriginX,
            this.mapOriginY
          );
          if (!useAiArt) {
            const tileImg = this.add.image(pos.x, pos.y, roomTex);
            tileImg.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(tileImg);
          }

          if (room.status === 'constructing') {
            const ov = this.add.image(pos.x, pos.y, 'room-constructing');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.status === 'unpowered') {
            const ov = this.add.image(pos.x, pos.y, 'room-unpowered');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.hp < room.maxHp) {
            const ov = this.add.image(pos.x, pos.y, 'room-damaged');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          }
        }
      }

      const midPos = crossTileToWorld(
        room.tx + (room.width - 1) / 2,
        room.ty + (room.height - 1) / 2,
        this.mapOriginX,
        this.mapOriginY
      );

      let badge = ROOM_SHORT_LABEL[room.type];
      let color: string = PALETTE.SILVER_MIST;
      let isAlertState = false;
      if (room.status === 'constructing') {
        badge = `${badge} ${room.remainingBuildHours.toFixed(1)}h`;
        color = PALETTE.GOLD_BRIGHT;
        isAlertState = true;
      } else if (room.status === 'unpowered') {
        badge = `${badge}[停電]`;
        color = PALETTE.CRIMSON_RED;
        isAlertState = true;
      } else if (room.hp < room.maxHp) {
        badge = `${badge} ${room.hp}%`;
        color = PALETTE.AMBER_ORANGE;
        isAlertState = true;
      }

      // AI 圖像房間改用低調左上微徽章，不壓蓋畫面主體；異常狀態才提高對比
      const roomTopY =
        this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + room.ty * GAME_CONSTANTS.CROSS_TILE_HEIGHT;
      const roomLeftX = this.mapOriginX + room.tx * GAME_CONSTANTS.CROSS_TILE_WIDTH;
      const labelX = useAiArt && !isAlertState ? roomLeftX + 4 : midPos.x;
      const labelY = useAiArt ? roomTopY + (isAlertState ? 6 : 3) : midPos.y;
      const label = this.add
        .text(labelX, labelY, badge, {
          fontFamily: 'monospace',
          fontSize: useAiArt ? '8px' : '9px',
          color,
          backgroundColor: isAlertState ? 'rgba(11, 16, 32, 0.78)' : 'rgba(11, 16, 32, 0.45)',
          padding: { x: 2, y: 0 },
        })
        .setOrigin(useAiArt && !isAlertState ? 0 : 0.5, useAiArt && !isAlertState ? 0 : 0.5)
        .setAlpha(isAlertState ? 0.92 : useAiArt ? 0.62 : 0.85)
        .setResolution(2);
      this.roomVisualLayer.add(label);
    }
  }

  private spawnTreasureEffect(tx: number, ty: number): void {
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const icon = this.add.image(pos.x, pos.y - 6, 'icon-treasure');
    icon.setDepth(9500);
    this.spawnPixelBurst(tx, ty, 'fx-gold', 8);
    audioSystem.playSfx('treasure');
    this.tweens.add({
      targets: icon,
      y: pos.y - 34,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => icon.destroy(),
    });
  }

  private createMarkers(): void {
    this.hoverMarker = this.add.image(0, 0, 'tile-hover');
    this.hoverMarker.setOrigin(0.5, 0.5);
    this.hoverMarker.setVisible(false);
    this.hoverMarker.setDepth(9000);

    this.targetMarker = this.add.image(0, 0, 'tile-target');
    this.targetMarker.setOrigin(0.5, 0.5);
    this.targetMarker.setVisible(false);
    this.targetMarker.setDepth(8999);
  }

  private spawnAmbientStaff(): void {
    this.staffLayer.removeAll(true);
    this.ambientStaff = [];

    const starterRoles: readonly AmbientStaffRole[] = [
      'clerk_woman',
      'staff-scientist',
      'engineer',
      'soldier_man',
      'cook',
      'janitor',
      'staff-guard',
    ];
    const floors = [1, 1, 2, 2, 1, 2, 1];
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const cols = [
      centerTx - 2,
      centerTx + 1,
      centerTx - 2,
      centerTx + 1,
      centerTx - 1,
      centerTx,
      centerTx + 1,
    ];
    for (let i = 0; i < floors.length; i += 1) {
      const ty = floors[i]!;
      const desiredTx = cols[i]!;
      const tx = this.mapSystem.canWalkOn(desiredTx, ty) ? desiredTx : centerTx;
      const role = starterRoles[i % starterRoles.length]!;
      this.addAmbientStaffMember(tx, ty, role, i, null);
    }

    this.syncAmbientStaffPopulation();
  }

  private addAmbientStaffMember(
    tx: number,
    ty: number,
    roleKey: AmbientStaffRole,
    seedIdx: number,
    homeRoomId: number | null = null
  ): void {
    if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) return;

    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    const x = pos.x + (seedIdx % 2 === 0 ? -12 : 12);

    const visual = resolveStaffSpriteVisual(this.textures, roleKey);
    const combatRoleId = ambientRoleToStaffRoleId(roleKey);
    const combatSpec = getStaffCombatSpec(combatRoleId);

    const shadow = this.add
      .image(x, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(0.9);
    const spr =
      visual.isVarietySheet || visual.useLegacyAiSheet
        ? this.add
            .sprite(x, floorY, visual.textureKey, visual.frame)
            .setOrigin(0.5, 1)
            .setDisplaySize(46, 46)
        : this.add
            .sprite(x, floorY, visual.textureKey, visual.frame)
            .setOrigin(0.5, 1)
            .setScale(1.35);

    if (!visual.isVarietySheet) {
      const walkKey = visual.useLegacyAiSheet
        ? `${visual.legacyRole}-ai-walk`
        : `${visual.legacyRole}-walk`;
      if (this.anims.exists(walkKey)) {
        spr.play(walkKey);
      }
    }
    this.staffLayer.add([shadow, spr]);

    const speedJitter = (seedIdx % 3) * 4 - 2;
    this.ambientStaff.push({
      sprite: spr,
      shadow,
      roleKey,
      combatRoleId,
      legacyRole: visual.legacyRole,
      isVarietySheet: visual.isVarietySheet,
      useLegacyAiSheet: visual.useLegacyAiSheet,
      combatTier: combatSpec.tier,
      behavior: combatSpec.behavior,
      hp: combatSpec.maxHp,
      maxHp: combatSpec.maxHp,
      atk: combatSpec.atk,
      def: combatSpec.def,
      engageRangePx: combatSpec.engageRangePx,
      attackCooldownMs: combatSpec.attackCooldownMs,
      attackTimerMs: 0,
      homeRoomId,
      ty,
      dir: seedIdx % 2 === 0 ? 1 : -1,
      speed: Math.max(22, combatSpec.moveSpeed + speedJitter),
      pauseMs: (seedIdx % 4) * 400,
      emoteCooldownMs: 4200 + (seedIdx % 5) * 1200,
      bobPhase: seedIdx * 1.37,
      baseScaleX: spr.scaleX,
      baseScaleY: spr.scaleY,
      reaction: 'ambient',
    });
  }

  /**
   * 隨基地擴建動態增加各房型專屬人手（效能安全上限 MAX_AMBIENT_STAFF），
   * 研究室=研究員/事務員、保健室=醫護、工場=技師/作業員、糧庫/保養=廚師/事務員、保安=士兵/警衛、司令=事務員。
   */
  private syncAmbientStaffPopulation(): void {
    const targetCount = Math.min(MAX_AMBIENT_STAFF, 7 + this.roomSystem.rooms.length);
    if (this.ambientStaff.length >= targetCount) return;

    // 第一輪：確保每間已建成房間至少有 1 名對應職種人員
    for (const room of this.roomSystem.rooms) {
      if (this.ambientStaff.length >= targetCount) break;
      if (room.status === 'constructing') continue;
      const alreadyAssigned = this.ambientStaff.some((a) => a.homeRoomId === room.id);
      if (alreadyAssigned) continue;
      if (!this.mapSystem.canWalkOn(room.tx, room.ty)) continue;

      const pool = ROOM_STAFF_ROLES[room.type];
      const role = pool[(room.id + this.ambientStaff.length) % pool.length]!;
      const spawnTx =
        room.width > 1 && this.mapSystem.canWalkOn(room.tx + 1, room.ty)
          ? room.tx + (room.id % room.width)
          : room.tx;
      this.addAmbientStaffMember(spawnTx, room.ty, role, this.ambientStaff.length, room.id);
    }

    // 第二輪：若仍有空間，為關鍵房間補第 2 名互補人員（例如研究室補文書員、保安室補女兵/警衛）
    for (const room of this.roomSystem.rooms) {
      if (this.ambientStaff.length >= targetCount) break;
      if (room.status === 'constructing') continue;
      const roomStaffCount = this.ambientStaff.filter((a) => a.homeRoomId === room.id).length;
      if (roomStaffCount >= 2) continue;
      if (!this.mapSystem.canWalkOn(room.tx, room.ty)) continue;

      const pool = ROOM_STAFF_ROLES[room.type];
      const role = pool[(room.id + roomStaffCount) % pool.length]!;
      this.addAmbientStaffMember(room.tx, room.ty, role, this.ambientStaff.length, room.id);
    }
  }

  /**
   * 地下入侵戰鬥掛鉤：註冊當前地底入侵者列表，文職自動撤離、警衛／士兵於走廊主動迎擊。
   */
  public setUndergroundInvaders(invaders: UndergroundInvaderTarget[]): void {
    this.undergroundInvaders = invaders;
  }

  public clearUndergroundInvaders(): void {
    this.undergroundInvaders = [];
    for (const agent of this.ambientStaff) {
      agent.reaction = 'ambient';
      agent.sprite.setAngle(0);
    }
  }

  public getAmbientStaffCombatSnapshot(): AmbientStaffCombatSnapshot[] {
    return this.ambientStaff.map((a) => ({
      roleKey: a.roleKey,
      combatRoleId: a.combatRoleId,
      tier: a.combatTier,
      behavior: a.behavior,
      hp: a.hp,
      maxHp: a.maxHp,
      atk: a.atk,
      def: a.def,
      ty: a.ty,
      x: a.sprite.x,
      reaction: a.reaction,
    }));
  }

  private spawnStaffEmote(x: number, y: number, roomType: RoomId): void {
    const spec = ROOM_WORK_INDICATOR[roomType];
    const g = this.add.graphics({ x, y: y - 42 }).setDepth(9200);
    // 10x10 像素風狀態微標（無系統 Emoji，嚴格使用 16 色色板）
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.85);
    g.fillRect(-5, -5, 10, 10);
    g.lineStyle(1, PALETTE_HEX.SLATE_BLUE, 0.9);
    g.strokeRect(-5, -5, 10, 10);
    g.fillStyle(spec.color, 1);
    if (spec.kind === 'cross') {
      g.fillRect(-1, -3, 2, 6);
      g.fillRect(-3, -1, 6, 2);
    } else if (spec.kind === 'spark') {
      g.fillRect(0, -3, 2, 3);
      g.fillRect(-2, -1, 4, 2);
      g.fillRect(-2, 1, 2, 2);
    } else if (spec.kind === 'pulse') {
      g.fillRect(-3, 1, 2, 2);
      g.fillRect(-1, -1, 2, 4);
      g.fillRect(1, -3, 2, 6);
    } else {
      g.fillRect(-2, -2, 4, 4);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.9);
      g.fillRect(-1, -1, 2, 2);
    }

    this.tweens.add({
      targets: g,
      y: y - 56,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private spawnStaffStatusIcon(x: number, y: number, kind: 'flee' | 'engage' | 'chat'): void {
    const g = this.add.graphics({ x, y: y - 44 }).setDepth(9210);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.88);
    g.fillRect(-5, -5, 10, 9);
    g.fillRect(-1, 4, 2, 2);
    const borderColor =
      kind === 'engage'
        ? PALETTE_HEX.CRIMSON_RED
        : kind === 'flee'
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.CYBER_CYAN;
    g.lineStyle(1, borderColor, 0.95);
    g.strokeRect(-5, -5, 10, 9);

    if (kind === 'flee') {
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(-1, -3, 2, 4);
      g.fillRect(-1, 2, 2, 1);
    } else if (kind === 'engage') {
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(-3, -1, 6, 1);
      g.fillRect(-1, -3, 1, 5);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(-1, -1, 2, 2);
    } else {
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(-3, -1, 1, 1);
      g.fillRect(0, -1, 1, 1);
      g.fillRect(3, -1, 1, 1);
    }

    this.tweens.add({
      targets: g,
      y: y - 58,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => g.destroy(),
    });
  }

  private applyStaffWalkVisual(agent: AmbientStaffAgent, floorY: number, speedScale: number): void {
    if (agent.isVarietySheet) {
      const hop = Math.abs(Math.sin(this.time.now * 0.011 * speedScale + agent.bobPhase)) * 2.4;
      agent.sprite.y = floorY - hop;
      agent.sprite.setScale(agent.baseScaleX, agent.baseScaleY);
      agent.sprite.setAngle(agent.dir * 2.5);
    } else {
      const walkAnim = agent.useLegacyAiSheet
        ? `${agent.legacyRole}-ai-walk`
        : `${agent.legacyRole}-walk`;
      if (agent.sprite.anims.currentAnim?.key !== walkAnim && this.anims.exists(walkAnim)) {
        agent.sprite.play(walkAnim);
      }
      agent.sprite.y = floorY;
      agent.sprite.setAngle(0);
    }
    agent.shadow.setPosition(agent.sprite.x, floorY + 1);
  }

  private applyStaffIdleVisual(agent: AmbientStaffAgent, floorY: number): void {
    agent.sprite.setAngle(0);
    if (agent.isVarietySheet) {
      const wave = Math.sin(this.time.now * 0.0038 + agent.bobPhase);
      const bobY = wave > 0.35 ? -1 : 0;
      const breathe = wave * 0.025;
      agent.sprite.y = floorY + bobY;
      agent.sprite.setScale(
        agent.baseScaleX * (1 - breathe * 0.5),
        agent.baseScaleY * (1 + breathe)
      );
    } else if (agent.useLegacyAiSheet) {
      const workAnim = `${agent.legacyRole}-ai-work`;
      if (agent.sprite.anims.currentAnim?.key !== workAnim && this.anims.exists(workAnim)) {
        agent.sprite.play(workAnim);
      }
      agent.sprite.y = floorY;
    } else {
      if (agent.sprite.anims.isPlaying) {
        agent.sprite.stop();
        agent.sprite.setTexture(`${agent.legacyRole}-0`);
      }
      const bob = Math.sin(this.time.now * 0.012 + agent.bobPhase) > 0.5 ? -1 : 0;
      agent.sprite.y = floorY + bob;
    }
    agent.shadow.setPosition(agent.sprite.x, floorY + 1);
  }

  /**
   * 執行地底入侵／地面警報下嘅人員反應（文職撤離、警衛／士兵迎擊）。
   * 回傳 true 代表此幀已由戰鬥／撤離邏輯接管。
   */
  private updateStaffInvasionReaction(
    agent: AmbientStaffAgent,
    delta: number,
    dt: number,
    floorY: number,
    tw: number
  ): boolean {
    agent.attackTimerMs = Math.max(0, agent.attackTimerMs - delta);

    // 1. 地底走廊入侵者掛鉤（若已有入侵者於同樓層）
    if (this.undergroundInvaders.length > 0) {
      let nearest: UndergroundInvaderTarget | null = null;
      let nearestDist = Infinity;
      for (const inv of this.undergroundInvaders) {
        if (inv.hp <= 0 || inv.ty !== agent.ty) continue;
        const d = Math.abs(inv.x - agent.sprite.x);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = inv;
        }
      }

      if (nearest && nearestDist <= 260) {
        if (agent.behavior === 'flee') {
          agent.reaction = 'flee';
          const awayDir: 1 | -1 = nearest.x >= agent.sprite.x ? -1 : 1;
          agent.dir = awayDir;
          const fleeSpeed = agent.speed * STAFF_COMBAT_TIERS[agent.combatTier].fleeSpeedMultiplier;
          const nextX = agent.sprite.x + awayDir * fleeSpeed * dt;
          const nextTx = Math.floor((nextX + awayDir * 14 - this.mapOriginX) / tw);
          if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
            agent.sprite.x = nextX;
            agent.sprite.setFlipX(awayDir < 0);
            this.applyStaffWalkVisual(agent, floorY, 1.45);
          } else {
            this.applyStaffIdleVisual(agent, floorY);
          }
          if (agent.emoteCooldownMs <= 0) {
            this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'flee');
            agent.emoteCooldownMs = 4500 + this.rng() * 2500;
          }
          return true;
        }

        // 士兵／警衛於走廊主動迎擊入侵者
        agent.reaction = 'engage';
        const faceDir: 1 | -1 = nearest.x >= agent.sprite.x ? 1 : -1;
        agent.dir = faceDir;
        agent.sprite.setFlipX(faceDir < 0);
        if (nearestDist > agent.engageRangePx) {
          const nextX = agent.sprite.x + faceDir * agent.speed * 1.25 * dt;
          const nextTx = Math.floor((nextX + faceDir * 14 - this.mapOriginX) / tw);
          if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
            agent.sprite.x = nextX;
            this.applyStaffWalkVisual(agent, floorY, 1.25);
          } else {
            this.applyStaffIdleVisual(agent, floorY);
          }
        } else {
          this.applyStaffIdleVisual(agent, floorY);
          if (agent.attackTimerMs <= 0) {
            agent.attackTimerMs = agent.attackCooldownMs;
            nearest.hp = Math.max(0, nearest.hp - agent.atk);
            this.spawnMuzzleFlash(agent.sprite.x + faceDir * 14, floorY - 24, faceDir, 0.14);
            this.spawnSparkBurst(nearest.x, floorY - 22, false);
            this.game.events.emit('underground:staffEngage', {
              roleKey: agent.roleKey,
              tier: agent.combatTier,
              targetId: nearest.id,
              damage: agent.atk,
            });
            if (agent.emoteCooldownMs <= 0) {
              this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'engage');
              agent.emoteCooldownMs = 5000 + this.rng() * 2500;
            }
          }
        }
        return true;
      }
    }

    // 2. 地面受襲警報反應（不影響地面即時戰邏輯）：上層文職避開入口豎井、警衛向入口警戒
    if (this.liveBattleActive && agent.ty <= 2) {
      const entranceX = this.mapOriginX + Math.floor(this.mapSystem.width / 2) * tw;
      const distToShaft = Math.abs(agent.sprite.x - entranceX);
      if (agent.behavior === 'flee' && distToShaft < 150) {
        agent.reaction = 'flee';
        const awayDir: 1 | -1 = agent.sprite.x >= entranceX ? 1 : -1;
        agent.dir = awayDir;
        const fleeSpeed = agent.speed * STAFF_COMBAT_TIERS.civilian.fleeSpeedMultiplier;
        const nextX = agent.sprite.x + awayDir * fleeSpeed * dt;
        const nextTx = Math.floor((nextX + awayDir * 14 - this.mapOriginX) / tw);
        if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
          agent.sprite.x = nextX;
          agent.sprite.setFlipX(awayDir < 0);
          this.applyStaffWalkVisual(agent, floorY, 1.35);
          if (agent.emoteCooldownMs <= 0) {
            this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'flee');
            agent.emoteCooldownMs = 6500 + this.rng() * 3500;
          }
          return true;
        }
      } else if (agent.behavior === 'engage' && distToShaft > 48 && distToShaft < 260) {
        agent.reaction = 'engage';
        const toShaftDir: 1 | -1 = entranceX >= agent.sprite.x ? 1 : -1;
        agent.dir = toShaftDir;
        const nextX = agent.sprite.x + toShaftDir * agent.speed * 1.2 * dt;
        const nextTx = Math.floor((nextX + toShaftDir * 14 - this.mapOriginX) / tw);
        if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
          agent.sprite.x = nextX;
          agent.sprite.setFlipX(toShaftDir < 0);
          this.applyStaffWalkVisual(agent, floorY, 1.2);
          if (agent.emoteCooldownMs <= 0) {
            this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'engage');
            agent.emoteCooldownMs = 7000 + this.rng() * 3500;
          }
          return true;
        }
      }
    }

    agent.reaction = 'ambient';
    return false;
  }

  private updateAmbientStaff(delta: number): void {
    const dt = delta / 1000;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    for (const agent of this.ambientStaff) {
      if (!agent.sprite.visible) continue;
      agent.emoteCooldownMs = Math.max(0, agent.emoteCooldownMs - delta);

      const floorY =
        crossTileToWorld(12, agent.ty, this.mapOriginX, this.mapOriginY).y +
        GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 -
        5;

      if (this.updateStaffInvasionReaction(agent, delta, dt, floorY, tw)) {
        continue;
      }

      if (agent.pauseMs > 0) {
        agent.pauseMs -= delta;
        this.applyStaffIdleVisual(agent, floorY);
        continue;
      }

      const nextX = agent.sprite.x + agent.dir * agent.speed * dt;
      const lookAheadX = nextX + agent.dir * 14;
      const nextTx = Math.floor((lookAheadX - this.mapOriginX) / tw);
      const currTx = Math.floor((agent.sprite.x - this.mapOriginX) / tw);

      if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
        agent.sprite.x = nextX;
        agent.sprite.setFlipX(agent.dir < 0);
        this.applyStaffWalkVisual(agent, floorY, 1);

        // 經過樓梯或電梯時有機會轉樓層
        const currTile = this.mapSystem.getTile(currTx, agent.ty);
        if (
          currTile &&
          (currTile.structure === 'stairs' || currTile.structure === 'elevator') &&
          this.rng() < 0.008
        ) {
          const tryDir = this.rng() < 0.5 ? -1 : 1;
          const targetTy = agent.ty + tryDir;
          if (this.mapSystem.canWalkOn(currTx, targetTy)) {
            agent.ty = targetTy;
            const newPos = crossTileToWorld(currTx, targetTy, this.mapOriginX, this.mapOriginY);
            const newFloorY = newPos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
            agent.sprite.setPosition(newPos.x, newFloorY);
            agent.shadow.setPosition(newPos.x, newFloorY + 1);
            agent.pauseMs = 350;
            continue;
          }
        }

        // 喺房間或走廊偶爾停低做嘢＋節制彈出像素狀態圖示
        if (this.rng() < 0.0055) {
          agent.pauseMs = 1200 + this.rng() * 1600;
          const room = this.roomSystem.getRoomAt(currTx, agent.ty);
          if (agent.emoteCooldownMs <= 0) {
            if (room) {
              this.spawnStaffEmote(agent.sprite.x, floorY, room.type);
              agent.emoteCooldownMs = 6000 + this.rng() * 4500;
            } else if (this.rng() < 0.35) {
              this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'chat');
              agent.emoteCooldownMs = 7500 + this.rng() * 4500;
            }
          }
        }
      } else {
        agent.dir = agent.dir === 1 ? -1 : 1;
        agent.sprite.setFlipX(agent.dir < 0);
        agent.pauseMs = 550 + this.rng() * 850;
      }
    }
  }

  private createTestUnit(): void {
    const startPos = crossTileToWorld(
      this.unitTile.tx,
      this.unitTile.ty,
      this.mapOriginX,
      this.mapOriginY
    );
    const useWolvSheet = this.textures.exists('wolverine-sheet');
    const useWolv = useWolvSheet || this.textures.exists('sprite-wolverine-art');
    const floorY = startPos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    this.wolverineBaseY = floorY;
    this.wolverineIdleMs = 0;

    this.wolverineShadow = this.add
      .image(startPos.x, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(1.15);

    this.testUnit = this.add.sprite(
      startPos.x,
      floorY,
      useWolvSheet ? 'wolverine-sheet' : useWolv ? 'sprite-wolverine-art' : 'unit-test-0'
    );
    this.testUnit.setOrigin(0.5, 1);
    this.testUnit.setDepth(this.testUnit.y + 5000);
    if (useWolv) {
      this.testUnit.setDisplaySize(50, 50);
      if (useWolvSheet) this.testUnit.play('wolv-idle');
    } else {
      this.testUnit.play('unit-idle');
    }
  }

  /**
   * 金剛狼生動動態：4 格動作表（待機呼吸、奔跑跨步、進攻揮爪、交叉爪防守）＋腳塵與巡邏
   */
  private updateWolverineLife(delta: number): void {
    const hasSheet = this.textures.exists('wolverine-sheet');
    if (!this.testUnit || (!hasSheet && !this.textures.exists('sprite-wolverine-art'))) return;
    this.wolverineAnimClock += delta / 1000;
    const baseScale = 50 / 64;
    const curAnim = this.testUnit.anims.currentAnim?.key;
    const playingAction =
      this.testUnit.anims.isPlaying && (curAnim === 'wolv-attack' || curAnim === 'wolv-guard');

    if (this.moveTween && this.moveTween.isPlaying()) {
      if (hasSheet && curAnim !== 'wolv-run') this.testUnit.play('wolv-run');
      const hop = Math.abs(Math.sin(this.wolverineAnimClock * 16)) * 3.5;
      this.testUnit.setScale(baseScale, baseScale);
      this.testUnit.setAngle(this.testUnit.flipX ? -4 : 4);
      this.testUnit.y = this.wolverineBaseY - hop;
      this.wolverineDustAccum += delta;
      if (this.wolverineDustAccum >= 160) {
        this.wolverineDustAccum = 0;
        this.spawnWolverineDust(this.testUnit.x, this.wolverineBaseY);
      }
      return;
    }

    this.testUnit.setAngle(0);
    if (playingAction) {
      this.testUnit.setScale(baseScale, baseScale);
      this.testUnit.y = this.wolverineBaseY;
      return;
    }

    this.wolverineIdleMs += delta;

    if (this.wolverineIdleMs > 4500) {
      if (this.wolverinePatrolPauseMs > 0) {
        this.wolverinePatrolPauseMs -= delta;
        if (hasSheet && curAnim !== 'wolv-idle') this.testUnit.play('wolv-idle');
        const breathe = Math.sin(this.wolverineAnimClock * 4.2) * 0.035;
        this.testUnit.setScale(baseScale * (1 - breathe * 0.6), baseScale * (1 + breathe));
        this.testUnit.y = this.wolverineBaseY;
      } else {
        const dt = delta / 1000;
        const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
        const nextX = this.testUnit.x + this.wolverinePatrolDir * 46 * dt;
        const lookAheadTx = Math.floor((nextX + this.wolverinePatrolDir * 18 - this.mapOriginX) / tw);
        if (this.mapSystem.canWalkOn(lookAheadTx, this.unitTile.ty)) {
          if (hasSheet && curAnim !== 'wolv-run') this.testUnit.play('wolv-run');
          this.testUnit.x = nextX;
          this.testUnit.setFlipX(this.wolverinePatrolDir < 0);
          const hop = Math.abs(Math.sin(this.wolverineAnimClock * 13)) * 2.5;
          this.testUnit.y = this.wolverineBaseY - hop;
          this.testUnit.setScale(baseScale, baseScale);
          this.unitTile.tx = Math.floor((nextX - this.mapOriginX) / tw);
          if (this.rng() < 0.006) {
            this.wolverinePatrolPauseMs = 1400 + this.rng() * 1400;
            const actRoll = this.rng();
            if (actRoll < 0.35) this.triggerWolverineSlash();
            else if (actRoll < 0.6) this.triggerWolverineGuard();
          }
        } else {
          this.wolverinePatrolDir = this.wolverinePatrolDir === 1 ? -1 : 1;
          this.testUnit.setFlipX(this.wolverinePatrolDir < 0);
          this.wolverinePatrolPauseMs = 900 + this.rng() * 800;
        }
      }
    } else {
      if (hasSheet && curAnim !== 'wolv-idle') this.testUnit.play('wolv-idle');
      const breathe = Math.sin(this.wolverineAnimClock * 4.5) * 0.04;
      this.testUnit.setScale(baseScale * (1 - breathe * 0.6), baseScale * (1 + breathe));
      this.testUnit.y = this.wolverineBaseY;
    }
  }

  private spawnWolverineDust(x: number, y: number): void {
    const p = this.add.image(x, y - 2, 'fx-dirt').setDepth(9100).setAlpha(0.75);
    this.tweens.add({
      targets: p,
      x: x + (this.testUnit.flipX ? 8 : -8),
      y: y - 10,
      alpha: 0,
      duration: 260,
      onComplete: () => p.destroy(),
    });
  }

  private triggerWolverineSlash(): void {
    if (!this.testUnit) return;
    if (this.textures.exists('wolverine-sheet')) {
      this.testUnit.play('wolv-attack');
    }
    const facing = this.testUnit.flipX ? -1 : 1;
    const sx = this.testUnit.x + facing * 24;
    const sy = this.wolverineBaseY - 24;

    const slash = this.add
      .image(sx, sy, 'fx-claw-slash')
      .setDepth(9550)
      .setFlipX(facing < 0)
      .setScale(1.15);
    this.tweens.add({
      targets: slash,
      x: sx + facing * 12,
      alpha: 0,
      scaleX: 1.45,
      scaleY: 1.45,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => slash.destroy(),
    });

    const snikt = this.add
      .text(this.testUnit.x, this.wolverineBaseY - 54, 'SNIKT!', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9560);
    this.tweens.add({
      targets: snikt,
      y: this.wolverineBaseY - 72,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => snikt.destroy(),
    });
  }

  /**
   * 金剛狼防守格擋姿態演出（按 Z 鍵或巡邏戰備時觸發）
   */
  private triggerWolverineGuard(): void {
    if (!this.testUnit) return;
    if (this.textures.exists('wolverine-sheet')) {
      this.testUnit.play('wolv-guard');
    }
    const gx = this.testUnit.x;
    const gy = this.wolverineBaseY - 24;

    const shield = this.add
      .image(gx, gy, 'fx-guard-shield')
      .setDepth(9550)
      .setScale(0.95);
    this.tweens.add({
      targets: shield,
      scaleX: 1.3,
      scaleY: 1.3,
      alpha: 0,
      duration: 480,
      ease: 'Cubic.easeOut',
      onComplete: () => shield.destroy(),
    });

    const guardLbl = this.add
      .text(gx, this.wolverineBaseY - 54, 'GUARD!', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: PALETTE.CYBER_CYAN,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9560);
    this.tweens.add({
      targets: guardLbl,
      y: this.wolverineBaseY - 70,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => guardLbl.destroy(),
    });
  }

  private setupCamera(): void {
    // 路線 A 微縮模型近距離鏡頭：同時睇到地面帶（入口＋設施＋砲台）同 B1–B5 地下樓層！
    const startCenter = crossTileToWorld(Math.floor(this.mapSystem.width / 2), 2, this.mapOriginX, this.mapOriginY);
    const cam = this.cameras.main;
    this.viewingSurface = false;
    cam.setZoom(0.85);
    cam.centerOn(startCenter.x, startCenter.y);
  }

  /**
   * M2（Phase C1）地面帶即時攻防戰：
   * 敵軍列隊步入地面、地上砲台實彈自動開火、金剛狼與英雄小隊由中央基地裝甲入口步出迎擊！
   */
  private startLiveSurfaceWave(
    wave: ReturnType<EnemyAISystem['buildNextIncomingWave']>,
    squad: ReturnType<PersonnelSystem['getSquadMembers']>
  ): void {
    this.surfaceBattleLayer.removeAll(true);
    this.battleHpGraphics.clear();
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.undergroundInvaders = [];
    this.liveJet = null;
    this.liveHeroMech = null;
    this.turretFireCooldowns = this.facilitySystem.turrets.map(() => 250);
    this.liveBattleActive = true;
    this.liveWaveIsMidBoss = wave.isMidBossDirect;
    this.lowHpAlertShown = false;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;

    // 鏡頭平滑上移至地面帶＋B1–B2，唔遮死畫面
    const cam = this.cameras.main;
    cam.pan(ox + (centerTx + 3) * tw, this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 10, 420, 'Sine.easeInOut');

    // 1. 生成敵軍步兵＋敵軍機甲（由右側山谷向中央秘密基地入口推進）
    const hasTrooperSheet = this.textures.exists('enemy-trooper-sheet');
    const hasEnemyMechSheet = this.textures.exists('enemy-mech-sheet');
    const trooperDisplayH = 46;
    const trooperDisplayW = Math.round((144 / 112) * trooperDisplayH);
    wave.enemies.forEach((e, idx) => {
      const isGiant = e.size === 'giant';
      const spawnX = ox + (centerTx + 9.5 + idx * 0.9) * tw;
      const shadow = this.add
        .image(spawnX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(isGiant ? 2.6 : 0.95);
      let spr: Phaser.GameObjects.Sprite;
      if (isGiant && hasEnemyMechSheet) {
        spr = this.add
          .sprite(spawnX, groundY, 'enemy-mech-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(120, 130);
        spr.play('enemy-mech-ai-walk');
      } else if (isGiant) {
        spr = this.add
          .sprite(spawnX, groundY, 'enemy-mech-0')
          .setOrigin(0.5, 1)
          .setScale(2.2);
        spr.play('enemy-mech-walk');
      } else if (hasTrooperSheet) {
        spr = this.add
          .sprite(spawnX, groundY, 'enemy-trooper-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(trooperDisplayW, trooperDisplayH);
        spr.play('enemy-trooper-ai-walk');
      } else {
        spr = this.add
          .sprite(spawnX, groundY, 'enemy-trooper-0')
          .setOrigin(0.5, 1)
          .setScale(1.45);
        spr.play('enemy-trooper-walk');
      }
      this.surfaceBattleLayer.add([shadow, spr]);

      this.liveEnemies.push({
        sprite: spr,
        shadow,
        name: e.name,
        isGiant,
        isR1Villain: false,
        flying: false,
        hp: e.hp,
        maxHp: e.maxHp,
        atk: e.atk,
        speed: isGiant ? 28 : 42,
        fireCooldownMs: 900 + idx * 320,
        rangePx: isGiant ? 240 : 150,
      });
    });

    // 1.1 ROSTER R1 邪派原創反派輪換增援（與既有步兵／機甲並肩進攻，原圖面向左不翻轉，保留程式貼圖 fallback）
    if (R1_VILLAIN_UNITS.length > 0) {
      const villainDef = R1_VILLAIN_UNITS[this.wavesCleared % R1_VILLAIN_UNITS.length];
      if (villainDef) {
        const vFrame = getR1VillainSheetFrame(villainDef.id);
        const hasR1VillainsSheet = this.textures.exists(R1_VILLAINS_SHEET_KEY);
        const isBossTyrant = villainDef.id === 'villain_v01';
        const vIdx = wave.enemies.length;
        const spawnX = ox + (centerTx + 9.5 + vIdx * 0.9) * tw;
        const spawnY = villainDef.flying ? groundY - 14 : groundY;
        const shadow = this.add
          .image(spawnX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(isBossTyrant ? 1.35 : 1.05);

        let vSpr: Phaser.GameObjects.Sprite;
        if (hasR1VillainsSheet && vFrame !== undefined) {
          const displaySize = isBossTyrant ? 66 : 56;
          vSpr = this.add
            .sprite(spawnX, spawnY, R1_VILLAINS_SHEET_KEY, vFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(displaySize, displaySize);
        } else if (this.textures.exists(`sprite-${villainDef.id}-walk-0`)) {
          vSpr = this.add
            .sprite(spawnX, spawnY, `sprite-${villainDef.id}-walk-0`)
            .setOrigin(0.5, 1)
            .setDisplaySize(48, 48)
            .setFlipX(true);
          if (this.anims.exists(`${villainDef.id}-walk`)) {
            vSpr.play(`${villainDef.id}-walk`);
          }
        } else if (hasTrooperSheet) {
          vSpr = this.add
            .sprite(spawnX, groundY, 'enemy-trooper-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(trooperDisplayW, trooperDisplayH);
          vSpr.play('enemy-trooper-ai-walk');
        } else {
          vSpr = this.add
            .sprite(spawnX, groundY, 'enemy-trooper-0')
            .setOrigin(0.5, 1)
            .setScale(1.45);
          vSpr.play('enemy-trooper-walk');
        }
        this.surfaceBattleLayer.add([shadow, vSpr]);

        const vSpeed =
          villainDef.speed === 'superfast' ? 62 : villainDef.speed === 'fast' ? 52 : 44;
        this.liveEnemies.push({
          sprite: vSpr,
          shadow,
          name: villainDef.name,
          isGiant: false,
          isR1Villain: true,
          flying: villainDef.flying,
          hp: villainDef.maxHp,
          maxHp: villainDef.maxHp,
          atk: villainDef.atk,
          speed: vSpeed,
          fireCooldownMs: 900 + vIdx * 320,
          rangePx: villainDef.flying ? 195 : 165,
        });
      }
    }

    // 2. 我方英雄由中央基地入口行出地面迎戰（第一位由金剛狼帶隊！）
    // 修正分身 bug：金剛狼同派出去迎戰嘅警衛離開地底基地，戰鬥結束先返入基地！
    if (this.testUnit) this.testUnit.setVisible(false);
    if (this.wolverineShadow) this.wolverineShadow.setVisible(false);
    let hiddenGuards = 0;
    for (const st of this.ambientStaff) {
      if (st.combatTier === 'security' && hiddenGuards < 2) {
        st.sprite.setVisible(false);
        st.shadow.setVisible(false);
        hiddenGuards += 1;
      }
    }

    // 優先派出已招募嘅 R1 原創英雄；若正義方尚未招募任何 R1 英雄，由輪換池支援 1 名 R1 原創英雄登場
    const ownedR1Defs = squad.filter((u) => getR1HeroSheetFrame(u.id) !== undefined);
    const otherSquadDefs = squad.filter((u) => getR1HeroSheetFrame(u.id) === undefined);
    const activeDefs: Array<{
      id: string;
      name: string;
      hp: number;
      maxHp: number;
      atk: number;
      def: number;
      flying: boolean;
      speed: string;
    }> = [...ownedR1Defs, ...otherSquadDefs].slice(0, 3);

    if (this.faction === 'justice' && ownedR1Defs.length === 0 && R1_HERO_UNITS.length > 0) {
      const guestHero = R1_HERO_UNITS[this.wavesCleared % R1_HERO_UNITS.length];
      if (guestHero) {
        const guestEntry = {
          id: guestHero.id,
          name: guestHero.name,
          hp: guestHero.maxHp,
          maxHp: guestHero.maxHp,
          atk: guestHero.atk,
          def: guestHero.def,
          flying: guestHero.flying,
          speed: guestHero.speed,
        };
        if (activeDefs.length >= 3) {
          activeDefs[activeDefs.length - 1] = guestEntry;
        } else {
          activeDefs.push(guestEntry);
        }
      }
    }

    const hasR1HeroesSheet = this.textures.exists(R1_HEROES_SHEET_KEY);
    activeDefs.forEach((u, idx) => {
      const r1Frame = getR1HeroSheetFrame(u.id);
      const isR1Hero = r1Frame !== undefined;
      const isWolv = !isR1Hero && idx === 0 && this.textures.exists('wolverine-sheet');
      const spawnX = entranceX + 18 + idx * 34;
      const spawnY = isR1Hero && u.flying ? groundY - 14 : groundY;
      const isTankGolem = u.id === 'hero_h04' || u.id === 'hero_hulk';
      const shadow = this.add
        .image(spawnX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(isTankGolem ? 1.4 : 1.1);

      let spr: Phaser.GameObjects.Sprite;
      if (isR1Hero && hasR1HeroesSheet && r1Frame !== undefined) {
        const displaySize = isTankGolem ? 66 : 56;
        spr = this.add
          .sprite(spawnX, spawnY, R1_HEROES_SHEET_KEY, r1Frame)
          .setOrigin(0.5, 1)
          .setDisplaySize(displaySize, displaySize);
      } else if (isR1Hero && this.textures.exists(`sprite-${u.id}-walk-0`)) {
        spr = this.add
          .sprite(spawnX, spawnY, `sprite-${u.id}-walk-0`)
          .setOrigin(0.5, 1)
          .setDisplaySize(48, 48);
        if (this.anims.exists(`${u.id}-walk`)) {
          spr.play(`${u.id}-walk`);
        }
      } else if (isWolv) {
        spr = this.add
          .sprite(spawnX, groundY, 'wolverine-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(50, 50);
        spr.play('wolv-run');
      } else {
        spr = this.add
          .sprite(
            spawnX,
            groundY,
            this.textures.exists('staff-guard-sheet') ? 'staff-guard-sheet' : 'staff-guard-0',
            0
          )
          .setOrigin(0.5, 1)
          .setDisplaySize(46, 46);
        if (this.textures.exists('staff-guard-sheet')) spr.play('staff-guard-ai-walk');
      }
      this.surfaceBattleLayer.add([shadow, spr]);

      const isMeleeR1 =
        isR1Hero && (r1Frame === 0 || r1Frame === 3 || r1Frame === 4);
      const moveSpeed = isWolv
        ? 68
        : u.speed === 'superfast'
          ? 76
          : u.speed === 'fast'
            ? 66
            : 54;

      this.liveDefenders.push({
        sprite: spr,
        shadow,
        id: u.id,
        name: isWolv ? '金剛狼' : u.name,
        isWolverine: isWolv,
        isR1Hero,
        flying: u.flying,
        isMelee: isWolv || isMeleeR1,
        hp: u.hp,
        maxHp: u.maxHp,
        atk: u.atk,
        def: u.def,
        speed: moveSpeed,
        attackCooldownMs: 400 + idx * 200,
      });
    });

    // 3. 高空特攝支援戰機進場（於 260px 上層天空空域高速掠過並俯衝支援！）
    const hasHeroJetSheet = this.textures.exists('hero-jet-sheet');
    if (hasHeroJetSheet || this.textures.exists('hero-jet')) {
      let jetSpr: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
      if (hasHeroJetSheet) {
        const animJet = this.add
          .sprite(ox + 2 * tw, this.mapOriginY + 86, 'hero-jet-sheet', 0)
          .setOrigin(0.5, 0.5)
          .setDisplaySize(110, 41);
        animJet.play('hero-jet-ai-fly');
        jetSpr = animJet;
      } else {
        jetSpr = this.add
          .image(ox + 2 * tw, this.mapOriginY + 86, 'hero-jet')
          .setOrigin(0.5, 0.5)
          .setScale(1.35);
      }
      this.surfaceBattleLayer.add(jetSpr);
      this.liveJet = {
        sprite: jetSpr,
        dir: 1,
        fireCooldownMs: 650,
        divingMs: 0,
      };
    }

    // 4. 若基地已有格納庫或巨大兵器：由格納庫垂直發射井升上地面發進參戰！
    const hangarRoom = this.roomSystem.rooms.find(
      (r) => r.type === 'hangar' && r.status !== 'constructing'
    );
    const deployedGiants = this.giantWeaponSystem.getDeployedCombatants();
    const hasHeroMechSheet = this.textures.exists('hero-mech-sheet');
    if (
      (hangarRoom || deployedGiants.length > 0) &&
      (hasHeroMechSheet || this.textures.exists('hero-mech-0'))
    ) {
      const launchX = hangarRoom
        ? ox + (hangarRoom.tx + hangarRoom.width / 2) * tw
        : entranceX - 64;
      const startY = hangarRoom
        ? this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + hangarRoom.ty * GAME_CONSTANTS.CROSS_TILE_HEIGHT
        : groundY + 70;
      const mechShadow = this.add
        .image(launchX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(2.6)
        .setAlpha(0);
      const mechSpr = hasHeroMechSheet
        ? this.add
            .sprite(launchX, startY, 'hero-mech-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(120, 130)
        : this.add
            .sprite(launchX, startY, 'hero-mech-0')
            .setOrigin(0.5, 1)
            .setScale(2.2);
      mechSpr.play(hasHeroMechSheet ? 'hero-mech-ai-walk' : 'hero-mech-walk');
      this.surfaceBattleLayer.add([mechShadow, mechSpr]);

      const giantStat = deployedGiants[0];
      const mechObj = {
        sprite: mechSpr,
        shadow: mechShadow,
        launching: true,
        hp: giantStat?.hp ?? 320,
        maxHp: giantStat?.maxHp ?? 320,
        atk: giantStat?.atk ?? 72,
        fireCooldownMs: 900,
      };
      this.liveHeroMech = mechObj;
      // 垂直由發射井升上地面演出（井口噴出白色蒸氣排氣雲）
      this.spawnHangarLaunchSteam(launchX, groundY, 5);
      this.time.delayedCall(380, () => {
        if (this.liveBattleActive && mechSpr.active) {
          this.spawnHangarLaunchSteam(launchX, groundY, 3);
        }
      });
      this.tweens.add({
        targets: mechSpr,
        y: groundY,
        duration: 950,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          mechObj.launching = false;
          mechShadow.setAlpha(1);
          this.spawnHangarLaunchSteam(launchX, groundY, 4);
          this.triggerSubtleShake('light');
        },
      });
    }

    audioSystem.playSfx('alert');
    this.lastMessage = `⚔ 地面防衛戰開始！我方 ${this.liveDefenders.length} ↔ 敵方 ${this.liveEnemies.length}（砲台自動開火！）`;
    this.game.events.emit('cutscene:show', `⚠ 敵軍進攻地面！【${wave.label}】全體迎擊！`);
    this.emitHudState();
  }

  private triggerSubtleShake(intensity: 'light' | 'heavy'): void {
    const now = this.time.now;
    if (now - this.lastShakeAtMs < 180) return;
    this.lastShakeAtMs = now;
    if (intensity === 'heavy') {
      this.cameras.main.shake(140, 0.0032);
    } else {
      this.cameras.main.shake(85, 0.0018);
    }
  }

  private triggerTurretRecoil(slot: number, dir: number): void {
    const entry = this.turretSprites[slot];
    if (!entry || !entry.img.active) return;
    this.tweens.killTweensOf(entry.img);
    entry.img.x = entry.baseX - dir * 4;
    this.tweens.add({
      targets: entry.img,
      x: entry.baseX,
      duration: 110,
      ease: 'Cubic.easeOut',
    });
  }

  private spawnMuzzleFlash(x: number, y: number, dir: number, scale = 0.22): void {
    if (this.textures.exists('fx-combat-sheet')) {
      const flash = this.add
        .image(x, y, 'fx-combat-sheet', FX_COMBAT_FRAME.MUZZLE_FLASH)
        .setDepth(9525)
        .setScale(scale)
        .setFlipX(dir < 0);
      this.tweens.add({
        targets: flash,
        scaleX: scale * 1.25,
        scaleY: scale * 1.25,
        alpha: 0,
        duration: 110,
        ease: 'Cubic.easeOut',
        onComplete: () => flash.destroy(),
      });
      return;
    }
    const g = this.add.graphics().setDepth(9525);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.9);
    g.fillCircle(x, y, 7);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillCircle(x, y, 3.5);
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: 90,
      onComplete: () => g.destroy(),
    });
  }

  private spawnSparkBurst(x: number, y: number, big = false): void {
    if (this.textures.exists('fx-combat-sheet')) {
      const baseScale = big ? 0.28 : 0.18;
      const spark = this.add
        .image(x, y, 'fx-combat-sheet', FX_COMBAT_FRAME.SPARK_BURST)
        .setDepth(9535)
        .setScale(baseScale)
        .setRotation((this.rng() - 0.5) * 0.9);
      this.tweens.add({
        targets: spark,
        scaleX: baseScale * 1.35,
        scaleY: baseScale * 1.35,
        alpha: 0,
        duration: 160,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy(),
      });
      return;
    }
    for (let i = 0; i < 3; i += 1) {
      const angle = (Math.PI * 2 * i) / 3 + this.rng() * 0.6;
      const p = this.add.image(x, y, 'fx-spark').setDepth(9535);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * 14,
        y: y + Math.sin(angle) * 14,
        alpha: 0,
        duration: 180,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnMissileSmokeParticle(x: number, y: number): void {
    if (this.textures.exists('fx-combat-sheet')) {
      const startScale = 0.08 + this.rng() * 0.03;
      const puff = this.add
        .image(x, y, 'fx-combat-sheet', FX_COMBAT_FRAME.STEAM_PUFF)
        .setDepth(9495)
        .setScale(startScale)
        .setAlpha(0.75);
      this.tweens.add({
        targets: puff,
        y: y - 8,
        scaleX: startScale * 1.65,
        scaleY: startScale * 1.65,
        alpha: 0,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
      return;
    }
    const puff = this.add
      .image(x, y, 'fx-explosion-puff')
      .setDepth(9495)
      .setScale(0.32)
      .setTint(PALETTE_HEX.SILVER_MIST)
      .setAlpha(0.7);
    this.tweens.add({
      targets: puff,
      y: y - 6,
      scaleX: 0.55,
      scaleY: 0.55,
      alpha: 0,
      duration: 300,
      ease: 'Cubic.easeOut',
      onComplete: () => puff.destroy(),
    });
  }

  private spawnHangarLaunchSteam(launchX: number, groundY: number, count = 4): void {
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const spreadX = side * (16 + this.rng() * 34);
      const startX = launchX + side * (6 + this.rng() * 14);
      const startY = groundY - 4 - this.rng() * 8;
      if (hasCombatSheet) {
        const startScale = 0.18 + this.rng() * 0.08;
        const steam = this.add
          .image(startX, startY, 'fx-combat-sheet', FX_COMBAT_FRAME.STEAM_PUFF)
          .setDepth(9522)
          .setScale(startScale)
          .setAlpha(0.9);
        this.tweens.add({
          targets: steam,
          x: startX + spreadX,
          y: startY - 18 - this.rng() * 26,
          scaleX: startScale * 1.9,
          scaleY: startScale * 1.9,
          alpha: 0,
          duration: 650 + Math.round(this.rng() * 280),
          ease: 'Cubic.easeOut',
          onComplete: () => steam.destroy(),
        });
      } else {
        const steam = this.add
          .image(startX, startY, 'fx-explosion-puff')
          .setDepth(9522)
          .setScale(0.7)
          .setTint(PALETTE_HEX.PURE_WHITE)
          .setAlpha(0.8);
        this.tweens.add({
          targets: steam,
          x: startX + spreadX,
          y: startY - 18 - this.rng() * 20,
          scaleX: 1.3,
          scaleY: 1.3,
          alpha: 0,
          duration: 600,
          ease: 'Cubic.easeOut',
          onComplete: () => steam.destroy(),
        });
      }
    }
  }

  private createEnergyOrbSprite(
    x: number,
    y: number,
    dir: number,
    scaleMult = 1,
    tint?: number
  ): Phaser.GameObjects.Image {
    const orb = this.textures.exists('fx-combat-sheet')
      ? this.add
          .image(x, y, 'fx-combat-sheet', FX_COMBAT_FRAME.ENERGY_ORB)
          .setDepth(9510)
          .setScale(0.16 * scaleMult)
          .setFlipX(dir < 0)
      : this.add.image(x, y, 'fx-energy-orb').setDepth(9500).setScale(scaleMult);
    if (tint !== undefined) {
      orb.setTint(tint);
    }
    return orb;
  }

  private spawnSurfaceExplosion(x: number, y: number, big = false): void {
    const hasAnimExplosion =
      this.textures.exists('fx-explosion-sheet') && this.anims.exists('fx-explosion-anim');
    if (hasAnimExplosion) {
      const mainScale = big ? 0.62 : 0.32;
      const blast = this.add
        .sprite(x, y - 6, 'fx-explosion-sheet', 0)
        .setDepth(9520)
        .setScale(mainScale);
      blast.play('fx-explosion-anim');
      blast.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        if (blast.active) blast.destroy();
      });

      if (big) {
        for (let i = 0; i < 2; i += 1) {
          const ox = (this.rng() - 0.5) * 38;
          const oy = -10 + (this.rng() - 0.5) * 24;
          const subScale = 0.36 + this.rng() * 0.12;
          this.time.delayedCall(90 + i * 95, () => {
            if (!this.scene.isActive()) return;
            const sub = this.add
              .sprite(x + ox, y + oy, 'fx-explosion-sheet', 0)
              .setDepth(9521)
              .setScale(subScale);
            sub.play('fx-explosion-anim');
            sub.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
              if (sub.active) sub.destroy();
            });
          });
        }
      }
    } else {
      const count = big ? 4 : 2;
      for (let i = 0; i < count; i += 1) {
        const puff = this.add
          .image(x + (this.rng() - 0.5) * 26, y - 10 + (this.rng() - 0.5) * 18, 'fx-explosion-puff')
          .setDepth(9520)
          .setScale(big ? 1.35 : 0.9);
        this.tweens.add({
          targets: puff,
          scaleX: big ? 1.85 : 1.25,
          scaleY: big ? 1.85 : 1.25,
          y: puff.y - 12,
          alpha: 0,
          duration: 380 + i * 90,
          ease: 'Cubic.easeOut',
          onComplete: () => puff.destroy(),
        });
      }
    }
    const groundY = this.getSurfaceGroundY();
    const scorch = this.textures.exists('fx-combat-sheet')
      ? this.add
          .image(x, groundY + 2, 'fx-combat-sheet', FX_COMBAT_FRAME.SCORCH_DECAL)
          .setDepth(3400)
          .setScale(big ? 0.32 : 0.2)
          .setAlpha(big ? 0.85 : 0.7)
      : this.add.image(x, groundY + 1, 'fx-scorch').setDepth(3400).setAlpha(0.75);
    this.tweens.add({
      targets: scorch,
      alpha: 0,
      delay: 3500,
      duration: 1500,
      onComplete: () => scorch.destroy(),
    });
    if (big) {
      this.triggerSubtleShake('heavy');
    }
  }

  private playOneShotAnim(
    sprite: Phaser.GameObjects.Sprite,
    oneShotKey: string,
    returnLoopKey: string
  ): void {
    if (!sprite.active || !this.anims.exists(oneShotKey)) return;
    sprite.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
    sprite.play(oneShotKey);
    sprite.once(
      Phaser.Animations.Events.ANIMATION_COMPLETE,
      (anim: Phaser.Animations.Animation) => {
        if (sprite.active && anim.key === oneShotKey && this.anims.exists(returnLoopKey)) {
          sprite.play(returnLoopKey);
        }
      }
    );
  }

  private applyUnitHitFeedback(
    sprite: Phaser.GameObjects.Sprite,
    shadow: Phaser.GameObjects.Image,
    knockbackDir: number,
    isGiant: boolean,
    hitAnimKey?: string,
    walkAnimKey?: string
  ): void {
    if (!sprite.active) return;
    sprite.setTintFill(PALETTE_HEX.PURE_WHITE);
    this.time.delayedCall(110, () => {
      if (sprite.active) sprite.clearTint();
    });

    const kb = isGiant ? 5 : 8;
    sprite.x += knockbackDir * kb;
    if (shadow.active) shadow.x = sprite.x;

    if (hitAnimKey && walkAnimKey) {
      this.playOneShotAnim(sprite, hitAnimKey, walkAnimKey);
    }
    if (isGiant) {
      this.triggerSubtleShake('light');
    }
  }

  private spawnLaserBeam(x1: number, y1: number, x2: number, y2: number): void {
    const beam = this.add.graphics().setDepth(9515);
    // 外層青色光暈＋中層高對比青光＋內芯純白光束
    beam.lineStyle(6, PALETTE_HEX.CYBER_CYAN, 0.35);
    beam.lineBetween(x1, y1, x2, y2);
    beam.lineStyle(3, PALETTE_HEX.CYBER_CYAN, 0.95);
    beam.lineBetween(x1, y1, x2, y2);
    beam.lineStyle(1.5, PALETTE_HEX.PURE_WHITE, 1);
    beam.lineBetween(x1, y1, x2, y2);
    // 砲口與命中點亮斑
    beam.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.8);
    beam.fillCircle(x1, y1, 5);
    beam.fillCircle(x2, y2, 7);
    beam.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    beam.fillCircle(x1, y1, 2.5);
    beam.fillCircle(x2, y2, 3.5);

    this.tweens.add({
      targets: beam,
      alpha: 0,
      duration: 180,
      ease: 'Cubic.easeOut',
      onComplete: () => beam.destroy(),
    });
  }

  private drawPixelHpBar(
    x: number,
    y: number,
    w: number,
    h: number,
    ratio: number,
    fillColor: number
  ): void {
    const clamped = Phaser.Math.Clamp(ratio, 0, 1);
    const g = this.battleHpGraphics;
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.95);
    g.fillRect(x, y, w, h);
    const fillW = Math.round(w * clamped);
    if (fillW > 0) {
      g.fillStyle(fillColor, 1);
      g.fillRect(x, y, fillW, h);
    }
  }

  private renderLiveBattleHpBars(): void {
    this.battleHpGraphics.clear();
    if (!this.liveBattleActive) return;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);

    // 敵軍血條
    for (const e of this.liveEnemies) {
      if (!e.sprite.active) continue;
      const w = e.isGiant ? 56 : e.isR1Villain ? 32 : 26;
      const h = e.isGiant ? 5 : 4;
      const ratio = e.maxHp > 0 ? e.hp / e.maxHp : 0;
      const color = ratio < 0.35 ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.CRIMSON_RED;
      this.drawPixelHpBar(
        Math.round(e.sprite.x - w / 2),
        Math.round(e.sprite.y - (e.isGiant ? 136 : e.isR1Villain ? 66 : 54)),
        w,
        h,
        ratio,
        color
      );
    }

    // 我方英雄血條
    for (const d of this.liveDefenders) {
      if (!d.sprite.active) continue;
      const w = 28;
      const h = 4;
      const ratio = d.maxHp > 0 ? d.hp / d.maxHp : 0;
      const color =
        ratio < 0.3
          ? PALETTE_HEX.CRIMSON_RED
          : ratio < 0.55
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.EMERALD_GREEN;
      this.drawPixelHpBar(
        Math.round(d.sprite.x - w / 2),
        Math.round(d.sprite.y - 56),
        w,
        h,
        ratio,
        color
      );
    }

    // 我方巨大機械人血條
    if (this.liveHeroMech && !this.liveHeroMech.launching && this.liveHeroMech.sprite.active) {
      const m = this.liveHeroMech;
      const w = 56;
      const h = 5;
      const ratio = m.maxHp > 0 ? m.hp / m.maxHp : 0;
      const color =
        ratio < 0.3
          ? PALETTE_HEX.CRIMSON_RED
          : ratio < 0.55
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.CYBER_CYAN;
      this.drawPixelHpBar(
        Math.round(m.sprite.x - w / 2),
        Math.round(m.sprite.y - 136),
        w,
        h,
        ratio,
        color
      );
    }

    // 地上防禦砲台狀態血條
    for (let slot = 0; slot < this.facilitySystem.turrets.length; slot += 1) {
      const turret = this.facilitySystem.turrets[slot];
      if (!turret) continue;
      const turretX = ox + (centerTx + 1 + slot) * tw + tw / 2;
      const barColor =
        turret.type === 'shield' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN;
      this.drawPixelHpBar(Math.round(turretX - 13), Math.round(groundY - 82), 26, 4, 1, barColor);
    }
  }

  private updateLiveSurfaceBattle(delta: number): void {
    const dt = delta / 1000;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;

    // 1. 地上砲台自動鎖定開火
    for (let slot = 0; slot < this.facilitySystem.turrets.length; slot += 1) {
      const turret = this.facilitySystem.turrets[slot];
      if (!turret || turret.type === 'shield') continue;
      this.turretFireCooldowns[slot] = (this.turretFireCooldowns[slot] ?? 0) - delta;
      if ((this.turretFireCooldowns[slot] ?? 0) > 0 || this.liveEnemies.length === 0) continue;

      const turretX = ox + (centerTx + 1 + slot) * tw + tw / 2;
      const turretY = groundY - 40;
      const target = this.liveEnemies[0]!;
      const dx = target.sprite.x - turretX;
      const rangePx = turret.type === 'drill_bomb' ? 1400 : turret.type === 'missile' ? 620 : 440;
      if (Math.abs(dx) > rangePx) continue;

      const dir = dx >= 0 ? 1 : -1;
      const hasAmmo = this.economySystem.state.ammo > 0;
      if (hasAmmo) this.economySystem.state.ammo = Math.max(0, this.economySystem.state.ammo - 1);

      const dmg =
        turret.type === 'drill_bomb'
          ? 34
          : turret.type === 'missile'
            ? 24
            : turret.type === 'laser'
              ? 18
              : 12;
      this.triggerTurretRecoil(slot, dir);
      this.spawnMuzzleFlash(
        turretX + dir * 20,
        turretY - 2,
        dir,
        turret.type === 'missile' || turret.type === 'drill_bomb' ? 0.26 : 0.2
      );
      if (turret.type === 'laser') {
        const targetY = target.flying ? target.sprite.y - 26 : groundY - (target.isGiant ? 66 : 24);
        this.spawnLaserBeam(turretX, turretY, target.sprite.x, targetY);
        target.hp -= dmg;
        const hitAnim = target.isR1Villain
          ? undefined
          : target.isGiant
            ? 'enemy-mech-ai-hit'
            : 'enemy-trooper-ai-hit';
        const walkAnim = target.isR1Villain
          ? undefined
          : target.isGiant
            ? 'enemy-mech-ai-walk'
            : 'enemy-trooper-ai-walk';
        this.applyUnitHitFeedback(target.sprite, target.shadow, dir, target.isGiant, hitAnim, walkAnim);
        this.spawnSparkBurst(target.sprite.x, targetY, target.isGiant);
        this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
        audioSystem.playSfx('special');
      } else {
        const isMissile = turret.type === 'missile' || turret.type === 'drill_bomb';
        const proj =
          isMissile && this.textures.exists('fx-combat-sheet')
            ? this.add
                .image(turretX, turretY, 'fx-combat-sheet', FX_COMBAT_FRAME.MISSILE)
                .setDepth(9505)
                .setScale(0.24)
                .setFlipX(dir < 0)
            : this.add
                .image(turretX, turretY, isMissile ? 'fx-missile' : 'fx-tracer')
                .setDepth(9500)
                .setFlipX(dir < 0);
        this.liveProjectiles.push({
          sprite: proj,
          vx: dir * (turret.type === 'machine_gun' ? 380 : 280),
          vy: turret.type === 'missile' ? -18 : 10,
          fromSide: 'player',
          damage: dmg,
          explosive: isMissile,
          lifeMs: 2600,
          kind: isMissile ? 'missile' : 'tracer',
          smokeAccumMs: 0,
        });
        audioSystem.playSfx('click');
      }
      this.turretFireCooldowns[slot] =
        (turret.type === 'machine_gun' ? 480 : turret.type === 'laser' ? 850 : 1200) *
        (hasAmmo ? 1 : 1.6);
    }

    // 1.5 高空戰機空中掠襲＋俯衝光彈支援
    if (this.liveJet) {
      const j = this.liveJet;
      j.sprite.x += j.dir * 260 * dt;
      j.divingMs = Math.max(0, j.divingMs - delta);
      const diveOffset = j.divingMs > 0 ? Math.sin((j.divingMs / 450) * Math.PI) * 18 : 0;
      j.sprite.y = this.mapOriginY + 84 + Math.sin(this.time.now * 0.005) * 10 + diveOffset;
      if (j.sprite.x > ox + 23 * tw) {
        j.dir = -1;
        j.sprite.setFlipX(true);
      } else if (j.sprite.x < ox + 1 * tw) {
        j.dir = 1;
        j.sprite.setFlipX(false);
      }
      j.fireCooldownMs -= delta;
      const target = this.liveEnemies[0];
      if (
        target &&
        j.fireCooldownMs > 0 &&
        j.fireCooldownMs <= 450 &&
        j.divingMs <= 0 &&
        Math.abs(target.sprite.x - j.sprite.x) < 420
      ) {
        j.divingMs = 450;
        if (j.sprite instanceof Phaser.GameObjects.Sprite && this.textures.exists('hero-jet-sheet')) {
          this.playOneShotAnim(j.sprite, 'hero-jet-ai-dive', 'hero-jet-ai-fly');
        }
      }
      if (target && j.fireCooldownMs <= 0 && Math.abs(target.sprite.x - j.sprite.x) < 380) {
        const dx = target.sprite.x - j.sprite.x;
        const dy = groundY - 22 - j.sprite.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const orb = this.createEnergyOrbSprite(j.sprite.x, j.sprite.y + 10, 1, 1.0);
        orb.setFlipX(false).setRotation(Math.atan2(dy, dx));
        this.spawnMuzzleFlash(j.sprite.x + j.dir * 26, j.sprite.y + 8, j.dir, 0.18);
        this.liveProjectiles.push({
          sprite: orb,
          vx: (dx / len) * 340,
          vy: (dy / len) * 340,
          fromSide: 'player',
          damage: 22,
          explosive: true,
          lifeMs: 1800,
          kind: 'orb',
        });
        if (j.sprite instanceof Phaser.GameObjects.Sprite && this.textures.exists('hero-jet-sheet')) {
          this.playOneShotAnim(j.sprite, 'hero-jet-ai-fire', 'hero-jet-ai-fly');
        }
        j.fireCooldownMs = 1150;
      }
    }

    // 1.6 我方巨大機械人推進＋發射高對比青藍能量球
    if (this.liveHeroMech && !this.liveHeroMech.launching) {
      const m = this.liveHeroMech;
      m.fireCooldownMs -= delta;
      const target = this.liveEnemies[0];
      if (target) {
        const dist = target.sprite.x - m.sprite.x;
        if (Math.abs(dist) > 220) {
          const dir = dist >= 0 ? 1 : -1;
          m.sprite.x += dir * 36 * dt;
          m.sprite.setFlipX(dir < 0);
          m.shadow.setPosition(m.sprite.x, groundY + 1);
        }
        if (m.fireCooldownMs <= 0 && Math.abs(dist) <= 420) {
          const dir = dist >= 0 ? 1 : -1;
          if (this.textures.exists('hero-mech-sheet')) {
            this.playOneShotAnim(m.sprite, 'hero-mech-ai-fire', 'hero-mech-ai-walk');
          }
          this.spawnMuzzleFlash(m.sprite.x + dir * 50, groundY - 62, dir, 0.3);
          const orb = this.createEnergyOrbSprite(m.sprite.x + dir * 48, groundY - 62, dir, 1.4);
          this.liveProjectiles.push({
            sprite: orb,
            vx: dir * 300,
            vy: 0,
            fromSide: 'player',
            damage: Math.max(24, Math.round(m.atk * 0.6)),
            explosive: true,
            lifeMs: 2200,
            kind: 'orb',
          });
          audioSystem.playSfx('special');
          m.fireCooldownMs = 1050;
        }
      }
    }

    // 2. 我方英雄推進＋近戰揮爪／遠程光彈
    for (const def of this.liveDefenders) {
      def.attackCooldownMs = Math.max(0, def.attackCooldownMs - delta);
      if (def.isR1Hero && def.flying) {
        def.sprite.y = groundY - 14 + Math.sin(this.time.now * 0.008) * 4;
      }
      const target = this.liveEnemies[0];
      if (!target) continue;
      const dist = target.sprite.x - def.sprite.x;
      const stopDist = def.isWolverine ? 44 : def.isMelee ? 52 : def.isR1Hero ? 135 : 110;
      if (Math.abs(dist) > stopDist) {
        const dir = dist >= 0 ? 1 : -1;
        def.sprite.x += dir * def.speed * dt;
        def.sprite.setFlipX(dir < 0);
        if (def.isR1Hero && !def.flying) {
          def.sprite.y = groundY - Math.abs(Math.sin(this.time.now * 0.014)) * 3;
        }
        def.shadow.setPosition(def.sprite.x, groundY + 1);
      } else {
        if (def.isR1Hero && !def.flying) {
          def.sprite.y = groundY;
        }
        if (def.attackCooldownMs <= 0) {
          const defDir = dist >= 0 ? 1 : -1;
          if (def.isMelee) {
            if (def.isWolverine && this.textures.exists('wolverine-sheet')) {
              this.playOneShotAnim(def.sprite, 'wolv-attack', 'wolv-run');
            } else if (def.isR1Hero) {
              const lungeX = def.sprite.x;
              this.tweens.add({
                targets: def.sprite,
                x: lungeX + defDir * 10,
                duration: 90,
                yoyo: true,
                ease: 'Sine.easeOut',
              });
            }
            const slash = this.add
              .image(target.sprite.x - defDir * 10, groundY - 26, 'fx-claw-slash')
              .setDepth(9540)
              .setFlipX(defDir < 0);
            this.tweens.add({
              targets: slash,
              alpha: 0,
              scaleX: 1.4,
              scaleY: 1.4,
              duration: 240,
              onComplete: () => slash.destroy(),
            });
            target.hp -= Math.max(12, Math.round(def.atk * 0.55));
            const hitAnim = target.isR1Villain
              ? undefined
              : target.isGiant
                ? 'enemy-mech-ai-hit'
                : 'enemy-trooper-ai-hit';
            const walkAnim = target.isR1Villain
              ? undefined
              : target.isGiant
                ? 'enemy-mech-ai-walk'
                : 'enemy-trooper-ai-walk';
            this.applyUnitHitFeedback(
              target.sprite,
              target.shadow,
              defDir,
              target.isGiant,
              hitAnim,
              walkAnim
            );
            this.spawnSparkBurst(target.sprite.x, groundY - 28, target.isGiant);
            audioSystem.playSfx('special');
          } else {
            const orbY = def.flying ? def.sprite.y - 26 : groundY - 26;
            const orb = this.createEnergyOrbSprite(
              def.sprite.x + defDir * 14,
              orbY,
              defDir,
              0.85
            );
            this.liveProjectiles.push({
              sprite: orb,
              vx: defDir * 270,
              vy: 0,
              fromSide: 'player',
              damage: Math.max(10, Math.round(def.atk * 0.45)),
              explosive: false,
              lifeMs: 1800,
              kind: 'orb',
            });
          }
          def.attackCooldownMs = def.isMelee ? 680 : 950;
        }
      }
    }

    // 3. 敵軍推進與反擊光彈
    let entranceBreached = false;
    for (const enemy of this.liveEnemies) {
      enemy.fireCooldownMs = Math.max(0, enemy.fireCooldownMs - delta);
      if (enemy.isR1Villain && enemy.flying) {
        enemy.sprite.y = groundY - 14 + Math.sin(this.time.now * 0.008) * 4;
      }
      const nearestDef = this.liveDefenders[0];
      const targetX = nearestDef ? nearestDef.sprite.x : entranceX;
      const dist = enemy.sprite.x - targetX;
      if (dist > enemy.rangePx * 0.65) {
        enemy.sprite.x -= enemy.speed * dt;
        if (enemy.isR1Villain && !enemy.flying) {
          enemy.sprite.y = groundY - Math.abs(Math.sin(this.time.now * 0.014)) * 3;
        }
        enemy.shadow.setPosition(enemy.sprite.x, groundY + 1);
      } else if (enemy.isR1Villain && !enemy.flying) {
        enemy.sprite.y = groundY;
      }
      if (enemy.sprite.x <= entranceX + 12 && !nearestDef) {
        entranceBreached = true;
      }
      if (nearestDef && Math.abs(dist) <= enemy.rangePx && enemy.fireCooldownMs <= 0) {
        if (enemy.isGiant && this.textures.exists('enemy-mech-sheet')) {
          this.playOneShotAnim(enemy.sprite, 'enemy-mech-ai-fire', 'enemy-mech-ai-walk');
        } else if (!enemy.isGiant && !enemy.isR1Villain && this.textures.exists('enemy-trooper-sheet')) {
          this.playOneShotAnim(enemy.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
        }
        const enemyDir = dist >= 0 ? -1 : 1;
        if (enemy.isGiant) {
          this.spawnMuzzleFlash(enemy.sprite.x + enemyDir * 48, groundY - 62, enemyDir, 0.3);
        }
        const orbY = enemy.isGiant
          ? groundY - 62
          : enemy.flying
            ? enemy.sprite.y - 26
            : groundY - (enemy.isR1Villain ? 28 : 22);
        const orb = this.createEnergyOrbSprite(
          enemy.sprite.x + enemyDir * (enemy.isGiant ? 44 : 18),
          orbY,
          enemyDir,
          enemy.isGiant ? 1.35 : enemy.isR1Villain ? 1.0 : 0.85,
          enemy.isR1Villain ? PALETTE_HEX.ROYAL_PURPLE : PALETTE_HEX.CRIMSON_RED
        );
        this.liveProjectiles.push({
          sprite: orb,
          vx: enemyDir * 240,
          vy: 0,
          fromSide: 'enemy',
          damage: Math.max(6, Math.round(enemy.atk * 0.35)),
          explosive: enemy.isGiant,
          lifeMs: 2200,
          kind: 'orb',
        });
        enemy.fireCooldownMs = enemy.isGiant ? 1350 : 1150;
      }
    }

    // 4. 更新飛行子彈／光彈碰撞與爆炸
    for (let i = this.liveProjectiles.length - 1; i >= 0; i -= 1) {
      const p = this.liveProjectiles[i]!;
      p.lifeMs -= delta;
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.kind === 'missile') {
        p.smokeAccumMs = (p.smokeAccumMs ?? 0) + delta;
        if (p.smokeAccumMs >= 55) {
          p.smokeAccumMs = 0;
          const tailDir = p.vx >= 0 ? 1 : -1;
          this.spawnMissileSmokeParticle(
            p.sprite.x - tailDir * 14,
            p.sprite.y + (this.rng() - 0.5) * 4
          );
        }
      }

      let hit = false;
      if (p.fromSide === 'player') {
        for (const e of this.liveEnemies) {
          if (Math.abs(p.sprite.x - e.sprite.x) < (e.isGiant ? 30 : 20)) {
            e.hp -= p.damage;
            const hitAnim = e.isR1Villain
              ? undefined
              : e.isGiant
                ? 'enemy-mech-ai-hit'
                : 'enemy-trooper-ai-hit';
            const walkAnim = e.isR1Villain
              ? undefined
              : e.isGiant
                ? 'enemy-mech-ai-walk'
                : 'enemy-trooper-ai-walk';
            this.applyUnitHitFeedback(
              e.sprite,
              e.shadow,
              p.vx >= 0 ? 1 : -1,
              e.isGiant,
              hitAnim,
              walkAnim
            );
            this.spawnSparkBurst(p.sprite.x, p.sprite.y, p.explosive || e.isGiant);
            this.spawnSurfaceExplosion(p.sprite.x, p.sprite.y, p.explosive);
            hit = true;
            break;
          }
        }
      } else {
        for (const d of this.liveDefenders) {
          if (Math.abs(p.sprite.x - d.sprite.x) < 22) {
            const hasShield = this.facilitySystem.turrets.some((t) => t.type === 'shield');
            const mitigated = Math.max(2, Math.round((p.damage - d.def * 0.15) * (hasShield ? 0.5 : 1)));
            d.hp -= mitigated;
            this.applyUnitHitFeedback(d.sprite, d.shadow, p.vx >= 0 ? 1 : -1, false);
            if (d.isWolverine && this.textures.exists('wolverine-sheet')) {
              this.playOneShotAnim(d.sprite, 'wolv-guard', 'wolv-run');
            }
            this.spawnSparkBurst(p.sprite.x, p.sprite.y, p.explosive);
            this.spawnSurfaceExplosion(p.sprite.x, p.sprite.y, p.explosive);
            if (!this.lowHpAlertShown && d.hp > 0 && d.hp < d.maxHp * 0.3) {
              this.lowHpAlertShown = true;
              this.game.events.emit(
                'cutscene:show',
                `⚠ 緊急警報：【${d.name}】耐久低於 30%！請準備支援！`
              );
            }
            hit = true;
            break;
          }
        }
      }

      if (hit || p.lifeMs <= 0) {
        p.sprite.destroy();
        this.liveProjectiles.splice(i, 1);
      }
    }

    // 5. 清除陣亡單位
    for (let i = this.liveEnemies.length - 1; i >= 0; i -= 1) {
      const e = this.liveEnemies[i]!;
      if (e.hp <= 0) {
        this.spawnSurfaceExplosion(e.sprite.x, e.flying ? e.sprite.y - 20 : groundY - 20, true);
        audioSystem.playSfx('explosion');
        e.sprite.destroy();
        e.shadow.destroy();
        this.liveEnemies.splice(i, 1);
      }
    }
    for (let i = this.liveDefenders.length - 1; i >= 0; i -= 1) {
      const d = this.liveDefenders[i]!;
      if (d.hp <= 0) {
        this.spawnSurfaceExplosion(d.sprite.x, groundY - 16, false);
        d.sprite.destroy();
        d.shadow.destroy();
        this.liveDefenders.splice(i, 1);
      }
    }

    // 6. 勝負結算與即時血條更新
    if (this.liveEnemies.length === 0) {
      this.finishLiveSurfaceBattle(true);
    } else if (entranceBreached || this.liveDefenders.length === 0) {
      this.finishLiveSurfaceBattle(false);
    } else {
      this.renderLiveBattleHpBars();
    }
  }

  private finishLiveSurfaceBattle(victory: boolean): void {
    this.liveBattleActive = false;
    this.battleHpGraphics.clear();
    this.liveJet = null;
    this.liveHeroMech = null;
    for (const p of this.liveProjectiles) p.sprite.destroy();
    this.liveProjectiles = [];
    this.surfaceBattleLayer.removeAll(true);
    this.battleHpGraphics.clear();
    this.liveEnemies = [];

    const survivors = this.liveDefenders.map((d) => ({
      id: d.id,
      hp: Math.max(1, d.hp),
      survived: d.hp > 0,
    }));
    this.liveDefenders = [];
    this.personnelSystem.applyBattleResults(survivors, victory);

    // 戰鬥結束：金剛狼同警衛返入地底基地，恢復顯示
    if (this.testUnit) this.testUnit.setVisible(true);
    if (this.wolverineShadow) this.wolverineShadow.setVisible(true);
    for (const st of this.ambientStaff) {
      st.sprite.setVisible(true);
      st.shadow.setVisible(true);
      st.reaction = 'ambient';
      st.sprite.setAngle(0);
    }

    if (victory) {
      this.wavesCleared += 1;
      this.economySystem.addFunds(2000);
      audioSystem.playSfx('victory');
      const aiMsg = this.enemyAISystem.recordWaveVictory(this.liveWaveIsMidBoss);
      this.lastMessage = `🎉 地面防衛勝利！（+2,000 萬，英雄返入基地）${aiMsg}`;
      this.game.events.emit('cutscene:show', '🏆 地面敵軍全數殲滅！秘密基地守住咗！');
    } else {
      audioSystem.playSfx('alert');
      this.economySystem.addFunds(-500);
      this.lastMessage = '⚠ 地面防線受創（入口緊急修復 -500 萬），請加建砲台或派員駐守保安室！';
      this.game.events.emit('cutscene:show', '⚠ 地面防線撤退！請加建砲台增援！');
    }
    this.emitHudState();
  }

  private setupInput(): void {
    this.input.mouse?.disableContextMenu();
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };

      this.input.keyboard.on('keydown-ONE', () => this.selectTool('move'));
      this.input.keyboard.on('keydown-TWO', () => this.selectTool('dig'));
      this.input.keyboard.on('keydown-THREE', () => this.selectTool('corridor'));
      this.input.keyboard.on('keydown-FOUR', () => this.selectTool('stairs'));
      this.input.keyboard.on('keydown-FIVE', () => this.selectTool('elevator'));
      this.input.keyboard.on('keydown-Q', () => this.selectTool('room:command'));
      this.input.keyboard.on('keydown-E', () => this.selectTool('room:power'));
      this.input.keyboard.on('keydown-F', () => this.selectTool('room:research'));
      this.input.keyboard.on('keydown-G', () => this.selectTool('room:factory'));
      this.input.keyboard.on('keydown-H', () => this.selectTool('room:warehouse'));
      this.input.keyboard.on('keydown-J', () => this.selectTool('room:security'));
      this.input.keyboard.on('keydown-R', () => this.selectTool('repair'));
      this.input.keyboard.on('keydown-X', () => this.selectTool('demolish'));
      this.input.keyboard.on('keydown-T', () => this.selectTool('damage_test'));
      this.input.keyboard.on('keydown-B', () => this.onBuildFarm());
      this.input.keyboard.on('keydown-V', () => this.onCycleFood());
      this.input.keyboard.on('keydown-P', () => this.onAssignSecurity());
      this.input.keyboard.on('keydown-M', () => this.onRestStaff());
      this.input.keyboard.on('keydown-U', () => this.onTransformUnits());
      this.input.keyboard.on('keydown-K', () => this.onStartWaveBattle());
      this.input.keyboard.on('keydown-L', () => this.onAssaultEnemyBase());
      this.input.keyboard.on('keydown-SPACE', () => {
        if (!this.inBattle) {
          this.triggerWolverineSlash();
          audioSystem.playSfx('special');
        }
      });
      this.input.keyboard.on('keydown-Z', () => {
        if (!this.inBattle) {
          this.triggerWolverineGuard();
          audioSystem.playSfx('click');
        }
      });
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.inBattle) return;
      if (this.isPanning) {
        const cam = this.cameras.main;
        cam.scrollX = this.camStartX - (pointer.x - this.panStartX) / cam.zoom;
        cam.scrollY = this.camStartY - (pointer.y - this.panStartY) / cam.zoom;
        return;
      }
      if (this.registry.get('pointerOverUI') === true) {
        this.hoverMarker.setVisible(false);
        return;
      }
      const tile = this.pointerToTile(pointer);
      if (this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) {
        const pos = crossTileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
        this.hoverMarker.setPosition(pos.x, pos.y);
        this.hoverMarker.setVisible(true);
        this.lastHoverCoord = tile;
        this.emitHudState();
      } else {
        this.hoverMarker.setVisible(false);
        this.lastHoverCoord = null;
    this.surfaceSkyTile = null;
        this.emitHudState();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.inBattle || this.registry.get('pointerOverUI') === true) return;
      if (pointer.rightButtonDown() || pointer.middleButtonDown()) {
        this.isPanning = true;
        this.panStartX = pointer.x;
        this.panStartY = pointer.y;
        this.camStartX = this.cameras.main.scrollX;
        this.camStartY = this.cameras.main.scrollY;
        return;
      }
      if (pointer.leftButtonDown()) {
        if (this.economySystem.state.bankrupt || this.enemyAISystem.state.missionCleared) return;
        const tile = this.pointerToTile(pointer);
        if (!this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) return;
        this.handleTileAction(tile);
      }
    });

    this.input.on('pointerup', () => {
      this.isPanning = false;
    });

    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _o: Phaser.GameObjects.GameObject[], _dx: number, deltaY: number) => {
        if (this.inBattle) return;
        const cam = this.cameras.main;
        cam.setZoom(Phaser.Math.Clamp(cam.zoom - deltaY * 0.001, 0.38, 2.0));
      }
    );
  }

  private selectTool(tool: BaseToolMode): void {
    if (this.inBattle) return;
    this.currentTool = tool;
    this.emitHudState();
  }

  private handleTileAction(tile: TileCoord): void {
    const currentFunds = this.economySystem.state.funds;

    if (this.currentTool === 'move') {
      if (this.mapSystem.canWalkOn(tile.tx, tile.ty)) {
        this.moveUnitTo(tile);
        audioSystem.playSfx('click');
        this.lastMessage = `測試單位移動往 (${tile.tx}, ${tile.ty})。`;
      } else {
        this.lastMessage = '測試單位只可以喺已挖掘空間內移動。';
      }
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'dig') {
      const res = this.mapSystem.dig(tile.tx, tile.ty);
      if (res.ok) {
        this.refreshTileVisual(tile.tx, tile.ty);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-dirt', 6);
        audioSystem.playSfx('dig');
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        if (res.treasureFound) {
          this.spawnTreasureEffect(tile.tx, tile.ty);
          if (res.treasureFound.recruitUnitId) {
            const rec = this.personnelSystem.recruitExpandedUnit(res.treasureFound.recruitUnitId);
            if (rec.ok) {
              this.syncPersonnelToEconomy();
              res.message = `${res.message} ${rec.message}`;
            }
          }
        }
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'corridor' || this.currentTool === 'stairs') {
      const res = this.mapSystem.buildPassage(tile.tx, tile.ty, this.currentTool, currentFunds);
      if (res.ok) {
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        this.refreshTileVisual(tile.tx, tile.ty);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-spark', 5);
        audioSystem.playSfx('build');
        this.roomSystem.recomputePower(this.mapSystem);
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'elevator') {
      const res = this.mapSystem.buildElevator(tile.tx, tile.ty, currentFunds);
      if (res.ok) {
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        for (let dy = 0; dy < 3; dy += 1) this.refreshTileVisual(tile.tx, tile.ty + dy);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-spark', 6);
        audioSystem.playSfx('build');
        this.roomSystem.recomputePower(this.mapSystem);
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool.startsWith('room:')) {
      const roomType = this.currentTool.slice(5) as RoomId;
      const res = this.roomSystem.buildRoom(roomType, tile.tx, tile.ty, this.mapSystem, currentFunds);
      if (res.ok) {
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-spark', 6);
        audioSystem.playSfx('build');
        this.economySystem.state.dailyMaintenance =
          this.economySystem.calculateDailyMaintenance(this.roomSystem.rooms);
        this.rebuildRoomVisuals();
        this.syncAmbientStaffPopulation();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool.startsWith('trap:')) {
      const trapType = this.currentTool.slice(5) as TrapId;
      const res = this.roomSystem.buildTrap(trapType, tile.tx, tile.ty, this.mapSystem, currentFunds);
      if (res.ok) {
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        audioSystem.playSfx('build');
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'repair') {
      const res = this.roomSystem.repairRoomAt(tile.tx, tile.ty, currentFunds);
      if (res.ok) {
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-gold', 5);
        audioSystem.playSfx('build');
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'damage_test') {
      const res = this.roomSystem.damageRoomAt(tile.tx, tile.ty, 50);
      if (res.ok) {
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-boom', 6);
        audioSystem.playSfx('explosion');
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'demolish') {
      const res = this.roomSystem.demolishAt(tile.tx, tile.ty, this.mapSystem);
      if (res.ok) {
        this.refreshTileVisual(tile.tx, tile.ty);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-dirt', 6);
        audioSystem.playSfx('explosion');
        this.economySystem.state.dailyMaintenance =
          this.economySystem.calculateDailyMaintenance(this.roomSystem.rooms);
        this.rebuildRoomVisuals();
        this.syncAmbientStaffPopulation();
      }
      this.lastMessage = res.message;
      this.emitHudState();
    }
  }

  private pointerToTile(pointer: Phaser.Input.Pointer): TileCoord {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return worldToCrossTile(
      worldPoint.x,
      worldPoint.y,
      this.mapOriginX,
      this.mapOriginY
    );
  }

  private moveUnitTo(target: TileCoord): void {
    const targetWorld = crossTileToWorld(target.tx, target.ty, this.mapOriginX, this.mapOriginY);
    this.targetMarker.setPosition(targetWorld.x, targetWorld.y);
    this.targetMarker.setVisible(true);

    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }

    this.wolverineIdleMs = 0;
    if (Math.abs(targetWorld.x - this.testUnit.x) > 2) {
      this.testUnit.setFlipX(targetWorld.x < this.testUnit.x);
    }

    const startY = this.wolverineBaseY;
    const floorY = targetWorld.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    const dist = Phaser.Math.Distance.Between(
      this.testUnit.x,
      startY,
      targetWorld.x,
      floorY
    );
    const duration = Math.max(140, Math.min(1200, (dist / 220) * 1000));
    const tracker = { y: startY };
    this.moveTween = this.tweens.add({
      targets: this.testUnit,
      x: targetWorld.x,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: (_tween, _target, _key, current) => {
        const progress =
          Math.abs(targetWorld.x - this.testUnit.x) < 1
            ? 1
            : Phaser.Math.Clamp(_tween.progress, 0, 1);
        void current;
        tracker.y = Phaser.Math.Linear(startY, floorY, progress);
        this.wolverineBaseY = tracker.y;
      },
      onComplete: () => {
        this.wolverineBaseY = floorY;
        this.testUnit.y = floorY;
        this.unitTile = { ...target };
        this.targetMarker.setVisible(false);
        this.moveTween = null;
        this.triggerWolverineSlash();
        this.emitHudState();
      },
    });
  }

  private describeRoomStatus(room: RoomInstance): string {
    if (room.status === 'constructing') return `建造中（剩 ${room.remainingBuildHours.toFixed(1)}h）`;
    if (room.status === 'unpowered') return '停運（斷動力）';
    return '運作中';
  }

  private emitHudState(): void {
    const hoverData = this.lastHoverCoord
      ? this.mapSystem.getTile(this.lastHoverCoord.tx, this.lastHoverCoord.ty)
      : null;
    const hoverRoom = hoverData
      ? this.roomSystem.getRoomAt(hoverData.tx, hoverData.ty)
      : null;

    let hasPowerSource = false;
    let poweredRooms = 0;
    let unpoweredRooms = 0;
    let researchActive = 0;
    let researchPaused = 0;
    let factoryActive = 0;
    let factoryPaused = 0;
    let hangarCount = 0;

    for (const r of this.roomSystem.rooms) {
      if (r.type === 'power' && r.status !== 'constructing') hasPowerSource = true;
      if (r.type === 'hangar' && r.status !== 'constructing') hangarCount += 1;
      if (r.status === 'operational') {
        poweredRooms += 1;
        if (r.type === 'research') researchActive += 1;
        if (r.type === 'factory') factoryActive += 1;
      } else if (r.status === 'unpowered') {
        unpoweredRooms += 1;
        if (r.type === 'research') researchPaused += 1;
        if (r.type === 'factory') factoryPaused += 1;
      }
    }

    const econ = this.economySystem.state;
    const activeRecipe = this.economySystem.getActiveFoodRecipe();
    const mission = this.enemyAISystem.getMission();
    const activeMb = this.enemyAISystem.getActiveMidBoss();
    const surfIncome = this.facilitySystem.calculateDailySurfaceIncome();
    const aliveGiants = this.giantWeaponSystem.getAliveUnits();

    const payload: HudStatePayload = {
      faction: this.faction,
      missionId: this.missionId,
      missionTitle: mission.title,
      tool: this.currentTool,
      speedMode: this.speedMode,
      gameHours: this.gameHours,
      funds: econ.funds,
      food: econ.food,
      ammo: econ.ammo,
      goods: econ.goods,
      dailySalary: econ.dailySalary,
      dailyMaintenance: econ.dailyMaintenance,
      dailySurfaceIncome: surfIncome.income,
      dailyFoodConsumption: econ.dailyFoodConsumption,
      farmCount: econ.farmCount,
      farmBuildingCount: econ.farmQueue.length,
      maxFarms: ECONOMY_LIMITS.MAX_FARMS,
      surfaceCount: this.facilitySystem.surface.length,
      maxSurface: MAX_SURFACE_FACILITIES,
      turretCount: this.facilitySystem.turrets.length,
      maxTurrets: MAX_TURRETS,
      turretPower: this.facilitySystem.getTotalTurretPower(),
      trapCount: this.roomSystem.traps.length,
      maxTraps: MAX_TRAPS,
      auxPowerCount: this.roomSystem.getAuxPowerCount(),
      hangarCount,
      giantAliveCount: aliveGiants.length,
      giantDeployedCount: aliveGiants.filter((g) => g.deployed).length,
      maxDeployedGiants: MAX_DEPLOYED_GIANTS,
      activeFoodRecipeName: activeRecipe ? activeRecipe.name : '暫停',
      foodShortage: econ.foodShortage,
      bankrupt: econ.bankrupt,
      bankruptReason: econ.bankruptReason,
      missionClearScore: this.enemyAISystem.state.clearScore,
      hasSpecialDevice: this.mapSystem.hasSpecialDevice,
      elevatorCount: this.mapSystem.elevatorCount,
      maxElevators: MAX_ELEVATORS,
      roomCount: this.roomSystem.rooms.length,
      maxRooms: MAX_UNDERGROUND_ROOMS,
      treasuresFound: this.mapSystem.treasuresFound,
      wavesCleared: this.wavesCleared,
      hasLocalSave: hasSavedGame(),
      personnel: this.personnelSystem.getSummary(this.roomSystem.rooms),
      enemySummary: {
        commanderName: mission.enemyCommanderName,
        commanderLevel: mission.enemyCommanderLevel,
        activeMidBossLabel: activeMb
          ? `${activeMb.spec.name} (${activeMb.stage === 'boss_deployed' ? '即將親征' : '先遣中'})`
          : '全數中Boss 已擊破',
        defeatedMidBosses: this.enemyAISystem.getDefeatedMidBossCount(),
        totalMidBosses: mission.midBosses.length,
      },
      researchQueue: [...this.researchSystem.queue],
      researchCompletedCount: this.researchSystem.completedIds.length,
      productionQueue: [...this.productionSystem.queue],
      unitTile: this.unitTile,
      buildQueue: this.roomSystem.getBuildQueue().map((r) => ({
        id: r.id,
        name: ALL_ROOMS[r.type].name,
        remainingHours: r.remainingBuildHours,
        totalHours: r.totalBuildHours,
      })),
      powerSummary: {
        hasPowerSource,
        poweredRooms,
        unpoweredRooms,
        researchActive,
        researchPaused,
        factoryActive,
        factoryPaused,
      },
      hoverTile: hoverData
        ? {
            tx: hoverData.tx,
            ty: hoverData.ty,
            geology: hoverData.geology,
            structure: hoverData.structure,
            roomName: hoverRoom ? ALL_ROOMS[hoverRoom.type].name : null,
            roomStatus: hoverRoom ? this.describeRoomStatus(hoverRoom) : null,
            roomHp: hoverRoom ? `${hoverRoom.hp}/${hoverRoom.maxHp}` : null,
          }
        : null,
      lastMessage: this.lastMessage,
    };

    void RESEARCH_CATALOG.length;
    this.game.events.emit('hud:update', payload);
  }
}
