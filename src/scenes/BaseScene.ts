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
  ALL_EXPANDED_HERO_UNITS,
  ALL_EXPANDED_VILLAIN_UNITS,
  getStaffCombatSpec,
  getUndergroundInvaderSpec,
  GIANT_HERO_UNITS,
  GIANT_MONSTER_UNITS,
  STAFF_COMBAT_TIERS,
  StaffCombatTier,
  StaffInvasionBehavior,
  StaffRoleId,
  UNDERGROUND_INVASION_CONFIG,
} from '../data/units';
import {
  AmbientStaffRole,
  getGiantMonsterSheetFrame,
  getGiantRobotSheetFrame,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  GIANT_MONSTERS_SHEET_KEY,
  GIANT_ROBOTS_SHEET_KEY,
  isExpandedHeroId,
  isR2HeroId,
  LegacyStaffRoleKey,
  R1_HEROES_SHEET_KEY,
  R1_VILLAINS_SHEET_KEY,
  resolveStaffSpriteVisual,
  STAFF_VARIETY_SHEET_KEY,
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

/** LIVELY BASE：地下動態人員效能上限與各房型專屬人員配置（STAFF SCALE-UP：上限 72，每房 4–8 人） */
const MAX_AMBIENT_STAFF = 72;
const MAX_CONCURRENT_STAFF_EMOTES = 6;
const PATROL_FORMATION_SPACING_PX = 20;
const STAFF_VARIETY_CLEAN_SHEET_KEY = 'staff-variety-clean-sheet';

const ROOM_STAFF_ROLES: Readonly<Record<RoomId, readonly AmbientStaffRole[]>> = {
  command: ['clerk_woman', 'clerk_man'],
  power: ['engineer', 'staff-worker'],
  research: ['staff-scientist', 'clerk_woman', 'clerk_man'],
  factory: ['engineer', 'staff-worker'],
  warehouse: ['staff-worker', 'janitor'],
  security: ['soldier_man', 'soldier_woman', 'staff-guard'],
  rest: ['cook', 'clerk_woman', 'clerk_man'],
  medical: ['medic'],
  granary: ['cook', 'clerk_man', 'clerk_woman'],
  interrogation: ['soldier_woman', 'soldier_man', 'staff-guard'],
  aux_power: ['engineer', 'staff-worker'],
  hangar: ['engineer'],
};

const ROOM_STAFF_TARGET: Readonly<Record<RoomId, number>> = {
  command: 5,
  power: 4,
  research: 6,
  factory: 7,
  warehouse: 5,
  security: 7,
  rest: 4,
  medical: 4,
  granary: 5,
  interrogation: 4,
  aux_power: 4,
  hangar: 6,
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
  walkAnimKey: string;
  workAnimKey: string;
  idleTexKey: string;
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
  patrolSquadId: number;
  patrolSlot: number;
  patrolLeader: AmbientStaffAgent | null;
  ty: number;
  dir: 1 | -1;
  speed: number;
  pauseMs: number;
  emoteCooldownMs: number;
  bobPhase: number;
  baseScaleX: number;
  baseScaleY: number;
  reaction: 'ambient' | 'flee' | 'engage';
  isTemporaryHero?: boolean;
}

interface UndergroundInvaderUnit {
  id: string;
  name: string;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  targetRef: UndergroundInvaderTarget;
  tx: number;
  ty: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  speed: number;
  engageRangePx: number;
  attackCooldownMs: number;
  attackTimerMs: number;
  roomDamage: number;
  dir: 1 | -1;
  waypoints: TileCoord[];
  waypointIndex: number;
  usesAiSheet: boolean;
  surrendered: boolean;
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
  private undergroundInvaderLayer!: Phaser.GameObjects.Container;
  private surfaceBattleLayer!: Phaser.GameObjects.Container;
  private battleHpGraphics!: Phaser.GameObjects.Graphics;
  private liveBattleActive = false;
  private liveWaveIsMidBoss = false;
  private liveWaveIsCounterattack = false;
  private counterattackTimer: Phaser.Time.TimerEvent | null = null;
  private lowHpAlertShown = false;
  private tutorialStage: 0 | 1 | 2 | 3 | 4 = 0;
  private tutorialInitialHintShown = false;
  private turretFireCooldowns: number[] = [];
  private turretSprites: Array<{ img: Phaser.GameObjects.Image; baseX: number } | null> = [];
  private lastShakeAtMs = 0;
  private liveEnemies: Array<{
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    name: string;
    isGiant: boolean;
    isGiantMonster: boolean;
    isR1Villain: boolean;
    isOutpost?: boolean;
    isTurretDefender?: boolean;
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
    id: string;
    name: string;
    specialName: string;
    isGiantSheet: boolean;
    isSentai: boolean;
    isMeleeBias: boolean;
    launching: boolean;
    hp: number;
    maxHp: number;
    atk: number;
    fireCooldownMs: number;
    attackCount: number;
  } | null = null;
  private ambientStaff: AmbientStaffAgent[] = [];
  private undergroundInvaders: UndergroundInvaderTarget[] = [];
  private undergroundInvaderUnits: UndergroundInvaderUnit[] = [];
  private undergroundInvasionActive = false;
  private undergroundInvasionCaptured = 0;
  private undergroundBreachTriggered = false;
  private undergroundBreachDelayMs = 0;
  private undergroundReinforceTimerMs = 0;
  private undergroundCommandAlarmed = false;
  private pendingInvaderSpawns = 0;
  private nextInvaderSpawnCooldownMs = 0;
  private nextInvaderUid = 1;
  private wolverineInterceptCooldownMs = 0;
  private activeStaffEmotes = 0;
  private nextPatrolSquadId = 1;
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
    this.liveWaveIsMidBoss = false;
    this.liveWaveIsCounterattack = false;
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    this.tutorialStage = this.missionId === 1 ? 0 : 4;
    this.tutorialInitialHintShown = false;
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.undergroundInvaders = [];
    this.undergroundInvaderUnits = [];
    this.undergroundInvasionActive = false;
    this.undergroundInvasionCaptured = 0;
    this.undergroundBreachTriggered = false;
    this.undergroundBreachDelayMs = 0;
    this.undergroundReinforceTimerMs = 0;
    this.undergroundCommandAlarmed = false;
    this.pendingInvaderSpawns = 0;
    this.nextInvaderSpawnCooldownMs = 0;
    this.nextInvaderUid = 1;
    this.wolverineInterceptCooldownMs = 0;
    this.activeStaffEmotes = 0;
    this.nextPatrolSquadId = 1;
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

    this.undergroundInvaderLayer = this.add.container(0, 0);
    this.undergroundInvaderLayer.setDepth(4750);

    this.surfaceBattleLayer = this.add.container(0, 0);
    this.surfaceBattleLayer.setDepth(4900);
    this.battleHpGraphics = this.add.graphics().setDepth(9530);

    this.createMarkers();
    this.createTestUnit();
    this.setupCamera();
    this.setupInput();
    this.setupUiBridge();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.counterattackTimer) {
        this.counterattackTimer.remove(false);
        this.counterattackTimer = null;
      }
      this.cleanupUndergroundInvasion();
      this.teardownUiBridge();
    });

    this.emitHudState();
    this.game.events.emit('cutscene:show', {
      header: `★ ${mission.story.chapterTitle}`,
      lines: mission.story.missionIntroLines,
      durationMs: 2800,
    });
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
      if (
        this.liveBattleActive ||
        this.undergroundInvasionActive ||
        this.undergroundInvaderUnits.length > 0
      ) {
        this.updateUndergroundInvasion(delta);
      }
      this.updateAmbientStaff(delta);
      this.updateWolverineLife(delta);
      if (this.liveBattleActive) {
        this.updateLiveSurfaceBattle(delta);
      } else if (this.undergroundInvasionActive || this.undergroundInvaderUnits.length > 0) {
        this.renderLiveBattleHpBars();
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

    if (
      this.missionId === 1 &&
      !this.tutorialInitialHintShown &&
      this.tutorialStage === 0 &&
      this.gameHours >= 1.5 &&
      !this.liveBattleActive &&
      !this.inBattle
    ) {
      this.advanceTutorialHint('init');
    }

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
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    this.liveWaveIsCounterattack = false;
    this.cleanupUndergroundInvasion();
    this.faction = data.faction ?? 'justice';
    this.missionId = data.missionId ?? 1;
    this.gameHours = data.gameHours;
    this.wavesCleared = data.wavesCleared ?? 0;
    this.tutorialStage = this.missionId === 1 && this.wavesCleared === 0 && (data.rooms?.length ?? 0) === 0 ? 0 : 4;
    this.tutorialInitialHintShown = this.tutorialStage >= 4;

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
      this.advanceTutorialHint('hangar');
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
        // 諜報作戰成功時，有機會招募 R1/R2 諜報反派
        const espIds = ['villain_v02', 'villain_v05', 'villain_v07', 'villain_v10'];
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

  /**
   * 修復 staff-variety-sheet（1024x128）中角色跨 128px 格線被切半嘅問題：
   * 掃描每格透明通道找出左右被切開嘅角色半身，無縫拼接並置中貼底重繪至乾淨 8x128x128 貼圖。
   */
  private ensureCleanStaffVarietySheet(): void {
    if (this.textures.exists(STAFF_VARIETY_CLEAN_SHEET_KEY)) return;
    if (!this.textures.exists(STAFF_VARIETY_SHEET_KEY)) return;
    if (typeof document === 'undefined') return;

    try {
      const srcTex = this.textures.get(STAFF_VARIETY_SHEET_KEY);
      const srcImg = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
      if (!srcImg) return;

      const imgW =
        srcImg instanceof HTMLImageElement ? srcImg.naturalWidth || srcImg.width : srcImg.width;
      const imgH =
        srcImg instanceof HTMLImageElement ? srcImg.naturalHeight || srcImg.height : srcImg.height;
      const cellCount = 8;
      const cellW = Math.floor(imgW / cellCount);
      const cellH = imgH;
      if (cellW < 32 || cellH < 32) return;

      const probeCanvas = document.createElement('canvas');
      probeCanvas.width = imgW;
      probeCanvas.height = imgH;
      const probeCtx = probeCanvas.getContext('2d');
      if (!probeCtx) return;
      probeCtx.clearRect(0, 0, imgW, imgH);
      probeCtx.drawImage(srcImg, 0, 0);
      const imgData = probeCtx.getImageData(0, 0, imgW, imgH).data;

      interface HorizontalSpan {
        start: number;
        end: number;
      }
      interface SpriteFragment {
        cell: number;
        span: HorizontalSpan;
      }

      const cellIslands: HorizontalSpan[][] = [];
      for (let c = 0; c < cellCount; c += 1) {
        const cellOffsetX = c * cellW;
        const rawSpans: HorizontalSpan[] = [];
        let inSpan = false;
        let spanStart = 0;
        for (let lx = 0; lx < cellW; lx += 1) {
          const gx = cellOffsetX + lx;
          let colOpaque = false;
          for (let y = 0; y < cellH; y += 1) {
            const alpha = imgData[(y * imgW + gx) * 4 + 3] ?? 0;
            if (alpha > 16) {
              colOpaque = true;
              break;
            }
          }
          if (colOpaque && !inSpan) {
            inSpan = true;
            spanStart = lx;
          } else if (!colOpaque && inSpan) {
            rawSpans.push({ start: spanStart, end: lx - 1 });
            inSpan = false;
          }
        }
        if (inSpan) {
          rawSpans.push({ start: spanStart, end: cellW - 1 });
        }

        const merged: HorizontalSpan[] = [];
        for (const sp of rawSpans) {
          const prev = merged[merged.length - 1];
          if (prev && sp.start - prev.end <= 4) {
            prev.end = sp.end;
          } else {
            merged.push({ start: sp.start, end: sp.end });
          }
        }
        cellIslands.push(merged.filter((sp) => sp.end - sp.start + 1 >= 3));
      }

      let multiIslandMidCells = 0;
      for (let c = 1; c < cellCount - 1; c += 1) {
        const list = cellIslands[c];
        if (list && list.length >= 2) {
          multiIslandMidCells += 1;
        }
      }
      const needsStitching = multiIslandMidCells >= 4;

      const cleanTex = this.textures.createCanvas(
        STAFF_VARIETY_CLEAN_SHEET_KEY,
        cellCount * cellW,
        cellH
      );
      if (!cleanTex) return;
      const destCtx = cleanTex.getContext();
      destCtx.imageSmoothingEnabled = false;
      destCtx.clearRect(0, 0, cellCount * cellW, cellH);

      for (let i = 0; i < cellCount; i += 1) {
        const parts: SpriteFragment[] = [];
        const currList = cellIslands[i] ?? [];
        if (needsStitching) {
          if (i === 0 || i === 1) {
            const first = currList[0];
            if (first) parts.push({ cell: i, span: first });
          } else {
            const prevList = cellIslands[i - 1] ?? [];
            if (prevList.length >= 2) {
              const leftHalf = prevList[prevList.length - 1];
              if (leftHalf) parts.push({ cell: i - 1, span: leftHalf });
            }
            const rightHalf = currList[0];
            if (rightHalf) parts.push({ cell: i, span: rightHalf });
          }
        } else if (currList.length > 0) {
          const first = currList[0];
          const last = currList[currList.length - 1];
          if (first && last) {
            parts.push({ cell: i, span: { start: first.start, end: last.end } });
          }
        }

        if (parts.length === 0) {
          destCtx.drawImage(
            probeCanvas,
            i * cellW,
            0,
            cellW,
            cellH,
            i * cellW,
            0,
            cellW,
            cellH
          );
        } else {
          let totalW = 0;
          let maxOpaqueY = 0;
          for (const p of parts) {
            totalW += p.span.end - p.span.start + 1;
            const baseGx = p.cell * cellW;
            for (let lx = p.span.start; lx <= p.span.end; lx += 1) {
              const gx = baseGx + lx;
              for (let y = cellH - 1; y > maxOpaqueY; y -= 1) {
                const alpha = imgData[(y * imgW + gx) * 4 + 3] ?? 0;
                if (alpha > 16) {
                  maxOpaqueY = y;
                  break;
                }
              }
            }
          }
          const copyH = Math.min(cellH, maxOpaqueY + 1);
          const destY = cellH - copyH;
          let curX = i * cellW + Math.floor((cellW - totalW) / 2);
          for (const p of parts) {
            const partW = p.span.end - p.span.start + 1;
            destCtx.drawImage(
              probeCanvas,
              p.cell * cellW + p.span.start,
              0,
              partW,
              copyH,
              curX,
              destY,
              partW,
              copyH
            );
            curX += partW;
          }
        }
        cleanTex.add(i, 0, i * cellW, 0, cellW, cellH);
      }

      cleanTex.refresh();
      cleanTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    } catch {
      // Fallback safely to original staff-variety-sheet if canvas pixel read is unavailable
    }
  }

  private spawnAmbientStaff(): void {
    this.ensureCleanStaffVarietySheet();
    this.staffLayer.removeAll(true);
    this.ambientStaff = [];
    this.activeStaffEmotes = 0;
    this.nextPatrolSquadId = 1;

    const starterCivilians: readonly AmbientStaffRole[] = [
      'clerk_woman',
      'staff-scientist',
      'engineer',
      'cook',
      'janitor',
      'clerk_man',
    ];
    const floors = [1, 1, 2, 1, 2, 2];
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const cols = [
      centerTx - 2,
      centerTx + 1,
      centerTx - 2,
      centerTx - 1,
      centerTx,
      centerTx + 1,
    ];
    for (let i = 0; i < floors.length; i += 1) {
      const ty = floors[i]!;
      const desiredTx = cols[i]!;
      const tx = this.mapSystem.canWalkOn(desiredTx, ty) ? desiredTx : centerTx;
      const role = starterCivilians[i % starterCivilians.length]!;
      this.addAmbientStaffMember(tx, ty, role, i, null);
    }

    // 初始 2 人保安巡邏對沿 B1 走廊巡行
    const patrolTx = this.mapSystem.canWalkOn(centerTx + 1, 1) ? centerTx + 1 : centerTx;
    this.spawnPatrolSquad(patrolTx, 1, 2, null, ROOM_STAFF_ROLES.security, floors.length);

    this.syncAmbientStaffPopulation();
  }

  private addAmbientStaffMember(
    tx: number,
    ty: number,
    roleKey: AmbientStaffRole,
    seedIdx: number,
    homeRoomId: number | null = null,
    patrolSquadId = -1,
    patrolSlot = 0,
    patrolLeader: AmbientStaffAgent | null = null
  ): AmbientStaffAgent | null {
    if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) return null;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    let x = pos.x + ((seedIdx % 5) - 2) * 10;
    if (patrolLeader !== null) {
      const candidateX = patrolLeader.sprite.x - patrolLeader.dir * (patrolSlot * PATROL_FORMATION_SPACING_PX);
      const candidateTx = Math.floor((candidateX - this.mapOriginX) / tw);
      x = this.mapSystem.canWalkOn(candidateTx, ty) ? candidateX : patrolLeader.sprite.x;
    }

    const visual = resolveStaffSpriteVisual(this.textures, roleKey);
    if (visual.isVarietySheet) {
      this.ensureCleanStaffVarietySheet();
    }
    const spriteTexKey =
      visual.isVarietySheet && this.textures.exists(STAFF_VARIETY_CLEAN_SHEET_KEY)
        ? STAFF_VARIETY_CLEAN_SHEET_KEY
        : visual.textureKey;
    const combatRoleId = ambientRoleToStaffRoleId(roleKey);
    const combatSpec = getStaffCombatSpec(combatRoleId);
    const walkAnimKey = visual.useLegacyAiSheet
      ? `${visual.legacyRole}-ai-walk`
      : `${visual.legacyRole}-walk`;
    const workAnimKey = `${visual.legacyRole}-ai-work`;
    const idleTexKey = `${visual.legacyRole}-0`;

    const shadow = this.add
      .image(x, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(0.9);
    const spr =
      visual.isVarietySheet || visual.useLegacyAiSheet
        ? this.add
            .sprite(x, floorY, spriteTexKey, visual.frame)
            .setOrigin(0.5, 1)
            .setDisplaySize(46, 46)
        : this.add
            .sprite(x, floorY, spriteTexKey, visual.frame)
            .setOrigin(0.5, 1)
            .setScale(1.35);

    if (!visual.isVarietySheet && this.anims.exists(walkAnimKey)) {
      spr.play(walkAnimKey);
    }
    this.staffLayer.add([shadow, spr]);

    const speedJitter = (seedIdx % 3) * 4 - 2;
    const dir: 1 | -1 = patrolLeader !== null ? patrolLeader.dir : seedIdx % 2 === 0 ? 1 : -1;
    const speed =
      patrolLeader !== null
        ? patrolLeader.speed
        : Math.max(22, combatSpec.moveSpeed + speedJitter);
    const pauseMs =
      patrolLeader !== null
        ? patrolLeader.pauseMs
        : patrolSquadId >= 0
          ? (seedIdx % 2) * 200
          : (seedIdx % 4) * 400;
    spr.setFlipX(dir < 0);

    const agent: AmbientStaffAgent = {
      sprite: spr,
      shadow,
      roleKey,
      combatRoleId,
      legacyRole: visual.legacyRole,
      walkAnimKey,
      workAnimKey,
      idleTexKey,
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
      patrolSquadId,
      patrolSlot,
      patrolLeader,
      ty,
      dir,
      speed,
      pauseMs,
      emoteCooldownMs: 5200 + (seedIdx % 6) * 1400,
      bobPhase: seedIdx * 1.37,
      baseScaleX: spr.scaleX,
      baseScaleY: spr.scaleY,
      reaction: 'ambient',
    };
    this.ambientStaff.push(agent);
    return agent;
  }

  private spawnPatrolSquad(
    tx: number,
    ty: number,
    squadSize: number,
    homeRoomId: number | null,
    roles: readonly AmbientStaffRole[],
    seedBase: number
  ): number {
    if (squadSize <= 0 || this.ambientStaff.length >= MAX_AMBIENT_STAFF) return 0;
    const squadId = this.nextPatrolSquadId;
    this.nextPatrolSquadId += 1;

    const leaderRole = roles[seedBase % roles.length]!;
    const leader = this.addAmbientStaffMember(
      tx,
      ty,
      leaderRole,
      seedBase,
      homeRoomId,
      squadId,
      0,
      null
    );
    if (!leader) return 0;

    let spawned = 1;
    for (let slot = 1; slot < squadSize; slot += 1) {
      if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) break;
      const role = roles[(seedBase + slot) % roles.length]!;
      const member = this.addAmbientStaffMember(
        tx,
        ty,
        role,
        seedBase + slot,
        homeRoomId,
        squadId,
        slot,
        leader
      );
      if (member) spawned += 1;
    }
    return spawned;
  }

  /**
   * 隨基地擴建動態配置各房型專屬人手（上限 MAX_AMBIENT_STAFF = 72，每房 4–8 人）：
   * 司令=事務員、研究=研究員+事務員、工場=技師+作業員、保健=醫護、糧庫/保養=廚師+事務員、
   * 倉庫=作業員+清潔員、格納庫=技師、保安=2/3 人士兵巡邏編隊沿走廊巡行。
   */
  private syncAmbientStaffPopulation(): void {
    // 清理已拆除房間對應人員，釋放人員上限
    for (let i = this.ambientStaff.length - 1; i >= 0; i -= 1) {
      const agent = this.ambientStaff[i]!;
      if (agent.homeRoomId === null) continue;
      let exists = false;
      for (let r = 0; r < this.roomSystem.rooms.length; r += 1) {
        if (this.roomSystem.rooms[r]!.id === agent.homeRoomId) {
          exists = true;
          break;
        }
      }
      if (!exists) {
        agent.sprite.destroy();
        agent.shadow.destroy();
        this.ambientStaff.splice(i, 1);
      }
    }

    if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) return;

    for (let r = 0; r < this.roomSystem.rooms.length; r += 1) {
      if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) break;
      const room = this.roomSystem.rooms[r]!;
      if (room.status === 'constructing') continue;

      let existingCount = 0;
      for (let i = 0; i < this.ambientStaff.length; i += 1) {
        if (this.ambientStaff[i]!.homeRoomId === room.id) existingCount += 1;
      }

      const targetForRoom = ROOM_STAFF_TARGET[room.type];
      if (existingCount >= targetForRoom) continue;

      const bottomTy = room.ty + room.height - 1;
      const spawnTy = this.mapSystem.canWalkOn(room.tx, bottomTy) ? bottomTy : room.ty;
      if (!this.mapSystem.canWalkOn(room.tx, spawnTy)) continue;

      const pool = ROOM_STAFF_ROLES[room.type];
      let needed = Math.min(targetForRoom - existingCount, MAX_AMBIENT_STAFF - this.ambientStaff.length);

      if (room.type === 'security') {
        // 保安室派出 3 人／2 人士兵編隊巡邏走廊（預設 7 人 = 3 + 2 + 2）
        let squadIdx = 0;
        while (needed > 0 && this.ambientStaff.length < MAX_AMBIENT_STAFF) {
          const squadSize = needed >= 3 && squadIdx === 0 ? 3 : needed >= 2 ? 2 : 1;
          const candidateTx = room.tx + ((room.id + squadIdx) % room.width);
          const spawnTx = this.mapSystem.canWalkOn(candidateTx, spawnTy) ? candidateTx : room.tx;
          const added = this.spawnPatrolSquad(
            spawnTx,
            spawnTy,
            squadSize,
            room.id,
            pool,
            room.id * 7 + existingCount + squadIdx * 3
          );
          if (added <= 0) break;
          existingCount += added;
          needed -= added;
          squadIdx += 1;
        }
      } else {
        for (let k = 0; k < needed; k += 1) {
          if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) break;
          const slotIdx = existingCount + k;
          const role = pool[(room.id + slotIdx) % pool.length]!;
          const candidateTx = room.tx + (slotIdx % room.width);
          const spawnTx = this.mapSystem.canWalkOn(candidateTx, spawnTy) ? candidateTx : room.tx;
          this.addAmbientStaffMember(
            spawnTx,
            spawnTy,
            role,
            room.id * 11 + slotIdx,
            room.id
          );
        }
      }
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

  /**
   * 地下入侵戰鬥：敵軍突擊小隊（3–5 人）突破入口，沿電梯／樓梯侵入 B1–B3 走廊並向司令室推進。
   */
  public spawnUndergroundInvasionSquad(requestedCount?: number): number {
    const capRemaining =
      UNDERGROUND_INVASION_CONFIG.MAX_ACTIVE_INVADERS -
      (this.undergroundInvaderUnits.length + this.pendingInvaderSpawns);
    if (capRemaining <= 0) return 0;

    const minSz = UNDERGROUND_INVASION_CONFIG.MIN_SQUAD_SIZE;
    const maxSz = UNDERGROUND_INVASION_CONFIG.MAX_SQUAD_SIZE;
    const desired =
      requestedCount !== undefined
        ? Math.max(1, Math.min(maxSz, requestedCount))
        : minSz + Math.floor(this.rng() * (maxSz - minSz + 1));
    const count = Math.min(desired, capRemaining);
    if (count <= 0) return 0;

    if (!this.undergroundInvasionActive) {
      this.undergroundInvasionActive = true;
      this.undergroundInvasionCaptured = 0;
      this.undergroundCommandAlarmed = false;
    }

    this.spawnSingleUndergroundInvader(this.undergroundInvaderUnits.length);
    this.pendingInvaderSpawns += Math.max(0, count - 1);
    this.nextInvaderSpawnCooldownMs = UNDERGROUND_INVASION_CONFIG.STAGGER_SPAWN_MS;
    this.spawnUndergroundHeroInterceptor();

    audioSystem.playSfx('alert');
    this.lastMessage = `🚨 敵軍突擊小隊（${count} 人）突破入口，正沿電梯與樓梯向地底推進！`;
    this.game.events.emit('cutscene:show', '🚨 警報！敵軍突擊小隊突破入口入侵地底！');
    this.emitHudState();
    return count;
  }

  private spawnUndergroundHeroInterceptor(): void {
    if (this.ambientStaff.some((a) => a.isTemporaryHero)) return;
    if (this.testUnit && this.testUnit.visible) return;
    if (this.ambientStaff.length >= MAX_AMBIENT_STAFF) return;

    const surfaceIds = new Set(this.liveDefenders.map((d) => d.id));
    const reserveHero = this.personnelSystem
      .getActiveRoster()
      .find(
        (u) =>
          (u.category === 'hero' || u.category === 'commander') &&
          u.hp > 0 &&
          !surfaceIds.has(u.id)
      );
    if (!reserveHero) return;

    const centerTx = Math.floor(this.mapSystem.width / 2);
    const commandRoom = this.roomSystem.rooms.find(
      (r) => r.type === 'command' && r.status !== 'constructing'
    );
    let spawnTx = this.mapSystem.canWalkOn(centerTx - 1, 1) ? centerTx - 1 : centerTx;
    let spawnTy = 1;
    if (commandRoom) {
      const cTy = commandRoom.ty + commandRoom.height - 1;
      if (this.mapSystem.canWalkOn(commandRoom.tx, cTy)) {
        spawnTx = commandRoom.tx;
        spawnTy = cTy;
      }
    }

    const pos = crossTileToWorld(spawnTx, spawnTy, this.mapOriginX, this.mapOriginY);
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    const heroTier = STAFF_COMBAT_TIERS.hero;
    const r1Frame = getR1HeroSheetFrame(reserveHero.id);
    const hasR1Sheet = r1Frame !== undefined && this.textures.exists(R1_HEROES_SHEET_KEY);
    const hasWolvSheet = this.textures.exists('wolverine-sheet');
    const hasGuardSheet = this.textures.exists('staff-guard-sheet');

    const shadow = this.add
      .image(pos.x, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(1.1);

    let spr: Phaser.GameObjects.Sprite;
    let isVarietySheet = false;
    let useLegacyAiSheet = false;
    let walkAnimKey = 'staff-guard-walk';
    let workAnimKey = 'staff-guard-ai-work';
    let idleTexKey = 'staff-guard-0';

    if (hasR1Sheet && r1Frame !== undefined) {
      spr = this.add
        .sprite(pos.x, floorY, R1_HEROES_SHEET_KEY, r1Frame)
        .setOrigin(0.5, 1)
        .setDisplaySize(52, 52);
      isVarietySheet = true;
    } else if (
      isR2HeroId(reserveHero.id) &&
      this.textures.exists(`sprite-${reserveHero.id}-walk-0`)
    ) {
      spr = this.add
        .sprite(pos.x, floorY, `sprite-${reserveHero.id}-walk-0`)
        .setOrigin(0.5, 1)
        .setDisplaySize(48, 48);
      walkAnimKey = `${reserveHero.id}-walk`;
      workAnimKey = `${reserveHero.id}-walk`;
      idleTexKey = `sprite-${reserveHero.id}-walk-0`;
      if (this.anims.exists(walkAnimKey)) {
        spr.play(walkAnimKey);
      }
    } else if (hasWolvSheet) {
      spr = this.add
        .sprite(pos.x, floorY, 'wolverine-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(48, 48);
      walkAnimKey = 'wolv-run';
      workAnimKey = 'wolv-idle';
      useLegacyAiSheet = true;
      spr.play('wolv-idle');
    } else if (hasGuardSheet) {
      spr = this.add
        .sprite(pos.x, floorY, 'staff-guard-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(46, 46);
      walkAnimKey = 'staff-guard-ai-walk';
      useLegacyAiSheet = true;
      spr.play(walkAnimKey);
    } else {
      spr = this.add
        .sprite(pos.x, floorY, 'staff-guard-0')
        .setOrigin(0.5, 1)
        .setScale(1.4);
    }

    this.staffLayer.add([shadow, spr]);
    const agent: AmbientStaffAgent = {
      sprite: spr,
      shadow,
      roleKey: 'staff-guard',
      combatRoleId: 'hero',
      legacyRole: 'staff-guard',
      walkAnimKey,
      workAnimKey,
      idleTexKey,
      isVarietySheet,
      useLegacyAiSheet,
      combatTier: 'hero',
      behavior: 'engage',
      hp: heroTier.baseHp,
      maxHp: heroTier.baseHp,
      atk: heroTier.baseAtk,
      def: heroTier.baseDef,
      engageRangePx: heroTier.engageRangePx,
      attackCooldownMs: heroTier.attackCooldownMs,
      attackTimerMs: 0,
      homeRoomId: null,
      patrolSquadId: -1,
      patrolSlot: 0,
      patrolLeader: null,
      ty: spawnTy,
      dir: 1,
      speed: heroTier.moveSpeed,
      pauseMs: 0,
      emoteCooldownMs: 3000,
      bobPhase: 0.5,
      baseScaleX: spr.scaleX,
      baseScaleY: spr.scaleY,
      reaction: 'engage',
      isTemporaryHero: true,
    };
    this.ambientStaff.push(agent);
  }

  private removeTemporaryHeroInterceptors(): void {
    for (let i = this.ambientStaff.length - 1; i >= 0; i -= 1) {
      const agent = this.ambientStaff[i]!;
      if (agent.isTemporaryHero) {
        agent.sprite.destroy();
        agent.shadow.destroy();
        this.ambientStaff.splice(i, 1);
      }
    }
  }

  private findUndergroundInvasionGoal(slotIdx: number): TileCoord {
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const commandRoom = this.roomSystem.rooms.find(
      (r) => r.type === 'command' && r.status !== 'constructing'
    );
    if (commandRoom) {
      const goalTy = commandRoom.ty + commandRoom.height - 1;
      const goalTx = commandRoom.tx + (slotIdx % Math.max(1, commandRoom.width));
      if (this.mapSystem.canWalkOn(goalTx, goalTy)) {
        return { tx: goalTx, ty: goalTy };
      }
      return { tx: commandRoom.tx, ty: commandRoom.ty };
    }

    const shallowRooms = this.roomSystem.rooms.filter(
      (r) => r.status !== 'constructing' && r.ty >= 1 && r.ty <= 3
    );
    if (shallowRooms.length > 0) {
      const pickedRoom = shallowRooms[slotIdx % shallowRooms.length]!;
      const goalTy = pickedRoom.ty + pickedRoom.height - 1;
      const goalTx = pickedRoom.tx + Math.floor(pickedRoom.width / 2);
      if (this.mapSystem.canWalkOn(goalTx, goalTy)) {
        return { tx: goalTx, ty: goalTy };
      }
    }

    const candidates: TileCoord[] = [];
    const maxTy = Math.min(3, this.mapSystem.height - 2);
    for (let ty = 1; ty <= maxTy; ty += 1) {
      for (let tx = 1; tx < this.mapSystem.width - 1; tx += 1) {
        if (this.mapSystem.canWalkOn(tx, ty)) {
          candidates.push({ tx, ty });
        }
      }
    }
    if (candidates.length > 0) {
      candidates.sort(
        (a, b) =>
          Math.abs(b.tx - centerTx) + b.ty * 2 - (Math.abs(a.tx - centerTx) + a.ty * 2)
      );
      const topSpan = Math.min(4, candidates.length);
      return candidates[slotIdx % topSpan]!;
    }
    return { tx: centerTx, ty: 1 };
  }

  private findUndergroundPath(start: TileCoord, goal: TileCoord): TileCoord[] {
    const width = this.mapSystem.width;
    const runBfs = (requireVerticalStructure: boolean): TileCoord[] | null => {
      const startKey = start.ty * width + start.tx;
      const goalKey = goal.ty * width + goal.tx;
      if (startKey === goalKey) return [goal];

      const queue: TileCoord[] = [start];
      const visited = new Set<number>([startKey]);
      const parent = new Map<number, TileCoord>();
      let head = 0;

      while (head < queue.length) {
        const curr = queue[head]!;
        head += 1;
        const currTile = this.mapSystem.getTile(curr.tx, curr.ty);
        if (!currTile) continue;

        const neighbors: TileCoord[] = [
          { tx: curr.tx - 1, ty: curr.ty },
          { tx: curr.tx + 1, ty: curr.ty },
          { tx: curr.tx, ty: curr.ty + 1 },
          { tx: curr.tx, ty: curr.ty - 1 },
        ];

        for (const next of neighbors) {
          if (!this.mapSystem.canWalkOn(next.tx, next.ty)) continue;
          const nKey = next.ty * width + next.tx;
          if (visited.has(nKey)) continue;

          if (next.ty !== curr.ty && requireVerticalStructure) {
            const nextTile = this.mapSystem.getTile(next.tx, next.ty);
            const isVerticalLink =
              currTile.structure === 'elevator' ||
              currTile.structure === 'stairs' ||
              nextTile?.structure === 'elevator' ||
              nextTile?.structure === 'stairs' ||
              (curr.ty === 0 && next.ty === 1);
            if (!isVerticalLink) continue;
          }

          visited.add(nKey);
          parent.set(nKey, curr);
          if (nKey === goalKey) {
            const path: TileCoord[] = [];
            let step: TileCoord | undefined = next;
            while (step && !(step.tx === start.tx && step.ty === start.ty)) {
              path.push(step);
              step = parent.get(step.ty * width + step.tx);
            }
            path.reverse();
            return path;
          }
          queue.push(next);
        }
      }
      return null;
    };

    return (
      runBfs(true) ??
      runBfs(false) ?? [
        { tx: start.tx, ty: goal.ty },
        { tx: goal.tx, ty: goal.ty },
      ]
    );
  }

  private spawnSingleUndergroundInvader(slotIdx: number): boolean {
    if (this.undergroundInvaderUnits.length >= UNDERGROUND_INVASION_CONFIG.MAX_ACTIVE_INVADERS) {
      return false;
    }

    const centerTx = Math.floor(this.mapSystem.width / 2);
    let spawnTile: TileCoord = { tx: centerTx, ty: 0 };
    if (!this.mapSystem.canWalkOn(spawnTile.tx, spawnTile.ty)) {
      spawnTile = this.mapSystem.canWalkOn(centerTx - 1, 0)
        ? { tx: centerTx - 1, ty: 0 }
        : { tx: centerTx, ty: 1 };
    }

    const spec = getUndergroundInvaderSpec(slotIdx, this.wavesCleared + 1);
    const pos = crossTileToWorld(spawnTile.tx, spawnTile.ty, this.mapOriginX, this.mapOriginY);
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    const jitterX = ((slotIdx % 3) - 1) * 8;
    const spawnX = pos.x + jitterX;

    const hasTrooperSheet = this.textures.exists('enemy-trooper-sheet');
    const trooperDisplayH = 44;
    const trooperDisplayW = Math.round((144 / 112) * trooperDisplayH);

    const shadow = this.add
      .image(spawnX, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(0.9);

    let spr: Phaser.GameObjects.Sprite;
    if (hasTrooperSheet) {
      spr = this.add
        .sprite(spawnX, floorY, 'enemy-trooper-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(trooperDisplayW, trooperDisplayH);
      if (this.anims.exists('enemy-trooper-ai-walk')) {
        spr.play('enemy-trooper-ai-walk');
      }
    } else {
      spr = this.add
        .sprite(spawnX, floorY, 'enemy-trooper-0')
        .setOrigin(0.5, 1)
        .setScale(1.4);
      if (this.anims.exists('enemy-trooper-walk')) {
        spr.play('enemy-trooper-walk');
      }
    }

    this.undergroundInvaderLayer.add([shadow, spr]);

    const uid = `ug_inv_${this.nextInvaderUid}`;
    this.nextInvaderUid += 1;
    const goal = this.findUndergroundInvasionGoal(slotIdx);
    const waypoints = this.findUndergroundPath(spawnTile, goal);

    const targetRef: UndergroundInvaderTarget = {
      id: uid,
      x: spawnX,
      ty: spawnTile.ty,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      atk: spec.atk,
    };

    const unit: UndergroundInvaderUnit = {
      id: uid,
      name: spec.name,
      sprite: spr,
      shadow,
      targetRef,
      tx: spawnTile.tx,
      ty: spawnTile.ty,
      x: spawnX,
      y: floorY,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      atk: spec.atk,
      def: spec.def,
      speed: spec.moveSpeed,
      engageRangePx: spec.engageRangePx,
      attackCooldownMs: spec.attackCooldownMs,
      attackTimerMs: 350,
      roomDamage: spec.roomDamage,
      dir: -1,
      waypoints,
      waypointIndex: 0,
      usesAiSheet: hasTrooperSheet,
      surrendered: false,
    };

    this.undergroundInvaderUnits.push(unit);
    this.setUndergroundInvaders(this.undergroundInvaderUnits.map((u) => u.targetRef));
    return true;
  }

  private spawnUndergroundDeathFx(x: number, y: number): void {
    const hasAnimExplosion =
      this.textures.exists('fx-explosion-sheet') && this.anims.exists('fx-explosion-anim');
    if (hasAnimExplosion) {
      const blast = this.add
        .sprite(x, y - 18, 'fx-explosion-sheet', 0)
        .setDepth(9525)
        .setScale(0.28);
      blast.play('fx-explosion-anim');
      blast.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        if (blast.active) blast.destroy();
      });
    } else {
      const puff = this.add
        .image(x, y - 18, 'fx-explosion-puff')
        .setDepth(9525)
        .setScale(0.85);
      this.tweens.add({
        targets: puff,
        scaleX: 1.3,
        scaleY: 1.3,
        alpha: 0,
        duration: 320,
        ease: 'Cubic.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
    this.spawnSparkBurst(x, y - 18, false);
  }

  private spawnSurrenderFx(x: number, y: number): void {
    if (this.textures.exists('fx-surrender-flag')) {
      const flag = this.add
        .image(x, y - 34, 'fx-surrender-flag')
        .setDepth(9560)
        .setScale(1.3);
      this.tweens.add({
        targets: flag,
        y: y - 58,
        alpha: 0,
        duration: 1200,
        ease: 'Cubic.easeOut',
        onComplete: () => flag.destroy(),
      });
    }
    const lbl = this.add
      .text(x, y - 52, '投降！俘虜送往尋問室', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '10px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9565);
    this.tweens.add({
      targets: lbl,
      y: y - 78,
      alpha: 0,
      duration: 1400,
      ease: 'Cubic.easeOut',
      onComplete: () => lbl.destroy(),
    });
  }

  private updateUndergroundInvasion(delta: number): void {
    // 1. 地面戰進行中觸發初始地下突破＋長戰定期增援（反攻據點模式不觸發地下入侵）
    if (this.liveBattleActive && !this.liveWaveIsCounterattack) {
      if (!this.undergroundBreachTriggered) {
        this.undergroundBreachDelayMs -= delta;
        if (this.undergroundBreachDelayMs <= 0) {
          this.undergroundBreachTriggered = true;
          this.spawnUndergroundInvasionSquad();
        }
      } else if (
        this.undergroundInvaderUnits.length === 0 &&
        this.pendingInvaderSpawns === 0
      ) {
        this.undergroundReinforceTimerMs -= delta;
        if (this.undergroundReinforceTimerMs <= 0) {
          this.undergroundReinforceTimerMs = UNDERGROUND_INVASION_CONFIG.REINFORCE_INTERVAL_MS;
          this.spawnUndergroundInvasionSquad(UNDERGROUND_INVASION_CONFIG.MIN_SQUAD_SIZE);
        }
      }
    }

    // 2. 分批投放剩餘突破步兵，避免同幀重疊
    if (this.pendingInvaderSpawns > 0) {
      this.nextInvaderSpawnCooldownMs -= delta;
      if (this.nextInvaderSpawnCooldownMs <= 0) {
        this.nextInvaderSpawnCooldownMs = UNDERGROUND_INVASION_CONFIG.STAGGER_SPAWN_MS;
        this.pendingInvaderSpawns -= 1;
        this.spawnSingleUndergroundInvader(this.undergroundInvaderUnits.length);
      }
    }

    if (this.undergroundInvaderUnits.length === 0 && !this.undergroundInvasionActive) {
      return;
    }

    const dt = delta * 0.001;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const hasInterrogation = this.roomSystem.rooms.some(
      (r) => r.type === 'interrogation' && r.status !== 'constructing'
    );

    for (let i = this.undergroundInvaderUnits.length - 1; i >= 0; i -= 1) {
      const inv = this.undergroundInvaderUnits[i]!;

      // 同步來自保安／英雄於 updateStaffInvasionReaction 造成嘅傷害
      if (inv.targetRef.hp < inv.hp) {
        inv.hp = inv.targetRef.hp;
        this.applyUnitHitFeedback(
          inv.sprite,
          inv.shadow,
          -inv.dir,
          false,
          inv.usesAiSheet ? 'enemy-trooper-ai-hit' : undefined,
          inv.usesAiSheet ? 'enemy-trooper-ai-walk' : undefined
        );
      }

      // 最後一名入侵者低血或瀕死時有機會投降被俘
      const isLastInvader =
        this.undergroundInvaderUnits.length === 1 && this.pendingInvaderSpawns === 0;
      if (isLastInvader && !inv.surrendered && inv.hp <= inv.maxHp * 0.28) {
        const surrenderChance =
          UNDERGROUND_INVASION_CONFIG.SURRENDER_CHANCE +
          (hasInterrogation ? UNDERGROUND_INVASION_CONFIG.INTERROGATION_SURRENDER_BONUS : 0);
        if (this.rng() < surrenderChance) {
          inv.surrendered = true;
          this.undergroundInvasionCaptured += 1;
          this.spawnSurrenderFx(inv.x, inv.y);
          audioSystem.playSfx('treasure');
          this.game.events.emit('underground:invaderCaptured', {
            id: inv.id,
            name: inv.name,
          });
          inv.sprite.destroy();
          inv.shadow.destroy();
          this.undergroundInvaderUnits.splice(i, 1);
          continue;
        }
      }

      if (inv.hp <= 0) {
        this.spawnUndergroundDeathFx(inv.x, inv.y);
        audioSystem.playSfx('explosion');
        inv.sprite.destroy();
        inv.shadow.destroy();
        this.undergroundInvaderUnits.splice(i, 1);
        continue;
      }

      if (inv.attackTimerMs > 0) {
        inv.attackTimerMs = Math.max(0, inv.attackTimerMs - delta);
      }

      // 尋覓同樓層射程內嘅基地人員（優先迎戰保安／英雄，其次攻擊受困文職）
      let staffTarget: AmbientStaffAgent | null = null;
      let bestScore = Infinity;
      for (let s = 0; s < this.ambientStaff.length; s += 1) {
        const agent = this.ambientStaff[s]!;
        if (!agent.sprite.visible || agent.hp <= 0 || agent.ty !== inv.ty) continue;
        const dist = Math.abs(agent.sprite.x - inv.x);
        const maxRange = agent.behavior === 'engage' ? inv.engageRangePx : 68;
        if (dist > maxRange) continue;
        const score = dist + (agent.behavior === 'engage' ? 0 : 120);
        if (score < bestScore) {
          bestScore = score;
          staffTarget = agent;
        }
      }

      if (staffTarget) {
        const faceDir: 1 | -1 = staffTarget.sprite.x >= inv.x ? 1 : -1;
        inv.dir = faceDir;
        inv.sprite.setFlipX(faceDir > 0);
        if (inv.attackTimerMs <= 0) {
          inv.attackTimerMs = inv.attackCooldownMs;
          if (inv.usesAiSheet) {
            this.playOneShotAnim(inv.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
          }
          this.spawnMuzzleFlash(inv.x + faceDir * 16, inv.y - 24, faceDir, 0.15);
          this.spawnSparkBurst(staffTarget.sprite.x, staffTarget.sprite.y - 22, false);
          const dmg = Math.max(4, Math.round(inv.atk - staffTarget.def * 0.35));
          staffTarget.hp = Math.max(0, staffTarget.hp - dmg);
          const hitSprite = staffTarget.sprite;
          hitSprite.setTintFill(PALETTE_HEX.PURE_WHITE);
          this.time.delayedCall(100, () => {
            if (hitSprite.active) hitSprite.clearTint();
          });
          if (staffTarget.hp <= 0) {
            this.spawnSparkBurst(staffTarget.sprite.x, staffTarget.sprite.y - 18, false);
            if (staffTarget.isTemporaryHero) {
              const idx = this.ambientStaff.indexOf(staffTarget);
              staffTarget.sprite.destroy();
              staffTarget.shadow.destroy();
              if (idx >= 0) this.ambientStaff.splice(idx, 1);
            } else {
              staffTarget.sprite.setVisible(false);
              staffTarget.shadow.setVisible(false);
              staffTarget.reaction = 'ambient';
            }
          }
        }
        inv.targetRef.x = inv.x;
        inv.targetRef.ty = inv.ty;
        inv.targetRef.hp = inv.hp;
        continue;
      }

      // 抵達司令室：拉響警報並破壞基地司令室！
      const currentRoom = this.roomSystem.getRoomAt(inv.tx, inv.ty);
      if (currentRoom && currentRoom.status !== 'constructing' && currentRoom.type === 'command') {
        if (!this.undergroundCommandAlarmed) {
          this.undergroundCommandAlarmed = true;
          audioSystem.playSfx('alarm');
          this.triggerSubtleShake('heavy');
          this.economySystem.addFunds(-UNDERGROUND_INVASION_CONFIG.COMMAND_BREACH_FUNDS_PENALTY);
          this.lastMessage = `🚨 警報！敵軍突入司令室！緊急修復費 -${UNDERGROUND_INVASION_CONFIG.COMMAND_BREACH_FUNDS_PENALTY} 萬！`;
          this.game.events.emit('cutscene:show', '🚨 警報！敵軍突入司令室！基地受損！');
          this.emitHudState();
        }
        if (inv.attackTimerMs <= 0) {
          inv.attackTimerMs = inv.attackCooldownMs;
          if (inv.usesAiSheet) {
            this.playOneShotAnim(inv.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
          }
          this.roomSystem.damageRoomAt(
            inv.tx,
            inv.ty,
            UNDERGROUND_INVASION_CONFIG.COMMAND_BREACH_ROOM_DAMAGE
          );
          this.spawnSparkBurst(inv.x, inv.y - 22, true);
          this.spawnPixelBurst(inv.tx, inv.ty, 'fx-boom', 4);
          this.rebuildRoomVisuals();
        }
        inv.targetRef.x = inv.x;
        inv.targetRef.ty = inv.ty;
        inv.targetRef.hp = inv.hp;
        continue;
      }

      // 沿路徑點移動（電梯／樓梯下層 → B1–B3 走廊 → 司令室）
      const wp = inv.waypoints[inv.waypointIndex];
      if (wp) {
        const wpPos = crossTileToWorld(wp.tx, wp.ty, this.mapOriginX, this.mapOriginY);
        const wpX = wpPos.x;
        const wpY = wpPos.y + th / 2 - 5;
        const dx = wpX - inv.x;
        const dy = wpY - inv.y;
        const dist = Math.hypot(dx, dy);
        const step = inv.speed * dt;
        if (Math.abs(dx) > 2) {
          inv.dir = dx >= 0 ? 1 : -1;
          inv.sprite.setFlipX(inv.dir > 0);
        }
        if (dist <= step + 2) {
          inv.x = wpX;
          inv.y = wpY;
          inv.tx = wp.tx;
          inv.ty = wp.ty;
          inv.waypointIndex += 1;
        } else if (dist > 0) {
          inv.x += (dx / dist) * step;
          inv.y += (dy / dist) * step;
          const approxTile = worldToCrossTile(inv.x, inv.y - 6, this.mapOriginX, this.mapOriginY);
          if (this.mapSystem.canWalkOn(approxTile.tx, approxTile.ty)) {
            inv.tx = approxTile.tx;
            inv.ty = approxTile.ty;
          }
        }
      } else if (
        currentRoom &&
        currentRoom.status !== 'constructing' &&
        currentRoom.hp > 10
      ) {
        if (inv.attackTimerMs <= 0) {
          inv.attackTimerMs = inv.attackCooldownMs;
          if (inv.usesAiSheet) {
            this.playOneShotAnim(inv.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
          }
          this.roomSystem.damageRoomAt(inv.tx, inv.ty, inv.roomDamage);
          this.spawnSparkBurst(inv.x, inv.y - 20, false);
          this.rebuildRoomVisuals();
        }
      } else {
        const nextGoal = this.findUndergroundInvasionGoal(i + 1);
        if (nextGoal.tx !== inv.tx || nextGoal.ty !== inv.ty) {
          inv.waypoints = this.findUndergroundPath({ tx: inv.tx, ty: inv.ty }, nextGoal);
          inv.waypointIndex = 0;
        }
      }

      inv.sprite.setPosition(inv.x, inv.y);
      inv.shadow.setPosition(inv.x, inv.y + 1);
      inv.targetRef.x = inv.x;
      inv.targetRef.ty = inv.ty;
      inv.targetRef.hp = inv.hp;
    }

    this.setUndergroundInvaders(this.undergroundInvaderUnits.map((u) => u.targetRef));

    // 全數入侵者擊退／俘虜結算
    if (
      this.undergroundInvasionActive &&
      this.pendingInvaderSpawns === 0 &&
      this.undergroundInvaderUnits.length === 0
    ) {
      this.undergroundInvasionActive = false;
      this.removeTemporaryHeroInterceptors();
      this.clearUndergroundInvaders();
      const reward = UNDERGROUND_INVASION_CONFIG.VICTORY_REWARD_FUNDS;
      this.economySystem.addFunds(reward);
      audioSystem.playSfx('victory');
      if (this.undergroundInvasionCaptured > 0) {
        this.lastMessage = `🛡 侵入者擊退！俘虜送往尋問室（＋${reward} 萬）。`;
        this.game.events.emit('cutscene:show', '🛡 侵入者擊退！俘虜送往尋問室！');
      } else {
        this.lastMessage = `🛡 侵入者擊退！地下防線守住（＋${reward} 萬）。`;
        this.game.events.emit('cutscene:show', '🛡 侵入者擊退！');
      }
      this.emitHudState();
    }
  }

  private cleanupUndergroundInvasion(): void {
    for (const inv of this.undergroundInvaderUnits) {
      inv.sprite.destroy();
      inv.shadow.destroy();
    }
    this.undergroundInvaderUnits = [];
    if (this.undergroundInvaderLayer) {
      this.undergroundInvaderLayer.removeAll(true);
    }
    this.undergroundInvasionActive = false;
    this.undergroundInvasionCaptured = 0;
    this.undergroundBreachTriggered = false;
    this.undergroundBreachDelayMs = 0;
    this.undergroundReinforceTimerMs = 0;
    this.undergroundCommandAlarmed = false;
    this.pendingInvaderSpawns = 0;
    this.nextInvaderSpawnCooldownMs = 0;
    this.removeTemporaryHeroInterceptors();
    this.clearUndergroundInvaders();
    for (const st of this.ambientStaff) {
      st.hp = st.maxHp;
      st.sprite.clearTint();
      if (!this.liveBattleActive) {
        st.sprite.setVisible(true);
        st.shadow.setVisible(true);
      }
    }
    if (!this.liveBattleActive && this.battleHpGraphics) {
      this.battleHpGraphics.clear();
    }
  }

  private spawnStaffEmote(x: number, y: number, roomType: RoomId): void {
    if (this.activeStaffEmotes >= MAX_CONCURRENT_STAFF_EMOTES) return;
    this.activeStaffEmotes += 1;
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
      onComplete: () => {
        this.activeStaffEmotes = Math.max(0, this.activeStaffEmotes - 1);
        g.destroy();
      },
    });
  }

  private spawnStaffStatusIcon(x: number, y: number, kind: 'flee' | 'engage' | 'chat'): void {
    if (this.activeStaffEmotes >= MAX_CONCURRENT_STAFF_EMOTES) return;
    this.activeStaffEmotes += 1;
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
      onComplete: () => {
        this.activeStaffEmotes = Math.max(0, this.activeStaffEmotes - 1);
        g.destroy();
      },
    });
  }

  private applyStaffWalkVisual(
    agent: AmbientStaffAgent,
    floorY: number,
    speedScale: number,
    now: number
  ): void {
    agent.sprite.setFlipX(agent.dir < 0);
    if (agent.isVarietySheet) {
      const stridePhase = now * 0.008 * speedScale + agent.bobPhase;
      const stepBob = (0.5 - 0.5 * Math.cos(stridePhase * 2)) * 0.7;
      const strideFlex = Math.cos(stridePhase * 2) * 0.012;
      agent.sprite.y = floorY - stepBob;
      agent.sprite.setScale(
        agent.baseScaleX * (1 - strideFlex * 0.5),
        agent.baseScaleY * (1 + strideFlex)
      );
      agent.sprite.setAngle(Math.sin(stridePhase) * 0.8);
    } else {
      if (
        agent.sprite.anims.currentAnim?.key !== agent.walkAnimKey &&
        this.anims.exists(agent.walkAnimKey)
      ) {
        agent.sprite.play(agent.walkAnimKey);
      }
      agent.sprite.y = floorY;
      agent.sprite.setAngle(0);
    }
    agent.shadow.setPosition(agent.sprite.x, floorY + 1);
  }

  private applyStaffIdleVisual(
    agent: AmbientStaffAgent,
    floorY: number,
    now: number
  ): void {
    agent.sprite.setAngle(0);
    if (agent.isVarietySheet) {
      const breathe = Math.sin(now * 0.0032 + agent.bobPhase) * 0.012;
      agent.sprite.y = floorY;
      agent.sprite.setScale(
        agent.baseScaleX * (1 - breathe * 0.5),
        agent.baseScaleY * (1 + breathe)
      );
    } else if (agent.useLegacyAiSheet) {
      if (
        agent.sprite.anims.currentAnim?.key !== agent.workAnimKey &&
        this.anims.exists(agent.workAnimKey)
      ) {
        agent.sprite.play(agent.workAnimKey);
      }
      agent.sprite.y = floorY;
    } else {
      if (agent.sprite.anims.isPlaying) {
        agent.sprite.stop();
        agent.sprite.setTexture(agent.idleTexKey);
      }
      agent.sprite.y = floorY;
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
    tw: number,
    now: number
  ): boolean {
    if (agent.attackTimerMs > 0) {
      agent.attackTimerMs = agent.attackTimerMs > delta ? agent.attackTimerMs - delta : 0;
    }

    // 1. 地底走廊入侵者掛鉤（若已有入侵者於同樓層）
    const invCount = this.undergroundInvaders.length;
    if (invCount > 0) {
      let nearest: UndergroundInvaderTarget | null = null;
      let nearestDist = Infinity;
      for (let j = 0; j < invCount; j += 1) {
        const inv = this.undergroundInvaders[j]!;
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
            this.applyStaffWalkVisual(agent, floorY, 1.45, now);
          } else {
            this.applyStaffIdleVisual(agent, floorY, now);
          }
          if (agent.emoteCooldownMs <= 0 && this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES) {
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
            this.applyStaffWalkVisual(agent, floorY, 1.25, now);
          } else {
            this.applyStaffIdleVisual(agent, floorY, now);
          }
        } else {
          this.applyStaffIdleVisual(agent, floorY, now);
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
            if (agent.emoteCooldownMs <= 0 && this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES) {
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
          this.applyStaffWalkVisual(agent, floorY, 1.35, now);
          if (agent.emoteCooldownMs <= 0 && this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES) {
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
          this.applyStaffWalkVisual(agent, floorY, 1.2, now);
          if (agent.emoteCooldownMs <= 0 && this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES) {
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
    const staff = this.ambientStaff;
    const count = staff.length;
    if (count === 0) return;

    const dt = delta * 0.001;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const ox = this.mapOriginX;
    const baseFloorY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + th - 5;
    const now = this.time.now;

    for (let i = 0; i < count; i += 1) {
      const agent = staff[i]!;
      if (!agent.sprite.visible || agent.hp <= 0) continue;
      if (agent.emoteCooldownMs > 0) {
        agent.emoteCooldownMs = agent.emoteCooldownMs > delta ? agent.emoteCooldownMs - delta : 0;
      }

      const floorY = baseFloorY + agent.ty * th;

      if (this.updateStaffInvasionReaction(agent, delta, dt, floorY, tw, now)) {
        continue;
      }

      // 保安士兵巡邏編隊跟隨（2人／3人縱隊沿走廊同步巡邏）
      const leader = agent.patrolLeader;
      if (leader !== null && leader.sprite.visible && leader.reaction === 'ambient') {
        if (agent.ty !== leader.ty) {
          agent.ty = leader.ty;
          const newFloorY = baseFloorY + agent.ty * th;
          agent.sprite.setPosition(leader.sprite.x, newFloorY);
          agent.shadow.setPosition(leader.sprite.x, newFloorY + 1);
          agent.dir = leader.dir;
          agent.sprite.setFlipX(leader.dir < 0);
          this.applyStaffIdleVisual(agent, newFloorY, now);
          continue;
        }

        let targetX =
          leader.sprite.x - leader.dir * (agent.patrolSlot * PATROL_FORMATION_SPACING_PX);
        const targetTx = Math.floor((targetX - ox) / tw);
        if (!this.mapSystem.canWalkOn(targetTx, agent.ty)) {
          targetX = leader.sprite.x;
        }

        const dx = targetX - agent.sprite.x;
        if (dx > 2 || dx < -2) {
          const moveDir: 1 | -1 = dx >= 0 ? 1 : -1;
          const step = agent.speed * 1.15 * dt;
          agent.sprite.x =
            Math.abs(dx) <= step ? targetX : agent.sprite.x + moveDir * step;
          agent.dir = moveDir;
          agent.sprite.setFlipX(moveDir < 0);
          this.applyStaffWalkVisual(agent, floorY, 1, now);
        } else {
          agent.dir = leader.dir;
          agent.sprite.setFlipX(leader.dir < 0);
          if (leader.pauseMs > 0) {
            this.applyStaffIdleVisual(agent, floorY, now);
          } else {
            agent.sprite.x = targetX;
            this.applyStaffWalkVisual(agent, floorY, 1, now);
          }
        }
        continue;
      }

      if (agent.pauseMs > 0) {
        agent.pauseMs -= delta;
        this.applyStaffIdleVisual(agent, floorY, now);
        continue;
      }

      const nextX = agent.sprite.x + agent.dir * agent.speed * dt;
      const lookAheadX = nextX + agent.dir * 14;
      const nextTx = Math.floor((lookAheadX - ox) / tw);
      const currTx = Math.floor((agent.sprite.x - ox) / tw);

      if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
        agent.sprite.x = nextX;
        agent.sprite.setFlipX(agent.dir < 0);
        this.applyStaffWalkVisual(agent, floorY, 1, now);

        // 經過樓梯或電梯時有機會轉樓層（保安巡邏隊較常跨層巡視走廊）
        const currTile = this.mapSystem.getTile(currTx, agent.ty);
        const isPatrolLeader = agent.patrolSquadId >= 0 && agent.patrolSlot === 0;
        const floorSwitchChance = isPatrolLeader ? 0.014 : 0.008;
        if (
          currTile &&
          (currTile.structure === 'stairs' || currTile.structure === 'elevator') &&
          this.rng() < floorSwitchChance
        ) {
          const tryDir = this.rng() < 0.5 ? -1 : 1;
          const targetTy = agent.ty + tryDir;
          if (this.mapSystem.canWalkOn(currTx, targetTy)) {
            agent.ty = targetTy;
            const newX = ox + currTx * tw + tw * 0.5;
            const newFloorY = baseFloorY + targetTy * th;
            agent.sprite.setPosition(newX, newFloorY);
            agent.shadow.setPosition(newX, newFloorY + 1);
            agent.pauseMs = 350;
            continue;
          }
        }

        // 喺房間或走廊偶爾停低做嘢＋節制彈出像素狀態圖示（巡邏隊保持走廊巡行）
        const pauseChance = isPatrolLeader ? 0.0022 : 0.0055;
        if (this.rng() < pauseChance) {
          agent.pauseMs = isPatrolLeader
            ? 650 + this.rng() * 750
            : 1200 + this.rng() * 1600;
          if (agent.emoteCooldownMs <= 0 && this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES) {
            const room = this.roomSystem.getRoomAt(currTx, agent.ty);
            if (room) {
              this.spawnStaffEmote(agent.sprite.x, floorY, room.type);
              agent.emoteCooldownMs = 8000 + this.rng() * 5500;
            } else if (this.rng() < 0.25) {
              this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'chat');
              agent.emoteCooldownMs = 9500 + this.rng() * 5500;
            }
          }
        }
      } else {
        agent.dir = agent.dir === 1 ? -1 : 1;
        agent.sprite.setFlipX(agent.dir < 0);
        agent.pauseMs = agent.patrolSquadId >= 0 ? 350 + this.rng() * 450 : 550 + this.rng() * 850;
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
    if (this.wolverineInterceptCooldownMs > 0) {
      this.wolverineInterceptCooldownMs = Math.max(0, this.wolverineInterceptCooldownMs - delta);
    }

    // 地下入侵時若英雄於基地內可見，主動攔截同樓層入侵者
    if (this.testUnit.visible && this.undergroundInvaderUnits.length > 0) {
      let nearestInv: UndergroundInvaderUnit | null = null;
      let nearestDist = Infinity;
      for (const inv of this.undergroundInvaderUnits) {
        if (inv.hp <= 0 || inv.ty !== this.unitTile.ty) continue;
        const d = Math.abs(inv.x - this.testUnit.x);
        if (d < nearestDist) {
          nearestDist = d;
          nearestInv = inv;
        }
      }
      if (nearestInv && nearestDist <= 300) {
        const heroTier = STAFF_COMBAT_TIERS.hero;
        const dir: 1 | -1 = nearestInv.x >= this.testUnit.x ? 1 : -1;
        this.testUnit.setFlipX(dir < 0);
        if (nearestDist > 48) {
          const dt = delta / 1000;
          const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
          const nextX = this.testUnit.x + dir * heroTier.moveSpeed * dt;
          const lookAheadTx = Math.floor((nextX + dir * 16 - this.mapOriginX) / tw);
          if (this.mapSystem.canWalkOn(lookAheadTx, this.unitTile.ty)) {
            if (hasSheet && curAnim !== 'wolv-run') this.testUnit.play('wolv-run');
            this.testUnit.x = nextX;
            this.unitTile.tx = Math.floor((nextX - this.mapOriginX) / tw);
            const hop = Math.abs(Math.sin(this.wolverineAnimClock * 14)) * 2.8;
            this.testUnit.y = this.wolverineBaseY - hop;
            this.testUnit.setScale(baseScale, baseScale);
          }
        } else if (this.wolverineInterceptCooldownMs <= 0) {
          this.wolverineInterceptCooldownMs = heroTier.attackCooldownMs;
          this.triggerWolverineSlash();
          nearestInv.hp = Math.max(0, nearestInv.hp - heroTier.baseAtk);
          nearestInv.targetRef.hp = nearestInv.hp;
          this.spawnSparkBurst(nearestInv.x, nearestInv.y - 22, true);
          this.applyUnitHitFeedback(
            nearestInv.sprite,
            nearestInv.shadow,
            dir,
            false,
            nearestInv.usesAiSheet ? 'enemy-trooper-ai-hit' : undefined,
            nearestInv.usesAiSheet ? 'enemy-trooper-ai-walk' : undefined
          );
          audioSystem.playSfx('special');
        }
        return;
      }
    }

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

  private advanceTutorialHint(
    step: 'init' | 'dig' | 'build' | 'hangar' | 'battle'
  ): void {
    if (this.missionId !== 1 || this.tutorialStage >= 4) return;

    if (step === 'init' && !this.tutorialInitialHintShown && this.tutorialStage === 0) {
      this.tutorialInitialHintShown = true;
      const hint =
        '📘 新手提示 (1/4) 挖掘：選用 [2] 挖地工具點擊地下軟土，開闢秘密基地空間並尋找寶箱！';
      this.lastMessage = hint;
      this.game.events.emit('cutscene:show', {
        header: '■ 新手導覽 (1/4) 挖掘',
        lines: [hint],
        durationMs: 2800,
      });
      this.emitHudState();
      return;
    }

    if (step === 'dig' && this.tutorialStage === 0) {
      this.tutorialStage = 1;
      this.tutorialInitialHintShown = true;
      const hint =
        '📘 新手提示 (2/4) 建造：開啟右上「建造」分頁，優先興建【動力室】供電，再相鄰建造研究室或保安室！';
      this.lastMessage = hint;
      this.game.events.emit('cutscene:show', {
        header: '■ 新手導覽 (2/4) 建造',
        lines: [hint],
        durationMs: 2800,
      });
      return;
    }

    if (step === 'build' && this.tutorialStage <= 1) {
      this.tutorialStage = 2;
      this.tutorialInitialHintShown = true;
      const hint =
        '📘 新手提示 (3/4) 格納庫：開挖 2×2 空間建造【格納庫】，並於「兵器」分頁整備巨大機器人參戰！';
      this.lastMessage = hint;
      this.game.events.emit('cutscene:show', {
        header: '■ 新手導覽 (3/4) 格納庫',
        lines: [hint],
        durationMs: 2800,
      });
      return;
    }

    if (step === 'hangar' && this.tutorialStage <= 2) {
      this.tutorialStage = 3;
      this.tutorialInitialHintShown = true;
      const hint =
        '📘 新手提示 (4/4) 迎擊與反攻：按 [K] 或於「戰略」分頁迎擊敵襲！擊退後更有機會自動反攻敵方據點！';
      this.lastMessage = hint;
      this.game.events.emit('cutscene:show', {
        header: '■ 新手導覽 (4/4) 戰鬥',
        lines: [hint],
        durationMs: 2800,
      });
      return;
    }

    if (step === 'battle' && this.tutorialStage <= 3) {
      this.tutorialStage = 4;
      this.tutorialInitialHintShown = true;
    }
  }

  /**
   * M2（Phase C1）地面帶即時攻防戰：
   * 敵軍列隊步入地面、地上砲台實彈自動開火、金剛狼與英雄小隊由中央基地裝甲入口步出迎擊！
   */
  private startLiveSurfaceWave(
    wave: ReturnType<EnemyAISystem['buildNextIncomingWave']>,
    squad: ReturnType<PersonnelSystem['getSquadMembers']>
  ): void {
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    this.advanceTutorialHint('battle');
    this.surfaceBattleLayer.removeAll(true);
    this.battleHpGraphics.clear();
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.cleanupUndergroundInvasion();
    this.liveJet = null;
    this.liveHeroMech = null;
    this.turretFireCooldowns = this.facilitySystem.turrets.map(() => 250);
    this.liveBattleActive = true;
    this.liveWaveIsMidBoss = wave.isMidBossDirect;
    this.liveWaveIsCounterattack = false;
    this.lowHpAlertShown = false;
    this.undergroundBreachTriggered = false;
    this.undergroundBreachDelayMs = UNDERGROUND_INVASION_CONFIG.INITIAL_BREACH_DELAY_MS;
    this.undergroundReinforceTimerMs = UNDERGROUND_INVASION_CONFIG.REINFORCE_INTERVAL_MS;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;
    // 新手第一波溫和難度曲線（僅限第 1 關首波非中Boss戰）
    const isFirstWaveRamp =
      this.missionId === 1 && this.wavesCleared === 0 && !wave.isMidBossDirect;
    const hpScale = isFirstWaveRamp ? 0.72 : 1;
    const atkScale = isFirstWaveRamp ? 0.75 : 1;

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

      const scaledMaxHp = Math.max(35, Math.round(e.maxHp * hpScale));
      const scaledHp = Math.max(35, Math.round(e.hp * hpScale));
      this.liveEnemies.push({
        sprite: spr,
        shadow,
        name: e.name,
        isGiant,
        isGiantMonster: false,
        isR1Villain: false,
        flying: false,
        hp: scaledHp,
        maxHp: scaledMaxHp,
        atk: Math.max(12, Math.round(e.atk * atkScale)),
        speed: isGiant ? 28 : 42,
        fireCooldownMs: (isFirstWaveRamp ? 1150 : 900) + idx * 320,
        rangePx: isGiant ? 240 : 150,
      });
    });

    // 1.1 ROSTER R1/R2 邪派原創反派輪換增援（首波溫和期延後至第 2 波起登場）
    if (ALL_EXPANDED_VILLAIN_UNITS.length > 0 && !isFirstWaveRamp) {
      const villainDef =
        ALL_EXPANDED_VILLAIN_UNITS[this.wavesCleared % ALL_EXPANDED_VILLAIN_UNITS.length];
      if (villainDef) {
        const vFrame = getR1VillainSheetFrame(villainDef.id);
        const hasR1VillainsSheet = this.textures.exists(R1_VILLAINS_SHEET_KEY);
        const isBossTyrant =
          villainDef.id === 'villain_v01' ||
          villainDef.id === 'villain_v08' ||
          villainDef.id === 'villain_v10';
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
          const fallbackSize = isBossTyrant ? 54 : 48;
          vSpr = this.add
            .sprite(spawnX, spawnY, `sprite-${villainDef.id}-walk-0`)
            .setOrigin(0.5, 1)
            .setDisplaySize(fallbackSize, fallbackSize)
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
          villainDef.speed === 'superfast'
            ? 62
            : villainDef.speed === 'fast'
              ? 52
              : villainDef.speed === 'slow'
                ? 36
                : 44;
        this.liveEnemies.push({
          sprite: vSpr,
          shadow,
          name: villainDef.name,
          isGiant: false,
          isGiantMonster: false,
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

    // 1.2 巨大怪獸 Boss 登場（wave >= 2 輪換 monster_m01..m04，大血量、面向左不翻轉，保留機甲 fallback）
    const currentWaveNumber = this.wavesCleared + 1;
    let spawnedMonsterBossName: string | null = null;
    if (currentWaveNumber >= 2 && GIANT_MONSTER_UNITS.length > 0) {
      const monsterDef =
        GIANT_MONSTER_UNITS[(currentWaveNumber - 2) % GIANT_MONSTER_UNITS.length];
      if (monsterDef) {
        const mFrame = getGiantMonsterSheetFrame(monsterDef.id);
        const hasGiantMonstersSheet = this.textures.exists(GIANT_MONSTERS_SHEET_KEY);
        const bossX = ox + (centerTx + 11.4) * tw;
        const bossShadow = this.add
          .image(bossX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(3.1);

        let bossSpr: Phaser.GameObjects.Sprite;
        if (hasGiantMonstersSheet && mFrame !== undefined) {
          bossSpr = this.add
            .sprite(bossX, groundY, GIANT_MONSTERS_SHEET_KEY, mFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(156, 156);
        } else if (hasEnemyMechSheet) {
          bossSpr = this.add
            .sprite(bossX, groundY, 'enemy-mech-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(146, 156);
          bossSpr.play('enemy-mech-ai-walk');
        } else {
          bossSpr = this.add
            .sprite(bossX, groundY, 'enemy-mech-0')
            .setOrigin(0.5, 1)
            .setScale(2.5);
          bossSpr.play('enemy-mech-walk');
        }
        this.surfaceBattleLayer.add([bossShadow, bossSpr]);

        const waveBonusHp = (currentWaveNumber - 2) * 80;
        const bossMaxHp = monsterDef.maxHp + waveBonusHp;
        this.liveEnemies.push({
          sprite: bossSpr,
          shadow: bossShadow,
          name: monsterDef.name,
          isGiant: true,
          isGiantMonster: hasGiantMonstersSheet && mFrame !== undefined,
          isR1Villain: false,
          flying: false,
          hp: bossMaxHp,
          maxHp: bossMaxHp,
          atk: monsterDef.atk,
          speed: monsterDef.speed === 'normal' ? 32 : 24,
          fireCooldownMs: 1150,
          rangePx: 255,
        });
        spawnedMonsterBossName = monsterDef.name;
      }
    }

    // 2–4. 派出我方英雄小隊、支援戰機與巨大機器人（與反攻事件共用生成邏輯）
    this.spawnSurfacePlayerForces(squad, entranceX, groundY);

    audioSystem.playSfx('alarm');
    const bossTag = spawnedMonsterBossName ? `｜巨大怪獸 Boss【${spawnedMonsterBossName}】現身！` : '';
    this.lastMessage = `⚔ 地面防衛戰開始！我方 ${this.liveDefenders.length} ↔ 敵方 ${this.liveEnemies.length}${bossTag}（砲台自動開火！）`;
    const missionStory = getMissionById(this.missionId).story;
    const waveBriefingLines = spawnedMonsterBossName
      ? [
          `⚠ 巨大怪獸 Boss【${spawnedMonsterBossName}】現身！【${wave.label}】全體迎擊！`,
          ...missionStory.bossEscalationLines,
        ]
      : [
          `⚠ 敵軍進攻地面！【${wave.label}】全體迎擊！`,
          ...missionStory.waveLines,
        ];
    this.game.events.emit('cutscene:show', {
      header: spawnedMonsterBossName
        ? `▲ GIANT BOSS // ${missionStory.chapterTitle}`
        : `▲ WAVE BRIEFING // ${missionStory.chapterTitle}`,
      lines: waveBriefingLines.slice(0, 3),
      durationMs: 2400,
    });
    this.emitHudState();
  }

  /**
   * 派出我方地面英雄小隊、高空支援戰機與巨大機器人（供防衛戰與反攻據點共用）
   */
  private spawnSurfacePlayerForces(
    squad: ReturnType<PersonnelSystem['getSquadMembers']>,
    entranceX: number,
    groundY: number
  ): void {
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;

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

    const ownedExpandedDefs = squad.filter((u) => isExpandedHeroId(u.id));
    const otherSquadDefs = squad.filter((u) => !isExpandedHeroId(u.id));
    const activeDefs: Array<{
      id: string;
      name: string;
      hp: number;
      maxHp: number;
      atk: number;
      def: number;
      flying: boolean;
      speed: string;
    }> = [...ownedExpandedDefs, ...otherSquadDefs].slice(0, 3);

    if (
      this.faction === 'justice' &&
      ownedExpandedDefs.length === 0 &&
      ALL_EXPANDED_HERO_UNITS.length > 0
    ) {
      const guestHero =
        ALL_EXPANDED_HERO_UNITS[this.wavesCleared % ALL_EXPANDED_HERO_UNITS.length];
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
      const isR1Hero = isExpandedHeroId(u.id);
      const isWolv = !isR1Hero && idx === 0 && this.textures.exists('wolverine-sheet');
      const spawnX = entranceX + 18 + idx * 34;
      const spawnY = isR1Hero && u.flying ? groundY - 14 : groundY;
      const isTankGolem = u.id === 'hero_h04' || u.id === 'hero_hulk';
      const shadow = this.add
        .image(spawnX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(isTankGolem ? 1.4 : 1.1);

      let spr: Phaser.GameObjects.Sprite;
      if (r1Frame !== undefined && hasR1HeroesSheet) {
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
        isR1Hero &&
        (r1Frame === 0 ||
          r1Frame === 3 ||
          r1Frame === 4 ||
          u.id === 'hero_h06' ||
          u.id === 'hero_h08');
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

    // 高空特攝支援戰機進場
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

    // 我方巨大機器人由格納庫／入口區域發進參戰
    const hangarRoom = this.roomSystem.rooms.find(
      (r) => r.type === 'hangar' && r.status !== 'constructing'
    );
    const deployedGiants = this.giantWeaponSystem.getDeployedCombatants();
    const giantHeroDef =
      GIANT_HERO_UNITS.length > 0
        ? GIANT_HERO_UNITS[this.wavesCleared % GIANT_HERO_UNITS.length]
        : undefined;
    const giantHeroFrame = giantHeroDef ? getGiantRobotSheetFrame(giantHeroDef.id) : undefined;
    const hasGiantRobotsSheet =
      giantHeroFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY);
    const hasHeroMechSheet = this.textures.exists('hero-mech-sheet');
    if (
      hasGiantRobotsSheet ||
      ((hangarRoom || deployedGiants.length > 0) &&
        (hasHeroMechSheet || this.textures.exists('hero-mech-0')))
    ) {
      const launchX = hangarRoom
        ? ox + (hangarRoom.tx + hangarRoom.width / 2) * tw
        : entranceX - 68;
      const startY = hangarRoom
        ? this.mapOriginY +
          GAME_CONSTANTS.SURFACE_STRIP_HEIGHT +
          hangarRoom.ty * GAME_CONSTANTS.CROSS_TILE_HEIGHT
        : groundY + 72;
      const mechShadow = this.add
        .image(launchX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(hasGiantRobotsSheet ? 3.1 : 2.6)
        .setAlpha(0);
      let mechSpr: Phaser.GameObjects.Sprite;
      if (hasGiantRobotsSheet && giantHeroFrame !== undefined) {
        mechSpr = this.add
          .sprite(launchX, startY, GIANT_ROBOTS_SHEET_KEY, giantHeroFrame)
          .setOrigin(0.5, 1)
          .setDisplaySize(152, 152);
      } else if (hasHeroMechSheet) {
        mechSpr = this.add
          .sprite(launchX, startY, 'hero-mech-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(120, 130);
        mechSpr.play('hero-mech-ai-walk');
      } else {
        mechSpr = this.add
          .sprite(launchX, startY, 'hero-mech-0')
          .setOrigin(0.5, 1)
          .setScale(2.2);
        mechSpr.play('hero-mech-walk');
      }
      this.surfaceBattleLayer.add([mechShadow, mechSpr]);

      const giantStat = deployedGiants[0];
      const giantMaxHp = Math.max(giantHeroDef?.maxHp ?? 320, giantStat?.maxHp ?? 0);
      const giantAtk = Math.max(giantHeroDef?.atk ?? 72, giantStat?.atk ?? 0);
      const isSentai = giantHeroDef?.id === 'giant_g03';
      const isMeleeBias = giantHeroDef?.id === 'giant_g02' || giantHeroDef?.id === 'giant_g03';
      const mechObj = {
        sprite: mechSpr,
        shadow: mechShadow,
        id: giantHeroDef?.id ?? 'hero_mech',
        name: giantHeroDef?.name ?? '巨大守護機',
        specialName: giantHeroDef?.specialName ?? '高能粒子砲',
        isGiantSheet: hasGiantRobotsSheet,
        isSentai,
        isMeleeBias,
        launching: true,
        hp: giantMaxHp,
        maxHp: giantMaxHp,
        atk: giantAtk,
        fireCooldownMs: 900,
        attackCount: 0,
      };
      this.liveHeroMech = mechObj;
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
          if (mechObj.isSentai && this.liveBattleActive && mechSpr.active) {
            this.triggerSentaiCombineEffect(mechSpr.x, groundY - 76);
          }
        },
      });
    }
  }

  /**
   * 擊退地面敵襲後自動判定是否觸發「反攻敵方地上據點」事件（無按鈕、跳過不破壞流程）
   */
  private scheduleCounterattackIfEligible(): void {
    if (this.economySystem.state.bankrupt || this.enemyAISystem.state.missionCleared) return;
    const shouldTrigger = this.wavesCleared === 1 || this.rng() < 0.45;
    if (!shouldTrigger) return;

    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }

    this.counterattackTimer = this.time.delayedCall(1800, () => {
      this.counterattackTimer = null;
      if (
        !this.scene.isActive() ||
        this.inBattle ||
        this.liveBattleActive ||
        this.economySystem.state.bankrupt ||
        this.enemyAISystem.state.missionCleared
      ) {
        return;
      }
      const squad = this.personnelSystem.getSquadMembers();
      const giants = this.giantWeaponSystem.getDeployedCombatants();
      if (squad.length === 0 && giants.length === 0) return;
      this.startCounterattackWave(squad);
    });
  }

  /**
   * 反攻原型波次：我方巨大機器人＋英雄小隊推進至右側，摧毀敵方前線據點與防禦砲塔！
   */
  private startCounterattackWave(
    squad: ReturnType<PersonnelSystem['getSquadMembers']>
  ): void {
    this.surfaceBattleLayer.removeAll(true);
    this.battleHpGraphics.clear();
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.cleanupUndergroundInvasion();
    this.liveJet = null;
    this.liveHeroMech = null;
    this.turretFireCooldowns = this.facilitySystem.turrets.map(() => 250);
    this.liveBattleActive = true;
    this.liveWaveIsMidBoss = false;
    this.liveWaveIsCounterattack = true;
    this.lowHpAlertShown = false;
    this.undergroundBreachTriggered = true;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;

    const cam = this.cameras.main;
    cam.pan(
      ox + (centerTx + 5.2) * tw,
      this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 10,
      460,
      'Sine.easeInOut'
    );

    const missionScale = this.missionId - 1;

    // 1. 生成 2 座敵方據點防禦砲塔（置於據點前方）
    const turretSpecs = [
      {
        offsetTiles: 8.3,
        name: '敵方鐳射砲塔',
        artKey: this.textures.exists('turret-art-laser') ? 'turret-art-laser' : 'turret-laser',
        hp: 95 + missionScale * 35,
        atk: 20 + missionScale * 6,
      },
      {
        offsetTiles: 9.4,
        name: '敵方機槍碉堡',
        artKey: this.textures.exists('turret-art-machine_gun')
          ? 'turret-art-machine_gun'
          : 'turret-machine_gun',
        hp: 105 + missionScale * 35,
        atk: 18 + missionScale * 6,
      },
    ];
    turretSpecs.forEach((spec, idx) => {
      const txPos = ox + (centerTx + spec.offsetTiles) * tw;
      const tShadow = this.add
        .image(txPos, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(1.3);
      const tSpr = this.add
        .sprite(txPos, groundY, spec.artKey)
        .setOrigin(0.5, 1)
        .setDisplaySize(46, 56)
        .setFlipX(true)
        .setTint(0xff9999);
      this.surfaceBattleLayer.add([tShadow, tSpr]);
      this.liveEnemies.push({
        sprite: tSpr,
        shadow: tShadow,
        name: spec.name,
        isGiant: false,
        isGiantMonster: false,
        isR1Villain: false,
        isTurretDefender: true,
        flying: false,
        hp: spec.hp,
        maxHp: spec.hp,
        atk: spec.atk,
        speed: 0,
        fireCooldownMs: 900 + idx * 350,
        rangePx: 295,
      });
    });

    // 2. 生成敵方地上前線據點建築（右側主目標，帶專屬大血條）
    const outpostX = ox + (centerTx + 10.9) * tw;
    const outpostShadow = this.add
      .image(outpostX, groundY + 2, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(3.2);
    const outpostTex = this.textures.exists('enemy-outpost') ? 'enemy-outpost' : 'enemy-mech-0';
    const outpostSpr = this.add
      .sprite(outpostX, groundY, outpostTex)
      .setOrigin(0.5, 1)
      .setDisplaySize(96, 96);
    this.surfaceBattleLayer.add([outpostShadow, outpostSpr]);

    const outpostHp = 260 + missionScale * 90;
    this.liveEnemies.push({
      sprite: outpostSpr,
      shadow: outpostShadow,
      name: '敵方前線據點',
      isGiant: true,
      isGiantMonster: false,
      isR1Villain: false,
      isOutpost: true,
      flying: false,
      hp: outpostHp,
      maxHp: outpostHp,
      atk: 26 + missionScale * 8,
      speed: 0,
      fireCooldownMs: 1200,
      rangePx: 340,
    });

    // 3. 派出我方巨大機器人＋英雄小隊＋支援戰機推進攻堅！
    this.spawnSurfacePlayerForces(squad, entranceX, groundY);

    audioSystem.playSfx('alarm');
    this.lastMessage = '⚔ 自動反攻開始！巨大機器人與英雄小隊直搗右側敵方前線據點！';
    this.game.events.emit('cutscene:show', {
      header: '★ COUNTERATTACK // 反攻作戰',
      lines: ['⚔ 乘勝追擊！巨大機器人與英雄小隊主動推進，強襲右側敵方前線據點！'],
      durationMs: 2400,
    });
    this.emitHudState();
  }

  /**
   * 五色戰隊合體機・王 出擊時嘅非阻斷合體閃光＋橫幅演出（五機合體！）
   */
  private triggerSentaiCombineEffect(x: number, y: number): void {
    const colors = [
      PALETTE_HEX.CRIMSON_RED,
      PALETTE_HEX.CYBER_CYAN,
      PALETTE_HEX.GOLD_BRIGHT,
      PALETTE_HEX.EMERALD_GREEN,
      PALETTE_HEX.PURE_WHITE,
    ];
    colors.forEach((color, idx) => {
      const band = this.add
        .rectangle(x, y - 48 + idx * 24, 24, 14, color, 0.85)
        .setDepth(9585);
      this.tweens.add({
        targets: band,
        scaleX: 11,
        alpha: 0,
        delay: idx * 35,
        duration: 380,
        ease: 'Cubic.easeOut',
        onComplete: () => band.destroy(),
      });
    });

    const ring = this.add.graphics({ x, y }).setDepth(9586);
    ring.lineStyle(4, PALETTE_HEX.GOLD_BRIGHT, 0.95);
    ring.strokeCircle(0, 0, 28);
    ring.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.95);
    ring.strokeCircle(0, 0, 16);
    this.tweens.add({
      targets: ring,
      scaleX: 2.8,
      scaleY: 2.8,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    const combineTxt = this.add
      .text(x, y - 82, '★ 五機合體！ ★', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '18px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9590);
    this.tweens.add({
      targets: combineTxt,
      y: y - 118,
      alpha: 0,
      delay: 750,
      duration: 550,
      ease: 'Cubic.easeOut',
      onComplete: () => combineTxt.destroy(),
    });

    audioSystem.playSfx('combine');
    this.triggerSubtleShake('heavy');
    this.game.events.emit('cutscene:show', '★ 五機合體！五色戰隊合體機・王 完成合體出擊！');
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
      audioSystem.playSfx('explosion');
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
    if (knockbackDir !== 0) {
      sprite.x += knockbackDir * kb;
      if (shadow.active) shadow.x = sprite.x;
    }

    audioSystem.playSfx('hit');
    if (hitAnimKey && walkAnimKey) {
      this.playOneShotAnim(sprite, hitAnimKey, walkAnimKey);
    }
    if (isGiant) {
      this.triggerSubtleShake('light');
    }
  }

  private spawnLaserBeam(x1: number, y1: number, x2: number, y2: number): void {
    audioSystem.playSfx('laser');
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
    if (!this.liveBattleActive && this.undergroundInvaderUnits.length === 0) return;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);

    if (this.liveBattleActive) {
      // 敵軍血條（含反攻目標：敵方前線據點與防禦砲塔）
      for (const e of this.liveEnemies) {
        if (!e.sprite.active) continue;
        const w = e.isOutpost
          ? 92
          : e.isGiantMonster
            ? 76
            : e.isGiant
              ? 56
              : e.isTurretDefender
                ? 34
                : e.isR1Villain
                  ? 32
                  : 26;
        const h = e.isOutpost ? 7 : e.isGiantMonster ? 6 : e.isGiant ? 5 : 4;
        const yOffset = e.isOutpost
          ? 106
          : e.isGiantMonster
            ? 162
            : e.isGiant
              ? 136
              : e.isTurretDefender
                ? 64
                : e.isR1Villain
                  ? 66
                  : 54;
        const ratio = e.maxHp > 0 ? e.hp / e.maxHp : 0;
        const color = e.isOutpost
          ? ratio < 0.35
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.CRIMSON_RED
          : ratio < 0.35
            ? PALETTE_HEX.AMBER_ORANGE
            : PALETTE_HEX.CRIMSON_RED;
        this.drawPixelHpBar(
          Math.round(e.sprite.x - w / 2),
          Math.round(e.sprite.y - yOffset),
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
        const w = m.isGiantSheet ? 72 : 56;
        const h = m.isGiantSheet ? 6 : 5;
        const ratio = m.maxHp > 0 ? m.hp / m.maxHp : 0;
        const color =
          ratio < 0.3
            ? PALETTE_HEX.CRIMSON_RED
            : ratio < 0.55
              ? PALETTE_HEX.GOLD_BRIGHT
              : PALETTE_HEX.CYBER_CYAN;
        this.drawPixelHpBar(
          Math.round(m.sprite.x - w / 2),
          Math.round(m.sprite.y - (m.isGiantSheet ? 158 : 136)),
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

    // 地底入侵步兵血條與受傷基地人員血條
    if (this.undergroundInvaderUnits.length > 0) {
      for (const inv of this.undergroundInvaderUnits) {
        if (!inv.sprite.active || inv.hp <= 0) continue;
        const w = 26;
        const h = 4;
        const ratio = inv.maxHp > 0 ? inv.hp / inv.maxHp : 0;
        const color = ratio < 0.35 ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.CRIMSON_RED;
        this.drawPixelHpBar(
          Math.round(inv.sprite.x - w / 2),
          Math.round(inv.sprite.y - 50),
          w,
          h,
          ratio,
          color
        );
      }
      for (const st of this.ambientStaff) {
        if (!st.sprite.active || !st.sprite.visible || st.hp <= 0) continue;
        if (st.hp >= st.maxHp && !st.isTemporaryHero) continue;
        const w = st.combatTier === 'hero' ? 28 : 22;
        const h = 3;
        const ratio = st.maxHp > 0 ? st.hp / st.maxHp : 0;
        const color =
          ratio < 0.35
            ? PALETTE_HEX.CRIMSON_RED
            : ratio < 0.65
              ? PALETTE_HEX.GOLD_BRIGHT
              : st.combatTier === 'hero'
                ? PALETTE_HEX.CYBER_CYAN
                : PALETTE_HEX.EMERALD_GREEN;
        this.drawPixelHpBar(
          Math.round(st.sprite.x - w / 2),
          Math.round(st.sprite.y - 50),
          w,
          h,
          ratio,
          color
        );
      }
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
        const isStationary = Boolean(target.isOutpost || target.isTurretDefender);
        const hitAnim =
          isStationary || target.isR1Villain || target.isGiantMonster
            ? undefined
            : target.isGiant
              ? 'enemy-mech-ai-hit'
              : 'enemy-trooper-ai-hit';
        const walkAnim =
          isStationary || target.isR1Villain || target.isGiantMonster
            ? undefined
            : target.isGiant
              ? 'enemy-mech-ai-walk'
              : 'enemy-trooper-ai-walk';
        this.applyUnitHitFeedback(
          target.sprite,
          target.shadow,
          isStationary ? 0 : dir,
          target.isGiant,
          hitAnim,
          walkAnim
        );
        this.spawnSparkBurst(target.sprite.x, targetY, target.isGiant);
        this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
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

    // 1.6 我方巨大機械人推進＋近戰斬擊／遠程光彈與必殺光線
    if (this.liveHeroMech && !this.liveHeroMech.launching) {
      const m = this.liveHeroMech;
      m.fireCooldownMs -= delta;
      const target = this.liveEnemies[0];
      if (target) {
        const dist = target.sprite.x - m.sprite.x;
        const stopDist = m.isMeleeBias ? 112 : 215;
        if (Math.abs(dist) > stopDist) {
          const dir = dist >= 0 ? 1 : -1;
          m.sprite.x += dir * 40 * dt;
          m.sprite.setFlipX(dir < 0);
          if (m.isGiantSheet) {
            m.sprite.y = groundY - Math.abs(Math.sin(this.time.now * 0.009)) * 4;
          }
          m.shadow.setPosition(m.sprite.x, groundY + 1);
        } else if (m.isGiantSheet) {
          m.sprite.y = groundY;
        }
        const maxRange = m.isMeleeBias ? 270 : 440;
        if (m.fireCooldownMs <= 0 && Math.abs(dist) <= maxRange) {
          const dir = dist >= 0 ? 1 : -1;
          m.sprite.setFlipX(dir < 0);
          m.attackCount += 1;
          const isCloseMelee = Math.abs(dist) <= 130;
          const targetY = target.flying
            ? target.sprite.y - 26
            : groundY - (target.isGiant ? 76 : 26);

          if (isCloseMelee) {
            const lungeX = m.sprite.x;
            this.tweens.add({
              targets: m.sprite,
              x: lungeX + dir * 16,
              duration: 100,
              yoyo: true,
              ease: 'Sine.easeOut',
            });
            const slash = this.add
              .image(target.sprite.x - dir * 16, targetY, 'fx-claw-slash')
              .setDepth(9545)
              .setFlipX(dir < 0)
              .setScale(1.9);
            this.tweens.add({
              targets: slash,
              alpha: 0,
              scaleX: 2.5,
              scaleY: 2.5,
              duration: 260,
              onComplete: () => slash.destroy(),
            });
            target.hp -= Math.max(32, Math.round(m.atk * 0.68));
            const isStationary = Boolean(target.isOutpost || target.isTurretDefender);
            const hitAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-hit'
                  : 'enemy-trooper-ai-hit';
            const walkAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-walk'
                  : 'enemy-trooper-ai-walk';
            this.applyUnitHitFeedback(
              target.sprite,
              target.shadow,
              isStationary ? 0 : dir,
              target.isGiant,
              hitAnim,
              walkAnim
            );
            this.spawnSparkBurst(target.sprite.x, targetY, true);
            this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
            audioSystem.playSfx('special');
            m.fireCooldownMs = 920;
          } else if (m.id === 'giant_g04' || (m.isSentai && m.attackCount % 3 === 0)) {
            this.spawnMuzzleFlash(m.sprite.x + dir * 48, groundY - 82, dir, 0.34);
            this.spawnLaserBeam(m.sprite.x + dir * 46, groundY - 82, target.sprite.x, targetY);
            target.hp -= Math.max(30, Math.round(m.atk * 0.65));
            const isStationary = Boolean(target.isOutpost || target.isTurretDefender);
            const hitAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-hit'
                  : 'enemy-trooper-ai-hit';
            const walkAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-walk'
                  : 'enemy-trooper-ai-walk';
            this.applyUnitHitFeedback(
              target.sprite,
              target.shadow,
              isStationary ? 0 : dir,
              target.isGiant,
              hitAnim,
              walkAnim
            );
            this.spawnSparkBurst(target.sprite.x, targetY, true);
            this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
            m.fireCooldownMs = 1120;
          } else {
            if (!m.isGiantSheet && this.textures.exists('hero-mech-sheet')) {
              this.playOneShotAnim(m.sprite, 'hero-mech-ai-fire', 'hero-mech-ai-walk');
            }
            const fireY = m.isGiantSheet ? groundY - 78 : groundY - 62;
            this.spawnMuzzleFlash(m.sprite.x + dir * 50, fireY, dir, 0.32);
            const useRocketPunch =
              m.id === 'giant_g01' && this.textures.exists('fx-combat-sheet');
            const projSpr = useRocketPunch
              ? this.add
                  .image(m.sprite.x + dir * 48, fireY, 'fx-combat-sheet', FX_COMBAT_FRAME.MISSILE)
                  .setDepth(9510)
                  .setScale(0.32)
                  .setFlipX(dir < 0)
              : this.createEnergyOrbSprite(m.sprite.x + dir * 48, fireY, dir, 1.45);
            this.liveProjectiles.push({
              sprite: projSpr,
              vx: dir * 320,
              vy: 0,
              fromSide: 'player',
              damage: Math.max(26, Math.round(m.atk * 0.6)),
              explosive: true,
              lifeMs: 2200,
              kind: useRocketPunch ? 'missile' : 'orb',
              smokeAccumMs: 0,
            });
            audioSystem.playSfx('special');
            m.fireCooldownMs = 1050;
          }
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
            const isStationary = Boolean(target.isOutpost || target.isTurretDefender);
            const hitAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-hit'
                  : 'enemy-trooper-ai-hit';
            const walkAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-walk'
                  : 'enemy-trooper-ai-walk';
            this.applyUnitHitFeedback(
              target.sprite,
              target.shadow,
              isStationary ? 0 : defDir,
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

    // 3. 敵軍推進與反擊光彈（含巨大怪獸 Boss 攻擊防禦者／巨大機器人／基地）
    let entranceBreached = false;
    const activeHeroMech =
      this.liveHeroMech && !this.liveHeroMech.launching && this.liveHeroMech.sprite.active
        ? this.liveHeroMech
        : null;
    for (const enemy of this.liveEnemies) {
      enemy.fireCooldownMs = Math.max(0, enemy.fireCooldownMs - delta);
      if (enemy.isR1Villain && enemy.flying) {
        enemy.sprite.y = groundY - 14 + Math.sin(this.time.now * 0.008) * 4;
      }
      const nearestDef = this.liveDefenders[0];
      let targetX = entranceX;
      let hasPlayerTarget = false;
      if (nearestDef && activeHeroMech) {
        const defDist = Math.abs(enemy.sprite.x - nearestDef.sprite.x);
        const mechDist = Math.abs(enemy.sprite.x - activeHeroMech.sprite.x);
        targetX = mechDist < defDist ? activeHeroMech.sprite.x : nearestDef.sprite.x;
        hasPlayerTarget = true;
      } else if (nearestDef) {
        targetX = nearestDef.sprite.x;
        hasPlayerTarget = true;
      } else if (activeHeroMech) {
        targetX = activeHeroMech.sprite.x;
        hasPlayerTarget = true;
      }
      const dist = enemy.sprite.x - targetX;
      const isStationary = Boolean(enemy.isOutpost || enemy.isTurretDefender);
      if (!isStationary && enemy.speed > 0 && dist > enemy.rangePx * 0.65) {
        enemy.sprite.x -= enemy.speed * dt;
        if (enemy.isGiantMonster) {
          enemy.sprite.y = groundY - Math.abs(Math.sin(this.time.now * 0.008)) * 4;
        } else if (enemy.isR1Villain && !enemy.flying) {
          enemy.sprite.y = groundY - Math.abs(Math.sin(this.time.now * 0.014)) * 3;
        }
        enemy.shadow.setPosition(enemy.sprite.x, groundY + 1);
      } else if (enemy.isGiantMonster || (enemy.isR1Villain && !enemy.flying)) {
        enemy.sprite.y = groundY;
      }
      if (!isStationary && enemy.sprite.x <= entranceX + 12 && !hasPlayerTarget) {
        entranceBreached = true;
      }
      if (hasPlayerTarget && Math.abs(dist) <= enemy.rangePx && enemy.fireCooldownMs <= 0) {
        if (
          enemy.isGiant &&
          !enemy.isGiantMonster &&
          !enemy.isOutpost &&
          this.textures.exists('enemy-mech-sheet')
        ) {
          this.playOneShotAnim(enemy.sprite, 'enemy-mech-ai-fire', 'enemy-mech-ai-walk');
        } else if (
          !enemy.isGiant &&
          !enemy.isR1Villain &&
          !enemy.isTurretDefender &&
          this.textures.exists('enemy-trooper-sheet')
        ) {
          this.playOneShotAnim(enemy.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
        }
        const enemyDir = dist >= 0 ? -1 : 1;
        if (enemy.isGiant || enemy.isOutpost || enemy.isTurretDefender) {
          const flashY = enemy.isOutpost
            ? groundY - 40
            : enemy.isTurretDefender
              ? groundY - 34
              : enemy.isGiantMonster
                ? groundY - 80
                : groundY - 62;
          this.spawnMuzzleFlash(
            enemy.sprite.x + enemyDir * (enemy.isOutpost ? 44 : enemy.isTurretDefender ? 22 : 48),
            flashY,
            enemyDir,
            enemy.isTurretDefender ? 0.22 : 0.34
          );
        }
        const orbY = enemy.isOutpost
          ? groundY - 40
          : enemy.isTurretDefender
            ? groundY - 34
            : enemy.isGiantMonster
              ? groundY - 76
              : enemy.isGiant
                ? groundY - 62
                : enemy.flying
                  ? enemy.sprite.y - 26
                  : groundY - (enemy.isR1Villain ? 28 : 22);
        const orb = this.createEnergyOrbSprite(
          enemy.sprite.x + enemyDir * (enemy.isOutpost ? 44 : enemy.isGiant ? 46 : 18),
          orbY,
          enemyDir,
          enemy.isOutpost
            ? 1.35
            : enemy.isGiantMonster
              ? 1.55
              : enemy.isGiant
                ? 1.35
                : enemy.isR1Villain
                  ? 1.0
                  : 0.85,
          enemy.isOutpost || enemy.isGiantMonster
            ? PALETTE_HEX.AMBER_ORANGE
            : enemy.isR1Villain
              ? PALETTE_HEX.ROYAL_PURPLE
              : PALETTE_HEX.CRIMSON_RED
        );
        this.liveProjectiles.push({
          sprite: orb,
          vx: enemyDir * (enemy.isGiantMonster ? 260 : 240),
          vy: 0,
          fromSide: 'enemy',
          damage: Math.max(
            enemy.isGiantMonster ? 12 : 6,
            Math.round(enemy.atk * (enemy.isGiantMonster ? 0.42 : 0.35))
          ),
          explosive: enemy.isGiant || Boolean(enemy.isOutpost),
          lifeMs: 2200,
          kind: 'orb',
        });
        enemy.fireCooldownMs = enemy.isOutpost
          ? 1250
          : enemy.isTurretDefender
            ? 1050
            : enemy.isGiantMonster
              ? 1300
              : enemy.isGiant
                ? 1350
                : 1150;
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
          const hitRadius = e.isOutpost
            ? 46
            : e.isGiantMonster
              ? 44
              : e.isGiant
                ? 30
                : e.isTurretDefender
                  ? 24
                  : 20;
          if (Math.abs(p.sprite.x - e.sprite.x) < hitRadius) {
            e.hp -= p.damage;
            const isStationary = Boolean(e.isOutpost || e.isTurretDefender);
            const hitAnim =
              isStationary || e.isR1Villain || e.isGiantMonster
                ? undefined
                : e.isGiant
                  ? 'enemy-mech-ai-hit'
                  : 'enemy-trooper-ai-hit';
            const walkAnim =
              isStationary || e.isR1Villain || e.isGiantMonster
                ? undefined
                : e.isGiant
                  ? 'enemy-mech-ai-walk'
                  : 'enemy-trooper-ai-walk';
            this.applyUnitHitFeedback(
              e.sprite,
              e.shadow,
              isStationary ? 0 : p.vx >= 0 ? 1 : -1,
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
              audioSystem.playSfx('alarm');
              this.game.events.emit(
                'cutscene:show',
                `⚠ 緊急警報：【${d.name}】耐久低於 30%！請準備支援！`
              );
            }
            hit = true;
            break;
          }
        }
        if (
          !hit &&
          this.liveHeroMech &&
          !this.liveHeroMech.launching &&
          this.liveHeroMech.sprite.active &&
          Math.abs(p.sprite.x - this.liveHeroMech.sprite.x) < 38
        ) {
          const m = this.liveHeroMech;
          const hasShield = this.facilitySystem.turrets.some((t) => t.type === 'shield');
          const mitigated = Math.max(3, Math.round(p.damage * (hasShield ? 0.45 : 0.75)));
          m.hp -= mitigated;
          const hitAnim = !m.isGiantSheet && this.textures.exists('hero-mech-sheet')
            ? 'hero-mech-ai-hit'
            : undefined;
          const walkAnim = !m.isGiantSheet && this.textures.exists('hero-mech-sheet')
            ? 'hero-mech-ai-walk'
            : undefined;
          this.applyUnitHitFeedback(
            m.sprite,
            m.shadow,
            p.vx >= 0 ? 1 : -1,
            true,
            hitAnim,
            walkAnim
          );
          this.spawnSparkBurst(p.sprite.x, p.sprite.y, true);
          this.spawnSurfaceExplosion(p.sprite.x, p.sprite.y, p.explosive);
          if (m.hp <= 0) {
            this.spawnSurfaceExplosion(m.sprite.x, groundY - 48, true);
            audioSystem.playSfx('explosion');
            m.sprite.destroy();
            m.shadow.destroy();
            this.liveHeroMech = null;
          }
          hit = true;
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
    } else if (entranceBreached || (this.liveDefenders.length === 0 && !this.liveHeroMech)) {
      this.finishLiveSurfaceBattle(false);
    } else {
      this.renderLiveBattleHpBars();
    }
  }

  private finishLiveSurfaceBattle(victory: boolean): void {
    const wasCounterattack = this.liveWaveIsCounterattack;
    this.liveWaveIsCounterattack = false;
    this.liveBattleActive = false;
    this.cleanupUndergroundInvasion();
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

    if (wasCounterattack) {
      if (victory) {
        this.economySystem.addFunds(3000);
        this.economySystem.state.food = Math.min(
          ECONOMY_LIMITS.MAX_FOOD,
          this.economySystem.state.food + 80
        );
        this.enemyAISystem.state.enemyBaseHp = Math.max(
          20,
          this.enemyAISystem.state.enemyBaseHp - 15
        );
        audioSystem.playSfx('victory');
        this.lastMessage = '🏆 反攻成功！摧毀敵方前線據點（戰利品 +3,000 萬、糧食 +80t）！';
        this.game.events.emit(
          'cutscene:show',
          '🏆 反攻成功！敵方前線據點已完全摧毀！（戰利品 +3,000 萬、糧食 +80t）'
        );
      } else {
        audioSystem.playSfx('alert');
        this.lastMessage = '⚠ 反攻據點受阻，部隊已安全撤回秘密基地重整！';
        this.game.events.emit('cutscene:show', '⚠ 反攻部隊安全撤回基地，整備後再戰！');
      }
      this.emitHudState();
      return;
    }

    if (victory) {
      this.wavesCleared += 1;
      this.economySystem.addFunds(2000);
      audioSystem.playSfx('victory');
      const aiMsg = this.enemyAISystem.recordWaveVictory(this.liveWaveIsMidBoss);
      this.lastMessage = `🎉 地面防衛勝利！（+2,000 萬，英雄返入基地）${aiMsg}`;
      this.game.events.emit('cutscene:show', '🏆 地面敵軍全數殲滅！秘密基地守住咗！');
      this.scheduleCounterattackIfEligible();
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
      if (res.ok) this.advanceTutorialHint('dig');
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
      if (res.ok) {
        if (roomType === 'hangar' || this.roomSystem.rooms.length >= 3) {
          this.advanceTutorialHint('hangar');
        } else {
          this.advanceTutorialHint('build');
        }
      }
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
