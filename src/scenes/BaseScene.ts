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

const ROOM_WORK_EMOTE: Record<RoomId, string> = {
  command: '📡',
  power: '⚡',
  research: '🔬',
  factory: '🔧',
  warehouse: '📦',
  security: '🛡',
  rest: '☕',
  medical: '💊',
  granary: '🌾',
  interrogation: '🚨',
  aux_power: '🔋',
  hangar: '🤖',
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
  private surfaceBgLayer!: Phaser.GameObjects.Container;
  private surfaceObjectLayer!: Phaser.GameObjects.Container;
  private roomVisualLayer!: Phaser.GameObjects.Container;
  private staffLayer!: Phaser.GameObjects.Container;
  private surfaceBattleLayer!: Phaser.GameObjects.Container;
  private liveBattleActive = false;
  private liveWaveIsMidBoss = false;
  private lowHpAlertShown = false;
  private turretFireCooldowns: number[] = [];
  private liveEnemies: Array<{
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    name: string;
    isGiant: boolean;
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
  }> = [];
  private liveJet: {
    sprite: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
    dir: 1 | -1;
    fireCooldownMs: number;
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
  private ambientStaff: Array<{
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    roleKey: string;
    ty: number;
    dir: 1 | -1;
    speed: number;
    pauseMs: number;
    emoteCooldownMs: number;
  }> = [];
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
    this.turretFireCooldowns = [];
    this.lastHoverCoord = null;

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
          this.refreshTileVisual(tx, ty);
        }
      }
    }
    this.mapSystem.hasSpecialDevice = data.map.hasSpecialDevice;
    this.mapSystem.elevatorCount = data.map.elevatorCount;
    this.mapSystem.treasuresFound = data.map.treasuresFound;

    this.roomSystem.rooms.splice(0, this.roomSystem.rooms.length, ...data.rooms);
    this.roomSystem.traps.splice(0, this.roomSystem.traps.length, ...(data.traps ?? []));
    this.roomSystem.recomputePower(this.mapSystem);
    this.rebuildRoomVisuals();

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
        return this.textures.exists('tile-art-soft') ? 'tile-art-soft' : 'tile-soft';
      case 'hard':
        return this.textures.exists('tile-art-hard') ? 'tile-art-hard' : 'tile-hard';
      case 'rock':
        return this.textures.exists('tile-art-rock') ? 'tile-art-rock' : 'tile-rock';
      case 'bedrock':
        return this.textures.exists('tile-art-bedrock') ? 'tile-art-bedrock' : 'tile-bedrock';
      case 'excavated':
        return 'tile-excavated';
    }
  }

  private applyTileSpriteLayout(
    sprite: Phaser.GameObjects.Image,
    geology: GeologyType,
    tx: number,
    ty: number
  ): void {
    sprite.setDisplaySize(
      GAME_CONSTANTS.CROSS_TILE_WIDTH,
      GAME_CONSTANTS.CROSS_TILE_HEIGHT
    );
    if (geology === 'excavated') {
      sprite.setFlip(false, false);
      sprite.setAngle(0);
    } else {
      // 決定性翻轉打破相鄰地質磚重複接縫（保持像素對齊）
      const hash = (tx * 7 + ty * 13) & 3;
      sprite.setFlip((hash & 1) === 1, (hash & 2) === 2);
      sprite.setAngle(0);
    }
  }

  /**
   * 地面帶背景（天空＋像素雲＋遠景剪影＋草地／表土分界線＋地下層數標尺）
   * 嚴格使用 PALETTE_HEX 16 色色板。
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

    const hasBgArt = this.textures.exists('bg-sky-mountain-city');
    if (hasBgArt) {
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

    // 沉實地面草皮與厚表土層（地上／地下清晰分界）
    g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 0.85);
    g.fillRect(ox, oy + surfH - 16, totalW, 5);
    g.fillStyle(PALETTE_HEX.EARTH_MID, 1);
    g.fillRect(ox, oy + surfH - 11, totalW, 5);
    g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
    g.fillRect(ox, oy + surfH - 6, totalW, 4);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(ox, oy + surfH - 2, totalW, 2);

    // 基地整體外框線
    const totalH = surfH + this.mapSystem.height * th;
    g.lineStyle(2, PALETTE_HEX.STEEL_GRAY, 1);
    g.strokeRect(ox - 1, oy - 1, totalW + 2, totalH + 2);
    this.surfaceBgLayer.add(g);

    // 地面分區標示（隨寬闊地圖自動置中）
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const tagStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Microsoft JhengHei", "PingFang HK", sans-serif',
      fontSize: '12px',
      color: PALETTE.PURE_WHITE,
      backgroundColor: PALETTE.DEEP_NAVY,
      padding: { x: 6, y: 2 },
    };
    const leftTag = this.add.text(ox + tw * (centerTx - 6.5), oy + 8, '▲ 地上偽裝設施區 (上限10)', tagStyle).setOrigin(0.5, 0);
    const midTag = this.add.text(ox + tw * centerTx, oy + 8, '▼ 秘密基地入口', {
      ...tagStyle,
      color: PALETTE.GOLD_BRIGHT,
    }).setOrigin(0.5, 0);
    const rightTag = this.add.text(ox + tw * (centerTx + 6.5), oy + 8, '▲ 地上防禦砲台區 (上限10)', tagStyle).setOrigin(0.5, 0);
    [leftTag, midTag, rightTag].forEach((t) => {
      t.setResolution(2);
      t.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    });
    this.surfaceBgLayer.add([leftTag, midTag, rightTag]);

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

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 10;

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
              .setDisplaySize(64, 88)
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
        const lbl = this.add.text(cx, groundY + 1, badgeText, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: entry.constructing ? PALETTE.GOLD_BRIGHT : PALETTE.PURE_WHITE,
          backgroundColor: PALETTE.VOID_BLACK,
          padding: { x: 3, y: 0 },
        }).setOrigin(0.5, 0);
        this.surfaceObjectLayer.add([img, lbl]);
      } else {
        const decor = hasDecorSheet
          ? this.add
              .image(cx, groundY + 2, 'surf-decor-sheet', slot % 3)
              .setOrigin(0.5, 1)
              .setDisplaySize(64, 88)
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
        const lbl = this.add.text(cx, groundY + 1, TURRET_SHORT_LABEL[turret.type], {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: PALETTE.CYBER_CYAN,
          backgroundColor: PALETTE.VOID_BLACK,
          padding: { x: 3, y: 0 },
        }).setOrigin(0.5, 0);
        this.surfaceObjectLayer.add([img, lbl]);
      } else {
        const decor = hasDecorSheet
          ? this.add
              .image(cx, groundY + 2, 'surf-decor-sheet', (slot + 1) % 3)
              .setOrigin(0.5, 1)
              .setDisplaySize(64, 88)
          : this.add.image(cx, groundY, `surf-empty-${(slot + 1) % 3}`).setOrigin(0.5, 1).setScale(surfScale);
        this.surfaceObjectLayer.add(decor);
      }
    }
  }

  private buildCrossSectionMap(): void {
    this.tileSprites = [];
    this.structureSprites = [];
    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      const spriteRow: Phaser.GameObjects.Image[] = [];
      const structRow: (Phaser.GameObjects.Image | null)[] = [];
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
          const structImg = this.add.image(pos.x, pos.y, `struct-${tileData.structure}`);
          structImg.setOrigin(0.5, 0.5);
          structImg.setDepth(2000 + ty);
          structRow.push(structImg);
        } else {
          structRow.push(null);
        }
      }
      this.tileSprites.push(spriteRow);
      this.structureSprites.push(structRow);
    }
  }

  private refreshTileVisual(tx: number, ty: number): void {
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
      return;
    }

    const structKey = `struct-${tileData.structure}`;
    if (existingStruct) {
      existingStruct.setTexture(structKey);
    } else {
      const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
      const structImg = this.add.image(pos.x, pos.y, structKey);
      structImg.setOrigin(0.5, 0.5);
      structImg.setDepth(2000 + ty);
      if (this.structureSprites[ty]) this.structureSprites[ty][tx] = structImg;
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

        // 格納庫專用：自動向上鋪設貫通至地表嘅「巨型垂直發射井」（兩側暖黃誘導燈）
        if (room.type === 'hangar' && this.textures.exists('hangar-launch-shaft')) {
          for (let sy = 0; sy < room.ty; sy += 1) {
            const shaftY =
              this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + sy * th + th / 2;
            const shaftImg = this.add.image(centerX, shaftY, 'hangar-launch-shaft');
            shaftImg.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(shaftImg);
          }
          // 地表隱藏發射井裝甲邊框
          const hatchY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 12;
          const hatchRim = this.add
            .rectangle(centerX, hatchY, boxW + 6, 10, PALETTE_HEX.SLATE_BLUE, 1)
            .setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.9);
          this.roomVisualLayer.add(hatchRim);
        }

        // 路線 A 統一無泥邊房間圖：按房間實際長方形貼滿顯示（零黑邊、零裁走重點）
        const img = this.add.image(centerX, centerY, artKey);
        img.setOrigin(0.5, 0.5);
        img.setDisplaySize(boxW, boxH);
        this.roomVisualLayer.add(img);

        // 細鋼構外框線，與相鄰走廊樓板無縫銜接
        const frame = this.add.rectangle(centerX, centerY, boxW - 1, boxH - 1);
        frame.setOrigin(0.5, 0.5);
        frame.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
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
      let color: string = PALETTE.PURE_WHITE;
      if (room.status === 'constructing') {
        badge = `${badge} ${room.remainingBuildHours.toFixed(1)}h`;
        color = PALETTE.GOLD_BRIGHT;
      } else if (room.status === 'unpowered') {
        badge = `${badge}[停電]`;
        color = PALETTE.CRIMSON_RED;
      } else if (room.hp < room.maxHp) {
        badge = `${badge} ${room.hp}%`;
        color = PALETTE.AMBER_ORANGE;
      }

      // AI 圖像房間將短 label 擺喺頂部細字 overlay，保留畫面主體清晰可見
      const labelY = useAiArt
        ? this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + room.ty * GAME_CONSTANTS.CROSS_TILE_HEIGHT + 7
        : midPos.y;
      const label = this.add.text(midPos.x, labelY, badge, {
        fontFamily: 'monospace',
        fontSize: useAiArt ? '9px' : '10px',
        color,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 2, y: 0 },
      });
      label.setOrigin(0.5, 0.5);
      if (useAiArt) label.setAlpha(0.88);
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

    const roles = ['staff-worker', 'staff-scientist', 'staff-guard'];
    const floors = [1, 1, 2, 2, 1, 2];
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const cols = [centerTx - 2, centerTx + 1, centerTx - 2, centerTx + 1, centerTx - 1, centerTx];
    for (let i = 0; i < floors.length; i += 1) {
      const ty = floors[i]!;
      const tx = cols[i]!;
      this.addAmbientStaffMember(tx, ty, roles[i % roles.length]!, i);
    }
  }

  private addAmbientStaffMember(tx: number, ty: number, roleKey: string, seedIdx: number): void {
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
    const x = pos.x + (seedIdx % 2 === 0 ? -14 : 14);

    const sheetKey = `${roleKey}-sheet`;
    const useAiSheet = this.textures.exists(sheetKey);
    const shadow = this.add.image(x, floorY + 1, 'unit-shadow').setOrigin(0.5, 0.5).setScale(0.9);
    const spr = useAiSheet
      ? this.add.sprite(x, floorY, sheetKey, 0).setOrigin(0.5, 1).setDisplaySize(46, 46)
      : this.add.sprite(x, floorY, `${roleKey}-0`).setOrigin(0.5, 1).setScale(1.35);
    spr.play(useAiSheet ? `${roleKey}-ai-walk` : `${roleKey}-walk`);
    this.staffLayer.add([shadow, spr]);

    this.ambientStaff.push({
      sprite: spr,
      shadow,
      roleKey,
      ty,
      dir: seedIdx % 2 === 0 ? 1 : -1,
      speed: 28 + (seedIdx % 3) * 8,
      pauseMs: (seedIdx % 4) * 350,
      emoteCooldownMs: 2500 + (seedIdx % 5) * 900,
    });
  }

  /**
   * 隨基地擴建動態增加人手（上限 12 名），等新起好嘅房間同樓層都有人工作
   */
  private syncAmbientStaffPopulation(): void {
    const targetCount = Math.min(12, 6 + this.roomSystem.rooms.length);
    if (this.ambientStaff.length >= targetCount) return;

    const roles = ['staff-worker', 'staff-scientist', 'staff-guard'];
    for (const room of this.roomSystem.rooms) {
      if (this.ambientStaff.length >= targetCount) break;
      const hasStaffOnFloor = this.ambientStaff.some((a) => a.ty === room.ty);
      if (!hasStaffOnFloor && this.mapSystem.canWalkOn(room.tx, room.ty)) {
        const role =
          room.type === 'research' || room.type === 'medical'
            ? 'staff-scientist'
            : room.type === 'security' || room.type === 'command'
              ? 'staff-guard'
              : roles[this.ambientStaff.length % roles.length]!;
        this.addAmbientStaffMember(room.tx, room.ty, role, this.ambientStaff.length);
      }
    }
  }

  private spawnStaffEmote(x: number, y: number, symbol: string): void {
    const bubble = this.add
      .text(x, y - 34, symbol, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 2, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9200);
    this.tweens.add({
      targets: bubble,
      y: y - 50,
      alpha: 0,
      duration: 1100,
      ease: 'Cubic.easeOut',
      onComplete: () => bubble.destroy(),
    });
  }

  private updateAmbientStaff(delta: number): void {
    const dt = delta / 1000;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    for (const agent of this.ambientStaff) {
      agent.emoteCooldownMs = Math.max(0, agent.emoteCooldownMs - delta);

      const useAiSheet = this.textures.exists(`${agent.roleKey}-sheet`);
      const walkAnim = useAiSheet ? `${agent.roleKey}-ai-walk` : `${agent.roleKey}-walk`;
      const workAnim = `${agent.roleKey}-ai-work`;

      if (agent.pauseMs > 0) {
        agent.pauseMs -= delta;
        const floorY =
          crossTileToWorld(12, agent.ty, this.mapOriginX, this.mapOriginY).y +
          GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 -
          5;
        if (useAiSheet) {
          if (agent.sprite.anims.currentAnim?.key !== workAnim) {
            agent.sprite.play(workAnim);
          }
          agent.sprite.y = floorY;
        } else {
          if (agent.sprite.anims.isPlaying) {
            agent.sprite.stop();
            agent.sprite.setTexture(`${agent.roleKey}-0`);
          }
          const bob = Math.sin(this.time.now * 0.012 + agent.ty) > 0.5 ? -1 : 0;
          agent.sprite.y = floorY + bob;
        }
        agent.shadow.setPosition(agent.sprite.x, floorY + 1);
        continue;
      }

      if (agent.sprite.anims.currentAnim?.key !== walkAnim) {
        agent.sprite.play(walkAnim);
      }

      const nextX = agent.sprite.x + agent.dir * agent.speed * dt;
      const lookAheadX = nextX + agent.dir * 14;
      const nextTx = Math.floor((lookAheadX - this.mapOriginX) / tw);
      const currTx = Math.floor((agent.sprite.x - this.mapOriginX) / tw);

      if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
        agent.sprite.x = nextX;
        agent.sprite.setFlipX(agent.dir < 0);
        agent.shadow.setPosition(nextX, agent.sprite.y + 1);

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
            const newFloorY = newPos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 6;
            agent.sprite.setPosition(newPos.x, newFloorY);
            agent.shadow.setPosition(newPos.x, newFloorY + 1);
            agent.pauseMs = 350;
            continue;
          }
        }

        // 喺房間入面偶爾停低做嘢＋彈出細小工作圖示
        if (this.rng() < 0.0055) {
          agent.pauseMs = 1100 + this.rng() * 1500;
          const room = this.roomSystem.getRoomAt(currTx, agent.ty);
          if (room && agent.emoteCooldownMs <= 0) {
            this.spawnStaffEmote(agent.sprite.x, agent.sprite.y, ROOM_WORK_EMOTE[room.type]);
            agent.emoteCooldownMs = 4500 + this.rng() * 3500;
          }
        }
      } else {
        agent.dir = agent.dir === 1 ? -1 : 1;
        agent.sprite.setFlipX(agent.dir < 0);
        agent.pauseMs = 450 + this.rng() * 750;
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
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.liveJet = null;
    this.liveHeroMech = null;
    this.turretFireCooldowns = this.facilitySystem.turrets.map(() => 250);
    this.liveBattleActive = true;
    this.liveWaveIsMidBoss = wave.isMidBossDirect;
    this.lowHpAlertShown = false;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 10;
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
        .setScale(isGiant ? 1.8 : 0.95);
      let spr: Phaser.GameObjects.Sprite;
      if (isGiant && hasEnemyMechSheet) {
        spr = this.add
          .sprite(spawnX, groundY, 'enemy-mech-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(78, 84);
        spr.play('enemy-mech-ai-walk');
      } else if (isGiant) {
        spr = this.add
          .sprite(spawnX, groundY, 'enemy-mech-0')
          .setOrigin(0.5, 1)
          .setScale(1.35);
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
        hp: e.hp,
        maxHp: e.maxHp,
        atk: e.atk,
        speed: isGiant ? 28 : 42,
        fireCooldownMs: 900 + idx * 320,
        rangePx: isGiant ? 240 : 150,
      });
    });

    // 2. 我方英雄由中央基地入口行出地面迎戰（第一位由金剛狼帶隊！）
    // 修正分身 bug：金剛狼同派出去迎戰嘅警衛離開地底基地，戰鬥結束先返入基地！
    if (this.testUnit) this.testUnit.setVisible(false);
    if (this.wolverineShadow) this.wolverineShadow.setVisible(false);
    let hiddenGuards = 0;
    for (const st of this.ambientStaff) {
      if (st.roleKey === 'staff-guard' && hiddenGuards < 2) {
        st.sprite.setVisible(false);
        st.shadow.setVisible(false);
        hiddenGuards += 1;
      }
    }

    const activeDefs = squad.slice(0, 3);
    activeDefs.forEach((u, idx) => {
      const isWolv = idx === 0 && this.textures.exists('wolverine-sheet');
      const spawnX = entranceX + 18 + idx * 34;
      const shadow = this.add
        .image(spawnX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(1.1);
      const spr = isWolv
        ? this.add.sprite(spawnX, groundY, 'wolverine-sheet', 0).setOrigin(0.5, 1).setDisplaySize(50, 50)
        : this.add
            .sprite(
              spawnX,
              groundY,
              this.textures.exists('staff-guard-sheet') ? 'staff-guard-sheet' : 'staff-guard-0',
              0
            )
            .setOrigin(0.5, 1)
            .setDisplaySize(46, 46);
      if (isWolv) spr.play('wolv-run');
      else if (this.textures.exists('staff-guard-sheet')) spr.play('staff-guard-ai-walk');
      this.surfaceBattleLayer.add([shadow, spr]);

      this.liveDefenders.push({
        sprite: spr,
        shadow,
        id: u.id,
        name: isWolv ? '金剛狼' : u.name,
        isWolverine: isWolv,
        hp: u.hp,
        maxHp: u.maxHp,
        atk: u.atk,
        def: u.def,
        speed: isWolv ? 68 : 54,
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
        .setScale(1.85)
        .setAlpha(0);
      const mechSpr = hasHeroMechSheet
        ? this.add
            .sprite(launchX, startY, 'hero-mech-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(81, 88)
        : this.add
            .sprite(launchX, startY, 'hero-mech-0')
            .setOrigin(0.5, 1)
            .setScale(1.45);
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
      // 垂直由發射井升上地面演出！
      this.tweens.add({
        targets: mechSpr,
        y: groundY,
        duration: 950,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          mechObj.launching = false;
          mechShadow.setAlpha(1);
          this.spawnSurfaceExplosion(launchX, groundY - 4, false);
        },
      });
    }

    audioSystem.playSfx('alert');
    this.lastMessage = `⚔ 地面防衛戰開始！我方 ${this.liveDefenders.length} ↔ 敵方 ${this.liveEnemies.length}（砲台自動開火！）`;
    this.game.events.emit('cutscene:show', `⚠ 敵軍進攻地面！【${wave.label}】全體迎擊！`);
    this.emitHudState();
  }

  private spawnSurfaceExplosion(x: number, y: number, big = false): void {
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
    const groundY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 10;
    const scorch = this.add.image(x, groundY + 1, 'fx-scorch').setDepth(3400).setAlpha(0.75);
    this.tweens.add({
      targets: scorch,
      alpha: 0,
      delay: 3500,
      duration: 1500,
      onComplete: () => scorch.destroy(),
    });
    if (big) {
      this.cameras.main.shake(160, 0.004);
    }
  }

  private updateLiveSurfaceBattle(delta: number): void {
    const dt = delta / 1000;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 10;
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

      const tex =
        turret.type === 'laser'
          ? 'fx-energy-orb'
          : turret.type === 'missile' || turret.type === 'drill_bomb'
            ? 'fx-missile'
            : 'fx-tracer';
      const dmg =
        turret.type === 'drill_bomb'
          ? 34
          : turret.type === 'missile'
            ? 24
            : turret.type === 'laser'
              ? 18
              : 12;
      const proj = this.add.image(turretX, turretY, tex).setDepth(9500).setFlipX(dir < 0);
      this.liveProjectiles.push({
        sprite: proj,
        vx: dir * (turret.type === 'machine_gun' ? 380 : 280),
        vy: turret.type === 'missile' ? -18 : 10,
        fromSide: 'player',
        damage: dmg,
        explosive: turret.type === 'missile' || turret.type === 'drill_bomb',
        lifeMs: 2600,
      });
      audioSystem.playSfx('click');
      this.turretFireCooldowns[slot] =
        (turret.type === 'machine_gun' ? 480 : turret.type === 'laser' ? 850 : 1200) *
        (hasAmmo ? 1 : 1.6);
    }

    // 1.5 高空戰機空中掠襲＋俯衝光彈支援
    if (this.liveJet) {
      const j = this.liveJet;
      j.sprite.x += j.dir * 260 * dt;
      j.sprite.y = this.mapOriginY + 84 + Math.sin(this.time.now * 0.005) * 10;
      if (j.sprite.x > ox + 23 * tw) {
        j.dir = -1;
        j.sprite.setFlipX(true);
      } else if (j.sprite.x < ox + 1 * tw) {
        j.dir = 1;
        j.sprite.setFlipX(false);
      }
      j.fireCooldownMs -= delta;
      const target = this.liveEnemies[0];
      if (target && j.fireCooldownMs <= 0 && Math.abs(target.sprite.x - j.sprite.x) < 380) {
        const dx = target.sprite.x - j.sprite.x;
        const dy = groundY - 22 - j.sprite.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const orb = this.add.image(j.sprite.x, j.sprite.y + 10, 'fx-energy-orb').setDepth(9500);
        this.liveProjectiles.push({
          sprite: orb,
          vx: (dx / len) * 340,
          vy: (dy / len) * 340,
          fromSide: 'player',
          damage: 22,
          explosive: true,
          lifeMs: 1800,
        });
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
          const orb = this.add
            .image(m.sprite.x + dir * 28, groundY - 38, 'fx-energy-orb')
            .setDepth(9510)
            .setScale(1.3);
          this.liveProjectiles.push({
            sprite: orb,
            vx: dir * 300,
            vy: 0,
            fromSide: 'player',
            damage: Math.max(24, Math.round(m.atk * 0.6)),
            explosive: true,
            lifeMs: 2200,
          });
          audioSystem.playSfx('special');
          m.fireCooldownMs = 1050;
        }
      }
    }

    // 2. 我方英雄推進＋近戰揮爪／遠程光彈
    for (const def of this.liveDefenders) {
      def.attackCooldownMs = Math.max(0, def.attackCooldownMs - delta);
      const target = this.liveEnemies[0];
      if (!target) continue;
      const dist = target.sprite.x - def.sprite.x;
      const stopDist = def.isWolverine ? 44 : 110;
      if (Math.abs(dist) > stopDist) {
        const dir = dist >= 0 ? 1 : -1;
        def.sprite.x += dir * def.speed * dt;
        def.sprite.setFlipX(dir < 0);
        def.shadow.setPosition(def.sprite.x, groundY + 1);
      } else if (def.attackCooldownMs <= 0) {
        if (def.isWolverine) {
          if (this.textures.exists('wolverine-sheet')) def.sprite.play('wolv-attack');
          const slash = this.add
            .image(target.sprite.x - 10, groundY - 26, 'fx-claw-slash')
            .setDepth(9540);
          this.tweens.add({
            targets: slash,
            alpha: 0,
            scaleX: 1.4,
            scaleY: 1.4,
            duration: 240,
            onComplete: () => slash.destroy(),
          });
          target.hp -= Math.max(12, Math.round(def.atk * 0.55));
          audioSystem.playSfx('special');
        } else {
          const orb = this.add.image(def.sprite.x + 14, groundY - 26, 'fx-energy-orb').setDepth(9500);
          this.liveProjectiles.push({
            sprite: orb,
            vx: dist >= 0 ? 270 : -270,
            vy: 0,
            fromSide: 'player',
            damage: Math.max(10, Math.round(def.atk * 0.45)),
            explosive: false,
            lifeMs: 1800,
          });
        }
        def.attackCooldownMs = def.isWolverine ? 650 : 950;
      }
    }

    // 3. 敵軍推進與反擊光彈
    let entranceBreached = false;
    for (const enemy of this.liveEnemies) {
      enemy.fireCooldownMs = Math.max(0, enemy.fireCooldownMs - delta);
      const nearestDef = this.liveDefenders[0];
      const targetX = nearestDef ? nearestDef.sprite.x : entranceX;
      const dist = enemy.sprite.x - targetX;
      if (dist > enemy.rangePx * 0.65) {
        enemy.sprite.x -= enemy.speed * dt;
        enemy.shadow.setPosition(enemy.sprite.x, groundY + 1);
      }
      if (enemy.sprite.x <= entranceX + 12 && !nearestDef) {
        entranceBreached = true;
      }
      if (nearestDef && Math.abs(dist) <= enemy.rangePx && enemy.fireCooldownMs <= 0) {
        const orb = this.add
          .image(enemy.sprite.x - 16, groundY - (enemy.isGiant ? 34 : 18), 'fx-energy-orb')
          .setDepth(9500)
          .setTint(PALETTE_HEX.CRIMSON_RED);
        this.liveProjectiles.push({
          sprite: orb,
          vx: dist >= 0 ? -240 : 240,
          vy: 0,
          fromSide: 'enemy',
          damage: Math.max(6, Math.round(enemy.atk * 0.35)),
          explosive: enemy.isGiant,
          lifeMs: 2200,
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

      let hit = false;
      if (p.fromSide === 'player') {
        for (const e of this.liveEnemies) {
          if (Math.abs(p.sprite.x - e.sprite.x) < (e.isGiant ? 30 : 20)) {
            e.hp -= p.damage;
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
            if (d.isWolverine && this.textures.exists('wolverine-sheet')) {
              d.sprite.play('wolv-guard');
            }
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
        this.spawnSurfaceExplosion(e.sprite.x, groundY - 20, true);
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

    // 6. 勝負結算
    if (this.liveEnemies.length === 0) {
      this.finishLiveSurfaceBattle(true);
    } else if (entranceBreached || this.liveDefenders.length === 0) {
      this.finishLiveSurfaceBattle(false);
    }
  }

  private finishLiveSurfaceBattle(victory: boolean): void {
    this.liveBattleActive = false;
    this.liveJet = null;
    this.liveHeroMech = null;
    for (const p of this.liveProjectiles) p.sprite.destroy();
    this.liveProjectiles = [];
    this.surfaceBattleLayer.removeAll(true);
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
