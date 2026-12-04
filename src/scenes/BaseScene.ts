import Phaser from 'phaser';
import {
  GAME_CONSTANTS,
  PALETTE,
  TileCoord,
  tileToWorld,
  worldToTile,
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
  private roomVisualLayer!: Phaser.GameObjects.Container;

  private hoverMarker!: Phaser.GameObjects.Image;
  private targetMarker!: Phaser.GameObjects.Image;
  private testUnit!: Phaser.GameObjects.Sprite;

  private unitTile: TileCoord = { tx: 12, ty: 12 };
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
    this.unitTile = { tx: 12, ty: 12 };
    this.moveTween = null;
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

    this.buildIsoMap();
    this.roomVisualLayer = this.add.container(0, 0);
    this.roomVisualLayer.setDepth(4000);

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

    this.testUnit.setDepth(this.testUnit.y + 5000);
  }

  private spawnPixelBurst(tx: number, ty: number, key: string, count = 6): void {
    const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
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
    }

    const completedResearch = this.researchSystem.advance(
      deltaGameHours,
      this.roomSystem.rooms
    );
    for (const res of completedResearch) {
      if (res.id === 'res_ammo_mg') this.personnelSystem.applyResearchBuff(3, 0, 0);
      else if (res.id === 'res_giant_armor') this.personnelSystem.applyResearchBuff(6, 4, 0);
      else if (res.id === 'res_apex_99') this.personnelSystem.applyResearchBuff(20, 15, 30);
      this.lastMessage = `🔬 研究完成：【${res.name}】— ${res.rewardSummary}！`;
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
    const fixed = EVENT_POOL.find((e) => e.triggerDay === day);
    const randomPool = EVENT_POOL.filter((e) => !e.triggerDay);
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
    if (res.ok) audioSystem.playSfx('build');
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
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onDemolishSurface = (): void => {
    const res = this.facilitySystem.demolishLastSurface();
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onBuildTurret = (id: TurretId): void => {
    const res = this.facilitySystem.buildTurret(id, this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
      audioSystem.playSfx('build');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onDemolishTurret = (): void => {
    const res = this.facilitySystem.demolishLastTurret();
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
      if (res.enemyWeakened) this.sabotageBonus += 2;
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
    if (this.inBattle || this.economySystem.state.bankrupt) return;
    const squad = this.personnelSystem.getSquadMembers();
    const giants = this.giantWeaponSystem.getDeployedCombatants();
    if (squad.length === 0 && giants.length === 0) {
      this.lastMessage = '目前沒有可出擊嘅健康戰鬥員或巨大兵器！';
      this.emitHudState();
      return;
    }

    const turretPower = this.facilitySystem.getTotalTurretPower();
    const wave = this.enemyAISystem.buildNextIncomingWave(turretPower);
    this.inBattle = true;
    this.lastMessage = wave.announcement;
    this.emitHudState();

    const launchData: BattleLaunchData = {
      squad,
      giantCombatants: giants,
      enemies: wave.enemies,
      battleTitle: wave.label,
      isBaseAssault: false,
      isMidBossDirect: wave.isMidBossDirect,
      activeCombo: this.personnelSystem.getActiveCombo(),
      seed: 20261204 + this.wavesCleared * 97 + this.missionId * 31,
    };
    this.scene.launch('BattleScene', launchData);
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
  }

  private getGeologyTextureKey(geology: GeologyType): string {
    switch (geology) {
      case 'soft': return 'tile-soft';
      case 'hard': return 'tile-hard';
      case 'rock': return 'tile-rock';
      case 'bedrock': return 'tile-bedrock';
      case 'excavated': return 'tile-excavated';
    }
  }

  private buildIsoMap(): void {
    this.tileSprites = [];
    this.structureSprites = [];
    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      const spriteRow: Phaser.GameObjects.Image[] = [];
      const structRow: (Phaser.GameObjects.Image | null)[] = [];
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tileData = this.mapSystem.getTile(tx, ty);
        const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
        const sprite = this.add.image(
          pos.x,
          pos.y,
          this.getGeologyTextureKey(tileData?.geology ?? 'bedrock')
        );
        sprite.setOrigin(0.5, 0.5);
        sprite.setDepth(pos.y);
        spriteRow.push(sprite);
        structRow.push(null);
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
      const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
      const structImg = this.add.image(pos.x, pos.y, structKey);
      structImg.setOrigin(0.5, 0.5);
      structImg.setDepth(pos.y + 50);
      if (this.structureSprites[ty]) this.structureSprites[ty][tx] = structImg;
    }
  }

  private rebuildRoomVisuals(): void {
    this.roomVisualLayer.removeAll(true);

    for (const trap of this.roomSystem.traps) {
      const pos = tileToWorld(trap.tx, trap.ty, this.mapOriginX, this.mapOriginY);
      const img = this.add.image(pos.x, pos.y - 1, `trap-${trap.type}`);
      img.setOrigin(0.5, 0.5);
      this.roomVisualLayer.add(img);
    }

    for (const room of this.roomSystem.rooms) {
      const roomTex = `room-${room.type}`;
      for (let dx = 0; dx < room.width; dx += 1) {
        for (let dy = 0; dy < room.height; dy += 1) {
          const pos = tileToWorld(
            room.tx + dx,
            room.ty + dy,
            this.mapOriginX,
            this.mapOriginY
          );
          const tileImg = this.add.image(pos.x, pos.y - 2, roomTex);
          tileImg.setOrigin(0.5, 0.5);
          this.roomVisualLayer.add(tileImg);

          if (room.status === 'constructing') {
            const ov = this.add.image(pos.x, pos.y - 2, 'room-constructing');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.status === 'unpowered') {
            const ov = this.add.image(pos.x, pos.y - 2, 'room-unpowered');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.hp < room.maxHp) {
            const ov = this.add.image(pos.x, pos.y - 2, 'room-damaged');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          }
        }
      }

      const midPos = tileToWorld(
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

      const label = this.add.text(midPos.x, midPos.y - 12, badge, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 2, y: 1 },
      });
      label.setOrigin(0.5, 0.5);
      this.roomVisualLayer.add(label);
    }
  }

  private spawnTreasureEffect(tx: number, ty: number): void {
    const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const icon = this.add.image(pos.x, pos.y - 8, 'icon-treasure');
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

  private createTestUnit(): void {
    const startPos = tileToWorld(
      this.unitTile.tx,
      this.unitTile.ty,
      this.mapOriginX,
      this.mapOriginY
    );
    this.testUnit = this.add.sprite(startPos.x, startPos.y - 6, 'unit-test-0');
    this.testUnit.setOrigin(0.5, 0.75);
    this.testUnit.setDepth(this.testUnit.y + 5000);
    this.testUnit.play('unit-idle');
  }

  private setupCamera(): void {
    const center = tileToWorld(12, 12, this.mapOriginX, this.mapOriginY);
    const cam = this.cameras.main;
    cam.centerOn(center.x, center.y);
    cam.setZoom(1.25);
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
        const pos = tileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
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
        cam.setZoom(Phaser.Math.Clamp(cam.zoom - deltaY * 0.001, 0.6, 2.2));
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
        if (res.treasureFound) this.spawnTreasureEffect(tile.tx, tile.ty);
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
    return worldToTile(
      worldPoint.x,
      worldPoint.y + GAME_CONSTANTS.TILE_HEIGHT / 2,
      this.mapOriginX,
      this.mapOriginY
    );
  }

  private moveUnitTo(target: TileCoord): void {
    const targetWorld = tileToWorld(target.tx, target.ty, this.mapOriginX, this.mapOriginY);
    this.targetMarker.setPosition(targetWorld.x, targetWorld.y);
    this.targetMarker.setVisible(true);

    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }

    const dist = Phaser.Math.Distance.Between(
      this.testUnit.x,
      this.testUnit.y,
      targetWorld.x,
      targetWorld.y - 6
    );
    const duration = Math.max(120, Math.min(1200, (dist / 180) * 1000));
    this.moveTween = this.tweens.add({
      targets: this.testUnit,
      x: targetWorld.x,
      y: targetWorld.y - 6,
      duration,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.unitTile = { ...target };
        this.targetMarker.setVisible(false);
        this.moveTween = null;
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
