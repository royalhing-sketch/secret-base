import Phaser from 'phaser';
import { BALANCE_CONFIG } from '../data/balance';
import {
  crossTileToWorld,
  GAME_CONSTANTS,
  PALETTE,
  PALETTE_HEX,
  TileCoord,
  worldToCrossTile,
} from '../config';
import {
  formatPatrolFloorsLabel,
  PATROL_PRESET_CYCLE_ORDER,
  PATROL_ROUTE_PRESETS,
  PatrolRoutePresetId,
  sanitizePatrolRoute,
  SecurityPatrolRoute,
} from '../data/defense';
import {
  createDefaultEquipmentState,
  EquipmentCategory,
  EquipmentHudState,
  EquipmentSaveState,
  getEquipmentById,
  getEquipmentPrereqName,
  getEquippedModifiers,
  isEquipmentPrereqMet,
  sanitizeEquipmentState,
} from '../data/equipment';
import {
  DIFFICULTY_STORAGE_KEY,
  DifficultyId,
  DynamicEventCategory,
  DynamicEventDefinition,
  DynamicEventPromptPayload,
  EVENT_POOL,
  formatDynamicEffectSummary,
  getDifficultyConfig,
  isDifficultyId,
  pickDynamicEvent,
  scaleDynamicEffect,
} from '../data/events';
import { FactionId, MERCHANDISE_RECIPES } from '../data/goods';
import { WeatherVisualOverlay } from '../graphics/weatherOverlay';
import {
  classifySpaceConnections,
  getConnectedCorridorVariant,
  isBuildToolMode,
  SpaceClassificationResult,
} from '../systems/spaceConnection';
import { isDevModeEnabled, DevModeHook } from '../systems/devMode';
import {
  WeatherCitizenNewsHudSnapshot,
  WeatherCitizenNewsSystem,
} from '../systems/weatherCitizenNews';
// 英雄天賦星盤（heroTechTree.ts：100 節點／10 分支）——與下方管理科技樹 techTree.ts（12 項）並存，勿混淆
import {
  advanceEnemyTechTreeAI as advanceEnemyHeroTechTreeAI,
  AggregatedTechStats as AggregatedHeroTechStats,
  allocatePlayerTechNode as allocatePlayerHeroTechNode,
  computeAggregatedTechStats as computeAggregatedHeroTechStats,
  createInitialTechTreeState as createInitialHeroTechTreeState,
  HERO_TECH_NODE_MAP,
  HeroTechTreeHudState,
  HeroTechTreeSaveState,
  resetPlayerTechTree as resetPlayerHeroTechTree,
  sanitizeTechTreeSaveState as sanitizeHeroTechTreeSaveState,
  TECH_ELEMENTS as HERO_TECH_ELEMENTS,
} from '../data/heroTechTree';
import {
  computeDailyDemand,
  computeMoraleBreakdown,
  createDefaultFacilityLevels,
  DailyLedgerEntry,
  getMoraleEffect,
  getSurfaceUpgradeCost,
  GoodsEconomySnapshot,
  MAX_SURFACE_FACILITY_LEVEL,
  MoraleBreakdown,
  MoraleEffect,
  MoraleSnapshot,
  PRICING_POLICIES,
  PricingMode,
} from '../data/management';
import {
  EARLY_ONBOARDING_MONSTER,
  getMissionById,
  getOnboardingStepSpec,
  MISSIONS,
  ONBOARDING_STEP_ORDER,
  OnboardingStepId,
} from '../data/missions';
import {
  BOSS_WEAKNESS_BONUS_MULT,
  BossAIProfile,
  BossPhaseBannerPayload,
  BossSkillPattern,
  BossTelegraphPayload,
  BossWeaknessType,
  formatBossWeaknesses,
  mapElementToWeakness,
  resolveBossProfileByNameOrId,
} from '../data/bossAI';
import {
  ALL_ROOMS,
  getTrapMaxCharges,
  getTrapRearmCost,
  getTrapUpgradeCost,
  MAX_TRAP_LEVEL,
  RoomId,
  SURFACE_FACILITIES,
  SurfaceFacilityId,
  TRAP_DEFS,
  TrapId,
  TURRET_DEFS,
  TurretId,
} from '../data/rooms';
// 管理研究科技樹（techTree.ts：兵器／防禦／經營 3 分支 × 4 階 = 12 項）——與英雄天賦星盤並存
import {
  AggregatedTechBonuses as AggregatedManageTechBonuses,
  aggregateTechBonuses as aggregateManageTechBonuses,
  getTechNodeById as getManageTechNodeById,
  getTechNodeStatus as getManageTechNodeStatus,
} from '../data/techTree';
import {
  ALL_EXPANDED_HERO_UNITS,
  ALL_EXPANDED_VILLAIN_UNITS,
  DEFAULT_GIANT_MECH_LOADOUT_ID,
  getGiantMechLoadout,
  getSentaiVehicleSpec,
  ACHIEVEMENT_DEFS,
  AchievementId,
  AchievementSaveState,
  buildCustomHeroUnitDef,
  CUSTOM_HERO_ID,
  CustomHeroConfig,
  CustomHeroSpecialId,
  getCustomHeroColor,
  getCustomHeroRole,
  getCustomHeroSpecial,
  getStaffCombatSpec,
  getUndergroundInvaderSpec,
  GIANT_HERO_UNITS,
  GIANT_MECH_LOADOUTS,
  GIANT_MONSTER_UNITS,
  GiantMechLoadoutId,
  HERO_PAIR_COMBOS,
  HeroPairComboDef,
  isValidGiantMechLoadoutId,
  SENTAI_FUSION_CONFIG,
  SentaiVehicleSpec,
  loadAchievementsFromStorage,
  loadCustomHeroFromStorage,
  sanitizeAchievementState,
  sanitizeCustomHeroConfig,
  saveAchievementsToStorage,
  saveCustomHeroToStorage,
  STAFF_COMBAT_TIERS,
  StaffCombatTier,
  StaffInvasionBehavior,
  StaffRoleId,
  UNDERGROUND_INVASION_CONFIG,
} from '../data/units';
import {
  AmbientStaffRole,
  ensureCleanRosterSheets,
  getGiantActionAnimSpec,
  getGiantIdleContentBbox,
  getGiantMonsterSheetFrame,
  getGiantMonsterVariantVisual,
  getGiantRobotSheetFrame,
  getGiantWalkAnimSpec,
  getHeroActionAnimSpec,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  getR2HeroSheetFrame,
  getR2VillainSheetFrame,
  getStaffVarietyIdleAnimKey,
  getStaffVarietyWalkAnimKey,
  getStaffVarietyWorkAnimKey,
  GIANT_ROBOTS_SHEET_KEY,
  GiantActionAnimSpec,
  HeroActionAnimSpec,
  isExpandedHeroId,
  isR2HeroId,
  isR2VillainId,
  isStaffVarietyRole,
  LegacyStaffRoleKey,
  R2_HEROES_SHEET_KEY,
  R2_VILLAINS_SHEET_KEY,
  resolveGiantMonstersSheetKey,
  resolveR1HeroesSheetKey,
  resolveR1VillainsSheetKey,
  resolveStaffSpriteVisual,
  isStaffRoleSheetKey,
  STAFF_VARIETY_SHEET_KEY,
  StaffVarietyRole,
} from '../graphics/rosterSprites';
import { PixelParticlePool } from '../graphics/particlePool';
import {
  createProceduralMotionState,
  isProceduralAttackLocked,
  isProceduralDeathDone,
  ProceduralMotionState,
  startProceduralSpecialCharge,
  stepProceduralMotion,
  triggerProceduralAttack,
  triggerProceduralBlock,
  triggerProceduralDeath,
  triggerProceduralHit,
  triggerProceduralRecoil,
  triggerProceduralSpecialBurst,
} from '../graphics/proceduralAnim';
import { RoomMicroMotionRenderer } from '../graphics/roomMicroMotion';
import { RoomLightingOverlay } from '../graphics/roomLighting';
import {
  ensurePainterlyRoomTextures,
  getPainterlyRoomTextureKey,
} from '../graphics/painterlyRooms';
import {
  createStaffAnimState,
  isSoldierStaffRole,
  resolveStaffWorkStyle,
  StaffAnimState,
  StaffMotionMode,
  StaffWorkPostStyle,
  stepStaffProceduralAnim,
  triggerStaffAttackRecoil,
} from '../graphics/staffProceduralAnim';
import { audioSystem, type AmbientState } from '../systems/audioSystem';
import {
  qualitySystem,
  type QualityProfile,
  type QualitySnapshot,
} from '../systems/qualitySystem';
import { isScreenShakeEnabled } from '../systems/screenShake';
import { ECONOMY_LIMITS, EconomySystem } from '../systems/economy';
import { ENEMY_UNIT_COSTS, EnemyAISystem, MissionClearScore } from '../systems/enemyAI';
import {
  FacilitySystem,
  getSurfaceFacilityAllowedZone,
  getSurfaceSlotZone,
  getSurfaceZoneLabel,
  isSurfaceFacilityAllowedInSlot,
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
import {
  CounterattackReadinessHudState,
  CounterattackReadinessInput,
  CounterattackReadinessReport,
  evaluateAllCounterattackReadiness,
  evaluateCounterattackReadiness,
} from '../systems/counterattackReadiness';
import { EvilOperationType, executeEvilOperation } from '../systems/operations';
import { PersonnelSummary, PersonnelSystem } from '../systems/personnelSystem';
import { ProductionSystem, ProductionTask } from '../systems/production';
import { RESEARCH_CATALOG, ResearchSystem, ResearchTask } from '../systems/research';
import {
  computeEndlessScore,
  DailyChallengeConfig,
  DailyCompletionRecord,
  EndlessLeaderboardEntry,
  GameModeId,
  generateRandomSeedCode,
  getDailyChallengeForDate,
  getDailyStreakCount,
  getEndlessWaveScaling,
  getTodayDateKey,
  hashSeedString,
  loadDailyRecords,
  loadEndlessLeaderboard,
  normalizeSeedCode,
  recordEndlessRun,
  ReplayHudState,
  saveDailyCompletion,
} from '../systems/replayMode';
import {
  MAX_TRAPS,
  MAX_UNDERGROUND_ROOMS,
  RoomInstance,
  RoomSystem,
} from '../systems/roomSystem';
import {
  assignTacticalRole,
  createEnemyTacticState,
  EnemyTacticState,
  resolveEnemyTacticalDecision,
  selectFocusTargetId,
  TACTICAL_ROLE_META,
  TacticalRole,
  TacticalTargetCandidate,
} from '../systems/tacticsAI';
import { ComboSystem, ComboSystemSnapshot } from '../systems/comboSystem';
import {
  evaluateTrapCombo,
  evaluateTrapComboForPlacement,
  TrapComboId,
} from '../systems/trapCombo';
import {
  exportSaveFile,
  hasSavedGame,
  loadFromLocalStorage,
  pickAndImportSaveFile,
  SaveDataV1,
  saveToLocalStorage,
} from '../systems/save';
import {
  BondBonusValues,
  BondHudSnapshot,
  BondSystem,
} from '../systems/bondSystem';
import {
  calculateFacilityEfficiencies,
  FacilityEfficiencySummary,
  HIRING_ROLE_DEFS,
  HIRING_ROLE_ORDER,
  HiringRoleId,
  ROOM_STAFF_REQUIREMENTS,
  StaffHiringHudSnapshot,
  StaffHiringSystem,
} from '../systems/staffHiring';
import {
  SpyFundingTier,
  SpyHudSnapshot,
  SpyMissionType,
  SpySystem,
} from '../systems/spySystem';
import {
  LifeHudSnapshot,
  LifeSystem,
  RECRUIT_RARITIES,
  TrainingCourseId,
} from '../systems/lifeSystem';
import type { BattleFinishedPayload } from './BattleScene';
import type {
  EnemyBaseAssaultMode,
  EnemyBaseFinishedPayload,
  EnemyBaseLaunchData,
} from './EnemyBaseScene';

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

export interface OnboardingHudState {
  active: boolean;
  skipped: boolean;
  completed: boolean;
  currentStep: OnboardingStepId | null;
  completedSteps: Record<OnboardingStepId, boolean>;
  prompt: string;
  hasPowerRoom: boolean;
  hasResearchRoom: boolean;
  hasPoweredResearchRoom: boolean;
  liveBattleActive: boolean;
}

export interface ManageTechTreeSnapshot {
  researchPoints: number;
  rpPerHour: number;
  unlockedIds: string[];
  bonuses: AggregatedManageTechBonuses;
}

interface ExtendedSaveDataV1 extends SaveDataV1 {
  morale?: {
    value: number;
    battleModifier: number;
    invasionDamageModifier: number;
    strikeWarningShown: boolean;
  };
  techTree?: {
    researchPoints: number;
    unlockedIds: string[];
  };
  goodsEconomy?: {
    pricingMode: PricingMode;
    publicSupport: number;
    demandIndex: number;
    marketEventLabel: string;
    facilityLevels: Record<SurfaceFacilityId, number>;
    ledger: DailyLedgerEntry[];
  };
  customHero?: CustomHeroConfig | null;
  achievements?: AchievementSaveState;
}

export interface TrapHudItem {
  id: number;
  type: TrapId;
  name: string;
  tx: number;
  ty: number;
  level: number;
  maxLevel: number;
  charges: number;
  maxCharges: number;
  rearmCost: number;
  upgradeCost: number | null;
}

export interface PatrolRouteHudItem {
  roomId: number;
  label: string;
  floor: number;
  preset: PatrolRoutePresetId;
  presetLabel: string;
  floors: number[];
  floorsLabel: string;
  activeSoldiers: number;
}

export interface InvasionAlarmHudState {
  active: boolean;
  invaderCount: number;
  floors: number[];
  deepestFloor: number;
  commandBreached: boolean;
  focusTx: number;
  focusTy: number;
}

export interface DefenseSummaryHud {
  traps: TrapHudItem[];
  depletedTrapCount: number;
  damagedTrapCount: number;
  totalRearmCost: number;
  patrolRoutes: PatrolRouteHudItem[];
  securityRoomCount: number;
  availableFloors: number[];
}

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
    trapName?: string | null;
    trapLevel?: number;
    trapCharges?: number;
    trapMaxCharges?: number;
    trapRearmCost?: number;
    trapUpgradeCost?: number | null;
  } | null;
  defenseSummary?: DefenseSummaryHud;
  invasionAlarm?: InvasionAlarmHudState;
  lastMessage: string;
  onboarding?: OnboardingHudState;
  difficulty?: DifficultyId;
  pendingEventActive?: boolean;
  morale: MoraleSnapshot;
  techTree: ManageTechTreeSnapshot;
  goodsEconomy: GoodsEconomySnapshot;
  staffHiring: StaffHiringHudSnapshot;
  weatherCitizenNews?: WeatherCitizenNewsHudSnapshot;
  bonds?: BondHudSnapshot;
  life: LifeHudSnapshot;
  comboHud?: {
    inLiveBattle: boolean;
    sentai: {
      teamName: string;
      mechName: string;
      finisherName: string;
      membersAlive: number;
      membersRequired: number;
      ready: boolean;
      fusing: boolean;
      active: boolean;
      remainingSec: number;
      cooldownSec: number;
      finisherReady: boolean;
      finisherCooldownSec: number;
      hpBonusPct: number;
      atkBonusPct: number;
    };
    pairCombos: Array<{
      id: string;
      name: string;
      partnerNames: string;
      energyPct: number;
      ready: boolean;
      cooldownSec: number;
      onField: boolean;
    }>;
    mechLoadout: {
      activeId: GiantMechLoadoutId;
      activeName: string;
      activeShortLabel: string;
      switchCooldownSec: number;
      mechActive: boolean;
    };
  };
  customHero?: CustomHeroConfig | null;
  achievements?: AchievementSaveState;
  photoMode?: boolean;
  photoPanorama?: boolean;
  heroTechTree?: HeroTechTreeHudState;
  equipment?: EquipmentHudState;
  replay?: ReplayHudState;
  counterattackReadiness?: CounterattackReadinessHudState;
  spy?: SpyHudSnapshot;
}

const ONBOARDING_STORAGE_KEY = 'secret_base_onboarding_v1';

type SaveDataV1Extended = ExtendedSaveDataV1 & {
  difficulty?: DifficultyId;
  lastDynamicEventId?: string | null;
};

export interface ComboCutinPayload {
  title: string;
  subtitle: string;
  kind: 'sentai_fusion' | 'sentai_finisher' | 'pair_combo' | 'mech_loadout';
  leftUnitId?: string;
  rightUnitId?: string;
  colors: readonly [number, number];
}

export interface GiantRepairCooldownState {
  remainingHours: number;
  totalHours: number;
  baseRepairCost: number;
  repairCost: number;
  damageRatio: number;
}

export interface DeployGiantOption {
  id: string;
  name: string;
  subtitle: string;
  fundsCost: number;
  ammoCost: number;
  locked: boolean;
  lockReason?: string;
  repairCooldownHours?: number;
  repairCost?: number;
  canInstantRepair?: boolean;
}

export interface DeployHeroOption {
  id: string;
  name: string;
  subtitle: string;
  isCustom?: boolean;
  isGuestPair?: boolean;
  hp?: number;
  maxHp?: number;
  hpPct?: number;
  isCriticallyInjured?: boolean;
}

export interface DeploySelection {
  giantIds: string[];
  heroIds: string[];
  includeSentaiGroup: boolean;
  includeSupportJet?: boolean;
}

export interface DeployPromptPayload {
  faction: FactionId;
  waveLabel: string;
  enemyCount: number;
  isMidBoss: boolean;
  hangarReady: boolean;
  availableFunds: number;
  availableAmmo: number;
  giants: DeployGiantOption[];
  heroes: DeployHeroOption[];
  sentaiGroup: {
    available: boolean;
    teamName: string;
    mechName: string;
    memberCount: number;
    fundsCost: number;
    ammoCost: number;
    locked: boolean;
    lockReason?: string;
  };
  supportJet: {
    available: boolean;
    fundsCost: number;
    ammoCost: number;
    locked: boolean;
    lockReason?: string;
  };
  initialSelection: DeploySelection;
  difficulty?: DifficultyId;
  medicalRecoverySummary?: string;
  undeployedHeroes?: Array<{ id: string; name: string; status: string }>;
}

const GIANT_SORTIE_FUNDS_COST = BALANCE_CONFIG.sortieCost.giantFunds;
const GIANT_SORTIE_AMMO_COST = BALANCE_CONFIG.sortieCost.giantAmmo;
const SENTAI_SORTIE_FUNDS_COST = BALANCE_CONFIG.sortieCost.sentaiFunds;
const SENTAI_SORTIE_AMMO_COST = BALANCE_CONFIG.sortieCost.sentaiAmmo;
const SUPPORT_JET_FUNDS_COST = BALANCE_CONFIG.sortieCost.supportJetFunds;
const SUPPORT_JET_AMMO_COST = BALANCE_CONFIG.sortieCost.supportJetAmmo;
const HANGAR_LOCK_REASON = '需要格納庫＋發射井';
const SUPPORT_JET_HANGAR_LOCK_REASON = '需要小型格納庫';

/**
 * 視覺顯示尺寸集中常數表（只控視覺 displaySize／scale／offset，不影響玩法判定半徑）：
 * 層級比例：基地人員(52) < 英雄(56/66) < 砲台(68) <= 地上設施(76) < 支援戰機(150x56) ≈ 巨機(152) / 五機巨機部件(152–208)
 */
const VISUAL_SCALE_CONSTANTS = {
  AMBIENT_STAFF_SIZE: 52,
  AMBIENT_STAFF_FALLBACK_SCALE: 1.25,
  HERO_STANDARD_SIZE: 56,
  HERO_BULKY_SIZE: 66,
  TURRET_SIZE: 68,
  TURRET_DISPLAY_SIZES: {
    machine_gun: { w: 68, h: 68 },
    laser: { w: 66, h: 66 },
    missile: { w: 68, h: 68 },
    drill_bomb: { w: 72, h: 72 },
    shield: { w: 68, h: 68 },
  } as Record<string, { w: number; h: number }>,
  SURFACE_FACILITY_SIZE: 76,
  SURFACE_FACILITY_DISPLAY_SIZES: {
    dept_store: { w: 96, h: 62 },
    hotel: { w: 96, h: 62 },
    farm: { w: 88, h: 66 },
    hospital: { w: 94, h: 64 },
    broadcast: { w: 78, h: 90 },
    onsen: { w: 88, h: 66 },
  } as Record<string, { w: number; h: number }>,
  SURFACE_ENTRANCE_W: 84,
  SURFACE_ENTRANCE_H: 84,
  SUPPORT_JET_ART_W: 150,
  SUPPORT_JET_ART_H: 46,
  SUPPORT_JET_W: 150,
  SUPPORT_JET_H: 56,
  SUPPORT_JET_FALLBACK_SCALE: 1.85,
  GIANT_PRIMARY_SIZE: 152,
} as const;

export type ProjectileKind = 'missile' | 'scatter' | 'homing' | 'beam' | 'orb' | 'tracer';

const DEPLOY_SELECTION_STORAGE_KEY = 'secret_base_deploy_selection_v1';

type SaveDataV1WithLoadout = SaveDataV1Extended & {
  heroTechTree?: HeroTechTreeSaveState;
  giantMechLoadout?: GiantMechLoadoutId;
  giantRepairCooldowns?: Record<string, GiantRepairCooldownState>;
  equipment?: EquipmentSaveState;
};

const ROOM_SHORT_LABEL: Record<RoomId, string> = {
  command: '司令室',
  power: '動力室',
  research: '研究室',
  factory: '工場',
  warehouse: '倉庫',
  security: '保安室',
  rest: '保養所',
  medical: '保健室',
  granary: '食糧庫',
  interrogation: '尋問室',
  aux_power: '輔助動力室',
  hangar: '格納庫',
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

/** LIVELY BASE：地下動態人員效能上限（依聘用人數生成，封頂 72） */
const MAX_AMBIENT_STAFF = 72;
const MAX_CONCURRENT_STAFF_EMOTES = 6;
const MAX_OFFSCREEN_STAFF_UPDATES_HIGH = 14;
const MAX_OFFSCREEN_STAFF_UPDATES_LOW = 6;
const PATROL_FORMATION_SPACING_PX = 20;
const STAFF_VARIETY_CLEAN_SHEET_KEY = 'staff-variety-clean-sheet';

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

type StaffElevatorState =
  | 'none'
  | 'toElevator'
  | 'boarding'
  | 'riding'
  | 'exiting';

interface StaffCrossFloorPlan {
  state: StaffElevatorState;
  goalTx: number;
  goalTy: number;
  path: TileCoord[];
  pathIndex: number;
  elevatorTx: number;
  fromTy: number;
  toTy: number;
  doorX: number;
  exitTargetX: number;
  cabinSlotOffsetX: number;
  stateMs: number;
  isStairs: boolean;
  stairsRideMs: number;
  stairsRideTotalMs: number;
  stairsFromFloorY: number;
  stairsToFloorY: number;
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
  varietyWorkAnimKey?: string | null;
  varietyIdleAnimKey?: string | null;
  varietyIdleFrame: number;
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
  patrolTargetTy: number;
  patrolRouteFloorIdx: number;
  patrolFloorStayMs: number;
  interceptTargetTy: number;
  ty: number;
  dir: 1 | -1;
  speed: number;
  pauseMs: number;
  elevatorRideMs: number;
  elevatorRideTotalMs: number;
  elevatorRideFromFloorY: number;
  elevatorRideToFloorY: number;
  elevatorPlan: StaffCrossFloorPlan;
  emoteCooldownMs: number;
  baseScaleX: number;
  baseScaleY: number;
  baseShadowScale: number;
  footBottomPadPx: number;
  isSoldier: boolean;
  workStyle: StaffWorkPostStyle;
  lastRoomCheckTx: number;
  lastRoomCheckTy: number;
  offscreenAccumMs: number;
  animState: StaffAnimState;
  reaction: 'ambient' | 'flee' | 'engage';
  hiringRole?: HiringRoleId;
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
  source: 'breach' | 'event';
  motion: ProceduralMotionState;
}

const SURFACE_SHORT_LABEL: Record<SurfaceFacilityId, string> = {
  dept_store: '百貨',
  farm: '農田',
  hospital: '醫院',
  broadcast: '放送',
  onsen: '溫泉',
  hotel: '旅館',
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

const MAX_DAMAGE_NUMBERS = 24;
const SPECIAL_CLOSEUP_COOLDOWN_MS = 5500;

interface PooledDamageNumber {
  text: Phaser.GameObjects.Text;
  active: boolean;
  x: number;
  y: number;
  vy: number;
  elapsedMs: number;
  durationMs: number;
  baseScale: number;
}

interface QaSurfaceUnitSnapshot {
  id: string;
  kind: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  animKey: string | null;
  textureKey: string | null;
  fireCooldownMs?: number;
  attackCount?: number;
  tacticRole?: TacticalRole;
  tacticTargetId?: string | null;
}

interface QaCommandRoomSnapshot {
  hp: number;
  maxHp: number;
  status: string;
}

interface QaStateSnapshot {
  liveBattleActive: boolean;
  inBattle: boolean;
  currentTool: BaseToolMode;
  pendingDeploy: boolean;
  bankrupt: boolean;
  bankruptReason: string | null;
  lastMessage: string;
  wavesCleared: number;
  playerSurfaceUnitCount: number;
  playerSurfaceUnits: QaSurfaceUnitSnapshot[];
  enemySurfaceUnitCount: number;
  enemySurfaceUnits: QaSurfaceUnitSnapshot[];
  defenders: Array<{ id: string; animKey: string | null; textureKey: string | null }>;
  enemies: Array<{ id: string; animKey: string | null; textureKey: string | null }>;
  commandRoom: QaCommandRoomSnapshot | null;
  surfaceFacilityTotalHp: number;
  undergroundInvaderCount: number;
  hangarReady: boolean;
  giantLocked: boolean;
  giantLockReason: string | null;
  jetSelected: boolean;
  jetActive: boolean;
  currentFunds: number;
  currentAmmo: number;
  projectileKindsFired: Record<ProjectileKind, number>;
  difficulty: DifficultyId;
  giantCooldown: {
    enabled: boolean;
    activeCount: number;
    units: Record<
      string,
      {
        remainingHours: number;
        totalHours: number;
        repairCost: number;
        damageRatio: number;
      }
    >;
  };
  heroMedical: {
    operationalMedicalRooms: number;
    medicalEfficiency: number;
    hpPerHour: number;
    injuredCount: number;
    criticalCount: number;
    heroes: Array<{
      id: string;
      name: string;
      hp: number;
      maxHp: number;
      hpPct: number;
      critical: boolean;
    }>;
  };
  enemyResources: {
    warFunds: number;
    warFundsCap: number;
    warFundsRatePerHour: number;
    powerOutput: number;
    baseFunds: number;
    stageLabel: string;
    lastWaveSpent: number;
    lastWaveDowngraded: boolean;
  };
  balance: {
    day: number;
    dailySalary: number;
    dailyMaintenance: number;
    dailyExpense: number;
    projectedDailyIncome: number;
    projectedNetProfit: number;
    fundsRunwayDays: number;
    dailyFoodConsumption: number;
    foodRunwayDays: number;
    enemyDevLevel: number;
    enemyDevPoints: number;
    waveHpMultiplier: number;
    waveAtkMultiplier: number;
    sortieCosts: {
      giantFunds: number;
      giantAmmo: number;
      sentaiFunds: number;
      sentaiAmmo: number;
      jetFunds: number;
      jetAmmo: number;
    };
  };
  roomLighting: {
    enabled: boolean;
    litRoomCount: number;
    activeDustCount: number;
    parallaxEnabled: boolean;
  };
  tacticsRoles: Array<{
    id: string;
    role: TacticalRole;
    targetId: string | null;
  }>;
  heroCombo: ComboSystemSnapshot;
  citizenEconomy: {
    satisfaction: number;
    panic: number;
    citizenIncomeMult: number;
    combinedSurfaceIncomeMult: number;
    projectedSurfaceBase: number;
  };
  trapCombos: Array<{
    id: number;
    type: TrapId;
    tx: number;
    ty: number;
    combos: readonly TrapComboId[];
    label: string;
  }>;
}

interface BaseSceneQaHook {
  state: () => QaStateSnapshot;
  startBattle: () => QaStateSnapshot;
  confirmDeploy: () => QaStateSnapshot;
  forceBattleBypassGates: (options?: {
    withGiant?: boolean;
    withJet?: boolean;
    withSentai?: boolean;
  }) => QaStateSnapshot;
  bringUnitsToCombat: () => QaStateSnapshot;
  ensureCommandRoom: () => QaStateSnapshot;
  ensureHangar: (giantId?: string) => QaStateSnapshot;
  forceExplosion: () => QaStateSnapshot;
  forceBatch7Battle: () => QaStateSnapshot;
  spawnQaUnit: (id: string, side: 'player' | 'enemy') => QaStateSnapshot;
  killPlayerSurfaceUnits: () => QaStateSnapshot;
  damageCommandRoom: (amount?: number) => QaStateSnapshot;
  occupyCommandRoom: () => QaStateSnapshot;
  skipOnboarding: () => QaStateSnapshot;
  triggerOrigPresentation: (kind: string) => boolean;
  setDifficulty: (difficulty: DifficultyId) => QaStateSnapshot;
  setCitizenSatisfaction: (satisfaction: number, panic?: number) => QaStateSnapshot;
  triggerHeroComboTest: () => QaStateSnapshot;
  setupTrapComboTest: () => QaStateSnapshot;
  elevatorTest: (action: string, tx?: number, ty?: number) => Record<string, unknown>;
  spaceConnectionTest: (
    action: string,
    arg?: string | number,
    arg2?: number,
    arg3?: number
  ) => Record<string, unknown>;
  inspectSurfaceUnits: () => Record<string, unknown>;
  playQaMonsterAnim: (
    unitId: string,
    kind: 'idle' | 'walk' | 'attack1' | 'attack2' | 'block' | 'hurt' | 'special'
  ) => boolean;
  setQaPaused: (paused: boolean) => QaStateSnapshot;
  focusQaCamera: (x: number, y: number, zoom: number) => QaStateSnapshot;
  clearQaOverlays: () => QaStateSnapshot;
}
/** 效能上限與物件池常數（目標穩定 60fps、熱迴圈零配置） */
const MAX_POOLED_FX = 40;
const MAX_LIVE_PROJECTILES = 48;
const MAX_SCORCH_DECALS = 10;
const MAX_ACTIVE_EXPLOSIONS = 8;
const MAX_ACTIVE_LASERS = 8;
const MAX_ACTIVE_LIGHTNING_ARCS = 8;
const HUD_SYNC_INTERVAL_MS = 330;
const HOVER_HUD_THROTTLE_MS = 100;
const HP_BAR_REDRAW_INTERVAL_MS = 50;
const PERSONNEL_SYNC_INTERVAL_MS = 500;

/** 跨系統數值疊加上限常數（防乘算爆炸，維持後期攻防挑戰性） */
const MAX_TOTAL_ATK_MULT = 2.6;
const MAX_TOTAL_HP_MULT = 2.5;
const MAX_TOTAL_TURRET_DMG_MULT = 2.5;
const MAX_TOTAL_TURRET_RATE_MULT = 2.0;
const MAX_TOTAL_INCOME_MULT = 2.4;
const MAX_TOTAL_WORK_SPEED_MULT = 2.2;
const MAX_ENEMY_TOTAL_HP_MULT = 2.8;
const MAX_ENEMY_TOTAL_ATK_MULT = 2.2;
const MAX_ASSAULT_ATK_MULT = 2.4;
const MAX_ASSAULT_HP_MULT = 2.3;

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
  private staffHiringSystem!: StaffHiringSystem;
  private bondSystem!: BondSystem;
  private spySystem!: SpySystem;
  private lifeSystem!: LifeSystem;
  private mascotSprite: Phaser.GameObjects.Image | null = null;
  private mascotShadow: Phaser.GameObjects.Image | null = null;
  private mascotNameLabel: Phaser.GameObjects.Text | null = null;
  private mascotBubble: Phaser.GameObjects.Text | null = null;
  private mascotBubbleTimerMs = 0;
  private mascotFloorTy = 0;
  private mascotDir = 1;
  private mascotWalkPhase = 0;
  private mascotHopTimerMs = 0;
  private researchSystem!: ResearchSystem;
  private productionSystem!: ProductionSystem;
  private enemyAISystem!: EnemyAISystem;

  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private structureSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private elevatorFgSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private elevatorCabinLayer!: Phaser.GameObjects.Container;
  private elevatorForegroundLayer!: Phaser.GameObjects.Container;
  private elevatorCabins: Map<
    number,
    {
      sprite: Phaser.GameObjects.Image;
      currentTy: number;
      targetTy: number;
      moving: boolean;
      tween: Phaser.Tweens.Tween | null;
    }
  > = new Map();
  private qaTrackedStaffAgent: AmbientStaffAgent | null = null;
  private geologyDetailSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private undergroundPropSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private geologyBlendGraphics!: Phaser.GameObjects.Graphics;
  private excavationEdgeGraphics!: Phaser.GameObjects.Graphics;
  private metallicEdgeGraphics!: Phaser.GameObjects.Graphics;
  private buildHintGraphics!: Phaser.GameObjects.Graphics;
  private spaceClassification: SpaceClassificationResult | null = null;
  private spaceConnectionsDirty = false;
  private buildHintDirty = false;
  private lastBuildHintTileCount = 0;
  private surfaceBgLayer!: Phaser.GameObjects.Container;
  private surfaceSkyTile: Phaser.GameObjects.TileSprite | null = null;
  private surfaceObjectLayer!: Phaser.GameObjects.Container;
  private roomVisualLayer!: Phaser.GameObjects.Container;
  private roomForegroundLayer!: Phaser.GameObjects.Container;
  private roomLighting!: RoomLightingOverlay;
  private roomMicroMotion!: RoomMicroMotionRenderer;
  private roomParticlePool!: PixelParticlePool;
  private comboSystem: ComboSystem = new ComboSystem();
  private nextEnemyCombatUid = 1;
  private readonly tacticCandidatesBuf: TacticalTargetCandidate[] = [];
  private trapPreviewGraphics!: Phaser.GameObjects.Graphics;
  private trapPreviewLabel!: Phaser.GameObjects.Text;
  private staffLayer!: Phaser.GameObjects.Container;
  private undergroundInvaderLayer!: Phaser.GameObjects.Container;
  private surfaceBattleLayer!: Phaser.GameObjects.Container;
  private weatherCitizenNews!: WeatherCitizenNewsSystem;
  private weatherOverlay!: WeatherVisualOverlay;
  private battleAuraGraphics!: Phaser.GameObjects.Graphics;
  private battleParticlePool!: PixelParticlePool;
  private battleHpGraphics!: Phaser.GameObjects.Graphics;
  private bossTelegraphGraphics!: Phaser.GameObjects.Graphics;
  private bossTelegraphText!: Phaser.GameObjects.Text;
  private liveBattleActive = false;
  private pendingDeployWave: {
    wave: ReturnType<EnemyAISystem['buildNextIncomingWave']>;
    squad: ReturnType<PersonnelSystem['getSquadMembers']>;
  } | null = null;
  private liveWaveIsMidBoss = false;
  private liveWaveIsCounterattack = false;
  private liveWaveIsEarlyMonster = false;
  private counterattackTimer: Phaser.Time.TimerEvent | null = null;
  private earlyMonsterAutoTimer: Phaser.Time.TimerEvent | null = null;
  private lowHpAlertShown = false;
  private onboardingActive = false;
  private onboardingSkipped = false;
  private onboardingCompleted = false;
  private onboardingIntroShown = false;
  private earlyMonsterTriggered = false;
  private onboardingSteps: Record<OnboardingStepId, boolean> = {
    dig: false,
    build: false,
    research: false,
    factory: false,
    sortie: false,
  };
  private onboardingWorldHighlight: Phaser.GameObjects.Graphics | null = null;
  private turretFireCooldowns: number[] = [];
  private turretSprites: Array<{ img: Phaser.GameObjects.Image; baseX: number } | null> = [];
  private pendingSurfaceBuildType: SurfaceFacilityId | null = null;
  private surfaceDemolishMode = false;
  private surfacePlacementOverlay: Phaser.GameObjects.Container | null = null;
  // 原作演出強化層狀態（純視覺，戰鬥結束與場景 SHUTDOWN 統一清理）
  private surfaceFacilityVisuals: Array<{
    key: string;
    img: Phaser.GameObjects.Image;
    baseX: number;
    groundY: number;
    type: SurfaceFacilityId;
    constructing: boolean;
  }> = [];
  private surfaceDisguiseOverlays: Phaser.GameObjects.GameObject[] = [];
  private surfaceDisguiseActive = false;
  private surfaceDamageVisuals = new Map<
    string,
    { hpRatio: number; x: number; y: number; smokeAccumMs: number; fireAccumMs: number }
  >();
  private surfaceRubbleOverlays: Phaser.GameObjects.GameObject[] = [];
  private activeCityDebrisCount = 0;
  private activeFleePaperCount = 0;
  private activeRoomAlarmCount = 0;
  private origPresentationObjects: Phaser.GameObjects.GameObject[] = [];
  private fusionLetterboxTop: Phaser.GameObjects.Rectangle | null = null;
  private fusionLetterboxBottom: Phaser.GameObjects.Rectangle | null = null;
  private interrogationOverlay: Phaser.GameObjects.Container | null = null;
  private interrogationTimers: Phaser.Time.TimerEvent[] = [];
  private lastShakeAtMs = 0;
  private lastFootstepShakeAtMs = 0;
  private readonly onHeavyFootstepThud = (): void => {
    if (!this.visualEffectsEnabled || !isScreenShakeEnabled() || this.qualityProfile.tier === 'low') return;
    const now = this.time.now;
    if (now - this.lastFootstepShakeAtMs < 360) return;
    this.lastFootstepShakeAtMs = now;
    this.cameras.main.shake(60, 0.0011);
  };
  private dyingUnits: Array<{
    active: boolean;
    sprite: Phaser.GameObjects.Sprite | null;
    shadow: Phaser.GameObjects.Image | null;
    label: Phaser.GameObjects.Text | null;
    motion: ProceduralMotionState | null;
    baseY: number;
    facingDir: 1 | -1;
  }> = [];
  private liveEnemies: Array<{
    unitId?: string;
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    name: string;
    isGiant: boolean;
    isGiantMonster: boolean;
    isR1Villain: boolean;
    idleTextureKey?: string;
    idleFrame?: number;
    walkAnimKey?: string;
    actionSpec?: GiantActionAnimSpec;
    heroActionSpec?: HeroActionAnimSpec;
    attackCount?: number;
    lowHpSpecialTriggered?: boolean;
    isOutpost?: boolean;
    isTurretDefender?: boolean;
    isEnemyFacility?: boolean;
    enemyFacilityId?: string;
    flying: boolean;
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    atk: number;
    speed: number;
    fireCooldownMs: number;
    rangePx: number;
    motion: ProceduralMotionState;
    burnMs: number;
    burnDps: number;
    burnTickAccumMs: number;
    slowMs: number;
    slowPct: number;
    freezeMs: number;
    bossProfile?: BossAIProfile;
    bossPhase?: 1 | 2 | 3;
    bossMaxPhases?: 2 | 3;
    bossBaseAtk?: number;
    bossBaseSpeed?: number;
    bossBaseFireCooldownMs?: number;
    weaknessExposedShown?: boolean;
    telegraphState?: 'idle' | 'charging';
    telegraphCooldownMs?: number;
    telegraphRemainingMs?: number;
    telegraphDurationMs?: number;
    telegraphSkillName?: string;
    telegraphPattern?: BossSkillPattern;
    telegraphWarningText?: string;
    telegraphCounterHits?: number;
    telegraphTargetX?: number;
    variantTint?: number;
    variantAuraColor?: number;
    frenzyRemainingMs?: number;
    weakPartHits?: number;
    isSummonedMinion?: boolean;
    combatUid?: number;
    tacticState?: EnemyTacticState;
    tacticBadge?: Phaser.GameObjects.Text;
  }> = [];
  private liveDefenders: Array<{
    sprite: Phaser.GameObjects.Sprite;
    shadow: Phaser.GameObjects.Image;
    id: string;
    name: string;
    isWolverine: boolean;
    isR1Hero: boolean;
    heroActionSpec?: HeroActionAnimSpec;
    idleTextureKey?: string;
    idleFrame?: number;
    walkAnimKey?: string;
    fireAnimKey?: string;
    hitAnimKey?: string;
    attackCount?: number;
    flying: boolean;
    isMelee: boolean;
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    atk: number;
    def: number;
    speed: number;
    attackCooldownMs: number;
    motion: ProceduralMotionState;
    energy: number;
    fusedHidden: boolean;
    vehicleSpec?: SentaiVehicleSpec;
    vehicleLabel?: Phaser.GameObjects.Text;
    customColorHex?: number;
    customSpecialId?: CustomHeroSpecialId;
    customSpecialCooldownMs?: number;
    shieldHp?: number;
    burnMs: number;
    burnDps: number;
    burnTickAccumMs: number;
    slowMs: number;
    slowPct: number;
    freezeMs: number;
    weaknessTypes?: readonly BossWeaknessType[];
  }> = [];
  private liveProjectiles: Array<{
    sprite: Phaser.GameObjects.Image;
    vx: number;
    vy: number;
    fromSide: 'player' | 'enemy';
    damage: number;
    explosive: boolean;
    lifeMs: number;
    kind: ProjectileKind;
    gravity?: number;
    aoeRadiusPx?: number;
    turnRateRadPerSec?: number;
    speedPx?: number;
    smokeAccumMs?: number;
    applyHeroTechEffects?: boolean;
    attackWeaknessTypes?: readonly BossWeaknessType[];
    fromGiantMech?: boolean;
    attackerHeroId?: string;
    attackerHeroName?: string;
    attackerHeroAtk?: number;
  }> = [];
  private projectileKindsFired: Record<ProjectileKind, number> = {
    missile: 0,
    scatter: 0,
    homing: 0,
    beam: 0,
    orb: 0,
    tracer: 0,
  };
  private lastJetSelected = false;
  private qaBypassDeployGatesOnce = false;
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
    idleTextureKey?: string;
    idleFrame?: number;
    walkAnimKey?: string;
    actionSpec?: GiantActionAnimSpec;
    isSentai: boolean;
    isMeleeBias: boolean;
    launching: boolean;
    hp: number;
    maxHp: number;
    baseMaxHp: number;
    shield: number;
    maxShield: number;
    atk: number;
    baseAtk: number;
    fireCooldownMs: number;
    attackCount: number;
    motion: ProceduralMotionState;
    loadoutId: GiantMechLoadoutId;
    speedPx: number;
    rangePx: number;
    stopDistPx: number;
    flying: boolean;
    hoverOffsetY: number;
    baseDisplayW: number;
    baseDisplayH: number;
    thrusterAccumMs: number;
    isFusedSentai: boolean;
    burnMs: number;
    burnDps: number;
    burnTickAccumMs: number;
    slowMs: number;
    slowPct: number;
    freezeMs: number;
  } | null = null;
  private giantMechLoadout: GiantMechLoadoutId = DEFAULT_GIANT_MECH_LOADOUT_ID;
  private giantLoadoutSwitchCooldownMs = 0;
  private equipmentState: EquipmentSaveState = createDefaultEquipmentState();
  private giantRepairCooldowns: Record<string, GiantRepairCooldownState> = {};
  private activeBattleGiants = new Map<
    string,
    { name: string; hp: number; maxHp: number; destroyed: boolean }
  >();
  private activeBattleFallenHeroes = new Set<string>();
  private sentaiFusionActive = false;
  private sentaiFusingInProgress = false;
  private sentaiFusionRemainingMs = 0;
  private sentaiFusionCooldownMs = 0;
  private sentaiFinisherCooldownMs = 0;
  private sentaiMechWasSpawnedByFusion = false;
  private sentaiDockingText: Phaser.GameObjects.Text | null = null;
  private battleSessionId = 0;
  private sentaiPreFusionMechState: {
    id: string;
    name: string;
    specialName: string;
    baseMaxHp: number;
    baseAtk: number;
    isGiantSheet: boolean;
    isSentai: boolean;
    isMeleeBias: boolean;
    textureKey: string;
    frame: number;
  } | null = null;
  private pairComboCooldownArr: number[] = [];
  private fxImagePool: Phaser.GameObjects.Image[] = [];
  private projectilePool: Phaser.GameObjects.Image[] = [];
  private scorchPool: Phaser.GameObjects.Image[] = [];
  private scorchRingIdx = 0;
  private activeExplosionCount = 0;
  private battleLaserGraphics!: Phaser.GameObjects.Graphics;
  private activeBeams: Array<{
    active: boolean;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: number;
    width: number;
    lifeMs: number;
    maxLifeMs: number;
  }> = [];
  private activeLightningArcs: Array<{
    active: boolean;
    x1: number;
    y1: number;
    q1x: number;
    q1y: number;
    mx: number;
    my: number;
    q2x: number;
    q2y: number;
    x2: number;
    y2: number;
    color: number;
    lifeMs: number;
    maxLifeMs: number;
  }> = [];
  private hpBarRedrawAccumMs = 0;
  private personnelSyncAccumMs = 0;
  private lastHoverEmitAtMs = 0;
  private qualityProfile: QualityProfile = qualitySystem.getProfile();
  private qualityUnsubscribe: (() => void) | null = null;
  private ambientStaffUpdateAccumMs = 0;
  private offscreenStaffCursor = 0;
  private particleDensityScale = 1;
  private visualEffectsEnabled = true;
  private lastAmbientState: AmbientState = 'underground';
  private comboFxGraphics!: Phaser.GameObjects.Graphics;
  private ambientStaff: AmbientStaffAgent[] = [];
  private undergroundInvaders: UndergroundInvaderTarget[] = [];
  private undergroundInvaderUnits: UndergroundInvaderUnit[] = [];
  private undergroundInvasionActive = false;
  private undergroundInvasionCaptured = 0;
  private undergroundBreachTriggered = false;
  private undergroundBreachDeferred = false;
  private undergroundReinforceDeferred = false;
  private undergroundPostVictoryWavePending = false;
  private undergroundPostVictoryDelayMs = 0;
  private undergroundPostVictoryWarned = false;
  private surfaceAlliesWipedNotified = false;
  private surfaceEntranceHp = 220;
  private surfaceEntranceMaxHp = 220;
  private surfaceFacilityHpMap = new Map<string, { hp: number; maxHp: number }>();
  private undergroundBreachDelayMs = 0;
  private undergroundReinforceTimerMs = 0;
  private undergroundCommandAlarmed = false;
  private commandRoomOccupationMs = 0;
  private commandOccupationWarnSec = -1;
  private pendingInvaderSpawns = 0;
  private nextInvaderSpawnSource: 'breach' | 'event' = 'event';
  private nextInvaderSpawnCooldownMs = 0;
  private nextInvaderUid = 1;
  private wolverineInterceptCooldownMs = 0;
  private activeStaffEmotes = 0;
  private nextPatrolSquadId = 1;
  private securityPatrolRoutes = new Map<number, SecurityPatrolRoute>();
  private invasionAlertTint: Phaser.GameObjects.Rectangle | null = null;
  private invasionAlarmSfxTimerMs = 0;
  private invasionAlarmFloorsBuf: number[] = [];
  private lastFarmVisualSig = -1;
  private viewingSurface = false;

  private enemyMirrorHud!: Phaser.GameObjects.Container;
  private enemyMirrorBg!: Phaser.GameObjects.Graphics;
  private enemyMirrorBarFill!: Phaser.GameObjects.Rectangle;
  private enemyMirrorTitleText!: Phaser.GameObjects.Text;
  private enemyMirrorDetailText!: Phaser.GameObjects.Text;
  private lastEnemyMirrorSig = '';
  private enemyVignetteGraphics!: Phaser.GameObjects.Graphics;
  private enemyVignetteTween: Phaser.Tweens.Tween | null = null;
  private counterattackFacilitiesDestroyed = 0;
  private counterattackDevReduced = 0;
  private readonly onViewportResize = (): void => {
    this.redrawEnemyVignette();
    if (this.invasionAlertTint) {
      this.invasionAlertTint.setSize(this.scale.width, this.scale.height);
    }
  };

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
  private wolverineSmoothAngle = 0;
  private wolverineSmoothScaleX = 1;
  private wolverineSmoothScaleY = 1;
  private wolverineSmoothShadowOffsetX = 0;
  private wolverineDesiredFlipX = false;
  private wolverineTurnTimerMs = 0;
  private wolverineTurnFlipped = true;
  private wolverineTurnScaleX = 1;

  private unitTile: TileCoord = { tx: Math.floor(GAME_CONSTANTS.MAP_WIDTH / 2) - 1, ty: 1 };
  private moveTween: Phaser.Tweens.Tween | null = null;

  private currentTool: BaseToolMode = 'dig';
  private speedMode: GameSpeedMode = 'NORMAL';
  private speedModeBeforePause: Exclude<GameSpeedMode, 'PAUSED'> = 'NORMAL';
  private simTimeMs = 0;
  private simulationPaused = false;
  private defeatPaused = false;
  private bossIntroPaused = false;
  private gameHours = 0;
  private wavesCleared = 0;
  private inBattle = false;
  private sabotageBonus = 0;
  private firedEventDays = new Set<number>();
  private difficulty: DifficultyId = 'normal';
  private nextDynamicEventHours = 36;
  private lastDynamicEventId: string | null = null;
  private lastDynamicEventCategory: DynamicEventCategory | null = null;
  private pendingDynamicEvent: DynamicEventDefinition | null = null;
  private nextWaveHpMult = 1;
  private nextWaveAtkMult = 1;
  private hudSyncAccumMs = 0;
  private heroTechTreeState: HeroTechTreeSaveState = createInitialHeroTechTreeState(1);
  private playerHeroTechStats: AggregatedHeroTechStats = computeAggregatedHeroTechStats([]);
  private enemyHeroTechStats: AggregatedHeroTechStats = computeAggregatedHeroTechStats([]);

  // 深度經營系統狀態（人員士氣／研究科技樹／商品經濟與每日帳簿）
  private moraleValue = 75;
  private moraleBattleMod = 0;
  private moraleInvasionMod = 0;
  private moraleStrikeWarned = false;
  private researchPoints = 100;
  private unlockedManageTechIds: string[] = [];
  private pricingMode: PricingMode = 'standard';
  private publicSupport = 60;
  private demandIndex = 1.0;
  private marketEventLabel = '市況平穩';
  private surfaceFacilityLevels: Record<SurfaceFacilityId, number> = createDefaultFacilityLevels();
  private dailyLedger: DailyLedgerEntry[] = [];

  private lastMessage = '';
  private lastHoverCoord: TileCoord | null = null;
  private rng!: () => number;
  private qaHookRef: BaseSceneQaHook | null = null;

  private customHero: CustomHeroConfig | null = null;
  private achievementState: AchievementSaveState = loadAchievementsFromStorage();
  private photoModeActive = false;
  private photoPanoramaActive = false;
  private photoPrevCamState: { scrollX: number; scrollY: number; zoom: number } | null = null;

  // 重玩價值系統狀態（地圖種子／每日挑戰／無盡模式）
  private gameMode: GameModeId = 'campaign';
  private mapSeedCode = '';
  private mapSeedNumeric = 20261204;
  private dailyChallenge: DailyChallengeConfig = getDailyChallengeForDate();
  private dailyCompletedThisRun = false;
  private dailyRecords: Record<string, DailyCompletionRecord> = loadDailyRecords();
  private endlessScore = 0;
  private endlessBossesDefeated = 0;
  private endlessRunRecorded = false;
  private endlessLastRank: number | null = null;
  private endlessLeaderboard: EndlessLeaderboardEntry[] = loadEndlessLeaderboard();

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
  private camTargetCenterX = 0;
  private camTargetCenterY = 0;
  private camTargetZoom = 0.85;
  private camVelX = 0;
  private camVelY = 0;
  private lastDragVelX = 0;
  private lastDragVelY = 0;
  private lastDragMoveTime = 0;
  private camAutoMode: 'none' | 'giant_battle' | 'underground_invasion' | 'special_closeup' = 'none';
  private camAutoTimerMs = 0;
  private camPreSpecialCenterX = 0;
  private camPreSpecialCenterY = 0;
  private camPreSpecialZoom = 0.85;
  private lastSpecialCloseupAtMs = -10000;

  private damageNumberPool: PooledDamageNumber[] = [];
  private damageNumberCursor = 0;

  private activeTouches = new Map<number, { x: number; y: number }>();
  private touchTapPointerId: number | null = null;
  private touchTapStartX = 0;
  private touchTapStartY = 0;
  private touchCamStartX = 0;
  private touchCamStartY = 0;
  private touchDragMoved = false;
  private touchActionCooldownUntil = 0;
  private isPinching = false;
  private hadPinchGesture = false;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private pinchWorldX = 0;
  private pinchWorldY = 0;

  constructor() {
    super({ key: 'BaseScene' });
  }

  public init(data?: {
    faction?: FactionId;
    missionId?: number;
    difficulty?: DifficultyId;
    gameMode?: GameModeId;
    seedCode?: string;
    dailyDateKey?: string;
  }): void {
    this.faction = data?.faction ?? this.faction ?? 'justice';
    this.gameMode = data?.gameMode ?? 'campaign';
    this.dailyChallenge = getDailyChallengeForDate(data?.dailyDateKey ?? getTodayDateKey());
    if (this.gameMode === 'daily') {
      this.missionId = this.dailyChallenge.missionId;
      this.mapSeedCode = this.dailyChallenge.seedCode;
      this.mapSeedNumeric = this.dailyChallenge.seedNumeric;
    } else {
      this.missionId = data?.missionId ?? this.missionId ?? 1;
      const customSeed = data?.seedCode ? normalizeSeedCode(data.seedCode) : '';
      this.mapSeedCode = customSeed || generateRandomSeedCode();
      this.mapSeedNumeric = hashSeedString(this.mapSeedCode);
    }
    if (isDifficultyId(data?.difficulty)) {
      this.difficulty = data.difficulty;
    } else {
      this.difficulty = this.loadSavedDifficulty();
    }
  }

  private loadSavedDifficulty(): DifficultyId {
    try {
      const saved = window.localStorage.getItem(DIFFICULTY_STORAGE_KEY);
      if (isDifficultyId(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return this.difficulty ?? 'normal';
  }

  private persistDifficulty(difficulty: DifficultyId): void {
    try {
      window.localStorage.setItem(DIFFICULTY_STORAGE_KEY, difficulty);
    } catch {
      // ignore storage errors
    }
  }

  public create(): void {
    // 確保載入場景於 BaseScene 啟動後完全停止，杜絕 100% 載入遮罩殘留
    if (this.scene.isActive('BootScene') || this.scene.isVisible('BootScene')) {
      this.scene.stop('BootScene');
    }
    const mission = getMissionById(this.missionId);
    if (!this.mapSeedCode) {
      this.mapSeedCode = generateRandomSeedCode();
      this.mapSeedNumeric = hashSeedString(this.mapSeedCode);
    }
    this.dailyRecords = loadDailyRecords();
    this.endlessLeaderboard = loadEndlessLeaderboard();
    this.dailyCompletedThisRun = false;
    this.endlessScore = 0;
    this.endlessBossesDefeated = 0;
    this.endlessRunRecorded = false;
    this.endlessLastRank = null;
    this.rng = createSeededRng(this.mapSeedNumeric ^ (this.faction === 'evil' ? 0x5f3759df : 0));

    this.gameHours = 0;
    this.wavesCleared = 0;
    this.inBattle = false;
    this.sabotageBonus = 0;
    this.firedEventDays.clear();
    this.pendingDynamicEvent = null;
    this.lastDynamicEventId = null;
    this.lastDynamicEventCategory = null;
    this.nextWaveHpMult = 1;
    this.nextWaveAtkMult = 1;
    this.nextDynamicEventHours = this.missionId === 1 ? 36 : 24;
    this.moraleValue = 75;
    this.moraleBattleMod = 0;
    this.moraleInvasionMod = 0;
    this.moraleStrikeWarned = false;
    this.researchPoints = 100;
    this.unlockedManageTechIds = [];
    this.pricingMode = 'standard';
    this.publicSupport = 60;
    this.demandIndex = 1.0;
    this.marketEventLabel = '市況平穩';
    this.surfaceFacilityLevels = createDefaultFacilityLevels();
    this.dailyLedger = [];
    this.speedMode = 'NORMAL';
    this.speedModeBeforePause = 'NORMAL';
    this.simTimeMs = 0;
    this.simulationPaused = false;
    this.defeatPaused = false;
    this.bossIntroPaused = false;
    this.time.paused = false;
    this.currentTool = 'dig';
    this.unitTile = { tx: Math.floor(GAME_CONSTANTS.MAP_WIDTH / 2) - 1, ty: 1 };
    this.moveTween = null;
    this.liveBattleActive = false;
    this.pendingDeployWave = null;
    this.liveWaveIsMidBoss = false;
    this.liveWaveIsCounterattack = false;
    this.liveWaveIsEarlyMonster = false;
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    if (this.earlyMonsterAutoTimer) {
      this.earlyMonsterAutoTimer.remove(false);
      this.earlyMonsterAutoTimer = null;
    }
    const storedOnboarding = this.readOnboardingStorage();
    this.onboardingCompleted = storedOnboarding === 'completed';
    this.onboardingSkipped = storedOnboarding === 'skipped';
    this.onboardingActive =
      this.gameMode === 'campaign' &&
      this.missionId === 1 &&
      !this.onboardingCompleted &&
      !this.onboardingSkipped;
    this.onboardingIntroShown = false;
    this.earlyMonsterTriggered = false;
    this.onboardingSteps = {
      dig: false,
      build: false,
      research: false,
      factory: false,
      sortie: false,
    };
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.activeBattleGiants.clear();
    this.activeBattleFallenHeroes.clear();
    this.giantRepairCooldowns = {};
    this.undergroundInvaders = [];
    this.undergroundInvaderUnits = [];
    this.undergroundInvasionActive = false;
    this.undergroundInvasionCaptured = 0;
    this.undergroundBreachTriggered = false;
    this.undergroundBreachDeferred = false;
    this.undergroundReinforceDeferred = false;
    this.undergroundPostVictoryWavePending = false;
    this.undergroundPostVictoryDelayMs = 0;
    this.undergroundPostVictoryWarned = false;
    this.undergroundBreachDelayMs = 0;
    this.undergroundReinforceTimerMs = 0;
    this.undergroundCommandAlarmed = false;
    this.commandRoomOccupationMs = 0;
    this.commandOccupationWarnSec = -1;
    this.pendingInvaderSpawns = 0;
    this.nextInvaderSpawnSource = 'event';
    this.nextInvaderSpawnCooldownMs = 0;
    this.nextInvaderUid = 1;
    this.wolverineInterceptCooldownMs = 0;
    this.activeStaffEmotes = 0;
    this.nextPatrolSquadId = 1;
    this.securityPatrolRoutes.clear();
    this.invasionAlarmSfxTimerMs = 0;
    this.invasionAlarmFloorsBuf.length = 0;
    this.turretFireCooldowns = [];
    this.turretSprites = [];
    this.surfaceFacilityVisuals = [];
    this.surfaceDisguiseOverlays = [];
    this.surfaceDisguiseActive = false;
    this.surfaceDamageVisuals.clear();
    this.surfaceRubbleOverlays = [];
    this.activeCityDebrisCount = 0;
    this.activeFleePaperCount = 0;
    this.activeRoomAlarmCount = 0;
    this.origPresentationObjects = [];
    this.fusionLetterboxTop = null;
    this.fusionLetterboxBottom = null;
    this.interrogationOverlay = null;
    this.interrogationTimers = [];
    this.lastShakeAtMs = 0;
    this.lastHoverCoord = null;
    this.surfaceSkyTile = null;
    this.camVelX = 0;
    this.camVelY = 0;
    this.lastDragVelX = 0;
    this.lastDragVelY = 0;
    this.lastDragMoveTime = 0;
    this.camAutoMode = 'none';
    this.camAutoTimerMs = 0;
    this.lastSpecialCloseupAtMs = -10000;
    this.damageNumberPool = [];
    this.damageNumberCursor = 0;
    this.lastEnemyMirrorSig = '';
    this.enemyVignetteTween = null;
    this.counterattackFacilitiesDestroyed = 0;
    this.counterattackDevReduced = 0;
    this.activeTouches.clear();
    this.touchTapPointerId = null;
    this.touchDragMoved = false;
    this.isPinching = false;
    this.hadPinchGesture = false;
    this.isPanning = false;
    this.giantMechLoadout = DEFAULT_GIANT_MECH_LOADOUT_ID;
    this.giantLoadoutSwitchCooldownMs = 0;
    this.equipmentState = createDefaultEquipmentState();
    this.sentaiFusionActive = false;
    this.sentaiFusingInProgress = false;
    this.sentaiFusionRemainingMs = 0;
    this.sentaiFusionCooldownMs = 0;
    this.sentaiFinisherCooldownMs = 0;
    this.sentaiMechWasSpawnedByFusion = false;
    this.sentaiPreFusionMechState = null;
    this.sentaiDockingText = null;
    this.battleSessionId += 1;
    this.pairComboCooldownArr = HERO_PAIR_COMBOS.map(() => 0);
    this.fxImagePool = [];
    this.projectilePool = [];
    this.scorchPool = [];
    this.scorchRingIdx = 0;
    this.activeExplosionCount = 0;
    this.activeBeams = [];
    this.activeLightningArcs = [];
    this.hpBarRedrawAccumMs = 0;
    this.personnelSyncAccumMs = 0;
    this.lastHoverEmitAtMs = 0;
    this.ambientStaffUpdateAccumMs = 0;
    this.offscreenStaffCursor = 0;

    const opName = this.faction === 'evil' ? '通訊員・黑咲' : '通訊員・小嵐';
    if (this.gameMode === 'daily') {
      this.lastMessage = `${opName}：【${this.dailyChallenge.title}】開始！種子 ${this.mapSeedCode}｜${this.dailyChallenge.briefing}`;
    } else if (this.gameMode === 'endless') {
      this.lastMessage = `${opName}：【無盡模式】啟動！種子 ${this.mapSeedCode}｜迎擊無限強化敵軍與升級 Boss，刷新本地生存紀錄！`;
    } else {
      this.lastMessage = `${opName}：【${mission.title}】開始！種子 ${this.mapSeedCode}｜${mission.briefing}`;
    }

    this.mapSystem = new MapSystem(
      this.mapSeedNumeric,
      GAME_CONSTANTS.MAP_WIDTH,
      GAME_CONSTANTS.MAP_HEIGHT
    );
    this.roomSystem = new RoomSystem();
    this.facilitySystem = new FacilitySystem();
    this.giantWeaponSystem = new GiantWeaponSystem();
    const initialFunds =
      this.gameMode === 'daily'
        ? Math.max(2000, Math.round(mission.startingFunds * this.dailyChallenge.startingFundsMult))
        : mission.startingFunds;
    const initialFood =
      this.gameMode === 'daily'
        ? Math.max(150, mission.startingFood + this.dailyChallenge.startingFoodDelta)
        : mission.startingFood;
    this.economySystem = new EconomySystem(initialFunds, initialFood);
    // 開局戰備彈藥：基地初始戰備 6 發，配合首勝繳獲與工場首輪機關砲彈，確保第一章總攻 25 發門檻可達
    this.economySystem.state.ammo = 6;
    this.personnelSystem = new PersonnelSystem(this.faction);
    this.staffHiringSystem = new StaffHiringSystem();
    this.bondSystem = new BondSystem(this.faction);
    this.spySystem = new SpySystem();
    this.lifeSystem = new LifeSystem(this.faction, this.rng);
    this.mascotSprite = null;
    this.mascotShadow = null;
    this.mascotNameLabel = null;
    this.mascotBubble = null;
    this.mascotBubbleTimerMs = 0;
    this.customHero = loadCustomHeroFromStorage();
    this.achievementState = loadAchievementsFromStorage();
    this.photoModeActive = false;
    this.photoPanoramaActive = false;
    this.photoPrevCamState = null;
    this.syncCustomHeroToRoster();
    if (this.customHero) {
      this.recordAchievementProgress('custom_hero_created', 1, 'set', true);
    }
    this.recordAchievementProgress(
      'accumulate_funds',
      Math.max(0, Math.floor(this.economySystem.state.funds)),
      'max',
      true
    );
    this.recordAchievementProgress(
      'tycoon_50000',
      Math.max(0, Math.floor(this.economySystem.state.funds)),
      'max',
      true
    );
    this.researchSystem = new ResearchSystem();
    this.productionSystem = new ProductionSystem();
    this.enemyAISystem = new EnemyAISystem(mission.id);
    this.weatherCitizenNews = new WeatherCitizenNewsSystem(this.rng);
    this.weatherCitizenNews.reset(1, this.faction, this.rng);
    this.heroTechTreeState = createInitialHeroTechTreeState(mission.id);
    if (this.heroTechTreeState.enemyPoints > 0) {
      advanceEnemyHeroTechTreeAI(this.heroTechTreeState, 0);
    }
    this.refreshHeroTechStats();
    this.syncPersonnelToEconomy();

    this.buildSurfaceBackdrop();
    this.buildCrossSectionMap();
    this.surfaceObjectLayer = this.add.container(0, 0);
    this.surfaceObjectLayer.setDepth(3500);
    this.rebuildSurfaceVisuals();

    ensurePainterlyRoomTextures(this);
    this.roomVisualLayer = this.add.container(0, 0);
    this.roomVisualLayer.setDepth(4000);
    this.roomForegroundLayer = this.add.container(0, 0);
    this.roomForegroundLayer.setDepth(4200);
    this.roomLighting = new RoomLightingOverlay(
      this,
      this.mapOriginX,
      this.mapOriginY,
      this.mapSystem.width
    );
    this.roomMicroMotion = new RoomMicroMotionRenderer(this, 4110);
    this.roomParticlePool = new PixelParticlePool(this, 64, 4120);
    this.comboSystem.reset();
    this.nextEnemyCombatUid = 1;

    this.onboardingWorldHighlight = this.add.graphics().setDepth(4500);

    this.staffLayer = this.add.container(0, 0);
    this.staffLayer.setDepth(4600);
    this.staffLayer.setAlpha(1);
    ensureCleanRosterSheets(this.textures);
    this.spawnAmbientStaff();
    this.spawnBaseMascot();

    this.undergroundInvaderLayer = this.add.container(0, 0);
    this.undergroundInvaderLayer.setDepth(4750);

    this.surfaceBattleLayer = this.add.container(0, 0);
    this.surfaceBattleLayer.setDepth(4900);
    this.weatherOverlay = new WeatherVisualOverlay(this, 5250);
    this.weatherOverlay.setWeather(this.weatherCitizenNews.currentWeather);
    this.battleAuraGraphics = this.add.graphics().setDepth(9528);
    this.battleParticlePool = new PixelParticlePool(this, 120, 9540);
    this.battleHpGraphics = this.add.graphics().setDepth(9530);
    this.bossTelegraphGraphics = this.add.graphics().setDepth(9526);
    this.bossTelegraphText = this.add
      .text(0, 0, '', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: 'rgba(60, 8, 18, 0.92)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9610)
      .setResolution(2)
      .setVisible(false);
    this.initDamageNumberPool();
    this.initDyingUnitPool();

    this.createEnemyOppressionOverlay();
    this.scale.on('resize', this.onViewportResize);
    this.battleLaserGraphics = this.add.graphics().setDepth(9515);
    this.comboFxGraphics = this.add.graphics().setDepth(9580);
    this.ensureSentaiVehicleTextures();
    this.initFxImagePool();

    this.createMarkers();
    this.createTestUnit();
    this.setupCamera();
    this.setupInput();
    this.setupUiBridge();

    qualitySystem.detectDevice(this.game);
    this.applyQualityProfile(qualitySystem.getProfile());
    this.qualityUnsubscribe = qualitySystem.onChange((snap: QualitySnapshot) => {
      this.applyQualityProfile(snap.profile);
    });
    const savedSettings = this.registry.get('gameSettings') as
      | { particleQuality?: 'high' | 'medium' | 'low'; effectsEnabled?: boolean }
      | undefined;
    if (savedSettings) {
      this.onSettingsApply(savedSettings);
    }
    this.lastAmbientState = 'underground';
    audioSystem.setAmbientState('underground');

    this.events.on(
      Phaser.Scenes.Events.PRE_RENDER,
      this.flushSpaceConnectionsIfDirty,
      this
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(
        Phaser.Scenes.Events.PRE_RENDER,
        this.flushSpaceConnectionsIfDirty,
        this
      );
      if (this.qualityUnsubscribe) {
        this.qualityUnsubscribe();
        this.qualityUnsubscribe = null;
      }
      if (this.counterattackTimer) {
        this.counterattackTimer.remove(false);
        this.counterattackTimer = null;
      }
      if (this.earlyMonsterAutoTimer) {
        this.earlyMonsterAutoTimer.remove(false);
        this.earlyMonsterAutoTimer = null;
      }
      this.battleSessionId += 1;
      if (this.sentaiDockingText) {
        if (this.sentaiDockingText.active) this.sentaiDockingText.destroy();
        this.sentaiDockingText = null;
      }
      if (this.camAutoMode === 'special_closeup') {
        this.game.events.emit('special:closeupEnd');
      }
      this.camAutoMode = 'none';
      this.damageNumberPool = [];
      if (this.enemyVignetteTween) {
        this.enemyVignetteTween.stop();
        this.enemyVignetteTween = null;
      }
      this.scale.off('resize', this.onViewportResize);
      this.cleanupUndergroundInvasion();
      this.cleanupAllOrigPresentations();
      this.clearDyingUnits();
      this.roomLighting?.destroy();
      this.trapPreviewGraphics?.destroy();
      this.trapPreviewLabel?.destroy();
      this.roomMicroMotion?.destroy();
      this.roomParticlePool?.destroy();
      this.battleParticlePool?.destroy();
      this.battleAuraGraphics?.destroy();
      this.bossTelegraphGraphics?.destroy();
      this.bossTelegraphText?.destroy();
      this.teardownUiBridge();
      this.uninstallQaHook();
    });

    this.installQaHookIfEnabled();
    this.installDevModeIfEnabled();
    this.emitHudState();
    if (this.gameMode === 'daily') {
      this.game.events.emit('transition:chapter', {
        missionId: mission.id,
        chapterTitle: `📅 ${this.dailyChallenge.title}`,
        missionTitle: `每日挑戰 ${this.dailyChallenge.dateKey}`,
        faction: this.faction,
        subtitle: `固定種子 ${this.mapSeedCode}・限時挑戰戰線`,
        briefingText: this.dailyChallenge.briefing,
      });
      this.game.events.emit('cutscene:show', {
        header: `📅 ${this.dailyChallenge.title} (${this.dailyChallenge.dateKey})`,
        lines: [
          this.dailyChallenge.briefing,
          `固定地圖種子：${this.mapSeedCode}｜完成條件：擊破敵方司令 或 守住 ${this.dailyChallenge.targetWaves} 波敵襲！`,
        ],
        durationMs: 3200,
      });
    } else if (this.gameMode === 'endless') {
      this.game.events.emit('transition:chapter', {
        missionId: mission.id,
        chapterTitle: '♾ 無盡模式',
        missionTitle: `地圖種子 ${this.mapSeedCode}`,
        faction: this.faction,
        subtitle: '無限波次生存戰・迎擊升級巨獸與終極領主',
        briefingText: '每 2 波出現巨獸首領、每 5 波派出雙 Boss 壓境，善用地下設施與巨大兵器刷新生存紀錄！',
      });
      this.game.events.emit('cutscene:show', {
        header: `♾ 無盡模式啟動 // 地圖種子 ${this.mapSeedCode}`,
        lines: [
          '敵軍波次將會無限強化，每 2 波出現巨獸首領、每 5 波更有終極領主雙 Boss 壓境！',
          '善用地下擴建、科技天賦同巨大兵器，挑戰最高存活日數同波次紀錄！',
        ],
        durationMs: 3000,
      });
    } else {
      this.game.events.emit('transition:chapter', {
        missionId: mission.id,
        chapterTitle: mission.story.chapterTitle,
        missionTitle: mission.title,
        faction: this.faction,
        subtitle: mission.story.chapterSubtitle,
        briefingText: mission.briefing,
      });
      this.game.events.emit('cutscene:show', {
        header: `★ ${mission.story.chapterTitle}`,
        lines: mission.story.missionIntroLines,
        durationMs: 2800,
      });
    }
  }

  private applyQualityProfile(profile: QualityProfile): void {
    this.qualityProfile = profile;
    const effectiveParticleScale = profile.particleScale * this.particleDensityScale;
    this.roomParticlePool?.setParticleScale(effectiveParticleScale);
    this.battleParticlePool?.setParticleScale(effectiveParticleScale);
    this.roomMicroMotion?.setQuality(
      profile.roomMicroMotionEnabled && this.visualEffectsEnabled,
      profile.roomMicroMotionIntervalMs
    );
    this.roomLighting?.setQuality(profile, this.visualEffectsEnabled);
    if (!profile.glowEnabled) {
      for (let i = 0; i < this.liveEnemies.length; i += 1) {
        this.liveEnemies[i]?.sprite.postFX?.clear();
      }
      for (let i = 0; i < this.liveDefenders.length; i += 1) {
        this.liveDefenders[i]?.sprite.postFX?.clear();
      }
      this.liveHeroMech?.sprite.postFX?.clear();
      this.liveJet?.sprite.postFX?.clear();
    }
  }

  private setBaseSpritesAnimPaused(paused: boolean): void {
    const syncOne = (spr: Phaser.GameObjects.Sprite | null | undefined): void => {
      if (!spr || !spr.active || !spr.anims) return;
      if (paused) {
        if (spr.anims.isPlaying) spr.anims.pause();
      } else if (spr.anims.isPaused) {
        spr.anims.resume();
      }
    };

    syncOne(this.testUnit);
    for (let i = 0; i < this.ambientStaff.length; i += 1) {
      syncOne(this.ambientStaff[i]?.sprite);
    }
    for (let i = 0; i < this.undergroundInvaderUnits.length; i += 1) {
      syncOne(this.undergroundInvaderUnits[i]?.sprite);
    }
    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      syncOne(this.liveEnemies[i]?.sprite);
    }
    for (let i = 0; i < this.liveDefenders.length; i += 1) {
      syncOne(this.liveDefenders[i]?.sprite);
    }
    syncOne(this.liveHeroMech?.sprite);
    if (this.liveJet && this.liveJet.sprite instanceof Phaser.GameObjects.Sprite) {
      syncOne(this.liveJet.sprite);
    }
  }

  private enterDefeatPause(): void {
    this.defeatPaused = true;
    this.liveBattleActive = false;
    this.pendingDeployWave = null;
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    if (this.earlyMonsterAutoTimer) {
      this.earlyMonsterAutoTimer.remove(false);
      this.earlyMonsterAutoTimer = null;
    }
    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }
    this.applyPauseState(true);
  }

  private applyPauseState(paused: boolean): void {
    if (this.simulationPaused === paused) return;
    this.simulationPaused = paused;
    if (this.time) {
      this.time.paused = paused;
    }
    if (this.tweens) {
      if (paused) {
        this.tweens.pauseAll();
      } else {
        this.tweens.resumeAll();
      }
    }
    this.setBaseSpritesAnimPaused(paused);
  }

  public update(_time: number, rawDelta: number): void {
    qualitySystem.recordFrame(rawDelta);
    // 低幀裝置/headless 軟件渲染時 50ms 上限會令全遊戲慢動作（實測第一波 131 秒）；
    // 放寬至 100ms 令遊戲時間貼近真實時間，移動/射程判定以距離為本，唔會穿牆。
    const delta = rawDelta > 100 ? 100 : rawDelta;
    const cam = this.cameras.main;
    this.updateSmoothCamera(delta);

    const isPaused =
      this.defeatPaused ||
      this.economySystem.state.bankrupt ||
      this.speedMode === 'PAUSED' ||
      this.bossIntroPaused;
    this.applyPauseState(isPaused);

    if (this.surfaceSkyTile) {
      const worldCenterX =
        this.mapOriginX + (this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH) / 2;
      const camCenterX = cam.scrollX + cam.width / 2;
      // 2592x340 城市全景鏡像無縫背景：採用輕微橫向視差（0.08），保持近景城市建築與地表設施自然貼合
      this.surfaceSkyTile.tilePositionX = -(camCenterX - worldCenterX) * 0.08;
    }

    if (!isPaused) {
      this.updateDamageNumbers(delta);
    }

    if (
      !this.inBattle &&
      !this.pendingDynamicEvent &&
      !this.economySystem.state.bankrupt &&
      !this.enemyAISystem.state.missionCleared &&
      !isPaused
    ) {
      const speedMult =
        this.speedMode === 'FAST'
          ? 4
          : this.speedMode === 'PAUSED'
            ? 0
            : GAME_CONSTANTS.SPEED_MULTIPLIERS[this.speedMode];
      const deltaGameHours =
        (delta / 1000 / GAME_CONSTANTS.GAME_HOUR_SECONDS) * speedMult;
      this.personnelSyncAccumMs += delta;
      this.advanceSimulation(deltaGameHours);
    }

    this.hudSyncAccumMs += delta;
    if (this.hudSyncAccumMs >= HUD_SYNC_INTERVAL_MS) {
      this.hudSyncAccumMs = 0;
      if (!isPaused && this.roomSystem.getBuildQueue().length > 0) {
        this.rebuildRoomVisuals();
      }
      this.emitHudState();
    }

    if (!this.inBattle && !isPaused) {
      this.simTimeMs += delta;
      this.updateOnboardingWorldHighlight(this.simTimeMs);
      this.battleAuraGraphics.clear();
      this.updateActiveLaserBeams(delta);
      const underAlert =
        this.liveBattleActive ||
        this.undergroundInvasionActive ||
        this.undergroundInvaderUnits.length > 0 ||
        this.undergroundBreachDeferred ||
        this.undergroundReinforceDeferred ||
        this.undergroundPostVictoryWavePending;
      if (this.visualEffectsEnabled) {
        this.roomMicroMotion.update(delta, this.simTimeMs, this.roomParticlePool, underAlert);
        this.roomLighting?.update(delta);
      }
      this.roomParticlePool.update(delta);

      if (underAlert) {
        this.updateUndergroundInvasion(delta);
      }
      this.updateInvasionAlarmPresentation(delta);
      if (
        this.undergroundInvasionActive ||
        this.undergroundInvaderUnits.length > 0 ||
        this.qualityProfile.ambientStaffIntervalMs <= 0
      ) {
        this.ambientStaffUpdateAccumMs = 0;
        this.updateAmbientStaff(delta);
      } else {
        this.ambientStaffUpdateAccumMs += delta;
        if (this.ambientStaffUpdateAccumMs >= this.qualityProfile.ambientStaffIntervalMs) {
          const staffStep = Math.min(this.ambientStaffUpdateAccumMs, 200);
          this.ambientStaffUpdateAccumMs = 0;
          this.updateAmbientStaff(staffStep);
        }
      }
      this.updateWolverineLife(delta);
      this.updateBaseMascot(delta);
      if (this.liveBattleActive) {
        this.updateLiveSurfaceBattle(delta);
      } else if (this.undergroundInvasionActive || this.undergroundInvaderUnits.length > 0) {
        this.hpBarRedrawAccumMs += delta;
        if (this.hpBarRedrawAccumMs >= HP_BAR_REDRAW_INTERVAL_MS) {
          this.hpBarRedrawAccumMs = 0;
          this.renderLiveBattleHpBars();
        }
      }
      this.updateDyingUnits(delta);
      this.battleParticlePool.update(delta);
      this.weatherOverlay?.update(
        delta,
        this.mapOriginX,
        this.mapOriginY,
        this.getSurfaceGroundY(),
        this.qualityProfile.particleScale * this.particleDensityScale
      );
    }

    const camCenterY = cam.scrollY + cam.height * 0.5;
    const desiredAmbient: AmbientState =
      this.liveBattleActive ||
      this.inBattle ||
      this.undergroundInvasionActive ||
      this.undergroundInvaderUnits.length > 0
        ? 'battle'
        : camCenterY < this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 90
          ? 'surface'
          : 'underground';
    if (desiredAmbient !== this.lastAmbientState) {
      this.lastAmbientState = desiredAmbient;
      audioSystem.setAmbientState(desiredAmbient);
    }

    this.testUnit.setDepth(this.testUnit.y + 5000);
    if (this.wolverineShadow) {
      this.wolverineShadow.setPosition(this.testUnit.x, this.wolverineBaseY + 1);
      this.wolverineShadow.setDepth(this.testUnit.depth - 1);
    }
  }

  private spawnPixelBurst(tx: number, ty: number, key: string, count = 6): void {
    if (this.particleDensityScale <= 0) return;
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const baseCapped = Math.min(count, 6);
    const capped = Math.max(
      1,
      Math.round(baseCapped * this.qualityProfile.particleScale * this.particleDensityScale)
    );
    for (let i = 0; i < capped; i += 1) {
      const p = this.acquirePooledFx(key);
      if (!p) break;
      p.setPosition(pos.x, pos.y - 4);
      p.setDepth(9600);
      const angle = (Math.PI * 2 * i) / capped + (this.rng() - 0.5) * 0.5;
      const dist = 12 + this.rng() * 18;
      this.tweens.add({
        targets: p,
        x: pos.x + Math.cos(angle) * dist,
        y: pos.y - 8 + Math.sin(angle) * dist,
        alpha: 0,
        duration: 420 + this.rng() * 200,
        ease: 'Cubic.easeOut',
        onComplete: () => this.releasePooledFx(p),
      });
    }
  }

  private syncPersonnelToEconomy(): void {
    const active = this.personnelSystem.getActiveRoster();
    const hiredCount = this.staffHiringSystem.getTotalHired();
    this.economySystem.state.staffCount = active.length + hiredCount;
    this.economySystem.state.dailySalary =
      this.personnelSystem.getDailyPayroll() + this.staffHiringSystem.getDailySalary();
  }

  private getManageTechBonuses(): AggregatedManageTechBonuses {
    return aggregateManageTechBonuses(this.unlockedManageTechIds);
  }

  private getBondBonuses(squadOverrideIds?: readonly string[]): BondBonusValues {
    const squadIds =
      squadOverrideIds ?? this.personnelSystem.getSquadMembers().map((u) => u.id);
    return this.bondSystem.getActiveBonuses(
      squadIds,
      this.roomSystem.rooms,
      this.personnelSystem.getActiveRoster(),
      this.staffHiringSystem.counts
    );
  }

  private getFacilityEfficiencies(): FacilityEfficiencySummary {
    const base = calculateFacilityEfficiencies(
      this.staffHiringSystem.counts,
      this.roomSystem.rooms
    ).efficiency;
    const bond = this.getBondBonuses();
    if (
      bond.researchEffBonus <= 0 &&
      bond.factoryEffBonus <= 0 &&
      bond.medicalEffBonus <= 0
    ) {
      return base;
    }
    const clampEff = (v: number): number => Math.round(Math.min(1.5, v) * 1000) / 1000;
    return {
      ...base,
      research: clampEff(base.research + bond.researchEffBonus),
      factory: clampEff(base.factory + bond.factoryEffBonus),
      power: clampEff(base.power + bond.factoryEffBonus),
      medical: clampEff(base.medical + bond.medicalEffBonus),
    };
  }

  private getStaffCap(): number {
    // 基礎 8 + 已完工地下設施數 × 4 + 管理科技樹與英雄天賦星盤編制加成，嚴格封頂 72
    const techBonus =
      this.getManageTechBonuses().staffCapBonus + this.playerHeroTechStats.staffCapBonus;
    return this.staffHiringSystem.getStaffCap(this.roomSystem.rooms, techBonus);
  }

  private getAmbientStaffCap(): number {
    return MAX_AMBIENT_STAFF;
  }

  private getMoraleEffect(): MoraleEffect {
    return getMoraleEffect(this.moraleValue);
  }

  private getCurrentMoraleBreakdown(): MoraleBreakdown {
    const econ = this.economySystem.state;
    const eff = this.getFacilityEfficiencies();
    const operationalRestRooms =
      this.roomSystem.rooms.filter(
        (r) => r.type === 'rest' && r.status === 'operational'
      ).length *
      eff.rest *
      eff.powerGridFactor;
    const operationalMedicalRooms =
      this.roomSystem.rooms.filter(
        (r) => r.type === 'medical' && r.status === 'operational'
      ).length *
      eff.medical *
      eff.powerGridFactor;
    const injuredHeroes = this.personnelSystem
      .getActiveRoster()
      .filter((u) => u.category === 'hero' && u.hp < u.maxHp).length;
    const bonuses = this.getManageTechBonuses();
    const bondBonuses = this.getBondBonuses();
    const surfaceOnsenCount = this.facilitySystem.surface.filter((s) => s.type === 'onsen').length;
    const onsenFx = this.lifeSystem
      ? this.lifeSystem.getOnsenEffects(surfaceOnsenCount, this.surfaceFacilityLevels.onsen ?? 1)
      : null;
    const lifeMoraleBonus = this.lifeSystem
      ? this.lifeSystem.getMascotPassiveMoraleBonus() +
        (onsenFx?.dailyMoraleBonus ?? 0) +
        this.lifeSystem.getTrainingFatigueMoralePenalty(this.personnelSystem.roster)
      : 0;
    return computeMoraleBreakdown({
      food: econ.food,
      dailyFoodConsumption: econ.dailyFoodConsumption,
      foodShortage: econ.foodShortage,
      operationalRestRooms,
      operationalMedicalRooms,
      injuredHeroes,
      battleModifier: this.moraleBattleMod,
      invasionDamageModifier: this.moraleInvasionMod,
      funds: econ.funds,
      dailyExpense: econ.dailySalary + econ.dailyMaintenance,
      bankrupt: econ.bankrupt,
      pricingMode: this.pricingMode,
      techMoraleBonus: bonuses.moraleDailyBonus + bondBonuses.moraleDaily + lifeMoraleBonus,
    });
  }

  private adjustMorale(delta: number): void {
    if (!Number.isFinite(delta)) return;
    const base = Number.isFinite(this.moraleValue) ? this.moraleValue : 75;
    this.moraleValue = Phaser.Math.Clamp(Math.round(base + delta), 0, 100);
    if (this.moraleValue >= 35) {
      this.moraleStrikeWarned = false;
    }
  }

  private getResearchPointsPerHour(): number {
    const hasResearchRoom = this.roomSystem.rooms.some(
      (r) => r.type === 'research' && r.status === 'operational'
    );
    if (!hasResearchRoom) return 0;
    const docCap = this.personnelSystem.getDoctorCapacity() + this.playerHeroTechStats.doctorCapBonus;
    const auxCount = this.roomSystem.getAuxPowerCount();
    const moraleEff = this.getMoraleEffect().efficiencyMult;
    const facEff = this.getFacilityEfficiencies();
    return (
      Math.round(
        (2 + docCap * 1.5) *
          moraleEff *
          facEff.research *
          facEff.powerGridFactor *
          (1 + auxCount * 0.2 * facEff.auxPower) *
          10
      ) / 10
    );
  }

  private getGoodsCapacity(): number {
    const warehouses = this.roomSystem.rooms.filter(
      (r) => r.type === 'warehouse' && r.status !== 'constructing'
    ).length;
    return Math.min(ECONOMY_LIMITS.MAX_GOODS, 100 + warehouses * 100);
  }

  private getDailyGoodsProduction(): number {
    const activeFactories = this.roomSystem.rooms.filter(
      (r) => r.type === 'factory' && r.status === 'operational'
    ).length;
    const activeWarehouses = this.roomSystem.rooms.filter(
      (r) => r.type === 'warehouse' && r.status === 'operational'
    ).length;
    if (activeFactories === 0 && activeWarehouses === 0) return 0;
    const moraleEff = this.getMoraleEffect().efficiencyMult;
    const facEff = this.getFacilityEfficiencies();
    const raw =
      activeFactories * 4 * facEff.factory * facEff.powerGridFactor +
      activeWarehouses * 2 * facEff.warehouse;
    return Math.max(1, Math.round(raw * moraleEff));
  }

  private calculateGoodsEconomyDailyProjection(): {
    surfaceBase: number;
    goodsSales: number;
    goodsToSell: number;
    totalIncome: number;
    netProfit: number;
    hasBroadcastBoost: boolean;
  } {
    const hasBroadcast = this.facilitySystem.surface.some((s) => s.type === 'broadcast');
    const bonuses = this.getManageTechBonuses();
    const policy = PRICING_POLICIES[this.pricingMode];
    let rawBase = 0;
    let retailDemandUnits = 0;

    for (const s of this.facilitySystem.surface) {
      const lvl = this.surfaceFacilityLevels[s.type] ?? 1;
      const lvlMult = 1 + (lvl - 1) * 0.35;
      let facilityRev = SURFACE_FACILITIES[s.type].dailyIncome * lvlMult;
      if (s.type === 'dept_store' && hasBroadcast) {
        facilityRev *= 1.5;
      }
      rawBase += facilityRev;

      if (s.type === 'dept_store') retailDemandUnits += 8 * lvlMult;
      else if (s.type === 'hotel') retailDemandUnits += 7 * lvlMult;
      else if (s.type === 'onsen') retailDemandUnits += 6 * lvlMult;
      else if (s.type === 'hospital') retailDemandUnits += 4 * lvlMult;
      else if (s.type === 'broadcast') retailDemandUnits += 3 * lvlMult;
    }

    // 農田剩餘農產品亦可透過偽裝渠道變現
    const farmCount = this.economySystem.state.farmCount;
    if (farmCount > 0 && this.economySystem.state.food > 300) {
      const farmLvl = this.surfaceFacilityLevels.farm ?? 1;
      rawBase += farmCount * 120 * (1 + (farmLvl - 1) * 0.35);
      retailDemandUnits += farmCount * 2;
    }

    const stock = this.economySystem.state.goods;
    const desiredUnits = Math.round(retailDemandUnits * this.demandIndex * policy.volumeMult);
    const goodsToSell = Math.min(stock, Math.max(0, desiredUnits));
    const goodsSales = Math.round(
      goodsToSell * 48 * policy.priceMult * this.demandIndex * bonuses.incomeMult
    );

    const stockFactor = retailDemandUnits > 0 && stock <= 0 ? 0.65 : 1.0;
    const demandPriceFactor = (0.85 + this.demandIndex * 0.15) * (0.8 + policy.priceMult * 0.2);
    const commandEff = this.getFacilityEfficiencies().command;
    const commandFactor = 0.8 + 0.2 * commandEff;
    const weatherCitizenIncomeMult = this.weatherCitizenNews
      ? this.weatherCitizenNews.getCombinedSurfaceIncomeMult()
      : 1;
    const surfaceBase = Math.round(
      rawBase *
        stockFactor *
        demandPriceFactor *
        bonuses.incomeMult *
        commandFactor *
        weatherCitizenIncomeMult
    );
    const totalIncome = surfaceBase + goodsSales;
    const expense =
      this.economySystem.state.dailySalary + this.economySystem.state.dailyMaintenance;

    return {
      surfaceBase,
      goodsSales,
      goodsToSell,
      totalIncome,
      netProfit: totalIncome - expense,
      hasBroadcastBoost: hasBroadcast,
    };
  }

  private refreshHeroTechStats(): void {
    this.playerHeroTechStats = computeAggregatedHeroTechStats(this.heroTechTreeState.playerAllocated);
    this.enemyHeroTechStats = computeAggregatedHeroTechStats(this.heroTechTreeState.enemyAllocated);
  }

  private applyHeroTechCostRebate(fundsDelta?: number): number {
    if (!fundsDelta || fundsDelta >= 0 || this.playerHeroTechStats.costReductionPct <= 0) {
      return 0;
    }
    const rebate = Math.round(Math.abs(fundsDelta) * this.playerHeroTechStats.costReductionPct);
    if (rebate > 0) {
      this.economySystem.addFunds(rebate);
    }
    return rebate;
  }

  private grantPlayerHeroTechPoints(points: number): void {
    if (!Number.isFinite(points) || points <= 0) return;
    const add = Math.floor(points);
    this.heroTechTreeState.playerPoints = Math.max(
      0,
      (Number.isFinite(this.heroTechTreeState.playerPoints) ? this.heroTechTreeState.playerPoints : 0) +
        add
    );
    this.heroTechTreeState.playerTotalEarned = Math.max(
      this.heroTechTreeState.playerAllocated.length,
      (Number.isFinite(this.heroTechTreeState.playerTotalEarned)
        ? this.heroTechTreeState.playerTotalEarned
        : 0) + add
    );
  }

  private advanceEnemyHeroTechAI(points: number, sourceLabel: string): void {
    const res = advanceEnemyHeroTechTreeAI(this.heroTechTreeState, points);
    this.refreshHeroTechStats();
    if (res.majorUnlocked.length > 0) {
      const majorNames = res.majorUnlocked
        .map((n) => `【${HERO_TECH_ELEMENTS[n.element].name}・${n.name}】`)
        .join('、');
      const warnMsg = `⚠ 緊急情報：邪派 AI（${sourceLabel}）解鎖核心科技 ${majorNames}！敵軍戰力大幅強化！`;
      this.lastMessage = warnMsg;
      audioSystem.playSfx('alert');
      this.game.events.emit('cutscene:show', {
        header: '▲ EVIL TECH ALERT // 敵方科技警戒',
        lines: [warnMsg],
        durationMs: 2800,
      });
    }
  }

  private advanceSimulation(deltaGameHours: number): void {
    if (
      deltaGameHours <= 0 ||
      this.economySystem.state.bankrupt ||
      this.enemyAISystem.state.missionCleared
    ) {
      return;
    }

    if (this.personnelSyncAccumMs >= PERSONNEL_SYNC_INTERVAL_MS) {
      this.personnelSyncAccumMs = 0;
      this.syncPersonnelToEconomy();
    }
    this.gameHours += deltaGameHours;

    if (
      this.onboardingActive &&
      !this.onboardingIntroShown &&
      this.getCurrentOnboardingStep() === 'dig' &&
      this.gameHours >= 1.5 &&
      !this.liveBattleActive &&
      !this.inBattle
    ) {
      this.onboardingIntroShown = true;
      const spec = getOnboardingStepSpec('dig');
      const totalSteps = ONBOARDING_STEP_ORDER.length;
      this.lastMessage = `📘 新手引導 (1/${totalSteps}) ${spec.shortTitle}：${spec.prompt}`;
      this.game.events.emit('cutscene:show', {
        header: `■ 新手引導 (1/${totalSteps}) ${spec.shortTitle}`,
        lines: [spec.commsLine],
        durationMs: 2800,
      });
      this.emitHudState();
    }

    if (
      this.missionId === 1 &&
      !this.earlyMonsterTriggered &&
      this.wavesCleared === 0 &&
      this.gameHours >= 18 &&
      !this.liveBattleActive &&
      !this.inBattle
    ) {
      const squad = this.personnelSystem.getSquadMembers();
      if (squad.length > 0) {
        this.startEarlyOnboardingMonsterBattle(squad);
      }
    }

    const pHeroTechSim = this.playerHeroTechStats;
    const completedRooms = this.roomSystem.advanceBuildQueue(
      deltaGameHours * (1 + pHeroTechSim.buildSpeedPct),
      this.mapSystem
    );
    if (completedRooms.length > 0) {
      const names = completedRooms.map((r) => ALL_ROOMS[r.type].name).join('、');
      const builtFactory = completedRooms.some((r) => r.type === 'factory');
      if (builtFactory) {
        const { demands } = calculateFacilityEfficiencies(
          this.staffHiringSystem.counts,
          this.roomSystem.rooms
        );
        const engGap = Math.max(0, demands.engineer - this.staffHiringSystem.counts.engineer);
        const janGap = Math.max(0, demands.janitor - this.staffHiringSystem.counts.janitor);
        if (engGap > 0 || janGap > 0) {
          const needParts: string[] = [];
          if (engGap > 0) needParts.push(`工程師×${engGap}`);
          if (janGap > 0) needParts.push(`清潔×${janGap}`);
          const staffTip = `💡 【工場】完工！建議到右上「管理→聘用」補聘 ${needParts.join('、')} 達 100% 滿效（早期保底 ≥85%，首批砲彈 1 日內到帳）。`;
          this.lastMessage = `建造完成：【${names}】！${staffTip}`;
          this.game.events.emit('cutscene:show', {
            header: '■ 工場人手提示',
            lines: [staffTip],
            durationMs: 2800,
          });
        } else {
          this.lastMessage = `建造完成：【${names}】已投入運作！`;
        }
      } else {
        this.lastMessage = `建造完成：【${names}】已投入運作！`;
      }
      audioSystem.playSfx('build');
      this.rebuildRoomVisuals();
      this.syncAmbientStaffPopulation();
    }

    const moraleFx = this.getMoraleEffect();
    const manageTechBonuses = this.getManageTechBonuses();
    const facEff = this.getFacilityEfficiencies();
    const researchSpeedMult = Math.min(
      MAX_TOTAL_WORK_SPEED_MULT,
      (moraleFx.efficiencyMult + pHeroTechSim.researchSpeedPct) *
        facEff.research *
        facEff.powerGridFactor
    );
    // 工場生產效率保底（早期 ≥85%、中後期 ≥75%），避免人手未齊時跌落三成拖三四日；
    // 早期彈藥存量 <25 且正生產彈藥時啟用首批緊急趕工（×1.35），確保機關砲彈 1 日內到帳。
    const minFactoryEff = this.missionId === 1 && this.wavesCleared <= 2 ? 0.85 : 0.75;
    const effectiveFactoryFactor = Math.max(minFactoryEff, facEff.factory * facEff.powerGridFactor);
    const activeProdHead = this.productionSystem.queue[0];
    const earlyAmmoBatchBoost =
      activeProdHead &&
      activeProdHead.category === 'ammo' &&
      this.economySystem.state.ammo < 25
        ? 1.35
        : 1;
    const prodSpeedMult = Math.min(
      MAX_TOTAL_WORK_SPEED_MULT,
      (moraleFx.efficiencyMult + pHeroTechSim.productionSpeedPct) *
        effectiveFactoryFactor *
        earlyAmmoBatchBoost
    );

    const rpRate = this.getResearchPointsPerHour();
    if (rpRate > 0) {
      this.researchPoints = Math.min(99999, this.researchPoints + deltaGameHours * rpRate);
    }

    const completedResearch = this.researchSystem.advance(
      deltaGameHours * researchSpeedMult,
      this.roomSystem.rooms
    );
    for (const res of completedResearch) {
      this.grantPlayerHeroTechPoints(2);
      if (res.id === 'res_ammo_mg') this.personnelSystem.applyResearchBuff(3, 0, 0);
      else if (res.id === 'res_giant_armor') this.personnelSystem.applyResearchBuff(6, 4, 0);
      else if (res.id === 'res_apex_99') this.personnelSystem.applyResearchBuff(20, 15, 30);
      if (res.unlockUnitId) {
        const rec = this.personnelSystem.recruitExpandedUnit(res.unlockUnitId);
        this.syncPersonnelToEconomy();
        this.lastMessage = `🔬 研究完成：【${res.name}】— ${rec.message}（+2 科技點）`;
      } else {
        this.lastMessage = `🔬 研究完成：【${res.name}】— ${res.rewardSummary}！（+2 科技點）`;
      }
      audioSystem.playSfx('victory');
    }

    const completedProd = this.productionSystem.advance(
      deltaGameHours * prodSpeedMult,
      this.roomSystem.rooms
    );
    for (const prod of completedProd) {
      if (prod.category === 'food') {
        this.economySystem.state.food = Math.min(
          ECONOMY_LIMITS.MAX_FOOD,
          this.economySystem.state.food + prod.batchOutput
        );
      } else if (prod.category === 'ammo') {
        const ammoGain = Math.round(prod.batchOutput * manageTechBonuses.ammoYieldMult);
        this.economySystem.state.ammo = Math.min(
          ECONOMY_LIMITS.MAX_AMMO,
          this.economySystem.state.ammo + ammoGain
        );
      } else if (prod.category === 'merchandise') {
        this.economySystem.state.goods = Math.min(
          this.getGoodsCapacity(),
          this.economySystem.state.goods + prod.batchOutput
        );
      }
      this.personnelSystem.onFactoryProductionCompleted();
      this.recordAchievementProgress('factory_boom_5', 1, 'add');
      this.lastMessage = `🏭 生產完成：【${prod.name}】+${prod.batchOutput}！`;
    }

    const hasGranary = this.roomSystem.rooms.some(
      (r) => r.type === 'granary' && r.status === 'operational'
    );
    const econResult = this.economySystem.advance(
      deltaGameHours,
      this.gameHours,
      this.roomSystem.rooms,
      {
        factoryEff: facEff.factory * facEff.powerGridFactor,
        granaryEff: facEff.granary,
        hasGranary,
      }
    );

    this.spySystem.advanceTime(deltaGameHours, this.gameHours);
    const enemyDevHours = this.spySystem.isWaveDelayed()
      ? deltaGameHours * 0.45
      : deltaGameHours;
    const enemyTick = this.enemyAISystem.advanceDevelopment(enemyDevHours);
    if (enemyTick.logMessage) {
      this.lastMessage = enemyTick.logMessage;
    }

    // 英雄保健室隨時間連續回復（所有難度適用）
    this.personnelSystem.advanceMedicalRecovery(
      deltaGameHours,
      this.roomSystem.rooms,
      facEff.medical * facEff.powerGridFactor
    );

    // 批21 四合一生活系統時間推進（訓練／疲勞／溫泉回血／吉祥物冷卻／招募池刷新）
    const surfaceOnsenCount = this.facilitySystem.surface.filter((s) => s.type === 'onsen').length;
    const lifeTick = this.lifeSystem.advance(
      deltaGameHours,
      this.faction,
      this.personnelSystem.roster,
      surfaceOnsenCount,
      this.surfaceFacilityLevels.onsen ?? 1,
      this.rng
    );
    if (lifeTick.completedTrainings.length > 0) {
      for (const done of lifeTick.completedTrainings) {
        if (done.rpGained > 0) {
          this.researchPoints = Math.min(99999, this.researchPoints + done.rpGained);
        }
        this.lastMessage = done.message;
      }
      audioSystem.playSfx('build');
    } else if (lifeTick.poolRefreshed) {
      this.lastMessage = '📋 招募池已定時刷新，3 位新候選英雄／員工報到！';
    }

    // 巨機維修冷卻推進（僅限地獄難度）
    const giantRepairCompletedLogs = this.advanceGiantRepairCooldowns(deltaGameHours);
    if (giantRepairCompletedLogs.length > 0) {
      const latestRepair = giantRepairCompletedLogs[giantRepairCompletedLogs.length - 1];
      if (latestRepair) this.lastMessage = latestRepair;
      this.rebuildRoomVisuals();
    }
    if (enemyTick.milestoneAlert) {
      audioSystem.playSfx('alarm');
      this.game.events.emit('cutscene:show', {
        header: enemyTick.milestoneAlert.header,
        lines: enemyTick.milestoneAlert.lines,
        durationMs: 3200,
      });
    }
    if (enemyTick.majorAdvance) {
      this.triggerRedVignettePulse(enemyTick.levelChanged ? 'major' : 'normal');
      this.triggerSubtleShake(enemyTick.levelChanged ? 'heavy' : 'light');
    }

    const farmSig =
      this.economySystem.state.farmCount * 100 +
      this.economySystem.state.farmQueue.length;
    if (farmSig !== this.lastFarmVisualSig) {
      this.rebuildSurfaceVisuals();
    }

    if (econResult.daySettled) {
      const currentDay = Math.floor(this.gameHours / 24) + 1;
      this.recordAchievementProgress('reach_day_5', currentDay, 'max');
      const pHeroTechDay = this.playerHeroTechStats;

      // 0. 批16：每日換日更新天氣、市民滿意／恐慌與《基地日報》
      const wcnDay = this.weatherCitizenNews.onDayAdvance(
        currentDay,
        this.facilitySystem.surface.map((s) => s.type),
        this.economySystem.state.farmCount,
        this.faction,
        this.rng
      );
      this.weatherOverlay?.setWeather(this.weatherCitizenNews.currentWeather);
      if (wcnDay.supportDelta !== 0) {
        this.publicSupport = Phaser.Math.Clamp(
          Math.round(this.publicSupport + wcnDay.supportDelta),
          0,
          100
        );
      }
      econResult.events.push(wcnDay.summaryEvent);

      // 1. 工場／倉庫日常自動補貨至商品庫存
      const dailyGoodsProd = this.getDailyGoodsProduction();
      if (dailyGoodsProd > 0) {
        this.economySystem.state.goods = Math.min(
          this.getGoodsCapacity(),
          this.economySystem.state.goods + dailyGoodsProd
        );
      }

      // 2. 更新顧客需求波動（季節週期＋隨機市況＋民意＋廣播站加成）
      const hasBroadcast = this.facilitySystem.surface.some((s) => s.type === 'broadcast');
      const demand = computeDailyDemand(
        currentDay,
        this.rng(),
        hasBroadcast,
        this.publicSupport,
        manageTechBonuses.demandFloorBonus
      );
      this.demandIndex = demand.demandIndex;
      this.marketEventLabel = demand.eventLabel;

      // 3. 商品經濟每日結算並寫入每日收支帳簿
      const proj = this.calculateGoodsEconomyDailyProjection();
      if (proj.goodsToSell > 0) {
        this.economySystem.state.goods = Math.max(
          0,
          this.economySystem.state.goods - proj.goodsToSell
        );
      }
      // 經營科技樹與英雄天賦資金分支改為加算並受 MAX_TOTAL_INCOME_MULT 封頂，避免 1.75 × 2.2 乘算膨脹
      const combinedIncomeMult = Math.min(
        MAX_TOTAL_INCOME_MULT,
        manageTechBonuses.incomeMult + pHeroTechDay.surfaceIncomePct
      );
      const extraIncomeRatio = Math.max(
        0,
        combinedIncomeMult / Math.max(1, manageTechBonuses.incomeMult) - 1
      );
      const heroSurfaceBonus = Math.round(proj.surfaceBase * extraIncomeRatio);
      const dailySurfaceTotal = proj.totalIncome + heroSurfaceBonus;
      if (dailySurfaceTotal > 0 && !this.economySystem.state.bankrupt) {
        this.economySystem.addFunds(dailySurfaceTotal);
        econResult.events.push(
          `地上經濟收入 +${dailySurfaceTotal.toLocaleString()} 萬（基礎 ${proj.surfaceBase}＋售貨 ${proj.goodsSales}${heroSurfaceBonus > 0 ? `＋資金天賦 ${heroSurfaceBonus}` : ''}，${this.marketEventLabel}）。`
        );
      }
      const policy = PRICING_POLICIES[this.pricingMode];
      const onsenDailyCount = this.facilitySystem.surface.filter((s) => s.type === 'onsen').length;
      const onsenDailyFx = this.lifeSystem.getOnsenEffects(
        onsenDailyCount,
        this.surfaceFacilityLevels.onsen ?? 1
      );
      if (onsenDailyFx.effectiveLevel > 0) {
        if (!this.economySystem.state.bankrupt && onsenDailyFx.dailyIncomeBonus > 0) {
          this.economySystem.addFunds(onsenDailyFx.dailyIncomeBonus);
        }
        if (onsenDailyFx.dailyRebellionRelief > 0) {
          this.personnelSystem.adjustAllRebellion(-onsenDailyFx.dailyRebellionRelief);
        }
        econResult.events.push(
          `♨ 溫泉強化 Lv${onsenDailyFx.effectiveLevel} 生效：收益 +${onsenDailyFx.dailyIncomeBonus}萬、反逆 -${onsenDailyFx.dailyRebellionRelief}%、士氣 +${onsenDailyFx.dailyMoraleBonus}、市民好感 +${onsenDailyFx.dailyCitizenSupportBonus}！`
        );
      }
      this.publicSupport = Phaser.Math.Clamp(
        Math.round(
          this.publicSupport + policy.supportDailyDelta + onsenDailyFx.dailyCitizenSupportBonus
        ),
        0,
        100
      );
      this.dailyLedger.unshift({
        day: currentDay,
        surfaceBaseIncome: proj.surfaceBase,
        goodsSalesIncome: proj.goodsSales,
        goodsSold: proj.goodsToSell,
        salaryExpense: this.economySystem.state.dailySalary,
        maintenanceExpense: this.economySystem.state.dailyMaintenance,
        netProfit: proj.netProfit + heroSurfaceBonus,
        demandPct: Math.round(this.demandIndex * 100),
        pricingMode: this.pricingMode,
        marketEventLabel: this.marketEventLabel,
      });
      if (this.dailyLedger.length > 7) {
        this.dailyLedger.length = 7;
      }

      // 4. 每日人員士氣結算與罷工／離職警示事件
      const breakdown = this.getCurrentMoraleBreakdown();
      const dailyMoraleShift = Math.round(breakdown.netDailyDelta * 0.6);
      this.adjustMorale(dailyMoraleShift);
      this.moraleBattleMod =
        Math.abs(this.moraleBattleMod) < 1 ? 0 : Math.trunc(this.moraleBattleMod * 0.75);
      this.moraleInvasionMod =
        Math.abs(this.moraleInvasionMod) < 1 ? 0 : Math.trunc(this.moraleInvasionMod * 0.75);

      const postMoraleFx = this.getMoraleEffect();
      if (postMoraleFx.isStrike && !this.moraleStrikeWarned) {
        this.moraleStrikeWarned = true;
        audioSystem.playSfx('alarm');
        const warnMsg = `⚠ 人員士氣跌至 ${this.moraleValue}！員工發起怠工，研究與生產效率暴跌至 ${Math.round(postMoraleFx.efficiencyMult * 100)}%！`;
        econResult.events.push(warnMsg);
        this.game.events.emit('cutscene:show', warnMsg);
      }
      if (postMoraleFx.quitRisk && this.rng() < 0.35) {
        const activeRoster = this.personnelSystem.getActiveRoster();
        const quitter = activeRoster.find(
          (u) => (u.category === 'worker' || u.category === 'doctor') && activeRoster.length > 2
        );
        if (quitter) {
          quitter.active = false;
          audioSystem.playSfx('alert');
          const quitMsg = `🚨 士氣瓦解：【${quitter.name}】遞交辭職信離開秘密基地！請立即補糧、建保養所或發放獎金！`;
          econResult.events.push(quitMsg);
          this.game.events.emit('cutscene:show', quitMsg);
        }
      }

      if (pHeroTechDay.dailyBonusFunds > 0 && !this.economySystem.state.bankrupt) {
        this.economySystem.addFunds(pHeroTechDay.dailyBonusFunds);
        econResult.events.push(
          `💰 財閥資金補助 +${pHeroTechDay.dailyBonusFunds.toLocaleString()} 萬。`
        );
      }

      if (pHeroTechDay.upkeepReductionPct > 0 && !this.economySystem.state.bankrupt) {
        const savedUpkeep = Math.round(
          (this.economySystem.state.dailyMaintenance + this.economySystem.state.dailySalary) *
            pHeroTechDay.upkeepReductionPct
        );
        if (savedUpkeep > 0) {
          this.economySystem.addFunds(savedUpkeep);
        }
      }

      this.staffHiringSystem.unpaidSalaryDays = this.economySystem.state.unpaidSalaryDays ?? 0;
      if (econResult.salaryArrears && !this.economySystem.state.bankrupt) {
        const arrearsDays = this.staffHiringSystem.unpaidSalaryDays;
        const moraleDrop = 12 + Math.min(8, Math.max(0, arrearsDays - 1) * 4);
        this.adjustMorale(-moraleDrop);
        this.personnelSystem.adjustAllRebellion(8);
        const quitRole = this.staffHiringSystem.resignOneDueToArrears(this.rng);
        if (quitRole) {
          const quitName = HIRING_ROLE_DEFS[quitRole].name;
          audioSystem.playSfx('alert');
          const arrearMsg = `🚨 欠薪離職：資金不足拖欠薪金（第 ${arrearsDays} 日），1 名【${quitName}】離職，士氣 -${moraleDrop}！`;
          econResult.events.push(arrearMsg);
          this.game.events.emit('cutscene:show', arrearMsg);
          this.syncAmbientStaffPopulation();
          this.syncPersonnelToEconomy();
        }
      }

      const staffLogs = this.personnelSystem.onNewDay(
        this.economySystem.state.foodShortage,
        this.roomSystem.rooms,
        {
          medicalEff: facEff.medical * facEff.powerGridFactor,
          securityEff: facEff.security * facEff.powerGridFactor,
          restEff: facEff.rest * facEff.powerGridFactor,
        }
      );
      if (pHeroTechDay.moraleDailyBonus > 0) {
        this.personnelSystem.adjustAllRebellion(-pHeroTechDay.moraleDailyBonus);
      }
      econResult.events.push(...staffLogs);

      const bondDayLogs = this.bondSystem.onNewDay(
        this.roomSystem.rooms,
        this.personnelSystem.getActiveRoster(),
        this.staffHiringSystem.counts
      );
      if (bondDayLogs.length > 0) {
        econResult.events.push(...bondDayLogs);
      }

      const giantHeal = this.giantWeaponSystem.onNewDay(
        this.roomSystem.rooms,
        facEff.hangar * facEff.powerGridFactor
      );
      if (giantHeal) econResult.events.push(giantHeal);

      const evtMsg = this.tryTriggerDailyEvent(currentDay);
      if (evtMsg) econResult.events.push(evtMsg);

      const dayHeroTechPts = currentDay % 5 === 0 ? 2 : 1;
      this.grantPlayerHeroTechPoints(dayHeroTechPts);
      econResult.events.push(`⚡ 第 ${currentDay} 日推進：獲得 ${dayHeroTechPts} 點科技天賦點！`);
      this.advanceEnemyHeroTechAI(currentDay % 3 === 0 ? 2 : 1, `第 ${currentDay} 日`);

      if (this.gameMode === 'endless') {
        this.endlessScore = computeEndlessScore(
          this.wavesCleared,
          currentDay,
          this.endlessBossesDefeated,
          this.economySystem.state.funds
        );
      }

      this.syncPersonnelToEconomy();
    }

    if (econResult.bankruptTriggered) {
      if (this.gameMode === 'endless') {
        this.finalizeEndlessRunIfNeeded();
        const daysSurvived = Math.floor(this.gameHours / 24) + 1;
        const rankTag =
          this.endlessLastRank && this.endlessLastRank > 0
            ? `（本地排行榜第 ${this.endlessLastRank} 名）`
            : '';
        this.economySystem.state.bankruptReason =
          `無盡模式結束！存活 ${daysSurvived} 日｜擊退 ${this.wavesCleared} 波｜擊破 Boss ${this.endlessBossesDefeated} 體｜最終分數 ${this.endlessScore.toLocaleString()} 分${rankTag}。\n` +
          (this.economySystem.state.bankruptReason ?? '');
      }
      this.enterDefeatPause();
    }

    if (econResult.events.length > 0) {
      const latest = econResult.events[econResult.events.length - 1];
      if (latest) this.lastMessage = latest;
    }

    this.recordAchievementProgress(
      'accumulate_funds',
      Math.max(0, Math.floor(this.economySystem.state.funds)),
      'max'
    );
    this.recordAchievementProgress(
      'tycoon_50000',
      Math.max(0, Math.floor(this.economySystem.state.funds)),
      'max'
    );

    if (
      econResult.daySettled ||
      econResult.bankruptTriggered ||
      completedRooms.length > 0 ||
      completedResearch.length > 0 ||
      completedProd.length > 0 ||
      giantRepairCompletedLogs.length > 0 ||
      enemyTick.levelChanged ||
      enemyTick.newlyBuiltFacility !== null ||
      enemyTick.researchLeveledUp
    ) {
      this.emitHudState();
    }

    this.tryTriggerDynamicEvent();
    this.tryCheckEnemySpyInfiltration();
  }

  private tryCheckEnemySpyInfiltration(): void {
    if (
      this.pendingDynamicEvent ||
      this.inBattle ||
      this.liveBattleActive ||
      this.undergroundInvasionActive ||
      this.economySystem.state.bankrupt ||
      this.enemyAISystem.state.missionCleared
    ) {
      return;
    }
    if (this.missionId === 1 && this.onboardingActive && this.gameHours < 40) {
      return;
    }

    const facEff = this.getFacilityEfficiencies();
    const res = this.spySystem.checkEnemySpyInfiltration({
      gameHours: this.gameHours,
      missionId: this.missionId,
      rooms: this.roomSystem.rooms,
      soldierCount: this.staffHiringSystem.counts.soldier ?? 0,
      roster: this.personnelSystem.roster,
      securityEff: facEff.security * facEff.powerGridFactor,
      enemyAI: this.enemyAISystem,
      availableFunds: this.economySystem.state.funds,
      hasActiveResearch: this.researchSystem.queue.length > 0,
      rng: this.rng,
    });

    if (!res.triggered) return;

    if (res.fundsDelta && res.fundsDelta > 0) {
      this.economySystem.addFunds(res.fundsDelta);
    } else if (res.fundsDelta && res.fundsDelta < 0) {
      this.economySystem.spendFunds(Math.min(this.economySystem.state.funds, Math.abs(res.fundsDelta)));
    }
    if (res.rebellionDelta) {
      this.personnelSystem.adjustAllRebellion(res.rebellionDelta);
    }
    if (res.researchDelayHours && this.researchSystem.queue.length > 0) {
      const head = this.researchSystem.queue[0];
      if (head) {
        head.remainingHours = Math.min(head.totalHours, head.remainingHours + res.researchDelayHours);
      }
    }
    if (res.roomDamage && res.roomDamage > 0) {
      const targets = this.roomSystem.rooms.filter(
        (r) => r.status !== 'constructing' && r.type !== 'command'
      );
      if (targets.length > 0) {
        const picked = targets[Math.floor(this.rng() * targets.length)] ?? targets[0];
        if (picked) {
          const dmgRes = this.roomSystem.damageRoomAt(picked.tx, picked.ty, res.roomDamage);
          if (dmgRes.ok) {
            this.spawnPixelBurst(picked.tx, picked.ty, 'fx-boom', 8);
            this.rebuildRoomVisuals();
          }
        }
      }
    }

    if (res.intercepted) {
      audioSystem.playSfx('victory');
    } else {
      audioSystem.playSfx('alarm');
      this.triggerRedVignettePulse('normal');
    }
    if (res.message) {
      this.lastMessage = res.message;
    }
    if (res.cutsceneHeader && res.cutsceneLines) {
      this.game.events.emit('cutscene:show', {
        header: res.cutsceneHeader,
        lines: res.cutsceneLines,
        durationMs: 3200,
      });
    }
    this.emitHudState();
  }

  private tryTriggerDynamicEvent(): void {
    if (
      this.pendingDynamicEvent ||
      this.inBattle ||
      this.liveBattleActive ||
      this.undergroundInvasionActive ||
      this.economySystem.state.bankrupt ||
      this.enemyAISystem.state.missionCleared
    ) {
      return;
    }

    // 避開新手第一關開局教學階段（HEAD onboarding），以及玩家正放置／拆除地上設施期間
    if (this.pendingSurfaceBuildType !== null || this.surfaceDemolishMode) {
      return;
    }
    if (this.missionId === 1 && this.onboardingActive && this.gameHours < 48) {
      return;
    }
    if (this.gameHours < this.nextDynamicEventHours) {
      return;
    }

    const currentDay = Math.floor(this.gameHours / 24) + 1;
    const evt = pickDynamicEvent({
      missionId: this.missionId,
      day: currentDay,
      lastEventId: this.lastDynamicEventId,
      lastCategory: this.lastDynamicEventCategory,
      rng: this.rng,
    });

    const baseInterval = Math.max(22, 34 - (this.missionId - 1) * 2);
    this.nextDynamicEventHours =
      this.gameHours + baseInterval + Math.floor(this.rng() * 14);

    if (!evt) return;

    this.pendingDynamicEvent = evt;
    this.lastDynamicEventId = evt.id;
    this.lastDynamicEventCategory = evt.category;

    const sfx =
      evt.severity === 'crisis'
        ? 'alarm'
        : evt.severity === 'warning'
          ? 'alert'
          : 'click';
    audioSystem.playSfx(sfx);

    this.lastMessage = `📢 突發事件【${evt.title}】：${evt.description}`;
    this.game.events.emit('cutscene:show', {
      header: evt.header,
      lines: [`【${evt.title}】${evt.description}`],
      durationMs: 3200,
    });

    const promptPayload: DynamicEventPromptPayload = {
      eventId: evt.id,
      category: evt.category,
      severity: evt.severity,
      header: evt.header,
      title: evt.title,
      description: evt.description,
      choices: evt.choices.map((c) => {
        const preview = formatDynamicEffectSummary(
          scaleDynamicEffect(c.effect, this.missionId, currentDay, this.difficulty)
        );
        return {
          id: c.id,
          label: c.label,
          hint: preview ? `${c.hint}（${preview}）` : c.hint,
        };
      }),
    };
    this.game.events.emit('event:prompt', promptPayload);
    this.emitHudState();
  }

  private readonly onResolveDynamicEvent = (payload: {
    eventId: string;
    choiceId: string;
  }): void => {
    const evt = this.pendingDynamicEvent;
    if (!evt || evt.id !== payload.eventId) return;
    this.pendingDynamicEvent = null;

    const choice =
      evt.choices.find((c) => c.id === payload.choiceId) ?? evt.choices[0];
    const currentDay = Math.floor(this.gameHours / 24) + 1;
    const scaled = scaleDynamicEffect(
      choice.effect,
      this.missionId,
      currentDay,
      this.difficulty
    );

    let damagedRoomNote = '';
    if (scaled.fundsDelta) {
      // 隨機事件扣款最多扣至 0，避免突發事件直接觸發不合理即時破產
      const safeDelta =
        scaled.fundsDelta < 0
          ? Math.max(-this.economySystem.state.funds, scaled.fundsDelta)
          : scaled.fundsDelta;
      if (safeDelta !== 0) {
        this.economySystem.addFunds(safeDelta);
      }
    }
    if (scaled.foodDelta) {
      this.economySystem.state.food = Phaser.Math.Clamp(
        this.economySystem.state.food + scaled.foodDelta,
        0,
        ECONOMY_LIMITS.MAX_FOOD
      );
    }
    if (scaled.ammoDelta) {
      this.economySystem.state.ammo = Phaser.Math.Clamp(
        this.economySystem.state.ammo + scaled.ammoDelta,
        0,
        ECONOMY_LIMITS.MAX_AMMO
      );
    }
    if (scaled.goodsDelta) {
      this.economySystem.state.goods = Phaser.Math.Clamp(
        this.economySystem.state.goods + scaled.goodsDelta,
        0,
        ECONOMY_LIMITS.MAX_GOODS
      );
    }
    if (scaled.rebellionDelta) {
      this.personnelSystem.adjustAllRebellion(scaled.rebellionDelta);
    }
    if (scaled.researchHoursDelta && this.researchSystem.queue.length > 0) {
      const head = this.researchSystem.queue[0];
      if (head) {
        if (scaled.researchHoursDelta > 0) {
          const completed = this.researchSystem.advance(
            scaled.researchHoursDelta,
            this.roomSystem.rooms
          );
          for (const res of completed) {
            if (res.id === 'res_ammo_mg') this.personnelSystem.applyResearchBuff(3, 0, 0);
            else if (res.id === 'res_giant_armor') this.personnelSystem.applyResearchBuff(6, 4, 0);
            else if (res.id === 'res_apex_99') this.personnelSystem.applyResearchBuff(20, 15, 30);
            if (res.unlockUnitId) {
              this.personnelSystem.recruitExpandedUnit(res.unlockUnitId);
              this.syncPersonnelToEconomy();
            }
          }
        } else {
          head.remainingHours = Math.min(
            head.totalHours,
            head.remainingHours + Math.abs(scaled.researchHoursDelta)
          );
        }
      }
    }
    if (scaled.roomDamage) {
      const targets = this.roomSystem.rooms.filter((r) => r.status !== 'constructing');
      if (targets.length > 0) {
        const picked = targets[Math.floor(this.rng() * targets.length)] ?? targets[0];
        if (picked) {
          const dmgRes = this.roomSystem.damageRoomAt(
            picked.tx,
            picked.ty,
            scaled.roomDamage
          );
          if (dmgRes.ok) {
            this.spawnPixelBurst(picked.tx, picked.ty, 'fx-boom', 8);
            this.rebuildRoomVisuals();
            damagedRoomNote = `【${ALL_ROOMS[picked.type].name}】受損`;
          }
        }
      }
    }
    if (scaled.nextWaveHpMult) {
      this.nextWaveHpMult = Phaser.Math.Clamp(
        this.nextWaveHpMult * scaled.nextWaveHpMult,
        0.65,
        1.5
      );
    }
    if (scaled.nextWaveAtkMult) {
      this.nextWaveAtkMult = Phaser.Math.Clamp(
        this.nextWaveAtkMult * scaled.nextWaveAtkMult,
        0.7,
        1.45
      );
    }
    if (scaled.sabotageDelta) {
      this.sabotageBonus = Math.max(0, this.sabotageBonus + scaled.sabotageDelta);
    }

    const summary = formatDynamicEffectSummary(scaled);
    const detail = [damagedRoomNote, summary].filter((s) => s.length > 0).join('｜');

    audioSystem.playSfx(choice.sfx ?? 'click');
    this.lastMessage = `📢 【${evt.title}】${choice.outcomeText}${detail ? `（${detail}）` : ''}`;
    this.game.events.emit('cutscene:show', {
      header: `■ EVENT OUTCOME // ${evt.title}`,
      lines: [`${choice.outcomeText}${detail ? `（${detail}）` : ''}`],
      durationMs: 2800,
    });
    this.emitHudState();

    if (scaled.launchSurfaceWave && !this.inBattle && !this.liveBattleActive) {
      this.time.delayedCall(600, () => {
        if (!this.scene.isActive() || this.inBattle || this.liveBattleActive) return;
        this.onStartWaveBattle();
      });
    }
  };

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

    if (chosen.fundsDelta) {
      const safeFundsDelta =
        chosen.fundsDelta < 0
          ? Math.max(-this.economySystem.state.funds, chosen.fundsDelta)
          : chosen.fundsDelta;
      if (safeFundsDelta !== 0) {
        this.economySystem.addFunds(safeFundsDelta);
      }
    }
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

    const msg = `📢 事件【${chosen.title}】：${chosen.description}`;
    if (!this.pendingDynamicEvent) {
      this.game.events.emit('cutscene:show', {
        header: `■ DAILY EVENT // Day ${day} 事件`,
        lines: [`【${chosen.title}】${chosen.description}`],
        durationMs: 2600,
      });
    }
    return msg;
  }

  private isTextInputFocused(target?: EventTarget | null): boolean {
    const isInputElement = (el: EventTarget | null | undefined): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toUpperCase();
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el.isContentEditable
      );
    };
    return isInputElement(document.activeElement) || isInputElement(target);
  }

  private syncCustomHeroToRoster(): void {
    const existingIdx = this.personnelSystem.roster.findIndex((u) => u.id === CUSTOM_HERO_ID);
    if (!this.customHero) {
      if (existingIdx >= 0) {
        this.personnelSystem.roster.splice(existingIdx, 1);
      }
      return;
    }

    const def = buildCustomHeroUnitDef(this.customHero, this.faction);
    if (existingIdx >= 0) {
      const target = this.personnelSystem.roster[existingIdx]!;
      target.name = def.name;
      target.element = def.element;
      target.speed = def.speed;
      target.maxHp = def.maxHp;
      target.hp = def.maxHp;
      target.atk = def.atk;
      target.def = def.def;
      target.special = def.special;
      target.inSquad = true;
      target.active = true;
    } else {
      this.personnelSystem.roster.unshift({
        id: def.id,
        name: def.name,
        category: 'hero',
        size: 'small',
        flying: false,
        element: def.element,
        speed: def.speed,
        level: def.level,
        hp: def.maxHp,
        maxHp: def.maxHp,
        atk: def.atk,
        def: def.def,
        special: def.special,
        hireCost: 0,
        personality: 'best',
        doctorWeight: 0,
        rebellion: 0,
        assignedRoomId: null,
        inSquad: true,
        active: true,
        transformed: false,
      });
    }
  }

  private recordAchievementProgress(
    id: AchievementId,
    value: number,
    mode: 'add' | 'set' | 'max' = 'add',
    silent = false
  ): void {
    const def = ACHIEVEMENT_DEFS.find((d) => d.id === id);
    if (!def) return;
    const prev = this.achievementState.progress[id] ?? 0;
    const next =
      mode === 'add' ? prev + value : mode === 'max' ? Math.max(prev, value) : value;
    const changed = next !== prev;
    this.achievementState.progress[id] = next;

    const alreadyUnlocked = Boolean(this.achievementState.unlocked[id]);
    if (!alreadyUnlocked && next >= def.target) {
      this.achievementState.unlocked[id] = new Date().toISOString();
      saveAchievementsToStorage(this.achievementState);
      if (!silent) {
        audioSystem.playSfx('victory');
        this.game.events.emit('achievement:unlocked', {
          id: def.id,
          title: def.title,
          description: def.description,
        });
      }
      return;
    }

    if (changed) {
      saveAchievementsToStorage(this.achievementState);
    }
  }

  private createSaveSnapshot(): SaveDataV1WithLoadout {
    const snapshot: SaveDataV1WithLoadout = {
      version: 1,
      savedAt: new Date().toISOString(),
      gameHours: this.gameHours,
      wavesCleared: this.wavesCleared,
      faction: this.faction,
      missionId: this.missionId,
      difficulty: this.difficulty,
      lastDynamicEventId: this.lastDynamicEventId,
      giantMechLoadout: this.giantMechLoadout,
      equipment: {
        unlockedIds: [...this.equipmentState.unlockedIds],
        equipped: { ...this.equipmentState.equipped },
      },
      giantRepairCooldowns:
        this.isHellGiantCooldownActive() && Object.keys(this.giantRepairCooldowns).length > 0
          ? JSON.parse(JSON.stringify(this.giantRepairCooldowns))
          : undefined,
      map: {
        tiles: JSON.parse(JSON.stringify(this.mapSystem.tiles)),
        hasSpecialDevice: this.mapSystem.hasSpecialDevice,
        elevatorCount: this.mapSystem.elevatorCount,
        treasuresFound: this.mapSystem.treasuresFound,
      },
      rooms: JSON.parse(JSON.stringify(this.roomSystem.rooms)),
      traps: this.roomSystem.traps.map((t) => {
        this.roomSystem.normalizeTrap(t);
        return {
          id: t.id,
          type: t.type,
          tx: t.tx,
          ty: t.ty,
          level: t.level,
          charges: t.charges,
          maxCharges: t.maxCharges,
        };
      }),
      patrolRoutes: Array.from(this.securityPatrolRoutes.values()).map((r) => ({
        roomId: r.roomId,
        preset: r.preset,
        floors: [...r.floors],
        targetRoomTypes: [...r.targetRoomTypes],
      })),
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
      staffHiring: this.staffHiringSystem.toSaveState(),
      bonds: this.bondSystem.toSaveState(),
      spy: this.spySystem.toSaveState(),
      life: this.lifeSystem.toSaveState(),
      morale: {
        value: this.moraleValue,
        battleModifier: this.moraleBattleMod,
        invasionDamageModifier: this.moraleInvasionMod,
        strikeWarningShown: this.moraleStrikeWarned,
      },
      techTree: {
        researchPoints: this.researchPoints,
        unlockedIds: [...this.unlockedManageTechIds],
      },
      goodsEconomy: {
        pricingMode: this.pricingMode,
        publicSupport: this.publicSupport,
        demandIndex: this.demandIndex,
        marketEventLabel: this.marketEventLabel,
        facilityLevels: { ...this.surfaceFacilityLevels },
        ledger: JSON.parse(JSON.stringify(this.dailyLedger)),
      },
      customHero: this.customHero ? { ...this.customHero } : null,
      achievements: JSON.parse(JSON.stringify(this.achievementState)),
      heroTechTree: JSON.parse(JSON.stringify(this.heroTechTreeState)),
      replay: {
        gameMode: this.gameMode,
        mapSeedCode: this.mapSeedCode,
        mapSeedNumeric: this.mapSeedNumeric,
        dailyDateKey: this.gameMode === 'daily' ? this.dailyChallenge.dateKey : undefined,
        dailyCompleted: this.dailyCompletedThisRun,
        endlessScore: this.endlessScore,
        endlessBossesDefeated: this.endlessBossesDefeated,
        endlessRunRecorded: this.endlessRunRecorded,
      },
      weatherCitizenNews: this.weatherCitizenNews.toSaveState(),
    };
    return snapshot;
  }

  private applySaveSnapshot(data: SaveDataV1): void {
    const ext = data as ExtendedSaveDataV1;
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    if (this.earlyMonsterAutoTimer) {
      this.earlyMonsterAutoTimer.remove(false);
      this.earlyMonsterAutoTimer = null;
    }
    this.liveWaveIsCounterattack = false;
    this.liveWaveIsEarlyMonster = false;
    this.pendingDeployWave = null;
    this.cleanupUndergroundInvasion();
    const extData = data as SaveDataV1Extended;
    this.faction = data.faction ?? 'justice';
    this.missionId = data.missionId ?? 1;
    if (isDifficultyId(extData.difficulty)) {
      this.difficulty = extData.difficulty;
      this.persistDifficulty(this.difficulty);
    }
    this.lastDynamicEventId = extData.lastDynamicEventId ?? null;
    this.pendingDynamicEvent = null;
    this.nextWaveHpMult = 1;
    this.nextWaveAtkMult = 1;
    const loadoutData = data as SaveDataV1WithLoadout;
    this.giantMechLoadout = isValidGiantMechLoadoutId(loadoutData.giantMechLoadout)
      ? loadoutData.giantMechLoadout
      : DEFAULT_GIANT_MECH_LOADOUT_ID;
    this.equipmentState = sanitizeEquipmentState(loadoutData.equipment);
    this.giantLoadoutSwitchCooldownMs = 0;
    this.giantRepairCooldowns = {};
    if (
      this.isHellGiantCooldownActive() &&
      loadoutData.giantRepairCooldowns &&
      typeof loadoutData.giantRepairCooldowns === 'object'
    ) {
      for (const [gid, rawCd] of Object.entries(loadoutData.giantRepairCooldowns)) {
        if (!rawCd || typeof rawCd !== 'object') continue;
        const rem = Number(rawCd.remainingHours);
        const tot = Number(rawCd.totalHours);
        const baseCost = Number(rawCd.baseRepairCost ?? rawCd.repairCost);
        const cost = Number(rawCd.repairCost);
        const dmg = Number(rawCd.damageRatio);
        if (Number.isFinite(rem) && rem > 0 && Number.isFinite(tot) && tot > 0) {
          this.giantRepairCooldowns[gid] = {
            remainingHours: Math.max(0.1, Math.min(72, rem)),
            totalHours: Math.max(1, Math.min(72, tot)),
            baseRepairCost: Number.isFinite(baseCost) ? Math.max(50, Math.round(baseCost)) : 500,
            repairCost: Number.isFinite(cost) ? Math.max(50, Math.round(cost)) : 500,
            damageRatio: Number.isFinite(dmg) ? Phaser.Math.Clamp(dmg, 0, 1) : 0.5,
          };
        }
      }
    }
    this.gameHours =
      typeof data.gameHours === 'number' && Number.isFinite(data.gameHours)
        ? Math.max(0, data.gameHours)
        : 0;
    this.nextDynamicEventHours = this.gameHours + 24;
    this.wavesCleared =
      typeof data.wavesCleared === 'number' && Number.isFinite(data.wavesCleared)
        ? Math.max(0, Math.floor(data.wavesCleared))
        : 0;
    const hasProgress =
      this.wavesCleared > 0 ||
      (data.rooms?.length ?? 0) > 0 ||
      (data.research?.queue?.length ?? 0) > 0 ||
      (data.research?.completedIds?.length ?? 0) > 0;
    if (hasProgress || this.missionId !== 1) {
      this.onboardingActive = false;
      this.earlyMonsterTriggered = true;
    }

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
    this.mapSystem.hasSpecialDevice = data.map.hasSpecialDevice;
    this.mapSystem.elevatorCount = data.map.elevatorCount;
    this.mapSystem.treasuresFound = data.map.treasuresFound;

    this.roomSystem.hydrateFromSave(data.rooms, data.traps ?? []);
    this.markSpaceConnectionsDirty();
    this.flushSpaceConnectionsIfDirty();
    this.securityPatrolRoutes.clear();
    if (Array.isArray(data.patrolRoutes)) {
      for (const rawRoute of data.patrolRoutes) {
        const cleanRoute = sanitizePatrolRoute(rawRoute, rawRoute.roomId ?? 0, 1);
        this.securityPatrolRoutes.set(cleanRoute.roomId, cleanRoute);
      }
    }
    this.facilitySystem.surface = data.surface ? [...data.surface] : [];
    this.facilitySystem.turrets = data.turrets ? [...data.turrets] : [];
    this.giantWeaponSystem.units = data.giantWeapons ? [...data.giantWeapons] : [];
    this.roomSystem.recomputePower(this.mapSystem);
    this.rebuildRoomVisuals();

    if (data.research) {
      this.researchSystem.queue = [...data.research.queue];
      this.researchSystem.completedIds = [...data.research.completedIds];
    }
    if (data.production) this.productionSystem.queue = [...data.production.queue];
    if (data.enemyAI) {
      this.enemyAISystem.hydrateState(data.enemyAI);
    } else {
      this.enemyAISystem.state = this.enemyAISystem.createInitialState(this.missionId);
    }
    this.lastEnemyMirrorSig = '';
    // 敵方基地改由獨立場景呈現；我方基地主畫面不再疊加敵基即時建設進度條（保留里程碑警告通訊）
    this.enemyMirrorHud.setVisible(false);
    this.updateEnemyMirrorHud();

    this.economySystem.state = {
      ...data.economy,
      funds: Number.isFinite(data.economy.funds)
        ? Math.min(ECONOMY_LIMITS.MAX_FUNDS, Math.round(data.economy.funds))
        : 0,
      food: Number.isFinite(data.economy.food)
        ? Phaser.Math.Clamp(Math.round(data.economy.food), 0, ECONOMY_LIMITS.MAX_FOOD)
        : 0,
      ammo: Number.isFinite(data.economy.ammo)
        ? Phaser.Math.Clamp(Math.round(data.economy.ammo), 0, ECONOMY_LIMITS.MAX_AMMO)
        : 0,
      goods: Number.isFinite(data.economy.goods)
        ? Phaser.Math.Clamp(Math.round(data.economy.goods), 0, ECONOMY_LIMITS.MAX_GOODS)
        : 0,
    };
    this.personnelSystem.faction = this.faction;
    this.personnelSystem.roster = [...data.personnel];

    // 向後兼容 SaveDataV1：讀取新增可選欄位，若舊存檔缺少或數值異常則安全夾緊回退
    this.moraleValue = Phaser.Math.Clamp(
      typeof ext.morale?.value === 'number' && Number.isFinite(ext.morale.value)
        ? Math.round(ext.morale.value)
        : 75,
      0,
      100
    );
    this.moraleBattleMod = Phaser.Math.Clamp(
      typeof ext.morale?.battleModifier === 'number' && Number.isFinite(ext.morale.battleModifier)
        ? Math.round(ext.morale.battleModifier)
        : 0,
      -20,
      20
    );
    this.moraleInvasionMod = Phaser.Math.Clamp(
      typeof ext.morale?.invasionDamageModifier === 'number' &&
        Number.isFinite(ext.morale.invasionDamageModifier)
        ? Math.round(ext.morale.invasionDamageModifier)
        : 0,
      -20,
      20
    );
    this.moraleStrikeWarned = ext.morale?.strikeWarningShown ?? false;
    this.researchPoints =
      typeof ext.techTree?.researchPoints === 'number' &&
      Number.isFinite(ext.techTree.researchPoints)
        ? Phaser.Math.Clamp(ext.techTree.researchPoints, 0, 99999)
        : 100;
    this.unlockedManageTechIds = ext.techTree?.unlockedIds ? [...ext.techTree.unlockedIds] : [];
    this.pricingMode = ext.goodsEconomy?.pricingMode ?? 'standard';
    this.publicSupport = Phaser.Math.Clamp(
      typeof ext.goodsEconomy?.publicSupport === 'number' &&
        Number.isFinite(ext.goodsEconomy.publicSupport)
        ? Math.round(ext.goodsEconomy.publicSupport)
        : 60,
      0,
      100
    );
    this.demandIndex = Phaser.Math.Clamp(
      typeof ext.goodsEconomy?.demandIndex === 'number' &&
        Number.isFinite(ext.goodsEconomy.demandIndex)
        ? ext.goodsEconomy.demandIndex
        : 1.0,
      0.5,
      1.6
    );
    this.marketEventLabel = ext.goodsEconomy?.marketEventLabel ?? '市況平穩';
    this.surfaceFacilityLevels = ext.goodsEconomy?.facilityLevels
      ? { ...createDefaultFacilityLevels(), ...ext.goodsEconomy.facilityLevels }
      : createDefaultFacilityLevels();
    this.dailyLedger = ext.goodsEconomy?.ledger ? [...ext.goodsEconomy.ledger] : [];
    this.weatherCitizenNews.hydrateFromSave(
      data.weatherCitizenNews,
      Math.floor(this.gameHours / 24) + 1,
      this.faction,
      this.facilitySystem.surface.map((s) => s.type),
      this.rng
    );
    this.weatherOverlay?.setWeather(this.weatherCitizenNews.currentWeather);

    if (ext.customHero !== undefined) {
      const cleaned = sanitizeCustomHeroConfig(ext.customHero);
      if (cleaned) {
        this.customHero = cleaned;
        saveCustomHeroToStorage(cleaned);
      }
    }
    if (ext.achievements !== undefined) {
      const incoming = sanitizeAchievementState(ext.achievements);
      for (const def of ACHIEVEMENT_DEFS) {
        if (incoming.unlocked[def.id] && !this.achievementState.unlocked[def.id]) {
          this.achievementState.unlocked[def.id] = incoming.unlocked[def.id];
        }
        this.achievementState.progress[def.id] = Math.max(
          this.achievementState.progress[def.id] ?? 0,
          incoming.progress[def.id] ?? 0
        );
      }
      saveAchievementsToStorage(this.achievementState);
    }
    this.syncCustomHeroToRoster();
    this.heroTechTreeState = sanitizeHeroTechTreeSaveState(
      (data as SaveDataV1WithLoadout).heroTechTree,
      this.missionId
    );
    if (data.replay) {
      this.gameMode =
        data.replay.gameMode === 'daily' || data.replay.gameMode === 'endless'
          ? data.replay.gameMode
          : 'campaign';
      this.mapSeedCode =
        normalizeSeedCode(data.replay.mapSeedCode ?? '') || generateRandomSeedCode();
      this.mapSeedNumeric =
        typeof data.replay.mapSeedNumeric === 'number' && data.replay.mapSeedNumeric > 0
          ? data.replay.mapSeedNumeric >>> 0
          : hashSeedString(this.mapSeedCode);
      if (this.gameMode === 'daily') {
        this.dailyChallenge = getDailyChallengeForDate(
          data.replay.dailyDateKey ?? getTodayDateKey()
        );
      }
      this.dailyCompletedThisRun = Boolean(data.replay.dailyCompleted);
      this.endlessScore = typeof data.replay.endlessScore === 'number' ? data.replay.endlessScore : 0;
      this.endlessBossesDefeated =
        typeof data.replay.endlessBossesDefeated === 'number'
          ? data.replay.endlessBossesDefeated
          : 0;
      this.endlessRunRecorded = Boolean(data.replay.endlessRunRecorded);
    } else {
      this.gameMode = 'campaign';
      this.dailyCompletedThisRun = false;
      this.endlessScore = 0;
      this.endlessBossesDefeated = 0;
      this.endlessRunRecorded = false;
    }
    this.dailyRecords = loadDailyRecords();
    this.endlessLeaderboard = loadEndlessLeaderboard();
    this.refreshHeroTechStats();
    const loadedTechCapBonus =
      this.getManageTechBonuses().staffCapBonus + this.playerHeroTechStats.staffCapBonus;
    this.staffHiringSystem.hydrateFromSave(
      data.staffHiring,
      this.roomSystem.rooms,
      loadedTechCapBonus
    );
    this.bondSystem.loadFromSaveState(data.bonds, this.faction);
    this.spySystem.hydrateFromSave(data.spy);
    this.lifeSystem.hydrateFromSave(data.life, this.faction, this.rng);
    this.economySystem.state.unpaidSalaryDays = this.staffHiringSystem.unpaidSalaryDays;
    this.syncPersonnelToEconomy();
    this.defeatPaused = Boolean(this.economySystem.state.bankrupt);
    this.applyPauseState(
      this.defeatPaused || this.speedMode === 'PAUSED' || this.bossIntroPaused
    );
    this.spawnAmbientStaff();
    this.spawnBaseMascot();
    this.rebuildSurfaceVisuals();

    this.lastMessage = `已成功讀取存檔（第 ${this.missionId} 關 Day ${Math.floor(this.gameHours / 24) + 1}，資金 ${this.economySystem.state.funds.toLocaleString()} 萬）。`;
    audioSystem.playSfx('click');
    this.emitHudState();
  }

  private readonly onHudRequest = (): void => this.emitHudState();
  private readonly onToolSelect = (tool: BaseToolMode): void => {
    this.cancelSurfaceMode(true);
    this.currentTool = tool;
    this.updateTrapPlacementPreview(this.lastHoverCoord);
    this.markBuildHintDirty();
    audioSystem.playSfx('click');
    this.emitHudState();
  };
  private readonly onSpeedSelect = (speed: GameSpeedMode): void => {
    if (this.defeatPaused || this.economySystem.state.bankrupt) return;
    if (speed !== 'PAUSED') {
      this.speedModeBeforePause = speed;
    }
    this.speedMode = speed;
    this.applyPauseState(speed === 'PAUSED' || this.bossIntroPaused);
    audioSystem.playSfx('click');
    this.emitHudState();
  };
  private togglePauseMode(): void {
    const nextSpeed: GameSpeedMode =
      this.speedMode === 'PAUSED' ? this.speedModeBeforePause : 'PAUSED';
    this.onSpeedSelect(nextSpeed);
  }
  private readonly onBossIntroEnd = (): void => {
    this.bossIntroPaused = false;
  };
  private readonly onSkipDay = (): void => {
    if (this.economySystem.state.bankrupt || this.inBattle) return;
    if (this.pendingDynamicEvent) {
      const defaultChoice = this.pendingDynamicEvent.choices[0];
      if (defaultChoice) {
        const evtTitle = this.pendingDynamicEvent.title;
        this.onResolveDynamicEvent({
          eventId: this.pendingDynamicEvent.id,
          choiceId: defaultChoice.id,
        });
        this.lastMessage = `⏩ 已先結算待處理事件【${evtTitle}】，繼續推進 +1 日。`;
      } else {
        this.pendingDynamicEvent = null;
      }
    }
    this.advanceSimulation(24);
    this.rebuildRoomVisuals();
    this.emitHudState();
  };
  private readonly onSelectDifficulty = (difficulty: DifficultyId): void => {
    if (!isDifficultyId(difficulty) || this.difficulty === difficulty) return;
    this.difficulty = difficulty;
    if (!this.isHellGiantCooldownActive()) {
      // 輕鬆／正常難度完全唔加巨機冷卻同維修費
      this.giantRepairCooldowns = {};
    }
    this.persistDifficulty(difficulty);
    const cfg = getDifficultyConfig(difficulty);
    audioSystem.playSfx('click');
    this.lastMessage = `⚙ 已切換難度為【${cfg.label}】：${cfg.description}`;
    this.game.events.emit('cutscene:show', {
      header: `■ DIFFICULTY // 難度：${cfg.label}`,
      lines: [`已切換至【${cfg.label}】模式 — ${cfg.description}`],
      durationMs: 2200,
    });
    this.emitHudState();
  };
  private getTotalSurfaceCount(): number {
    return (
      this.facilitySystem.surface.length +
      this.economySystem.state.farmCount +
      this.economySystem.state.farmQueue.length
    );
  }

  private cancelSurfaceMode(silent = false): void {
    const wasActive = this.pendingSurfaceBuildType !== null || this.surfaceDemolishMode;
    this.pendingSurfaceBuildType = null;
    this.surfaceDemolishMode = false;
    if (this.surfacePlacementOverlay) {
      this.surfacePlacementOverlay.removeAll(true);
      this.surfacePlacementOverlay.setVisible(false);
    }
    if (wasActive && !silent) {
      this.lastMessage = '已取消地上設施放置／拆除模式。';
      audioSystem.playSfx('click');
      this.emitHudState();
    }
  }

  private focusCameraOnSurfaceSlots(): void {
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const leftSlotStart = centerTx - 11;
    const focusX = this.mapOriginX + (leftSlotStart + MAX_SURFACE_FACILITIES * 0.5) * tw;
    const focusY = this.getSurfaceGroundY() - 36;
    this.focusCameraSmooth(focusX, focusY, undefined, 'none', 0);
  }

  private readonly onBuildFarm = (): void => {
    this.onBuildSurface('farm');
  };
  private readonly onCycleFood = (): void => {
    const res = this.economySystem.cycleFoodRecipe();
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onBuildSurface = (id: SurfaceFacilityId): void => {
    if (this.economySystem.state.bankrupt || this.enemyAISystem.state.missionCleared) return;
    const def = SURFACE_FACILITIES[id];
    if (this.missionId < def.minMission) {
      audioSystem.playSfx('alert');
      this.lastMessage = `【${def.name}】需於第 ${def.minMission} 關起先會解鎖！`;
      this.emitHudState();
      return;
    }
    if (this.getTotalSurfaceCount() >= MAX_SURFACE_FACILITIES) {
      audioSystem.playSfx('alert');
      this.lastMessage = `地上偽裝設施已達上限（${MAX_SURFACE_FACILITIES} 座）。`;
      this.emitHudState();
      return;
    }
    const cost = id === 'farm' ? ECONOMY_LIMITS.FARM_COST : def.cost;
    if (this.economySystem.state.funds < cost) {
      audioSystem.playSfx('alert');
      this.lastMessage = `資金不足：建造【${def.name}】需要 ${cost.toLocaleString()} 萬元。`;
      this.emitHudState();
      return;
    }

    // 進入互動放置模式：未點地面空位前唔扣費，ESC 或右鍵可取消
    this.pendingSurfaceBuildType = id;
    this.surfaceDemolishMode = false;
    const allowedZone = getSurfaceFacilityAllowedZone(id);
    this.lastMessage = `📍 放置模式：請點擊地面高亮空位建造【${def.name}】（${getSurfaceZoneLabel(allowedZone)}，ESC／右鍵取消）`;
    audioSystem.playSfx('click');
    this.focusCameraOnSurfaceSlots();
    this.refreshSurfacePlacementOverlay();
    this.emitHudState();
  };
  private readonly onDemolishSurface = (): void => {
    if (this.getTotalSurfaceCount() <= 0) {
      audioSystem.playSfx('alert');
      this.lastMessage = '目前沒有地上偽裝設施可以拆除。';
      this.emitHudState();
      return;
    }
    this.pendingSurfaceBuildType = null;
    this.surfaceDemolishMode = true;
    this.lastMessage = '🗑 拆除模式：請點擊地面上要拆除嘅指定設施（ESC／右鍵取消）。';
    audioSystem.playSfx('click');
    this.focusCameraOnSurfaceSlots();
    this.refreshSurfacePlacementOverlay();
    this.emitHudState();
  };
  private readonly onBuildTurret = (id: TurretId): void => {
    if (this.gameMode === 'daily' && this.dailyChallenge.forbidTurrets) {
      audioSystem.playSfx('alert');
      this.lastMessage = '🚫 每日挑戰詞綴【禁用砲台】生效中：無法建造地面防禦砲台！';
      this.emitHudState();
      return;
    }
    const res = this.facilitySystem.buildTurret(id, this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
      audioSystem.playSfx('build');
      this.recordAchievementProgress('turret_fortress_3', this.facilitySystem.turrets.length, 'max');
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
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
      audioSystem.playSfx('build');
      this.recordAchievementProgress('giant_collector_2', this.giantWeaponSystem.units.length, 'max');
      this.rebuildRoomVisuals();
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
      this.moraleInvasionMod = Math.max(-20, this.moraleInvasionMod - 12);
      this.adjustMorale(-10);
      this.rebuildRoomVisuals();
      this.game.events.emit('cutscene:show', '💥 敵方鑽地彈直擊格納庫！全毀！士氣重挫！');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onStartResearch = (projectId: string): void => {
    const res = this.researchSystem.startResearch(
      projectId,
      this.personnelSystem.getDoctorCapacity() + this.playerHeroTechStats.doctorCapBonus,
      this.roomSystem.rooms,
      this.economySystem.state.funds
    );
    if (res.ok && res.fundsDelta) {
      this.economySystem.addFunds(res.fundsDelta);
      this.applyHeroTechCostRebate(res.fundsDelta);
      audioSystem.playSfx('click');
    }
    this.lastMessage = res.message;
    if (res.ok) {
      this.completeOnboardingStep('research');
    }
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
      this.applyHeroTechCostRebate(res.fundsDelta);
      audioSystem.playSfx('click');
    }
    this.lastMessage = res.message;
    if (res.ok) {
      this.completeOnboardingStep('factory');
    }
    this.emitHudState();
  };
  private readonly onAssignSecurity = (): void => {
    const res = this.personnelSystem.assignHeroesToSecurity(this.roomSystem.rooms);
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onRestStaff = (): void => {
    const res = this.personnelSystem.restAndBoostMorale();
    this.lifeSystem.adjustAllFatigue(-20);
    this.adjustMorale(8);
    audioSystem.playSfx('click');
    this.lastMessage = `${res.message}（人員士氣 +8，訓練疲勞 -20%，現為 ${this.moraleValue}）`;
    this.emitHudState();
  };
  private readonly onHireStaff = (role: HiringRoleId): void => {
    if (!(role in HIRING_ROLE_DEFS)) return;
    const techCapBonus =
      this.getManageTechBonuses().staffCapBonus + this.playerHeroTechStats.staffCapBonus;
    const res = this.staffHiringSystem.hire(
      role,
      this.roomSystem.rooms,
      this.economySystem.state.funds,
      this.economySystem.state.bankrupt,
      techCapBonus
    );
    if (res.ok) {
      this.economySystem.spendFunds(res.cost);
      this.applyHeroTechCostRebate(-res.cost);
      this.syncPersonnelToEconomy();
      this.syncAmbientStaffPopulation();
      this.recordAchievementProgress('staff_recruiter_5', 1, 'add');
      audioSystem.playSfx('build');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  // ==================== 批21 四合一生活系統事件與吉祥物 ====================

  private readonly onLifeTrain = (payload: { unitId: string; courseId: TrainingCourseId }): void => {
    if (!payload || typeof payload.unitId !== 'string') return;
    const res = this.lifeSystem.startTraining(
      payload.unitId,
      payload.courseId,
      this.personnelSystem.roster,
      this.economySystem.state.funds,
      this.economySystem.state.bankrupt
    );
    if (res.ok) {
      this.economySystem.spendFunds(res.cost);
      this.applyHeroTechCostRebate(-res.cost);
      audioSystem.playSfx('build');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  private readonly onLifeMascotInteract = (): void => {
    this.handleMascotInteract();
  };

  private readonly onLifeRecruitRefresh = (): void => {
    const res = this.lifeSystem.manualRefreshPool(
      this.faction,
      this.economySystem.state.funds,
      this.economySystem.state.bankrupt,
      this.rng
    );
    if (res.ok) {
      this.economySystem.spendFunds(res.cost);
      audioSystem.playSfx('click');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  private readonly onLifeRecruitHire = (candidateId: string): void => {
    const cand = this.lifeSystem.recruitPool.find((c) => c.id === candidateId);
    if (!cand) {
      this.lastMessage = '該招募候選人已過期，請刷新招募池。';
      this.emitHudState();
      return;
    }
    if (cand.hired) {
      this.lastMessage = `【${cand.name}】已經完成聘用。`;
      this.emitHudState();
      return;
    }
    if (this.economySystem.state.bankrupt) {
      this.lastMessage = '基地已破產，無法招募新人才。';
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    if (this.economySystem.state.funds < cand.hireCost) {
      this.lastMessage = `資金不足：招募【${cand.name}】需要 ${cand.hireCost.toLocaleString()} 萬元。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    const rarityLabel = RECRUIT_RARITIES[cand.rarity].label;
    if (cand.kind === 'staff' && cand.staffRole) {
      const cap = this.getStaffCap();
      if (this.staffHiringSystem.getTotalHired() >= cap) {
        this.lastMessage = `職員人手已達上限（${cap} 人），請先擴建地下設施再招募！`;
        audioSystem.playSfx('alert');
        this.emitHudState();
        return;
      }
      this.economySystem.spendFunds(cand.hireCost);
      this.staffHiringSystem.counts[cand.staffRole] += 1;
      const bonusRp = cand.staffBonusRp ?? 15;
      this.researchPoints = Math.min(99999, this.researchPoints + bonusRp);
      cand.hired = true;
      this.syncPersonnelToEconomy();
      this.syncAmbientStaffPopulation();
      audioSystem.playSfx('build');
      this.lastMessage = `📋 成功招募 [${cand.rarity} ${rarityLabel}]【${cand.name}】（-${cand.hireCost.toLocaleString()} 萬，研究點 +${bonusRp}）！`;
    } else if (cand.kind === 'doctor') {
      this.economySystem.spendFunds(cand.hireCost);
      this.personnelSystem.roster.push({
        id: cand.id,
        name: cand.name,
        category: 'doctor',
        size: 'small',
        flying: false,
        element: 'none',
        speed: 'slow',
        level: 15 + (cand.doctorWeight ?? 1) * 5,
        hp: 65,
        maxHp: 65,
        atk: 6,
        def: 6,
        special: 0,
        hireCost: cand.hireCost,
        personality: this.faction === 'evil' ? 'bad' : 'good',
        doctorWeight: cand.doctorWeight ?? 1,
        rebellion: 8,
        assignedRoomId: null,
        inSquad: false,
        active: true,
        transformed: false,
      });
      cand.hired = true;
      this.syncPersonnelToEconomy();
      audioSystem.playSfx('build');
      this.lastMessage = `📋 成功招募 [${cand.rarity} ${rarityLabel}]【${cand.name}】（研究力 +${cand.doctorWeight ?? 1}，-${cand.hireCost.toLocaleString()} 萬）！`;
    } else {
      this.economySystem.spendFunds(cand.hireCost);
      const maxHp = cand.maxHp ?? 140;
      this.personnelSystem.roster.push({
        id: cand.id,
        name: cand.name,
        category: 'hero',
        size: 'small',
        flying: false,
        element: cand.element ?? 'none',
        speed: 'normal',
        level: cand.level ?? 10,
        hp: maxHp,
        maxHp,
        atk: cand.atk ?? 34,
        def: cand.def ?? 22,
        special: cand.special ?? 50,
        hireCost: cand.hireCost,
        personality: this.faction === 'evil' ? 'bad' : 'good',
        doctorWeight: 0,
        rebellion: 0,
        assignedRoomId: null,
        inSquad: true,
        active: true,
        transformed: false,
      });
      cand.hired = true;
      this.syncPersonnelToEconomy();
      audioSystem.playSfx('special');
      this.lastMessage = `📋 新戰力報到！招募 [${cand.rarity} ${rarityLabel}]【${cand.name}】（攻${cand.atk ?? 34}/防${cand.def ?? 22}/血${maxHp}，-${cand.hireCost.toLocaleString()} 萬）！`;
    }
    this.emitHudState();
  };

  private readonly onLifeUpgradeOnsen = (): void => {
    const res = this.lifeSystem.upgradeOnsenEnhance(
      this.economySystem.state.funds,
      this.economySystem.state.bankrupt
    );
    if (res.ok) {
      this.economySystem.spendFunds(res.cost);
      this.applyHeroTechCostRebate(-res.cost);
      this.surfaceFacilityLevels.onsen = Math.max(
        this.surfaceFacilityLevels.onsen ?? 1,
        res.newLevel
      );
      audioSystem.playSfx('build');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  private ensureMascotTexture(key: string, isEvil: boolean): void {
    if (this.textures.exists(key)) return;
    const g = this.make.graphics({ x: 0, y: 0 });
    // 程序繪製基地吉祥物（正義：阿柴隊長／邪惡：暗影喵，唔使用外部生成圖）
    const bodyColor = isEvil ? 0x5b3a82 : 0xe89b3c;
    const bellyColor = isEvil ? 0xc4b5fd : 0xfff3d6;
    const scarfColor = isEvil ? 0xe11d48 : 0xef4444;
    const accentColor = isEvil ? 0x38bdf8 : 0xfacc15;

    // 雙耳
    g.fillStyle(bodyColor, 1);
    g.fillTriangle(7, 13, 11, 3, 15, 11);
    g.fillTriangle(25, 13, 21, 3, 17, 11);
    g.fillStyle(bellyColor, 1);
    g.fillTriangle(9, 11, 11, 6, 13, 11);
    g.fillTriangle(23, 11, 21, 6, 19, 11);

    // 頭部與身體
    g.fillStyle(bodyColor, 1);
    g.fillRoundedRect(7, 9, 18, 14, 6);
    g.fillRoundedRect(9, 20, 14, 9, 4);
    g.fillStyle(bellyColor, 1);
    g.fillRoundedRect(10, 14, 12, 8, 4);
    g.fillRoundedRect(12, 22, 8, 6, 3);

    // 英雄頸巾／披風
    g.fillStyle(scarfColor, 1);
    g.fillRect(8, 20, 16, 3);
    g.fillRect(21, 21, 5, 4);

    // 眼與護目鏡點綴
    g.fillStyle(isEvil ? accentColor : 0x1e293b, 1);
    g.fillCircle(12, 14, 1.8);
    g.fillCircle(20, 14, 1.8);
    g.fillStyle(0x1e293b, 1);
    g.fillCircle(16, 17, 1.4);

    // 額頭徽章
    g.fillStyle(accentColor, 1);
    g.fillCircle(16, 10, 2);

    // 小腳
    g.fillStyle(bodyColor, 1);
    g.fillRect(10, 28, 4, 3);
    g.fillRect(18, 28, 4, 3);

    g.generateTexture(key, 32, 32);
    g.destroy();
  }

  private getMascotFloorY(floorTy: number): number {
    if (floorTy < 0) {
      return this.getSurfaceGroundY();
    }
    const floorPos = crossTileToWorld(0, floorTy, this.mapOriginX, this.mapOriginY);
    return floorPos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 4;
  }

  private isMascotStandableTile(tx: number, floorTy: number): boolean {
    if (floorTy < 0) {
      const centerTx = Math.floor(this.mapSystem.width / 2);
      return tx >= Math.max(2, centerTx - 8) && tx <= Math.min(this.mapSystem.width - 3, centerTx + 8);
    }
    if (floorTy < 1 || !this.mapSystem.canWalkOn(tx, floorTy)) return false;
    const tile = this.mapSystem.getTile(tx, floorTy);
    if (!tile || tile.structure === 'elevator') return false;
    const room = this.roomSystem.getRoomAt(tx, floorTy);
    return Boolean(
      room &&
        room.status !== 'constructing' &&
        room.ty + room.height - 1 === floorTy
    );
  }

  private findMascotRoomSpot(room: RoomInstance): { tx: number; ty: number } | null {
    if (room.status === 'constructing') return null;
    const floorTy = room.ty + room.height - 1;
    const midTx = room.tx + Math.floor(room.width / 2);
    if (this.isMascotStandableTile(midTx, floorTy)) {
      return { tx: midTx, ty: floorTy };
    }
    for (let dx = 0; dx < room.width; dx += 1) {
      const candTx = room.tx + dx;
      if (this.isMascotStandableTile(candTx, floorTy)) {
        return { tx: candTx, ty: floorTy };
      }
    }
    return null;
  }

  private spawnBaseMascot(): void {
    this.mascotSprite?.destroy();
    this.mascotShadow?.destroy();
    this.mascotNameLabel?.destroy();
    this.mascotBubble?.destroy();
    this.mascotSprite = null;
    this.mascotShadow = null;
    this.mascotNameLabel = null;
    this.mascotBubble = null;

    const isEvil = this.faction === 'evil';
    const texKey = isEvil ? 'base-mascot-evil' : 'base-mascot-justice';
    this.ensureMascotTexture(texKey, isEvil);

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const centerTx = Math.floor(GAME_CONSTANTS.MAP_WIDTH / 2);
    const cmdRoom = this.roomSystem.rooms.find(
      (r) => r.type === 'command' && r.status !== 'constructing'
    );
    const anyRoom =
      cmdRoom ?? this.roomSystem.rooms.find((r) => r.status !== 'constructing') ?? null;
    const roomSpot = anyRoom ? this.findMascotRoomSpot(anyRoom) : null;

    let spawnX: number;
    if (roomSpot) {
      this.mascotFloorTy = roomSpot.ty;
      const pos = crossTileToWorld(roomSpot.tx, roomSpot.ty, this.mapOriginX, this.mapOriginY);
      spawnX = pos.x;
    } else {
      // 未建造房間時企喺地面入口左側草地著地，絕不企電梯井半空
      this.mascotFloorTy = -1;
      spawnX = this.mapOriginX + Math.max(2, centerTx - 2) * tw + tw * 0.5;
    }

    this.mascotDir = 1;
    this.mascotWalkPhase = 0;
    this.mascotHopTimerMs = 9000;

    const floorY = this.getMascotFloorY(this.mascotFloorTy);

    this.mascotShadow = this.add
      .image(spawnX, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(0.75)
      .setDepth(4255);

    this.mascotSprite = this.add
      .image(spawnX, floorY + 1, texKey)
      .setOrigin(0.5, 1)
      .setDisplaySize(28, 28)
      .setDepth(4260)
      .setInteractive({ useHandCursor: true });

    this.mascotSprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.handleMascotInteract();
    });

    this.mascotNameLabel = this.add
      .text(spawnX, floorY - 30, `🐾 ${this.lifeSystem.mascot.name}`, {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '10px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: '#0b1020cc',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 1)
      .setDepth(4262);
  }

  private handleMascotInteract(): void {
    const res = this.lifeSystem.interactWithMascot(this.faction, this.rng);
    if (res.ok && res.moraleDelta > 0) {
      this.adjustMorale(res.moraleDelta);
      audioSystem.playSfx('build');
    } else {
      audioSystem.playSfx('click');
    }

    if (this.mascotSprite && this.mascotSprite.active) {
      const mx = this.mascotSprite.x;
      const my = this.mascotSprite.y;
      const tx = Math.floor((mx - this.mapOriginX) / GAME_CONSTANTS.CROSS_TILE_WIDTH);
      if (this.mascotFloorTy >= 0) {
        this.spawnPixelBurst(tx, this.mascotFloorTy, 'fx-gold', 7);
      }

      this.mascotBubble?.destroy();
      this.mascotBubble = this.add
        .text(mx, my - 46, res.quote, {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
          fontSize: '11px',
          color: PALETTE.VOID_BLACK,
          backgroundColor: '#ffe066ee',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5, 1)
        .setDepth(4270);
      this.mascotBubbleTimerMs = 2600;
    }

    this.lastMessage = res.message;
    this.emitHudState();
  }

  private updateBaseMascot(deltaMs: number): void {
    if (!this.mascotSprite || !this.mascotSprite.active) return;

    const dtSec = Math.min(0.1, deltaMs / 1000);
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const currTx = Math.floor((this.mascotSprite.x - this.mapOriginX) / tw);

    // 若所在房間已拆除或落入電梯井，立即安全重置至地面著地
    if (!this.isMascotStandableTile(currTx, this.mascotFloorTy)) {
      const centerTx = Math.floor(this.mapSystem.width / 2);
      this.mascotFloorTy = -1;
      this.mascotSprite.x = this.mapOriginX + Math.max(2, centerTx - 2) * tw + tw * 0.5;
    }

    const speedPx = 34;
    const nextX = this.mascotSprite.x + this.mascotDir * speedPx * dtSec;
    const probeX = nextX + this.mascotDir * 12;
    const nextTx = Math.floor((probeX - this.mapOriginX) / tw);

    if (this.isMascotStandableTile(nextTx, this.mascotFloorTy)) {
      this.mascotSprite.x = nextX;
    } else {
      this.mascotDir *= -1;
    }

    // 嚴格貼地步行（遵循 docs/ANIMATION-RULES.md：offsetY 恆為 0，只用水平步伐傾角）
    const floorY = this.getMascotFloorY(this.mascotFloorTy);
    this.mascotWalkPhase += dtSec * 8;
    this.mascotSprite.y = floorY + 1;
    this.mascotSprite.setFlipX(this.mascotDir < 0);
    this.mascotSprite.setAngle(Math.sin(this.mascotWalkPhase) * 4);

    if (this.mascotShadow) {
      this.mascotShadow.setPosition(this.mascotSprite.x, floorY + 1);
    }
    if (this.mascotNameLabel) {
      this.mascotNameLabel.setPosition(this.mascotSprite.x, floorY - 30);
    }
    if (this.mascotBubble) {
      this.mascotBubble.setPosition(this.mascotSprite.x, floorY - 45);
      this.mascotBubbleTimerMs -= deltaMs;
      if (this.mascotBubbleTimerMs <= 0) {
        this.mascotBubble.destroy();
        this.mascotBubble = null;
      }
    }

    // 定期於地面與已完工房間地板之間巡遊（絕不傳送至電梯井或空洞）
    this.mascotHopTimerMs -= deltaMs;
    if (this.mascotHopTimerMs <= 0) {
      this.mascotHopTimerMs = 11000 + this.rng() * 5000;
      const centerTx = Math.floor(this.mapSystem.width / 2);
      const destinations: Array<{ floorTy: number; x: number }> = [
        {
          floorTy: -1,
          x: this.mapOriginX + Math.max(2, centerTx - 2) * tw + tw * 0.5,
        },
      ];
      for (let i = 0; i < this.roomSystem.rooms.length; i += 1) {
        const spot = this.findMascotRoomSpot(this.roomSystem.rooms[i]!);
        if (spot) {
          const p = crossTileToWorld(spot.tx, spot.ty, this.mapOriginX, this.mapOriginY);
          destinations.push({ floorTy: spot.ty, x: p.x });
        }
      }
      if (destinations.length > 1) {
        const picked = destinations[Math.floor(this.rng() * destinations.length)];
        if (picked && picked.floorTy !== this.mascotFloorTy) {
          this.mascotFloorTy = picked.floorTy;
          this.mascotSprite.x = picked.x;
        }
      }
    }
  }
  private readonly onMoraleBonus = (): void => {
    const cost = 500;
    if (!this.economySystem.spendFunds(cost)) {
      this.lastMessage = `資金不足：發放全體激勵獎金需要 ${cost} 萬元。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    this.applyHeroTechCostRebate(-cost);
    this.adjustMorale(15);
    this.personnelSystem.adjustAllRebellion(-8);
    audioSystem.playSfx('victory');
    this.lastMessage = `🎉 已發放基地特別獎金（-${cost} 萬）：全體士氣 +15（現為 ${this.moraleValue}），反逆度 -8%！`;
    this.emitHudState();
  };
  private readonly onUnlockManageTech = (nodeId: string): void => {
    const node = getManageTechNodeById(nodeId);
    if (!node) {
      this.lastMessage = '找不到該科技樹節點。';
      this.emitHudState();
      return;
    }
    const unlockedSet = new Set(this.unlockedManageTechIds);
    const status = getManageTechNodeStatus(node, unlockedSet);
    if (status === 'done') {
      this.lastMessage = `科技【${node.name}】已經解鎖。`;
      this.emitHudState();
      return;
    }
    if (status === 'locked') {
      const missingNames = node.prerequisites
        .filter((pid) => !unlockedSet.has(pid))
        .map((pid) => getManageTechNodeById(pid)?.name ?? pid)
        .join('、');
      this.lastMessage = `前置科技未解鎖：需先完成【${missingNames}】！`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    if (this.researchPoints < node.rpCost) {
      this.lastMessage = `研究點不足：解鎖【${node.name}】需要 ${node.rpCost} RP（目前 ${Math.floor(this.researchPoints)} RP，請確保研究室通電運作）。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    if (this.economySystem.state.funds < node.fundsCost) {
      this.lastMessage = `資金不足：解鎖【${node.name}】需要 ${node.fundsCost.toLocaleString()} 萬元。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    this.researchPoints -= node.rpCost;
    this.economySystem.spendFunds(node.fundsCost);
    this.applyHeroTechCostRebate(-node.fundsCost);
    this.unlockedManageTechIds.push(node.id);
    this.recordAchievementProgress(
      'tech_pioneer_5',
      this.unlockedManageTechIds.length + this.heroTechTreeState.playerAllocated.length,
      'max'
    );

    const fx = node.effects;
    if (fx.heroAtkBonus || fx.heroDefBonus || fx.heroSpecialBonus) {
      this.personnelSystem.applyResearchBuff(
        fx.heroAtkBonus ?? 0,
        fx.heroDefBonus ?? 0,
        fx.heroSpecialBonus ?? 0
      );
    }
    if (fx.heroHpBonus) {
      for (const u of this.personnelSystem.roster) {
        if (!u.active || u.category !== 'hero') continue;
        u.maxHp = Math.min(999, u.maxHp + fx.heroHpBonus);
        u.hp = Math.min(u.maxHp, u.hp + fx.heroHpBonus);
      }
    }
    if (fx.moraleDailyBonus) {
      this.adjustMorale(fx.moraleDailyBonus);
    }

    audioSystem.playSfx('victory');
    this.lastMessage = `🔬 科技樹解鎖：【${node.name}】— ${node.description}`;
    this.game.events.emit('cutscene:show', `🔬 科技突破！【${node.name}】已投入實戰應用！`);
    this.emitHudState();
  };

  private refreshLiveEquipmentStats(): void {
    if (!this.liveBattleActive) return;
    if (this.liveHeroMech && !this.liveHeroMech.launching && this.liveHeroMech.sprite.active) {
      const m = this.liveHeroMech;
      const loadout = getGiantMechLoadout(m.loadoutId);
      const giantEq = getEquippedModifiers(this.equipmentState, 'giant');
      const hpRatio = m.maxHp > 0 ? Phaser.Math.Clamp(m.hp / m.maxHp, 0.1, 1) : 1;
      const fusionHpBonus = m.isFusedSentai
        ? SENTAI_FUSION_CONFIG[this.faction].hpBonusMultiplier - 1
        : 0;
      const fusionAtkBonus = m.isFusedSentai
        ? SENTAI_FUSION_CONFIG[this.faction].atkBonusMultiplier - 1
        : 0;
      const totalHpMult = Math.max(
        0.5,
        Math.min(
          MAX_TOTAL_HP_MULT,
          1 + (loadout.hpMultiplier - 1) + fusionHpBonus + this.playerHeroTechStats.maxHpPct + giantEq.hpPct
        )
      );
      const totalAtkMult = Math.max(
        0.5,
        Math.min(
          MAX_TOTAL_ATK_MULT,
          1 +
            (loadout.atkMultiplier - 1) +
            fusionAtkBonus +
            this.playerHeroTechStats.atkPct +
            this.playerHeroTechStats.turretDamagePct * 0.3 +
            giantEq.atkPct
        )
      );
      m.maxHp = Math.max(40, Math.round(m.baseMaxHp * totalHpMult));
      m.hp = Math.max(1, Math.min(m.maxHp, Math.round(m.maxHp * hpRatio)));
      m.maxShield = Math.round(m.maxHp * this.playerHeroTechStats.shieldPct);
      m.shield = Math.min(m.shield, m.maxShield);
      m.atk = Math.max(10, Math.round(m.baseAtk * totalAtkMult) + this.playerHeroTechStats.atkFlat);
      m.speedPx = Math.max(14, Math.round(loadout.speedPx * Math.max(0.5, 1 + giantEq.moveSpeedPct)));
      m.rangePx = Math.max(
        90,
        Math.round(
          loadout.rangePx *
            (1 + this.playerHeroTechStats.turretRangePct * 0.35) *
            Math.max(0.6, 1 + giantEq.rangePct)
        )
      );
    }
  }

  private readonly onUnlockEquipment = (itemId: string): void => {
    const item = getEquipmentById(itemId);
    if (!item) {
      this.lastMessage = '搵唔到呢件裝備模組。';
      this.emitHudState();
      return;
    }
    if (this.equipmentState.unlockedIds.includes(item.id)) {
      this.onEquipEquipment(item.id);
      return;
    }
    if (!isEquipmentPrereqMet(item, this.unlockedManageTechIds)) {
      const prereqName = getEquipmentPrereqName(item) ?? item.prereqTechId ?? '前置科技';
      this.lastMessage = `未達前置條件：需先喺科技樹解鎖【${prereqName}】先可以研發【${item.name}】！`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    if (this.researchPoints < item.rpCost) {
      this.lastMessage = `研究點不足：研發【${item.name}】需要 ${item.rpCost} RP（目前 ${Math.floor(this.researchPoints)} RP）。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    if (this.economySystem.state.funds < item.fundsCost) {
      this.lastMessage = `資金不足：研發【${item.name}】需要 ${item.fundsCost.toLocaleString()} 萬元。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    this.researchPoints -= item.rpCost;
    this.economySystem.spendFunds(item.fundsCost);
    this.applyHeroTechCostRebate(-item.fundsCost);
    this.equipmentState.unlockedIds.push(item.id);
    this.equipmentState.equipped[item.category] = item.id;
    this.refreshLiveEquipmentStats();
    audioSystem.playSfx('victory');
    this.lastMessage = `⚙ 已研發並裝備【${item.name}】（-${item.fundsCost.toLocaleString()} 萬 / -${item.rpCost} RP）！`;
    this.emitHudState();
  };

  private readonly onEquipEquipment = (itemId: string): void => {
    const item = getEquipmentById(itemId);
    if (!item) return;
    if (!this.equipmentState.unlockedIds.includes(item.id)) {
      this.onUnlockEquipment(item.id);
      return;
    }
    if (this.equipmentState.equipped[item.category] === item.id) {
      this.lastMessage = `【${item.name}】已經裝備緊。`;
      this.emitHudState();
      return;
    }
    this.equipmentState.equipped[item.category] = item.id;
    this.refreshLiveEquipmentStats();
    audioSystem.playSfx('build');
    this.lastMessage = `⚙ 已換上裝備【${item.name}】（${item.roleTag}），戰鬥即時生效！`;
    this.emitHudState();
  };

  private readonly onUnequipEquipment = (category: EquipmentCategory): void => {
    const currentId = this.equipmentState.equipped[category];
    if (!currentId) {
      this.lastMessage = '該分類目前冇裝備任何模組。';
      this.emitHudState();
      return;
    }
    const prev = getEquipmentById(currentId);
    this.equipmentState.equipped[category] = null;
    this.refreshLiveEquipmentStats();
    audioSystem.playSfx('click');
    this.lastMessage = `⚙ 已卸下【${prev?.name ?? currentId}】，回復預設數值。`;
    this.emitHudState();
  };
  private readonly onSetPricing = (mode: PricingMode): void => {
    const policy = PRICING_POLICIES[mode];
    if (!policy) return;
    this.pricingMode = mode;
    audioSystem.playSfx('click');
    this.lastMessage = `💰 地上商舖定價調整為【${policy.name}】：${policy.description}`;
    this.emitHudState();
  };
  private readonly onUpgradeSurfaceFacility = (facilityId: SurfaceFacilityId): void => {
    const currentLvl = this.surfaceFacilityLevels[facilityId] ?? 1;
    const def = SURFACE_FACILITIES[facilityId];
    if (currentLvl >= MAX_SURFACE_FACILITY_LEVEL) {
      this.lastMessage = `【${def.name}】已經達到最高等級 Lv${MAX_SURFACE_FACILITY_LEVEL}！`;
      this.emitHudState();
      return;
    }
    const ownedCount =
      facilityId === 'farm'
        ? this.economySystem.state.farmCount
        : this.facilitySystem.surface.filter((s) => s.type === facilityId).length;
    if (ownedCount <= 0) {
      this.lastMessage = `請先於地上建造至少一座【${def.name}】先可以升級！`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    const cost = getSurfaceUpgradeCost(currentLvl);
    if (!this.economySystem.spendFunds(cost)) {
      this.lastMessage = `資金不足：升級【${def.name}】至 Lv${currentLvl + 1} 需要 ${cost.toLocaleString()} 萬元。`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }
    this.applyHeroTechCostRebate(-cost);
    this.surfaceFacilityLevels[facilityId] = currentLvl + 1;
    if (facilityId === 'onsen') {
      this.lifeSystem.onsenEnhanceLevel = Math.max(
        this.lifeSystem.onsenEnhanceLevel,
        this.surfaceFacilityLevels.onsen
      );
    }
    audioSystem.playSfx('build');
    this.lastMessage = `🏢 【${def.name}】升級至 Lv${currentLvl + 1}（-${cost.toLocaleString()} 萬，收益與帶貨量 +35%）！`;
    this.emitHudState();
  };
  private readonly onTransformUnits = (): void => {
    const res = this.personnelSystem.triggerTransformations();
    if (res.ok) {
      audioSystem.playSfx('special');
      this.spawnPixelBurst(this.unitTile.tx, this.unitTile.ty, 'fx-gold', 10);
      const unitPos = crossTileToWorld(
        this.unitTile.tx,
        this.unitTile.ty,
        this.mapOriginX,
        this.mapOriginY
      );
      this.triggerSpecialCloseup(
        unitPos.x,
        unitPos.y,
        this.faction === 'evil' ? '惡方怪人部隊' : '正義英雄部隊',
        this.faction === 'evil' ? '怪人再改造！' : '英雄變身進化！',
        this.faction === 'evil' ? PALETTE_HEX.ROYAL_PURPLE : PALETTE_HEX.GOLD_BRIGHT,
        1150
      );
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
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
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
  private readonly onSpyTrain = (): void => {
    if (this.economySystem.state.bankrupt) return;
    const res = this.spySystem.upgradeTraining(this.economySystem.state.funds);
    if (res.ok) {
      this.economySystem.spendFunds(res.cost);
      audioSystem.playSfx('victory');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onSpyDispatch = (payload: {
    missionType: SpyMissionType;
    fundingTier: SpyFundingTier;
  }): void => {
    if (this.economySystem.state.bankrupt || !payload) return;
    const turretPower = this.facilitySystem.getTotalTurretPower() + this.sabotageBonus;
    const res = this.spySystem.dispatchMission({
      missionType: payload.missionType,
      fundingTier: payload.fundingTier,
      availableFunds: this.economySystem.state.funds,
      gameHours: this.gameHours,
      turretPower,
      wavesCleared: this.wavesCleared,
      enemyAI: this.enemyAISystem,
      rng: this.rng,
    });
    if (!res.ok) {
      audioSystem.playSfx('alert');
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (res.costPaid > 0) {
      this.economySystem.spendFunds(res.costPaid);
    }
    if (res.nextWaveHpMult) {
      this.nextWaveHpMult = Phaser.Math.Clamp(
        this.nextWaveHpMult * res.nextWaveHpMult,
        0.65,
        1.5
      );
    }
    if (res.nextWaveAtkMult) {
      this.nextWaveAtkMult = Phaser.Math.Clamp(
        this.nextWaveAtkMult * res.nextWaveAtkMult,
        0.7,
        1.45
      );
    }
    if (res.sabotageBonusDelta) {
      this.sabotageBonus = Math.max(0, this.sabotageBonus + res.sabotageBonusDelta);
    }
    if (res.rebellionDelta) {
      this.personnelSystem.adjustAllRebellion(res.rebellionDelta);
    }

    if (res.succeeded) {
      audioSystem.playSfx('treasure');
    } else if (res.captured) {
      audioSystem.playSfx('alarm');
      this.triggerRedVignettePulse('normal');
    } else {
      audioSystem.playSfx('alert');
    }

    if (res.cutsceneHeader && res.cutsceneLines) {
      this.game.events.emit('cutscene:show', {
        header: res.cutsceneHeader,
        lines: res.cutsceneLines,
        durationMs: 3200,
      });
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onSwitchFaction = (faction: FactionId): void => {
    this.scene.restart({ faction, missionId: 1, difficulty: this.difficulty });
  };
  private readonly onSelectMission = (missionId: number): void => {
    this.scene.restart({ faction: this.faction, missionId, difficulty: this.difficulty });
  };
  private loadSavedDeploySelection(faction: FactionId): DeploySelection | null {
    const regMap = this.registry.get('deploySelection') as
      | Partial<Record<FactionId, DeploySelection>>
      | undefined;
    const fromReg = regMap?.[faction];
    if (fromReg && Array.isArray(fromReg.giantIds) && Array.isArray(fromReg.heroIds)) {
      return {
        giantIds: [...fromReg.giantIds],
        heroIds: [...fromReg.heroIds],
        includeSentaiGroup: Boolean(fromReg.includeSentaiGroup),
        includeSupportJet: Boolean(fromReg.includeSupportJet),
      };
    }
    try {
      const raw = window.localStorage.getItem(DEPLOY_SELECTION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<Record<FactionId, Partial<DeploySelection>>>;
      const entry = parsed?.[faction];
      if (!entry || !Array.isArray(entry.giantIds) || !Array.isArray(entry.heroIds)) {
        return null;
      }
      return {
        giantIds: entry.giantIds.filter((id): id is string => typeof id === 'string'),
        heroIds: entry.heroIds.filter((id): id is string => typeof id === 'string'),
        includeSentaiGroup: Boolean(entry.includeSentaiGroup),
        includeSupportJet: Boolean(entry.includeSupportJet),
      };
    } catch {
      return null;
    }
  }

  private saveDeploySelection(faction: FactionId, selection: DeploySelection): void {
    const clean: DeploySelection = {
      giantIds: [...selection.giantIds],
      heroIds: [...selection.heroIds],
      includeSentaiGroup: Boolean(selection.includeSentaiGroup),
      includeSupportJet: Boolean(selection.includeSupportJet),
    };
    const prevReg =
      (this.registry.get('deploySelection') as Partial<Record<FactionId, DeploySelection>> | undefined) ??
      {};
    this.registry.set('deploySelection', { ...prevReg, [faction]: clean });
    try {
      const raw = window.localStorage.getItem(DEPLOY_SELECTION_STORAGE_KEY);
      const parsed: Partial<Record<FactionId, DeploySelection>> = raw ? JSON.parse(raw) : {};
      parsed[faction] = clean;
      window.localStorage.setItem(DEPLOY_SELECTION_STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // 忽略瀏覽器儲存限制
    }
  }

  private isHangarOperational(): boolean {
    return this.roomSystem.rooms.some(
      (r) => r.type === 'hangar' && r.status === 'operational' && r.hp > 0
    );
  }

  private isHellGiantCooldownActive(): boolean {
    return this.difficulty === 'hell';
  }

  private getGiantCooldown(giantId: string): GiantRepairCooldownState | null {
    if (!this.isHellGiantCooldownActive()) return null;
    const cd = this.giantRepairCooldowns[giantId];
    if (!cd || cd.remainingHours <= 0) return null;
    return cd;
  }

  private advanceGiantRepairCooldowns(deltaGameHours: number): string[] {
    if (!this.isHellGiantCooldownActive() || deltaGameHours <= 0) return [];
    const logs: string[] = [];
    for (const gid of Object.keys(this.giantRepairCooldowns)) {
      const cd = this.giantRepairCooldowns[gid];
      if (!cd) continue;
      cd.remainingHours = Math.max(0, cd.remainingHours - deltaGameHours);
      if (cd.remainingHours <= 0.05) {
        delete this.giantRepairCooldowns[gid];
        const gName = GIANT_HERO_UNITS.find((g) => g.id === gid)?.name ?? gid;
        logs.push(`🔧 【${gName}】維修冷卻完成，已可重新出擊！`);
      } else {
        const ratio = cd.totalHours > 0 ? cd.remainingHours / cd.totalHours : 1;
        cd.repairCost = Math.max(50, Math.round((cd.baseRepairCost * ratio) / 10) * 10);
      }
    }
    return logs;
  }

  private applyHellGiantCooldownsAfterBattle(): string | null {
    if (!this.isHellGiantCooldownActive() || this.activeBattleGiants.size === 0) {
      this.activeBattleGiants.clear();
      return null;
    }
    const notes: string[] = [];
    for (const [gid, info] of this.activeBattleGiants.entries()) {
      if (!GIANT_HERO_UNITS.some((g) => g.id === gid)) continue;
      const dmgRatio = info.destroyed
        ? 1
        : Phaser.Math.Clamp(1 - info.hp / Math.max(1, info.maxHp), 0, 1);
      // 批13 平衡（BALANCE_CONFIG.giantCooldown）：0% 損耗 4h/200萬；50% 損耗 14h/600萬；100% 大破 24h/1000萬
      const gc = BALANCE_CONFIG.giantCooldown;
      const totalHours = Math.round((gc.hellBaseHours + dmgRatio * gc.hellDamageHoursSpan) * 10) / 10;
      const baseRepairCost =
        Math.round((gc.hellBaseRepairCost + dmgRatio * gc.hellDamageRepairCostSpan) / 10) * 10;
      this.giantRepairCooldowns[gid] = {
        remainingHours: totalHours,
        totalHours,
        baseRepairCost,
        repairCost: baseRepairCost,
        damageRatio: Math.round(dmgRatio * 1000) / 1000,
      };
      notes.push(`${info.name} ${Math.ceil(totalHours)}h/${baseRepairCost}萬`);
    }
    this.activeBattleGiants.clear();
    if (notes.length === 0) return null;
    return `🔧 地獄整備：巨機進入維修冷卻（${notes.join('、')}）`;
  }

  private readonly onDeployRepairGiant = (giantId: string): void => {
    if (!this.isHellGiantCooldownActive()) return;
    const cd = this.getGiantCooldown(giantId);
    if (!cd) return;
    const gName = GIANT_HERO_UNITS.find((g) => g.id === giantId)?.name ?? giantId;
    if (this.economySystem.state.funds < cd.repairCost) {
      audioSystem.playSfx('alert');
      this.lastMessage = `資金不足：即時維修【${gName}】需要 ${cd.repairCost.toLocaleString()} 萬元，請等待冷卻結束。`;
      this.emitHudState();
      return;
    }
    this.economySystem.spendFunds(cd.repairCost);
    delete this.giantRepairCooldowns[giantId];
    this.rebuildRoomVisuals();
    audioSystem.playSfx('build');
    this.lastMessage = `🔧 已支付維修費 ${cd.repairCost.toLocaleString()} 萬，【${gName}】即時維修完成，可立即出擊！`;
    if (this.pendingDeployWave && this.scene.isActive('UIScene')) {
      const refreshed = this.buildDeployPromptPayload(
        this.pendingDeployWave.wave,
        this.pendingDeployWave.squad
      );
      this.game.events.emit('deploy:prompt', refreshed);
    }
    this.emitHudState();
  };

  private formatResourceDeficit(fundsCost: number, ammoCost: number): string | undefined {
    const fundsDef = Math.max(0, fundsCost - this.economySystem.state.funds);
    const ammoDef = Math.max(0, ammoCost - this.economySystem.state.ammo);
    if (fundsDef === 0 && ammoDef === 0) return undefined;
    const parts: string[] = [];
    if (fundsDef > 0) parts.push(`資金差${fundsDef}萬`);
    if (ammoDef > 0) parts.push(`彈藥差${ammoDef}`);
    return `資源不足（${parts.join('・')}）`;
  }

  private buildDeployPromptPayload(
    wave: ReturnType<EnemyAISystem['buildNextIncomingWave']>,
    squad: ReturnType<PersonnelSystem['getSquadMembers']>
  ): DeployPromptPayload {
    const hangarReady = this.isHangarOperational();
    const availableFunds = Math.max(0, Math.floor(this.economySystem.state.funds));
    const availableAmmo = Math.max(0, Math.floor(this.economySystem.state.ammo));
    const sentaiSpec = SENTAI_FUSION_CONFIG[this.faction];
    const sentaiSet = new Set<string>(sentaiSpec.memberIds);
    const ownedSentaiDefs = squad.filter((u) => sentaiSet.has(u.id));
    const sentaiAvailable = ownedSentaiDefs.length > 0;
    const giantResourceLock = this.formatResourceDeficit(
      GIANT_SORTIE_FUNDS_COST,
      GIANT_SORTIE_AMMO_COST
    );
    const sentaiResourceLock = this.formatResourceDeficit(
      SENTAI_SORTIE_FUNDS_COST,
      SENTAI_SORTIE_AMMO_COST
    );
    const jetResourceLock = this.formatResourceDeficit(
      SUPPORT_JET_FUNDS_COST,
      SUPPORT_JET_AMMO_COST
    );

    // 1. 我方巨機（須格納庫完工運作中＋足夠資源先可勾選出擊；地獄難度額外檢查維修冷卻）
    const giants: DeployGiantOption[] = GIANT_HERO_UNITS.map((g) => {
      const cd = this.getGiantCooldown(g.id);
      const lockReason = !hangarReady
        ? HANGAR_LOCK_REASON
        : cd
          ? `維修中・剩餘 ${Math.ceil(cd.remainingHours)}h・維修費 ${cd.repairCost}萬`
          : giantResourceLock;
      return {
        id: g.id,
        name: g.name,
        subtitle: `HP${g.maxHp} 攻${g.atk}｜${g.specialName ?? (g.flying ? '空戰型' : '重裝型')}`,
        fundsCost: GIANT_SORTIE_FUNDS_COST,
        ammoCost: GIANT_SORTIE_AMMO_COST,
        locked: lockReason !== undefined,
        lockReason,
        repairCooldownHours: cd ? Math.round(cd.remainingHours * 10) / 10 : undefined,
        repairCost: cd ? cd.repairCost : undefined,
        canInstantRepair: cd ? availableFunds >= cd.repairCost : undefined,
      };
    });

    const sentaiLockReason = !hangarReady ? HANGAR_LOCK_REASON : sentaiResourceLock;
    const sentaiLocked = sentaiLockReason !== undefined;
    const jetAvailable =
      this.textures.exists('support-jet-art') ||
      this.textures.exists('hero-jet-sheet') ||
      this.textures.exists('hero-jet');
    const jetLockReason = !jetAvailable
      ? '戰機未整備'
      : !hangarReady
        ? SUPPORT_JET_HANGAR_LOCK_REASON
        : jetResourceLock;
    const jetLocked = jetLockReason !== undefined;

    // 2. R1/R2 英雄（跟現有 squad / 出擊池邏輯一致，並顯示目前血量%與重傷提示）
    const facEffForMedical = this.getFacilityEfficiencies();
    const medicalStatus = this.personnelSystem.getHeroMedicalStatus(
      this.roomSystem.rooms,
      facEffForMedical.medical * facEffForMedical.powerGridFactor
    );
    const heroes: DeployHeroOption[] = [];
    const pushedHeroIds = new Set<string>();
    const pushHero = (opt: DeployHeroOption): void => {
      if (pushedHeroIds.has(opt.id)) return;
      pushedHeroIds.add(opt.id);
      heroes.push(opt);
    };
    const buildHeroHpMeta = (hp: number, maxHp: number): {
      hp: number;
      maxHp: number;
      hpPct: number;
      isCriticallyInjured: boolean;
      hpTag: string;
    } => {
      const safeMax = Math.max(1, Math.round(maxHp));
      const safeHp = Math.max(1, Math.min(safeMax, Math.round(hp)));
      const hpPct = Math.round((safeHp / safeMax) * 100);
      const isCriticallyInjured = hpPct <= 35;
      const hpTag = isCriticallyInjured
        ? `⚠重傷 HP ${hpPct}%`
        : hpPct < 100
          ? `HP ${hpPct}%`
          : `HP 100%`;
      return { hp: safeHp, maxHp: safeMax, hpPct, isCriticallyInjured, hpTag };
    };

    const customSquadDef = squad.find((u) => u.id === CUSTOM_HERO_ID);
    if (customSquadDef) {
      const hm = buildHeroHpMeta(customSquadDef.hp, customSquadDef.maxHp);
      pushHero({
        id: customSquadDef.id,
        name: customSquadDef.name,
        subtitle: `自訂｜${hm.hpTag} 攻${customSquadDef.atk}`,
        isCustom: true,
        hp: hm.hp,
        maxHp: hm.maxHp,
        hpPct: hm.hpPct,
        isCriticallyInjured: hm.isCriticallyInjured,
      });
    }

    const ownedExpandedDefs = squad.filter(
      (u) => isExpandedHeroId(u.id) || ALL_EXPANDED_VILLAIN_UNITS.some((v) => v.id === u.id)
    );
    for (const u of ownedExpandedDefs) {
      const hm = buildHeroHpMeta(u.hp, u.maxHp);
      pushHero({
        id: u.id,
        name: u.name,
        subtitle: `${hm.hpTag} 攻${u.atk}${u.flying ? '｜空戰' : ''}`,
        hp: hm.hp,
        maxHp: hm.maxHp,
        hpPct: hm.hpPct,
        isCriticallyInjured: hm.isCriticallyInjured,
      });
    }

    const factionPairs = HERO_PAIR_COMBOS.filter((c) => c.faction === this.faction);
    const hasReadyPair = factionPairs.some(
      (c) => pushedHeroIds.has(c.memberIds[0]) && pushedHeroIds.has(c.memberIds[1])
    );
    if (!hasReadyPair && factionPairs.length > 0) {
      const guestPair = factionPairs[this.wavesCleared % factionPairs.length];
      if (guestPair) {
        const pool =
          this.faction === 'evil' ? ALL_EXPANDED_VILLAIN_UNITS : ALL_EXPANDED_HERO_UNITS;
        for (const mid of guestPair.memberIds) {
          const def = pool.find((u) => u.id === mid);
          if (def) {
            const hm = buildHeroHpMeta(def.maxHp, def.maxHp);
            pushHero({
              id: def.id,
              name: def.name,
              subtitle: `特遣援軍｜${hm.hpTag} 攻${def.atk}`,
              isGuestPair: true,
              hp: hm.hp,
              maxHp: hm.maxHp,
              hpPct: hm.hpPct,
              isCriticallyInjured: false,
            });
          }
        }
      }
    }

    const otherSquadDefs = squad.filter(
      (u) =>
        u.id !== CUSTOM_HERO_ID &&
        !sentaiSet.has(u.id) &&
        !ownedExpandedDefs.some((e) => e.id === u.id)
    );
    for (const u of otherSquadDefs) {
      const hm = buildHeroHpMeta(u.hp, u.maxHp);
      pushHero({
        id: u.id,
        name: u.name,
        subtitle: `小隊｜${hm.hpTag} 攻${u.atk}`,
        hp: hm.hp,
        maxHp: hm.maxHp,
        hpPct: hm.hpPct,
        isCriticallyInjured: hm.isCriticallyInjured,
      });
    }

    // 3. 讀取上次編成；若未建格納庫或資源不足自動排除鎖定項；支援戰機預設唔勾
    const unlockedGiantSet = new Set(giants.filter((g) => !g.locked).map((g) => g.id));
    const validHeroSet = new Set(heroes.map((h) => h.id));
    const saved = this.loadSavedDeploySelection(this.faction);
    let initialSelection: DeploySelection;
    if (saved) {
      let remFunds = availableFunds;
      let remAmmo = availableAmmo;
      const filteredGiants: string[] = [];
      for (const id of saved.giantIds) {
        if (
          unlockedGiantSet.has(id) &&
          remFunds >= GIANT_SORTIE_FUNDS_COST &&
          remAmmo >= GIANT_SORTIE_AMMO_COST
        ) {
          filteredGiants.push(id);
          remFunds -= GIANT_SORTIE_FUNDS_COST;
          remAmmo -= GIANT_SORTIE_AMMO_COST;
        }
      }
      const filteredHeroes = saved.heroIds.filter((id) => validHeroSet.has(id));
      let filteredSentai =
        sentaiAvailable &&
        !sentaiLocked &&
        saved.includeSentaiGroup &&
        remFunds >= SENTAI_SORTIE_FUNDS_COST &&
        remAmmo >= SENTAI_SORTIE_AMMO_COST;
      if (filteredSentai) {
        remFunds -= SENTAI_SORTIE_FUNDS_COST;
        remAmmo -= SENTAI_SORTIE_AMMO_COST;
      }
      const filteredJet =
        jetAvailable &&
        !jetLocked &&
        Boolean(saved.includeSupportJet) &&
        remFunds >= SUPPORT_JET_FUNDS_COST &&
        remAmmo >= SUPPORT_JET_AMMO_COST;
      if (filteredGiants.length > 0 || filteredHeroes.length > 0 || filteredSentai || filteredJet) {
        initialSelection = {
          giantIds: filteredGiants,
          heroIds: filteredHeroes,
          includeSentaiGroup: filteredSentai,
          includeSupportJet: filteredJet,
        };
      } else {
        initialSelection = this.buildRecommendedDeploySelection(
          giants,
          heroes,
          sentaiAvailable && !sentaiLocked
        );
      }
    } else {
      initialSelection = this.buildRecommendedDeploySelection(
        giants,
        heroes,
        sentaiAvailable && !sentaiLocked
      );
    }

    // 2.5 收集未列入英雄小隊出戰名單嘅基地英雄狀態與去向（駐守／療傷／受訓／戰隊組／待命）
    const trainingUnitIds = new Set(
      this.lifeSystem.trainingQueue.map((t) => t.unitId)
    );
    const undeployedHeroes: Array<{ id: string; name: string; status: string }> = [];
    for (const u of this.personnelSystem.getActiveRoster()) {
      if (u.category !== 'hero') continue;
      if (pushedHeroIds.has(u.id)) continue;
      let status: string;
      if (trainingUnitIds.has(u.id)) {
        status = '訓練場受訓中';
      } else if (u.hp <= 0) {
        status = '重傷療養中';
      } else if (sentaiSet.has(u.id)) {
        status = '戰隊載具組待機';
      } else if (u.assignedRoomId !== null) {
        const rm = this.roomSystem.rooms.find((r) => r.id === u.assignedRoomId);
        const rmName = rm ? ALL_ROOMS[rm.type].name : '地下設施';
        status = `${rmName}駐守`;
      } else if (!u.inSquad) {
        status = '基地待命（未編入小隊）';
      } else {
        status = '基地休整待命';
      }
      undeployedHeroes.push({ id: u.id, name: u.name, status });
    }

    return {
      faction: this.faction,
      waveLabel: wave.label,
      enemyCount: wave.enemies.length,
      isMidBoss: wave.isMidBossDirect,
      hangarReady,
      availableFunds,
      availableAmmo,
      giants,
      heroes,
      sentaiGroup: {
        available: sentaiAvailable,
        teamName: sentaiSpec.teamName,
        mechName: sentaiSpec.mechName,
        memberCount: ownedSentaiDefs.length,
        fundsCost: SENTAI_SORTIE_FUNDS_COST,
        ammoCost: SENTAI_SORTIE_AMMO_COST,
        locked: sentaiLocked,
        lockReason: sentaiLockReason,
      },
      supportJet: {
        available: jetAvailable,
        fundsCost: SUPPORT_JET_FUNDS_COST,
        ammoCost: SUPPORT_JET_AMMO_COST,
        locked: jetLocked,
        lockReason: jetLockReason,
      },
      initialSelection,
      difficulty: this.difficulty,
      medicalRecoverySummary: medicalStatus.summaryText,
      undeployedHeroes,
    };
  }

  private buildRecommendedDeploySelection(
    giants: DeployGiantOption[],
    heroes: DeployHeroOption[],
    sentaiUnlocked: boolean
  ): DeploySelection {
    const firstUnlockedGiant = giants.find((g) => !g.locked);
    const defaultGiants = firstUnlockedGiant ? [firstUnlockedGiant.id] : [];
    const defaultHeroes = heroes.slice(0, Math.min(3, heroes.length)).map((h) => h.id);
    return {
      giantIds: defaultGiants,
      heroIds: defaultHeroes,
      includeSentaiGroup: defaultHeroes.length === 0 && defaultGiants.length === 0 && sentaiUnlocked,
      includeSupportJet: false,
    };
  }

  private readonly onDeployConfirm = (selection: DeploySelection): void => {
    if (!this.pendingDeployWave || this.inBattle || this.liveBattleActive) return;
    const { wave, squad } = this.pendingDeployWave;
    this.pendingDeployWave = null;

    const promptSnapshot = this.buildDeployPromptPayload(wave, squad);
    const hangarReady = promptSnapshot.hangarReady;
    const validGiantOptMap = new Map<string, DeployGiantOption>();
    for (const g of promptSnapshot.giants) {
      validGiantOptMap.set(g.id, g);
    }
    const validHeroIdSet = new Set<string>(promptSnapshot.heroes.map((h) => h.id));

    const safeSelection: DeploySelection = selection ?? {
      giantIds: [],
      heroIds: [],
      includeSentaiGroup: false,
      includeSupportJet: false,
    };
    const requestedGiants = Array.isArray(safeSelection.giantIds) ? safeSelection.giantIds : [];
    const requestedHeroes = Array.isArray(safeSelection.heroIds) ? safeSelection.heroIds : [];
    const requestedSentai = Boolean(safeSelection.includeSentaiGroup);
    const requestedJet = Boolean(safeSelection.includeSupportJet);

    let remFunds = Math.max(0, Math.floor(this.economySystem.state.funds));
    let remAmmo = Math.max(0, Math.floor(this.economySystem.state.ammo));
    let spentFunds = 0;
    let spentAmmo = 0;
    let droppedCount = 0;

    // 1. 巨機：驗證型號有效、去重、格納庫、地獄維修冷卻與累計資源（不可用剔除且唔扣費）
    const validGiantIds: string[] = [];
    const seenGiantIds = new Set<string>();
    for (const rawId of requestedGiants) {
      if (typeof rawId !== 'string' || seenGiantIds.has(rawId)) {
        droppedCount += 1;
        continue;
      }
      seenGiantIds.add(rawId);
      const opt = validGiantOptMap.get(rawId);
      if (
        !opt ||
        !hangarReady ||
        opt.locked ||
        this.getGiantCooldown(rawId) !== null ||
        remFunds < GIANT_SORTIE_FUNDS_COST ||
        remAmmo < GIANT_SORTIE_AMMO_COST
      ) {
        droppedCount += 1;
        continue;
      }
      validGiantIds.push(rawId);
      remFunds -= GIANT_SORTIE_FUNDS_COST;
      remAmmo -= GIANT_SORTIE_AMMO_COST;
      spentFunds += GIANT_SORTIE_FUNDS_COST;
      spentAmmo += GIANT_SORTIE_AMMO_COST;
    }

    // 2. 英雄：驗證可用性並去重（不可用／重複 ID 剔除）
    const validHeroIds: string[] = [];
    const seenHeroIds = new Set<string>();
    for (const rawId of requestedHeroes) {
      if (typeof rawId !== 'string' || seenHeroIds.has(rawId)) {
        droppedCount += 1;
        continue;
      }
      seenHeroIds.add(rawId);
      if (!validHeroIdSet.has(rawId)) {
        droppedCount += 1;
        continue;
      }
      validHeroIds.push(rawId);
    }

    // 3. 戰隊：驗證成員可用、格納庫就緒與累計資源
    let validSentai = false;
    if (requestedSentai) {
      if (
        hangarReady &&
        promptSnapshot.sentaiGroup.available &&
        !promptSnapshot.sentaiGroup.locked &&
        remFunds >= SENTAI_SORTIE_FUNDS_COST &&
        remAmmo >= SENTAI_SORTIE_AMMO_COST
      ) {
        validSentai = true;
        remFunds -= SENTAI_SORTIE_FUNDS_COST;
        remAmmo -= SENTAI_SORTIE_AMMO_COST;
        spentFunds += SENTAI_SORTIE_FUNDS_COST;
        spentAmmo += SENTAI_SORTIE_AMMO_COST;
      } else {
        droppedCount += 1;
      }
    }

    // 4. 支援戰機：驗證戰機可用、格納庫就緒與累計資源
    let validJet = false;
    if (requestedJet) {
      if (
        hangarReady &&
        promptSnapshot.supportJet.available &&
        !promptSnapshot.supportJet.locked &&
        remFunds >= SUPPORT_JET_FUNDS_COST &&
        remAmmo >= SUPPORT_JET_AMMO_COST
      ) {
        validJet = true;
        remFunds -= SUPPORT_JET_FUNDS_COST;
        remAmmo -= SUPPORT_JET_AMMO_COST;
        spentFunds += SUPPORT_JET_FUNDS_COST;
        spentAmmo += SUPPORT_JET_AMMO_COST;
      } else {
        droppedCount += 1;
      }
    }

    // 全部所選單位均不可用：唔開戰、唔扣費並畀明確提示
    const totalValidUnits =
      validGiantIds.length + validHeroIds.length + (validSentai ? 1 : 0) + (validJet ? 1 : 0);
    if (totalValidUnits === 0) {
      audioSystem.playSfx('alert');
      this.lastMessage =
        '⚠ 出擊編成內所有單位均不可用（格納庫未就緒、冷卻中或資源不足），未扣費亦未開戰，請重新整備後按 [K] 出戰！';
      this.emitHudState();
      return;
    }

    if (spentFunds > 0) {
      this.economySystem.addFunds(-spentFunds);
    }
    if (spentAmmo > 0) {
      this.economySystem.state.ammo = Math.max(0, this.economySystem.state.ammo - spentAmmo);
    }

    const clean: DeploySelection = {
      giantIds: validGiantIds,
      heroIds: validHeroIds,
      includeSentaiGroup: validSentai,
      includeSupportJet: validJet,
    };
    this.saveDeploySelection(this.faction, clean);
    this.startLiveSurfaceWave(wave, squad, clean);
    if (droppedCount > 0) {
      this.lastMessage = `${this.lastMessage}（已剔除 ${droppedCount} 項不可用／重複單位，未扣費）`;
      this.emitHudState();
    }
  };

  private readonly onDeployCancel = (): void => {
    if (!this.pendingDeployWave) return;
    this.pendingDeployWave = null;
    this.lastMessage = '已取消出擊編成，敵襲保留，整備後可隨時再按 [K] 出戰。';
    this.emitHudState();
  };

  private readonly onStartWaveBattle = (): void => {
    if (
      this.inBattle ||
      this.liveBattleActive ||
      this.pendingDeployWave !== null ||
      this.economySystem.state.bankrupt
    ) {
      return;
    }
    const squad = this.personnelSystem.getSquadMembers();
    const giants = this.giantWeaponSystem.getDeployedCombatants();
    if (squad.length === 0 && giants.length === 0) {
      this.lastMessage = '目前沒有可出擊嘅健康戰鬥員或巨大兵器！';
      this.emitHudState();
      return;
    }

    if (
      this.missionId === 1 &&
      !this.earlyMonsterTriggered &&
      this.onboardingActive &&
      this.getCurrentOnboardingStep() === 'sortie'
    ) {
      this.startEarlyOnboardingMonsterBattle(squad);
      return;
    }

    const turretPower = this.facilitySystem.getTotalTurretPower();
    const wave = this.enemyAISystem.buildNextIncomingWave(turretPower, {
      wavesCleared: this.wavesCleared,
      day: Math.floor(this.gameHours / 24) + 1,
    });
    const promptPayload = this.buildDeployPromptPayload(wave, squad);

    if (!this.scene.isActive('UIScene')) {
      this.startLiveSurfaceWave(wave, squad, promptPayload.initialSelection);
      return;
    }

    this.pendingDeployWave = { wave, squad };
    audioSystem.playSfx('click');
    this.lastMessage = `⚔ 偵測到【${wave.label}】來襲，請選擇出戰編成後確認出擊！`;
    this.game.events.emit('deploy:prompt', promptPayload);
    this.emitHudState();
  };
  private readonly onRaidEnemyBase = (): void => {
    this.launchEnemyBaseAssault('counterattack');
  };
  private readonly onAssaultEnemyBase = (): void => {
    this.launchEnemyBaseAssault('commander_assault');
  };
  private buildCounterattackReadinessInput(): CounterattackReadinessInput {
    const activeHeroes = this.personnelSystem
      .getActiveRoster()
      .filter((u) => u.category === 'hero');
    return {
      missionId: this.missionId,
      difficulty: this.difficulty,
      funds: this.economySystem.state.funds,
      ammo: this.economySystem.state.ammo,
      squad: this.personnelSystem.getSquadMembers(),
      allActiveHeroes: activeHeroes,
      aliveGiants: this.giantWeaponSystem.getAliveUnits(),
      rooms: this.roomSystem.rooms,
    };
  }
  private evaluateCounterattackReadiness(
    mode: EnemyBaseAssaultMode
  ): CounterattackReadinessReport {
    return evaluateCounterattackReadiness(mode, this.buildCounterattackReadinessInput());
  }
  private evaluateAllCounterattackReadiness(): CounterattackReadinessHudState {
    return evaluateAllCounterattackReadiness(this.buildCounterattackReadinessInput());
  }
  private launchEnemyBaseAssault(mode: EnemyBaseAssaultMode): void {
    if (this.inBattle || this.liveBattleActive || this.economySystem.state.bankrupt) return;
    if (mode === 'commander_assault' && this.gameMode === 'endless') {
      audioSystem.playSfx('alert');
      this.lastMessage = '♾ 無盡模式沒有終點司令——請按 [K] 持續迎擊無限強化波次刷新排行榜！';
      this.emitHudState();
      return;
    }
    const readiness = this.evaluateCounterattackReadiness(mode);
    if (!readiness.ready) {
      audioSystem.playSfx('alert');
      this.lastMessage = readiness.summaryLine;
      this.emitHudState();
      return;
    }
    const squad = this.personnelSystem.getSquadMembers();
    const giants = this.giantWeaponSystem.getDeployedCombatants();
    if (squad.length === 0 && giants.length === 0) {
      this.lastMessage = '目前沒有可出擊嘅健康戰鬥員或巨大兵器！';
      this.emitHudState();
      return;
    }

    this.completeOnboardingStep('sortie');
    const turretPower = this.facilitySystem.getTotalTurretPower() + this.sabotageBonus;
    const assault = this.enemyAISystem.buildEnemyBaseAssault(turretPower);
    const diff = getDifficultyConfig(this.difficulty);
    const dailyHpMult = this.gameMode === 'daily' ? this.dailyChallenge.enemyHpMult : 1;
    const dailyAtkMult = this.gameMode === 'daily' ? this.dailyChallenge.enemyAtkMult : 1;

    const pHeroTech = this.playerHeroTechStats;
    const eHeroTech = this.enemyHeroTechStats;
    const assaultBond = this.getBondBonuses(squad.map((u) => u.id));
    const pAtkScale = Math.min(
      MAX_ASSAULT_ATK_MULT,
      1 +
        pHeroTech.atkPct +
        assaultBond.atkPct +
        pHeroTech.critChance * (pHeroTech.critMult - 1) * 0.45 +
        pHeroTech.attackSpeedPct * 0.3
    );
    const pHpScale = Math.min(
      MAX_ASSAULT_HP_MULT,
      1 + pHeroTech.maxHpPct + pHeroTech.shieldPct * 0.45
    );
    const pDefBonus =
      pHeroTech.defFlat + assaultBond.defFlat + Math.round(pHeroTech.damageReductionPct * 28);

    const eAtkScale = Math.min(
      MAX_ASSAULT_ATK_MULT,
      (1 +
        eHeroTech.atkPct +
        eHeroTech.critChance * (eHeroTech.critMult - 1) * 0.45 +
        eHeroTech.attackSpeedPct * 0.3) *
        diff.enemyAtkMult *
        dailyAtkMult
    );
    const eHpScale = Math.min(
      MAX_ASSAULT_HP_MULT,
      (1 + eHeroTech.maxHpPct + eHeroTech.shieldPct * 0.45) *
        diff.enemyHpMult *
        dailyHpMult
    );
    const eDefBonus = eHeroTech.defFlat + Math.round(eHeroTech.damageReductionPct * 28);

    const heroEqAssault = getEquippedModifiers(this.equipmentState, 'hero');
    const giantEqAssault = getEquippedModifiers(this.equipmentState, 'giant');
    const boostedSquad = squad.map((u) => ({
      ...u,
      maxHp: Math.max(20, Math.round(u.maxHp * Math.max(0.5, pHpScale + heroEqAssault.hpPct))),
      hp: Math.max(1, Math.round(u.hp * Math.max(0.5, pHpScale + heroEqAssault.hpPct))),
      atk: Math.max(
        5,
        Math.round(u.atk * Math.max(0.5, pAtkScale + heroEqAssault.atkPct)) + pHeroTech.atkFlat
      ),
      def: Math.max(1, Math.round((u.def + pDefBonus) * Math.max(0.5, 1 + heroEqAssault.defPct))),
    }));
    const boostedGiants = giants.map((g) => ({
      ...g,
      maxHp: Math.max(40, Math.round(g.maxHp * Math.max(0.5, pHpScale + giantEqAssault.hpPct))),
      hp: Math.max(1, Math.round(g.hp * Math.max(0.5, pHpScale + giantEqAssault.hpPct))),
      atk: Math.max(
        10,
        Math.round(g.atk * Math.max(0.5, pAtkScale + giantEqAssault.atkPct)) + pHeroTech.atkFlat
      ),
      def: Math.max(1, Math.round((g.def + pDefBonus) * Math.max(0.5, 1 + giantEqAssault.defPct))),
    }));

    const cmdBase = assault.enemies[0];
    const commanderData =
      mode === 'commander_assault' && cmdBase
        ? {
            id: cmdBase.id,
            name: cmdBase.name,
            hp: Math.max(50, Math.round(cmdBase.hp * eHpScale)),
            maxHp: Math.max(50, Math.round(cmdBase.maxHp * eHpScale)),
            atk: Math.max(12, Math.round(cmdBase.atk * eAtkScale)) + eHeroTech.atkFlat,
            def: cmdBase.def + eDefBonus,
          }
        : undefined;

    this.inBattle = true;
    this.markBuildHintDirty();
    const mirrorSummary = this.enemyAISystem.getMirrorSummary();
    this.lastMessage =
      mode === 'commander_assault'
        ? assault.announcement
        : `⚔ 突襲部隊出擊！切換前往敵方獨立基地【${mirrorSummary.codename}】！`;
    this.emitHudState();

    const launchData: EnemyBaseLaunchData = {
      mode,
      faction: this.faction,
      missionId: this.missionId,
      seed: 20261299 + this.missionId * 53 + this.wavesCleared * 17,
      mirrorSummary,
      facilities: this.enemyAISystem.getAllCrossSectionFacilities().map((f) => ({ ...f })),
      commander: commanderData,
      squad: boostedSquad,
      giantCombatants: boostedGiants,
      enemyHpMult: eHpScale,
      enemyAtkMult: eAtkScale,
    };
    this.scene.launch('EnemyBaseScene', launchData);
  }
  private readonly onEnemyBaseFinished = (payload: EnemyBaseFinishedPayload): void => {
    this.inBattle = false;
    this.markBuildHintDirty();
    const casualties = payload.survivors.filter((s) => !s.survived).length;
    this.personnelSystem.applyBattleResults(payload.survivors, payload.victory);
    this.giantWeaponSystem.applyBattleResults(payload.survivors);
    const raidBondLogs = this.bondSystem.recordBattleTogether(
      payload.survivors.map((s) => s.id)
    );
    if (raidBondLogs.length > 0) {
      this.game.events.emit('cutscene:show', raidBondLogs[0]!);
    }

    // 同步摧毀敵方基地設施，永久削弱敵方發展度
    let destroyedCount = 0;
    let totalDevReduced = 0;
    for (let i = 0; i < payload.destroyedFacilityIds.length; i += 1) {
      const fid = payload.destroyedFacilityIds[i]!;
      const res = this.enemyAISystem.destroyFacility(fid);
      if (res.destroyed) {
        destroyedCount += 1;
        totalDevReduced += res.devReduced;
      }
    }
    const facTag =
      destroyedCount > 0
        ? `｜摧毀 ${destroyedCount} 座敵設施（敵勢 -${totalDevReduced}%）`
        : '';

    const diff = getDifficultyConfig(this.difficulty);
    if (payload.victory && payload.mode === 'commander_assault' && payload.commanderDefeated) {
      this.grantPlayerHeroTechPoints(3);
      const daysTaken = Math.floor(this.gameHours / 24) + 1;
      const score = this.enemyAISystem.recordEnemyCommanderDefeated(
        daysTaken,
        this.economySystem.state.funds,
        casualties
      );
      this.recordAchievementProgress('first_battle_win', 1, 'add');
      this.recordAchievementProgress('battle_veteran_5', 1, 'add');
      this.recordAchievementProgress('defeat_boss', 1, 'add');
      this.recordAchievementProgress('clear_chapter', 1, 'add');
      audioSystem.playSfx('victory');
      this.lastMessage = `🏆 過關成功！【${score.missionTitle}】評級 ${score.grade}（用時 ${score.daysTaken} 日${facTag}，+3 科技點）！`;
      if (this.gameMode === 'daily') {
        this.completeDailyChallengeIfNeeded('斬首敵方司令');
      }
    } else if (payload.victory) {
      const counterFunds = Math.round(
        (2500 + destroyedCount * 600) *
          diff.rewardMult *
          (1 + this.playerHeroTechStats.battleBountyPct)
      );
      const counterFood = Math.round(80 * diff.rewardMult);
      this.grantPlayerHeroTechPoints(2);
      this.economySystem.addFunds(counterFunds);
      this.economySystem.state.food = Math.min(
        ECONOMY_LIMITS.MAX_FOOD,
        this.economySystem.state.food + counterFood
      );
      this.enemyAISystem.state.enemyBaseHp = Math.max(
        15,
        this.enemyAISystem.state.enemyBaseHp - 15
      );
      this.moraleBattleMod = Math.min(20, this.moraleBattleMod + 10);
      this.adjustMorale(8);
      this.recordAchievementProgress('first_battle_win', 1, 'add');
      this.recordAchievementProgress('battle_veteran_5', 1, 'add');
      audioSystem.playSfx('victory');
      this.lastMessage = `🏆 敵基突襲大捷！戰利品 +${counterFunds.toLocaleString()} 萬、糧食 +${counterFood}t、+2 天賦點${facTag}！`;
      this.game.events.emit('transition:stinger', {
        kind: 'victory',
        title: '★ RAID VICTORY // 敵基突襲大捷 ★',
        subtitle: `獲得 +${counterFunds.toLocaleString()} 萬${facTag}`,
      });
      this.advanceEnemyHeroTechAI(1, '反攻警戒');
    } else if (payload.retreated) {
      const partialReward = destroyedCount * 500;
      if (partialReward > 0) {
        this.economySystem.addFunds(partialReward);
      }
      this.lastMessage =
        destroyedCount > 0
          ? `↩ 突襲部隊撤返基地（已摧毀 ${destroyedCount} 座敵設施，敵勢 -${totalDevReduced}%，戰利品 +${partialReward} 萬）！`
          : '↩ 突襲部隊已安全撤返秘密基地，整備後可隨時再戰。';
    } else {
      this.moraleBattleMod = Math.max(-20, this.moraleBattleMod - 8);
      this.adjustMorale(-6);
      audioSystem.playSfx('alert');
      this.game.events.emit('transition:stinger', {
        kind: 'defeat',
        title: '✖ RAID RETREAT // 突襲受挫 ✖',
        subtitle: destroyedCount > 0 ? `仍成功摧毀 ${destroyedCount} 座敵設施` : '請派駐保安室回血後再戰',
      });
      this.lastMessage =
        destroyedCount > 0
          ? `⚠ 突襲受挫撤回，但已摧毀 ${destroyedCount} 座敵設施（敵勢 -${totalDevReduced}%）！`
          : '⚠ 突襲小隊撤退返基地（士氣 -6），請派駐保安室回血或強化後再戰！';
    }
    this.emitHudState();
  };
  private readonly onBattleFinished = (payload: BattleFinishedPayload): void => {
    this.inBattle = false;
    this.markBuildHintDirty();
    const casualties = payload.survivors.filter((s) => !s.survived).length;
    this.personnelSystem.applyBattleResults(payload.survivors, payload.victory);
    this.giantWeaponSystem.applyBattleResults(payload.survivors);
    const raidBondLogs = this.bondSystem.recordBattleTogether(
      payload.survivors.map((s) => s.id)
    );
    if (raidBondLogs.length > 0) {
      this.game.events.emit('cutscene:show', raidBondLogs[0]!);
    }

    if (payload.victory && payload.isBaseAssault) {
      this.grantPlayerHeroTechPoints(3);
      const daysTaken = Math.floor(this.gameHours / 24) + 1;
      const score = this.enemyAISystem.recordEnemyCommanderDefeated(
        daysTaken,
        this.economySystem.state.funds,
        casualties
      );
      this.recordAchievementProgress('first_battle_win', 1, 'add');
      this.recordAchievementProgress('battle_veteran_5', 1, 'add');
      this.recordAchievementProgress('defeat_boss', 1, 'add');
      this.recordAchievementProgress('clear_chapter', 1, 'add');
      audioSystem.playSfx('victory');
      this.lastMessage = `🏆 過關成功！【${score.missionTitle}】評級 ${score.grade}（用時 ${score.daysTaken} 日，+3 科技點）！`;
      if (this.gameMode === 'daily') {
        this.completeDailyChallengeIfNeeded('斬首敵方司令');
      }
    } else if (payload.victory) {
      this.wavesCleared += 1;
      const diff = getDifficultyConfig(this.difficulty);
      const pts = payload.isMidBossDirect ? 3 : 2;
      this.grantPlayerHeroTechPoints(pts);
      const waveReward = Math.round(2000 * diff.rewardMult * (1 + this.playerHeroTechStats.battleBountyPct));
      this.economySystem.addFunds(waveReward);
      this.moraleBattleMod = Math.min(20, this.moraleBattleMod + 8);
      this.adjustMorale(6);
      this.recordAchievementProgress('first_battle_win', 1, 'add');
      this.recordAchievementProgress('battle_veteran_5', 1, 'add');
      if (payload.isMidBossDirect) {
        this.recordAchievementProgress('defeat_boss', 1, 'add');
      }
      audioSystem.playSfx('victory');
      const aiMsg = this.enemyAISystem.recordWaveVictory(payload.isMidBossDirect);
      const diffNote = diff.rewardMult !== 1 ? `｜${diff.label}倍率` : '';
      this.lastMessage = `🎉 擊退敵襲（+${waveReward.toLocaleString()} 萬${diffNote}，+${pts} 天賦點，士氣 +6，英雄升級）！${aiMsg}`;
      this.game.events.emit('transition:stinger', {
        kind: 'victory',
        title: '★ WAVE CLEARED // 擊退敵襲 ★',
        subtitle: `獲得戰利品 +${waveReward.toLocaleString()} 萬、+${pts} 天賦點`,
      });
      this.advanceEnemyHeroTechAI(payload.isMidBossDirect ? 2 : 1, '波次進階');
    } else {
      this.moraleBattleMod = Math.max(-20, this.moraleBattleMod - 10);
      this.adjustMorale(-8);
      audioSystem.playSfx('alert');
      this.game.events.emit('transition:stinger', {
        kind: 'defeat',
        title: '✖ SQUAD RETREAT // 小隊撤退 ✖',
        subtitle: '請派駐保安室回血或強化後再戰',
      });
      this.lastMessage = '小隊撤退返基地（士氣 -8），請派駐保安室回血或變身強化後再戰！';
    }
    this.emitHudState();
  };
  private readonly onSettingsApply = (settings: {
    particleQuality?: 'high' | 'medium' | 'low';
    effectsEnabled?: boolean;
  }): void => {
    this.particleDensityScale =
      settings.particleQuality === 'low'
        ? 0
        : settings.particleQuality === 'medium'
          ? 0.5
          : 1;
    this.visualEffectsEnabled = settings.effectsEnabled !== false;
    const effectiveParticleScale = this.qualityProfile.particleScale * this.particleDensityScale;
    this.roomParticlePool?.setParticleScale(effectiveParticleScale);
    this.battleParticlePool?.setParticleScale(effectiveParticleScale);
    this.roomMicroMotion?.setQuality(
      this.qualityProfile.roomMicroMotionEnabled && this.visualEffectsEnabled,
      this.qualityProfile.roomMicroMotionIntervalMs
    );
    if (this.particleDensityScale <= 0) {
      this.roomParticlePool?.clear();
      this.battleParticlePool?.clear();
    }
    if (!this.visualEffectsEnabled) {
      this.battleAuraGraphics?.clear();
      if (this.enemyVignetteTween) {
        this.enemyVignetteTween.stop();
        this.enemyVignetteTween = null;
      }
      this.enemyVignetteGraphics?.setAlpha(0);
    }
  };

  private readonly onHeroTechAllocate = (nodeId: string): void => {
    const res = allocatePlayerHeroTechNode(this.heroTechTreeState, nodeId);
    if (res.ok) {
      this.refreshHeroTechStats();
      this.syncAmbientStaffPopulation();
      this.recordAchievementProgress(
        'tech_pioneer_5',
        this.unlockedManageTechIds.length + this.heroTechTreeState.playerAllocated.length,
        'max'
      );
      audioSystem.playSfx(res.node?.isMajor ? 'special' : 'click');
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };
  private readonly onHeroTechReset = (): void => {
    const res = resetPlayerHeroTechTree(this.heroTechTreeState);
    if (res.ok) {
      this.refreshHeroTechStats();
      this.syncAmbientStaffPopulation();
      audioSystem.playSfx('click');
    }
    this.lastMessage = res.message;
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
  private completeDailyChallengeIfNeeded(triggerReason: string): void {
    if (this.gameMode !== 'daily' || this.dailyCompletedThisRun) return;
    this.dailyCompletedThisRun = true;
    const daysTaken = Math.floor(this.gameHours / 24) + 1;
    const funds = Math.max(0, Math.floor(this.economySystem.state.funds));
    const grade: 'S' | 'A' | 'B' | 'C' =
      daysTaken <= 6 ? 'S' : daysTaken <= 12 ? 'A' : daysTaken <= 20 ? 'B' : 'C';
    this.dailyRecords = saveDailyCompletion({
      dateKey: this.dailyChallenge.dateKey,
      seedCode: this.dailyChallenge.seedCode,
      title: this.dailyChallenge.title,
      completedAt: new Date().toISOString(),
      daysTaken,
      wavesCleared: this.wavesCleared,
      fundsRemaining: funds,
      grade,
      faction: this.faction,
    });
    audioSystem.playSfx('victory');
    const msg = `🏅 每日挑戰完成！【${this.dailyChallenge.title}】(${triggerReason}) 評級 ${grade}・用時 ${daysTaken} 日・已寫入本地紀錄！`;
    this.lastMessage = msg;
    this.game.events.emit('cutscene:show', {
      header: `🏅 每日挑戰通關 // ${this.dailyChallenge.dateKey}`,
      lines: [
        `成功完成【${this.dailyChallenge.title}】（${triggerReason}）！`,
        `最終評級：【${grade}】｜用時 ${daysTaken} 日｜擊退 ${this.wavesCleared} 波｜紀錄已保存！`,
      ],
      durationMs: 3600,
    });
  }

  private finalizeEndlessRunIfNeeded(): void {
    if (this.gameMode !== 'endless' || this.endlessRunRecorded) return;
    this.endlessRunRecorded = true;
    const daysSurvived = Math.floor(this.gameHours / 24) + 1;
    const funds = Math.max(0, Math.floor(this.economySystem.state.funds));
    this.endlessScore = computeEndlessScore(
      this.wavesCleared,
      daysSurvived,
      this.endlessBossesDefeated,
      funds
    );
    const res = recordEndlessRun({
      score: this.endlessScore,
      wavesCleared: this.wavesCleared,
      daysSurvived,
      bossesDefeated: this.endlessBossesDefeated,
      seedCode: this.mapSeedCode,
      faction: this.faction,
      difficulty: this.difficulty,
    });
    this.endlessLeaderboard = res.leaderboard;
    this.endlessLastRank = res.rank > 0 ? res.rank : null;
  }

  private readonly onReplayStartSeed = (seedCode: string): void => {
    const cleaned = normalizeSeedCode(seedCode);
    if (!cleaned) {
      this.lastMessage = '請輸入有效嘅地圖種子代碼（例如 A7K9-M2X4）。';
      this.emitHudState();
      return;
    }
    const targetMode: GameModeId = this.gameMode === 'daily' ? 'campaign' : this.gameMode;
    this.scene.restart({
      faction: this.faction,
      missionId: this.missionId,
      difficulty: this.difficulty,
      gameMode: targetMode,
      seedCode: cleaned,
    });
  };

  private readonly onReplayStartRandomSeed = (): void => {
    const targetMode: GameModeId = this.gameMode === 'daily' ? 'campaign' : this.gameMode;
    this.scene.restart({
      faction: this.faction,
      missionId: this.missionId,
      difficulty: this.difficulty,
      gameMode: targetMode,
      seedCode: generateRandomSeedCode(),
    });
  };

  private readonly onReplayStartDaily = (): void => {
    const today = getTodayDateKey();
    const cfg = getDailyChallengeForDate(today);
    this.scene.restart({
      faction: this.faction,
      missionId: cfg.missionId,
      difficulty: this.difficulty,
      gameMode: 'daily',
      dailyDateKey: today,
      seedCode: cfg.seedCode,
    });
  };

  private readonly onReplayStartEndless = (seedCode?: string): void => {
    const cleaned = seedCode ? normalizeSeedCode(seedCode) : '';
    this.scene.restart({
      faction: this.faction,
      missionId: 1,
      difficulty: this.difficulty,
      gameMode: 'endless',
      seedCode: cleaned || generateRandomSeedCode(),
    });
  };

  private readonly onReplayStartCampaign = (missionId?: number): void => {
    this.scene.restart({
      faction: this.faction,
      missionId: missionId ?? this.missionId,
      difficulty: this.difficulty,
      gameMode: 'campaign',
      seedCode: generateRandomSeedCode(),
    });
  };

  private readonly onReplayFinishEndless = (): void => {
    if (this.gameMode !== 'endless') return;
    this.finalizeEndlessRunIfNeeded();
    const daysSurvived = Math.floor(this.gameHours / 24) + 1;
    const rankTag =
      this.endlessLastRank && this.endlessLastRank > 0
        ? `｜本地排行榜第 ${this.endlessLastRank} 名`
        : '';
    audioSystem.playSfx('victory');
    this.lastMessage = `🏆 無盡紀錄已登錄！分數 ${this.endlessScore.toLocaleString()}｜存活 ${daysSurvived} 日｜擊退 ${this.wavesCleared} 波${rankTag}！`;
    this.emitHudState();
  };

  private readonly onGameRestart = (): void => {
    this.scene.restart({
      faction: this.faction,
      missionId: this.missionId,
      difficulty: this.difficulty,
      gameMode: this.gameMode,
      seedCode: this.mapSeedCode,
      dailyDateKey: this.gameMode === 'daily' ? this.dailyChallenge.dateKey : undefined,
    });
  };
  private readonly onNextMission = (): void => {
    const nextId = Math.min(MISSIONS.length, this.missionId + 1);
    this.scene.restart({ faction: this.faction, missionId: nextId, difficulty: this.difficulty });
  };
  private readonly onToggleSurfaceCamera = (): void => {
    this.viewingSurface = !this.viewingSurface;
    this.cancelCameraAutoFocus();
    const totalW = this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;
    if (this.viewingSurface) {
      this.focusCameraSmooth(
        this.mapOriginX + totalW / 2,
        this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 60,
        undefined,
        'none',
        0
      );
    } else {
      const center = crossTileToWorld(
        this.unitTile.tx,
        this.unitTile.ty,
        this.mapOriginX,
        this.mapOriginY
      );
      this.focusCameraSmooth(center.x, center.y, undefined, 'none', 0);
    }
  };

  private readonly onOnboardingSkip = (): void => {
    if (this.earlyMonsterAutoTimer) {
      this.earlyMonsterAutoTimer.remove(false);
      this.earlyMonsterAutoTimer = null;
    }
    this.onboardingActive = false;
    this.onboardingSkipped = true;
    this.onboardingWorldHighlight?.clear();
    this.writeOnboardingStorage('skipped');
    audioSystem.playSfx('click');
    this.lastMessage = '已跳過新手引導（隨時可按右上角「教學」重播）。';
    this.emitHudState();
  };
  private readonly onOnboardingReplay = (): void => {
    if (this.earlyMonsterAutoTimer) {
      this.earlyMonsterAutoTimer.remove(false);
      this.earlyMonsterAutoTimer = null;
    }
    this.onboardingActive = true;
    this.onboardingSkipped = false;
    this.onboardingCompleted = false;
    this.onboardingIntroShown = true;
    this.onboardingSteps = {
      dig: false,
      build: false,
      research: false,
      factory: false,
      sortie: false,
    };
    if (!this.liveBattleActive && !this.inBattle) {
      this.earlyMonsterTriggered = false;
    }
    this.writeOnboardingStorage(null);
    this.currentTool = 'dig';
    this.markBuildHintDirty();
    const spec = getOnboardingStepSpec('dig');
    audioSystem.playSfx('click');
    this.lastMessage = `📘 重播新手引導 (1/4) ${spec.shortTitle}：${spec.prompt}`;
    this.game.events.emit('cutscene:show', {
      header: `■ 新手引導 (1/4) ${spec.shortTitle}`,
      lines: [spec.commsLine],
      durationMs: 2600,
    });
    this.emitHudState();
  };

  private readonly onCustomHeroSave = (raw: CustomHeroConfig): void => {
    const clean = sanitizeCustomHeroConfig(raw);
    if (!clean) {
      this.lastMessage = '請輸入有效嘅自訂英雄名稱！';
      this.emitHudState();
      return;
    }
    this.customHero = clean;
    saveCustomHeroToStorage(clean);
    this.syncCustomHeroToRoster();
    this.syncPersonnelToEconomy();
    this.recordAchievementProgress('custom_hero_created', 1, 'set');
    const color = getCustomHeroColor(clean.colorId);
    const spec = getCustomHeroSpecial(clean.specialId);
    audioSystem.playSfx('victory');
    this.lastMessage = `★ 自訂英雄【${clean.name}】(${color.label}／${spec.name}) 已編入出擊隊伍，按 [K] 即可出戰！`;
    this.emitHudState();
  };

  private readonly onPhotoEnter = (): void => {
    if (this.inBattle || this.photoModeActive) return;
    const cam = this.cameras.main;
    this.photoModeActive = true;
    this.photoPanoramaActive = false;
    this.photoPrevCamState = {
      scrollX: cam.scrollX,
      scrollY: cam.scrollY,
      zoom: cam.zoom,
    };
    if (this.hoverMarker) this.hoverMarker.setVisible(false);
    if (this.targetMarker) this.targetMarker.setVisible(false);
    audioSystem.playSfx('click');
    this.game.events.emit('photo:state', { active: true, panorama: false });
    this.emitHudState();
  };

  private readonly onPhotoExit = (): void => {
    if (!this.photoModeActive) return;
    const cam = this.cameras.main;
    this.photoModeActive = false;
    this.photoPanoramaActive = false;
    if (this.photoPrevCamState) {
      cam.setZoom(this.photoPrevCamState.zoom);
      cam.scrollX = this.photoPrevCamState.scrollX;
      cam.scrollY = this.photoPrevCamState.scrollY;
      this.photoPrevCamState = null;
    }
    this.game.events.emit('photo:state', { active: false, panorama: false });
    this.emitHudState();
  };

  private readonly onPhotoTogglePanorama = (): void => {
    if (!this.photoModeActive) return;
    const cam = this.cameras.main;
    this.photoPanoramaActive = !this.photoPanoramaActive;
    if (this.photoPanoramaActive) {
      const worldW = this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;
      const worldH =
        GAME_CONSTANTS.SURFACE_STRIP_HEIGHT +
        this.mapSystem.height * GAME_CONSTANTS.CROSS_TILE_HEIGHT;
      const fitZoom = Phaser.Math.Clamp(
        Math.min(cam.width / worldW, cam.height / worldH) * 0.96,
        0.34,
        1.0
      );
      cam.setZoom(fitZoom);
      cam.centerOn(this.mapOriginX + worldW / 2, this.mapOriginY + worldH / 2);
    } else if (this.photoPrevCamState) {
      cam.setZoom(this.photoPrevCamState.zoom);
      cam.scrollX = this.photoPrevCamState.scrollX;
      cam.scrollY = this.photoPrevCamState.scrollY;
    }
    audioSystem.playSfx('click');
    this.game.events.emit('photo:state', {
      active: true,
      panorama: this.photoPanoramaActive,
    });
    this.emitHudState();
  };

  private triggerPngDownload(url: string, revokeAfter = false): void {
    const now = new Date();
    const pad = (n: number): string => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `secret-base-${stamp}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (revokeAfter) {
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  }

  private readonly onPhotoCapture = (): void => {
    if (!this.photoModeActive) return;
    const finishCapture = (ok: boolean): void => {
      if (ok) {
        this.cameras.main.flash(180, 255, 255, 255);
        audioSystem.playSfx('click');
        this.lastMessage = '📸 已拍攝並下載《秘密基地》PNG 截圖！';
      } else {
        audioSystem.playSfx('alert');
        this.lastMessage = '⚠ 截圖失敗，請稍後再試。';
      }
      this.onPhotoExit();
    };

    const fallbackCanvasBlob = (): void => {
      try {
        const canvas = this.game.canvas;
        if (canvas && typeof canvas.toBlob === 'function') {
          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              this.triggerPngDownload(url, true);
              finishCapture(true);
            } else {
              finishCapture(false);
            }
          }, 'image/png');
          return;
        }
        if (canvas && typeof canvas.toDataURL === 'function') {
          this.triggerPngDownload(canvas.toDataURL('image/png'), false);
          finishCapture(true);
          return;
        }
        finishCapture(false);
      } catch {
        finishCapture(false);
      }
    };

    // 等待兩幀確保 UIScene 已完全隱藏才進行渲染截圖
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!this.scene.isActive()) return;
        try {
          if (this.game.renderer && typeof this.game.renderer.snapshot === 'function') {
            this.game.renderer.snapshot(
              (snapshot: Phaser.Display.Color | HTMLImageElement) => {
                if (snapshot instanceof HTMLImageElement && snapshot.src) {
                  this.triggerPngDownload(snapshot.src, false);
                  finishCapture(true);
                } else {
                  fallbackCanvasBlob();
                }
              },
              'image/png'
            );
          } else {
            fallbackCanvasBlob();
          }
        } catch {
          fallbackCanvasBlob();
        }
      });
    });
  };

  private readonly onRearmTrap = (trapId: number): void => {
    const res = this.roomSystem.rearmTrapById(trapId, this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
      if (res.affectedTrap) {
        this.spawnPixelBurst(res.affectedTrap.tx, res.affectedTrap.ty, 'fx-gold', 5);
      }
      audioSystem.playSfx('build');
      this.rebuildRoomVisuals();
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  private readonly onRearmAllTraps = (): void => {
    const res = this.roomSystem.rearmAllTraps(this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
      audioSystem.playSfx('build');
      this.rebuildRoomVisuals();
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  private readonly onUpgradeTrap = (trapId: number): void => {
    const res = this.roomSystem.upgradeTrapById(trapId, this.economySystem.state.funds);
    if (res.ok) {
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
      if (res.affectedTrap) {
        this.spawnPixelBurst(res.affectedTrap.tx, res.affectedTrap.ty, 'fx-gold', 7);
      }
      audioSystem.playSfx('victory');
      this.rebuildRoomVisuals();
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  };

  private readonly onCyclePatrolPreset = (roomId: number): void => {
    const room = this.roomSystem.rooms.find((r) => r.id === roomId && r.type === 'security');
    const baseFloor = room ? room.ty + room.height - 1 : 1;
    const current = this.ensurePatrolRoute(roomId, baseFloor);
    const curIdx = PATROL_PRESET_CYCLE_ORDER.indexOf(current.preset);
    const nextPreset: PatrolRoutePresetId =
      PATROL_PRESET_CYCLE_ORDER[(curIdx + 1) % PATROL_PRESET_CYCLE_ORDER.length] ?? 'upper_floors';
    const nextFloors = this.resolveFloorsForPreset(nextPreset, baseFloor);
    const updated: SecurityPatrolRoute = {
      roomId,
      preset: nextPreset,
      floors: nextFloors,
      targetRoomTypes: [...PATROL_ROUTE_PRESETS[nextPreset].targetRoomTypes],
    };
    this.securityPatrolRoutes.set(roomId, updated);
    this.applyPatrolRouteToSquad(roomId, updated);
    audioSystem.playSfx('click');
    const roomLabel = room ? `保安室 #${room.id}` : '常駐保安隊';
    this.lastMessage = `🛡 【${roomLabel}】巡邏路線已切換為「${PATROL_ROUTE_PRESETS[nextPreset].label}」（${formatPatrolFloorsLabel(nextFloors)}）。`;
    this.emitHudState();
  };

  private readonly onTogglePatrolFloor = (payload: { roomId: number; floor: number }): void => {
    const { roomId, floor } = payload;
    if (!Number.isInteger(floor) || floor < 1 || floor >= this.mapSystem.height - 1) return;
    const room = this.roomSystem.rooms.find((r) => r.id === roomId && r.type === 'security');
    const baseFloor = room ? room.ty + room.height - 1 : 1;
    const route = this.ensurePatrolRoute(roomId, baseFloor);
    const idx = route.floors.indexOf(floor);
    if (idx >= 0) {
      if (route.floors.length <= 1) {
        audioSystem.playSfx('alert');
        this.lastMessage = '巡邏路線至少需要保留 1 個樓層！';
        this.emitHudState();
        return;
      }
      route.floors.splice(idx, 1);
    } else {
      route.floors.push(floor);
      route.floors.sort((a, b) => a - b);
    }
    route.preset = 'custom';
    this.securityPatrolRoutes.set(roomId, route);
    this.applyPatrolRouteToSquad(roomId, route);
    audioSystem.playSfx('click');
    const roomLabel = room ? `保安室 #${room.id}` : '常駐保安隊';
    this.lastMessage = `🛡 【${roomLabel}】已更新自訂巡邏樓層：${formatPatrolFloorsLabel(route.floors)}。`;
    this.emitHudState();
  };

  private readonly onFocusUndergroundInvasion = (): void => {
    if (this.undergroundInvaderUnits.length === 0) return;
    let leadInv = this.undergroundInvaderUnits[0]!;
    for (let i = 1; i < this.undergroundInvaderUnits.length; i += 1) {
      const cand = this.undergroundInvaderUnits[i]!;
      if (cand.ty > leadInv.ty) leadInv = cand;
    }
    this.viewingSurface = false;
    this.focusCameraSmooth(leadInv.x, leadInv.y - 20, 1.08, 'underground_invasion', 2600);
    audioSystem.playSfx('click');
  };

  private rallyUndergroundDefenders(withCameraFocus = true): number {
    if (this.undergroundInvaderUnits.length === 0) return 0;
    let leadInv = this.undergroundInvaderUnits[0]!;
    for (let i = 1; i < this.undergroundInvaderUnits.length; i += 1) {
      const cand = this.undergroundInvaderUnits[i]!;
      if (cand.ty > leadInv.ty) leadInv = cand;
    }

    // 確保留守英雄增援已派出
    this.spawnUndergroundHeroInterceptor();

    // 動員全部存活保安／戰鬥人員即時轉往入侵樓層攔截
    let ralliedCount = 0;
    for (let i = 0; i < this.ambientStaff.length; i += 1) {
      const ag = this.ambientStaff[i]!;
      if (!ag.sprite.active || ag.hp <= 0) continue;
      if (ag.behavior === 'engage' || ag.isTemporaryHero) {
        ag.sprite.setVisible(true);
        ag.shadow.setVisible(true);
        ag.interceptTargetTy = leadInv.ty;
        ag.patrolTargetTy = leadInv.ty;
        ag.pauseMs = 0;
        ag.reaction = 'engage';
        ralliedCount += 1;
      }
    }

    // 若駐守英雄 testUnit 在地底且可步行至目標格，立即趕赴攔截
    if (
      this.testUnit &&
      this.testUnit.visible &&
      this.mapSystem.canWalkOn(leadInv.tx, leadInv.ty)
    ) {
      this.moveUnitTo({ tx: leadInv.tx, ty: leadInv.ty });
      ralliedCount += 1;
    }

    if (withCameraFocus) {
      this.viewingSurface = false;
      this.focusCameraSmooth(leadInv.x, leadInv.y - 20, 1.08, 'underground_invasion', 2600);
      audioSystem.playSfx('special');
      this.lastMessage = `🛡 一鍵地底防守啟動！已派 ${Math.max(1, ralliedCount)} 名保安與留守英雄馳援 B${leadInv.ty} 攔截敵軍！`;
      this.emitHudState();
    }
    return ralliedCount;
  }

  private readonly onRallyUndergroundDefense = (): void => {
    if (this.economySystem.state.bankrupt || this.inBattle) return;
    if (this.undergroundInvaderUnits.length === 0) {
      this.lastMessage = '目前地底沒有敵軍入侵，保安小隊維持正常巡邏。';
      this.emitHudState();
      return;
    }
    this.rallyUndergroundDefenders(true);
  };

  private setupUiBridge(): void {
    this.game.events.on('hud:request', this.onHudRequest);
    this.game.events.on('tool:select', this.onToolSelect);
    this.game.events.on('speed:select', this.onSpeedSelect);
    this.game.events.on('time:skipDay', this.onSkipDay);
    this.game.events.on('difficulty:select', this.onSelectDifficulty);
    this.game.events.on('event:resolve', this.onResolveDynamicEvent);
    this.game.events.on('economy:buildFarm', this.onBuildFarm);
    this.game.events.on('economy:cycleFood', this.onCycleFood);
    this.game.events.on('facility:buildSurface', this.onBuildSurface);
    this.game.events.on('facility:demolishSurface', this.onDemolishSurface);
    this.game.events.on('facility:buildTurret', this.onBuildTurret);
    this.game.events.on('facility:demolishTurret', this.onDemolishTurret);
    this.game.events.on('giant:acquire', this.onAcquireGiant);
    this.game.events.on('giant:drillBombTest', this.onDrillBombHangar);
    this.game.events.on('research:start', this.onStartResearch);
    this.game.events.on('manage-tech:unlock', this.onUnlockManageTech);
    this.game.events.on('equipment:unlock', this.onUnlockEquipment);
    this.game.events.on('equipment:equip', this.onEquipEquipment);
    this.game.events.on('equipment:unequip', this.onUnequipEquipment);
    this.game.events.on('economy:setPricing', this.onSetPricing);
    this.game.events.on('economy:upgradeSurface', this.onUpgradeSurfaceFacility);
    this.game.events.on('morale:bonus', this.onMoraleBonus);
    this.game.events.on('production:enqueue', this.onEnqueueProduction);
    this.game.events.on('personnel:assignSecurity', this.onAssignSecurity);
    this.game.events.on('personnel:rest', this.onRestStaff);
    this.game.events.on('staff:hire', this.onHireStaff);
    this.game.events.on('life:train', this.onLifeTrain);
    this.game.events.on('life:mascotInteract', this.onLifeMascotInteract);
    this.game.events.on('life:recruitHire', this.onLifeRecruitHire);
    this.game.events.on('life:recruitRefresh', this.onLifeRecruitRefresh);
    this.game.events.on('life:upgradeOnsen', this.onLifeUpgradeOnsen);
    this.game.events.on('personnel:transform', this.onTransformUnits);
    this.game.events.on('evil:operation', this.onEvilOperation);
    this.game.events.on('spy:train', this.onSpyTrain);
    this.game.events.on('spy:dispatch', this.onSpyDispatch);
    this.game.events.on('faction:switch', this.onSwitchFaction);
    this.game.events.on('mission:select', this.onSelectMission);
    this.game.events.on('battle:startWave', this.onStartWaveBattle);
    this.game.events.on('deploy:confirm', this.onDeployConfirm);
    this.game.events.on('deploy:cancel', this.onDeployCancel);
    this.game.events.on('deploy:repairGiant', this.onDeployRepairGiant);
    this.game.events.on('battle:raidEnemyBase', this.onRaidEnemyBase);
    this.game.events.on('battle:assaultBase', this.onAssaultEnemyBase);
    this.game.events.on('battle:finished', this.onBattleFinished);
    this.game.events.on('enemyBase:finished', this.onEnemyBaseFinished);
    this.game.events.on('save:local', this.onSaveLocal);
    this.game.events.on('save:loadLocal', this.onLoadLocal);
    this.game.events.on('save:export', this.onExportSave);
    this.game.events.on('save:import', this.onImportSave);
    this.game.events.on('game:restart', this.onGameRestart);
    this.game.events.on('mission:next', this.onNextMission);
    this.game.events.on('camera:toggleSurface', this.onToggleSurfaceCamera);
    this.game.events.on('onboarding:skip', this.onOnboardingSkip);
    this.game.events.on('onboarding:replay', this.onOnboardingReplay);
    this.game.events.on('combo:sentaiTrigger', this.onTriggerSentaiFusion);
    this.game.events.on('combo:pairTrigger', this.onTriggerPairCombo);
    this.game.events.on('giant:setLoadout', this.onSetGiantMechLoadout);
    this.game.events.on('customHero:save', this.onCustomHeroSave);
    this.game.events.on('photo:enter', this.onPhotoEnter);
    this.game.events.on('photo:exit', this.onPhotoExit);
    this.game.events.on('photo:togglePanorama', this.onPhotoTogglePanorama);
    this.game.events.on('photo:capture', this.onPhotoCapture);
    this.game.events.on('hero-tech:allocate', this.onHeroTechAllocate);
    this.game.events.on('hero-tech:reset', this.onHeroTechReset);
    this.game.events.on('trap:rearm', this.onRearmTrap);
    this.game.events.on('trap:rearmAll', this.onRearmAllTraps);
    this.game.events.on('trap:upgrade', this.onUpgradeTrap);
    this.game.events.on('patrol:cyclePreset', this.onCyclePatrolPreset);
    this.game.events.on('patrol:toggleFloor', this.onTogglePatrolFloor);
    this.game.events.on('camera:focusUndergroundInvasion', this.onFocusUndergroundInvasion);
    this.game.events.on('defense:rallyUnderground', this.onRallyUndergroundDefense);
    this.game.events.on('replay:startSeed', this.onReplayStartSeed);
    this.game.events.on('replay:startRandomSeed', this.onReplayStartRandomSeed);
    this.game.events.on('replay:startDaily', this.onReplayStartDaily);
    this.game.events.on('replay:startEndless', this.onReplayStartEndless);
    this.game.events.on('replay:startCampaign', this.onReplayStartCampaign);
    this.game.events.on('replay:finishEndless', this.onReplayFinishEndless);
    this.game.events.on('settings:apply', this.onSettingsApply);
    this.game.events.on('boss:introEnd', this.onBossIntroEnd);
  }

  private teardownUiBridge(): void {
    this.game.events.off('hud:request', this.onHudRequest);
    this.game.events.off('tool:select', this.onToolSelect);
    this.game.events.off('speed:select', this.onSpeedSelect);
    this.game.events.off('time:skipDay', this.onSkipDay);
    this.game.events.off('difficulty:select', this.onSelectDifficulty);
    this.game.events.off('event:resolve', this.onResolveDynamicEvent);
    this.game.events.off('economy:buildFarm', this.onBuildFarm);
    this.game.events.off('economy:cycleFood', this.onCycleFood);
    this.game.events.off('facility:buildSurface', this.onBuildSurface);
    this.game.events.off('facility:demolishSurface', this.onDemolishSurface);
    this.game.events.off('facility:buildTurret', this.onBuildTurret);
    this.game.events.off('facility:demolishTurret', this.onDemolishTurret);
    this.game.events.off('giant:acquire', this.onAcquireGiant);
    this.game.events.off('giant:drillBombTest', this.onDrillBombHangar);
    this.game.events.off('research:start', this.onStartResearch);
    this.game.events.off('manage-tech:unlock', this.onUnlockManageTech);
    this.game.events.off('equipment:unlock', this.onUnlockEquipment);
    this.game.events.off('equipment:equip', this.onEquipEquipment);
    this.game.events.off('equipment:unequip', this.onUnequipEquipment);
    this.game.events.off('economy:setPricing', this.onSetPricing);
    this.game.events.off('economy:upgradeSurface', this.onUpgradeSurfaceFacility);
    this.game.events.off('morale:bonus', this.onMoraleBonus);
    this.game.events.off('production:enqueue', this.onEnqueueProduction);
    this.game.events.off('personnel:assignSecurity', this.onAssignSecurity);
    this.game.events.off('personnel:rest', this.onRestStaff);
    this.game.events.off('staff:hire', this.onHireStaff);
    this.game.events.off('life:train', this.onLifeTrain);
    this.game.events.off('life:mascotInteract', this.onLifeMascotInteract);
    this.game.events.off('life:recruitHire', this.onLifeRecruitHire);
    this.game.events.off('life:recruitRefresh', this.onLifeRecruitRefresh);
    this.game.events.off('life:upgradeOnsen', this.onLifeUpgradeOnsen);
    this.game.events.off('personnel:transform', this.onTransformUnits);
    this.game.events.off('evil:operation', this.onEvilOperation);
    this.game.events.off('spy:train', this.onSpyTrain);
    this.game.events.off('spy:dispatch', this.onSpyDispatch);
    this.game.events.off('faction:switch', this.onSwitchFaction);
    this.game.events.off('mission:select', this.onSelectMission);
    this.game.events.off('battle:startWave', this.onStartWaveBattle);
    this.game.events.off('deploy:confirm', this.onDeployConfirm);
    this.game.events.off('deploy:cancel', this.onDeployCancel);
    this.game.events.off('deploy:repairGiant', this.onDeployRepairGiant);
    this.game.events.off('battle:raidEnemyBase', this.onRaidEnemyBase);
    this.game.events.off('battle:assaultBase', this.onAssaultEnemyBase);
    this.game.events.off('battle:finished', this.onBattleFinished);
    this.game.events.off('enemyBase:finished', this.onEnemyBaseFinished);
    this.game.events.off('save:local', this.onSaveLocal);
    this.game.events.off('save:loadLocal', this.onLoadLocal);
    this.game.events.off('save:export', this.onExportSave);
    this.game.events.off('save:import', this.onImportSave);
    this.game.events.off('game:restart', this.onGameRestart);
    this.game.events.off('mission:next', this.onNextMission);
    this.game.events.off('camera:toggleSurface', this.onToggleSurfaceCamera);
    this.game.events.off('onboarding:skip', this.onOnboardingSkip);
    this.game.events.off('onboarding:replay', this.onOnboardingReplay);
    this.game.events.off('combo:sentaiTrigger', this.onTriggerSentaiFusion);
    this.game.events.off('combo:pairTrigger', this.onTriggerPairCombo);
    this.game.events.off('giant:setLoadout', this.onSetGiantMechLoadout);
    this.game.events.off('customHero:save', this.onCustomHeroSave);
    this.game.events.off('photo:enter', this.onPhotoEnter);
    this.game.events.off('photo:exit', this.onPhotoExit);
    this.game.events.off('photo:togglePanorama', this.onPhotoTogglePanorama);
    this.game.events.off('photo:capture', this.onPhotoCapture);
    this.game.events.off('hero-tech:allocate', this.onHeroTechAllocate);
    this.game.events.off('hero-tech:reset', this.onHeroTechReset);
    this.game.events.off('trap:rearm', this.onRearmTrap);
    this.game.events.off('trap:rearmAll', this.onRearmAllTraps);
    this.game.events.off('trap:upgrade', this.onUpgradeTrap);
    this.game.events.off('patrol:cyclePreset', this.onCyclePatrolPreset);
    this.game.events.off('patrol:toggleFloor', this.onTogglePatrolFloor);
    this.game.events.off('camera:focusUndergroundInvasion', this.onFocusUndergroundInvasion);
    this.game.events.off('defense:rallyUnderground', this.onRallyUndergroundDefense);
    this.game.events.off('replay:startSeed', this.onReplayStartSeed);
    this.game.events.off('replay:startRandomSeed', this.onReplayStartRandomSeed);
    this.game.events.off('replay:startDaily', this.onReplayStartDaily);
    this.game.events.off('replay:startEndless', this.onReplayStartEndless);
    this.game.events.off('replay:startCampaign', this.onReplayStartCampaign);
    this.game.events.off('replay:finishEndless', this.onReplayFinishEndless);
    this.game.events.off('settings:apply', this.onSettingsApply);
    this.game.events.off('boss:introEnd', this.onBossIntroEnd);
  }

  /**
   * 地質層貼圖解析：優先指向 Batch 24 四層 16 變體無縫 Wang 厚塗磚表（tile-art-*-wang），
   * 並依序保留 -rich／-dark／標準版／程式生成地質磚作為 fallback。
   */
  private getGeologyTextureKey(geology: GeologyType, tx?: number, ty?: number): string {
    switch (geology) {
      case 'soft':
        return this.textures.exists('tile-art-soft-wang')
          ? 'tile-art-soft-wang'
          : this.textures.exists('tile-art-soft-rich')
            ? 'tile-art-soft-rich'
            : this.textures.exists('tile-art-soft-dark')
              ? 'tile-art-soft-dark'
              : this.textures.exists('tile-art-soft')
                ? 'tile-art-soft'
                : 'tile-soft';
      case 'hard':
        return this.textures.exists('tile-art-hard-wang')
          ? 'tile-art-hard-wang'
          : this.textures.exists('tile-art-hard-rich')
            ? 'tile-art-hard-rich'
            : this.textures.exists('tile-art-hard-dark')
              ? 'tile-art-hard-dark'
              : this.textures.exists('tile-art-hard')
                ? 'tile-art-hard'
                : 'tile-hard';
      case 'rock':
        return this.textures.exists('tile-art-rock-wang')
          ? 'tile-art-rock-wang'
          : this.textures.exists('tile-art-rock-rich')
            ? 'tile-art-rock-rich'
            : this.textures.exists('tile-art-rock-dark')
              ? 'tile-art-rock-dark'
              : this.textures.exists('tile-art-rock')
                ? 'tile-art-rock'
                : 'tile-rock';
      case 'bedrock':
        return this.textures.exists('tile-art-bedrock-wang')
          ? 'tile-art-bedrock-wang'
          : this.textures.exists('tile-art-bedrock-rich')
            ? 'tile-art-bedrock-rich'
            : this.textures.exists('tile-art-bedrock-dark')
              ? 'tile-art-bedrock-dark'
              : this.textures.exists('tile-art-bedrock')
                ? 'tile-art-bedrock'
                : 'tile-bedrock';
      case 'excavated': {
        if (tx !== undefined && ty !== undefined && this.spaceClassification) {
          const kind = this.spaceClassification.kindGrid[ty]?.[tx] ?? null;
          if (kind === 'connected') {
            const cVar = getConnectedCorridorVariant(tx, ty);
            const cKey = `tile-space-connected-${cVar}`;
            if (this.textures.exists(cKey)) return cKey;
          } else if (kind === 'cave') {
            const v = this.spaceClassification.caveVariantGrid[ty]?.[tx] ?? 0;
            const vKey = `tile-cave-v${v}`;
            if (this.textures.exists(vKey)) return vKey;
          }
        }
        return 'tile-excavated';
      }
    }
  }

  private resolveStructureVisual(
    structure: StructureType,
    tx: number,
    ty: number
  ): { key: string; frame?: string; flipX: boolean } {
    if (structure === 'corridor') {
      // 批26修正（2027-01-02 用戶指示）：走廊結構格同已挖掘連通格統一用
      // tile-space-connected 金屬走廊磚（同格 variant 一致，overlay 同底圖完全重合無縫）。
      // 舊 struct-art-corridor PNG 係另一套風格兼帶洋紅殘邊，唔再用於走廊。
      const cKey = `tile-space-connected-${getConnectedCorridorVariant(tx, ty)}`;
      if (this.textures.exists(cKey)) {
        return { key: cKey, flipX: false };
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
              : 'shaft-mid';
        return tex.has(desiredFrame)
          ? { key: 'struct-art-elevator', frame: desiredFrame, flipX: false }
          : { key: 'struct-art-elevator', flipX: false };
      }
      return { key: 'struct-elevator', flipX: false };
    }

    return { key: `struct-${structure}`, flipX: false };
  }

  /**
   * 保持原圖（或子影格）長寬比，以 cover 模式等比縮放並置中裁切填滿指定矩形（不拉長不壓扁）。
   */
  private applyCoverCropToImage(
    img: Phaser.GameObjects.Image,
    targetW: number,
    targetH: number,
    verticalAlign: 'center' | 'bottom' | 'top' = 'center'
  ): void {
    img.setCrop();
    const srcW = Math.max(1, img.frame?.width ?? img.width);
    const srcH = Math.max(1, img.frame?.height ?? img.height);
    const scale = Math.max(targetW / srcW, targetH / srcH);
    const cropW = Math.min(srcW, targetW / scale);
    const cropH = Math.min(srcH, targetH / scale);
    const cropX = Math.max(0, (srcW - cropW) * 0.5);
    const cropY =
      verticalAlign === 'top'
        ? 0
        : verticalAlign === 'bottom'
          ? Math.max(0, srcH - cropH)
          : Math.max(0, (srcH - cropH) * 0.5);

    img.setScale(scale, scale);
    img.setCrop(cropX, cropY, cropW, cropH);

    if (verticalAlign !== 'center') {
      const croppedCenterY = cropY + cropH * 0.5;
      const frameCenterY = srcH * 0.5;
      img.y += (frameCenterY - croppedCenterY) * scale;
    }
  }

  private applyStructureSpriteVisual(
    sprite: Phaser.GameObjects.Image,
    structure: StructureType,
    tx: number,
    ty: number
  ): void {
    const spec = this.resolveStructureVisual(structure, tx, ty);
    sprite.setCrop();
    if (spec.frame !== undefined) {
      sprite.setTexture(spec.key, spec.frame);
    } else {
      sprite.setTexture(spec.key);
    }
    sprite.setFlipX(spec.flipX);
    // 批25重畫：所有結構件（含 5 格正方形升降機精靈表）直接 1:1 等比貼齊 72x72，唔再做 cover 裁切變形
    sprite.setDisplaySize(
      GAME_CONSTANTS.CROSS_TILE_WIDTH,
      GAME_CONSTANTS.CROSS_TILE_HEIGHT
    );
  }

  /**
   * 批25：同步單格升降機槽前遮罩（shaft-fg，只繪左右鋼柱與上下薄梁，中央 100% 透明，depth 高過 staff/英雄）
   */
  private syncElevatorForegroundAt(tx: number, ty: number): void {
    const existing = this.elevatorFgSprites[ty]?.[tx] ?? null;
    const tile = this.mapSystem.getTile(tx, ty);
    const hasFgTex =
      this.textures.exists('struct-art-elevator') &&
      this.textures.get('struct-art-elevator').has('shaft-fg');
    if (!tile || tile.structure !== 'elevator' || !hasFgTex || !this.elevatorForegroundLayer) {
      if (existing) {
        existing.destroy();
        if (this.elevatorFgSprites[ty]) this.elevatorFgSprites[ty][tx] = null;
      }
      return;
    }
    if (existing) return;
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const fgImg = this.add
      .image(pos.x, pos.y, 'struct-art-elevator', 'shaft-fg')
      .setOrigin(0.5, 0.5)
      .setDisplaySize(
        GAME_CONSTANTS.CROSS_TILE_WIDTH,
        GAME_CONSTANTS.CROSS_TILE_HEIGHT
      );
    this.elevatorForegroundLayer.add(fgImg);
    if (this.elevatorFgSprites[ty]) this.elevatorFgSprites[ty][tx] = fgImg;
  }

  /**
   * 批25：同步指定井道列 (tx) 嘅獨立升降機廂體（cabin，位於井道背景之上、單位之下）
   */
  private syncElevatorCabinForColumn(tx: number): void {
    if (!this.elevatorCabinLayer) return;
    const hasCabinTex =
      this.textures.exists('struct-art-elevator') &&
      this.textures.get('struct-art-elevator').has('cabin');
    if (!hasCabinTex) return;

    const elevRows: number[] = [];
    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      if (this.mapSystem.getTile(tx, ty)?.structure === 'elevator') {
        elevRows.push(ty);
      }
    }
    const existing = this.elevatorCabins.get(tx);
    if (elevRows.length === 0) {
      if (existing) {
        existing.tween?.stop();
        existing.sprite.destroy();
        this.elevatorCabins.delete(tx);
      }
      return;
    }

    if (!existing) {
      // 閒置預設停喺 B1（如有）或最頂層井道
      const defaultTy = elevRows.includes(1) ? 1 : elevRows[0]!;
      const pos = crossTileToWorld(tx, defaultTy, this.mapOriginX, this.mapOriginY);
      const cabinImg = this.add
        .image(pos.x, pos.y, 'struct-art-elevator', 'cabin')
        .setOrigin(0.5, 0.5)
        .setDisplaySize(
          GAME_CONSTANTS.CROSS_TILE_WIDTH,
          GAME_CONSTANTS.CROSS_TILE_HEIGHT
        );
      this.elevatorCabinLayer.add(cabinImg);
      this.elevatorCabins.set(tx, {
        sprite: cabinImg,
        currentTy: defaultTy,
        targetTy: defaultTy,
        moving: false,
        tween: null,
      });
      return;
    }

    if (!elevRows.includes(existing.currentTy)) {
      let nearestTy = elevRows[0]!;
      let bestDist = Math.abs(nearestTy - existing.currentTy);
      for (const r of elevRows) {
        const d = Math.abs(r - existing.currentTy);
        if (d < bestDist) {
          bestDist = d;
          nearestTy = r;
        }
      }
      existing.tween?.stop();
      existing.tween = null;
      existing.currentTy = nearestTy;
      existing.targetTy = nearestTy;
      existing.moving = false;
      const pos = crossTileToWorld(tx, nearestTy, this.mapOriginX, this.mapOriginY);
      existing.sprite.setPosition(pos.x, pos.y);
    }
  }

  /**
   * 批26：以固定速率逐幀驅動升降機廂體，確保所有乘梯員工與廂體 y 嚴格同步（零脫節／零瞬移）
   */
  private updateElevatorCabins(delta: number): void {
    if (this.elevatorCabins.size === 0) return;
    const dt = Math.min(0.12, Math.max(0, delta * 0.001));
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const baseCabinCenterY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + th * 0.5;

    for (const [shaftTx, entry] of this.elevatorCabins.entries()) {
      // 若英雄正以 tween 控制此廂體，讓位給英雄 tween
      if (entry.tween && entry.tween.isPlaying()) {
        entry.moving = true;
        continue;
      }

      // 優先服務已在廂內 riding 嘅乘客；其次服務喺 doorway 等待 boarding 嘅乘客
      let desiredTy: number | null = null;
      let hasRider = false;
      let bestRiderDist = Infinity;
      for (let i = 0; i < this.ambientStaff.length; i += 1) {
        const ag = this.ambientStaff[i]!;
        if (!ag.sprite.visible || ag.hp <= 0) continue;
        const plan = ag.elevatorPlan;
        if (plan.isStairs || plan.elevatorTx !== shaftTx) continue;
        if (plan.state === 'riding') {
          hasRider = true;
          const destY = baseCabinCenterY + plan.toTy * th;
          const dist = Math.abs(destY - entry.sprite.y);
          if (dist < bestRiderDist) {
            bestRiderDist = dist;
            desiredTy = plan.toTy;
          }
        }
      }

      if (!hasRider) {
        for (let i = 0; i < this.ambientStaff.length; i += 1) {
          const ag = this.ambientStaff[i]!;
          if (!ag.sprite.visible || ag.hp <= 0) continue;
          const plan = ag.elevatorPlan;
          if (plan.isStairs || plan.elevatorTx !== shaftTx) continue;
          if (plan.state === 'boarding') {
            desiredTy = plan.fromTy;
            break;
          }
        }
      }

      if (desiredTy === null) {
        entry.moving = false;
        continue;
      }

      entry.targetTy = desiredTy;
      const targetY = baseCabinCenterY + desiredTy * th;
      const dy = targetY - entry.sprite.y;
      if (Math.abs(dy) <= 0.75) {
        entry.sprite.y = targetY;
        entry.currentTy = desiredTy;
        entry.moving = false;
        continue;
      }

      const speedPxPerSec = hasRider ? 115 : 135;
      const maxStep = speedPxPerSec * dt;
      if (Math.abs(dy) <= maxStep) {
        entry.sprite.y = targetY;
        entry.currentTy = desiredTy;
        entry.moving = false;
      } else {
        entry.sprite.y += Math.sign(dy) * maxStep;
        entry.currentTy = Math.round((entry.sprite.y - baseCabinCenterY) / th);
        entry.moving = true;
      }
    }
  }

  /**
   * 統一空間連通刷新入口：合併同一幀／同一批所有地質、結構、房間變動，
   * 並於 Phaser PRE_RENDER（實際繪製前）或同步讀取前一次過 flush，確保 0 幀顯示舊分類啡格。
   */
  private markSpaceConnectionsDirty(): void {
    this.spaceConnectionsDirty = true;
    this.buildHintDirty = true;
  }

  private markBuildHintDirty(): void {
    this.buildHintDirty = true;
  }

  private flushSpaceConnectionsIfDirty(): void {
    if (this.spaceConnectionsDirty) {
      this.spaceConnectionsDirty = false;
      this.buildHintDirty = false;
      this.recomputeSpaceConnectionsAndRefresh();
    } else if (this.buildHintDirty) {
      this.buildHintDirty = false;
      this.rebuildBuildHintOverlay();
    }
  }

  private recomputeSpaceClassificationOnly(): SpaceClassificationResult {
    this.spaceClassification = classifySpaceConnections({
      width: this.mapSystem.width,
      height: this.mapSystem.height,
      seed: this.mapSystem.seed,
      getTile: (tx, ty) => this.mapSystem.getTile(tx, ty),
      hasRoomAt: (tx, ty) => this.roomSystem.getRoomAt(tx, ty) !== null,
    });
    return this.spaceClassification;
  }

  private recomputeSpaceConnectionsAndRefresh(): void {
    this.recomputeSpaceClassificationOnly();

    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      const row = this.tileSprites[ty];
      if (!row) continue;
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tile = this.mapSystem.getTile(tx, ty);
        if (!tile || tile.geology !== 'excavated') continue;
        const sprite = row[tx];
        if (!sprite) continue;
        const desiredKey = this.getGeologyTextureKey('excavated', tx, ty);
        if (sprite.texture.key !== desiredKey) {
          sprite.setTexture(desiredKey);
          this.applyTileSpriteLayout(sprite, 'excavated', tx, ty);
        }
      }
    }

    this.rebuildExcavationEdgeShadows();
    this.rebuildBuildHintOverlay();
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dashLen: number,
    gapLen: number
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const total = Math.hypot(dx, dy);
    if (total <= 0) return;
    const ux = dx / total;
    const uy = dy / total;
    const step = dashLen + gapLen;
    for (let dist = 0; dist < total; dist += step) {
      const segEnd = Math.min(dist + dashLen, total);
      g.lineBetween(
        x1 + ux * dist,
        y1 + uy * dist,
        x1 + ux * segEnd,
        y1 + uy * segEnd
      );
    }
  }

  private drawDashedRect(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    dashLen = 7,
    gapLen = 5
  ): void {
    this.drawDashedLine(g, x, y, x + w, y, dashLen, gapLen);
    this.drawDashedLine(g, x + w, y, x + w, y + h, dashLen, gapLen);
    this.drawDashedLine(g, x + w, y + h, x, y + h, dashLen, gapLen);
    this.drawDashedLine(g, x, y + h, x, y, dashLen, gapLen);
  }

  /**
   * 批26 空間連接：建造工具模式（dig/corridor/stairs/elevator/room:* /trap:*）時，
   * 於已挖掘且可建造空地格繪製清晰虛線提示框；move/repair/demolish/damage_test 模式完全隱藏無殘影。
   */
  private rebuildBuildHintOverlay(): void {
    if (!this.buildHintGraphics) return;
    const g = this.buildHintGraphics;
    g.clear();

    if (this.inBattle || !isBuildToolMode(this.currentTool)) {
      g.setVisible(false);
      this.lastBuildHintTileCount = 0;
      return;
    }

    g.setVisible(true);
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const baseOx = this.mapOriginX;
    const baseOy = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;
    const inset = 5;
    let count = 0;

    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tile = this.mapSystem.getTile(tx, ty);
        if (!tile || tile.geology !== 'excavated') continue;
        if (tile.structure !== 'none') continue;
        if (this.roomSystem.getRoomAt(tx, ty) !== null) continue;
        if (this.roomSystem.getTrapAt(tx, ty) !== null) continue;

        const x = baseOx + tx * tw + inset;
        const y = baseOy + ty * th + inset;
        const rw = tw - inset * 2;
        const rh = th - inset * 2;

        // 暗底描邊令淺色金屬走廊與深色洞穴背景同樣清晰可讀
        g.lineStyle(3, PALETTE_HEX.VOID_BLACK, 0.55);
        this.drawDashedRect(g, x, y, rw, rh, 7, 5);
        g.lineStyle(1.5, PALETTE_HEX.CYBER_CYAN, 0.92);
        this.drawDashedRect(g, x, y, rw, rh, 7, 5);
        count += 1;
      }
    }
    this.lastBuildHintTileCount = count;
  }

  private rebuildExcavationEdgeShadows(): void {
    if (!this.excavationEdgeGraphics) return;
    const g = this.excavationEdgeGraphics;
    g.clear();
    const mg = this.metallicEdgeGraphics;
    if (mg) mg.clear();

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
        const kind = this.spaceClassification?.kindGrid[ty]?.[tx] ?? 'cave';

        if (kind === 'connected' && mg) {
          // 連通基地空間↔未挖掘泥土：繪製金屬裝甲牆邊收口（無啡泥滲入），相鄰連通格則全開連續
          if (topTile && topTile.geology !== 'excavated') {
            mg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.55);
            mg.fillRect(x, y - 3, tw, 3);
            mg.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
            mg.fillRect(x, y, tw, 3);
            mg.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.75);
            mg.fillRect(x, y + 2, tw, 1);
          }
          if (bottomTile && bottomTile.geology !== 'excavated') {
            mg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.55);
            mg.fillRect(x, y + th, tw, 3);
            mg.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
            mg.fillRect(x, y + th - 2, tw, 2);
          }
          if (leftTile && leftTile.geology !== 'excavated') {
            mg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.55);
            mg.fillRect(x - 3, y, 3, th);
            mg.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
            mg.fillRect(x, y, 5, th);
            mg.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
            mg.fillRect(x + 1, y + 2, 3, th - 4);
            mg.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.9);
            mg.fillRect(x + 4, y + 2, 1, th - 4);
            mg.fillStyle(PALETTE_HEX.SILVER_MIST, 0.65);
            mg.fillRect(x + 2, y + 10, 1, 2);
            mg.fillRect(x + 2, y + th - 16, 1, 2);
          }
          if (rightTile && rightTile.geology !== 'excavated') {
            mg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.55);
            mg.fillRect(x + tw, y, 3, th);
            mg.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
            mg.fillRect(x + tw - 5, y, 5, th);
            mg.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
            mg.fillRect(x + tw - 4, y + 2, 3, th - 4);
            mg.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.9);
            mg.fillRect(x + tw - 5, y + 2, 1, th - 4);
            mg.fillStyle(PALETTE_HEX.SILVER_MIST, 0.65);
            mg.fillRect(x + tw - 3, y + 10, 1, 2);
            mg.fillRect(x + tw - 3, y + th - 16, 1, 2);
          }
        } else {
          // 未連通洞穴↔未開挖泥岩：保留自然深褐凹槽陰影
          if (topTile && topTile.geology !== 'excavated') {
            g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.28);
            g.fillRect(x, y - 3, tw, 3);
            g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.72);
            g.fillRect(x, y, tw, 2);
            g.fillStyle(PALETTE_HEX.EARTH_MID, 0.3);
            g.fillRect(x + 4, y + 2, tw - 8, 1);
          }
          if (bottomTile && bottomTile.geology !== 'excavated') {
            g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.28);
            g.fillRect(x, y + th, tw, 3);
            g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.72);
            g.fillRect(x, y + th - 2, tw, 2);
            g.fillStyle(PALETTE_HEX.EARTH_MID, 0.3);
            g.fillRect(x + 4, y + th - 3, tw - 8, 1);
          }
          if (leftTile && leftTile.geology !== 'excavated') {
            g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.28);
            g.fillRect(x - 3, y, 3, th);
            g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.72);
            g.fillRect(x, y, 2, th);
            g.fillStyle(PALETTE_HEX.EARTH_MID, 0.28);
            g.fillRect(x + 2, y + 4, 1, th - 8);
          }
          if (rightTile && rightTile.geology !== 'excavated') {
            g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.28);
            g.fillRect(x + tw, y, 3, th);
            g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.72);
            g.fillRect(x + tw - 2, y, 2, th);
            g.fillStyle(PALETTE_HEX.EARTH_MID, 0.28);
            g.fillRect(x + tw - 3, y + 4, 1, th - 8);
          }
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

  /**
   * 低頻平滑空間噪點（約 3–4 格尺度），為大面積未開挖地層製造自然濕度／礦質明暗起伏，唔會出現棋盤格。
   */
  private sampleGeologyToneNoise(tx: number, ty: number, scale: number, salt: number): number {
    const sx = tx / scale;
    const sy = ty / scale;
    const ix = Math.floor(sx);
    const iy = Math.floor(sy);
    const fx = sx - ix;
    const fy = sy - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const n00 = (this.hashCell(ix, iy, salt) & 0xffff) / 65535;
    const n10 = (this.hashCell(ix + 1, iy, salt) & 0xffff) / 65535;
    const n01 = (this.hashCell(ix, iy + 1, salt) & 0xffff) / 65535;
    const n11 = (this.hashCell(ix + 1, iy + 1, salt) & 0xffff) / 65535;
    const top = n00 + (n10 - n00) * ux;
    const bot = n01 + (n11 - n01) * ux;
    return top + (bot - top) * uy;
  }

  /**
   * 依地底深度與低頻地質明暗帶套用溫和冷暖微調，打破大面積平鋪均質感同時保留四層分層可讀性。
   */
  private getDepthGeologyTint(tx: number, ty: number): number {
    const t = Phaser.Math.Clamp(ty / Math.max(1, this.mapSystem.height - 1), 0, 1);
    const broadLum = (this.sampleGeologyToneNoise(tx, ty, 3.6, 401) - 0.5) * 24;
    const warmDrift = (this.sampleGeologyToneNoise(tx, ty, 5.2, 509) - 0.5) * 10;
    const micro = (this.hashCell(tx, ty, 3) % 7) - 3;
    const r = Phaser.Math.Clamp(
      Math.round(Phaser.Math.Linear(252, 212, t) + broadLum + warmDrift + micro),
      168,
      255
    );
    const g = Phaser.Math.Clamp(
      Math.round(Phaser.Math.Linear(250, 216, t) + broadLum + micro),
      170,
      255
    );
    const b = Phaser.Math.Clamp(
      Math.round(Phaser.Math.Linear(246, 232, t) + broadLum - warmDrift * 0.6 + micro),
      176,
      255
    );
    return (r << 16) | (g << 8) | b;
  }

  /**
   * 柔化未開挖地質層之間嘅方格接縫（唔影響已開挖邊界辨識），移除舊版每 3 層固定直線陰影以免強化週期感。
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

    const isWangTiled =
      sprite.texture.key.endsWith('-wang') && sprite.texture.has('wang-0');
    const isRichSubTiled =
      !isWangTiled && sprite.texture.key.endsWith('-rich') && sprite.texture.has('sub-0-0');
    if (isWangTiled) {
      // 2-color Edge Wang 非周期無縫平鋪：每條水平／垂直邊界由決定性雜湊決定顏色，保證 100% 邊緣連續且零週期重複
      const n = this.hashCell(tx, ty, 101) & 1;
      const s = this.hashCell(tx, ty + 1, 101) & 1;
      const w = this.hashCell(tx, ty, 211) & 1;
      const e = this.hashCell(tx + 1, ty, 211) & 1;
      const wangIdx = (n << 3) | (e << 2) | (s << 1) | w;
      sprite.setFrame(`wang-${wangIdx}`);
      sprite.setFlip(false, false);
    } else if (isRichSubTiled) {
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

  /**
   * Batch 24：喺未開挖地層格決定性疊加非周期厚塗細節（裂紋／礦脈／礫石／細根，約 28% 格），
   * 嚴格限於格子內縮安全區並於挖掘／建房時同步清除，絕唔會滲出至已開挖走廊或房間。
   */
  private syncGeologyDetailAt(tx: number, ty: number): void {
    const existing = this.geologyDetailSprites[ty]?.[tx] ?? null;
    if (existing) {
      existing.destroy();
      if (this.geologyDetailSprites[ty]) this.geologyDetailSprites[ty][tx] = null;
    }

    if (!this.textures.exists('tile-geology-decals')) return;

    const tileData = this.mapSystem.getTile(tx, ty);
    if (!tileData || tileData.geology === 'excavated' || tileData.structure !== 'none') return;
    if (this.roomSystem.getRoomAt(tx, ty)) return;
    if (this.undergroundPropSprites[ty]?.[tx]) return;

    // 約 28% 格疊加細節，基岩邊界降為 20% 保持沉穩收邊
    const densityThreshold = tileData.geology === 'bedrock' ? 20 : 28;
    if (this.hashCell(tx, ty, 307) % 100 >= densityThreshold) return;

    let pool: readonly number[];
    switch (tileData.geology) {
      case 'soft':
        pool = [0, 1, 2, 3, 6, 7];
        break;
      case 'hard':
        pool = [2, 3, 4, 5, 6, 7, 10, 11];
        break;
      case 'rock':
        pool = [8, 9, 10, 11, 12, 13];
        break;
      case 'bedrock':
        pool = [8, 9, 14, 15];
        break;
      default:
        return;
    }
    const frame = pool[this.hashCell(tx, ty, 313) % pool.length]!;
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const sizePx = 58 + (this.hashCell(tx, ty, 331) % 11);
    const jitterX = (this.hashCell(tx, ty, 347) % 7) - 3;
    const jitterY = (this.hashCell(tx, ty, 353) % 7) - 3;
    const flipX = (this.hashCell(tx, ty, 367) & 1) === 1;
    const isIsotropic = tileData.geology === 'rock' || tileData.geology === 'bedrock';
    const flipY = isIsotropic && (this.hashCell(tx, ty, 373) & 1) === 1;
    const angle = isIsotropic ? ((this.hashCell(tx, ty, 383) & 3) * 90) : 0;

    const decal = this.add.image(
      pos.x + jitterX,
      pos.y + jitterY,
      'tile-geology-decals',
      frame
    );
    decal.setOrigin(0.5, 0.5);
    decal.setDisplaySize(sizePx, sizePx);
    decal.setFlip(flipX, flipY);
    decal.setAngle(angle);
    decal.setDepth(1260);
    decal.setTint(this.getDepthGeologyTint(tx, ty));
    const alphaPct = 58 + (this.hashCell(tx, ty, 397) % 21);
    decal.setAlpha(alphaPct / 100);

    if (this.geologyDetailSprites[ty]) {
      this.geologyDetailSprites[ty][tx] = decal;
    }
  }

  private getSurfaceGroundY(): number {
    return this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT - 10;
  }

  /**
   * 地面帶背景（2592x340 城市全景鏡像無縫日景＋輕微橫向視差＋1024x72 草皮／表土剖面過渡條＋地下層數標尺）
   * 保留舊版山城背景（bg-sky-mountain-city）與程式天空／草皮條作為 fallback。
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

    // 優先使用純遠景山城剪影（bg-sky-mountain-city），避免前景出現農田／溫泉招牌／醫院建築令玩家誤以為預置設施；
    // 缺圖時才 fallback 至日景全景或程式天空背景。
    const hasCleanSkyline = this.textures.exists('bg-sky-mountain-city');
    const hasDaylightSky = this.textures.exists('bg-sky-daylight');
    const hasBgArt = hasCleanSkyline || hasDaylightSky;
    if (hasCleanSkyline) {
      this.surfaceSkyTile = this.add
        .tileSprite(ox, oy, totalW, surfH, 'bg-sky-mountain-city')
        .setOrigin(0, 0);
      this.surfaceBgLayer.add(this.surfaceSkyTile);
    } else if (hasDaylightSky) {
      this.surfaceSkyTile = this.add
        .tileSprite(ox, oy, totalW, surfH, 'bg-sky-daylight')
        .setOrigin(0, 0)
        .setAlpha(0.55);
      this.surfaceBgLayer.add(this.surfaceSkyTile);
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

  private resolveSurfaceSlotAssignments(): Map<
    number,
    {
      key: string;
      kind: 'facility' | 'farm' | 'farm_queue';
      facilityId?: number;
      type: SurfaceFacilityId;
      constructing: boolean;
    }
  > {
    const slotMap = new Map<
      number,
      {
        key: string;
        kind: 'facility' | 'farm' | 'farm_queue';
        facilityId?: number;
        type: SurfaceFacilityId;
        constructing: boolean;
      }
    >();

    const pickFreeSlot = (type: SurfaceFacilityId): number | null => {
      for (let s = 0; s < MAX_SURFACE_FACILITIES; s += 1) {
        if (!slotMap.has(s) && isSurfaceFacilityAllowedInSlot(type, s)) return s;
      }
      for (let s = 0; s < MAX_SURFACE_FACILITIES; s += 1) {
        if (!slotMap.has(s)) return s;
      }
      return null;
    };

    // 1. 先安放已有明確 slot 記錄嘅設施（新存檔與互動放置）
    const unslottedFacilities: typeof this.facilitySystem.surface = [];
    for (const s of this.facilitySystem.surface) {
      if (
        typeof s.slot === 'number' &&
        s.slot >= 0 &&
        s.slot < MAX_SURFACE_FACILITIES &&
        !slotMap.has(s.slot)
      ) {
        slotMap.set(s.slot, {
          key: `surf-${s.id}`,
          kind: 'facility',
          facilityId: s.id,
          type: s.type,
          constructing: false,
        });
      } else {
        unslottedFacilities.push(s);
      }
    }

    // 2. 已完工農田（優先使用 farmSlots，舊存檔冇記錄就按順序補位）
    const savedFarmSlots = Array.isArray(this.economySystem.state.farmSlots)
      ? this.economySystem.state.farmSlots
      : [];
    let placedFarms = 0;
    for (let i = 0; i < this.economySystem.state.farmCount; i += 1) {
      const explicitSlot = savedFarmSlots[i];
      if (
        typeof explicitSlot === 'number' &&
        explicitSlot >= 0 &&
        explicitSlot < MAX_SURFACE_FACILITIES &&
        !slotMap.has(explicitSlot)
      ) {
        slotMap.set(explicitSlot, {
          key: `farm-${explicitSlot}`,
          kind: 'farm',
          type: 'farm',
          constructing: false,
        });
        placedFarms += 1;
      }
    }

    // 3. 建造中農田（優先使用 item.slot）
    const unslottedFarmQueue: number[] = [];
    for (let i = 0; i < this.economySystem.state.farmQueue.length; i += 1) {
      const q = this.economySystem.state.farmQueue[i]!;
      if (
        typeof q.slot === 'number' &&
        q.slot >= 0 &&
        q.slot < MAX_SURFACE_FACILITIES &&
        !slotMap.has(q.slot)
      ) {
        slotMap.set(q.slot, {
          key: `farm-q-${q.id}`,
          kind: 'farm_queue',
          type: 'farm',
          constructing: true,
        });
      } else {
        unslottedFarmQueue.push(i);
      }
    }

    // 4. 舊存檔補位：未記錄 slot 嘅設施與農田依區域優先、再依序分配空位
    for (const s of unslottedFacilities) {
      const free = pickFreeSlot(s.type);
      if (free === null) break;
      s.slot = free;
      slotMap.set(free, {
        key: `surf-${s.id}`,
        kind: 'facility',
        facilityId: s.id,
        type: s.type,
        constructing: false,
      });
    }
    while (placedFarms < this.economySystem.state.farmCount) {
      const free = pickFreeSlot('farm');
      if (free === null) break;
      if (!Array.isArray(this.economySystem.state.farmSlots)) {
        this.economySystem.state.farmSlots = [];
      }
      this.economySystem.state.farmSlots.push(free);
      slotMap.set(free, {
        key: `farm-${free}`,
        kind: 'farm',
        type: 'farm',
        constructing: false,
      });
      placedFarms += 1;
    }
    for (const qi of unslottedFarmQueue) {
      const q = this.economySystem.state.farmQueue[qi]!;
      const free = pickFreeSlot('farm');
      if (free === null) break;
      q.slot = free;
      slotMap.set(free, {
        key: `farm-q-${q.id}`,
        kind: 'farm_queue',
        type: 'farm',
        constructing: true,
      });
    }

    return slotMap;
  }

  private pointerToSurfaceSlot(pointer: Phaser.Input.Pointer): number | null {
    const cam = this.cameras.main;
    const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
    const groundY = this.getSurfaceGroundY();
    if (worldPt.y < this.mapOriginY || worldPt.y > groundY + 26) return null;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const leftSlotStart = centerTx - 11;
    const slot = Math.floor((worldPt.x - (this.mapOriginX + leftSlotStart * tw)) / tw);
    if (slot < 0 || slot >= MAX_SURFACE_FACILITIES) return null;
    return slot;
  }

  private tryPlaceSurfaceAtSlot(slot: number): void {
    const type = this.pendingSurfaceBuildType;
    if (!type) return;

    const def = SURFACE_FACILITIES[type];
    const slotMap = this.resolveSurfaceSlotAssignments();
    if (slotMap.has(slot)) {
      audioSystem.playSfx('alert');
      this.lastMessage = '🚫 該地面空位已有建築，請點擊其他高亮空位（ESC／右鍵取消）。';
      this.emitHudState();
      return;
    }
    if (!isSurfaceFacilityAllowedInSlot(type, slot)) {
      audioSystem.playSfx('alert');
      const allowedLabel = getSurfaceZoneLabel(getSurfaceFacilityAllowedZone(type));
      const slotLabel = getSurfaceZoneLabel(getSurfaceSlotZone(slot));
      this.lastMessage = `🚫 【${def.name}】只可建於${allowedLabel}，此格屬${slotLabel}！`;
      this.emitHudState();
      return;
    }

    if (type === 'farm') {
      const res = this.economySystem.buildFarm(slot);
      if (res.ok) {
        this.applyHeroTechCostRebate(-ECONOMY_LIMITS.FARM_COST);
        audioSystem.playSfx('build');
        this.pendingSurfaceBuildType = null;
        this.weatherCitizenNews.onSurfaceFacilityChanged(
          Math.floor(this.gameHours / 24) + 1,
          'build',
          'farm',
          this.facilitySystem.surface.map((s) => s.type)
        );
        this.recordAchievementProgress('surface_camouflage_3', this.getTotalSurfaceCount(), 'max');
        this.rebuildSurfaceVisuals();
      } else {
        audioSystem.playSfx('alert');
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    const res = this.facilitySystem.buildSurface(
      type,
      this.missionId,
      this.economySystem.state.funds,
      slot
    );
    if (res.ok) {
      if (res.fundsDelta) {
        this.economySystem.addFunds(res.fundsDelta);
        this.applyHeroTechCostRebate(res.fundsDelta);
      }
      audioSystem.playSfx('build');
      this.pendingSurfaceBuildType = null;
      this.weatherCitizenNews.onSurfaceFacilityChanged(
        Math.floor(this.gameHours / 24) + 1,
        'build',
        type,
        this.facilitySystem.surface.map((s) => s.type)
      );
      this.recordAchievementProgress('surface_camouflage_3', this.getTotalSurfaceCount(), 'max');
      this.rebuildSurfaceVisuals();
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  }

  private tryDemolishSurfaceAtSlot(slot: number): void {
    const slotMap = this.resolveSurfaceSlotAssignments();
    const target = slotMap.get(slot);
    if (!target) {
      audioSystem.playSfx('alert');
      this.lastMessage = '該位置沒有地上偽裝設施，請點擊標紅嘅建築（ESC／右鍵取消）。';
      this.emitHudState();
      return;
    }

    let res: { ok: boolean; message: string };
    let demolishedType: SurfaceFacilityId = 'farm';
    if (target.kind === 'facility' && target.facilityId !== undefined) {
      const existing = this.facilitySystem.surface.find((s) => s.id === target.facilityId);
      if (existing) demolishedType = existing.type;
      res = this.facilitySystem.demolishSurfaceById(target.facilityId);
    } else {
      res = this.economySystem.demolishFarmAtSlot(slot);
    }

    if (res.ok) {
      audioSystem.playSfx('click');
      this.surfaceDemolishMode = false;
      this.weatherCitizenNews.onSurfaceFacilityChanged(
        Math.floor(this.gameHours / 24) + 1,
        'demolish',
        demolishedType,
        this.facilitySystem.surface.map((s) => s.type)
      );
      this.rebuildSurfaceVisuals();
    } else {
      audioSystem.playSfx('alert');
    }
    this.lastMessage = res.message;
    this.emitHudState();
  }

  private refreshSurfacePlacementOverlay(): void {
    if (!this.surfacePlacementOverlay) {
      this.surfacePlacementOverlay = this.add.container(0, 0).setDepth(3620);
    }
    this.surfacePlacementOverlay.removeAll(true);

    const buildType = this.pendingSurfaceBuildType;
    const isDemolish = this.surfaceDemolishMode;
    if (!buildType && !isDemolish) {
      this.surfacePlacementOverlay.setVisible(false);
      return;
    }

    this.surfacePlacementOverlay.setVisible(true);
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const leftSlotStart = centerTx - 11;
    const slotMap = this.resolveSurfaceSlotAssignments();

    for (let slot = 0; slot < MAX_SURFACE_FACILITIES; slot += 1) {
      const cx = ox + (leftSlotStart + slot) * tw + tw / 2;
      const occupied = slotMap.get(slot);
      const boxH = 74;
      const boxY = groundY - boxH / 2 + 2;

      if (buildType) {
        if (occupied) {
          const busyBox = this.add
            .rectangle(cx, boxY, tw - 4, boxH, PALETTE_HEX.VOID_BLACK, 0.22)
            .setOrigin(0.5, 0.5)
            .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.5);
          this.surfacePlacementOverlay.add(busyBox);
          continue;
        }
        const allowed = isSurfaceFacilityAllowedInSlot(buildType, slot);
        const boxColor = allowed ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.CRIMSON_RED;
        const fillAlpha = allowed ? 0.28 : 0.14;
        const rect = this.add
          .rectangle(cx, boxY, tw - 4, boxH, boxColor, fillAlpha)
          .setOrigin(0.5, 0.5)
          .setStrokeStyle(2, boxColor, allowed ? 0.95 : 0.65);
        const tagText = allowed ? `+ ${SURFACE_SHORT_LABEL[buildType]}` : '區域不符';
        const lbl = this.add
          .text(cx, boxY, tagText, {
            fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
            fontSize: allowed ? '10px' : '8px',
            fontStyle: 'bold',
            color: allowed ? PALETTE.PURE_WHITE : PALETTE.SILVER_MIST,
            backgroundColor: allowed ? 'rgba(14, 52, 30, 0.84)' : 'rgba(42, 14, 18, 0.72)',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 0.5)
          .setResolution(2);
        this.surfacePlacementOverlay.add([rect, lbl]);
      } else if (isDemolish && occupied) {
        const rect = this.add
          .rectangle(cx, boxY, tw - 4, boxH, PALETTE_HEX.CRIMSON_RED, 0.28)
          .setOrigin(0.5, 0.5)
          .setStrokeStyle(2, PALETTE_HEX.CRIMSON_RED, 0.96);
        const lbl = this.add
          .text(cx, boxY - 8, `拆除\n${SURFACE_SHORT_LABEL[occupied.type]}`, {
            fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            align: 'center',
            color: PALETTE.PURE_WHITE,
            backgroundColor: 'rgba(68, 12, 18, 0.88)',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 0.5)
          .setResolution(2);
        this.surfacePlacementOverlay.add([rect, lbl]);
      }
    }
  }

  /**
   * 渲染地面帶設施（百貨店／農田／醫院／放送局／溫泉／旅館）＋砲台（5 種）＋未建空地裝飾
   */
  private rebuildSurfaceVisuals(): void {
    this.clearSurfaceDisguiseOverlays();
    this.surfaceObjectLayer.removeAll(true);
    this.turretSprites = [];
    this.surfaceFacilityVisuals = [];

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const slotMap = this.resolveSurfaceSlotAssignments();

    this.lastFarmVisualSig =
      this.economySystem.state.farmCount * 100 +
      this.economySystem.state.farmQueue.length;

    // 寬闊地面：左／中／右區 10 個地上設施位 + 中央秘密入口 + 右區 10 個砲台位
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const surfScale = 1.45;
    const leftSlotStart = centerTx - 11;
    const rightSlotStart = centerTx + 1;

    // 10 個地上偽裝設施位（按實例 slot 放置）
    for (let slot = 0; slot < MAX_SURFACE_FACILITIES; slot += 1) {
      const cx = ox + (leftSlotStart + slot) * tw + tw / 2;
      const entry = slotMap.get(slot);
      if (entry) {
        // hotel 圖優先用 surf-art-hotel，缺圖 fallback 至 surf-art-dept_store / surf-dept_store
        const primaryAiKey = `surf-art-${entry.type}`;
        const aiKey = this.textures.exists(primaryAiKey)
          ? primaryAiKey
          : entry.type === 'hotel' && this.textures.exists('surf-art-dept_store')
            ? 'surf-art-dept_store'
            : primaryAiKey;
        const hasAi = this.textures.exists(aiKey);
        const fallbackKey =
          entry.type === 'hotel' && !this.textures.exists('surf-hotel')
            ? 'surf-dept_store'
            : `surf-${entry.type}`;
        const facSize = VISUAL_SCALE_CONSTANTS.SURFACE_FACILITY_DISPLAY_SIZES[entry.type] ?? {
          w: VISUAL_SCALE_CONSTANTS.SURFACE_FACILITY_SIZE,
          h: VISUAL_SCALE_CONSTANTS.SURFACE_FACILITY_SIZE,
        };
        const img = hasAi
          ? this.add
              .image(cx, groundY + 2, aiKey)
              .setOrigin(0.5, 1)
              .setDisplaySize(facSize.w, facSize.h)
          : this.add.image(cx, groundY, fallbackKey).setOrigin(0.5, 1).setScale(surfScale);
        if (entry.type === 'hotel') {
          img.setTint(0xffe6c2);
        }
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
        this.surfaceFacilityVisuals.push({
          key: entry.key,
          img,
          baseX: cx,
          groundY,
          type: entry.type,
          constructing: entry.constructing,
        });
      }
    }

    // 未建造任何地上設施時，於地面左側空地顯示自選建造提示（開局唔預置農田／溫泉／醫院）
    if (this.getTotalSurfaceCount() === 0 && !this.liveBattleActive && !this.pendingSurfaceBuildType) {
      const hintX = ox + (leftSlotStart + MAX_SURFACE_FACILITIES * 0.5) * tw;
      const hintBadge = this.add
        .text(hintX, groundY - 22, '🏗 地上空地：點上方【地上】自選位置建造農田／百貨／醫院', {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
          backgroundColor: 'rgba(13, 14, 21, 0.78)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5, 1)
        .setAlpha(0.9)
        .setResolution(2)
        .setInteractive({ useHandCursor: true });
      hintBadge.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation?.();
        audioSystem.playSfx('click');
        this.lastMessage = '💡 提示：點擊頂部【地上】分頁揀選農田／百貨／醫院／溫泉，再點擊地面空位即可建造！';
        this.emitHudState();
      });
      this.surfaceObjectLayer.add(hintBadge);
    }

    // 中央基地秘密入口：門口中心正對電梯井中心 ox + (centerTx + 0.5) * tw，底座咽喉直落地面草帶接通 shaft-top
    const hasAiEntrance = this.textures.exists('surf-art-entrance');
    const entranceCenterX = ox + (centerTx + 0.5) * tw;
    const entrance = hasAiEntrance
      ? this.add
          .image(entranceCenterX, groundY + 10, 'surf-art-entrance')
          .setOrigin(0.5, 1)
          .setDisplaySize(
            VISUAL_SCALE_CONSTANTS.SURFACE_ENTRANCE_W,
            VISUAL_SCALE_CONSTANTS.SURFACE_ENTRANCE_H
          )
      : this.add.image(entranceCenterX, groundY, 'surf-entrance').setOrigin(0.5, 1).setScale(surfScale);
    this.surfaceObjectLayer.add(entrance);

    // 右區 10 個砲台位
    for (let slot = 0; slot < MAX_TURRETS; slot += 1) {
      const cx = ox + (rightSlotStart + slot) * tw + tw / 2;
      const turret = this.facilitySystem.turrets[slot];
      if (turret) {
        const aiKey = `turret-art-${turret.type}`;
        const hasAi = this.textures.exists(aiKey);
        // 半寫實砲台圖按各型號比例微調顯示尺寸，貼合 72px 格寬且保持細過地上設施與巨機部件
        const turretSize = VISUAL_SCALE_CONSTANTS.TURRET_DISPLAY_SIZES[turret.type] ?? {
          w: VISUAL_SCALE_CONSTANTS.TURRET_SIZE,
          h: VISUAL_SCALE_CONSTANTS.TURRET_SIZE,
        };
        const img = hasAi
          ? this.add
              .image(cx, groundY + 2, aiKey)
              .setOrigin(0.5, 1)
              .setDisplaySize(turretSize.w, turretSize.h)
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
      }
    }
    this.refreshSurfacePlacementOverlay();
  }

  private buildCrossSectionMap(): void {
    this.recomputeSpaceClassificationOnly();
    this.tileSprites = [];
    this.structureSprites = [];
    this.elevatorFgSprites = [];
    this.geologyDetailSprites = [];
    this.undergroundPropSprites = [];
    this.elevatorCabinLayer?.destroy(true);
    this.elevatorForegroundLayer?.destroy(true);
    this.elevatorCabins.clear();
    // 廂體層高過井道背景(2000+ty)與房間(4000/4200)，低過人員(4600)與英雄(y+5000)，令單位企喺廂內清晰可見
    this.elevatorCabinLayer = this.add.container(0, 0).setDepth(4400);
    // 槽前門框遮罩層高過人員(4600)、地下入侵者(4750)與英雄(y+5000)，中央全透明，營造真實入廂遮擋感
    this.elevatorForegroundLayer = this.add.container(0, 0).setDepth(7000);
    const elevatorCols = new Set<number>();
    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      const spriteRow: Phaser.GameObjects.Image[] = [];
      const structRow: (Phaser.GameObjects.Image | null)[] = [];
      const fgRow: (Phaser.GameObjects.Image | null)[] = [];
      const detailRow: (Phaser.GameObjects.Image | null)[] = [];
      const propRow: (Phaser.GameObjects.Image | null)[] = [];
      this.elevatorFgSprites.push(fgRow);
      this.geologyDetailSprites.push(detailRow);
      this.undergroundPropSprites.push(propRow);
      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tileData = this.mapSystem.getTile(tx, ty);
        const geology = tileData?.geology ?? 'bedrock';
        const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
        const sprite = this.add.image(
          pos.x,
          pos.y,
          this.getGeologyTextureKey(geology, tx, ty)
        );
        sprite.setOrigin(0.5, 0.5);
        this.applyTileSpriteLayout(sprite, geology, tx, ty);
        sprite.setDepth(1000 + ty);
        spriteRow.push(sprite);
        if (tileData && tileData.structure !== 'none') {
          const structImg = this.add.image(pos.x, pos.y, 'struct-corridor');
          structImg.setOrigin(0.5, 0.5);
          this.applyStructureSpriteVisual(structImg, tileData.structure, tx, ty);
          structImg.setDepth(2000 + ty);
          structRow.push(structImg);
          if (tileData.structure === 'elevator') {
            elevatorCols.add(tx);
          }
        } else {
          structRow.push(null);
        }
        fgRow.push(null);
        detailRow.push(null);
        propRow.push(null);
        this.syncElevatorForegroundAt(tx, ty);
        this.syncUndergroundPropAt(tx, ty);
        this.syncGeologyDetailAt(tx, ty);
      }
      this.tileSprites.push(spriteRow);
      this.structureSprites.push(structRow);
    }
    for (const colTx of elevatorCols) {
      this.syncElevatorCabinForColumn(colTx);
    }

    this.geologyBlendGraphics = this.add.graphics();
    this.geologyBlendGraphics.setDepth(1200);
    this.metallicEdgeGraphics = this.add.graphics();
    this.metallicEdgeGraphics.setDepth(2500);
    this.excavationEdgeGraphics = this.add.graphics();
    this.excavationEdgeGraphics.setDepth(4050);
    this.buildHintGraphics = this.add.graphics();
    this.buildHintGraphics.setDepth(4100);
    this.rebuildExcavationEdgeShadows();
    this.rebuildBuildHintOverlay();
  }

  private refreshTileVisual(tx: number, ty: number, skipNeighborSync = false): void {
    const tileData = this.mapSystem.getTile(tx, ty);
    const sprite = this.tileSprites[ty]?.[tx];
    if (!tileData || !sprite) return;
    sprite.setTexture(this.getGeologyTextureKey(tileData.geology, tx, ty));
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
      const structImg = this.add.image(pos.x, pos.y, 'struct-corridor');
      structImg.setOrigin(0.5, 0.5);
      this.applyStructureSpriteVisual(structImg, tileData.structure, tx, ty);
      structImg.setDepth(2000 + ty);
      if (this.structureSprites[ty]) this.structureSprites[ty][tx] = structImg;
    }
    this.syncElevatorForegroundAt(tx, ty);
    this.syncUndergroundPropAt(tx, ty);
    this.syncGeologyDetailAt(tx, ty);
    this.markSpaceConnectionsDirty();

    if (!skipNeighborSync) {
      // 同步上下相鄰電梯井節段與轉折樓梯朝向，並更新廂體；全圖空間分類交由 dirty flag 於渲染前合併刷新
      for (const ny of [ty - 1, ty + 1]) {
        const neighbor = this.mapSystem.getTile(tx, ny);
        if (neighbor && (neighbor.structure === 'elevator' || neighbor.structure === 'stairs')) {
          this.refreshTileVisual(tx, ny, true);
        }
      }
      this.syncElevatorCabinForColumn(tx);
    }
  }

  private mapGiantWeaponDefToDisplayId(defId: string): string {
    switch (defId) {
      case 'gw_robot_mk1':
        return 'giant_g01';
      case 'gw_fighter_hawk':
      case 'gw_vehicle_apc':
        return 'giant_g02';
      case 'gw_ship_radiant':
        return 'giant_g03';
      case 'gw_justice_titan':
      case 'gw_evil_hydra':
        return 'giant_g04';
      default:
        return 'giant_g01';
    }
  }

  /**
   * 決定指定格納庫內應顯示邊部可用停泊巨機型號（giant_g01 / giant_g02 / giant_g03 / giant_g04）：
   * - 絕不讀取 localStorage／上次出擊編成（編成選擇不等於停泊）；
   * - 只根據 giantWeaponSystem 實際停泊於此格納庫（hangarRoomId === room.id）嘅存活單位決定；
   * - 新建格納庫未放機回傳 null（真空庫）；
   * - 建造中、停電、損毀、維修冷卻中或大破待修時不顯示可用停泊機（回傳 null）。
   */
  private resolveHangarDisplayGiantId(
    room: RoomInstance,
    _hangarIndex: number
  ): string | null {
    if (room.status !== 'operational' || room.hp <= 0) return null;

    const parkedWeapons = this.giantWeaponSystem
      .getAliveUnits()
      .filter((u) => u.hangarRoomId === room.id);
    if (parkedWeapons.length === 0) return null;

    for (const weapon of parkedWeapons) {
      if (weapon.hp <= 1 && weapon.maxHp > 1) continue;
      const displayId = this.mapGiantWeaponDefToDisplayId(weapon.defId);
      if (this.getGiantCooldown(displayId) !== null) continue;
      if (this.liveBattleActive && this.activeBattleGiants.has(displayId)) continue;
      return displayId;
    }

    return null;
  }

  /**
   * 格納庫中央停泊位覆蓋層：
   * - 無可用巨機或建造中時保留真空庫（空庫只畫細標籤，唔畫機唔畫維修員）；
   * - 有可用／已選巨機時，按機型（g01/g02/g03/g04）以內容 bbox 正規化等比置中，
   *   腳底貼房圖前景地台面（房高 91%，接觸陰影中心同腳底線重疊）；
   * - 兩側配置維修人員（左地面 engineer、右小型升降台 janitor）進行整備。
   */
  private renderHangarBayOverlay(
    room: RoomInstance,
    hangarIndex: number,
    centerX: number,
    centerY: number,
    boxW: number,
    boxH: number
  ): void {
    const parkedGiantId = this.resolveHangarDisplayGiantId(room, hangarIndex);
    // 不畫底板／格紋／停泊台矩形；房間圖本身已是真空庫圖
    // 腳底貼房圖前景地台面前緣（房圖 hazard stripe 頂邊約房高 94.6%，
    // 腳底定 93.5% 貼住 stripe 上方地台面；舊版 91% 腳下仲有成段地板，
    // 加陰影太細太淡，用戶兩次睇出凌空，2026-12-27 退回真修）。
    // 機體內容高統一約房高 70% 避免頂天花，按實測內容 bbox 正規化確保四機同高置中。
    const floorY = centerY + boxH * 0.435;
    const targetMechContentH = boxH * 0.7;
    const maxMechContentW = boxW * 0.56;

    if (parkedGiantId === null) {
      if (room.status !== 'constructing') {
        const parkedWeapons = this.giantWeaponSystem
          .getAliveUnits()
          .filter((u) => u.hangarRoomId === room.id);
        let statusText = '空庫';
        let statusColor: string = PALETTE.SILVER_MIST;
        if (room.status === 'unpowered') {
          statusText = parkedWeapons.length > 0 ? '停電・停機' : '空庫・停電';
          statusColor = PALETTE.CRIMSON_RED;
        } else if (room.hp <= 0) {
          statusText = '損毀停用';
          statusColor = PALETTE.CRIMSON_RED;
        } else if (parkedWeapons.length > 0) {
          const anySortied = parkedWeapons.some((w) =>
            this.liveBattleActive &&
            this.activeBattleGiants.has(this.mapGiantWeaponDefToDisplayId(w.defId))
          );
          statusText = anySortied ? '出擊中' : '維修整備中';
          statusColor = anySortied ? PALETTE.CYBER_CYAN : PALETTE.AMBER_ORANGE;
        }
        const emptyLbl = this.add
          .text(centerX, floorY - 8, statusText, {
            fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
            fontSize: '8px',
            color: statusColor,
            backgroundColor: 'rgba(13, 14, 21, 0.72)',
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5, 1)
          .setResolution(2);
        this.roomVisualLayer.add(emptyLbl);
      }
      return;
    }

    // 依巨機型號揀選現有精靈表（優先 action sheet frame0 → walk sheet frame0 → giant-robots-sheet 對應格）
    let texKey: string | null = null;
    let texFrame: number = 0;
    const actionSpec = getGiantActionAnimSpec(parkedGiantId);
    const walkSpec = getGiantWalkAnimSpec(parkedGiantId);
    const robotSheetFrame = getGiantRobotSheetFrame(parkedGiantId);

    if (actionSpec && this.textures.exists(actionSpec.sheetKey)) {
      texKey = actionSpec.sheetKey;
      texFrame = actionSpec.idleFrame;
    } else if (walkSpec && this.textures.exists(walkSpec.sheetKey)) {
      texKey = walkSpec.sheetKey;
      texFrame = 0;
    } else if (robotSheetFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY)) {
      texKey = GIANT_ROBOTS_SHEET_KEY;
      texFrame = robotSheetFrame;
    }

    if (texKey !== null) {
      const bbox = getGiantIdleContentBbox(parkedGiantId);
      const mechImg = this.add
        .image(centerX, floorY, texKey, texFrame)
        .setOrigin(0.5, 1);
      const natW = Math.max(1, mechImg.frame?.width ?? mechImg.width);
      const natH = Math.max(1, mechImg.frame?.height ?? mechImg.height);
      let fitScale: number;
      let shadowW: number;
      let mechContentW: number;
      if (bbox && texFrame === 0) {
        fitScale = Math.min(
          targetMechContentH / bbox.height,
          maxMechContentW / bbox.width
        );
        // 以內容 bbox 置中＋腳底貼 floorY，唔用 frame 中心（frame 內留白唔對稱）
        const contentCenterX = bbox.x + bbox.width / 2;
        mechImg.setPosition(
          centerX - (contentCenterX - bbox.frameWidth / 2) * fitScale,
          // 腳底沉 1.5px 入地台面：bbox 底邊含半透明邊緣像素，
          // 唔沉會留髮絲縫，放大睇就係懸空
          floorY + 1.5 + (bbox.frameHeight - (bbox.y + bbox.height)) * fitScale
        );
        mechContentW = bbox.width * fitScale;
        shadowW = mechContentW * 0.82;
      } else {
        fitScale = Math.min(maxMechContentW / natW, targetMechContentH / natH);
        mechContentW = natW * fitScale;
        shadowW = mechContentW * 0.7;
      }
      mechImg.setScale(fitScale, fitScale);
      mechImg.setAlpha(1);
      const statusTint =
        room.status === 'unpowered'
          ? 0x6c7a91
          : room.hp < room.maxHp
            ? 0xd4b2b2
            : null;
      if (statusTint !== null) {
        mechImg.setTint(statusTint);
      }

      // 接觸陰影三層疊加：外層柔邊＋核心＋腳底最暗壓痕，中心貼腳底線稍下，
      // 腳壓住陰影上半。舊版單層 5px 高 alpha 0.48 喺深色地板上近乎隱形，
      // 冇陰影錨定就係凌空感主因（2026-12-27 用戶退回）。
      const shadowOuter = this.add
        .ellipse(centerX, floorY + 1.5, shadowW * 1.28, 11, 0x000000, 0.34)
        .setOrigin(0.5, 0.5);
      const shadowCore = this.add
        .ellipse(centerX, floorY + 1, shadowW, 7.5, 0x000000, 0.55)
        .setOrigin(0.5, 0.5);
      const shadowPress = this.add
        .ellipse(centerX, floorY + 0.5, shadowW * 0.62, 4.5, 0x000000, 0.62)
        .setOrigin(0.5, 0.5);
      const hangarUnitLayer = this.roomForegroundLayer ?? this.roomVisualLayer;
      hangarUnitLayer.add([shadowOuter, shadowCore, shadowPress]);
      hangarUnitLayer.add(mechImg);

      // 機體兩側維修人員（staff-variety-sheet 不存在或非 6x8 完整表則安全略過）
      const staffTex = this.textures.exists(STAFF_VARIETY_SHEET_KEY)
        ? this.textures.get(STAFF_VARIETY_SHEET_KEY)
        : null;
      if (staffTex && staffTex.frameTotal > 30) {
        // 每格 128x128，內容 bbox 約 x33-95 y10-124（內容高 114，底部留白 4px）
        const staffContentH = 114;
        const staffBottomPad = 4;
        const staffTargetH = Math.max(22, Math.min(28, Math.round(boxH * 0.175)));
        const staffScale = staffTargetH / staffContentH;
        const staffFootOffsetY = staffBottomPad * staffScale;
        const mechHalfW = mechContentW * 0.5;

        // 左邊地面 engineer（frame 3*6=18，預設面向右即面向機體）
        const leftStaffX =
          centerX - Math.min(boxW * 0.37, Math.max(boxW * 0.31, mechHalfW + 10));
        const leftShadow = this.add
          .ellipse(leftStaffX, floorY + 0.5, 15, 4, 0x000000, 0.58)
          .setOrigin(0.5, 0.5);
        const leftEngineer = this.add
          .image(leftStaffX, floorY + staffFootOffsetY, STAFF_VARIETY_SHEET_KEY, 18)
          .setOrigin(0.5, 1)
          .setScale(staffScale, staffScale)
          .setFlipX(false)
          .setAlpha(1);
        if (statusTint !== null) {
          leftEngineer.setTint(statusTint);
        }
        hangarUnitLayer.add([leftShadow, leftEngineer]);

        // 右邊小型升降台／維修平台（機體小腿至膝頭高度）＋ janitor（frame 5*6=30，翻轉面向機體）
        const rightStaffX =
          centerX + Math.min(boxW * 0.36, Math.max(boxW * 0.31, mechHalfW + 10));
        const liftTopY = floorY - Math.round(boxH * 0.16);
        const deckW = 22;
        const deckH = 3.5;
        const baseW = 20;
        const baseH = 2.5;
        const isDimmed = room.status === 'unpowered';
        const steelCol = isDimmed ? 0x3b4454 : 0x5c687a;
        const darkSteelCol = isDimmed ? 0x252c38 : 0x363e4d;
        const stripeCol = isDimmed ? 0x7c6f46 : PALETTE_HEX.GOLD_BRIGHT;

        const liftShadow = this.add
          .ellipse(rightStaffX, floorY + 0.5, baseW + 7, 4.5, 0x000000, 0.55)
          .setOrigin(0.5, 0.5);
        const liftGfx = this.add.graphics();
        // 底座
        liftGfx.fillStyle(darkSteelCol, 1);
        liftGfx.fillRect(rightStaffX - baseW / 2, floorY - baseH, baseW, baseH);
        // 雙支柱＋斜撐
        liftGfx.fillStyle(steelCol, 1);
        liftGfx.fillRect(
          rightStaffX - 6,
          liftTopY + deckH,
          2.2,
          floorY - baseH - (liftTopY + deckH)
        );
        liftGfx.fillRect(
          rightStaffX + 3.8,
          liftTopY + deckH,
          2.2,
          floorY - baseH - (liftTopY + deckH)
        );
        liftGfx.lineStyle(1.2, darkSteelCol, 0.9);
        liftGfx.lineBetween(
          rightStaffX - 5,
          liftTopY + deckH + 1,
          rightStaffX + 5,
          floorY - baseH - 1
        );
        liftGfx.lineBetween(
          rightStaffX + 5,
          liftTopY + deckH + 1,
          rightStaffX - 5,
          floorY - baseH - 1
        );
        // 外側（右緣）簡潔護欄
        liftGfx.lineStyle(1.2, steelCol, 0.95);
        liftGfx.lineBetween(
          rightStaffX + deckW / 2 - 1,
          liftTopY,
          rightStaffX + deckW / 2 - 1,
          liftTopY - 7
        );
        liftGfx.lineBetween(
          rightStaffX + 2,
          liftTopY - 6,
          rightStaffX + deckW / 2 - 1,
          liftTopY - 6
        );
        // 平台頂板＋細黃邊
        liftGfx.fillStyle(darkSteelCol, 1);
        liftGfx.fillRect(rightStaffX - deckW / 2, liftTopY, deckW, deckH);
        liftGfx.fillStyle(stripeCol, 0.9);
        liftGfx.fillRect(rightStaffX - deckW / 2, liftTopY, deckW, 1.2);

        const rightShadow = this.add
          .ellipse(rightStaffX, liftTopY + 0.5, 14, 3.5, 0x000000, 0.55)
          .setOrigin(0.5, 0.5);
        const rightJanitor = this.add
          .image(rightStaffX, liftTopY + staffFootOffsetY, STAFF_VARIETY_SHEET_KEY, 30)
          .setOrigin(0.5, 1)
          .setScale(staffScale, staffScale)
          .setFlipX(true)
          .setAlpha(1);
        if (statusTint !== null) {
          rightJanitor.setTint(statusTint);
        }
        hangarUnitLayer.add([liftShadow, liftGfx, rightShadow, rightJanitor]);
      }

      const codeTag = parkedGiantId.replace('giant_', '').toUpperCase();
      const modelLbl = this.add
        .text(centerX + boxW / 2 - 3, centerY + boxH / 2 - 2, codeTag, {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: PALETTE.GOLD_BRIGHT,
          backgroundColor: 'rgba(11, 16, 32, 0.78)',
          padding: { x: 2, y: 0 },
        })
        .setOrigin(1, 1)
        .setResolution(2);
      hangarUnitLayer.add(modelLbl);
    }
  }

  private rebuildRoomVisuals(): void {
    this.roomVisualLayer.removeAll(true);
    this.roomForegroundLayer?.removeAll(true);

    for (const trap of this.roomSystem.traps) {
      this.roomSystem.normalizeTrap(trap);
      const lv = trap.level ?? 1;
      const charges = trap.charges ?? 0;
      const maxCharges = trap.maxCharges ?? getTrapMaxCharges(trap.type, lv);
      const depleted = charges <= 0;
      const pos = crossTileToWorld(trap.tx, trap.ty, this.mapOriginX, this.mapOriginY);
      const trapCombo = evaluateTrapCombo(trap, this.roomSystem.traps);
      if (trapCombo.active && !depleted) {
        const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
        const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
        const trapW = (TRAP_DEFS[trap.type]?.width ?? 1) * tw;
        const haloCx = this.mapOriginX + trap.tx * tw + trapW * 0.5;
        const haloGfx = this.add.graphics();
        haloGfx.fillStyle(trapCombo.glowColor, 0.16);
        haloGfx.fillRoundedRect(haloCx - trapW * 0.5 + 3, pos.y - th * 0.5 + 3, trapW - 6, th - 6, 5);
        haloGfx.lineStyle(2, trapCombo.glowColor, 0.85);
        haloGfx.strokeRoundedRect(haloCx - trapW * 0.5 + 3, pos.y - th * 0.5 + 3, trapW - 6, th - 6, 5);
        this.roomVisualLayer.add(haloGfx);
      }
      const img = this.add.image(pos.x, pos.y, `trap-${trap.type}`);
      img.setOrigin(0.5, 0.5);
      if (depleted) {
        img.setTint(0x664444);
        img.setAlpha(0.65);
      } else if (lv >= 3) {
        img.setTint(0xffe6a3);
      }
      this.roomVisualLayer.add(img);

      const badgeText = depleted ? `Lv${lv} 耗盡` : `Lv${lv} ${charges}/${maxCharges}`;
      const badgeColor = depleted
        ? PALETTE.CRIMSON_RED
        : charges < maxCharges
          ? PALETTE.AMBER_ORANGE
          : lv >= 3
            ? PALETTE.GOLD_BRIGHT
            : PALETTE.CYBER_CYAN;
      const trapLbl = this.add
        .text(pos.x, pos.y - GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 + 4, badgeText, {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: badgeColor,
          backgroundColor: 'rgba(11, 16, 32, 0.78)',
          padding: { x: 2, y: 0 },
        })
        .setOrigin(0.5, 0)
        .setResolution(2);
      this.roomVisualLayer.add(trapLbl);

      if (trapCombo.active && !depleted) {
        const comboTag = this.add
          .text(
            pos.x,
            pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 4,
            trapCombo.shortTag,
            {
              fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
              fontSize: '8px',
              fontStyle: 'bold',
              color: PALETTE.GOLD_BRIGHT,
              backgroundColor: 'rgba(13, 14, 21, 0.86)',
              padding: { x: 2, y: 0 },
            }
          )
          .setOrigin(0.5, 1)
          .setResolution(2);
        this.roomVisualLayer.add(comboTag);
      }
    }

    let hangarOrdinal = 0;
    for (const room of this.roomSystem.rooms) {
      const artKey = `room-art-${room.type}`;
      const useAiArt = AI_ART_ROOMS.has(room.type) && this.textures.exists(artKey);
      const painterlyKey = getPainterlyRoomTextureKey(room.type);
      const usePainterly = !useAiArt && this.textures.exists(painterlyKey);
      const useFullRoomArt = useAiArt || usePainterly;

      if (useFullRoomArt) {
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
            this.applyCoverCropToImage(shaftImg, boxW, th);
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

        // 優先採用新卡通房間圖（room-art-*，3×1 司令室維持 wide-3x1 裁切影格）；缺圖時回退至程式厚塗紋理
        let img: Phaser.GameObjects.Image;
        if (useAiArt) {
          const useCommandWideFrame =
            room.type === 'command' &&
            room.width === 3 &&
            room.height === 1 &&
            this.textures.get(artKey).has('wide-3x1');
          img = useCommandWideFrame
            ? this.add.image(centerX, centerY, artKey, 'wide-3x1')
            : this.add.image(centerX, centerY, artKey);
        } else {
          img = this.add.image(centerX, centerY, painterlyKey);
        }
        img.setOrigin(0.5, 0.5);
        // 全部房間圖統一保持原圖長寬比 cover 裁切填滿房格（不拉長不壓扁，command wide-3x1 影格保持）
        if (room.type === 'hangar') {
          // 格納庫新圖 1:1：等比 fit 完整顯示，不 cover 裁切
          const hNatW = Math.max(1, img.frame?.width ?? img.width);
          const hNatH = Math.max(1, img.frame?.height ?? img.height);
          const hFit = Math.min(boxW / hNatW, boxH / hNatH);
          img.setScale(hFit, hFit);
        } else {
          this.applyCoverCropToImage(img, boxW, boxH);
        }

        // 停電／建造中／受損視覺狀態回饋（只 tint，不半透明）
        if (room.status === 'constructing') {
          img.setTint(0xd6bfa2);
        } else if (room.status === 'unpowered') {
          img.setTint(0x5a667c);
        } else if (room.hp < room.maxHp) {
          img.setTint(0xd4b2b2);
        }
        this.roomVisualLayer.add(img);

        if (room.type === 'hangar') {
          this.renderHangarBayOverlay(room, hangarOrdinal, centerX, centerY, boxW, boxH);
          hangarOrdinal += 1;
        }

        // 深暗外框陰影＋細鋼構邊線，令房間由深沉泥層中清晰跳出並與相鄰走廊銜接
        const shadowFrame = this.add.rectangle(centerX, centerY, boxW + 2, boxH + 2);
        shadowFrame.setOrigin(0.5, 0.5);
        shadowFrame.setStrokeStyle(2, PALETTE_HEX.VOID_BLACK, 0.78);
        this.roomVisualLayer.add(shadowFrame);

        const frame = this.add.rectangle(centerX, centerY, boxW - 1, boxH - 1);
        frame.setOrigin(0.5, 0.5);
        frame.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.78);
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
          if (!useFullRoomArt) {
            const tileImg = this.add.image(pos.x, pos.y, roomTex);
            tileImg.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(tileImg);
          }

          if (room.status === 'constructing') {
            const ov = this.add.image(pos.x, pos.y, 'room-constructing');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.status === 'unpowered') {
            if (room.type !== 'hangar') {
              const ov = this.add.image(pos.x, pos.y, 'room-unpowered');
              ov.setOrigin(0.5, 0.5);
              this.roomVisualLayer.add(ov);
            }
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

      let badge = ALL_ROOMS[room.type]?.name ?? ROOM_SHORT_LABEL[room.type];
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

      // 厚塗／全圖房間改用低調左上微徽章，完整顯示房間全名不裁切；異常狀態仍貼緊房內安全區
      const roomTopY =
        this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + room.ty * GAME_CONSTANTS.CROSS_TILE_HEIGHT;
      const roomLeftX = this.mapOriginX + room.tx * GAME_CONSTANTS.CROSS_TILE_WIDTH;
      const roomBoxW = room.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;

      // 格納庫停電紅 X 縮細置於右上角，避免四大塊巨型紅 X 遮蔽機庫與標籤
      if (room.type === 'hangar' && room.status === 'unpowered') {
        const smallX = this.add
          .image(roomLeftX + roomBoxW - 15, roomTopY + 15, 'room-unpowered')
          .setOrigin(0.5, 0.5)
          .setScale(0.36)
          .setAlpha(0.92);
        this.roomVisualLayer.add(smallX);
      }

      const labelX = useFullRoomArt ? roomLeftX + 3 : midPos.x;
      const labelY = useFullRoomArt ? roomTopY + 3 : midPos.y;
      const labelFontSize = room.width <= 1 ? '8px' : '9px';
      const label = this.add
        .text(labelX, labelY, badge, {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
          fontSize: labelFontSize,
          color,
          backgroundColor: isAlertState ? 'rgba(11, 16, 32, 0.86)' : 'rgba(11, 16, 32, 0.62)',
          padding: { x: 3, y: 1 },
        })
        .setOrigin(useFullRoomArt ? 0 : 0.5, useFullRoomArt ? 0 : 0.5)
        .setAlpha(isAlertState ? 0.96 : useFullRoomArt ? 0.86 : 0.9)
        .setResolution(2);
      this.roomVisualLayer.add(label);
    }

    this.roomMicroMotion?.syncRooms(
      this.roomSystem.rooms,
      this.mapOriginX,
      this.mapOriginY
    );
    this.roomLighting?.syncRooms(
      this.roomSystem.rooms,
      this.mapOriginX,
      this.mapOriginY
    );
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

    this.trapPreviewGraphics = this.add.graphics().setDepth(9005);
    this.trapPreviewLabel = this.add
      .text(0, 0, '', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: 'rgba(13, 14, 21, 0.9)',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9006)
      .setResolution(2)
      .setVisible(false);
  }

  /**
   * 批22：陷阱建造／放置時即時預覽相鄰陷阱組合光暈與連線提示
   */
  private updateTrapPlacementPreview(tile: TileCoord | null): void {
    if (!this.trapPreviewGraphics || !this.trapPreviewLabel) return;
    this.trapPreviewGraphics.clear();
    this.trapPreviewLabel.setVisible(false);

    if (!tile || !this.currentTool.startsWith('trap:')) return;
    const trapType = this.currentTool.slice(5) as TrapId;
    const tileData = this.mapSystem.getTile(tile.tx, tile.ty);
    if (!tileData || tileData.geology !== 'excavated') return;
    if (this.roomSystem.getRoomAt(tile.tx, tile.ty) !== null) return;
    if (this.roomSystem.getTrapAt(tile.tx, tile.ty) !== null) return;

    const preview = evaluateTrapComboForPlacement(
      trapType,
      tile.tx,
      tile.ty,
      this.roomSystem.traps
    );
    if (!preview.active) return;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const pos = crossTileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
    const trapW = (TRAP_DEFS[trapType]?.width ?? 1) * tw;
    const cx = this.mapOriginX + tile.tx * tw + trapW * 0.5;
    const g = this.trapPreviewGraphics;

    g.fillStyle(preview.glowColor, 0.22);
    g.fillRoundedRect(cx - trapW * 0.5 + 2, pos.y - th * 0.5 + 2, trapW - 4, th - 4, 5);
    g.lineStyle(2.5, preview.glowColor, 0.95);
    g.strokeRoundedRect(cx - trapW * 0.5 + 2, pos.y - th * 0.5 + 2, trapW - 4, th - 4, 5);

    for (let i = 0; i < preview.partnerTrapIds.length; i += 1) {
      const partner = this.roomSystem.getTrapById(preview.partnerTrapIds[i]!);
      if (!partner) continue;
      const pPos = crossTileToWorld(partner.tx, partner.ty, this.mapOriginX, this.mapOriginY);
      g.lineStyle(2.5, preview.glowColor, 0.85);
      g.lineBetween(cx, pos.y, pPos.x, pPos.y);
      g.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.9);
      g.strokeCircle(pPos.x, pPos.y, 16);
    }

    this.trapPreviewLabel
      .setText(`✨ ${preview.shortTag} ${preview.label}`)
      .setPosition(cx, pos.y - th * 0.5 - 4)
      .setVisible(true);
  }

  /**
   * 舊版 staff-variety-sheet（1024x128 單行）跨格線修復邏輯；
   * 新版 768x1024（6欄x8行步行表）已切好，直接繞過唔好重構以免破壞新圖。
   */
  private ensureCleanStaffVarietySheet(): void {
    if (this.textures.exists(STAFF_VARIETY_CLEAN_SHEET_KEY)) return;
    if (!this.textures.exists(STAFF_VARIETY_SHEET_KEY)) return;
    if (typeof document === 'undefined') return;

    try {
      const srcTex = this.textures.get(STAFF_VARIETY_SHEET_KEY);
      if (srcTex.frameTotal > 16) return;
      const srcImg = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
      if (!srcImg) return;

      const imgW =
        srcImg instanceof HTMLImageElement ? srcImg.naturalWidth || srcImg.width : srcImg.width;
      const imgH =
        srcImg instanceof HTMLImageElement ? srcImg.naturalHeight || srcImg.height : srcImg.height;
      if (imgH > 160) return;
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
    this.offscreenStaffCursor = 0;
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
    patrolLeader: AmbientStaffAgent | null = null,
    hiringRole?: HiringRoleId
  ): AmbientStaffAgent | null {
    if (this.ambientStaff.length >= this.getAmbientStaffCap()) return null;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const pos = crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 4;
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
      visual.isVarietySheet &&
      visual.textureKey === STAFF_VARIETY_SHEET_KEY &&
      this.textures.exists(STAFF_VARIETY_CLEAN_SHEET_KEY)
        ? STAFF_VARIETY_CLEAN_SHEET_KEY
        : visual.textureKey;
    const combatRoleId = ambientRoleToStaffRoleId(roleKey);
    const combatSpec = getStaffCombatSpec(combatRoleId);
    const walkAnimKey =
      visual.isVarietySheet && isStaffVarietyRole(roleKey)
        ? getStaffVarietyWalkAnimKey(roleKey, this.textures)
        : visual.useLegacyAiSheet
          ? `${visual.legacyRole}-ai-walk`
          : `${visual.legacyRole}-walk`;
    const varietyWorkAnimKey =
      visual.isVarietySheet && isStaffVarietyRole(roleKey)
        ? getStaffVarietyWorkAnimKey(roleKey, this.textures)
        : null;
    const varietyIdleAnimKey =
      visual.isVarietySheet && isStaffVarietyRole(roleKey)
        ? getStaffVarietyIdleAnimKey(roleKey, this.textures)
        : null;
    const workAnimKey = varietyWorkAnimKey ?? `${visual.legacyRole}-ai-work`;
    const idleTexKey = `${visual.legacyRole}-0`;

    const shadow = this.add
      .image(x, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(1.0);
    const spr =
      visual.isVarietySheet || visual.useLegacyAiSheet
        ? this.add
            .sprite(x, floorY, spriteTexKey, visual.frame)
            .setOrigin(0.5, 1)
            .setDisplaySize(
              VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE,
              VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE
            )
            .setAlpha(1)
        : this.add
            .sprite(x, floorY, spriteTexKey, visual.frame)
            .setOrigin(0.5, 1)
            .setScale(VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_FALLBACK_SCALE)
            .setAlpha(1);
    // 腳底 bottom-pad 補償：staff-variety-sheet／staff-<role>-sheet（128x128）底部留白 4px＋1px 貼地壓痕，消除輕微懸空感
    const footBottomPadPx =
      visual.isVarietySheet &&
      (spriteTexKey === STAFF_VARIETY_SHEET_KEY || isStaffRoleSheetKey(spriteTexKey))
        ? Math.round((4 * spr.scaleY + 1) * 10) / 10
        : visual.isVarietySheet
          ? 1
          : visual.useLegacyAiSheet
            ? Math.round((3 * spr.scaleY + 0.5) * 10) / 10
            : 0;
    spr.y = floorY + footBottomPadPx;

    if (this.anims.exists(walkAnimKey)) {
      spr.play(walkAnimKey);
      if (this.simulationPaused) {
        spr.anims.pause();
      }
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

    const initialRoom = this.roomSystem.getRoomAt(tx, ty);
    const initialWorkStyle = resolveStaffWorkStyle(
      initialRoom && initialRoom.status !== 'constructing' ? initialRoom.type : null,
      roleKey
    );

    const agent: AmbientStaffAgent = {
      sprite: spr,
      shadow,
      roleKey,
      combatRoleId,
      legacyRole: visual.legacyRole,
      walkAnimKey,
      workAnimKey,
      idleTexKey,
      varietyWorkAnimKey,
      varietyIdleAnimKey,
      varietyIdleFrame: visual.frame,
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
      patrolTargetTy: ty,
      patrolRouteFloorIdx: 0,
      patrolFloorStayMs: 3600 + (seedIdx % 4) * 900,
      interceptTargetTy: -1,
      ty,
      dir,
      speed,
      pauseMs,
      elevatorRideMs: 0,
      elevatorRideTotalMs: 0,
      elevatorRideFromFloorY: 0,
      elevatorRideToFloorY: 0,
      elevatorPlan: this.createEmptyStaffElevatorPlan(),
      emoteCooldownMs: 5200 + (seedIdx % 6) * 1400,
      baseScaleX: spr.scaleX,
      baseScaleY: spr.scaleY,
      baseShadowScale: shadow.scaleX,
      footBottomPadPx,
      isSoldier: isSoldierStaffRole(roleKey, combatSpec.tier),
      workStyle: initialWorkStyle,
      lastRoomCheckTx: tx,
      lastRoomCheckTy: ty,
      offscreenAccumMs: 0,
      animState: createStaffAnimState(seedIdx),
      reaction: 'ambient',
      hiringRole,
    };
    this.ambientStaff.push(agent);
    return agent;
  }

  private pickSpawnSpotForRole(
    role: HiringRoleId,
    slotIdx: number
  ): { tx: number; ty: number; homeRoomId: number | null } {
    const def = HIRING_ROLE_DEFS[role];
    let bestRoom: RoomInstance | null = null;
    let bestAssigned = Infinity;

    for (const prefType of def.preferredRooms) {
      for (let r = 0; r < this.roomSystem.rooms.length; r += 1) {
        const room = this.roomSystem.rooms[r]!;
        if (room.type !== prefType || room.status === 'constructing') continue;
        const reqNeed = ROOM_STAFF_REQUIREMENTS[room.type][role] ?? 1;
        let assigned = 0;
        for (let i = 0; i < this.ambientStaff.length; i += 1) {
          const ag = this.ambientStaff[i]!;
          if (ag.homeRoomId === room.id && ag.hiringRole === role) assigned += 1;
        }
        if (assigned < reqNeed && assigned < bestAssigned) {
          bestAssigned = assigned;
          bestRoom = room;
        }
      }
      if (bestRoom) break;
    }

    if (bestRoom) {
      const bottomTy = bestRoom.ty + bestRoom.height - 1;
      const spawnTy = this.mapSystem.canWalkOn(bestRoom.tx, bottomTy) ? bottomTy : bestRoom.ty;
      const candidateTx = bestRoom.tx + (slotIdx % Math.max(1, bestRoom.width));
      const spawnTx = this.mapSystem.canWalkOn(candidateTx, spawnTy) ? candidateTx : bestRoom.tx;
      if (this.mapSystem.canWalkOn(spawnTx, spawnTy)) {
        return { tx: spawnTx, ty: spawnTy, homeRoomId: bestRoom.id };
      }
    }

    const centerTx = Math.floor(this.mapSystem.width / 2);
    const floors = [1, 2, 1, 2];
    const cols = [centerTx - 2, centerTx + 1, centerTx - 1, centerTx];
    const ty = floors[slotIdx % floors.length] ?? 1;
    const desiredTx = cols[slotIdx % cols.length] ?? centerTx;
    const tx = this.mapSystem.canWalkOn(desiredTx, ty) ? desiredTx : centerTx;
    return { tx, ty, homeRoomId: null };
  }

  /**
   * 視覺人員數量嚴格跟隨實際聘用人數（取消免費自動補滿）：
   * - 按六種職種生成對應人數並分派至匹配設施（無匹配設施時於 B1/B2 走廊待命）
   * - 士兵自動組成 2–3 人巡邏編隊沿走廊巡邏與跨層迎擊
   * - 拆除設施唔會銷毀已聘人員，僅釋放房間歸屬並重配
   */
  private syncAmbientStaffPopulation(): void {
    // 1. 若某房間已拆除，清除其歸屬（保留已聘人員）
    for (let i = 0; i < this.ambientStaff.length; i += 1) {
      const agent = this.ambientStaff[i]!;
      if (agent.isTemporaryHero || agent.homeRoomId === null) continue;
      let exists = false;
      for (let r = 0; r < this.roomSystem.rooms.length; r += 1) {
        if (this.roomSystem.rooms[r]!.id === agent.homeRoomId) {
          exists = true;
          break;
        }
      }
      if (!exists) {
        agent.homeRoomId = null;
      }
    }

    const effectiveMaxStaff = this.getAmbientStaffCap();

    // 2. 逐一同步六種職種視覺人員數量
    for (const role of HIRING_ROLE_ORDER) {
      const targetCount = Math.max(0, this.staffHiringSystem.counts[role] ?? 0);
      const currentIndices: number[] = [];
      for (let i = 0; i < this.ambientStaff.length; i += 1) {
        const ag = this.ambientStaff[i]!;
        if (!ag.isTemporaryHero && ag.hiringRole === role) {
          currentIndices.push(i);
        }
      }

      // 2a. 若視覺人數多於實際聘用數（例如欠薪離職），由尾端移除多餘人員
      while (currentIndices.length > targetCount) {
        const removeIdx = currentIndices.pop()!;
        const removed = this.ambientStaff[removeIdx]!;
        for (let k = 0; k < this.ambientStaff.length; k += 1) {
          const other = this.ambientStaff[k]!;
          if (other.patrolLeader === removed) {
            other.patrolLeader = null;
            other.patrolSlot = 0;
          }
        }
        removed.sprite.destroy();
        removed.shadow.destroy();
        this.ambientStaff.splice(removeIdx, 1);
      }

      // 2b. 若有空閒走廊人員而新設施正需要此職種，將其指派至新設施
      for (let i = 0; i < this.ambientStaff.length; i += 1) {
        const ag = this.ambientStaff[i]!;
        if (ag.isTemporaryHero || ag.hiringRole !== role || ag.homeRoomId !== null) continue;
        const spot = this.pickSpawnSpotForRole(role, i);
        if (spot.homeRoomId !== null) {
          ag.homeRoomId = spot.homeRoomId;
        }
      }

      // 2c. 補足尚欠嘅已聘視覺人員
      let existingCount = currentIndices.length;
      const roleDef = HIRING_ROLE_DEFS[role];
      while (existingCount < targetCount && this.ambientStaff.length < effectiveMaxStaff) {
        const spot = this.pickSpawnSpotForRole(role, existingCount);
        const visualRole = roleDef.visualRoles[existingCount % roleDef.visualRoles.length]!;
        const seedIdx = existingCount * 7 + HIRING_ROLE_ORDER.indexOf(role) * 13;

        if (role === 'soldier') {
          // 優先併入同歸屬且少於 3 人嘅現有士兵巡邏編隊，否則新建巡邏隊長
          let joinLeader: AmbientStaffAgent | null = null;
          let joinSlot = 0;
          for (let i = 0; i < this.ambientStaff.length; i += 1) {
            const cand = this.ambientStaff[i]!;
            if (
              cand.isTemporaryHero ||
              cand.hiringRole !== 'soldier' ||
              cand.patrolSquadId < 0 ||
              cand.patrolSlot !== 0
            ) {
              continue;
            }
            if ((cand.homeRoomId ?? 0) !== (spot.homeRoomId ?? 0)) continue;
            let squadMembers = 1;
            for (let j = 0; j < this.ambientStaff.length; j += 1) {
              if (this.ambientStaff[j]!.patrolLeader === cand) squadMembers += 1;
            }
            if (squadMembers < 3) {
              joinLeader = cand;
              joinSlot = squadMembers;
              break;
            }
          }

          if (joinLeader) {
            this.addAmbientStaffMember(
              spot.tx,
              joinLeader.ty,
              visualRole,
              seedIdx,
              joinLeader.homeRoomId,
              joinLeader.patrolSquadId,
              joinSlot,
              joinLeader,
              'soldier'
            );
          } else {
            const squadId = this.nextPatrolSquadId;
            this.nextPatrolSquadId += 1;
            this.addAmbientStaffMember(
              spot.tx,
              spot.ty,
              visualRole,
              seedIdx,
              spot.homeRoomId,
              squadId,
              0,
              null,
              'soldier'
            );
          }
        } else {
          this.addAmbientStaffMember(
            spot.tx,
            spot.ty,
            visualRole,
            seedIdx,
            spot.homeRoomId,
            -1,
            0,
            null,
            role
          );
        }
        existingCount += 1;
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
      agent.animState.recoilPulse = 0;
      agent.animState.smoothAngle = 0;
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
  public spawnUndergroundInvasionSquad(
    requestedCount?: number,
    source: 'breach' | 'event' = 'event'
  ): number {
    const isEarlyChapter = this.missionId === 1 && this.wavesCleared <= 2;
    const effectiveMaxActive = isEarlyChapter
      ? Math.min(2, UNDERGROUND_INVASION_CONFIG.MAX_ACTIVE_INVADERS)
      : UNDERGROUND_INVASION_CONFIG.MAX_ACTIVE_INVADERS;
    const capRemaining =
      effectiveMaxActive -
      (this.undergroundInvaderUnits.length + this.pendingInvaderSpawns);
    if (capRemaining <= 0) return 0;

    const minSz = isEarlyChapter ? 1 : UNDERGROUND_INVASION_CONFIG.MIN_SQUAD_SIZE;
    const maxSz = isEarlyChapter ? 2 : UNDERGROUND_INVASION_CONFIG.MAX_SQUAD_SIZE;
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
      this.commandRoomOccupationMs = 0;
      this.commandOccupationWarnSec = -1;
    }

    this.spawnSingleUndergroundInvader(this.undergroundInvaderUnits.length, source);
    this.pendingInvaderSpawns += Math.max(0, count - 1);
    if (count > 1) {
      this.nextInvaderSpawnSource = source;
    }
    this.nextInvaderSpawnCooldownMs = UNDERGROUND_INVASION_CONFIG.STAGGER_SPAWN_MS;
    this.rallyUndergroundDefenders(false);

    // 自動平滑移鏡至入侵樓層／地下入口（玩家隨時可手動接管）
    if (this.camAutoMode !== 'special_closeup') {
      const centerTx = Math.floor(this.mapSystem.width / 2);
      const firstInv = this.undergroundInvaderUnits[0];
      const focusTx = firstInv ? firstInv.tx : centerTx;
      const focusTy = firstInv ? Math.max(1, firstInv.ty) : 1;
      const focusPos = crossTileToWorld(focusTx, focusTy, this.mapOriginX, this.mapOriginY);
      this.focusCameraSmooth(focusPos.x, focusPos.y, 1.04, 'underground_invasion', 2800);
    }

    audioSystem.playSfx('alarm');
    this.invasionAlarmSfxTimerMs = 5500;
    this.triggerRedVignettePulse('major');
    this.lastMessage = `🚨 敵軍突擊小隊（${count} 人）潛入地底！保安與留守英雄已自動迎擊（可按 [I] 或上方警報列一鍵增援）！`;
    this.game.events.emit('cutscene:show', '🚨 警報！敵軍突擊小隊潛入地底，保安與留守英雄立即迎擊！');
    this.emitHudState();
    return count;
  }

  private spawnUndergroundHeroInterceptor(): void {
    if (this.ambientStaff.some((a) => a.isTemporaryHero)) return;
    if (this.testUnit && this.testUnit.visible) return;
    if (this.ambientStaff.length >= this.getAmbientStaffCap()) return;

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
    const floorY = pos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 4;
    const heroTier = STAFF_COMBAT_TIERS.hero;
    const r1Frame = getR1HeroSheetFrame(reserveHero.id);
    const r1HeroTexKey = resolveR1HeroesSheetKey(this.textures);
    const hasR1Sheet = r1Frame !== undefined && this.textures.exists(r1HeroTexKey);
    const r1VFrame = getR1VillainSheetFrame(reserveHero.id);
    const r1VillainTexKey = resolveR1VillainsSheetKey(this.textures);
    const hasR1VillainSheet =
      r1VFrame !== undefined && this.textures.exists(r1VillainTexKey);
    const r2Frame = getR2HeroSheetFrame(reserveHero.id);
    const hasR2Sheet = r2Frame !== undefined && this.textures.exists(R2_HEROES_SHEET_KEY);
    const r2VFrame = getR2VillainSheetFrame(reserveHero.id);
    const hasR2VillainSheet =
      r2VFrame !== undefined && this.textures.exists(R2_VILLAINS_SHEET_KEY);
    const hasH01Sheet =
      this.textures.exists('hero-h01-action-sheet') && this.anims.exists('hero-h01-walk');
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
    let varietyIdleFrame = 0;
    let resolvedRoleKey: AmbientStaffRole = 'staff-guard';

    const fallbackSoldierRole: StaffVarietyRole =
      this.ambientStaff.length % 2 === 0 ? 'soldier_man' : 'soldier_woman';
    const fallbackSoldierVisual = resolveStaffSpriteVisual(this.textures, fallbackSoldierRole);

    if (hasR1Sheet && r1Frame !== undefined) {
      spr = this.add
        .sprite(pos.x, floorY, r1HeroTexKey, r1Frame)
        .setOrigin(0.5, 1)
        .setDisplaySize(52, 52);
      isVarietySheet = true;
    } else if (hasR1VillainSheet && r1VFrame !== undefined) {
      spr = this.add
        .sprite(pos.x, floorY, r1VillainTexKey, r1VFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(52, 52);
      isVarietySheet = true;
    } else if (hasR2Sheet && r2Frame !== undefined) {
      spr = this.add
        .sprite(pos.x, floorY, R2_HEROES_SHEET_KEY, r2Frame)
        .setOrigin(0.5, 1)
        .setDisplaySize(52, 52);
      isVarietySheet = true;
    } else if (hasR2VillainSheet && r2VFrame !== undefined) {
      spr = this.add
        .sprite(pos.x, floorY, R2_VILLAINS_SHEET_KEY, r2VFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(52, 52);
      isVarietySheet = true;
    } else if (
      (isR2HeroId(reserveHero.id) || isR2VillainId(reserveHero.id)) &&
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
    } else if (hasH01Sheet) {
      spr = this.add
        .sprite(pos.x, floorY, 'hero-h01-action-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(52, 52);
      walkAnimKey = 'hero-h01-walk';
      workAnimKey = 'hero-h01-walk';
      isVarietySheet = true;
    } else if (hasWolvSheet) {
      spr = this.add
        .sprite(pos.x, floorY, 'wolverine-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(48, 48);
      walkAnimKey = 'wolv-run';
      workAnimKey = 'wolv-idle';
      useLegacyAiSheet = true;
      spr.play('wolv-idle');
    } else if (fallbackSoldierVisual.isVarietySheet) {
      spr = this.add
        .sprite(pos.x, floorY, fallbackSoldierVisual.textureKey, fallbackSoldierVisual.frame)
        .setOrigin(0.5, 1)
        .setDisplaySize(
          VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE,
          VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE
        );
      walkAnimKey = getStaffVarietyWalkAnimKey(fallbackSoldierRole);
      varietyIdleFrame = fallbackSoldierVisual.frame;
      resolvedRoleKey = fallbackSoldierRole;
      isVarietySheet = true;
      if (this.anims.exists(walkAnimKey)) {
        spr.play(walkAnimKey);
      }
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

    spr.setAlpha(1);
    this.applyFactionOutlineGlow(spr, 'ally', false);
    this.staffLayer.add([shadow, spr]);
    const agent: AmbientStaffAgent = {
      sprite: spr,
      shadow,
      roleKey: resolvedRoleKey,
      combatRoleId: 'hero',
      legacyRole: 'staff-guard',
      walkAnimKey,
      workAnimKey,
      idleTexKey,
      isVarietySheet,
      varietyIdleFrame,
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
      patrolTargetTy: spawnTy,
      patrolRouteFloorIdx: 0,
      patrolFloorStayMs: 0,
      interceptTargetTy: -1,
      ty: spawnTy,
      dir: 1,
      speed: heroTier.moveSpeed,
      pauseMs: 0,
      elevatorRideMs: 0,
      elevatorRideTotalMs: 0,
      elevatorRideFromFloorY: 0,
      elevatorRideToFloorY: 0,
      elevatorPlan: this.createEmptyStaffElevatorPlan(),
      emoteCooldownMs: 3000,
      baseScaleX: spr.scaleX,
      baseScaleY: spr.scaleY,
      baseShadowScale: shadow.scaleX,
      footBottomPadPx: isVarietySheet ? 1 : 0,
      isSoldier: true,
      workStyle: 'idle',
      lastRoomCheckTx: spawnTx,
      lastRoomCheckTy: spawnTy,
      offscreenAccumMs: 0,
      animState: createStaffAnimState(7),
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
    const isEarlyChapter = this.missionId === 1 && this.wavesCleared <= 2;

    // 早期／分隊掩護目標：優先進攻外圍設施（保安室／動力室／工場／研究室／倉庫等），避免全體一湧直衝司令室
    const outerRooms = this.roomSystem.rooms
      .filter(
        (r) =>
          r.type !== 'command' &&
          r.status !== 'constructing' &&
          r.hp > 10 &&
          r.ty >= 1 &&
          r.ty <= 4
      )
      .sort((a, b) => {
        const priA = a.type === 'security' ? 0 : 1;
        const priB = b.type === 'security' ? 0 : 1;
        if (priA !== priB) return priA - priB;
        return a.ty - b.ty;
      });
    if (outerRooms.length > 0 && (isEarlyChapter || slotIdx > 0)) {
      const pickedOuter = outerRooms[slotIdx % outerRooms.length]!;
      const goalTy = pickedOuter.ty + pickedOuter.height - 1;
      const goalTx = pickedOuter.tx + Math.floor(pickedOuter.width / 2);
      if (this.mapSystem.canWalkOn(goalTx, goalTy)) {
        return { tx: goalTx, ty: goalTy };
      }
    }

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
    let bestReachablePath: TileCoord[] = [];
    const runBfs = (requireVerticalStructure: boolean): TileCoord[] | null => {
      const startKey = start.ty * width + start.tx;
      const goalKey = goal.ty * width + goal.tx;
      if (startKey === goalKey) return [goal];

      const queue: TileCoord[] = [start];
      const visited = new Set<number>([startKey]);
      const parent = new Map<number, TileCoord>();
      let head = 0;
      let bestKey = startKey;
      let bestDist = Math.abs(start.tx - goal.tx) + Math.abs(start.ty - goal.ty) * 4;
      const buildPath = (endKey: number, endTile: TileCoord): TileCoord[] => {
        const path: TileCoord[] = [];
        let step: TileCoord | undefined = endTile;
        let key = endKey;
        while (step && !(step.tx === start.tx && step.ty === start.ty)) {
          path.push(step);
          step = parent.get(key);
          if (step) key = step.ty * width + step.tx;
        }
        path.reverse();
        return path;
      };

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
              (currTile.structure === 'elevator' && nextTile?.structure === 'elevator') ||
              currTile.structure === 'stairs' ||
              nextTile?.structure === 'stairs' ||
              (curr.ty === 0 && next.ty === 1);
            if (!isVerticalLink) continue;
          }

          visited.add(nKey);
          parent.set(nKey, curr);
          const distToGoal = Math.abs(next.tx - goal.tx) + Math.abs(next.ty - goal.ty) * 4;
          if (distToGoal < bestDist) {
            bestDist = distToGoal;
            bestKey = nKey;
          }
          if (nKey === goalKey) {
            return buildPath(nKey, next);
          }
          queue.push(next);
        }
      }
      if (bestKey !== startKey) {
        bestReachablePath = buildPath(bestKey, {
          tx: bestKey % width,
          ty: Math.floor(bestKey / width),
        });
      }
      return null;
    };

    // 批25止穿牆：垂直移動只准經升降機／樓梯（地面破口落B1除外），
    // BFS到唔到目標就去最近可達格停低，唔准直線穿牆fallback。
    const strict = runBfs(true);
    if (strict) return strict;
    return bestReachablePath;
  }

  private syncUndergroundInvaderTargetsInPlace(): void {
    this.undergroundInvaders.length = 0;
    for (let i = 0; i < this.undergroundInvaderUnits.length; i += 1) {
      this.undergroundInvaders.push(this.undergroundInvaderUnits[i]!.targetRef);
    }
  }

  private spawnSingleUndergroundInvader(
    slotIdx: number,
    source: 'breach' | 'event' = 'event'
  ): boolean {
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

    this.applyFactionOutlineGlow(spr, 'enemy', false);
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
      source,
      motion: createProceduralMotionState(spr, shadow, {
        isGiant: false,
        weightClass: 'light',
        phaseOffset: slotIdx * 1.13,
        heightOffsetY: 22,
        defaultFacesLeft: true,
      }),
    };

    this.undergroundInvaderUnits.push(unit);
    this.syncUndergroundInvaderTargetsInPlace();
    return true;
  }

  private spawnUndergroundDeathFx(x: number, y: number): void {
    const hasAnimExplosion =
      this.textures.exists('fx-explosion-sheet') && this.anims.exists('fx-explosion-anim');
    if (hasAnimExplosion) {
      this.playExplosionSpriteFx(x, y - 18, 9525, 0.28);
    } else {
      const puff = this.add
        .image(x, y - 18, 'fx-explosion-puff')
        .setDepth(9525)
        .setScale(0.85)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.2);
      this.tweens.add({
        targets: puff,
        scaleX: 1.08,
        scaleY: 1.08,
        alpha: 0.9,
        duration: 60,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!puff.active) return;
          this.tweens.add({
            targets: puff,
            scaleX: 1.3,
            scaleY: 1.3,
            alpha: 0,
            duration: 260,
            ease: 'Cubic.easeOut',
            onComplete: () => puff.destroy(),
          });
        },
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

  /**
   * 判斷地面戰是否正處於雙方交戰或地面設施防禦階段：
   * 只要地面戰仍在進行且敵軍存活（包含我方地面單位全滅後敵軍進攻地面設施／入口階段），
   * 先延遲地下突破，待敵軍真正攻破入口並結束地面戰後立即啟動地下入侵（與 fix4 deferred 邏輯銜接）。
   */
  private isSurfaceCombatOngoing(): boolean {
    if (!this.liveBattleActive) return false;
    const hasAliveEnemy = this.liveEnemies.some((e) => e.hp > 0 && e.sprite.active);
    if (!hasAliveEnemy) return false;
    const hasAliveAlly =
      this.liveDefenders.some((d) => d.hp > 0 && (d.sprite.active || d.fusedHidden)) ||
      (this.liveHeroMech !== null && this.liveHeroMech.hp > 0 && this.liveHeroMech.sprite.active);
    if (hasAliveAlly) return true;
    return !this.liveWaveIsCounterattack && !this.liveWaveIsEarlyMonster && this.surfaceEntranceHp > 0;
  }

  private updateUndergroundInvasion(delta: number): void {
    const surfaceCombatOngoing = this.isSurfaceCombatOngoing();

    // 1. 地面戰交戰未分勝負期間暫停地下突破與增援生成，延遲至地面戰結束先觸發
    // （反攻據點與早期教學怪獸不觸發地下入侵；潛伏／間諜事件單位除外保留）
    if (this.liveBattleActive && !this.liveWaveIsCounterattack && !this.liveWaveIsEarlyMonster) {
      if (surfaceCombatOngoing) {
        if (!this.undergroundBreachTriggered) {
          this.undergroundBreachDelayMs = Math.max(0, this.undergroundBreachDelayMs - delta);
          if (this.undergroundBreachDelayMs <= 0) {
            this.undergroundBreachDeferred = true;
          }
        } else if (
          this.undergroundInvaderUnits.length === 0 &&
          this.pendingInvaderSpawns === 0
        ) {
          this.undergroundReinforceTimerMs = Math.max(0, this.undergroundReinforceTimerMs - delta);
          if (this.undergroundReinforceTimerMs <= 0) {
            this.undergroundReinforceDeferred = true;
          }
        }
      } else {
        if (!this.undergroundBreachTriggered) {
          this.undergroundBreachDelayMs -= delta;
          if (this.undergroundBreachDelayMs <= 0) {
            this.undergroundBreachTriggered = true;
            this.undergroundBreachDeferred = false;
            this.spawnUndergroundInvasionSquad(undefined, 'breach');
            this.game.events.emit('transition:waveWarning', {
              title: '敵軍突破入口潛入地底！',
              subtitle: '警衛與留守英雄立即迎擊！',
              level: 'critical',
            });
          }
        } else if (
          this.undergroundInvaderUnits.length === 0 &&
          this.pendingInvaderSpawns === 0
        ) {
          this.undergroundReinforceTimerMs -= delta;
          if (this.undergroundReinforceTimerMs <= 0) {
            this.undergroundReinforceDeferred = false;
            this.undergroundReinforceTimerMs = UNDERGROUND_INVASION_CONFIG.REINFORCE_INTERVAL_MS;
            this.spawnUndergroundInvasionSquad(
              UNDERGROUND_INVASION_CONFIG.MIN_SQUAD_SIZE,
              'breach'
            );
          }
        }
      }
    } else if (!this.liveBattleActive && !surfaceCombatOngoing) {
      if (this.undergroundPostVictoryWavePending) {
        this.undergroundPostVictoryDelayMs = Math.max(
          0,
          this.undergroundPostVictoryDelayMs - delta
        );
        if (
          !this.undergroundPostVictoryWarned &&
          this.undergroundPostVictoryDelayMs <= 6000
        ) {
          this.undergroundPostVictoryWarned = true;
          audioSystem.playSfx('alarm_warning');
          this.lastMessage =
            '⚠ 警戒：地面敵軍雖已擊退，但偵測到【新一波敵方滲透小隊】正從側翼逼近地下入口（約 6 秒後抵達，請準備按 [I] 迎擊）！';
          this.game.events.emit('transition:waveWarning', {
            title: '新一波威脅：敵方滲透小隊逼近！',
            subtitle: '約 6 秒後潛入地底，屆時可按 [I] 一鍵派保安與留守英雄迎擊！',
            level: 'warning',
          });
          this.emitHudState();
        }
        if (this.undergroundPostVictoryDelayMs > 0) {
          return;
        }
        this.undergroundPostVictoryWavePending = false;
        this.undergroundPostVictoryWarned = false;
        if (this.undergroundBreachDeferred && !this.undergroundBreachTriggered) {
          this.undergroundBreachDeferred = false;
          this.undergroundBreachTriggered = true;
          this.spawnUndergroundInvasionSquad(undefined, 'breach');
          this.lastMessage =
            '🚨 新一波地下滲透戰！另一波敵方特攻小隊潛入地底通道，警衛與留守英雄立即迎擊！';
          this.game.events.emit('transition:waveWarning', {
            title: '新一波敵軍潛入地底！',
            subtitle: '地面戰後另一波滲透小隊突破外圍，警衛立即迎擊！',
            level: 'critical',
          });
          this.emitHudState();
        } else if (
          this.undergroundReinforceDeferred &&
          this.undergroundInvaderUnits.length === 0 &&
          this.pendingInvaderSpawns === 0
        ) {
          this.undergroundReinforceDeferred = false;
          this.undergroundReinforceTimerMs = UNDERGROUND_INVASION_CONFIG.REINFORCE_INTERVAL_MS;
          this.spawnUndergroundInvasionSquad(
            UNDERGROUND_INVASION_CONFIG.MIN_SQUAD_SIZE,
            'breach'
          );
          this.lastMessage =
            '🚨 新一波增援滲透！另一波敵方突擊隊潛入地底，警衛與留守英雄迎擊！';
          this.game.events.emit('transition:waveWarning', {
            title: '新一波敵方增援潛入地底！',
            subtitle: '另一波滲透小隊突破外圍，警衛立即迎擊！',
            level: 'critical',
          });
          this.emitHudState();
        }
      } else if (this.undergroundBreachDeferred && !this.undergroundBreachTriggered) {
        this.undergroundBreachDeferred = false;
        this.undergroundBreachTriggered = true;
        this.spawnUndergroundInvasionSquad(undefined, 'breach');
        this.game.events.emit('transition:waveWarning', {
          title: '敵軍突破入口潛入地底！',
          subtitle: '警衛與留守英雄立即迎擊！',
          level: 'critical',
        });
      } else if (
        this.undergroundReinforceDeferred &&
        this.undergroundInvaderUnits.length === 0 &&
        this.pendingInvaderSpawns === 0
      ) {
        this.undergroundReinforceDeferred = false;
        this.undergroundReinforceTimerMs = UNDERGROUND_INVASION_CONFIG.REINFORCE_INTERVAL_MS;
        this.spawnUndergroundInvasionSquad(
          UNDERGROUND_INVASION_CONFIG.MIN_SQUAD_SIZE,
          'breach'
        );
      }
    }

    // 2. 分批投放剩餘突破步兵，避免同幀重疊（潛伏／間諜事件單位照常分批生成）
    if (this.pendingInvaderSpawns > 0) {
      this.nextInvaderSpawnCooldownMs -= delta;
      if (this.nextInvaderSpawnCooldownMs <= 0) {
        this.nextInvaderSpawnCooldownMs = UNDERGROUND_INVASION_CONFIG.STAGGER_SPAWN_MS;
        this.pendingInvaderSpawns -= 1;
        this.spawnSingleUndergroundInvader(
          this.undergroundInvaderUnits.length,
          this.nextInvaderSpawnSource
        );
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

    // 遞減所有陷阱冷卻（零配置熱迴圈）
    const traps = this.roomSystem.traps;
    for (let t = 0; t < traps.length; t += 1) {
      const tr = traps[t]!;
      if (tr.cooldownMs && tr.cooldownMs > 0) {
        tr.cooldownMs = tr.cooldownMs > delta ? tr.cooldownMs - delta : 0;
      }
    }
    let trapVisualDirty = false;
    let invaderHoldingCommandThisTick = false;

    for (let i = this.undergroundInvaderUnits.length - 1; i >= 0; i -= 1) {
      const inv = this.undergroundInvaderUnits[i]!;

      // 檢查是否踩中已武裝的地下陷阱（消耗次數、傷害／捕獲／即死）
      let steppedTrap = this.roomSystem.getTrapAt(inv.tx, inv.ty);
      if (!steppedTrap && inv.tx > 1) {
        const leftTrap = this.roomSystem.getTrapAt(inv.tx - 1, inv.ty);
        if (leftTrap && leftTrap.type === 'instakill_trap') {
          steppedTrap = leftTrap;
        }
      }
      if (steppedTrap && (steppedTrap.charges ?? 1) > 0 && (steppedTrap.cooldownMs ?? 0) <= 0) {
        const res = this.roomSystem.triggerTrap(steppedTrap, this.rng);
        if (res.triggered) {
          trapVisualDirty = true;
          const trapDef = TRAP_DEFS[steppedTrap.type];
          audioSystem.playSfx('trap');
          this.spawnSparkBurst(inv.x, inv.y - 16, res.kind === 'instakill' || Boolean(res.comboLabel));
          if (res.comboLabel) {
            this.spawnStatusPopup(
              inv.x,
              inv.y - 62,
              `✨ 陷阱組合：${res.comboLabel}!`,
              PALETTE.GOLD_BRIGHT
            );
          }
          // 連鎖爆炸濺射（damage+damage 或三連陷阱組合）
          if (res.splashDamage && res.splashDamage > 0 && res.splashRadiusPx && res.splashRadiusPx > 0) {
            this.spawnUndergroundDeathFx(inv.x, inv.y);
            for (let si = 0; si < this.undergroundInvaderUnits.length; si += 1) {
              const other = this.undergroundInvaderUnits[si]!;
              if (other === inv || other.hp <= 0 || other.ty !== inv.ty) continue;
              if (Math.abs(other.x - inv.x) <= res.splashRadiusPx) {
                other.hp = Math.max(0, other.hp - res.splashDamage);
                other.targetRef.hp = other.hp;
                this.spawnDamageNumber(other.x, other.y - 38, res.splashDamage, 'crit');
                this.spawnSparkBurst(other.x, other.y - 18, true);
              }
            }
          }

          if (res.kind === 'capture') {
            inv.surrendered = true;
            this.undergroundInvasionCaptured += 1;
            this.recordAchievementProgress('interrogate_prisoner', 1, 'add');
            this.spawnSurrenderFx(inv.x, inv.y);
            this.spawnStatusPopup(inv.x, inv.y - 42, `🪤 ${trapDef.name}捕獲!`, PALETTE.GOLD_BRIGHT);
            audioSystem.playSfx('treasure');
            this.game.events.emit('underground:invaderCaptured', {
              id: inv.id,
              name: inv.name,
            });
            inv.sprite.destroy();
            inv.shadow.destroy();
            this.undergroundInvaderUnits.splice(i, 1);
            if (res.depleted) {
              this.lastMessage = `⚠ (${steppedTrap.tx},${steppedTrap.ty})【${trapDef.name} Lv.${res.level}】次數耗盡！請按 [R] 或至「建造→陷阱與巡邏」補裝。`;
            }
            continue;
          } else if (res.kind === 'instakill') {
            inv.hp = 0;
            inv.targetRef.hp = 0;
            this.spawnStatusPopup(inv.x, inv.y - 44, `⚡ ${trapDef.name}即死!`, PALETTE.CRIMSON_RED);
            this.spawnUndergroundDeathFx(inv.x, inv.y);
            audioSystem.playSfx('explosion');
            inv.sprite.destroy();
            inv.shadow.destroy();
            this.undergroundInvaderUnits.splice(i, 1);
            if (res.depleted) {
              this.lastMessage = `⚠ (${steppedTrap.tx},${steppedTrap.ty})【${trapDef.name} Lv.${res.level}】次數耗盡！請按 [R] 或至「建造→陷阱與巡邏」補裝。`;
            }
            continue;
          } else if (res.damage > 0) {
            inv.hp = Math.max(0, inv.hp - res.damage);
            inv.targetRef.hp = inv.hp;
            this.spawnDamageNumber(
              inv.x,
              inv.y - 38,
              res.damage,
              res.level >= 2 ? 'crit' : 'player'
            );
            this.spawnStatusPopup(
              inv.x,
              inv.y - 50,
              steppedTrap.type === 'capture_trap' ? '掙脫捕獲!' : `🪤 ${trapDef.name} -${res.damage}`,
              PALETTE.AMBER_ORANGE
            );
            this.applyUnitHitFeedback(
              inv.sprite,
              inv.shadow,
              -inv.dir,
              false,
              inv.usesAiSheet ? 'enemy-trooper-ai-hit' : undefined,
              inv.usesAiSheet ? 'enemy-trooper-ai-walk' : undefined,
              inv.motion
            );
          }

          if (res.depleted) {
            this.lastMessage = `⚠ (${steppedTrap.tx},${steppedTrap.ty})【${trapDef.name} Lv.${res.level}】次數耗盡！請按 [R] 或至「建造→陷阱與巡邏」補裝。`;
          }
        }
      }

      // 同步來自保安／英雄於 updateStaffInvasionReaction 造成嘅傷害
      if (inv.targetRef.hp < inv.hp) {
        inv.hp = inv.targetRef.hp;
        this.applyUnitHitFeedback(
          inv.sprite,
          inv.shadow,
          -inv.dir,
          false,
          inv.usesAiSheet ? 'enemy-trooper-ai-hit' : undefined,
          inv.usesAiSheet ? 'enemy-trooper-ai-walk' : undefined,
          inv.motion
        );
      }

      // 最後一名入侵者低血或瀕死時有機會投降被俘
      const isLastInvader =
        this.undergroundInvaderUnits.length === 1 && this.pendingInvaderSpawns === 0;
      if (isLastInvader && !inv.surrendered && inv.hp <= inv.maxHp * 0.28) {
        const surrenderChance =
          UNDERGROUND_INVASION_CONFIG.SURRENDER_CHANCE +
          (hasInterrogation
            ? UNDERGROUND_INVASION_CONFIG.INTERROGATION_SURRENDER_BONUS *
              this.getFacilityEfficiencies().interrogation
            : 0);
        if (this.rng() < surrenderChance) {
          inv.surrendered = true;
          this.undergroundInvasionCaptured += 1;
          this.recordAchievementProgress('interrogate_prisoner', 1, 'add');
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
        this.enqueueDyingUnit(inv.sprite, inv.shadow, inv.motion, inv.y, inv.dir, -inv.dir);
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
        if (inv.attackTimerMs <= 0) {
          inv.attackTimerMs = inv.attackCooldownMs;
          if (inv.usesAiSheet) {
            this.playOneShotAnim(inv.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
          }
          triggerProceduralRecoil(inv.motion, faceDir, false);
          this.spawnMuzzleFlash(inv.x + faceDir * 16, inv.y - 24, faceDir, 0.15);
          this.spawnSparkBurst(staffTarget.sprite.x, staffTarget.sprite.y - 22, false);
          const dmg = Math.max(4, Math.round(inv.atk - staffTarget.def * 0.35));
          staffTarget.hp = Math.max(0, staffTarget.hp - dmg);
          this.spawnDamageNumber(staffTarget.sprite.x, staffTarget.sprite.y - 36, dmg, 'enemy');
          const hitSprite = staffTarget.sprite;
          hitSprite.setTint(0xff9c9c);
          this.time.delayedCall(75, () => {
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
        const ugView = this.cameras.main.worldView;
        const invOffscreen =
          inv.x < ugView.x - 100 ||
          inv.x > ugView.x + ugView.width + 100 ||
          inv.y < ugView.y - 100 ||
          inv.y > ugView.y + ugView.height + 100;
        inv.motion.lastAppliedOffsetX = 0;
        inv.sprite.setPosition(inv.x, inv.y);
        stepProceduralMotion(
          inv.sprite,
          inv.shadow,
          inv.motion,
          delta,
          inv.y,
          false,
          inv.dir,
          this.battleAuraGraphics,
          this.battleParticlePool,
          this.qualityProfile.tier,
          invOffscreen
        );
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
          if (!this.isPanning && this.camAutoMode !== 'special_closeup') {
            this.focusCameraSmooth(inv.x, inv.y - 24, 1.12, 'underground_invasion', 2400);
          }
          this.moraleInvasionMod = Math.max(-20, this.moraleInvasionMod - 10);
          this.adjustMorale(-8);
          this.economySystem.addFunds(-UNDERGROUND_INVASION_CONFIG.COMMAND_BREACH_FUNDS_PENALTY);
          this.lastMessage = `🚨 警報！敵軍突入司令室！緊急修復費 -${UNDERGROUND_INVASION_CONFIG.COMMAND_BREACH_FUNDS_PENALTY} 萬，士氣 -8！`;
          this.game.events.emit('cutscene:show', '🚨 警報！敵軍突入司令室！基地受損！');
          this.emitHudState();
        }
        if (inv.attackTimerMs <= 0) {
          inv.attackTimerMs = inv.attackCooldownMs;
          if (inv.usesAiSheet) {
            this.playOneShotAnim(inv.sprite, 'enemy-trooper-ai-fire', 'enemy-trooper-ai-walk');
          }
          triggerProceduralRecoil(inv.motion, inv.dir, false);
          const cmdDmg = Math.max(
            4,
            Math.round(
              UNDERGROUND_INVASION_CONFIG.COMMAND_BREACH_ROOM_DAMAGE *
                (1 - this.getManageTechBonuses().roomDamageReduction)
            )
          );
          this.roomSystem.damageRoomAt(inv.tx, inv.ty, cmdDmg, true);
          this.spawnSparkBurst(inv.x, inv.y - 22, true);
          this.spawnPixelBurst(inv.tx, inv.ty, 'fx-boom', 4);
          this.rebuildRoomVisuals();
        }
        if (currentRoom.hp <= 0) {
          invaderHoldingCommandThisTick = true;
        }
        const ugView = this.cameras.main.worldView;
        const invOffscreen =
          inv.x < ugView.x - 100 ||
          inv.x > ugView.x + ugView.width + 100 ||
          inv.y < ugView.y - 100 ||
          inv.y > ugView.y + ugView.height + 100;
        inv.motion.lastAppliedOffsetX = 0;
        inv.sprite.setPosition(inv.x, inv.y);
        stepProceduralMotion(
          inv.sprite,
          inv.shadow,
          inv.motion,
          delta,
          inv.y,
          false,
          inv.dir,
          this.battleAuraGraphics,
          this.battleParticlePool,
          this.qualityProfile.tier,
          invOffscreen
        );
        inv.targetRef.x = inv.x;
        inv.targetRef.ty = inv.ty;
        inv.targetRef.hp = inv.hp;
        continue;
      }

      // 沿路徑點移動（電梯／樓梯下層 → B1–B3 走廊 → 司令室）
      let invMoving = false;
      const wp = inv.waypoints[inv.waypointIndex];
      if (wp) {
        const wpPos = crossTileToWorld(wp.tx, wp.ty, this.mapOriginX, this.mapOriginY);
        const wpX = wpPos.x;
        const wpY = wpPos.y + th / 2 - 5;
        const dx = wpX - inv.x;
        const dy = wpY - inv.y;
        const dist = Math.hypot(dx, dy);
        const step = inv.speed * dt;
        invMoving = dist > 1;
        if (Math.abs(dx) > 2) {
          inv.dir = dx >= 0 ? 1 : -1;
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
          triggerProceduralRecoil(inv.motion, inv.dir, false);
          const roomDmg = Math.max(
            3,
            Math.round(inv.roomDamage * (1 - this.getManageTechBonuses().roomDamageReduction))
          );
          this.roomSystem.damageRoomAt(inv.tx, inv.ty, roomDmg);
          this.moraleInvasionMod = Math.max(-20, this.moraleInvasionMod - 3);
          this.adjustMorale(-2);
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

      const ugMoveView = this.cameras.main.worldView;
      const invMoveOffscreen =
        inv.x < ugMoveView.x - 100 ||
        inv.x > ugMoveView.x + ugMoveView.width + 100 ||
        inv.y < ugMoveView.y - 100 ||
        inv.y > ugMoveView.y + ugMoveView.height + 100;
      inv.motion.lastAppliedOffsetX = 0;
      inv.sprite.setPosition(inv.x, inv.y);
      stepProceduralMotion(
        inv.sprite,
        inv.shadow,
        inv.motion,
        delta,
        inv.y,
        invMoving,
        inv.dir,
        this.battleAuraGraphics,
        this.battleParticlePool,
        this.qualityProfile.tier,
        invMoveOffscreen
      );
      inv.targetRef.x = inv.x;
      inv.targetRef.ty = inv.ty;
      inv.targetRef.hp = inv.hp;
    }

    this.syncUndergroundInvaderTargetsInPlace();
    if (trapVisualDirty) {
      this.rebuildRoomVisuals();
      this.emitHudState();
    }

    // 司令室占領讀秒制：司令室耐久歸零後仍須敵軍持續佔據 10 秒先判負，畀玩家反應按 [I] 救援
    const COMMAND_OCCUPATION_DEFEAT_MS = 10000;
    if (invaderHoldingCommandThisTick && !this.economySystem.state.bankrupt) {
      this.commandRoomOccupationMs += delta;
      const remainSec = Math.max(
        0,
        Math.ceil((COMMAND_OCCUPATION_DEFEAT_MS - this.commandRoomOccupationMs) / 1000)
      );
      if (this.commandRoomOccupationMs >= COMMAND_OCCUPATION_DEFEAT_MS) {
        this.economySystem.state.bankrupt = true;
        this.economySystem.state.bankruptReason =
          '司令室遭敵軍持續占領，秘密基地淪陷！防衛作戰失敗。';
        this.cleanupUndergroundInvasion();
        this.enterDefeatPause();
        audioSystem.playSfx('alarm_critical');
        this.lastMessage = '✖ 司令室遭敵軍占領！秘密基地淪陷，作戰落敗！';
        this.game.events.emit('cutscene:show', '✖ 司令室遭敵軍占領！秘密基地淪陷！');
        this.emitHudState();
        return;
      }
      if (remainSec !== this.commandOccupationWarnSec && (remainSec <= 5 || remainSec % 2 === 0)) {
        this.commandOccupationWarnSec = remainSec;
        this.lastMessage = `🚨 司令室正遭敵軍占領！剩餘 ${remainSec} 秒淪陷，立即按 [I] 一鍵派保安／英雄救援！`;
        this.emitHudState();
      }
    } else if (this.commandRoomOccupationMs > 0) {
      this.commandRoomOccupationMs = Math.max(0, this.commandRoomOccupationMs - delta * 1.5);
      if (this.commandRoomOccupationMs === 0) {
        this.commandOccupationWarnSec = -1;
      }
    }

    // 全數入侵者擊退／俘虜結算
    if (
      this.undergroundInvasionActive &&
      this.pendingInvaderSpawns === 0 &&
      this.undergroundInvaderUnits.length === 0
    ) {
      this.undergroundInvasionActive = false;
      this.removeTemporaryHeroInterceptors();
      this.clearUndergroundInvaders();
      if (!this.liveBattleActive && this.battleHpGraphics) {
        this.battleHpGraphics.clear();
      }
      this.recordAchievementProgress('repel_invasion', 1, 'add');
      const reward = UNDERGROUND_INVASION_CONFIG.VICTORY_REWARD_FUNDS;
      this.economySystem.addFunds(reward);
      this.moraleBattleMod = Math.min(20, this.moraleBattleMod + 6);
      this.adjustMorale(5);
      audioSystem.playSfx('victory');
      if (this.undergroundInvasionCaptured > 0) {
        this.startInterrogationPresentation(null, false);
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
    this.undergroundBreachDeferred = false;
    this.undergroundReinforceDeferred = false;
    this.undergroundPostVictoryWavePending = false;
    this.undergroundPostVictoryDelayMs = 0;
    this.undergroundPostVictoryWarned = false;
    this.undergroundBreachDelayMs = 0;
    this.undergroundReinforceTimerMs = 0;
    this.undergroundCommandAlarmed = false;
    this.commandRoomOccupationMs = 0;
    this.commandOccupationWarnSec = -1;
    this.pendingInvaderSpawns = 0;
    this.nextInvaderSpawnSource = 'event';
    this.nextInvaderSpawnCooldownMs = 0;
    this.invasionAlarmSfxTimerMs = 0;
    if (this.invasionAlertTint) {
      this.invasionAlertTint.setAlpha(0);
    }
    this.removeTemporaryHeroInterceptors();
    this.clearUndergroundInvaders();
    for (const st of this.ambientStaff) {
      st.hp = st.maxHp;
      st.sprite.clearTint();
      st.sprite.setAlpha(1);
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

    if (kind === 'flee' || kind === 'engage') {
      const container = this.add.container(x, y - 46).setDepth(9215).setScale(0.65);
      const isEngage = kind === 'engage';
      const bw = isEngage ? 44 : 22;
      const bh = 18;
      const bg = this.add.graphics();
      bg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
      bg.fillRoundedRect(-bw * 0.5, -bh * 0.5, bw, bh, 3);
      bg.fillTriangle(-3, bh * 0.5, 3, bh * 0.5, 0, bh * 0.5 + 4);
      bg.lineStyle(1.5, isEngage ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT, 0.96);
      bg.strokeRoundedRect(-bw * 0.5, -bh * 0.5, bw, bh, 3);

      const txt = this.add
        .text(0, 0, isEngage ? '迎擊！' : '!', {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
          fontSize: isEngage ? '10px' : '13px',
          fontStyle: 'bold',
          color: isEngage ? PALETTE.CRIMSON_RED : PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(0.5, 0.5)
        .setResolution(2);

      container.add([bg, txt]);
      this.trackOrigPresentationObject(container);

      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Back.easeOut',
      });
      this.tweens.add({
        targets: container,
        y: y - 62,
        alpha: 0,
        delay: 260,
        duration: 720,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.activeStaffEmotes = Math.max(0, this.activeStaffEmotes - 1);
          if (container.active) container.destroy();
        },
      });

      if (kind === 'flee') {
        this.spawnFleePaperParticles(x, y - 16);
      }
      return;
    }

    const g = this.add.graphics({ x, y: y - 44 }).setDepth(9210);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.88);
    g.fillRect(-5, -5, 10, 9);
    g.fillRect(-1, 4, 2, 2);
    g.lineStyle(1, PALETTE_HEX.CYBER_CYAN, 0.95);
    g.strokeRect(-5, -5, 10, 9);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(-3, -1, 1, 1);
    g.fillRect(0, -1, 1, 1);
    g.fillRect(3, -1, 1, 1);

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

  /** 跨格時更新人員所處房型之崗位動作風格（零配置，僅於換格時查詢房間） */
  private refreshAgentWorkStyle(agent: AmbientStaffAgent, tx: number, ty: number): void {
    if (agent.lastRoomCheckTx === tx && agent.lastRoomCheckTy === ty) return;
    agent.lastRoomCheckTx = tx;
    agent.lastRoomCheckTy = ty;
    const room = this.roomSystem.getRoomAt(tx, ty);
    agent.workStyle = resolveStaffWorkStyle(
      room && room.status !== 'constructing' ? room.type : null,
      agent.roleKey
    );
  }

  /**
   * 統一套用人員程式化動畫（支援 72 人上限、腳底貼地、自動畫質降級與離屏略過細部微動態）：
   * - staff-variety-clean-sheet 單幀角色完全由程式化姿態驅動；
   * - 傳統多幀角色保留既有影格播放並疊加細微傾斜／呼吸／後座力表現。
   */
  private applyStaffProceduralVisual(
    agent: AmbientStaffAgent,
    delta: number,
    floorY: number,
    mode: StaffMotionMode,
    effectiveSpeed: number,
    inView: boolean
  ): void {
    // 批25：乘搭升降機期間逐幀插值樓層Y＋淡出淡入，唔再跨層瞬移閃現
    if (agent.elevatorRideMs > 0) {
      agent.elevatorRideMs = Math.max(0, agent.elevatorRideMs - delta);
      const total = Math.max(1, agent.elevatorRideTotalMs);
      const progress = Phaser.Math.Clamp(1 - agent.elevatorRideMs / total, 0, 1);
      const eased = Phaser.Math.Easing.Sine.InOut(progress);
      floorY = Phaser.Math.Linear(
        agent.elevatorRideFromFloorY,
        agent.elevatorRideToFloorY,
        eased
      );
      const rideAlpha =
        progress < 0.25
          ? Phaser.Math.Linear(1, 0.3, progress / 0.25)
          : progress > 0.75
            ? Phaser.Math.Linear(0.3, 1, (progress - 0.75) / 0.25)
            : 0.3;
      agent.sprite.setAlpha(rideAlpha);
      agent.shadow.setAlpha(rideAlpha * 0.6);
      if (agent.elevatorRideMs <= 0) {
        agent.sprite.setAlpha(1);
        agent.shadow.setAlpha(1);
      }
    } else if (agent.sprite.alpha !== 1) {
      // 確保所有基地人員停留／移動／作業狀態一律為實色 alpha=1（不影響房間建造中／停電透明度）
      agent.sprite.setAlpha(1);
      agent.shadow.setAlpha(1);
    }
    if (!inView) {
      agent.elevatorRideMs = 0;
      agent.sprite.setAlpha(1);
      agent.shadow.setAlpha(1);
      agent.sprite.y = floorY + agent.footBottomPadPx;
      agent.shadow.setPosition(agent.sprite.x, floorY + 1);
      return;
    }

    if (agent.isVarietySheet) {
      if (mode === 'walk' || mode === 'flee' || mode === 'intercept') {
        if (
          this.anims.exists(agent.walkAnimKey) &&
          (!agent.sprite.anims.isPlaying ||
            agent.sprite.anims.currentAnim?.key !== agent.walkAnimKey)
        ) {
          agent.sprite.play(agent.walkAnimKey, true);
        }
      } else if (
        mode === 'work' &&
        agent.varietyWorkAnimKey &&
        this.anims.exists(agent.varietyWorkAnimKey)
      ) {
        if (
          !agent.sprite.anims.isPlaying ||
          agent.sprite.anims.currentAnim?.key !== agent.varietyWorkAnimKey
        ) {
          agent.sprite.play(agent.varietyWorkAnimKey, true);
        }
      } else if (
        agent.varietyIdleAnimKey &&
        this.anims.exists(agent.varietyIdleAnimKey)
      ) {
        if (
          !agent.sprite.anims.isPlaying ||
          agent.sprite.anims.currentAnim?.key !== agent.varietyIdleAnimKey
        ) {
          agent.sprite.play(agent.varietyIdleAnimKey, true);
        }
      } else {
        if (agent.sprite.anims.isPlaying) {
          agent.sprite.stop();
        }
        if (Number(agent.sprite.frame.name) !== agent.varietyIdleFrame) {
          agent.sprite.setFrame(agent.varietyIdleFrame);
        }
      }
    } else {
      if (mode === 'walk' || mode === 'flee' || mode === 'intercept') {
        if (
          agent.sprite.anims.currentAnim?.key !== agent.walkAnimKey &&
          this.anims.exists(agent.walkAnimKey)
        ) {
          agent.sprite.play(agent.walkAnimKey);
        }
      } else if (agent.useLegacyAiSheet) {
        if (
          agent.sprite.anims.currentAnim?.key !== agent.workAnimKey &&
          this.anims.exists(agent.workAnimKey)
        ) {
          agent.sprite.play(agent.workAnimKey);
        }
      } else if (agent.sprite.anims.isPlaying) {
        agent.sprite.stop();
        agent.sprite.setTexture(agent.idleTexKey);
      }
    }

    stepStaffProceduralAnim(
      agent.sprite,
      agent.shadow,
      agent.animState,
      delta,
      floorY,
      agent.baseScaleX,
      agent.baseScaleY,
      agent.baseShadowScale,
      agent.dir,
      mode,
      agent.workStyle,
      effectiveSpeed,
      agent.isSoldier,
      this.qualityProfile.ambientStaffFullVisuals,
      agent.footBottomPadPx
    );
  }

  private getExcavatedFloors(): number[] {
    const floors: number[] = [];
    const maxTy = Math.min(this.mapSystem.height - 2, 12);
    for (let ty = 1; ty <= maxTy; ty += 1) {
      for (let tx = 1; tx < this.mapSystem.width - 1; tx += 1) {
        if (this.mapSystem.canWalkOn(tx, ty)) {
          floors.push(ty);
          break;
        }
      }
    }
    return floors.length > 0 ? floors : [1];
  }

  private resolveFloorsForPreset(preset: PatrolRoutePresetId, baseFloor: number): number[] {
    const excavated = this.getExcavatedFloors();
    const hasFloor = (f: number): boolean => excavated.includes(f);
    const floors: number[] = [];

    if (preset === 'local_floor') {
      floors.push(hasFloor(baseFloor) ? baseFloor : excavated[0] ?? 1);
    } else if (preset === 'upper_floors') {
      for (const f of [1, 2]) {
        if (hasFloor(f)) floors.push(f);
      }
      if (floors.length === 0) floors.push(baseFloor);
    } else if (preset === 'deep_patrol') {
      for (let f = 1; f <= 4; f += 1) {
        if (hasFloor(f)) floors.push(f);
      }
      if (baseFloor > 4 && hasFloor(baseFloor)) floors.push(baseFloor);
      if (floors.length === 0) floors.push(baseFloor);
    } else if (preset === 'command_guard') {
      const targetSet = new Set<number>([baseFloor]);
      for (let i = 0; i < this.roomSystem.rooms.length; i += 1) {
        const r = this.roomSystem.rooms[i]!;
        if (r.status === 'constructing') continue;
        if (r.type === 'command' || r.type === 'power' || r.type === 'security') {
          const rf = r.ty + r.height - 1;
          if (hasFloor(rf)) targetSet.add(rf);
        }
      }
      floors.push(...Array.from(targetSet).sort((a, b) => a - b));
    } else {
      floors.push(baseFloor);
    }

    return floors;
  }

  private ensurePatrolRoute(roomId: number, defaultFloor: number): SecurityPatrolRoute {
    const existing = this.securityPatrolRoutes.get(roomId);
    if (existing) return existing;
    const preset: PatrolRoutePresetId = roomId === 0 ? 'upper_floors' : 'deep_patrol';
    const route: SecurityPatrolRoute = {
      roomId,
      preset,
      floors: this.resolveFloorsForPreset(preset, defaultFloor),
      targetRoomTypes: [...PATROL_ROUTE_PRESETS[preset].targetRoomTypes],
    };
    this.securityPatrolRoutes.set(roomId, route);
    return route;
  }

  private applyPatrolRouteToSquad(roomId: number, route: SecurityPatrolRoute): void {
    const targetFloor = route.floors[0] ?? 1;
    for (let i = 0; i < this.ambientStaff.length; i += 1) {
      const ag = this.ambientStaff[i]!;
      if (ag.patrolSquadId >= 0 && ag.patrolSlot === 0 && (ag.homeRoomId ?? 0) === roomId) {
        ag.patrolRouteFloorIdx = 0;
        ag.patrolTargetTy = targetFloor;
        ag.patrolFloorStayMs = 2800;
      }
    }
  }

  private createEmptyStaffElevatorPlan(): StaffCrossFloorPlan {
    return {
      state: 'none',
      goalTx: -1,
      goalTy: -1,
      path: [],
      pathIndex: 0,
      elevatorTx: -1,
      fromTy: -1,
      toTy: -1,
      doorX: 0,
      exitTargetX: 0,
      cabinSlotOffsetX: 0,
      stateMs: 0,
      isStairs: false,
      stairsRideMs: 0,
      stairsRideTotalMs: 0,
      stairsFromFloorY: 0,
      stairsToFloorY: 0,
    };
  }

  private resetStaffElevatorPlan(agent: AmbientStaffAgent): void {
    const p = agent.elevatorPlan;
    p.state = 'none';
    p.goalTx = -1;
    p.goalTy = -1;
    p.path = [];
    p.pathIndex = 0;
    p.elevatorTx = -1;
    p.fromTy = -1;
    p.toTy = -1;
    p.stateMs = 0;
    p.isStairs = false;
    p.stairsRideMs = 0;
    p.stairsRideTotalMs = 0;
  }

  /**
   * 批26：檢查路徑內下一段跨層垂直段（合併同井道連續樓層為單次乘搭），設定 toElevator 狀態。
   * 若剩餘路徑無垂直段但仍有同層水平目標，直接進入 exiting 步行至目標。
   */
  private configureNextVerticalSegment(agent: AmbientStaffAgent): boolean {
    const plan = agent.elevatorPlan;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const currTx = Math.floor((agent.sprite.x - ox) / tw);
    const path = plan.path;
    if (plan.pathIndex >= path.length) {
      this.resetStaffElevatorPlan(agent);
      return false;
    }

    // 尋找由目前 pathIndex 起第一處 ty 變化
    let prev: TileCoord =
      plan.pathIndex > 0 ? path[plan.pathIndex - 1]! : { tx: currTx, ty: agent.ty };
    let vertStartIdx = -1;
    for (let i = plan.pathIndex; i < path.length; i += 1) {
      const step = path[i]!;
      if (step.ty !== prev.ty) {
        vertStartIdx = i;
        break;
      }
      prev = step;
    }

    if (vertStartIdx < 0) {
      // 剩餘全為同層水平路徑：步行至最終格
      const finalTile = path[path.length - 1]!;
      plan.elevatorTx = currTx;
      plan.fromTy = agent.ty;
      plan.toTy = agent.ty;
      plan.exitTargetX = ox + finalTile.tx * tw + tw * 0.5;
      plan.pathIndex = path.length;
      plan.state = 'exiting';
      plan.stateMs = 0;
      plan.isStairs = false;
      return true;
    }

    const entryTile = prev;
    const shaftTx = entryTile.tx;
    const fromTy = entryTile.ty;
    let vertEndIdx = vertStartIdx;
    let toTy = path[vertStartIdx]!.ty;
    while (
      vertEndIdx + 1 < path.length &&
      path[vertEndIdx + 1]!.tx === shaftTx &&
      path[vertEndIdx + 1]!.ty !== toTy
    ) {
      vertEndIdx += 1;
      toTy = path[vertEndIdx]!.ty;
    }

    // 判斷此垂直段係咪完整升降機井道（起訖及中間每格均為 elevator）
    const minTy = Math.min(fromTy, toTy);
    const maxTy = Math.max(fromTy, toTy);
    let allElevator = true;
    for (let y = minTy; y <= maxTy; y += 1) {
      if (this.mapSystem.getTile(shaftTx, y)?.structure !== 'elevator') {
        allElevator = false;
        break;
      }
    }

    // 計算出廂後同層目標 X（取垂直段之後同層最遠連續點，直至下一次轉層或終點）
    let exitTileTx = shaftTx;
    let nextIdxAfterExit = vertEndIdx + 1;
    for (let i = vertEndIdx + 1; i < path.length; i += 1) {
      const s = path[i]!;
      if (s.ty !== toTy) {
        nextIdxAfterExit = i;
        break;
      }
      exitTileTx = s.tx;
      nextIdxAfterExit = i + 1;
    }
    if (exitTileTx === shaftTx) {
      // 若目標正正喺井道格，出廂後略為企向相鄰可行走格避免佔用井道
      if (this.mapSystem.canWalkOn(shaftTx - 1, toTy)) {
        exitTileTx = shaftTx - 1;
      } else if (this.mapSystem.canWalkOn(shaftTx + 1, toTy)) {
        exitTileTx = shaftTx + 1;
      }
    }

    const shaftX = ox + shaftTx * tw + tw * 0.5;
    // 𨋢口等待位置：行近井道入口邊緣（左右視乎接近方向，已喺井道範圍內則就地準備入廂）
    let doorX = shaftX;
    if (agent.sprite.x < shaftX - tw * 0.38) {
      doorX = shaftX - tw * 0.4;
    } else if (agent.sprite.x > shaftX + tw * 0.38) {
      doorX = shaftX + tw * 0.4;
    }

    // 多人同乘橫向排位偏移（-12..+12 px，完全鎖定喺 72px 廂體內）
    const slotOffsets = [0, -10, 10, -16, 16];
    let activeInShaft = 0;
    for (let i = 0; i < this.ambientStaff.length; i += 1) {
      const other = this.ambientStaff[i]!;
      if (other === agent) continue;
      const op = other.elevatorPlan;
      if (
        !op.isStairs &&
        op.elevatorTx === shaftTx &&
        (op.state === 'boarding' || op.state === 'riding')
      ) {
        activeInShaft += 1;
      }
    }

    plan.elevatorTx = shaftTx;
    plan.fromTy = fromTy;
    plan.toTy = toTy;
    plan.doorX = doorX;
    plan.exitTargetX = ox + exitTileTx * tw + tw * 0.5;
    plan.cabinSlotOffsetX = slotOffsets[activeInShaft % slotOffsets.length] ?? 0;
    plan.pathIndex = nextIdxAfterExit;
    plan.isStairs = !allElevator;
    plan.state = 'toElevator';
    plan.stateMs = 0;
    plan.stairsRideMs = 0;
    plan.stairsRideTotalMs = 0;
    return true;
  }

  /**
   * 批26：為員工指派跨層目標（經現有 BFS 驗證連通性；無升降機／樓梯連通時拒絕出發，絕不瞬移或跳落）
   */
  private assignStaffCrossFloorGoal(
    agent: AmbientStaffAgent,
    goalTx: number,
    goalTy: number
  ): boolean {
    if (goalTy < 1 || goalTy >= this.mapSystem.height - 1) return false;
    if (!this.mapSystem.canWalkOn(goalTx, goalTy)) return false;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const currTx = Math.floor((agent.sprite.x - ox) / tw);
    const currTy = agent.ty;
    if (currTx === goalTx && currTy === goalTy) {
      return false;
    }

    const path = this.findUndergroundPath({ tx: currTx, ty: currTy }, { tx: goalTx, ty: goalTy });
    if (path.length === 0) return false;
    const last = path[path.length - 1]!;
    // 嚴格檢查 BFS 是否真正可達目標樓層（未連通時唔准亂跳）
    if (last.ty !== goalTy) {
      return false;
    }
    // 額外確認唔會經地面 ty=0 繞路
    for (let i = 0; i < path.length; i += 1) {
      if (path[i]!.ty < 1) return false;
    }

    const plan = agent.elevatorPlan;
    plan.goalTx = last.tx;
    plan.goalTy = last.ty;
    plan.path = path;
    plan.pathIndex = 0;
    agent.pauseMs = 0;
    return this.configureNextVerticalSegment(agent);
  }

  /**
   * 批26：執行員工升降機段狀態機（toElevator → boarding → riding → exiting）
   * 回傳 true 代表此幀位置與視覺已由升降機流程接管。
   */
  private stepStaffElevatorPlan(
    agent: AmbientStaffAgent,
    delta: number,
    dt: number,
    baseFloorY: number,
    tw: number,
    th: number,
    ox: number,
    walkSpeed: number,
    inView: boolean
  ): boolean {
    const plan = agent.elevatorPlan;
    if (plan.state === 'none') return false;

    const shaftX = ox + plan.elevatorTx * tw + tw * 0.5;
    const currentFloorY = baseFloorY + agent.ty * th;

    if (plan.state === 'toElevator') {
      const dx = plan.doorX - agent.sprite.x;
      const step = walkSpeed * dt;
      if (Math.abs(dx) <= Math.max(3, step)) {
        agent.sprite.x = plan.doorX;
        plan.state = 'boarding';
        plan.stateMs = 0;
        // 若係升降機，確保廂體已建立
        if (!plan.isStairs) {
          this.syncElevatorCabinForColumn(plan.elevatorTx);
        }
        this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'idle', 0, inView);
        return true;
      }
      const moveDir: 1 | -1 = dx >= 0 ? 1 : -1;
      const nextX = agent.sprite.x + moveDir * step;
      const nextTx = Math.floor((nextX + moveDir * 10 - ox) / tw);
      if (!this.mapSystem.canWalkOn(nextTx, agent.ty)) {
        this.resetStaffElevatorPlan(agent);
        return false;
      }
      agent.dir = moveDir;
      agent.sprite.x = nextX;
      this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'walk', walkSpeed, inView);
      return true;
    }

    if (plan.state === 'boarding') {
      if (plan.isStairs) {
        // 樓梯直接行到格心並開始平滑上下
        const dx = shaftX - agent.sprite.x;
        const step = walkSpeed * dt;
        if (Math.abs(dx) > Math.max(2, step)) {
          const moveDir: 1 | -1 = dx >= 0 ? 1 : -1;
          agent.dir = moveDir;
          agent.sprite.x += moveDir * step;
          this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'walk', walkSpeed, inView);
          return true;
        }
        agent.sprite.x = shaftX;
        plan.stairsFromFloorY = baseFloorY + plan.fromTy * th;
        plan.stairsToFloorY = baseFloorY + plan.toTy * th;
        plan.stairsRideTotalMs = Math.max(380, Math.abs(plan.toTy - plan.fromTy) * 420);
        plan.stairsRideMs = plan.stairsRideTotalMs;
        plan.state = 'riding';
        plan.stateMs = 0;
        this.applyStaffProceduralVisual(agent, delta, plan.stairsFromFloorY, 'walk', walkSpeed, inView);
        return true;
      }

      // 升降機：等待廂體到達 fromTy，再開步企入廂體槽位
      this.syncElevatorCabinForColumn(plan.elevatorTx);
      const cabin = this.elevatorCabins.get(plan.elevatorTx);
      if (!cabin) {
        this.resetStaffElevatorPlan(agent);
        return false;
      }
      const fromCabinY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + plan.fromTy * th + th * 0.5;
      const cabinAtFloor =
        Math.abs(cabin.sprite.y - fromCabinY) <= 1.5 &&
        !cabin.moving &&
        !(cabin.tween && cabin.tween.isPlaying());

      if (!cabinAtFloor) {
        // 廂體未到：喺𨋢口面向井道待機等候
        if (Math.abs(shaftX - agent.sprite.x) > 2) {
          agent.dir = shaftX >= agent.sprite.x ? 1 : -1;
        }
        this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'idle', 0, inView);
        return true;
      }

      // 廂體已到：行入廂內橫向排位 slotX
      const slotX = shaftX + plan.cabinSlotOffsetX;
      const dx = slotX - agent.sprite.x;
      const step = walkSpeed * dt;
      if (Math.abs(dx) > Math.max(2, step)) {
        const moveDir: 1 | -1 = dx >= 0 ? 1 : -1;
        agent.dir = moveDir;
        agent.sprite.x += moveDir * step;
        this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'walk', walkSpeed, inView);
        return true;
      }

      // 已企定入廂體內：短暫關門節拍後鎖定乘梯
      agent.sprite.x = slotX;
      plan.stateMs += delta;
      this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'idle', 0, inView);
      if (plan.stateMs >= 140) {
        plan.state = 'riding';
        plan.stateMs = 0;
      }
      return true;
    }

    if (plan.state === 'riding') {
      if (plan.isStairs) {
        plan.stairsRideMs = Math.max(0, plan.stairsRideMs - delta);
        const total = Math.max(1, plan.stairsRideTotalMs);
        const progress = Phaser.Math.Clamp(1 - plan.stairsRideMs / total, 0, 1);
        const interpFloorY = Phaser.Math.Linear(
          plan.stairsFromFloorY,
          plan.stairsToFloorY,
          Phaser.Math.Easing.Sine.InOut(progress)
        );
        agent.sprite.x = shaftX;
        agent.ty = Math.round((interpFloorY - baseFloorY) / th);
        this.applyStaffProceduralVisual(agent, delta, interpFloorY, 'walk', walkSpeed, inView);
        if (plan.stairsRideMs <= 0) {
          agent.ty = plan.toTy;
          plan.state = 'exiting';
          plan.stateMs = 0;
        }
        return true;
      }

      // 升降機 riding：位置嚴格鎖定於廂體內，y 與廂體 sprite.y 完全同步，不可自行行/跌
      const cabin = this.elevatorCabins.get(plan.elevatorTx);
      if (!cabin) {
        agent.ty = plan.toTy;
        this.resetStaffElevatorPlan(agent);
        return false;
      }
      const cabinFloorY = cabin.sprite.y + th * 0.5 - 4;
      const baseCabinCenterY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + th * 0.5;
      agent.sprite.x = shaftX + plan.cabinSlotOffsetX;
      agent.ty = Math.round((cabin.sprite.y - baseCabinCenterY) / th);
      agent.sprite.setAlpha(1);
      agent.shadow.setAlpha(1);
      this.applyStaffProceduralVisual(agent, delta, cabinFloorY, 'idle', 0, inView);

      const toCabinY = baseCabinCenterY + plan.toTy * th;
      if (Math.abs(cabin.sprite.y - toCabinY) <= 1.0) {
        agent.ty = plan.toTy;
        plan.state = 'exiting';
        plan.stateMs = 0;
      }
      return true;
    }

    // plan.state === 'exiting'：廂體到達目標層後出廂並步行至目標位置
    const destX = plan.exitTargetX;
    const dx = destX - agent.sprite.x;
    const step = walkSpeed * dt;
    if (Math.abs(dx) <= Math.max(3, step)) {
      agent.sprite.x = destX;
      this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'idle', 0, inView);
      if (plan.pathIndex < plan.path.length) {
        // 若路徑仍有後續轉層段，自動銜接下一段
        this.configureNextVerticalSegment(agent);
      } else {
        this.resetStaffElevatorPlan(agent);
        agent.pauseMs = 500;
      }
      return true;
    }

    const moveDir: 1 | -1 = dx >= 0 ? 1 : -1;
    const nextX = agent.sprite.x + moveDir * step;
    const nextTx = Math.floor((nextX + moveDir * 10 - ox) / tw);
    if (!this.mapSystem.canWalkOn(nextTx, agent.ty)) {
      this.resetStaffElevatorPlan(agent);
      return false;
    }
    agent.dir = moveDir;
    agent.sprite.x = nextX;
    this.applyStaffProceduralVisual(agent, delta, currentFloorY, 'walk', walkSpeed, inView);
    return true;
  }

  /**
   * 零配置尋找當前樓層通往下一樓層（stepDir = +1/-1）最近的樓梯或電梯 X 格座標；找不到回傳 -1
   */
  private findNearestVerticalLinkTx(fromTx: number, floorTy: number, stepDir: 1 | -1): number {
    const nextTy = floorTy + stepDir;
    if (nextTy < 1 || nextTy >= this.mapSystem.height - 1) return -1;
    let bestTx = -1;
    let bestDist = 9999;
    for (let tx = 1; tx < this.mapSystem.width - 1; tx += 1) {
      const tCurr = this.mapSystem.getTile(tx, floorTy);
      const tNext = this.mapSystem.getTile(tx, nextTy);
      if (!tCurr || !tNext) continue;
      if (tCurr.geology !== 'excavated' || tNext.geology !== 'excavated') continue;
      const isLink =
        (tCurr.structure === 'elevator' && tNext.structure === 'elevator') ||
        tCurr.structure === 'stairs' ||
        tNext.structure === 'stairs';
      if (!isLink) continue;
      const d = Math.abs(tx - fromTx);
      if (d < bestDist) {
        bestDist = d;
        bestTx = tx;
      }
    }
    return bestTx;
  }

  /**
   * 執行地底入侵／地面警報下嘅人員反應（文職撤離、警衛／士兵沿巡邏路線跨層攔截迎擊）。
   * 回傳 true 代表此幀已由戰鬥／撤離邏輯接管。
   */
  private updateStaffInvasionReaction(
    agent: AmbientStaffAgent,
    delta: number,
    dt: number,
    floorY: number,
    tw: number,
    inView: boolean
  ): boolean {
    // 批26：正在入廂或乘搭升降機途中，由升降機狀態機全權接管，唔俾入侵邏輯拉走／瞬移
    if (
      agent.elevatorPlan.state === 'boarding' ||
      agent.elevatorPlan.state === 'riding'
    ) {
      return false;
    }
    if (agent.elevatorRideMs > 0) {
      this.applyStaffProceduralVisual(agent, delta, floorY, 'intercept', 0, inView);
      return true;
    }
    if (agent.attackTimerMs > 0) {
      agent.attackTimerMs = agent.attackTimerMs > delta ? agent.attackTimerMs - delta : 0;
    }

    // 1. 地底走廊入侵者掛鉤（同樓層立即迎擊；保安巡邏兵亦會跨層趕往路線上或鄰近樓層攔截）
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

      const engageDetectRange = agent.behavior === 'engage' ? 480 : 260;
      if (nearest && nearestDist <= engageDetectRange) {
        agent.interceptTargetTy = -1;
        if (agent.behavior === 'flee') {
          agent.reaction = 'flee';
          const awayDir: 1 | -1 = nearest.x >= agent.sprite.x ? -1 : 1;
          agent.dir = awayDir;
          const fleeSpeed = agent.speed * STAFF_COMBAT_TIERS[agent.combatTier].fleeSpeedMultiplier;
          const nextX = agent.sprite.x + awayDir * fleeSpeed * dt;
          const nextTx = Math.floor((nextX + awayDir * 14 - this.mapOriginX) / tw);
          if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
            agent.sprite.x = nextX;
            this.applyStaffProceduralVisual(agent, delta, floorY, 'flee', fleeSpeed, inView);
          } else {
            // 受困於死路：進入蹲伏發抖驚恐姿態
            this.applyStaffProceduralVisual(agent, delta, floorY, 'flee', 0, inView);
          }
          if (
            inView &&
            agent.emoteCooldownMs <= 0 &&
            this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES
          ) {
            this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'flee');
            const fleeTx = Math.floor((agent.sprite.x - this.mapOriginX) / tw);
            this.triggerRoomAlarmLamp(fleeTx, agent.ty);
            agent.emoteCooldownMs = 4500 + this.rng() * 2500;
          }
          return true;
        }

        // 士兵／警衛於走廊主動迎擊入侵者
        agent.reaction = 'engage';
        const faceDir: 1 | -1 = nearest.x >= agent.sprite.x ? 1 : -1;
        agent.dir = faceDir;
        if (nearestDist > agent.engageRangePx) {
          const interceptSpeed = agent.speed * 1.3;
          const nextX = agent.sprite.x + faceDir * interceptSpeed * dt;
          const nextTx = Math.floor((nextX + faceDir * 14 - this.mapOriginX) / tw);
          if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
            agent.sprite.x = nextX;
            this.applyStaffProceduralVisual(
              agent,
              delta,
              floorY,
              'intercept',
              interceptSpeed,
              inView
            );
          } else {
            this.applyStaffProceduralVisual(agent, delta, floorY, 'engage_fire', 0, inView);
          }
        } else {
          if (agent.attackTimerMs <= 0) {
            agent.attackTimerMs = agent.attackCooldownMs;
            nearest.hp = Math.max(0, nearest.hp - agent.atk);
            triggerStaffAttackRecoil(agent.animState);
            this.spawnDamageNumber(
              nearest.x,
              floorY - 36,
              agent.atk,
              agent.combatTier === 'hero' ? 'crit' : 'player'
            );
            this.spawnMuzzleFlash(agent.sprite.x + faceDir * 14, floorY - 24, faceDir, 0.14);
            this.spawnSparkBurst(nearest.x, floorY - 22, false);
            this.game.events.emit('underground:staffEngage', {
              roleKey: agent.roleKey,
              tier: agent.combatTier,
              targetId: nearest.id,
              damage: agent.atk,
            });
            if (
              inView &&
              agent.emoteCooldownMs <= 0 &&
              this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES
            ) {
              this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'engage');
              agent.emoteCooldownMs = 5000 + this.rng() * 2500;
            }
          }
          this.applyStaffProceduralVisual(agent, delta, floorY, 'engage_fire', 0, inView);
        }
        return true;
      }

      // 跨層攔截：保安巡邏士兵發現巡邏路線上其他樓層有入侵者，立即循樓梯／電梯跨層增援！
      if (agent.behavior === 'engage') {
        const route = this.securityPatrolRoutes.get(agent.homeRoomId ?? 0);
        let interceptFloor = -1;
        let bestFloorDiff = 999;
        for (let j = 0; j < invCount; j += 1) {
          const inv = this.undergroundInvaders[j]!;
          if (inv.hp <= 0 || inv.ty < 1) continue;
          const onRoute = route ? route.floors.includes(inv.ty) : Math.abs(inv.ty - agent.ty) <= 2;
          if (!onRoute && Math.abs(inv.ty - agent.ty) > 1) continue;
          const diff = Math.abs(inv.ty - agent.ty);
          if (diff > 0 && diff < bestFloorDiff) {
            bestFloorDiff = diff;
            interceptFloor = inv.ty;
          }
        }

        if (interceptFloor > 0) {
          agent.reaction = 'engage';
          agent.interceptTargetTy = interceptFloor;
          if (agent.elevatorPlan.state === 'none') {
            const stepDir: 1 | -1 = interceptFloor > agent.ty ? 1 : -1;
            const currTx = Math.floor((agent.sprite.x - this.mapOriginX) / tw);
            const linkTx = this.findNearestVerticalLinkTx(currTx, agent.ty, stepDir);
            if (linkTx >= 0) {
              const goalTx = this.mapSystem.canWalkOn(linkTx - 1, interceptFloor)
                ? linkTx - 1
                : this.mapSystem.canWalkOn(linkTx + 1, interceptFloor)
                  ? linkTx + 1
                  : linkTx;
              this.assignStaffCrossFloorGoal(agent, goalTx, interceptFloor);
            }
          }
          if (agent.elevatorPlan.state !== 'none') {
            return false;
          }
        }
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
          this.applyStaffProceduralVisual(agent, delta, floorY, 'flee', fleeSpeed, inView);
          if (
            inView &&
            agent.emoteCooldownMs <= 0 &&
            this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES
          ) {
            this.spawnStaffStatusIcon(agent.sprite.x, floorY, 'flee');
            agent.emoteCooldownMs = 6500 + this.rng() * 3500;
          }
          return true;
        }
      } else if (agent.behavior === 'engage' && distToShaft > 48 && distToShaft < 260) {
        agent.reaction = 'engage';
        const toShaftDir: 1 | -1 = entranceX >= agent.sprite.x ? 1 : -1;
        agent.dir = toShaftDir;
        const interceptSpeed = agent.speed * 1.2;
        const nextX = agent.sprite.x + toShaftDir * interceptSpeed * dt;
        const nextTx = Math.floor((nextX + toShaftDir * 14 - this.mapOriginX) / tw);
        if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
          agent.sprite.x = nextX;
          this.applyStaffProceduralVisual(
            agent,
            delta,
            floorY,
            'intercept',
            interceptSpeed,
            inView
          );
          if (
            inView &&
            agent.emoteCooldownMs <= 0 &&
            this.activeStaffEmotes < MAX_CONCURRENT_STAFF_EMOTES
          ) {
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
    // 批26：同幀先步進升降機廂體，確保 riding 員工 y 與廂體完全同步
    this.updateElevatorCabins(delta);

    const staff = this.ambientStaff;
    const count = staff.length;
    if (count === 0) return;

    const dt = delta * 0.001;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const ox = this.mapOriginX;
    const baseFloorY = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + th - 4;
    const moraleWorkSpeed = this.getMoraleEffect().workSpeedMult;
    const view = this.cameras.main.worldView;
    const viewLeft = view.x - 80;
    const viewRight = view.x + view.width + 80;
    const viewTop = view.y - 80;
    const viewBottom = view.y + view.height + 80;

    // 離屏人員每幀更新預算上限（輪巡分攤，零配置確保 72 人全滿仍維持穩定 60fps）
    const offscreenBudget = this.qualityProfile.ambientStaffFullVisuals
      ? MAX_OFFSCREEN_STAFF_UPDATES_HIGH
      : MAX_OFFSCREEN_STAFF_UPDATES_LOW;
    const hasAlert = this.undergroundInvaders.length > 0 || this.liveBattleActive;
    const startIdx = this.offscreenStaffCursor % count;
    let nextCursor = startIdx;
    let offscreenUpdated = 0;

    for (let k = 0; k < count; k += 1) {
      const idx = (startIdx + k) % count;
      const agent = staff[idx]!;
      if (!agent.sprite.visible || agent.hp <= 0) continue;

      const floorY = baseFloorY + agent.ty * th;
      const inView =
        agent.sprite.x >= viewLeft &&
        agent.sprite.x <= viewRight &&
        floorY >= viewTop &&
        floorY <= viewBottom;

      if (hasAlert) {
        if (agent.emoteCooldownMs > 0) {
          agent.emoteCooldownMs = agent.emoteCooldownMs > delta ? agent.emoteCooldownMs - delta : 0;
        }
        if (this.updateStaffInvasionReaction(agent, delta, dt, floorY, tw, inView)) {
          agent.offscreenAccumMs = 0;
          continue;
        }
      } else if (agent.reaction !== 'ambient') {
        agent.reaction = 'ambient';
      }

      // 批26：執行中嘅跨層升降機狀態機（無論在屏或離屏都完整步進，杜絕跳層／瞬移／滯留）
      if (agent.elevatorPlan.state !== 'none') {
        const planSpeed =
          agent.reaction === 'engage'
            ? agent.speed * 1.35
            : agent.speed * moraleWorkSpeed;
        if (
          this.stepStaffElevatorPlan(
            agent,
            delta,
            dt,
            baseFloorY,
            tw,
            th,
            ox,
            planSpeed,
            inView
          )
        ) {
          agent.offscreenAccumMs = 0;
          continue;
        }
      }

      // 離屏人員：受每幀更新上限節流，僅維持基礎走廊位移，略過所有細部動畫與表情運算
      if (!inView) {
        if (offscreenUpdated >= offscreenBudget) {
          const acc = agent.offscreenAccumMs + delta;
          agent.offscreenAccumMs = acc > 350 ? 350 : acc;
          continue;
        }
        offscreenUpdated += 1;
        nextCursor = (idx + 1) % count;
        if (agent.sprite.alpha !== 1) agent.sprite.setAlpha(1);
        const offDelta = Math.min(350, delta + agent.offscreenAccumMs);
        agent.offscreenAccumMs = 0;
        const offDt = offDelta * 0.001;
        if (!hasAlert && agent.emoteCooldownMs > 0) {
          agent.emoteCooldownMs =
            agent.emoteCooldownMs > offDelta ? agent.emoteCooldownMs - offDelta : 0;
        }
        if (agent.pauseMs > 0) {
          agent.pauseMs -= offDelta;
        } else if (agent.patrolLeader === null) {
          const nextX = agent.sprite.x + agent.dir * agent.speed * offDt;
          const nextTx = Math.floor((nextX + agent.dir * 14 - ox) / tw);
          if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
            agent.sprite.x = nextX;
            agent.shadow.x = nextX;
          } else {
            agent.dir = agent.dir === 1 ? -1 : 1;
          }
        }
        continue;
      }

      agent.offscreenAccumMs = 0;
      if (!hasAlert && agent.emoteCooldownMs > 0) {
        agent.emoteCooldownMs = agent.emoteCooldownMs > delta ? agent.emoteCooldownMs - delta : 0;
      }

      const currTx = Math.floor((agent.sprite.x - ox) / tw);
      this.refreshAgentWorkStyle(agent, currTx, agent.ty);

      // 保安士兵巡邏編隊跟隨（2人／3人縱隊沿走廊同步行軍巡邏）
      const leader = agent.patrolLeader;
      if (leader !== null && leader.sprite.visible && leader.reaction === 'ambient') {
        if (agent.ty !== leader.ty) {
          const leaderTx = Math.floor((leader.sprite.x - ox) / tw);
          if (this.assignStaffCrossFloorGoal(agent, leaderTx, leader.ty)) {
            this.stepStaffElevatorPlan(
              agent,
              delta,
              dt,
              baseFloorY,
              tw,
              th,
              ox,
              agent.speed * 1.15,
              true
            );
          } else {
            this.applyStaffProceduralVisual(
              agent,
              delta,
              floorY,
              agent.workStyle === 'idle' ? 'idle' : 'work',
              0,
              true
            );
          }
          continue;
        }

        let targetX =
          leader.sprite.x - leader.dir * (agent.patrolSlot * PATROL_FORMATION_SPACING_PX);
        const targetTx = Math.floor((targetX - ox) / tw);
        if (!this.mapSystem.canWalkOn(targetTx, agent.ty)) {
          targetX = leader.sprite.x;
        }

        const dx = targetX - agent.sprite.x;
        const followSpeed = agent.speed * 1.15;
        if (dx > 2 || dx < -2) {
          const moveDir: 1 | -1 = dx >= 0 ? 1 : -1;
          const step = followSpeed * dt;
          agent.sprite.x =
            Math.abs(dx) <= step ? targetX : agent.sprite.x + moveDir * step;
          agent.dir = moveDir;
          this.applyStaffProceduralVisual(agent, delta, floorY, 'walk', followSpeed, true);
        } else {
          agent.dir = leader.dir;
          if (leader.pauseMs > 0) {
            this.applyStaffProceduralVisual(
              agent,
              delta,
              floorY,
              agent.workStyle === 'idle' ? 'idle' : 'work',
              0,
              true
            );
          } else {
            agent.sprite.x = targetX;
            this.applyStaffProceduralVisual(
              agent,
              delta,
              floorY,
              'walk',
              agent.speed * moraleWorkSpeed,
              true
            );
          }
        }
        continue;
      }

      if (agent.pauseMs > 0) {
        agent.pauseMs -= delta;
        this.applyStaffProceduralVisual(
          agent,
          delta,
          floorY,
          agent.workStyle === 'idle' ? 'idle' : 'work',
          0,
          true
        );
        continue;
      }

      // 保安巡邏隊長：依設定巡邏路線在樓層與關鍵房間之間跨層巡弋
      const isPatrolLeader = agent.patrolSquadId >= 0 && agent.patrolSlot === 0;
      const walkSpeed = agent.speed * moraleWorkSpeed;
      if (isPatrolLeader) {
        const route = this.ensurePatrolRoute(agent.homeRoomId ?? 0, agent.ty);
        if (route.floors.length > 0) {
          const rIdx = agent.patrolRouteFloorIdx % route.floors.length;
          const desiredFloor = route.floors[rIdx] ?? agent.ty;
          agent.patrolTargetTy = desiredFloor;

          if (agent.ty !== desiredFloor) {
            const stepDir: 1 | -1 = desiredFloor > agent.ty ? 1 : -1;
            const linkTx = this.findNearestVerticalLinkTx(currTx, agent.ty, stepDir);
            if (linkTx >= 0) {
              const goalTx = this.mapSystem.canWalkOn(linkTx - 1, desiredFloor)
                ? linkTx - 1
                : this.mapSystem.canWalkOn(linkTx + 1, desiredFloor)
                  ? linkTx + 1
                  : linkTx;
              if (this.assignStaffCrossFloorGoal(agent, goalTx, desiredFloor)) {
                this.stepStaffElevatorPlan(
                  agent,
                  delta,
                  dt,
                  baseFloorY,
                  tw,
                  th,
                  ox,
                  walkSpeed,
                  true
                );
                continue;
              }
            }
            if (route.floors.length > 1) {
              // 該樓層尚未以樓梯／電梯連通，切往路線下一個可達樓層
              agent.patrolRouteFloorIdx = (agent.patrolRouteFloorIdx + 1) % route.floors.length;
            }
          } else if (route.floors.length > 1) {
            agent.patrolFloorStayMs -= delta;
            if (agent.patrolFloorStayMs <= 0) {
              agent.patrolRouteFloorIdx = (agent.patrolRouteFloorIdx + 1) % route.floors.length;
              agent.patrolFloorStayMs = 5200 + this.rng() * 2600;
            }
          }
        }
      }

      const nextX = agent.sprite.x + agent.dir * walkSpeed * dt;
      const lookAheadX = nextX + agent.dir * 14;
      const nextTx = Math.floor((lookAheadX - ox) / tw);

      if (this.mapSystem.canWalkOn(nextTx, agent.ty)) {
        agent.sprite.x = nextX;
        this.applyStaffProceduralVisual(agent, delta, floorY, 'walk', walkSpeed, true);

        // 非巡邏隊長經過樓梯或電梯時偶爾轉樓層（巡邏隊長已由巡邏路線控制）
        const currTile = this.mapSystem.getTile(currTx, agent.ty);
        if (
          !isPatrolLeader &&
          currTile &&
          (currTile.structure === 'stairs' || currTile.structure === 'elevator') &&
          this.rng() < 0.008
        ) {
          const tryDir = this.rng() < 0.5 ? -1 : 1;
          const targetTy = agent.ty + tryDir;
          const targetTile = this.mapSystem.getTile(currTx, targetTy);
          const connected =
            targetTy >= 1 &&
            targetTile !== null &&
            targetTile.geology === 'excavated' &&
            ((currTile.structure === 'elevator' && targetTile.structure === 'elevator') ||
              currTile.structure === 'stairs' ||
              targetTile.structure === 'stairs');
          if (connected) {
            const goalTx = this.mapSystem.canWalkOn(currTx - 1, targetTy)
              ? currTx - 1
              : this.mapSystem.canWalkOn(currTx + 1, targetTy)
                ? currTx + 1
                : currTx;
            if (this.assignStaffCrossFloorGoal(agent, goalTx, targetTy)) {
              continue;
            }
          }
        }

        // 喺房間或走廊偶爾停低執行崗位動作＋節制彈出像素狀態圖示（巡邏隊保持走廊巡行）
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
        agent.pauseMs = agent.patrolSquadId >= 0 ? 350 + this.rng() * 450 : 550 + this.rng() * 850;
      }
    }

    this.offscreenStaffCursor = nextCursor;
  }

  private createTestUnit(): void {
    const startPos = crossTileToWorld(
      this.unitTile.tx,
      this.unitTile.ty,
      this.mapOriginX,
      this.mapOriginY
    );
    // 優先使用原創爪系英雄素材 hero-h01-action-sheet（鋼爪浪人・狼牙），保留舊素材作 fallback
    const useH01Sheet =
      this.textures.exists('hero-h01-action-sheet') && this.anims.exists('hero-h01-walk');
    const r1HeroTexKey = resolveR1HeroesSheetKey(this.textures);
    const useR1Static = !useH01Sheet && this.textures.exists(r1HeroTexKey);
    const useWolvSheet = !useH01Sheet && !useR1Static && this.textures.exists('wolverine-sheet');
    const useWolv =
      !useH01Sheet && !useR1Static && (useWolvSheet || this.textures.exists('sprite-wolverine-art'));
    const floorY = startPos.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 4;
    this.wolverineBaseY = floorY;
    this.wolverineIdleMs = 0;

    this.wolverineShadow = this.add
      .image(startPos.x, floorY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(1.15);

    this.testUnit = this.add.sprite(
      startPos.x,
      floorY,
      useH01Sheet
        ? 'hero-h01-action-sheet'
        : useR1Static
          ? r1HeroTexKey
          : useWolvSheet
            ? 'wolverine-sheet'
            : useWolv
              ? 'sprite-wolverine-art'
              : 'unit-test-0',
      0
    );
    this.testUnit.setOrigin(0.5, 1);
    this.testUnit.setDepth(this.testUnit.y + 5000);
    if (useH01Sheet || useR1Static) {
      this.testUnit.setDisplaySize(54, 54);
    } else if (useWolv) {
      this.testUnit.setDisplaySize(50, 50);
      if (useWolvSheet) this.testUnit.play('wolv-idle');
    } else {
      this.testUnit.play('unit-idle');
    }
  }

  /**
   * 基地巡邏英雄生動動態（優先原創鋼爪浪人 hero-h01-action-sheet，保留 wolverine-sheet fallback）
   */
  private updateWolverineLife(delta: number): void {
    const texKey = this.testUnit?.texture?.key ?? '';
    const isH01Sheet =
      texKey === 'hero-h01-action-sheet' && this.anims.exists('hero-h01-walk');
    const isR1Static =
      texKey === resolveR1HeroesSheetKey(this.textures) || texKey === 'roster-r1-heroes-sheet';
    const hasWolvSheet = texKey === 'wolverine-sheet';
    if (
      !this.testUnit ||
      (!isH01Sheet && !isR1Static && !hasWolvSheet && texKey !== 'sprite-wolverine-art')
    ) {
      return;
    }
    const clampedDelta = delta > 50 ? 50 : delta < 0 ? 0 : delta;
    const dt = clampedDelta * 0.001;
    this.wolverineAnimClock += dt;
    const targetDisplaySize = isH01Sheet || isR1Static ? 54 : 50;
    const frameW = Math.max(1, this.testUnit.frame?.width ?? 64);
    const baseScale = targetDisplaySize / frameW;
    const curAnim = this.testUnit.anims.currentAnim?.key;
    const playingAction =
      this.testUnit.anims.isPlaying &&
      (curAnim === 'hero-h01-attack-claw' ||
        curAnim === 'hero-h01-block' ||
        curAnim === 'wolv-attack' ||
        curAnim === 'wolv-guard');

    const playRun = (): void => {
      if (isH01Sheet) {
        if (curAnim !== 'hero-h01-walk' || !this.testUnit.anims.isPlaying) {
          this.testUnit.play('hero-h01-walk', true);
        }
      } else if (hasWolvSheet && curAnim !== 'wolv-run') {
        this.testUnit.play('wolv-run');
      }
    };
    const playIdle = (): void => {
      if (isH01Sheet) {
        if (this.testUnit.anims.isPlaying) this.testUnit.stop();
        if (Number(this.testUnit.frame.name) !== 0) this.testUnit.setFrame(0);
      } else if (hasWolvSheet && curAnim !== 'wolv-idle') {
        this.testUnit.play('wolv-idle');
      }
    };

    let isRunning = false;
    let desiredDir: 1 | -1 = this.wolverineDesiredFlipX ? -1 : 1;

    if (this.moveTween && this.moveTween.isPlaying()) {
      playRun();
      isRunning = true;
      desiredDir = this.testUnit.flipX ? -1 : 1;
      this.wolverineDustAccum += clampedDelta;
      if (this.wolverineDustAccum >= 160) {
        this.wolverineDustAccum = 0;
        this.spawnWolverineDust(this.testUnit.x, this.wolverineBaseY);
      }
    } else {
      if (this.wolverineInterceptCooldownMs > 0) {
        this.wolverineInterceptCooldownMs = Math.max(0, this.wolverineInterceptCooldownMs - clampedDelta);
      }

      // 地下入侵時若英雄於基地內可見，主動攔截同樓層入侵者
      let intercepted = false;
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
          intercepted = true;
          const heroTier = STAFF_COMBAT_TIERS.hero;
          const dir: 1 | -1 = nearestInv.x >= this.testUnit.x ? 1 : -1;
          desiredDir = dir;
          if (nearestDist > 48) {
            const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
            const nextX = this.testUnit.x + dir * heroTier.moveSpeed * dt;
            const lookAheadTx = Math.floor((nextX + dir * 16 - this.mapOriginX) / tw);
            if (this.mapSystem.canWalkOn(lookAheadTx, this.unitTile.ty)) {
              playRun();
              this.testUnit.x = nextX;
              this.unitTile.tx = Math.floor((nextX - this.mapOriginX) / tw);
              isRunning = true;
            }
          } else if (this.wolverineInterceptCooldownMs <= 0) {
            this.wolverineInterceptCooldownMs = heroTier.attackCooldownMs;
            this.triggerWolverineSlash();
            nearestInv.hp = Math.max(0, nearestInv.hp - heroTier.baseAtk);
            nearestInv.targetRef.hp = nearestInv.hp;
            this.spawnDamageNumber(nearestInv.x, nearestInv.y - 38, heroTier.baseAtk, 'crit');
            this.spawnSparkBurst(nearestInv.x, nearestInv.y - 22, true);
            this.applyUnitHitFeedback(
              nearestInv.sprite,
              nearestInv.shadow,
              dir,
              false,
              nearestInv.usesAiSheet ? 'enemy-trooper-ai-hit' : undefined,
              nearestInv.usesAiSheet ? 'enemy-trooper-ai-walk' : undefined,
              nearestInv.motion
            );
            audioSystem.playSfx('special');
          }
        }
      }

      if (!intercepted && !playingAction) {
        this.wolverineIdleMs += clampedDelta;
        if (this.wolverineIdleMs > 4500) {
          if (this.wolverinePatrolPauseMs > 0) {
            this.wolverinePatrolPauseMs -= clampedDelta;
            playIdle();
          } else {
            const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
            const nextX = this.testUnit.x + this.wolverinePatrolDir * 46 * dt;
            const lookAheadTx = Math.floor((nextX + this.wolverinePatrolDir * 18 - this.mapOriginX) / tw);
            if (this.mapSystem.canWalkOn(lookAheadTx, this.unitTile.ty)) {
              playRun();
              this.testUnit.x = nextX;
              desiredDir = this.wolverinePatrolDir;
              isRunning = true;
              this.unitTile.tx = Math.floor((nextX - this.mapOriginX) / tw);
              if (this.rng() < 0.006) {
                this.wolverinePatrolPauseMs = 1400 + this.rng() * 1400;
                const actRoll = this.rng();
                if (actRoll < 0.35) this.triggerWolverineSlash();
                else if (actRoll < 0.6) this.triggerWolverineGuard();
              }
            } else {
              this.wolverinePatrolDir = this.wolverinePatrolDir === 1 ? -1 : 1;
              desiredDir = this.wolverinePatrolDir;
              this.wolverinePatrolPauseMs = 900 + this.rng() * 800;
            }
          }
        } else {
          playIdle();
        }
      }
    }

    // 平滑轉身過渡（避免即時鏡像翻面）
    const nextFlipX = desiredDir < 0;
    if (nextFlipX !== this.wolverineDesiredFlipX) {
      this.wolverineDesiredFlipX = nextFlipX;
      this.wolverineTurnTimerMs = 95;
      this.wolverineTurnFlipped = false;
    }
    if (this.wolverineTurnTimerMs > 0) {
      this.wolverineTurnTimerMs = Math.max(0, this.wolverineTurnTimerMs - clampedDelta);
      const p = 1 - this.wolverineTurnTimerMs / 95;
      if (p < 0.5) {
        const u = p / 0.5;
        const ease = u * u * (3 - 2 * u);
        this.wolverineTurnScaleX = 1 - ease * 0.58;
      } else {
        if (!this.wolverineTurnFlipped) {
          this.testUnit.setFlipX(this.wolverineDesiredFlipX);
          this.wolverineTurnFlipped = true;
        }
        const u = (p - 0.5) / 0.5;
        const ease = u * u * (3 - 2 * u);
        this.wolverineTurnScaleX = 0.42 + ease * 0.58;
      }
      if (this.wolverineTurnTimerMs <= 0) {
        if (!this.wolverineTurnFlipped) {
          this.testUnit.setFlipX(this.wolverineDesiredFlipX);
          this.wolverineTurnFlipped = true;
        }
        this.wolverineTurnScaleX = 1;
      }
    } else {
      this.wolverineTurnScaleX = 1;
    }

    // 貼地形態變化目標姿態（零垂直跳動）
    let targetAngle = 0;
    let targetScaleX = 1;
    let targetScaleY = 1;
    let targetShadowOffsetX = 0;
    if (playingAction) {
      targetAngle = desiredDir * 2.5;
      targetScaleX = 1.03;
      targetScaleY = 0.98;
    } else if (isRunning) {
      const stridePhase = this.wolverineAnimClock * 8.6;
      const strideSin = Math.sin(stridePhase);
      const plantWave = 0.5 + 0.5 * Math.cos(stridePhase * 2);
      const plantHeavy = plantWave * plantWave;
      targetScaleY = 1 - 0.052 * plantHeavy + 0.024 * (1 - plantWave);
      targetScaleX = 1 + 0.04 * plantHeavy - 0.016 * (1 - plantWave) + strideSin * 0.024;
      targetAngle = desiredDir * (4.8 + 1.5 * (1 - plantWave) + 0.6 * strideSin);
      targetShadowOffsetX = strideSin * 2.2;
    } else {
      const breathe = Math.sin(this.wolverineAnimClock * 3.8) * 0.026;
      targetScaleY = 1 + breathe;
      targetScaleX = 1 - breathe * 0.6;
      targetAngle = desiredDir * 0.8;
    }

    const blend = 1 - Math.exp(-dt * 16);
    this.wolverineSmoothAngle += (targetAngle - this.wolverineSmoothAngle) * blend;
    this.wolverineSmoothScaleX += (targetScaleX - this.wolverineSmoothScaleX) * blend;
    this.wolverineSmoothScaleY += (targetScaleY - this.wolverineSmoothScaleY) * blend;
    this.wolverineSmoothShadowOffsetX += (targetShadowOffsetX - this.wolverineSmoothShadowOffsetX) * blend;

    this.testUnit.y = this.wolverineBaseY;
    if (this.testUnit.alpha !== 1) this.testUnit.setAlpha(1);
    this.testUnit.setAngle(this.wolverineSmoothAngle);
    this.testUnit.setScale(
      baseScale * this.wolverineSmoothScaleX * this.wolverineTurnScaleX,
      baseScale * this.wolverineSmoothScaleY
    );
    if (this.wolverineShadow && this.wolverineShadow.active) {
      this.wolverineShadow.setPosition(
        this.testUnit.x + this.wolverineSmoothShadowOffsetX,
        this.wolverineBaseY + 1
      );
    }
  }

  private spawnWolverineDust(x: number, y: number): void {
    const p = this.acquirePooledFx('fx-dirt');
    if (!p) return;
    p.setPosition(x, y - 2).setDepth(9100).setAlpha(0.75);
    this.tweens.add({
      targets: p,
      x: x + (this.testUnit.flipX ? 8 : -8),
      y: y - 10,
      alpha: 0,
      duration: 260,
      onComplete: () => this.releasePooledFx(p),
    });
  }

  private triggerWolverineSlash(): void {
    if (!this.testUnit) return;
    const isH01 = this.testUnit.texture.key === 'hero-h01-action-sheet';
    if (isH01 && this.anims.exists('hero-h01-attack-claw')) {
      this.testUnit.play('hero-h01-attack-claw');
    } else if (this.testUnit.texture.key === 'wolverine-sheet' && this.anims.exists('wolv-attack')) {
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
    this.battleParticlePool.spawnSpecialBurst(
      sx,
      sy,
      PALETTE_HEX.GOLD_BRIGHT,
      PALETTE_HEX.CYBER_CYAN,
      false
    );
    const frameW = Math.max(1, this.testUnit.frame?.width ?? 64);
    const pulseBase = (isH01 ? 54 : 50) / frameW;
    this.tweens.add({
      targets: this.testUnit,
      scaleX: pulseBase * 1.12,
      scaleY: pulseBase * 1.12,
      duration: 95,
      yoyo: true,
      ease: 'Sine.easeOut',
    });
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
      .text(this.testUnit.x, this.wolverineBaseY - 54, 'SLASH!', {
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
   * 英雄防守格擋姿態演出（按 Z 鍵或巡邏戰備時觸發）
   */
  private triggerWolverineGuard(): void {
    if (!this.testUnit) return;
    if (
      this.testUnit.texture.key === 'hero-h01-action-sheet' &&
      this.anims.exists('hero-h01-block')
    ) {
      this.testUnit.play('hero-h01-block');
    } else if (
      this.testUnit.texture.key === 'wolverine-sheet' &&
      this.anims.exists('wolv-guard')
    ) {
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
    this.camTargetCenterX = startCenter.x;
    this.camTargetCenterY = startCenter.y;
    this.camTargetZoom = this.scale.width < 768 ? 0.68 : 0.85;
    this.camVelX = 0;
    this.camVelY = 0;
    this.camAutoMode = 'none';
    this.camAutoTimerMs = 0;
    cam.setZoom(this.camTargetZoom);
    cam.centerOn(this.camTargetCenterX, this.camTargetCenterY);
  }

  private clampCameraTarget(): void {
    const cam = this.cameras.main;
    const totalW = this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const totalH =
      GAME_CONSTANTS.SURFACE_STRIP_HEIGHT +
      this.mapSystem.height * GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    this.camTargetZoom = Phaser.Math.Clamp(this.camTargetZoom, 0.38, 2.0);
    const halfViewW = (cam.width * 0.5) / this.camTargetZoom;
    const halfViewH = (cam.height * 0.5) / this.camTargetZoom;
    const minCenterX = this.mapOriginX + halfViewW - 32;
    const maxCenterX = this.mapOriginX + totalW - halfViewW + 32;
    if (minCenterX >= maxCenterX) {
      this.camTargetCenterX = this.mapOriginX + totalW * 0.5;
    } else {
      this.camTargetCenterX = Phaser.Math.Clamp(this.camTargetCenterX, minCenterX, maxCenterX);
    }
    const minCenterY = this.mapOriginY + halfViewH - 40;
    const maxCenterY = this.mapOriginY + totalH - halfViewH + 40;
    if (minCenterY >= maxCenterY) {
      this.camTargetCenterY = this.mapOriginY + totalH * 0.5;
    } else {
      this.camTargetCenterY = Phaser.Math.Clamp(this.camTargetCenterY, minCenterY, maxCenterY);
    }
  }

  private cancelCameraAutoFocus(): void {
    if (this.camAutoMode === 'special_closeup') {
      this.game.events.emit('special:closeupEnd');
    }
    this.camAutoMode = 'none';
    this.camAutoTimerMs = 0;
  }

  private focusCameraSmooth(
    worldX: number,
    worldY: number,
    zoom?: number,
    mode: 'none' | 'giant_battle' | 'underground_invasion' = 'none',
    durationMs = 0
  ): void {
    this.camTargetCenterX = worldX;
    this.camTargetCenterY = worldY;
    if (zoom !== undefined) {
      this.camTargetZoom = zoom;
    }
    this.camVelX = 0;
    this.camVelY = 0;
    this.camAutoMode = mode;
    this.camAutoTimerMs = durationMs;
    this.clampCameraTarget();
  }

  private hasGiantEnemy(): boolean {
    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      const e = this.liveEnemies[i];
      if (e && e.sprite.active && (e.isGiant || e.isGiantMonster || e.isOutpost)) {
        return true;
      }
    }
    return false;
  }

  private triggerSpecialCloseup(
    focusX: number,
    focusY: number,
    unitName: string,
    specialName: string,
    accentColor: number,
    durationMs = 1150
  ): void {
    if (this.inBattle) return;
    const now = this.time.now;
    if (now - this.lastSpecialCloseupAtMs < SPECIAL_CLOSEUP_COOLDOWN_MS) return;
    this.lastSpecialCloseupAtMs = now;

    if (this.camAutoMode !== 'special_closeup') {
      this.camPreSpecialCenterX = this.camTargetCenterX;
      this.camPreSpecialCenterY = this.camTargetCenterY;
      this.camPreSpecialZoom = this.camTargetZoom;
    }
    this.camAutoMode = 'special_closeup';
    this.camAutoTimerMs = durationMs;
    this.camTargetCenterX = focusX;
    this.camTargetCenterY = focusY;
    this.camTargetZoom = Phaser.Math.Clamp(
      Math.max(this.camPreSpecialZoom + 0.34, 1.26),
      1.15,
      1.55
    );
    this.camVelX = 0;
    this.camVelY = 0;
    this.clampCameraTarget();

    this.game.events.emit('special:closeup', {
      unitName,
      specialName,
      accentColor,
      durationMs,
    });
  }

  private updateSmoothCamera(delta: number): void {
    const cam = this.cameras.main;
    const dt = Math.min(0.05, delta * 0.001);

    if (!this.inBattle && !this.isTextInputFocused() && this.cursors && this.wasd) {
      let ix = 0;
      let iy = 0;
      if (this.cursors.left.isDown || this.wasd.a.isDown) ix -= 1;
      if (this.cursors.right.isDown || this.wasd.d.isDown) ix += 1;
      if (this.cursors.up.isDown || this.wasd.w.isDown) iy -= 1;
      if (this.cursors.down.isDown || this.wasd.s.isDown) iy += 1;

      if (ix !== 0 || iy !== 0) {
        if (this.camAutoMode !== 'none') {
          this.cancelCameraAutoFocus();
        }
        const invLen = ix !== 0 && iy !== 0 ? 0.70710678 : 1;
        const maxSpeed = 520 / this.camTargetZoom;
        const accel = 1 - Math.exp(-14 * dt);
        this.camVelX += (ix * invLen * maxSpeed - this.camVelX) * accel;
        this.camVelY += (iy * invLen * maxSpeed - this.camVelY) * accel;
      } else {
        const damp = Math.exp(-9.5 * dt);
        this.camVelX *= damp;
        this.camVelY *= damp;
        if (Math.abs(this.camVelX) < 1) this.camVelX = 0;
        if (Math.abs(this.camVelY) < 1) this.camVelY = 0;
      }

      if (!this.isPanning && (this.camVelX !== 0 || this.camVelY !== 0)) {
        this.camTargetCenterX += this.camVelX * dt;
        this.camTargetCenterY += this.camVelY * dt;
      }
    }

    if (this.camAutoMode === 'special_closeup') {
      this.camAutoTimerMs -= delta;
      if (this.camAutoTimerMs <= 0) {
        this.game.events.emit('special:closeupEnd');
        if (this.liveBattleActive && (this.liveHeroMech !== null || this.hasGiantEnemy())) {
          this.camAutoMode = 'giant_battle';
          this.camAutoTimerMs = 4200;
        } else {
          this.camAutoMode = 'none';
          this.camAutoTimerMs = 0;
          this.camTargetCenterX = this.camPreSpecialCenterX;
          this.camTargetCenterY = this.camPreSpecialCenterY;
          this.camTargetZoom = this.camPreSpecialZoom;
        }
      }
    } else if (this.camAutoMode === 'giant_battle') {
      if (!this.liveBattleActive) {
        this.camAutoMode = 'none';
        this.camAutoTimerMs = 0;
      } else {
        let minX = Infinity;
        let maxX = -Infinity;
        if (this.liveHeroMech && this.liveHeroMech.sprite.active) {
          const mx = this.liveHeroMech.sprite.x;
          if (mx < minX) minX = mx;
          if (mx > maxX) maxX = mx;
        }
        for (let i = 0; i < this.liveEnemies.length; i += 1) {
          const e = this.liveEnemies[i];
          if (e && e.sprite.active && (e.isGiant || e.isGiantMonster || e.isOutpost)) {
            const ex = e.sprite.x;
            if (ex < minX) minX = ex;
            if (ex > maxX) maxX = ex;
          }
        }
        if (minX === Infinity) {
          const firstEnemy = this.liveEnemies[0];
          const firstDef = this.liveDefenders[0];
          if (firstEnemy && firstEnemy.sprite.active) {
            minX = firstEnemy.sprite.x;
            maxX = firstEnemy.sprite.x;
          }
          if (firstDef && firstDef.sprite.active) {
            if (firstDef.sprite.x < minX) minX = firstDef.sprite.x;
            if (firstDef.sprite.x > maxX) maxX = firstDef.sprite.x;
          }
        }
        if (minX !== Infinity && maxX !== -Infinity) {
          this.camTargetCenterX = (minX + maxX) * 0.5;
          this.camTargetCenterY = this.getSurfaceGroundY() - 36;
          const span = Math.abs(maxX - minX) + 340;
          this.camTargetZoom = Phaser.Math.Clamp(
            (cam.width * 0.72) / Math.max(460, span),
            0.74,
            1.12
          );
        }
        if (this.camAutoTimerMs > 0) {
          this.camAutoTimerMs -= delta;
          if (this.camAutoTimerMs <= 0) {
            this.camAutoMode = 'none';
            this.camAutoTimerMs = 0;
          }
        }
      }
    } else if (this.camAutoMode === 'underground_invasion') {
      this.camAutoTimerMs -= delta;
      if (this.camAutoTimerMs <= 0 || !this.undergroundInvasionActive) {
        this.camAutoMode = 'none';
        this.camAutoTimerMs = 0;
      }
    }

    this.clampCameraTarget();

    const posRate =
      this.camAutoMode === 'special_closeup'
        ? 9.5
        : this.camAutoMode !== 'none'
          ? 5.2
          : this.isPanning
            ? 18.0
            : 12.0;
    const zoomRate =
      this.camAutoMode === 'special_closeup'
        ? 9.5
        : this.camAutoMode !== 'none'
          ? 5.0
          : 12.0;
    const posAlpha = 1 - Math.exp(-posRate * dt);
    const zoomAlpha = 1 - Math.exp(-zoomRate * dt);

    const curCenterX = cam.scrollX + cam.width * 0.5;
    const curCenterY = cam.scrollY + cam.height * 0.5;
    const nextCenterX = curCenterX + (this.camTargetCenterX - curCenterX) * posAlpha;
    const nextCenterY = curCenterY + (this.camTargetCenterY - curCenterY) * posAlpha;
    const nextZoom = cam.zoom + (this.camTargetZoom - cam.zoom) * zoomAlpha;

    cam.setZoom(nextZoom);
    cam.centerOn(nextCenterX, nextCenterY);
  }

  private initDamageNumberPool(): void {
    this.damageNumberPool = [];
    this.damageNumberCursor = 0;
    for (let i = 0; i < MAX_DAMAGE_NUMBERS; i += 1) {
      const text = this.add
        .text(0, 0, '', {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
          stroke: PALETTE.VOID_BLACK,
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(9620)
        .setResolution(2)
        .setVisible(false);
      this.damageNumberPool.push({
        text,
        active: false,
        x: 0,
        y: 0,
        vy: -44,
        elapsedMs: 0,
        durationMs: 720,
        baseScale: 1,
      });
    }
  }

  private spawnDamageNumber(
    x: number,
    y: number,
    amount: number,
    kind: 'player' | 'enemy' | 'crit'
  ): void {
    const poolLen = this.damageNumberPool.length;
    if (poolLen === 0) return;

    let slot: PooledDamageNumber | undefined;
    for (let i = 0; i < poolLen; i += 1) {
      const candidate = this.damageNumberPool[i];
      if (candidate && !candidate.active) {
        slot = candidate;
        break;
      }
    }
    if (!slot) {
      slot = this.damageNumberPool[this.damageNumberCursor];
      this.damageNumberCursor = (this.damageNumberCursor + 1) % poolLen;
    }
    if (!slot) return;

    const rounded = Math.max(1, Math.round(amount));
    slot.active = true;
    slot.elapsedMs = 0;
    slot.x = x + (this.rng() - 0.5) * 18;
    slot.y = y - 4;
    slot.vy = kind === 'crit' ? -56 : -44;
    slot.durationMs = kind === 'crit' ? 920 : 720;
    slot.baseScale = kind === 'crit' ? 1.45 : 1.0;

    slot.text.setText(kind === 'crit' ? `${rounded}!` : String(rounded));
    slot.text.setColor(kind === 'enemy' ? PALETTE.CRIMSON_RED : PALETTE.GOLD_BRIGHT);
    slot.text.setStroke(PALETTE.VOID_BLACK, kind === 'crit' ? 5 : 4);
    slot.text.setPosition(slot.x, slot.y);
    slot.text.setScale(slot.baseScale * 1.25);
    slot.text.setAlpha(1);
    slot.text.setVisible(true);
  }

  private updateDamageNumbers(delta: number): void {
    const pool = this.damageNumberPool;
    const len = pool.length;
    if (len === 0) return;
    const dt = delta * 0.001;
    for (let i = 0; i < len; i += 1) {
      const slot = pool[i];
      if (!slot || !slot.active) continue;
      slot.elapsedMs += delta;
      if (slot.elapsedMs >= slot.durationMs) {
        slot.active = false;
        slot.text.setVisible(false);
        continue;
      }
      const t = slot.elapsedMs / slot.durationMs;
      slot.y += slot.vy * (1 - t * 0.65) * dt;
      const scale =
        t < 0.18 ? slot.baseScale * (1.28 - (t / 0.18) * 0.28) : slot.baseScale;
      const alpha = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
      slot.text.setPosition(slot.x, slot.y);
      slot.text.setScale(scale);
      slot.text.setAlpha(alpha);
    }
  }

  private applyFactionOutlineGlow(
    _sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
    _side: 'ally' | 'enemy',
    _isGiant = false
  ): void {
    // no-op: 移除藍紅陣營外框發光
  }

  private readOnboardingStorage(): 'completed' | 'skipped' | null {
    try {
      const val = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (val === 'completed' || val === 'skipped') return val;
      return null;
    } catch {
      return null;
    }
  }

  private writeOnboardingStorage(status: 'completed' | 'skipped' | null): void {
    try {
      if (status === null) {
        window.localStorage.removeItem(ONBOARDING_STORAGE_KEY);
      } else {
        window.localStorage.setItem(ONBOARDING_STORAGE_KEY, status);
      }
    } catch {
      // ignore storage errors
    }
  }

  private getCurrentOnboardingStep(): OnboardingStepId | null {
    for (const step of ONBOARDING_STEP_ORDER) {
      if (!this.onboardingSteps[step]) return step;
    }
    return null;
  }

  private getOnboardingRoomFlags(): {
    hasPowerRoom: boolean;
    hasResearchRoom: boolean;
    hasPoweredResearchRoom: boolean;
  } {
    const hasPowerRoom = this.roomSystem.rooms.some((r) => r.type === 'power');
    const hasResearchRoom = this.roomSystem.rooms.some((r) => r.type === 'research');
    const hasPoweredResearchRoom = this.roomSystem.rooms.some(
      (r) => r.type === 'research' && r.status === 'operational'
    );
    return { hasPowerRoom, hasResearchRoom, hasPoweredResearchRoom };
  }

  private getOnboardingPrompt(step: OnboardingStepId | null): string {
    if (!step) return '✓ 新手引導全部完成！司令官可自由擴建基地！';
    if (step === 'research') {
      const flags = this.getOnboardingRoomFlags();
      if (!flags.hasPowerRoom) {
        return '先喺「建造」起【動力室】＋相鄰【研究室】，再入「研產」研發！';
      }
      if (!flags.hasResearchRoom) {
        return '去「建造」喺動力室旁起【研究室】，再入「研產」啟動研發！';
      }
      if (!flags.hasPoweredResearchRoom) {
        return '【研究室】建造／接電中（按 +1日 加速），完工即入「研產」研發！';
      }
    }
    if (step === 'factory') {
      const hasFactory = this.roomSystem.rooms.some((r) => r.type === 'factory');
      const hasPoweredFactory = this.roomSystem.rooms.some(
        (r) => r.type === 'factory' && r.status === 'operational'
      );
      if (!hasFactory) {
        return '開右上「建造」喺動力室旁起【工場】，之後先可以產彈！';
      }
      if (!hasPoweredFactory) {
        return '【工場】建造／接電中（按 +1日 加速），完工即入「研產→專項生產」產彈！';
      }
      return '工場已通電！入「研產→專項生產」點擊【機關砲彈】啟動產彈！';
    }
    return getOnboardingStepSpec(step).prompt;
  }

  private completeOnboardingStep(step: OnboardingStepId): void {
    if (!this.onboardingActive || this.onboardingSteps[step]) return;

    this.onboardingSteps[step] = true;
    this.onboardingIntroShown = true;

    // 同步偵測玩家是否已提早達成後續步驟（依據真實遊戲狀態，非計時器假裝）
    if (this.roomSystem.rooms.length > 0) {
      this.onboardingSteps.build = true;
    }
    if (
      this.researchSystem.queue.length > 0 ||
      this.researchSystem.completedIds.length > 0
    ) {
      this.onboardingSteps.research = true;
    }
    if (this.productionSystem.queue.length > 0) {
      this.onboardingSteps.factory = true;
    }

    const nextStep = this.getCurrentOnboardingStep();
    if (nextStep !== null) {
      const stepIdx = ONBOARDING_STEP_ORDER.indexOf(nextStep) + 1;
      const totalSteps = ONBOARDING_STEP_ORDER.length;
      const spec = getOnboardingStepSpec(nextStep);
      this.lastMessage = `📘 新手引導 (${stepIdx}/${totalSteps}) ${spec.shortTitle}：${this.getOnboardingPrompt(nextStep)}`;
      this.game.events.emit('cutscene:show', {
        header: `■ 新手引導 (${stepIdx}/${totalSteps}) ${spec.shortTitle}`,
        lines: [spec.commsLine],
        durationMs: 2600,
      });

      if (nextStep === 'sortie' && !this.earlyMonsterTriggered) {
        if (this.earlyMonsterAutoTimer) {
          this.earlyMonsterAutoTimer.remove(false);
        }
        this.earlyMonsterAutoTimer = this.time.delayedCall(4500, () => {
          this.earlyMonsterAutoTimer = null;
          if (
            !this.scene.isActive() ||
            this.earlyMonsterTriggered ||
            this.liveBattleActive ||
            this.inBattle ||
            this.economySystem.state.bankrupt ||
            this.enemyAISystem.state.missionCleared
          ) {
            return;
          }
          const squad = this.personnelSystem.getSquadMembers();
          if (squad.length > 0) {
            this.startEarlyOnboardingMonsterBattle(squad);
          }
        });
      }
    } else {
      this.onboardingCompleted = true;
      this.onboardingActive = false;
      this.onboardingWorldHighlight?.clear();
      this.writeOnboardingStorage('completed');
    }

    this.emitHudState();
  }

  private findSuggestedDigTile(): TileCoord | null {
    let best: TileCoord | null = null;
    let bestDist = Infinity;
    const dirs: readonly [number, number][] = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (let ty = 1; ty < Math.min(this.mapSystem.height - 1, 7); ty += 1) {
      for (let tx = 1; tx < this.mapSystem.width - 1; tx += 1) {
        const tile = this.mapSystem.getTile(tx, ty);
        if (!tile || tile.geology !== 'soft') continue;
        let adjacentExcavated = false;
        for (const [dx, dy] of dirs) {
          const nb = this.mapSystem.getTile(tx + dx, ty + dy);
          if (nb && nb.geology === 'excavated') {
            adjacentExcavated = true;
            break;
          }
        }
        if (!adjacentExcavated) continue;
        const d = Math.abs(tx - this.unitTile.tx) + Math.abs(ty - this.unitTile.ty);
        if (d < bestDist) {
          bestDist = d;
          best = { tx, ty };
        }
      }
    }
    return best;
  }

  private updateOnboardingWorldHighlight(time: number): void {
    const g = this.onboardingWorldHighlight;
    if (!g) return;
    g.clear();

    if (
      !this.onboardingActive ||
      this.liveBattleActive ||
      this.inBattle ||
      this.getCurrentOnboardingStep() !== 'dig'
    ) {
      return;
    }

    const target = this.findSuggestedDigTile();
    if (!target) return;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const x = this.mapOriginX + target.tx * tw;
    const y = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + target.ty * th;
    const pulse = 0.55 + 0.45 * Math.sin(time * 0.008);

    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.14 * pulse);
    g.fillRect(x + 2, y + 2, tw - 4, th - 4);
    g.lineStyle(3, PALETTE_HEX.GOLD_BRIGHT, 0.7 + 0.3 * pulse);
    g.strokeRect(x + 2, y + 2, tw - 4, th - 4);

    // 工業角標
    const c = 12;
    g.lineStyle(3, PALETTE_HEX.CYBER_CYAN, 0.95);
    g.lineBetween(x, y, x + c, y);
    g.lineBetween(x, y, x, y + c);
    g.lineBetween(x + tw, y, x + tw - c, y);
    g.lineBetween(x + tw, y, x + tw, y + c);
    g.lineBetween(x, y + th, x + c, y + th);
    g.lineBetween(x, y + th, x, y + th - c);
    g.lineBetween(x + tw, y + th, x + tw - c, y + th);
    g.lineBetween(x + tw, y + th, x + tw, y + th - c);
  }

  /**
   * 早期新手怪獸遭遇戰：體型與數值經微調確保可輕鬆擊敗，帶通訊員實時對話，令玩家開局頭 5 分鐘即享爽快戰役！
   */
  private startEarlyOnboardingMonsterBattle(
    squad: ReturnType<PersonnelSystem['getSquadMembers']>
  ): void {
    if (this.earlyMonsterTriggered || this.liveBattleActive || this.inBattle) return;
    if (this.earlyMonsterAutoTimer) {
      this.earlyMonsterAutoTimer.remove(false);
      this.earlyMonsterAutoTimer = null;
    }
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }

    this.earlyMonsterTriggered = true;
    this.clearDyingUnits();
    this.surfaceBattleLayer.removeAll(true);
    this.battleHpGraphics.clear();
    this.bossTelegraphGraphics.clear();
    this.bossTelegraphText.setVisible(false);
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.activeBattleGiants.clear();
    this.activeBattleFallenHeroes.clear();
    this.resetProjectileKindStats();
    this.cleanupUndergroundInvasion();
    this.liveJet = null;
    this.liveHeroMech = null;
    this.turretFireCooldowns = this.facilitySystem.turrets.map(() => 250);
    this.liveBattleActive = true;
    this.liveWaveIsMidBoss = false;
    this.liveWaveIsCounterattack = false;
    this.liveWaveIsEarlyMonster = true;
    this.weatherCitizenNews.onWaveArrival(
      Math.floor(this.gameHours / 24) + 1,
      this.wavesCleared + 1,
      false,
      false,
      this.faction,
      this.rng
    );
    this.weatherOverlay?.setWeather(this.weatherCitizenNews.currentWeather);
    this.lowHpAlertShown = false;
    this.undergroundBreachTriggered = true;

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;

    this.focusCameraSmooth(
      ox + (centerTx + 3.2) * tw,
      this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 10,
      0.86,
      'none',
      0
    );

    // 1. 先鋒小怪 1 名（縮短接戰距離並加快進場移速，令第一波快速交火）
    const scoutX = ox + (centerTx + 5.6) * tw;
    const scoutShadow = this.add
      .image(scoutX, groundY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(0.95);
    const hasTrooperSheet = this.textures.exists('enemy-trooper-sheet');
    const trooperDisplayH = 44;
    const trooperDisplayW = Math.round((144 / 112) * trooperDisplayH);
    let scoutSpr: Phaser.GameObjects.Sprite;
    if (hasTrooperSheet) {
      scoutSpr = this.add
        .sprite(scoutX, groundY, 'enemy-trooper-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(trooperDisplayW, trooperDisplayH);
      scoutSpr.play('enemy-trooper-ai-walk');
    } else {
      scoutSpr = this.add
        .sprite(scoutX, groundY, 'enemy-trooper-0')
        .setOrigin(0.5, 1)
        .setScale(1.4);
      scoutSpr.play('enemy-trooper-walk');
    }
    this.surfaceBattleLayer.add([scoutShadow, scoutSpr]);
    this.liveEnemies.push({
      sprite: scoutSpr,
      shadow: scoutShadow,
      name: '暗影斥候兵',
      isGiant: false,
      isGiantMonster: false,
      isR1Villain: false,
      idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
      idleFrame: 0,
      walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
      flying: false,
      hp: 48,
      maxHp: 48,
      shield: 0,
      maxShield: 0,
      atk: 12,
      speed: 58,
      fireCooldownMs: 950,
      rangePx: 145,
      motion: createProceduralMotionState(scoutSpr, scoutShadow, {
        isGiant: false,
        isFlying: false,
        hasWalkFrames: true,
        hasActionFrames: hasTrooperSheet,
        heightOffsetY: 24,
        defaultFacesLeft: true,
      }),
      burnMs: 0,
      burnDps: 0,
      burnTickAccumMs: 0,
      slowMs: 0,
      slowPct: 0,
      freezeMs: 0,
    });

    // 2. 教學早期斥候分隊（保留教學斥候遭遇戰，但開局唔出巨型怪獸/巨機，等玩家先用英雄/士兵迎擊）
    const spec = EARLY_ONBOARDING_MONSTER;
    const scout2X = ox + (centerTx + 6.5) * tw;
    const scout2Shadow = this.add
      .image(scout2X, groundY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(1.05);
    let scout2Spr: Phaser.GameObjects.Sprite;
    if (hasTrooperSheet) {
      scout2Spr = this.add
        .sprite(scout2X, groundY, 'enemy-trooper-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(Math.round(trooperDisplayW * 1.1), Math.round(trooperDisplayH * 1.1))
        .setTint(0xffcfa8);
      scout2Spr.play('enemy-trooper-ai-walk');
    } else {
      scout2Spr = this.add
        .sprite(scout2X, groundY, 'enemy-trooper-0')
        .setOrigin(0.5, 1)
        .setScale(1.55)
        .setTint(0xffcfa8);
      scout2Spr.play('enemy-trooper-walk');
    }
    this.surfaceBattleLayer.add([scout2Shadow, scout2Spr]);
    this.liveEnemies.push({
      sprite: scout2Spr,
      shadow: scout2Shadow,
      name: `斥候隊長・${spec.name}`,
      isGiant: false,
      isGiantMonster: false,
      isR1Villain: false,
      idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
      idleFrame: 0,
      walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
      attackCount: 0,
      flying: false,
      hp: Math.min(72, spec.hp),
      maxHp: Math.min(72, spec.hp),
      shield: 0,
      maxShield: 0,
      atk: Math.min(16, spec.atk),
      speed: 54,
      fireCooldownMs: 1000,
      rangePx: 155,
      motion: createProceduralMotionState(scout2Spr, scout2Shadow, {
        isGiant: false,
        isFlying: false,
        hasWalkFrames: true,
        hasActionFrames: hasTrooperSheet,
        phaseOffset: 0.7,
        heightOffsetY: 24,
        baseTint: 0xffcfa8,
        defaultFacesLeft: true,
      }),
      burnMs: 0,
      burnDps: 0,
      burnTickAccumMs: 0,
      slowMs: 0,
      slowPct: 0,
      freezeMs: 0,
    });

    // 3. 派出我方英雄小隊迎擊（教學階段唔強出巨機／戰機）
    this.comboSystem.reset();
    this.assignEnemyTacticsForCurrentWave();
    const tutorialHeroIds = squad.slice(0, 3).map((u) => u.id);
    this.spawnSurfacePlayerForces(squad, entranceX, groundY, {
      giantIds: [],
      heroIds: tutorialHeroIds,
      includeSentaiGroup: false,
      includeSupportJet: false,
    });

    audioSystem.playSfx('alarm');
    this.completeOnboardingStep('sortie');
    this.lastMessage = `⚔ 初陣迎擊！【${spec.name}】逼近地面，英雄小隊全體出擊！`;
    this.game.events.emit('transition:waveWarning', {
      title: `【${spec.name}】來襲！`,
      subtitle: '初陣防衛作戰開始',
      level: 'warning',
    });
    this.game.events.emit('cutscene:show', {
      header: '▲ FIRST CONTACT // 初陣警報',
      lines: spec.commsAlertLines,
      durationMs: 2400,
    });
    this.emitHudState();
  }

  /**
   * 敵方平行開發壓迫感 HUD（頂部左方固定情報儀表）＋ 螢幕邊緣紅暈脈衝（零每幀配置、非阻斷）
   */
  private createEnemyOppressionOverlay(): void {
    this.invasionAlertTint = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, PALETTE_HEX.CRIMSON_RED, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(9715);
    this.enemyVignetteGraphics = this.add.graphics().setScrollFactor(0).setDepth(9720).setAlpha(0);
    this.redrawEnemyVignette();

    this.enemyMirrorHud = this.add.container(10, 56).setScrollFactor(0).setDepth(9750);
    this.enemyMirrorBg = this.add.graphics();
    const barBg = this.add.rectangle(10, 26, 264, 6, PALETTE_HEX.VOID_BLACK, 0.95).setOrigin(0, 0.5);
    this.enemyMirrorBarFill = this.add
      .rectangle(10, 26, 20, 6, PALETTE_HEX.AMBER_ORANGE, 1)
      .setOrigin(0, 0.5);

    const fontFamily = '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace';
    const dpr = Math.max(2, Math.min(3, Math.ceil(window.devicePixelRatio || 2)));
    this.enemyMirrorTitleText = this.add
      .text(10, 5, '', {
        fontFamily,
        fontSize: '11px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setResolution(dpr);
    this.enemyMirrorTitleText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.enemyMirrorDetailText = this.add
      .text(10, 34, '', {
        fontFamily,
        fontSize: '10px',
        color: PALETTE.SILVER_MIST,
      })
      .setResolution(dpr);
    this.enemyMirrorDetailText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.enemyMirrorHud.add([
      this.enemyMirrorBg,
      barBg,
      this.enemyMirrorBarFill,
      this.enemyMirrorTitleText,
      this.enemyMirrorDetailText,
    ]);
    // 敵方基地改由獨立場景呈現；我方基地主畫面不再疊加敵基即時建設進度條（保留里程碑警告通訊）
    this.enemyMirrorHud.setVisible(false);
    this.updateEnemyMirrorHud();
  }

  private redrawEnemyVignette(): void {
    if (!this.enemyVignetteGraphics) return;
    const w = this.scale.width;
    const h = this.scale.height;
    const g = this.enemyVignetteGraphics;
    g.clear();

    // 四層階梯式像素紅暈邊框（純邊緣壓迫，不遮擋畫面中央操作）
    const bands: ReadonlyArray<{ thickness: number; alpha: number }> = [
      { thickness: 14, alpha: 0.42 },
      { thickness: 28, alpha: 0.24 },
      { thickness: 46, alpha: 0.12 },
      { thickness: 68, alpha: 0.05 },
    ];
    for (const band of bands) {
      const t = band.thickness;
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, band.alpha);
      g.fillRect(0, 0, w, t);
      g.fillRect(0, h - t, w, t);
      g.fillRect(0, t, t, Math.max(0, h - t * 2));
      g.fillRect(w - t, t, t, Math.max(0, h - t * 2));
    }
  }

  /**
   * 地下侵入警報演出（零配置熱迴圈）：紅色警戒燈光脈衝＋週期性警報音效掛鉤
   */
  private updateInvasionAlarmPresentation(delta: number): void {
    const active = this.undergroundInvasionActive || this.undergroundInvaderUnits.length > 0;
    if (!active) {
      if (this.invasionAlertTint && this.invasionAlertTint.alpha > 0) {
        this.invasionAlertTint.setAlpha(0);
      }
      this.invasionAlarmSfxTimerMs = 0;
      return;
    }

    const speed = this.undergroundCommandAlarmed ? 0.0135 : 0.0082;
    const pulse = 0.5 + 0.5 * Math.sin(this.simTimeMs * speed);
    if (this.invasionAlertTint) {
      const tintAlpha = this.undergroundCommandAlarmed
        ? 0.06 + pulse * 0.14
        : 0.03 + pulse * 0.085;
      this.invasionAlertTint.setAlpha(tintAlpha);
    }
    if (this.enemyVignetteGraphics && !this.enemyVignetteTween) {
      const vigAlpha = this.undergroundCommandAlarmed
        ? 0.34 + pulse * 0.48
        : 0.22 + pulse * 0.34;
      this.enemyVignetteGraphics.setAlpha(vigAlpha);
    }

    this.invasionAlarmSfxTimerMs -= delta;
    if (this.invasionAlarmSfxTimerMs <= 0) {
      this.invasionAlarmSfxTimerMs = this.undergroundCommandAlarmed ? 3800 : 5600;
      audioSystem.playSfx(this.undergroundCommandAlarmed ? 'alarm' : 'alert');
    }
  }

  private triggerRedVignettePulse(intensity: 'normal' | 'major' = 'normal'): void {
    if (!this.visualEffectsEnabled || !this.enemyVignetteGraphics) return;
    if (this.enemyVignetteTween) {
      this.enemyVignetteTween.stop();
      this.enemyVignetteTween = null;
    }
    const peakAlpha = intensity === 'major' ? 0.82 : 0.52;
    const summary = this.enemyAISystem.getMirrorSummary();
    const restAlpha = summary.threatTier === 'CRITICAL' ? 0.14 : 0;
    this.enemyVignetteGraphics.setAlpha(0.08);
    this.enemyVignetteTween = this.tweens.add({
      targets: this.enemyVignetteGraphics,
      alpha: { from: peakAlpha, to: restAlpha },
      duration: intensity === 'major' ? 760 : 520,
      ease: 'Sine.easeInOut',
      yoyo: false,
      repeat: intensity === 'major' ? 1 : 0,
      onComplete: () => {
        if (this.enemyVignetteGraphics) {
          this.enemyVignetteGraphics.setAlpha(restAlpha);
        }
        this.enemyVignetteTween = null;
      },
    });
  }

  private updateEnemyMirrorHud(): void {
    if (!this.enemyMirrorHud || !this.enemyAISystem) return;
    const s = this.enemyAISystem.getMirrorSummary();
    const resStage = this.enemyAISystem.getEnemyResourceStage();
    const sig = `${s.devLevel}|${s.devPercent}|${s.digDepth}|${s.intactRooms}|${s.researchLevel}|${s.powerOutput}|${resStage.tier}`;
    if (sig === this.lastEnemyMirrorSig) return;
    this.lastEnemyMirrorSig = sig;

    const borderColor =
      s.threatTier === 'CRITICAL' || s.threatTier === 'SEVERE'
        ? PALETTE_HEX.CRIMSON_RED
        : s.threatTier === 'HIGH'
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.STEEL_GRAY;
    const fillColor =
      s.devLevel >= 4
        ? PALETTE_HEX.CRIMSON_RED
        : s.devLevel >= 3
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.GOLD_BRIGHT;

    this.enemyMirrorBg.clear();
    this.enemyMirrorBg.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.88);
    this.enemyMirrorBg.fillRect(0, 0, 284, 52);
    this.enemyMirrorBg.lineStyle(1.5, borderColor, 0.95);
    this.enemyMirrorBg.strokeRect(0.5, 0.5, 283, 51);
    this.enemyMirrorBg.fillStyle(borderColor, 0.95);
    this.enemyMirrorBg.fillRect(0, 0, 4, 52);

    // 里程碑刻度線（Lv2/Lv3/Lv4/Lv5）
    this.enemyMirrorBg.fillStyle(PALETTE_HEX.SILVER_MIST, 0.45);
    for (const pct of [20, 42, 64, 85]) {
      const mx = 10 + Math.round((264 * pct) / 100);
      this.enemyMirrorBg.fillRect(mx, 22, 1, 8);
    }

    const barW = Math.max(4, Math.round((264 * Math.min(100, s.devPercent)) / 100));
    this.enemyMirrorBarFill.setSize(barW, 6);
    this.enemyMirrorBarFill.setFillStyle(fillColor, 1);

    this.enemyMirrorTitleText.setText(
      `☠ ${s.codename}  Lv.${s.devLevel}[${s.threatLabel}] ${s.devPercent}%`
    );
    this.enemyMirrorTitleText.setColor(
      s.devLevel >= 4
        ? PALETTE.CRIMSON_RED
        : s.devLevel >= 3
          ? PALETTE.AMBER_ORANGE
          : PALETTE.GOLD_BRIGHT
    );
    this.enemyMirrorDetailText.setText(
      `掘B${s.digDepth} │ 房${s.intactRooms}/${s.totalSlots} │ 研Lv${s.researchLevel} │ 軍資:${resStage.label}${resStage.bar}`
    );

    if (!this.enemyVignetteTween && this.enemyVignetteGraphics) {
      this.enemyVignetteGraphics.setAlpha(s.threatTier === 'CRITICAL' ? 0.14 : 0);
    }
  }

  /**
   * M2（Phase C1）地面帶即時攻防戰：
   * 敵軍列隊步入地面、地上砲台實彈自動開火、鋼爪俠與英雄小隊由中央基地裝甲入口步出迎擊！
   */
  private startLiveSurfaceWave(
    wave: ReturnType<EnemyAISystem['buildNextIncomingWave']>,
    squad: ReturnType<PersonnelSystem['getSquadMembers']>,
    selection?: DeploySelection
  ): void {
    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }
    this.completeOnboardingStep('sortie');
    this.clearDyingUnits();
    this.surfaceBattleLayer.removeAll(true);
    this.battleHpGraphics.clear();
    this.bossTelegraphGraphics.clear();
    this.bossTelegraphText.setVisible(false);
    this.liveEnemies = [];
    this.liveDefenders = [];
    this.liveProjectiles = [];
    this.activeBattleGiants.clear();
    this.activeBattleFallenHeroes.clear();
    this.enemyAISystem.beginWaveResourceLedger(
      wave.plannedWarFundsCost,
      wave.downgradedByBudget
    );
    this.resetProjectileKindStats();
    this.cleanupUndergroundInvasion();
    this.liveJet = null;
    this.liveHeroMech = null;
    this.turretFireCooldowns = this.facilitySystem.turrets.map(() => 250);
    this.liveBattleActive = true;
    this.battleSessionId += 1;
    this.liveWaveIsMidBoss = wave.isMidBossDirect;
    this.liveWaveIsCounterattack = false;
    this.liveWaveIsEarlyMonster = false;
    this.weatherCitizenNews.onWaveArrival(
      Math.floor(this.gameHours / 24) + 1,
      this.wavesCleared + 1,
      wave.isMidBossDirect,
      false,
      this.faction,
      this.rng
    );
    this.weatherOverlay?.setWeather(this.weatherCitizenNews.currentWeather);
    this.lowHpAlertShown = false;
    this.surfaceAlliesWipedNotified = false;
    this.surfaceEntranceHp = this.surfaceEntranceMaxHp;
    this.surfaceFacilityHpMap.clear();
    const diff = getDifficultyConfig(this.difficulty);
    const endlessSpec =
      this.gameMode === 'endless' ? getEndlessWaveScaling(this.wavesCleared + 1) : null;
    const modeHpMult =
      this.gameMode === 'daily'
        ? this.dailyChallenge.enemyHpMult
        : endlessSpec
          ? endlessSpec.hpMult
          : 1;
    const modeAtkMult =
      this.gameMode === 'daily'
        ? this.dailyChallenge.enemyAtkMult
        : endlessSpec
          ? endlessSpec.atkMult
          : 1;
    const modeSpeedMult =
      this.gameMode === 'daily'
        ? this.dailyChallenge.enemySpeedMult
        : endlessSpec
          ? endlessSpec.speedMult
          : 1;
    const modeFireCdMult =
      this.gameMode === 'daily'
        ? this.dailyChallenge.enemyFireCooldownMult
        : endlessSpec
          ? endlessSpec.fireCooldownMult
          : 1;
    const modeBreachMult =
      this.gameMode === 'daily' ? this.dailyChallenge.breachDelayMult : 1;
    this.sentaiFusionActive = false;
    this.sentaiFusingInProgress = false;
    this.sentaiFusionRemainingMs = 0;
    this.sentaiFusionCooldownMs = 0;
    this.sentaiFinisherCooldownMs = 0;
    this.sentaiMechWasSpawnedByFusion = false;
    this.sentaiPreFusionMechState = null;
    this.giantLoadoutSwitchCooldownMs = 0;
    this.resetPairComboCooldowns();
    this.comboSystem.reset();
    if (this.comboFxGraphics) this.comboFxGraphics.clear();
    if (this.battleLaserGraphics) this.battleLaserGraphics.clear();
    this.clearActiveBeams();
    this.releaseAllBattlePools();
    this.undergroundBreachTriggered = false;
    this.undergroundBreachDelayMs = Math.round(
      UNDERGROUND_INVASION_CONFIG.INITIAL_BREACH_DELAY_MS * diff.breachDelayMult * modeBreachMult
    );
    this.undergroundReinforceTimerMs = Math.round(
      UNDERGROUND_INVASION_CONFIG.REINFORCE_INTERVAL_MS * diff.breachDelayMult * modeBreachMult
    );

    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;
    // 新手第一波溫和難度曲線（僅限戰役第 1 關首波非中Boss戰），同時疊加難度設定、模式詞綴與事件波次加減成
    const isFirstWaveRamp =
      this.gameMode === 'campaign' &&
      this.missionId === 1 &&
      this.wavesCleared === 0 &&
      !wave.isMidBossDirect;
    if (!isFirstWaveRamp) {
      this.advanceEnemyHeroTechAI(1, `第 ${this.wavesCleared + 1} 波集結`);
    }
    const eHeroTech = this.enemyHeroTechStats;
    // 敵軍血量／攻擊倍率夾緊上限（防地獄難度＋敵方天賦＋事件＋開發度四重乘算破格），並保留每日／無盡模式倍率
    const baseHpScale = Math.min(
      MAX_ENEMY_TOTAL_HP_MULT,
      (isFirstWaveRamp ? 0.72 : 1) *
        diff.enemyHpMult *
        this.nextWaveHpMult *
        (1 + eHeroTech.maxHpPct * 0.75)
    );
    const baseAtkScale = Math.min(
      MAX_ENEMY_TOTAL_ATK_MULT,
      (isFirstWaveRamp ? 0.75 : 1) *
        diff.enemyAtkMult *
        this.nextWaveAtkMult *
        (1 + eHeroTech.atkPct * 0.75)
    );
    const hpScale = baseHpScale * modeHpMult;
    const atkScale = baseAtkScale * modeAtkMult;
    const effectiveSpeedMult = diff.enemySpeedMult * modeSpeedMult;
    const effectiveFireCdMult = diff.enemyFireCooldownMult * modeFireCdMult;
    this.nextWaveHpMult = 1;
    this.nextWaveAtkMult = 1;

    // 1. 生成敵軍步兵＋敵軍機甲（由右側山谷向中央秘密基地入口推進）
    const hasTrooperSheet = this.textures.exists('enemy-trooper-sheet');
    const hasEnemyMechSheet = this.textures.exists('enemy-mech-sheet');
    const trooperDisplayH = 46;
    const trooperDisplayW = Math.round((144 / 112) * trooperDisplayH);
    wave.enemies.forEach((e, idx) => {
      const isGiant = e.size === 'giant';
      const spawnX = ox + (centerTx + (isFirstWaveRamp ? 4.6 : 6.8) + idx * 0.55) * tw;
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
      this.applyFactionOutlineGlow(spr, 'enemy', isGiant);
      this.surfaceBattleLayer.add([shadow, spr]);

      const scaledMaxHp = Math.max(35, Math.round(e.maxHp * hpScale));
      const scaledHp = Math.max(35, Math.round(e.hp * hpScale));
      const enemyShield = Math.round(scaledMaxHp * eHeroTech.shieldPct);
      const isMidBossUnit = e.id.startsWith('mb_') || e.name.includes('[中Boss]');
      const mbProfile = isMidBossUnit
        ? resolveBossProfileByNameOrId(e.id, e.name, this.missionId)
        : undefined;
      const unitAtk = Math.max(
        12,
        Math.round(e.atk * (atkScale + eHeroTech.gunAtkPct * 0.5)) + eHeroTech.atkFlat
      );
      const unitSpeed = Math.round(
        (isGiant ? 40 : 56) * effectiveSpeedMult * (1 + eHeroTech.moveSpeedPct)
      );
      const unitFireCd = Math.round(
        ((isFirstWaveRamp ? 1150 : 900) + idx * 320) * effectiveFireCdMult
      );
      const chapterComp = getMissionById(this.missionId).waveComposition;
      this.liveEnemies.push({
        sprite: spr,
        shadow,
        name: e.name,
        isGiant,
        isGiantMonster: false,
        isR1Villain: false,
        idleTextureKey: isGiant
          ? undefined
          : hasTrooperSheet
            ? 'enemy-trooper-sheet'
            : 'enemy-trooper-0',
        idleFrame: isGiant ? undefined : 0,
        walkAnimKey: isGiant
          ? undefined
          : hasTrooperSheet
            ? 'enemy-trooper-ai-walk'
            : 'enemy-trooper-walk',
        flying: false,
        hp: scaledHp,
        maxHp: scaledMaxHp,
        shield: enemyShield,
        maxShield: enemyShield,
        atk: unitAtk,
        speed: unitSpeed,
        fireCooldownMs: unitFireCd,
        rangePx: Math.round((isGiant ? 240 : 150) * (1 + eHeroTech.turretRangePct * 0.35)),
        motion: createProceduralMotionState(spr, shadow, {
          isGiant,
          isFlying: false,
          hasWalkFrames: !isGiant,
          hasActionFrames: !isGiant && hasTrooperSheet,
          weightClass: isGiant ? 'giant' : 'light',
          phaseOffset: idx * 1.31,
          heightOffsetY: isGiant ? 66 : 24,
          defaultFacesLeft: true,
        }),
        burnMs: 0,
        burnDps: 0,
        burnTickAccumMs: 0,
        slowMs: 0,
        slowPct: 0,
        freezeMs: 0,
        bossProfile: mbProfile,
        bossPhase: mbProfile ? 1 : undefined,
        bossMaxPhases: mbProfile ? (chapterComp?.bossMaxPhases ?? 2) : undefined,
        bossBaseAtk: mbProfile ? unitAtk : undefined,
        bossBaseSpeed: mbProfile ? unitSpeed : undefined,
        bossBaseFireCooldownMs: mbProfile ? unitFireCd : undefined,
        weaknessExposedShown: false,
        telegraphState: mbProfile ? 'idle' : undefined,
        telegraphCooldownMs: mbProfile ? 3600 : undefined,
      });
    });

    // 1.05 地獄難度＋無盡模式額外增援精銳突擊兵（正常戰役為 0，不影響既有平衡）
    const totalExtraTroopers = diff.extraEnemyCount + (endlessSpec ? endlessSpec.extraTroopers : 0);
    if (totalExtraTroopers > 0 && !isFirstWaveRamp) {
      for (let extraIdx = 0; extraIdx < totalExtraTroopers; extraIdx += 1) {
        const spawnX = ox + (centerTx + 9.2 + (wave.enemies.length + extraIdx) * 0.85) * tw;
        const shadow = this.add
          .image(spawnX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(1.0);
        const spr = hasTrooperSheet
          ? this.add
              .sprite(spawnX, groundY, 'enemy-trooper-sheet', 0)
              .setOrigin(0.5, 1)
              .setDisplaySize(trooperDisplayW, trooperDisplayH)
          : this.add
              .sprite(spawnX, groundY, 'enemy-trooper-0')
              .setOrigin(0.5, 1)
              .setScale(1.45);
        spr.setTint(0xffb8b8);
        if (hasTrooperSheet) spr.play('enemy-trooper-ai-walk');
        else spr.play('enemy-trooper-walk');
        this.surfaceBattleLayer.add([shadow, spr]);

        const eliteHp = Math.max(55, Math.round((85 + (this.missionId - 1) * 24) * hpScale));
        const eliteShield = Math.round(eliteHp * eHeroTech.shieldPct);
        const eliteAtk =
          Math.max(16, Math.round((30 + (this.missionId - 1) * 7) * atkScale)) + eHeroTech.atkFlat;
        this.liveEnemies.push({
          sprite: spr,
          shadow,
          name: endlessSpec
            ? `無盡突擊精銳・${extraIdx + 1}`
            : `地獄精銳突擊兵・${extraIdx + 1}`,
          isGiant: false,
          isGiantMonster: false,
          isR1Villain: false,
          idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
          idleFrame: 0,
          walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
          flying: false,
          hp: eliteHp,
          maxHp: eliteHp,
          shield: eliteShield,
          maxShield: eliteShield,
          atk: eliteAtk,
          speed: Math.round(46 * effectiveSpeedMult * (1 + eHeroTech.moveSpeedPct)),
          fireCooldownMs: Math.round((860 + extraIdx * 240) * effectiveFireCdMult),
          rangePx: Math.round(165 * (1 + eHeroTech.turretRangePct * 0.35)),
          motion: createProceduralMotionState(spr, shadow, {
            isGiant: false,
            isFlying: false,
            hasWalkFrames: true,
            hasActionFrames: hasTrooperSheet,
            phaseOffset: extraIdx * 1.31,
            heightOffsetY: 24,
            baseTint: 0xffb8b8,
            defaultFacesLeft: true,
          }),
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
        });
      }
    }

    const enemyScaling = this.enemyAISystem.getWaveScalingProfile();
    const chapterComp = getMissionById(this.missionId).waveComposition;
    const currentWaveNumber = this.wavesCleared + 1;
    const currentDay = Math.floor(this.gameHours / 24) + 1;
    // 1.1 分階段波次編成：首波（Mission 1 / Day 1 / Dev Lv1）以步兵為主，之後逐步加入 R1/R2 反派英雄
    const allowVillainsThisWave =
      this.missionId >= 2 ||
      currentWaveNumber >= 2 ||
      currentDay >= 2 ||
      enemyScaling.unlockVillainEarly ||
      wave.isMidBossDirect ||
      Boolean(endlessSpec);
    if (ALL_EXPANDED_VILLAIN_UNITS.length > 0 && allowVillainsThisWave) {
      const baseCompVillains = chapterComp ? chapterComp.baseVillainCount : 1;
      const villainCount = Math.min(
        5,
        ALL_EXPANDED_VILLAIN_UNITS.length,
        baseCompVillains + enemyScaling.extraVillains + (endlessSpec ? endlessSpec.extraVillains : 0)
      );
      for (let vi = 0; vi < villainCount; vi += 1) {
        const vIdx = wave.enemies.length + vi;
        const spawnX = ox + (centerTx + 9.5 + vIdx * 0.85) * tw;
        if (!this.enemyAISystem.trySpendWarFunds(ENEMY_UNIT_COSTS.villain)) {
          // 敵方軍費不足以派出反派：降級改出步兵（若連步兵軍費都唔夠則省略）
          if (this.enemyAISystem.trySpendWarFunds(ENEMY_UNIT_COSTS.infantry)) {
            const dgShadow = this.add
              .image(spawnX, groundY + 1, 'unit-shadow')
              .setOrigin(0.5, 0.5)
              .setScale(0.95);
            const dgSpr = hasTrooperSheet
              ? this.add
                  .sprite(spawnX, groundY, 'enemy-trooper-sheet', 0)
                  .setOrigin(0.5, 1)
                  .setDisplaySize(trooperDisplayW, trooperDisplayH)
              : this.add
                  .sprite(spawnX, groundY, 'enemy-trooper-0')
                  .setOrigin(0.5, 1)
                  .setScale(1.45);
            if (hasTrooperSheet) dgSpr.play('enemy-trooper-ai-walk');
            else dgSpr.play('enemy-trooper-walk');
            this.applyFactionOutlineGlow(dgSpr, 'enemy', false);
            this.surfaceBattleLayer.add([dgShadow, dgSpr]);
            const dgHp = Math.max(45, Math.round(72 * hpScale));
            this.liveEnemies.push({
              sprite: dgSpr,
              shadow: dgShadow,
              name: `補位突擊兵・${vi + 1}`,
              isGiant: false,
              isGiantMonster: false,
              isR1Villain: false,
              idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
              idleFrame: 0,
              walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
              flying: false,
              hp: dgHp,
              maxHp: dgHp,
              shield: 0,
              maxShield: 0,
              atk: Math.max(12, Math.round(28 * atkScale)) + eHeroTech.atkFlat,
              speed: Math.round(42 * effectiveSpeedMult * (1 + eHeroTech.moveSpeedPct)),
              fireCooldownMs: Math.round((960 + vi * 240) * effectiveFireCdMult),
              rangePx: 150,
              motion: createProceduralMotionState(dgSpr, dgShadow, {
                isGiant: false,
                isFlying: false,
                hasWalkFrames: true,
                hasActionFrames: hasTrooperSheet,
                weightClass: 'light',
                phaseOffset: vIdx * 1.17,
                heightOffsetY: 24,
                defaultFacesLeft: true,
              }),
              burnMs: 0,
              burnDps: 0,
              burnTickAccumMs: 0,
              slowMs: 0,
              slowPct: 0,
              freezeMs: 0,
            });
          }
          continue;
        }
        const villainDef =
          ALL_EXPANDED_VILLAIN_UNITS[
            (this.wavesCleared + vi) % ALL_EXPANDED_VILLAIN_UNITS.length
          ];
        if (!villainDef) continue;
        this.spawnExpandedVillainEnemy(villainDef, spawnX, groundY, vIdx, hpScale, atkScale);
      }
    }

    // 1.15 後期章節額外編組：重裝機甲前衛與飛行側翼（由編組拉開章節難度，非單純堆疊 HP）
    if (!isFirstWaveRamp && chapterComp) {
      const vanguardCount = Math.min(2, chapterComp.armoredVanguardCount);
      for (let vg = 0; vg < vanguardCount; vg += 1) {
        const vx = ox + (centerTx + 8.6 + vg * 0.95) * tw;
        const vShadow = this.add
          .image(vx, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(1.25);
        const vSpr = hasTrooperSheet
          ? this.add
              .sprite(vx, groundY, 'enemy-trooper-sheet', 0)
              .setOrigin(0.5, 1)
              .setDisplaySize(Math.round(trooperDisplayW * 1.15), Math.round(trooperDisplayH * 1.15))
              .setTint(0xffd2a6)
          : this.add
              .sprite(vx, groundY, 'enemy-trooper-0')
              .setOrigin(0.5, 1)
              .setScale(1.6)
              .setTint(0xffd2a6);
        if (hasTrooperSheet) vSpr.play('enemy-trooper-ai-walk');
        else vSpr.play('enemy-trooper-walk');
        this.applyFactionOutlineGlow(vSpr, 'enemy', false);
        this.surfaceBattleLayer.add([vShadow, vSpr]);
        const vgHp = Math.max(70, Math.round((95 + (this.missionId - 1) * 18) * hpScale));
        const vgShield = Math.round(vgHp * (0.2 + eHeroTech.shieldPct));
        this.liveEnemies.push({
          sprite: vSpr,
          shadow: vShadow,
          name: `重裝盾衛・${vg + 1}號`,
          isGiant: false,
          isGiantMonster: false,
          isR1Villain: false,
          idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
          idleFrame: 0,
          walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
          flying: false,
          hp: vgHp,
          maxHp: vgHp,
          shield: vgShield,
          maxShield: vgShield,
          atk: Math.max(14, Math.round((24 + (this.missionId - 1) * 5) * atkScale)) + eHeroTech.atkFlat,
          speed: Math.round(34 * effectiveSpeedMult * (1 + eHeroTech.moveSpeedPct)),
          fireCooldownMs: Math.round((1100 + vg * 220) * effectiveFireCdMult),
          rangePx: 145,
          motion: createProceduralMotionState(vSpr, vShadow, {
            isGiant: false,
            isFlying: false,
            hasWalkFrames: true,
            hasActionFrames: hasTrooperSheet,
            phaseOffset: 0.9 + vg * 1.1,
            heightOffsetY: 26,
            baseTint: 0xffd2a6,
          }),
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
        });
      }

      const flyerCount = Math.min(2, chapterComp.extraFlyingFlankers);
      for (let fl = 0; fl < flyerCount; fl += 1) {
        const fx = ox + (centerTx + 10.6 + fl * 1.1) * tw;
        const fy = groundY - 46 - fl * 14;
        const fShadow = this.add
          .image(fx, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(0.85)
          .setAlpha(0.65);
        const fSpr = hasTrooperSheet
          ? this.add
              .sprite(fx, fy, 'enemy-trooper-sheet', 0)
              .setOrigin(0.5, 1)
              .setDisplaySize(trooperDisplayW, trooperDisplayH)
              .setTint(0xd8b4fe)
          : this.add
              .sprite(fx, fy, 'enemy-trooper-0')
              .setOrigin(0.5, 1)
              .setScale(1.4)
              .setTint(0xd8b4fe);
        if (hasTrooperSheet) fSpr.play('enemy-trooper-ai-walk');
        else fSpr.play('enemy-trooper-walk');
        this.applyFactionOutlineGlow(fSpr, 'enemy', false);
        this.surfaceBattleLayer.add([fShadow, fSpr]);
        const flHp = Math.max(50, Math.round((68 + (this.missionId - 1) * 14) * hpScale));
        const flShield = Math.round(flHp * eHeroTech.shieldPct);
        this.liveEnemies.push({
          sprite: fSpr,
          shadow: fShadow,
          name: `空襲斥候・${fl + 1}號`,
          isGiant: false,
          isGiantMonster: false,
          isR1Villain: true,
          idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
          idleFrame: 0,
          walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
          flying: true,
          hp: flHp,
          maxHp: flHp,
          shield: flShield,
          maxShield: flShield,
          atk: Math.max(15, Math.round((28 + (this.missionId - 1) * 5) * atkScale)) + eHeroTech.atkFlat,
          speed: Math.round(58 * effectiveSpeedMult * (1 + eHeroTech.moveSpeedPct)),
          fireCooldownMs: Math.round((920 + fl * 200) * effectiveFireCdMult),
          rangePx: 215,
          motion: createProceduralMotionState(fSpr, fShadow, {
            isGiant: false,
            isFlying: true,
            hasWalkFrames: true,
            hasActionFrames: hasTrooperSheet,
            phaseOffset: 1.8 + fl * 0.9,
            heightOffsetY: 26,
            baseTint: 0xd8b4fe,
          }),
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
        });
      }
    }

    // 1.2 巨大怪獸 Boss 登場（分階段：第 3 波以上／Mission 2+／Day 4+／敵基地 Dev Lv3+／中Boss 戰或無盡模式先登場）
    let spawnedMonsterBossName: string | null = null;
    const allowGiantMonsterBoss =
      this.missionId >= 2 ||
      currentWaveNumber >= 3 ||
      currentDay >= 4 ||
      enemyScaling.unlockGiantMonsterEarly ||
      wave.isMidBossDirect;
    const bossSpawnCount = endlessSpec
      ? endlessSpec.bossCount
      : allowGiantMonsterBoss
        ? 1
        : 0;
    if (bossSpawnCount > 0 && GIANT_MONSTER_UNITS.length > 0) {
      for (let bIdx = 0; bIdx < bossSpawnCount; bIdx += 1) {
        // 巨型怪獸／巨獸昂貴：除無盡里程碑波外，須敵方儲夠軍費先會出動（非每波必出）
        const isMandatoryMilestone = Boolean(endlessSpec?.isMilestoneBossWave && bIdx === 0);
        if (
          !isMandatoryMilestone &&
          !this.enemyAISystem.trySpendWarFunds(ENEMY_UNIT_COSTS.giant)
        ) {
          break;
        }
        const monsterDef =
          GIANT_MONSTER_UNITS[
            Math.max(0, currentWaveNumber - 1 + bIdx) % GIANT_MONSTER_UNITS.length
          ];
        if (!monsterDef) continue;
        const variantVisual = getGiantMonsterVariantVisual(monsterDef.id);
        const mFrame = getGiantMonsterSheetFrame(monsterDef.id);
        const giantMonstersTexKey = resolveGiantMonstersSheetKey(this.textures);
        const hasGiantMonstersSheet = this.textures.exists(giantMonstersTexKey);
        const monsterWalkSpec = getGiantWalkAnimSpec(monsterDef.id);
        const hasMonsterWalkSheet = Boolean(
          monsterWalkSpec && this.textures.exists(monsterWalkSpec.sheetKey)
        );
        const monsterActionSpec = getGiantActionAnimSpec(monsterDef.id);
        const hasMonsterActionSheet = Boolean(
          monsterActionSpec && this.textures.exists(monsterActionSpec.sheetKey)
        );
        const useGiantMonsterArt =
          hasMonsterWalkSheet ||
          hasMonsterActionSheet ||
          (hasGiantMonstersSheet && mFrame !== undefined);
        const monsterIdleTex = hasMonsterWalkSheet
          ? monsterWalkSpec!.sheetKey
          : hasMonsterActionSheet
            ? monsterActionSpec!.sheetKey
            : hasGiantMonstersSheet && mFrame !== undefined
              ? giantMonstersTexKey
              : undefined;
        const monsterIdleFrame = hasMonsterWalkSheet
          ? 0
          : hasMonsterActionSheet
            ? monsterActionSpec!.idleFrame
            : hasGiantMonstersSheet && mFrame !== undefined
              ? mFrame
              : undefined;
        const variantScale = variantVisual?.scaleMult ?? 1;
        const bossSpacingPx = Math.max(180, Math.round(160 * variantScale) + 20);
        const maxBossX = ox + (this.mapSystem.width - 1.5) * tw;
        const totalBossSpan = Math.max(0, bossSpawnCount - 1) * bossSpacingPx;
        const firstBossX = Math.min(ox + (centerTx + 11.4) * tw, maxBossX - totalBossSpan);
        const bossX = Math.max(ox + (centerTx + 3.5) * tw, firstBossX + bIdx * bossSpacingPx);
        const bossShadow = this.add
          .image(bossX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale((endlessSpec?.isMilestoneBossWave ? 3.4 : 3.1) * variantScale);

        let bossSpr: Phaser.GameObjects.Sprite;
        if (useGiantMonsterArt && monsterIdleTex !== undefined) {
          const bSize = Math.round(
            (endlessSpec?.isMilestoneBossWave && bIdx === 0 ? 172 : 156) * variantScale
          );
          bossSpr = this.add
            .sprite(bossX, groundY, monsterIdleTex, monsterIdleFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(bSize, bSize);
        } else if (hasEnemyMechSheet) {
          bossSpr = this.add
            .sprite(bossX, groundY, 'enemy-mech-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(Math.round(146 * variantScale), Math.round(156 * variantScale));
          bossSpr.play('enemy-mech-ai-walk');
        } else {
          bossSpr = this.add
            .sprite(bossX, groundY, 'enemy-mech-0')
            .setOrigin(0.5, 1)
            .setScale(2.5 * variantScale);
          bossSpr.play('enemy-mech-walk');
        }
        if (variantVisual) {
          bossSpr.setTint(variantVisual.tint);
        }
        this.applyFactionOutlineGlow(bossSpr, 'enemy', true);
        this.surfaceBattleLayer.add([bossShadow, bossSpr]);

        const waveBonusHp = Math.max(0, currentWaveNumber - 2) * 80;
        const milestoneMult = endlessSpec?.isMilestoneBossWave && bIdx === 0 ? 1.35 : 1;
        const bossMaxHp = Math.max(
          100,
          Math.round(
            (monsterDef.maxHp + waveBonusHp + enemyScaling.giantMonsterHpBonus) *
              hpScale *
              milestoneMult
          )
        );
        const bossShield = Math.round(bossMaxHp * eHeroTech.shieldPct);
        const bossDisplayName =
          endlessSpec && bIdx === 0 ? endlessSpec.bossTitle : monsterDef.name;
        const monsterProfile = resolveBossProfileByNameOrId(
          monsterDef.id,
          bossDisplayName,
          this.missionId
        );
        const bossAtk =
          Math.max(
            18,
            Math.round(
              (monsterDef.atk + enemyScaling.giantMonsterAtkBonus) * atkScale * milestoneMult
            )
          ) + eHeroTech.atkFlat;
        const bossSpeed = Math.round(
          (monsterDef.speed === 'normal' ? 32 : 24) *
            effectiveSpeedMult *
            (1 + eHeroTech.moveSpeedPct)
        );
        const bossFireCd = Math.round(
          Math.max(820, 1150 - (enemyScaling.devLevel - 1) * 55) * effectiveFireCdMult
        );
        const monsterWalkAnimKey =
          hasMonsterWalkSheet &&
          monsterWalkSpec &&
          this.anims.exists(monsterWalkSpec.animKey)
            ? monsterWalkSpec.animKey
            : undefined;
        this.liveEnemies.push({
          sprite: bossSpr,
          shadow: bossShadow,
          unitId: monsterDef.id,
          name: bossDisplayName,
          isGiant: true,
          isGiantMonster: useGiantMonsterArt,
          isR1Villain: false,
          idleTextureKey: monsterIdleTex,
          idleFrame: monsterIdleFrame,
          walkAnimKey: monsterWalkAnimKey,
          actionSpec: hasMonsterActionSheet ? monsterActionSpec : undefined,
          attackCount: 0,
          flying: false,
          hp: bossMaxHp,
          maxHp: bossMaxHp,
          shield: bossShield,
          maxShield: bossShield,
          atk: bossAtk,
          speed: bossSpeed,
          fireCooldownMs: bossFireCd,
          rangePx: 255,
          motion: createProceduralMotionState(bossSpr, bossShadow, {
            isGiant: true,
            isFlying: false,
            hasWalkFrames: monsterWalkAnimKey !== undefined,
            hasActionFrames: hasMonsterActionSheet,
            weightClass: 'giant',
            phaseOffset: 0.7 + bIdx * 1.1,
            heightOffsetY: Math.round(78 * variantScale),
            defaultFacesLeft: true,
            baseTint: variantVisual?.tint,
          }),
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
          bossProfile: monsterProfile,
          bossPhase: 1,
          bossMaxPhases: chapterComp?.bossMaxPhases ?? 3,
          bossBaseAtk: bossAtk,
          bossBaseSpeed: bossSpeed,
          bossBaseFireCooldownMs: bossFireCd,
          weaknessExposedShown: false,
          telegraphState: 'idle',
          telegraphCooldownMs: 3600 + bIdx * 1400,
          variantTint: variantVisual?.tint,
          variantAuraColor: variantVisual?.auraColor,
          frenzyRemainingMs: 0,
          weakPartHits: 0,
        });
        if (!spawnedMonsterBossName) {
          spawnedMonsterBossName = bossDisplayName;
        }
      }
    }

    if (enemyScaling.devLevel >= 3) {
      this.triggerRedVignettePulse(enemyScaling.devLevel >= 4 ? 'major' : 'normal');
    }

    // 2–4. 派出我方英雄小隊、支援戰機與巨大機器人（依編成選擇派出）
    this.comboSystem.reset();
    this.assignEnemyTacticsForCurrentWave();
    this.playSurfaceDisguiseTransform(true);
    this.spawnSurfacePlayerForces(squad, entranceX, groundY, selection);
    if (this.activeBattleGiants.size > 0) {
      this.rebuildRoomVisuals();
    }

    // 鏡頭平滑移至戰場：若有巨大兵器／怪獸參戰則自動取景框住雙方巨人，玩家輸入隨時接管
    if (this.liveHeroMech !== null || this.hasGiantEnemy()) {
      this.focusCameraSmooth(
        ox + (centerTx + 4.5) * tw,
        groundY - 36,
        0.88,
        'giant_battle',
        5200
      );
    } else {
      this.focusCameraSmooth(
        ox + (centerTx + 3) * tw,
        this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 10,
        0.86,
        'none',
        0
      );
    }

    audioSystem.playSfx(spawnedMonsterBossName || wave.isMidBossDirect ? 'alarm_critical' : 'alarm_warning');
    this.game.events.emit('transition:waveWarning', {
      title: spawnedMonsterBossName ? `巨大怪獸 Boss【${spawnedMonsterBossName}】現身！` : wave.label,
      subtitle: spawnedMonsterBossName || wave.isMidBossDirect ? '全體戰力緊急出擊！' : '地上砲台與英雄小隊迎擊！',
      level: spawnedMonsterBossName || wave.isMidBossDirect ? 'critical' : 'warning',
    });
    const bossTag = spawnedMonsterBossName ? `｜巨大怪獸 Boss【${spawnedMonsterBossName}】現身！` : '';
    this.lastMessage = `⚔ 地面防衛戰開始！我方 ${this.liveDefenders.length} ↔ 敵方 ${this.liveEnemies.length}${bossTag}（砲台自動開火！）`;
    const missionStory = getMissionById(this.missionId).story;
    const activeBossUnit = this.liveEnemies.find((e) => e.bossProfile !== undefined);
    const activeBossPartTag = activeBossUnit?.bossProfile?.weakPartName
      ? `（弱點部位：${activeBossUnit.bossProfile.weakPartName}）`
      : '';
    const activeBossSkillTag = activeBossUnit?.bossProfile?.signatureSkillSummary
      ? `｜特技：${activeBossUnit.bossProfile.signatureSkillSummary}`
      : '';
    const activeBossWeakHint = activeBossUnit?.bossProfile
      ? `🔍 弱點情報：【${activeBossUnit.bossProfile.name}】弱點係 ${formatBossWeaknesses(activeBossUnit.bossProfile.weaknesses)}${activeBossPartTag}${activeBossSkillTag} — ${activeBossUnit.bossProfile.weaknessHint}`
      : null;

    if (activeBossUnit && activeBossUnit.bossProfile && this.scene.isActive('UIScene')) {
      const bp = activeBossUnit.bossProfile;
      const tauntFallback = missionStory.bossTauntLines?.[0] ?? bp.weaknessHint;
      this.bossIntroPaused = true;
      this.triggerSubtleShake('heavy');
      this.game.events.emit('boss:intro', {
        bossId: bp.id,
        bossName: activeBossUnit.name,
        bossTitle:
          bp.title ?? (activeBossUnit.isGiantMonster ? '超大型巨獸威脅' : '暗黑帝國精銳首領'),
        introLine: bp.introLine ?? tauntFallback,
        weaknessSummary: formatBossWeaknesses(bp.weaknesses),
        weakPartName: bp.weakPartName,
        signatureSkillSummary: bp.signatureSkillSummary,
        portraitTint: activeBossUnit.variantTint,
        accentColor: bp.accentColor,
        isGiantMonster: activeBossUnit.isGiantMonster,
      });
    }

    const waveBriefingLines = spawnedMonsterBossName
      ? [
          `⚠ 巨大怪獸 Boss【${spawnedMonsterBossName}】現身！【${wave.label}】全體迎擊！`,
          ...(activeBossWeakHint ? [activeBossWeakHint] : []),
          ...missionStory.bossEscalationLines,
        ]
      : [
          `⚠ 敵軍進攻地面！【${wave.label}】全體迎擊！`,
          ...(activeBossWeakHint ? [activeBossWeakHint] : []),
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
   * 生成單名 ROSTER R1/R2 邪派原創反派敵方單位（優先採用 6×6 動作精靈表，缺圖自動 fallback 舊 r1/r2 精靈表）
   */
  private spawnExpandedVillainEnemy(
    villainDef: (typeof ALL_EXPANDED_VILLAIN_UNITS)[number],
    spawnX: number,
    groundY: number,
    vIdx: number,
    hpScale: number,
    atkScale: number
  ): void {
    const enemyScaling = this.enemyAISystem.getWaveScalingProfile();
    const diff = getDifficultyConfig(this.difficulty);
    const eHeroTech = this.enemyHeroTechStats;
    const hasTrooperSheet = this.textures.exists('enemy-trooper-sheet');
    const trooperDisplayH = 46;
    const trooperDisplayW = Math.round((144 / 112) * trooperDisplayH);
    const candidateActionSpec = getHeroActionAnimSpec(villainDef.id);
    const hasActionSheet = Boolean(
      candidateActionSpec &&
        this.textures.exists(candidateActionSpec.sheetKey) &&
        this.textures.get(candidateActionSpec.sheetKey).frameTotal > 33
    );
    const resolvedHeroActionSpec = hasActionSheet ? candidateActionSpec : undefined;
    const vFrame = getR1VillainSheetFrame(villainDef.id);
    const r1VillainsTexKey = resolveR1VillainsSheetKey(this.textures);
    const hasR1VillainsSheet = this.textures.exists(r1VillainsTexKey);
    const r2VFrame = getR2VillainSheetFrame(villainDef.id);
    const hasR2VillainsSheet = this.textures.exists(R2_VILLAINS_SHEET_KEY);
    const isBossTyrant =
      villainDef.id === 'villain_v01' ||
      villainDef.id === 'villain_thanos' ||
      villainDef.id === 'villain_v08' ||
      villainDef.id === 'villain_v10';
    const spawnY = villainDef.flying ? groundY - 14 : groundY;
    const shadow = this.add
      .image(spawnX, groundY + 1, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(isBossTyrant ? 1.35 : 1.05);

    let vSpr: Phaser.GameObjects.Sprite;
    let vFacesLeft = true;
    let hasLegacyWalkAnim = false;
    let vIdleTextureKey: string | undefined;
    let vIdleFrame: number | undefined;
    let vWalkAnimKey: string | undefined;
    if (resolvedHeroActionSpec) {
      const displaySize = isBossTyrant ? 66 : 56;
      vFacesLeft = Boolean(resolvedHeroActionSpec.facesLeft);
      vIdleTextureKey = resolvedHeroActionSpec.sheetKey;
      vIdleFrame = 0;
      if (this.anims.exists(resolvedHeroActionSpec.anims.walk)) {
        vWalkAnimKey = resolvedHeroActionSpec.anims.walk;
      }
      vSpr = this.add
        .sprite(spawnX, spawnY, resolvedHeroActionSpec.sheetKey, 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(displaySize, displaySize);
      if (!vFacesLeft) {
        vSpr.setFlipX(true);
      }
    } else if (hasR1VillainsSheet && vFrame !== undefined) {
      const displaySize = isBossTyrant ? 66 : 56;
      vSpr = this.add
        .sprite(spawnX, spawnY, r1VillainsTexKey, vFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(displaySize, displaySize);
    } else if (hasR2VillainsSheet && r2VFrame !== undefined) {
      const displaySize = isBossTyrant ? 66 : 56;
      vSpr = this.add
        .sprite(spawnX, spawnY, R2_VILLAINS_SHEET_KEY, r2VFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(displaySize, displaySize);
    } else if (this.textures.exists(`sprite-${villainDef.id}-walk-0`)) {
      const fallbackSize = isBossTyrant ? 54 : 48;
      vFacesLeft = false;
      vSpr = this.add
        .sprite(spawnX, spawnY, `sprite-${villainDef.id}-walk-0`)
        .setOrigin(0.5, 1)
        .setDisplaySize(fallbackSize, fallbackSize)
        .setFlipX(true);
      if (this.anims.exists(`${villainDef.id}-walk`)) {
        vSpr.play(`${villainDef.id}-walk`);
        hasLegacyWalkAnim = true;
      }
    } else if (hasTrooperSheet) {
      vIdleTextureKey = 'enemy-trooper-sheet';
      vIdleFrame = 0;
      vWalkAnimKey = 'enemy-trooper-ai-walk';
      vSpr = this.add
        .sprite(spawnX, groundY, 'enemy-trooper-sheet', 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(trooperDisplayW, trooperDisplayH);
      vSpr.play('enemy-trooper-ai-walk');
      hasLegacyWalkAnim = true;
    } else {
      vIdleTextureKey = 'enemy-trooper-0';
      vIdleFrame = 0;
      vWalkAnimKey = 'enemy-trooper-walk';
      vSpr = this.add
        .sprite(spawnX, groundY, 'enemy-trooper-0')
        .setOrigin(0.5, 1)
        .setScale(1.45);
      vSpr.play('enemy-trooper-walk');
      hasLegacyWalkAnim = true;
    }
    this.applyFactionOutlineGlow(vSpr, 'enemy', false);
    this.surfaceBattleLayer.add([shadow, vSpr]);

    const vSpeed =
      villainDef.speed === 'superfast'
        ? 62
        : villainDef.speed === 'fast'
          ? 52
          : villainDef.speed === 'slow'
            ? 36
            : 44;
    const villainHpMult = Math.min(
      MAX_ENEMY_TOTAL_HP_MULT,
      enemyScaling.hpMultiplier * hpScale
    );
    const villainAtkMult = Math.min(
      MAX_ENEMY_TOTAL_ATK_MULT,
      enemyScaling.atkMultiplier * atkScale
    );
    const scaledVillainHp = Math.max(40, Math.round(villainDef.maxHp * villainHpMult));
    const scaledVillainAtk = Math.max(12, Math.round(villainDef.atk * villainAtkMult));
    const vShield = Math.round(scaledVillainHp * eHeroTech.shieldPct);
    this.liveEnemies.push({
      unitId: villainDef.id,
      sprite: vSpr,
      shadow,
      name: villainDef.name,
      isGiant: false,
      isGiantMonster: false,
      isR1Villain: true,
      idleTextureKey: vIdleTextureKey,
      idleFrame: vIdleFrame,
      walkAnimKey: vWalkAnimKey,
      heroActionSpec: resolvedHeroActionSpec,
      attackCount: 0,
      lowHpSpecialTriggered: false,
      flying: villainDef.flying,
      hp: scaledVillainHp,
      maxHp: scaledVillainHp,
      shield: vShield,
      maxShield: vShield,
      atk: scaledVillainAtk + eHeroTech.atkFlat,
      speed: Math.round(vSpeed * diff.enemySpeedMult * (1 + eHeroTech.moveSpeedPct)),
      fireCooldownMs: Math.round((900 + vIdx * 280) * diff.enemyFireCooldownMult),
      rangePx: villainDef.flying ? 195 : 165,
      motion: createProceduralMotionState(vSpr, shadow, {
        isGiant: false,
        isFlying: villainDef.flying,
        hasWalkFrames: Boolean(resolvedHeroActionSpec || hasLegacyWalkAnim),
        hasActionFrames: Boolean(resolvedHeroActionSpec),
        weightClass: 'hero',
        phaseOffset: vIdx * 1.47,
        heightOffsetY: 28,
        defaultFacesLeft: vFacesLeft,
      }),
      burnMs: 0,
      burnDps: 0,
      burnTickAccumMs: 0,
      slowMs: 0,
      slowPct: 0,
      freezeMs: 0,
    });
  }

  /**
   * 派出我方地面英雄小隊、高空支援戰機與巨大機器人（供防衛戰與反攻據點共用）
   */
  private spawnSurfacePlayerForces(
    squad: ReturnType<PersonnelSystem['getSquadMembers']>,
    entranceX: number,
    groundY: number,
    selection?: DeploySelection
  ): void {
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;

    // 修正分身 bug：鋼爪俠同派出去迎戰嘅警衛離開地底基地，戰鬥結束先返入基地！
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

    const customSquadDef = squad.find((u) => u.id === CUSTOM_HERO_ID);
    const sentaiSpec = SENTAI_FUSION_CONFIG[this.faction];
    const sentaiSet = new Set<string>(sentaiSpec.memberIds);
    const ownedSentaiDefs = squad.filter((u) => sentaiSet.has(u.id));
    const ownedExpandedDefs = squad.filter(
      (u) => isExpandedHeroId(u.id) || ALL_EXPANDED_VILLAIN_UNITS.some((v) => v.id === u.id)
    );
    const otherSquadDefs = squad.filter(
      (u) => u.id !== CUSTOM_HERO_ID && !sentaiSet.has(u.id) && !ownedExpandedDefs.some((e) => e.id === u.id)
    );

    type SurfaceDefenderSeed = {
      id: string;
      name: string;
      hp: number;
      maxHp: number;
      atk: number;
      def: number;
      flying: boolean;
      speed: string;
      element?: 'light' | 'dark' | 'fire' | 'water' | 'earth' | 'wind' | 'none';
      sentaiColorIdx?: number;
    };

    const activeDefs: SurfaceDefenderSeed[] = [];
    const pushedIds = new Set<string>();
    const pushSeed = (seed: SurfaceDefenderSeed): void => {
      if (pushedIds.has(seed.id)) return;
      pushedIds.add(seed.id);
      activeDefs.push(seed);
    };

    const qaBypass = this.qaBypassDeployGatesOnce;
    const hangarOperational = this.isHangarOperational();
    const allowGiantDeployment = qaBypass || hangarOperational;
    const selectedHeroSet = selection ? new Set<string>(selection.heroIds) : null;
    const allowSentaiGroup = allowGiantDeployment && (selection ? selection.includeSentaiGroup : false);

    // 0. 自訂英雄優先出戰（玩家親手設計，若編成有勾選即登場）
    if (customSquadDef && (!selectedHeroSet || selectedHeroSet.has(customSquadDef.id))) {
      pushSeed({
        id: customSquadDef.id,
        name: customSquadDef.name,
        hp: customSquadDef.hp,
        maxHp: customSquadDef.maxHp,
        atk: customSquadDef.atk,
        def: customSquadDef.def,
        flying: customSquadDef.flying,
        speed: customSquadDef.speed,
        element: customSquadDef.element,
      });
    }

    // 1. 優先派出戰隊五人組（五人齊集即可於場上觸發五機合體）
    if (allowSentaiGroup && ownedSentaiDefs.length > 0) {
      for (const u of ownedSentaiDefs) {
        const colorIdx = sentaiSpec.memberIds.indexOf(u.id);
        pushSeed({
          id: u.id,
          name: u.name,
          hp: u.hp,
          maxHp: u.maxHp,
          atk: u.atk,
          def: u.def,
          flying: u.flying,
          speed: u.speed,
          element: u.element,
          sentaiColorIdx: colorIdx >= 0 ? colorIdx : undefined,
        });
      }
    }

    // 2. 派出已招募嘅 R1/R2 英雄／反派（支援英雄配對組合技）
    const expandedPool = selectedHeroSet
      ? ownedExpandedDefs.filter((u) => selectedHeroSet.has(u.id))
      : ownedExpandedDefs.slice(0, 4);
    for (const u of expandedPool) {
      pushSeed({
        id: u.id,
        name: u.name,
        hp: u.hp,
        maxHp: u.maxHp,
        atk: u.atk,
        def: u.def,
        flying: u.flying,
        speed: u.speed,
        element: u.element,
      });
    }

    // 3. 若尚未湊齊任何一對配對組合技成員，自動派出 1 組同陣營 R1/R2 特遣援軍配對（編成模式只派出有勾選者）
    const factionPairs = HERO_PAIR_COMBOS.filter((c) => c.faction === this.faction);
    const hasReadyPairOnField = factionPairs.some(
      (c) => pushedIds.has(c.memberIds[0]) && pushedIds.has(c.memberIds[1])
    );
    if (!hasReadyPairOnField && factionPairs.length > 0) {
      const guestPair = factionPairs[this.wavesCleared % factionPairs.length];
      if (guestPair) {
        const pool =
          this.faction === 'evil' ? ALL_EXPANDED_VILLAIN_UNITS : ALL_EXPANDED_HERO_UNITS;
        for (const mid of guestPair.memberIds) {
          if (selectedHeroSet && !selectedHeroSet.has(mid)) continue;
          const def = pool.find((u) => u.id === mid);
          if (def) {
            pushSeed({
              id: def.id,
              name: def.name,
              hp: def.maxHp,
              maxHp: def.maxHp,
              atk: def.atk,
              def: def.def,
              flying: def.flying,
              speed: def.speed,
              element: def.element,
            });
          }
        }
      }
    }

    // 4. 補位其他小隊成員（編成模式依勾選派出；未指定編成時最多保持 7 人在場）
    for (const u of otherSquadDefs) {
      if (selectedHeroSet) {
        if (!selectedHeroSet.has(u.id)) continue;
      } else if (activeDefs.length >= 7) {
        break;
      }
      pushSeed({
        id: u.id,
        name: u.name,
        hp: u.hp,
        maxHp: u.maxHp,
        atk: u.atk,
        def: u.def,
        flying: u.flying,
        speed: u.speed,
        element: u.element,
      });
    }

    const r1HeroesTexKey = resolveR1HeroesSheetKey(this.textures);
    const r1VillainsTexKey = resolveR1VillainsSheetKey(this.textures);
    const hasR1HeroesSheet = this.textures.exists(r1HeroesTexKey);
    const hasR1VillainsSheet = this.textures.exists(r1VillainsTexKey);
    const hasR2HeroesSheet = this.textures.exists(R2_HEROES_SHEET_KEY);
    const hasR2VillainsSheet = this.textures.exists(R2_VILLAINS_SHEET_KEY);
    activeDefs.forEach((u, idx) => {
      const isCustomHero = u.id === CUSTOM_HERO_ID && this.customHero !== null;
      const customColor = isCustomHero && this.customHero ? getCustomHeroColor(this.customHero.colorId) : null;
      const customRole = isCustomHero && this.customHero ? getCustomHeroRole(this.customHero.roleId) : null;
      const r1Frame = getR1HeroSheetFrame(u.id);
      const r1VFrame = getR1VillainSheetFrame(u.id);
      const r2Frame = getR2HeroSheetFrame(u.id);
      const r2VFrame = getR2VillainSheetFrame(u.id);
      const isR1Hero =
        isExpandedHeroId(u.id) || ALL_EXPANDED_VILLAIN_UNITS.some((v) => v.id === u.id);
      const vehicleSpec =
        u.sentaiColorIdx !== undefined
          ? getSentaiVehicleSpec(this.faction, u.id)
          : undefined;
      const isWolv =
        !isCustomHero && !isR1Hero &&
        vehicleSpec === undefined &&
        idx === 0 &&
        this.textures.exists('wolverine-sheet');
      const spawnX = entranceX + 14 + idx * 32;
      const spawnY =
        vehicleSpec !== undefined
          ? groundY - vehicleSpec.cruiseOffsetY
          : isR1Hero && u.flying
            ? groundY - 14
            : groundY;
      const vehicleMetrics =
        vehicleSpec !== undefined
          ? this.getSentaiVehicleVisualMetrics(vehicleSpec.vehicleKind)
          : undefined;
      const isTankGolem = u.id === 'hero_h04' || u.id === 'hero_hulk';
      const isBossTyrant =
        u.id === 'villain_v01' ||
        u.id === 'villain_thanos' ||
        u.id === 'villain_v08' ||
        u.id === 'villain_v10';
      const shadow = this.add
        .image(spawnX, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(
          vehicleMetrics !== undefined
            ? vehicleMetrics.shadowScale
            : isTankGolem
              ? 1.4
              : isBossTyrant
                ? 1.35
                : 1.05
        );

      let spr: Phaser.GameObjects.Sprite;
      let vehicleLabel: Phaser.GameObjects.Text | undefined;
      let usesLeftFacingSheet = false;
      let vehicleEvilTint: number | undefined;
      let resolvedHeroActionSpec: HeroActionAnimSpec | undefined;
      let hasLegacyWalkAnim = false;
      let defIdleTextureKey: string | undefined;
      let defIdleFrame: number | undefined;
      let defWalkAnimKey: string | undefined;
      let defFireAnimKey: string | undefined;
      let defHitAnimKey: string | undefined;
      if (isCustomHero) {
        if (hasR1HeroesSheet) {
          spr = this.add
            .sprite(spawnX, spawnY, r1HeroesTexKey, 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(56, 56);
        } else if (this.textures.exists('wolverine-sheet')) {
          spr = this.add
            .sprite(spawnX, groundY, 'wolverine-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(52, 52);
          spr.play('wolv-run');
          hasLegacyWalkAnim = true;
        } else {
          const soldierRole: StaffVarietyRole =
            this.liveDefenders.length % 2 === 0 ? 'soldier_man' : 'soldier_woman';
          const soldierVisual = resolveStaffSpriteVisual(this.textures, soldierRole);
          if (soldierVisual.isVarietySheet) {
            spr = this.add
              .sprite(spawnX, groundY, soldierVisual.textureKey, soldierVisual.frame)
              .setOrigin(0.5, 1)
              .setDisplaySize(
                VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE,
                VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE
              );
            defIdleTextureKey = soldierVisual.textureKey;
            defIdleFrame = soldierVisual.frame;
            const varietyWalkKey = getStaffVarietyWalkAnimKey(soldierRole);
            if (this.anims.exists(varietyWalkKey)) {
              defWalkAnimKey = varietyWalkKey;
              spr.play(varietyWalkKey);
              hasLegacyWalkAnim = true;
            }
          } else {
            const hasGuardSheet = this.textures.exists('staff-guard-sheet');
            spr = this.add
              .sprite(
                spawnX,
                groundY,
                hasGuardSheet ? 'staff-guard-sheet' : 'staff-guard-0',
                0
              )
              .setOrigin(0.5, 1)
              .setDisplaySize(48, 48);
            defIdleTextureKey = hasGuardSheet ? 'staff-guard-sheet' : 'staff-guard-0';
            defIdleFrame = 0;
            if (hasGuardSheet) {
              defWalkAnimKey = 'staff-guard-ai-walk';
              defFireAnimKey = 'staff-guard-ai-fire';
              defHitAnimKey = 'staff-guard-ai-hit';
              spr.play('staff-guard-ai-walk');
              hasLegacyWalkAnim = true;
            } else if (this.anims.exists('staff-guard-walk')) {
              defWalkAnimKey = 'staff-guard-walk';
              spr.play('staff-guard-walk');
              hasLegacyWalkAnim = true;
            }
          }
        }
        if (customColor) {
          spr.setTint(customColor.hex);
        }
        this.surfaceBattleLayer.add([shadow, spr]);
      } else if (vehicleSpec !== undefined && vehicleMetrics !== undefined) {
        const vehTexKey = this.getSentaiVehicleTextureKey(this.faction, vehicleSpec.vehicleKind);
        const isSemiRealisticArt = vehTexKey.startsWith('sentai-vehicle-');
        spr = this.add
          .sprite(spawnX, spawnY, vehTexKey)
          .setOrigin(0.5, 1)
          .setDepth(vehicleSpec.flying ? 4960 : 4920);
        if (isSemiRealisticArt) {
          spr.setDisplaySize(vehicleMetrics.displayWidth, vehicleMetrics.displayHeight);
          if (this.faction === 'evil' && !vehTexKey.startsWith('sentai-vehicle-evil-')) {
            vehicleEvilTint = 0xd49bff;
            spr.setTint(vehicleEvilTint);
          }
        } else {
          const natW = Math.max(1, spr.width);
          const natH = Math.max(1, spr.height);
          spr.setDisplaySize(
            vehicleMetrics.displayWidth,
            Math.round((vehicleMetrics.displayWidth * natH) / natW)
          );
        }
        vehicleLabel = this.add
          .text(
            spawnX,
            spawnY - vehicleMetrics.labelOffsetY,
            `${vehicleSpec.shortLabel}[${vehicleSpec.partLabel}]`,
            {
              fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
              fontSize: '9px',
              color: PALETTE.GOLD_BRIGHT,
              backgroundColor: 'rgba(11, 16, 32, 0.78)',
              padding: { x: 3, y: 1 },
            }
          )
          .setOrigin(0.5, 1)
          .setDepth(4975)
          .setResolution(2);
        this.surfaceBattleLayer.add([shadow, spr, vehicleLabel]);
      } else {
        const candidateHeroActionSpec = getHeroActionAnimSpec(u.id);
        if (
          candidateHeroActionSpec &&
          this.textures.exists(candidateHeroActionSpec.sheetKey) &&
          this.textures.get(candidateHeroActionSpec.sheetKey).frameTotal > 33
        ) {
          resolvedHeroActionSpec = candidateHeroActionSpec;
          const displaySize = isTankGolem || isBossTyrant ? 66 : 56;
          usesLeftFacingSheet = Boolean(candidateHeroActionSpec.facesLeft);
          spr = this.add
            .sprite(spawnX, spawnY, candidateHeroActionSpec.sheetKey, 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(displaySize, displaySize);
          if (usesLeftFacingSheet) {
            spr.setFlipX(true);
          }
        } else if (r1Frame !== undefined && hasR1HeroesSheet) {
          const displaySize = isTankGolem ? 66 : 56;
          spr = this.add
            .sprite(spawnX, spawnY, r1HeroesTexKey, r1Frame)
            .setOrigin(0.5, 1)
            .setDisplaySize(displaySize, displaySize);
        } else if (r1VFrame !== undefined && hasR1VillainsSheet) {
          const displaySize = isBossTyrant ? 66 : 56;
          usesLeftFacingSheet = true;
          spr = this.add
            .sprite(spawnX, spawnY, r1VillainsTexKey, r1VFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(displaySize, displaySize)
            .setFlipX(true);
        } else if (r2Frame !== undefined && hasR2HeroesSheet) {
          // R2 程式化 fallback 尚未補齊動作精靈表：縮細至 46–48px 避免大尺寸卡通感
          const r2DisplaySize = u.id === 'hero_h06' ? 46 : 48;
          spr = this.add
            .sprite(spawnX, spawnY, R2_HEROES_SHEET_KEY, r2Frame)
            .setOrigin(0.5, 1)
            .setDisplaySize(r2DisplaySize, r2DisplaySize);
        } else if (r2VFrame !== undefined && hasR2VillainsSheet) {
          const displaySize = isBossTyrant ? 66 : 56;
          usesLeftFacingSheet = true;
          spr = this.add
            .sprite(spawnX, spawnY, R2_VILLAINS_SHEET_KEY, r2VFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(displaySize, displaySize)
            .setFlipX(true);
        } else if (isR1Hero && this.textures.exists(`sprite-${u.id}-walk-0`)) {
          const fallbackSize = u.id === 'hero_h06' ? 46 : 48;
          spr = this.add
            .sprite(spawnX, spawnY, `sprite-${u.id}-walk-0`)
            .setOrigin(0.5, 1)
            .setDisplaySize(fallbackSize, fallbackSize);
          if (this.anims.exists(`${u.id}-walk`)) {
            spr.play(`${u.id}-walk`);
            hasLegacyWalkAnim = true;
          }
        } else if (isWolv) {
          spr = this.add
            .sprite(spawnX, groundY, 'wolverine-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(50, 50);
          spr.play('wolv-run');
          hasLegacyWalkAnim = true;
        } else {
          const soldierRole: StaffVarietyRole =
            this.liveDefenders.length % 2 === 0 ? 'soldier_man' : 'soldier_woman';
          const soldierVisual = resolveStaffSpriteVisual(this.textures, soldierRole);
          if (soldierVisual.isVarietySheet) {
            spr = this.add
              .sprite(spawnX, groundY, soldierVisual.textureKey, soldierVisual.frame)
              .setOrigin(0.5, 1)
              .setDisplaySize(
                VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE,
                VISUAL_SCALE_CONSTANTS.AMBIENT_STAFF_SIZE
              );
            defIdleTextureKey = soldierVisual.textureKey;
            defIdleFrame = soldierVisual.frame;
            const varietyWalkKey = getStaffVarietyWalkAnimKey(soldierRole);
            if (this.anims.exists(varietyWalkKey)) {
              defWalkAnimKey = varietyWalkKey;
              spr.play(varietyWalkKey);
              hasLegacyWalkAnim = true;
            }
          } else {
            const hasGuardSheet = this.textures.exists('staff-guard-sheet');
            spr = this.add
              .sprite(
                spawnX,
                groundY,
                hasGuardSheet ? 'staff-guard-sheet' : 'staff-guard-0',
                0
              )
              .setOrigin(0.5, 1)
              .setDisplaySize(46, 46);
            defIdleTextureKey = hasGuardSheet ? 'staff-guard-sheet' : 'staff-guard-0';
            defIdleFrame = 0;
            if (hasGuardSheet) {
              defWalkAnimKey = 'staff-guard-ai-walk';
              defFireAnimKey = 'staff-guard-ai-fire';
              defHitAnimKey = 'staff-guard-ai-hit';
              spr.play('staff-guard-ai-walk');
              hasLegacyWalkAnim = true;
            } else if (this.anims.exists('staff-guard-walk')) {
              defWalkAnimKey = 'staff-guard-walk';
              spr.play('staff-guard-walk');
              hasLegacyWalkAnim = true;
            }
          }
        }
        this.surfaceBattleLayer.add([shadow, spr]);
      }
      this.applyFactionOutlineGlow(spr, 'ally', false);

      const isMeleeR1 =
        isR1Hero &&
        (r1Frame === 0 ||
          r1Frame === 3 ||
          r1Frame === 4 ||
          u.id === 'hero_h06' ||
          u.id === 'hero_h08' ||
          u.id === 'villain_v08' ||
          u.id === 'villain_v09');
      const pHeroTech = this.playerHeroTechStats;
      const heroEq = getEquippedModifiers(this.equipmentState, 'hero');
      const baseMoveSpeed =
        vehicleSpec !== undefined
          ? vehicleSpec.speedPx
          : isWolv
            ? 68
            : u.speed === 'superfast'
              ? 76
              : u.speed === 'fast'
                ? 66
                : 54;
      const moveSpeed = Math.max(
        24,
        Math.round(baseMoveSpeed * (1 + pHeroTech.moveSpeedPct) * Math.max(0.55, 1 + heroEq.moveSpeedPct))
      );
      const heroHpMult = Math.max(
        0.55,
        Math.min(MAX_TOTAL_HP_MULT, 1 + pHeroTech.maxHpPct + heroEq.hpPct)
      );
      const scaledMaxHp = Math.max(20, Math.round(u.maxHp * heroHpMult));
      const scaledHp = Math.min(scaledMaxHp, Math.max(1, Math.round(u.hp * heroHpMult)));
      const defShield = Math.round(scaledMaxHp * pHeroTech.shieldPct);
      const isMeleeUnit = isCustomHero
        ? Boolean(customRole?.isMelee)
        : vehicleSpec !== undefined
          ? false
          : isWolv || isMeleeR1;
      const gunBonusMult = isMeleeUnit ? pHeroTech.gunAtkPct * 0.35 : pHeroTech.gunAtkPct;
      const liveBond = this.getBondBonuses(activeDefs.map((d) => d.id));
      const defAtkMult = Math.max(
        0.55,
        Math.min(
          MAX_TOTAL_ATK_MULT,
          1 + pHeroTech.atkPct + gunBonusMult + heroEq.atkPct + liveBond.atkPct
        )
      );

      const defWeaknessTypes: BossWeaknessType[] = [];
      const mappedElem = u.element ? mapElementToWeakness(u.element) : null;
      if (mappedElem) defWeaknessTypes.push(mappedElem);
      if (vehicleSpec?.vehicleKind === 'tank' || vehicleSpec?.vehicleKind === 'submarine_train') {
        if (!defWeaknessTypes.includes('artillery')) defWeaknessTypes.push('artillery');
      } else if (!isMeleeUnit && !defWeaknessTypes.includes('firearms')) {
        defWeaknessTypes.push('firearms');
      }

      this.liveDefenders.push({
        sprite: spr,
        shadow,
        id: u.id,
        name: vehicleSpec !== undefined ? `${vehicleSpec.vehicleName}(${u.name})` : isWolv ? '鋼爪俠' : u.name,
        isWolverine: isWolv,
        isR1Hero: isR1Hero || isCustomHero,
        heroActionSpec: resolvedHeroActionSpec,
        idleTextureKey: defIdleTextureKey,
        idleFrame: defIdleFrame,
        walkAnimKey: defWalkAnimKey,
        fireAnimKey: defFireAnimKey,
        hitAnimKey: defHitAnimKey,
        attackCount: 0,
        flying: vehicleSpec !== undefined ? vehicleSpec.flying : u.flying,
        isMelee: isMeleeUnit,
        hp: scaledHp,
        maxHp: scaledMaxHp,
        shield: defShield,
        maxShield: defShield,
        atk: Math.max(4, Math.round(u.atk * defAtkMult) + pHeroTech.atkFlat),
        def: Math.max(
          1,
          Math.round(
            (u.def + pHeroTech.defFlat + liveBond.defFlat) * Math.max(0.55, 1 + heroEq.defPct)
          )
        ),
        speed: moveSpeed,
        attackCooldownMs: 400 + idx * 200,
        motion: createProceduralMotionState(spr, shadow, {
          isGiant: false,
          isFlying: vehicleSpec !== undefined ? vehicleSpec.flying : u.flying,
          isVehicle: vehicleSpec !== undefined && !vehicleSpec.flying,
          hasWalkFrames: Boolean(resolvedHeroActionSpec || hasLegacyWalkAnim),
          hasActionFrames: Boolean(resolvedHeroActionSpec || defFireAnimKey),
          weightClass:
            vehicleSpec !== undefined
              ? 'light'
              : isWolv || isR1Hero || isCustomHero
                ? 'hero'
                : 'light',
          locomotionMode:
            vehicleSpec !== undefined
              ? vehicleSpec.flying
                ? 'air_vehicle'
                : 'ground_vehicle'
              : 'biped',
          trailColor: vehicleSpec?.accentColor,
          phaseOffset: idx * 1.23,
          heightOffsetY: vehicleMetrics !== undefined ? vehicleMetrics.heightOffsetY : 26,
          defaultFacesLeft: usesLeftFacingSheet,
          baseTint: customColor?.hex ?? vehicleEvilTint,
        }),
        energy: 45,
        fusedHidden: false,
        vehicleSpec,
        vehicleLabel,
        customColorHex: customColor?.hex,
        customSpecialId: isCustomHero && this.customHero ? this.customHero.specialId : undefined,
        customSpecialCooldownMs: isCustomHero ? 2000 : undefined,
        shieldHp: 0,
        burnMs: 0,
        burnDps: 0,
        burnTickAccumMs: 0,
        slowMs: 0,
        slowPct: 0,
        freezeMs: 0,
        weaknessTypes: defWeaknessTypes,
      });
    });

    // 高空特攝支援戰機進場（須格納庫完工運作中先可出動；優先用 support-jet-art 729x222 保持原比例，缺圖 fallback hero-jet-sheet）
    const hasSupportJetArt = this.textures.exists('support-jet-art');
    const hasHeroJetSheet = this.textures.exists('hero-jet-sheet');
    const canLaunchSupportJet = this.isHangarOperational() || this.qaBypassDeployGatesOnce;
    this.qaBypassDeployGatesOnce = false;
    const jetRequested = canLaunchSupportJet && Boolean(selection?.includeSupportJet);
    this.lastJetSelected = jetRequested;
    if (
      !this.liveJet &&
      jetRequested &&
      (hasSupportJetArt || hasHeroJetSheet || this.textures.exists('hero-jet'))
    ) {
      let jetSpr: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
      if (hasSupportJetArt) {
        const artJet = this.add
          .image(ox + 2 * tw, this.mapOriginY + 86, 'support-jet-art')
          .setOrigin(0.5, 0.5);
        const natW = Math.max(1, artJet.width);
        const natH = Math.max(1, artJet.height);
        const fitScale = Math.min(
          VISUAL_SCALE_CONSTANTS.SUPPORT_JET_ART_W / natW,
          VISUAL_SCALE_CONSTANTS.SUPPORT_JET_ART_H / natH
        );
        artJet.setScale(fitScale, fitScale);
        jetSpr = artJet;
      } else if (hasHeroJetSheet) {
        const animJet = this.add
          .sprite(ox + 2 * tw, this.mapOriginY + 86, 'hero-jet-sheet', 0)
          .setOrigin(0.5, 0.5)
          .setDisplaySize(
            VISUAL_SCALE_CONSTANTS.SUPPORT_JET_W,
            VISUAL_SCALE_CONSTANTS.SUPPORT_JET_H
          );
        animJet.play('hero-jet-ai-fly');
        jetSpr = animJet;
      } else {
        jetSpr = this.add
          .image(ox + 2 * tw, this.mapOriginY + 86, 'hero-jet')
          .setOrigin(0.5, 0.5)
          .setScale(VISUAL_SCALE_CONSTANTS.SUPPORT_JET_FALLBACK_SCALE);
      }
      this.applyFactionOutlineGlow(jetSpr, 'ally', false);
      this.surfaceBattleLayer.add(jetSpr);
      this.liveJet = {
        sprite: jetSpr,
        dir: 1,
        fireCooldownMs: 650,
        divingMs: 0,
      };
    }

    // 我方巨大機器人須格納庫完工運作中（或 QA 繞過）先可由發射井出擊
    const hangarRoom = this.roomSystem.rooms.find(
      (r) => r.type === 'hangar' && r.status === 'operational' && r.hp > 0
    );
    const deployedGiants = this.giantWeaponSystem.getDeployedCombatants();
    const standaloneGiants = GIANT_HERO_UNITS.filter((g) => g.id !== 'giant_g03');
    const selectedGiantDefs = !allowGiantDeployment
      ? []
      : selection
        ? selection.giantIds
            .map((gid) => GIANT_HERO_UNITS.find((g) => g.id === gid))
            .filter((g): g is (typeof GIANT_HERO_UNITS)[number] => g !== undefined)
        : [
            standaloneGiants.length > 0
              ? standaloneGiants[this.wavesCleared % standaloneGiants.length]!
              : GIANT_HERO_UNITS[0]!,
          ];
    const shouldSpawnPrimaryGiant = allowGiantDeployment && selectedGiantDefs.length > 0;
    const giantHeroDef = selectedGiantDefs[0];
    const giantHeroFrame = giantHeroDef ? getGiantRobotSheetFrame(giantHeroDef.id) : undefined;
    const hasGiantRobotsSheet =
      giantHeroFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY);
    const giantWalkSpec = giantHeroDef ? getGiantWalkAnimSpec(giantHeroDef.id) : undefined;
    const hasGiantWalkSheet = Boolean(
      giantWalkSpec && this.textures.exists(giantWalkSpec.sheetKey)
    );
    const giantActionSpec = giantHeroDef ? getGiantActionAnimSpec(giantHeroDef.id) : undefined;
    const hasGiantActionSheet = Boolean(
      giantActionSpec && this.textures.exists(giantActionSpec.sheetKey)
    );
    const hasGiantArt = hasGiantWalkSheet || hasGiantActionSheet || hasGiantRobotsSheet;
    const giantIdleTex = hasGiantWalkSheet
      ? giantWalkSpec!.sheetKey
      : hasGiantActionSheet
        ? giantActionSpec!.sheetKey
        : hasGiantRobotsSheet
          ? GIANT_ROBOTS_SHEET_KEY
          : undefined;
    const giantIdleFrame = hasGiantWalkSheet
      ? 0
      : hasGiantActionSheet
        ? giantActionSpec!.idleFrame
        : hasGiantRobotsSheet
          ? giantHeroFrame
          : undefined;
    const hasHeroMechSheet = this.textures.exists('hero-mech-sheet');
    if (
      shouldSpawnPrimaryGiant &&
      (hasGiantArt ||
        ((hangarRoom || deployedGiants.length > 0) &&
          (hasHeroMechSheet || this.textures.exists('hero-mech-0'))))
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
        .setScale(hasGiantArt ? 3.1 : 2.6)
        .setAlpha(0);
      let mechSpr: Phaser.GameObjects.Sprite;
      if (hasGiantArt && giantIdleTex !== undefined) {
        mechSpr = this.add
          .sprite(launchX, startY, giantIdleTex, giantIdleFrame)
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
      this.applyFactionOutlineGlow(mechSpr, 'ally', true);
      this.surfaceBattleLayer.add([mechShadow, mechSpr]);

      const pHeroTech = this.playerHeroTechStats;
      const giantEq = getEquippedModifiers(this.equipmentState, 'giant');
      const giantStat = deployedGiants[0];
      const baseMaxHp = Math.max(giantHeroDef?.maxHp ?? 320, giantStat?.maxHp ?? 0);
      const baseAtk = Math.max(giantHeroDef?.atk ?? 72, giantStat?.atk ?? 0);
      const loadout = getGiantMechLoadout(this.giantMechLoadout);
      const giantHpMult = Math.max(
        0.55,
        Math.min(MAX_TOTAL_HP_MULT, 1 + (loadout.hpMultiplier - 1) + pHeroTech.maxHpPct + giantEq.hpPct)
      );
      const giantAtkMult = Math.max(
        0.55,
        Math.min(
          MAX_TOTAL_ATK_MULT,
          1 + (loadout.atkMultiplier - 1) + pHeroTech.atkPct + pHeroTech.turretDamagePct * 0.3 + giantEq.atkPct
        )
      );
      const giantMaxHp = Math.max(60, Math.round(baseMaxHp * giantHpMult));
      const giantShield = Math.round(giantMaxHp * pHeroTech.shieldPct);
      const giantAtk = Math.max(12, Math.round(baseAtk * giantAtkMult) + pHeroTech.atkFlat);
      const isSentai = giantHeroDef?.id === 'giant_g03';
      const isMeleeBias = loadout.attackMode === 'melee_cleave';
      const baseDisplayW = hasGiantArt ? 152 : hasHeroMechSheet ? 120 : 112;
      const baseDisplayH = hasGiantArt ? 152 : hasHeroMechSheet ? 130 : 112;
      const giantWalkAnimKey =
        hasGiantWalkSheet &&
        giantWalkSpec &&
        this.anims.exists(giantWalkSpec.animKey)
          ? giantWalkSpec.animKey
          : undefined;
      const mechObj = {
        sprite: mechSpr,
        shadow: mechShadow,
        id: giantHeroDef?.id ?? 'hero_mech',
        name: giantHeroDef?.name ?? '巨大守護機',
        specialName: giantHeroDef?.specialName ?? '高能粒子砲',
        isGiantSheet: hasGiantArt,
        idleTextureKey: giantIdleTex,
        idleFrame: giantIdleFrame,
        walkAnimKey: giantWalkAnimKey,
        actionSpec: hasGiantActionSheet ? giantActionSpec : undefined,
        isSentai,
        isMeleeBias,
        launching: true,
        hp: giantMaxHp,
        maxHp: giantMaxHp,
        baseMaxHp,
        shield: giantShield,
        maxShield: giantShield,
        atk: giantAtk,
        baseAtk,
        fireCooldownMs: Math.round(loadout.fireCooldownMs * Math.max(0.5, 1 + giantEq.cooldownPct)),
        attackCount: 0,
        motion: createProceduralMotionState(mechSpr, mechShadow, {
          isGiant: true,
          isFlying: loadout.flying,
          hasWalkFrames: giantWalkAnimKey !== undefined,
          hasActionFrames: hasGiantActionSheet,
          weightClass: 'giant',
          phaseOffset: 0.35,
          heightOffsetY: hasGiantArt ? 80 : 64,
        }),
        loadoutId: loadout.id,
        speedPx: Math.max(14, Math.round(loadout.speedPx * Math.max(0.5, 1 + giantEq.moveSpeedPct))),
        rangePx: Math.max(
          90,
          Math.round(loadout.rangePx * Math.max(0.6, 1 + giantEq.rangePct))
        ),
        stopDistPx: loadout.stopDistPx,
        flying: loadout.flying,
        hoverOffsetY: loadout.hoverOffsetY,
        baseDisplayW,
        baseDisplayH,
        thrusterAccumMs: 0,
        isFusedSentai: false,
        burnMs: 0,
        burnDps: 0,
        burnTickAccumMs: 0,
        slowMs: 0,
        slowPct: 0,
        freezeMs: 0,
      };
      this.liveHeroMech = mechObj;
      if (giantHeroDef) {
        this.activeBattleGiants.set(giantHeroDef.id, {
          name: giantHeroDef.name,
          hp: giantMaxHp,
          maxHp: giantMaxHp,
          destroyed: false,
        });
      }
      this.applyMechLoadoutVisual(mechObj, loadout);
      this.recordAchievementProgress('giant_deploy', 1, 'add');
      this.playHangarLaunchPresentation(launchX, groundY, mechSpr);
      this.spawnHangarLaunchSteam(launchX, groundY, 5);
      this.time.delayedCall(380, () => {
        if (this.liveBattleActive && mechSpr.active) {
          this.spawnHangarLaunchSteam(launchX, groundY, 3);
        }
      });
      this.tweens.add({
        targets: mechSpr,
        y: groundY - loadout.hoverOffsetY,
        duration: 950,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          mechObj.launching = false;
          mechShadow.setAlpha(1);
          this.spawnHangarLaunchSteam(launchX, groundY, 4);
          this.spawnHangarLandingDustRing(launchX, groundY);
          this.triggerSubtleShake('light');
          if (mechObj.isSentai && this.liveBattleActive && mechSpr.active) {
            this.triggerSentaiCombineEffect(mechSpr.x, groundY - 76);
          }
        },
      });
    }

    // 若玩家喺編成面板勾選多於 1 部巨機，將其餘已選巨機一併派上場參戰！
    if (selection && selectedGiantDefs.length > 1) {
      const pHeroTechExtra = this.playerHeroTechStats;
      for (let gi = 1; gi < selectedGiantDefs.length; gi += 1) {
        const extraDef = selectedGiantDefs[gi]!;
        const extraFrame = getGiantRobotSheetFrame(extraDef.id);
        const extraWalkSpec = getGiantWalkAnimSpec(extraDef.id);
        const hasExtraWalk = Boolean(extraWalkSpec && this.textures.exists(extraWalkSpec.sheetKey));
        const hasExtraSheet =
          extraFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY);
        const extraX = entranceX - 24 - gi * 54;
        const extraShadow = this.add
          .image(extraX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(2.8);
        let extraSpr: Phaser.GameObjects.Sprite;
        if (hasExtraWalk && extraWalkSpec) {
          extraSpr = this.add
            .sprite(extraX, groundY, extraWalkSpec.sheetKey, 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(138, 138);
          if (this.anims.exists(extraWalkSpec.animKey)) {
            extraSpr.play(extraWalkSpec.animKey);
          }
        } else if (hasExtraSheet && extraFrame !== undefined) {
          extraSpr = this.add
            .sprite(extraX, groundY, GIANT_ROBOTS_SHEET_KEY, extraFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(138, 138);
        } else if (hasHeroMechSheet) {
          extraSpr = this.add
            .sprite(extraX, groundY, 'hero-mech-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(116, 124);
          extraSpr.play('hero-mech-ai-walk');
        } else {
          extraSpr = this.add
            .sprite(extraX, groundY, 'hero-mech-0')
            .setOrigin(0.5, 1)
            .setScale(2.1);
          extraSpr.play('hero-mech-walk');
        }
        this.applyFactionOutlineGlow(extraSpr, 'ally', true);
        this.surfaceBattleLayer.add([extraShadow, extraSpr]);

        const extraMaxHp = Math.round(
          extraDef.maxHp * Math.min(MAX_TOTAL_HP_MULT, 1 + pHeroTechExtra.maxHpPct)
        );
        const extraShield = Math.round(extraMaxHp * pHeroTechExtra.shieldPct);
        const extraAtk =
          Math.round(extraDef.atk * Math.min(MAX_TOTAL_ATK_MULT, 1 + pHeroTechExtra.atkPct)) +
          pHeroTechExtra.atkFlat;
        const mappedElem = mapElementToWeakness(extraDef.element);
        this.liveDefenders.push({
          sprite: extraSpr,
          shadow: extraShadow,
          id: extraDef.id,
          name: extraDef.name,
          isWolverine: false,
          isR1Hero: true,
          flying: extraDef.flying,
          isMelee: extraDef.id === 'giant_g02' || extraDef.id === 'giant_g03',
          hp: extraMaxHp,
          maxHp: extraMaxHp,
          shield: extraShield,
          maxShield: extraShield,
          atk: extraAtk,
          def: extraDef.def + pHeroTechExtra.defFlat,
          speed: Math.round((extraDef.flying ? 48 : 34) * (1 + pHeroTechExtra.moveSpeedPct)),
          attackCooldownMs: 650 + gi * 180,
          motion: createProceduralMotionState(extraSpr, extraShadow, {
            isGiant: true,
            isFlying: extraDef.flying,
            hasWalkFrames: hasExtraWalk,
            weightClass: 'giant',
            phaseOffset: 0.9 + gi * 0.7,
            heightOffsetY: 74,
          }),
          energy: 50,
          fusedHidden: false,
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
          weaknessTypes: mappedElem ? [mappedElem, 'artillery'] : ['artillery'],
        });
        this.activeBattleGiants.set(extraDef.id, {
          name: extraDef.name,
          hp: extraMaxHp,
          maxHp: extraMaxHp,
          destroyed: false,
        });
      }
    }
  }

  /**
   * 擊退地面敵襲後的戰後反攻引導：
   * 絕不自動或強制反攻；若資源未達標則明確引導玩家防守休整並提示補強項目，
   * 若四項全達標則通知玩家可隨時由「戰略」分頁手動發動反攻。
   */
  private scheduleCounterattackIfEligible(): void {
    if (this.economySystem.state.bankrupt || this.enemyAISystem.state.missionCleared) return;

    if (this.counterattackTimer) {
      this.counterattackTimer.remove(false);
      this.counterattackTimer = null;
    }

    this.counterattackTimer = this.time.delayedCall(1200, () => {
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
      const raidReadiness = this.evaluateCounterattackReadiness('counterattack');
      if (!raidReadiness.ready) {
        const missing = raidReadiness.missingLabels.join('、');
        this.lastMessage = `🛡 守住來襲！反攻就緒度 ${raidReadiness.readinessPct}%（尚缺：${missing}），建議先防守休整：${raidReadiness.primaryRecoveryHint}。`;
        this.game.events.emit('cutscene:show', {
          header: `🛡 防守休整建議 // 反攻就緒度 ${raidReadiness.readinessPct}%`,
          lines: [
            `剛才成功守住敵襲，但反攻戰備尚缺【${missing}】，暫時不宜貿然反攻！`,
            `補強建議：${raidReadiness.primaryRecoveryHint}（可於「戰略」檢視逐項就緒清單）。`,
          ],
          durationMs: 3600,
          speakerSide: 'ally',
        });
        this.emitHudState();
        return;
      }

      this.game.events.emit('cutscene:show', {
        header: '⚔ 反攻就緒 100% // 隨時可發動突襲',
        lines: [
          '資金、彈藥、部隊狀態與設施完好度四項全達標！可隨時於「戰略」分頁發動【突襲敵基】或【總攻斬首】。',
        ],
        durationMs: 3000,
        speakerSide: 'ally',
      });
    });
  }


  /**
   * 依五合一載具 PNG 內容實際高度（car 97 / heli 163 / jet 112 / train 71 / tank 138，原圖 384×192）
   * 統一視覺重量並維持原圖長寬比不壓扁，同步對應標籤偏移高度與地面陰影比例。
   */
  private getSentaiVehicleVisualMetrics(kind: SentaiVehicleSpec['vehicleKind']): {
    readonly displayWidth: number;
    readonly displayHeight: number;
    readonly labelOffsetY: number;
    readonly shadowScale: number;
    readonly heightOffsetY: number;
  } {
    // 巨機部件視覺比例（放大約 1.6x，與 152px 巨機／56px 英雄／46px 敵兵拉開明確量級差）
    switch (kind) {
      case 'tank':
        return {
          displayWidth: 176,
          displayHeight: 88,
          labelOffsetY: 82,
          shadowScale: 3.3,
          heightOffsetY: 40,
        };
      case 'car':
        return {
          displayWidth: 184,
          displayHeight: 92,
          labelOffsetY: 74,
          shadowScale: 3.45,
          heightOffsetY: 36,
        };
      case 'submarine_train':
        return {
          displayWidth: 208,
          displayHeight: 104,
          labelOffsetY: 76,
          shadowScale: 3.85,
          heightOffsetY: 38,
        };
      case 'jet':
        return {
          displayWidth: 168,
          displayHeight: 84,
          labelOffsetY: 76,
          shadowScale: 2.0,
          heightOffsetY: 36,
        };
      case 'helicopter':
        return {
          displayWidth: 152,
          displayHeight: 76,
          labelOffsetY: 78,
          shadowScale: 1.9,
          heightOffsetY: 38,
        };
    }
  }

  private getSentaiVehicleTextureKey(
    faction: FactionId,
    kind: SentaiVehicleSpec['vehicleKind']
  ): string {
    const evilArtKey = `sentai-vehicle-evil-${kind}`;
    if (faction === 'evil' && this.textures.exists(evilArtKey)) {
      return evilArtKey;
    }
    const artKey = `sentai-vehicle-${kind}`;
    if (this.textures.exists(artKey)) {
      return artKey;
    }
    return `sentai-veh-${faction}-${kind}`;
  }

  /**
   * 程序生成 16-bit 戰隊五機載具像素貼圖（保留作為半寫實圖載入失敗時嘅 fallback，零熱迴圈繪製）
   * - jet：胴體／頭部（戰機）
   * - tank：右腳裝甲（重戰車）
   * - car：右腕武裝（突擊跑車）
   * - helicopter：左腕武裝（武裝直升機）
   * - submarine_train：左腳／基座（裝甲列車／潛艦）
   */
  private ensureSentaiVehicleTextures(): void {
    const factions: readonly FactionId[] = ['justice', 'evil'];
    for (let f = 0; f < factions.length; f += 1) {
      const fac = factions[f]!;
      const vehicles = SENTAI_FUSION_CONFIG[fac].vehicles;
      for (let i = 0; i < vehicles.length; i += 1) {
        const v = vehicles[i]!;
        const key = `sentai-veh-${fac}-${v.vehicleKind}`;
        if (this.textures.exists(key)) continue;

        const g = this.make.graphics({ x: 0, y: 0 }, false);
        const mainCol = v.color;
        const accentCol = v.accentColor;
        const darkLine = PALETTE_HEX.VOID_BLACK;
        const steelCol = PALETTE_HEX.STEEL_GRAY;
        const canopyCol = PALETTE_HEX.CYBER_CYAN;
        const whiteCol = PALETTE_HEX.PURE_WHITE;

        if (v.vehicleKind === 'jet') {
          // 64x36 戰隊主力戰機（後掠翼＋機首＋雙尾翼＋座艙罩）
          g.fillStyle(darkLine, 1);
          g.fillRect(6, 14, 52, 12);
          g.fillRect(14, 6, 18, 24);
          g.fillRect(2, 8, 12, 14);
          // 主機身
          g.fillStyle(mainCol, 1);
          g.fillRect(8, 16, 46, 8);
          g.fillTriangle(52, 16, 62, 20, 52, 24);
          // 主翼與尾翼
          g.fillTriangle(16, 16, 36, 16, 20, 4);
          g.fillTriangle(16, 24, 36, 24, 20, 34);
          g.fillRect(4, 10, 10, 8);
          // 裝甲高光條＋座艙
          g.fillStyle(accentCol, 1);
          g.fillRect(16, 18, 28, 3);
          g.fillStyle(canopyCol, 1);
          g.fillRect(36, 13, 12, 5);
          g.fillStyle(whiteCol, 0.9);
          g.fillRect(40, 14, 5, 2);
          // 噴射口火焰
          g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
          g.fillRect(2, 17, 5, 6);
          g.generateTexture(key, 64, 36);
        } else if (v.vehicleKind === 'tank') {
          // 64x38 重裝履帶戰車（厚裝甲底盤＋旋轉砲塔＋主砲管）
          g.fillStyle(darkLine, 1);
          g.fillRect(4, 22, 52, 14);
          g.fillRect(10, 12, 34, 12);
          g.fillRect(16, 4, 24, 10);
          // 履帶與負重輪
          g.fillStyle(steelCol, 1);
          g.fillRect(6, 24, 48, 10);
          g.fillStyle(darkLine, 1);
          for (let w = 0; w < 5; w += 1) {
            g.fillCircle(12 + w * 9, 29, 3);
          }
          // 車體與砲塔
          g.fillStyle(mainCol, 1);
          g.fillRect(12, 14, 30, 10);
          g.fillRect(18, 6, 20, 8);
          // 主砲管
          g.fillStyle(steelCol, 1);
          g.fillRect(38, 8, 24, 4);
          g.fillStyle(accentCol, 1);
          g.fillRect(58, 7, 4, 6);
          g.fillRect(14, 16, 24, 3);
          g.fillStyle(whiteCol, 0.85);
          g.fillRect(20, 7, 8, 2);
          g.generateTexture(key, 64, 38);
        } else if (v.vehicleKind === 'car') {
          // 60x30 疾風突擊跑車（流線車體＋尾翼＋警燈／武裝艙）
          g.fillStyle(darkLine, 1);
          g.fillRect(4, 12, 52, 12);
          g.fillRect(14, 5, 24, 9);
          // 車身與前保桿
          g.fillStyle(mainCol, 1);
          g.fillRect(6, 14, 46, 8);
          g.fillTriangle(50, 14, 58, 20, 50, 22);
          g.fillRect(16, 7, 20, 7);
          // 尾翼
          g.fillStyle(accentCol, 1);
          g.fillRect(4, 8, 8, 3);
          g.fillRect(6, 10, 3, 4);
          g.fillRect(12, 17, 36, 2);
          // 擋風玻璃
          g.fillStyle(canopyCol, 1);
          g.fillRect(26, 8, 9, 5);
          g.fillStyle(whiteCol, 0.9);
          g.fillRect(28, 9, 4, 2);
          // 前後輪胎
          g.fillStyle(darkLine, 1);
          g.fillCircle(16, 23, 6);
          g.fillCircle(44, 23, 6);
          g.fillStyle(steelCol, 1);
          g.fillCircle(16, 23, 3);
          g.fillCircle(44, 23, 3);
          g.generateTexture(key, 60, 30);
        } else if (v.vehicleKind === 'helicopter') {
          // 64x40 武裝直升機（頂部旋翼＋機艙＋尾梁＋飛彈莢艙）
          // 旋翼與主軸
          g.fillStyle(steelCol, 1);
          g.fillRect(12, 3, 42, 3);
          g.fillStyle(whiteCol, 0.9);
          g.fillRect(18, 3, 30, 1);
          g.fillStyle(darkLine, 1);
          g.fillRect(31, 6, 4, 6);
          // 尾梁與尾翼
          g.fillStyle(darkLine, 1);
          g.fillRect(4, 16, 24, 8);
          g.fillRect(22, 11, 34, 17);
          g.fillStyle(mainCol, 1);
          g.fillRect(6, 18, 20, 4);
          g.fillRect(4, 11, 5, 10);
          g.fillRect(24, 13, 30, 13);
          // 氣泡座艙與武器掛架
          g.fillStyle(canopyCol, 1);
          g.fillRect(38, 14, 14, 8);
          g.fillStyle(whiteCol, 0.9);
          g.fillRect(42, 15, 6, 2);
          g.fillStyle(accentCol, 1);
          g.fillRect(26, 23, 18, 5);
          // 起落滑橇
          g.fillStyle(steelCol, 1);
          g.fillRect(24, 33, 28, 3);
          g.fillRect(29, 28, 3, 5);
          g.fillRect(44, 28, 3, 5);
          g.generateTexture(key, 64, 40);
        } else {
          // 68x34 裝甲列車／深淵潛艦（重裝基座車體＋指揮塔＋前部撞角／鑽頭）
          g.fillStyle(darkLine, 1);
          g.fillRect(4, 12, 54, 18);
          g.fillRect(22, 4, 20, 10);
          // 主裝甲車體
          g.fillStyle(mainCol, 1);
          g.fillRect(6, 14, 50, 13);
          g.fillRect(24, 6, 16, 8);
          // 前部破甲撞角／推進鼻錐
          g.fillStyle(accentCol, 1);
          g.fillTriangle(56, 14, 67, 22, 56, 27);
          g.fillRect(8, 18, 44, 3);
          // 觀測窗
          g.fillStyle(canopyCol, 1);
          g.fillRect(28, 8, 9, 4);
          g.fillRect(14, 15, 6, 3);
          g.fillRect(24, 15, 6, 3);
          g.fillRect(34, 15, 6, 3);
          // 重型底盤輪組／穩定翼
          g.fillStyle(steelCol, 1);
          g.fillRect(8, 27, 48, 4);
          g.fillStyle(darkLine, 1);
          for (let b = 0; b < 4; b += 1) {
            g.fillCircle(14 + b * 12, 29, 3);
          }
          g.generateTexture(key, 68, 34);
        }

        g.destroy();
      }
    }
  }

  /**
   * 五色戰隊合體機・王 合體完成閃光＋橫幅演出（全程使用物件池與共用 Graphics，零額外配置）
   */
  private triggerSentaiCombineEffect(x: number, y: number): void {
    const spec = SENTAI_FUSION_CONFIG[this.faction];
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    for (let idx = 0; idx < spec.auraColors.length; idx += 1) {
      const color = spec.auraColors[idx]!;
      const fx = this.acquirePooledFx(
        hasCombatSheet ? 'fx-combat-sheet' : 'fx-spark',
        hasCombatSheet ? FX_COMBAT_FRAME.SPARK_BURST : undefined
      );
      if (!fx) continue;
      const angle = (Math.PI * 2 * idx) / spec.auraColors.length;
      fx.setPosition(x, y).setDepth(9585).setTint(color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.2);
      fx.setScale(hasCombatSheet ? 0.34 : 1.6);
      this.tweens.add({
        targets: fx,
        alpha: 0.95,
        duration: 65,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!fx.active) return;
          this.tweens.add({
            targets: fx,
            alpha: 0,
            delay: 90,
            duration: 265,
            ease: 'Cubic.easeOut',
          });
        },
      });
      this.tweens.add({
        targets: fx,
        x: x + Math.cos(angle) * 86,
        y: y + Math.sin(angle) * 64,
        scaleX: hasCombatSheet ? 0.48 : 2.1,
        scaleY: hasCombatSheet ? 0.48 : 2.1,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => this.releasePooledFx(fx),
      });
    }

    const g = this.comboFxGraphics;
    g.clear();
    g.lineStyle(5, PALETTE_HEX.GOLD_BRIGHT, 0.95);
    g.strokeCircle(x, y, 56);
    g.lineStyle(3, PALETTE_HEX.PURE_WHITE, 0.95);
    g.strokeCircle(x, y, 36);
    for (let i = 0; i < spec.auraColors.length; i += 1) {
      const col = spec.auraColors[i]!;
      g.fillStyle(col, 0.45);
      g.fillRect(x - 120, y - 42 + i * 20, 240, 8);
    }
    this.time.delayedCall(320, () => {
      if (this.scene.isActive()) g.clear();
    });

    // 觸發全屏閃光＋全屏合體完成橫幅（螢幕空間，不影響玩法數值與冷卻）
    const vw = this.scale.width;
    const vh = this.scale.height;
    const screenFlash = this.add
      .rectangle(0, 0, vw, vh, PALETTE_HEX.PURE_WHITE, this.visualEffectsEnabled ? 0.72 : 0.3)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(9650);
    this.tweens.add({
      targets: screenFlash,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (screenFlash.active) screenFlash.destroy();
      },
    });

    const bannerY = Math.round(vh * 0.3);
    const bannerContainer = this.add
      .container(vw * 0.5, bannerY)
      .setScrollFactor(0)
      .setDepth(9655)
      .setScale(1, 0.12);
    const bannerBg = this.add
      .rectangle(0, 0, vw, 68, PALETTE_HEX.VOID_BLACK, 0.86)
      .setOrigin(0.5, 0.5);
    const bannerTopBar = this.add
      .rectangle(0, -32, vw, 4, PALETTE_HEX.GOLD_BRIGHT, 0.96)
      .setOrigin(0.5, 0.5);
    const bannerBottomBar = this.add
      .rectangle(0, 32, vw, 4, spec.auraColors[0], 0.96)
      .setOrigin(0.5, 0.5);
    const bannerTitle = this.add
      .text(0, -10, `★ 五機合體完成！${spec.mechName} 降臨 ★`, {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);
    const bannerSub = this.add
      .text(0, 16, `${spec.teamName} // 必殺：${spec.finisherName}`, {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '12px',
        color: PALETTE.PURE_WHITE,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);
    bannerContainer.add([bannerBg, bannerTopBar, bannerBottomBar, bannerTitle, bannerSub]);

    this.tweens.add({
      targets: bannerContainer,
      scaleY: 1,
      duration: 150,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!bannerContainer.active) return;
        this.tweens.add({
          targets: bannerContainer,
          alpha: 0,
          scaleY: 0.7,
          delay: 760,
          duration: 340,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (bannerContainer.active) bannerContainer.destroy();
          },
        });
      },
    });

    audioSystem.playSfx('combine');
    this.battleParticlePool.spawnSpecialBurst(
      x,
      y,
      PALETTE_HEX.GOLD_BRIGHT,
      PALETTE_HEX.CRIMSON_RED,
      true
    );
    if (this.liveHeroMech) {
      this.liveHeroMech.motion.pulseScale = 0.16;
    }
    this.recordAchievementProgress('combine_mech', 1, 'add');
    this.triggerSubtleShake('heavy');
    this.triggerSpecialCloseup(
      x,
      y,
      spec.mechName,
      '五機合體！',
      PALETTE_HEX.GOLD_BRIGHT,
      1350
    );
    this.game.events.emit('cutscene:show', `★ 五機合體！${spec.mechName} 完成對接出擊！`);
  }

  /**
   * 預配置固定容量戰鬥物件池（粒子特效、彈幕、焦痕、鐳射光束，熱迴圈全程零配置）
   */
  private initFxImagePool(): void {
    this.fxImagePool = [];
    this.projectilePool = [];
    this.scorchPool = [];
    this.scorchRingIdx = 0;
    this.activeExplosionCount = 0;
    this.activeBeams = [];

    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    const defaultFxTex = hasCombatSheet ? 'fx-combat-sheet' : 'fx-spark';
    const defaultFxFrame = hasCombatSheet ? FX_COMBAT_FRAME.SPARK_BURST : undefined;
    for (let i = 0; i < MAX_POOLED_FX; i += 1) {
      const img = this.add
        .image(-9999, -9999, defaultFxTex, defaultFxFrame)
        .setDepth(9575)
        .setVisible(false)
        .setActive(false);
      this.fxImagePool.push(img);
    }

    const defaultProjTex = hasCombatSheet ? 'fx-combat-sheet' : 'fx-energy-orb';
    const defaultProjFrame = hasCombatSheet ? FX_COMBAT_FRAME.ENERGY_ORB : undefined;
    for (let i = 0; i < MAX_LIVE_PROJECTILES; i += 1) {
      const proj = this.add
        .image(-9999, -9999, defaultProjTex, defaultProjFrame)
        .setDepth(9505)
        .setVisible(false)
        .setActive(false);
      this.projectilePool.push(proj);
    }

    const scorchTex = hasCombatSheet ? 'fx-combat-sheet' : 'fx-scorch';
    const scorchFrame = hasCombatSheet ? FX_COMBAT_FRAME.SCORCH_DECAL : undefined;
    for (let i = 0; i < MAX_SCORCH_DECALS; i += 1) {
      const sc = this.add
        .image(-9999, -9999, scorchTex, scorchFrame)
        .setDepth(3400)
        .setVisible(false)
        .setActive(false);
      this.scorchPool.push(sc);
    }

    for (let i = 0; i < MAX_ACTIVE_LASERS; i += 1) {
      this.activeBeams.push({
        active: false,
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 0,
        color: PALETTE_HEX.CYBER_CYAN,
        width: 3,
        lifeMs: 0,
        maxLifeMs: 180,
      });
    }

    this.activeLightningArcs = [];
    for (let i = 0; i < MAX_ACTIVE_LIGHTNING_ARCS; i += 1) {
      this.activeLightningArcs.push({
        active: false,
        x1: 0,
        y1: 0,
        q1x: 0,
        q1y: 0,
        mx: 0,
        my: 0,
        q2x: 0,
        q2y: 0,
        x2: 0,
        y2: 0,
        color: PALETTE_HEX.GOLD_BRIGHT,
        lifeMs: 0,
        maxLifeMs: 210,
      });
    }
  }

  private resetPairComboCooldowns(): void {
    if (this.pairComboCooldownArr.length !== HERO_PAIR_COMBOS.length) {
      this.pairComboCooldownArr = HERO_PAIR_COMBOS.map(() => 0);
      return;
    }
    for (let i = 0; i < this.pairComboCooldownArr.length; i += 1) {
      this.pairComboCooldownArr[i] = 0;
    }
  }

  private clearActiveBeams(): void {
    for (let i = 0; i < this.activeBeams.length; i += 1) {
      this.activeBeams[i]!.active = false;
    }
    for (let i = 0; i < this.activeLightningArcs.length; i += 1) {
      this.activeLightningArcs[i]!.active = false;
    }
    if (this.battleLaserGraphics) this.battleLaserGraphics.clear();
  }

  private updateActiveLaserBeams(delta: number): void {
    if (!this.battleLaserGraphics) return;
    let anyActive = false;
    for (let i = 0; i < this.activeBeams.length; i += 1) {
      const b = this.activeBeams[i]!;
      if (!b.active) continue;
      b.lifeMs -= delta;
      if (b.lifeMs <= 0) {
        b.active = false;
      } else {
        anyActive = true;
      }
    }
    for (let i = 0; i < this.activeLightningArcs.length; i += 1) {
      const a = this.activeLightningArcs[i]!;
      if (!a.active) continue;
      a.lifeMs -= delta;
      if (a.lifeMs <= 0) {
        a.active = false;
      } else {
        anyActive = true;
      }
    }
    this.battleLaserGraphics.clear();
    if (!anyActive) return;
    const g = this.battleLaserGraphics;
    for (let i = 0; i < this.activeBeams.length; i += 1) {
      const b = this.activeBeams[i]!;
      if (!b.active) continue;
      const alpha = Phaser.Math.Clamp(b.lifeMs / b.maxLifeMs, 0, 1);
      const beamCol = b.color;
      const beamW = b.width;
      g.lineStyle(beamW * 2.2, beamCol, 0.32 * alpha);
      g.lineBetween(b.x1, b.y1, b.x2, b.y2);
      g.lineStyle(beamW, beamCol, 0.95 * alpha);
      g.lineBetween(b.x1, b.y1, b.x2, b.y2);
      g.lineStyle(Math.max(1.2, beamW * 0.45), PALETTE_HEX.PURE_WHITE, alpha);
      g.lineBetween(b.x1, b.y1, b.x2, b.y2);
      g.fillStyle(beamCol, 0.85 * alpha);
      g.fillCircle(b.x1, b.y1, beamW * 1.6);
      g.fillCircle(b.x2, b.y2, beamW * 2.5);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, alpha);
      g.fillCircle(b.x1, b.y1, beamW * 0.8);
      g.fillCircle(b.x2, b.y2, beamW * 1.25);
    }
    for (let i = 0; i < this.activeLightningArcs.length; i += 1) {
      const a = this.activeLightningArcs[i]!;
      if (!a.active) continue;
      const alpha = Phaser.Math.Clamp(a.lifeMs / a.maxLifeMs, 0, 1);
      g.lineStyle(4, a.color, 0.4 * alpha);
      g.beginPath();
      g.moveTo(a.x1, a.y1);
      g.lineTo(a.q1x, a.q1y);
      g.lineTo(a.mx, a.my);
      g.lineTo(a.q2x, a.q2y);
      g.lineTo(a.x2, a.y2);
      g.strokePath();
      g.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.95 * alpha);
      g.beginPath();
      g.moveTo(a.x1, a.y1);
      g.lineTo(a.q1x, a.q1y);
      g.lineTo(a.mx, a.my);
      g.lineTo(a.q2x, a.q2y);
      g.lineTo(a.x2, a.y2);
      g.strokePath();
    }
  }

  private acquirePooledProjectile(
    texKey: string,
    frame?: number
  ): Phaser.GameObjects.Image | null {
    if (this.liveProjectiles.length >= MAX_LIVE_PROJECTILES) return null;
    for (let i = 0; i < this.projectilePool.length; i += 1) {
      const img = this.projectilePool[i]!;
      if (!img.active && img.scene) {
        if (frame !== undefined) {
          img.setTexture(texKey, frame);
        } else {
          img.setTexture(texKey);
        }
        img.setActive(true);
        img.setVisible(true);
        img.setAlpha(1);
        img.setScale(1);
        img.setRotation(0);
        img.setFlipX(false);
        img.setBlendMode(Phaser.BlendModes.NORMAL);
        img.clearTint();
        return img;
      }
    }
    return null;
  }

  private releasePooledProjectile(img: Phaser.GameObjects.Image): void {
    if (!img.scene) return;
    img.setActive(false);
    img.setVisible(false);
    img.setPosition(-9999, -9999);
    img.setBlendMode(Phaser.BlendModes.NORMAL);
    img.clearTint();
  }

  private releaseAllBattlePools(): void {
    for (let i = 0; i < this.fxImagePool.length; i += 1) {
      const fx = this.fxImagePool[i];
      if (fx && fx.active) this.releasePooledFx(fx);
    }
    for (let i = 0; i < this.projectilePool.length; i += 1) {
      const proj = this.projectilePool[i];
      if (proj && proj.active) this.releasePooledProjectile(proj);
    }
    for (let i = 0; i < this.scorchPool.length; i += 1) {
      const sc = this.scorchPool[i];
      if (sc && sc.scene) {
        this.tweens.killTweensOf(sc);
        sc.setActive(false).setVisible(false).setPosition(-9999, -9999);
      }
    }
    this.scorchRingIdx = 0;
    this.activeExplosionCount = 0;
  }

  private acquirePooledFx(texKey: string, frame?: number): Phaser.GameObjects.Image | null {
    for (let i = 0; i < this.fxImagePool.length; i += 1) {
      const img = this.fxImagePool[i]!;
      if (!img.active && img.scene) {
        if (frame !== undefined) {
          img.setTexture(texKey, frame);
        } else {
          img.setTexture(texKey);
        }
        img.setActive(true);
        img.setVisible(true);
        img.setAlpha(1);
        img.setScale(1);
        img.setRotation(0);
        img.setFlipX(false);
        img.setBlendMode(Phaser.BlendModes.NORMAL);
        img.clearTint();
        return img;
      }
    }
    return null;
  }

  private releasePooledFx(img: Phaser.GameObjects.Image): void {
    if (!img.scene) return;
    this.tweens.killTweensOf(img);
    img.setActive(false);
    img.setVisible(false);
    img.setPosition(-9999, -9999);
    img.setBlendMode(Phaser.BlendModes.NORMAL);
    img.clearTint();
  }

  private applyMechLoadoutVisual(
    mech: NonNullable<BaseScene['liveHeroMech']>,
    loadout: ReturnType<typeof getGiantMechLoadout>
  ): void {
    if (!mech.sprite.active) return;
    const scaleBoost = mech.isFusedSentai ? 1.1 : 1.0;
    const w = Math.round(mech.baseDisplayW * loadout.scaleMultiplier * scaleBoost);
    const h = Math.round(mech.baseDisplayH * loadout.scaleMultiplier * scaleBoost);
    mech.sprite.setDisplaySize(w, h);
    if (mech.isFusedSentai) {
      const fusedTint =
        this.faction === 'evil' ? PALETTE_HEX.ROYAL_PURPLE : PALETTE_HEX.GOLD_BRIGHT;
      mech.sprite.setTint(fusedTint);
      mech.motion.baseTint = fusedTint;
    } else if (loadout.id === 'melee_heavy') {
      mech.sprite.clearTint();
      mech.motion.baseTint = null;
    } else {
      mech.sprite.setTint(loadout.accentColor);
      mech.motion.baseTint = loadout.accentColor;
    }
    mech.motion.baseScaleX = mech.sprite.scaleX;
    mech.motion.baseScaleY = mech.sprite.scaleY;
    mech.motion.isFlying = loadout.flying;
    if (mech.shadow.active) {
      mech.shadow.setScale(
        (mech.isGiantSheet ? 3.1 : 2.6) * (loadout.flying ? 0.82 : loadout.scaleMultiplier)
      );
      mech.motion.baseShadowScale = mech.shadow.scaleX;
    }
  }

  /**
   * 巨機換裝切換（支援戰前整備與戰中即時換裝＋部件飛來合體演出）
   */
  private readonly onSetGiantMechLoadout = (requestedId?: GiantMechLoadoutId): void => {
    if (this.inBattle) return;

    let nextId: GiantMechLoadoutId;
    if (requestedId && isValidGiantMechLoadoutId(requestedId)) {
      nextId = requestedId;
    } else {
      const curIdx = GIANT_MECH_LOADOUTS.findIndex((l) => l.id === this.giantMechLoadout);
      const nextDef = GIANT_MECH_LOADOUTS[(curIdx + 1) % GIANT_MECH_LOADOUTS.length]!;
      nextId = nextDef.id;
    }

    if (nextId === this.giantMechLoadout && requestedId !== undefined) {
      return;
    }

    if (this.liveBattleActive && this.giantLoadoutSwitchCooldownMs > 0) {
      const sec = Math.ceil(this.giantLoadoutSwitchCooldownMs / 1000);
      this.lastMessage = `巨機換裝冷卻中（尚餘 ${sec} 秒）！`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    this.giantMechLoadout = nextId;
    const loadout = getGiantMechLoadout(nextId);

    if (
      this.liveBattleActive &&
      this.liveHeroMech &&
      !this.liveHeroMech.launching &&
      this.liveHeroMech.sprite.active
    ) {
      const m = this.liveHeroMech;
      const giantEq = getEquippedModifiers(this.equipmentState, 'giant');
      const hpRatio = m.maxHp > 0 ? Phaser.Math.Clamp(m.hp / m.maxHp, 0.1, 1) : 1;
      const fusionHpBonus = m.isFusedSentai
        ? SENTAI_FUSION_CONFIG[this.faction].hpBonusMultiplier - 1
        : 0;
      const fusionAtkBonus = m.isFusedSentai
        ? SENTAI_FUSION_CONFIG[this.faction].atkBonusMultiplier - 1
        : 0;
      const totalHpMult = Math.max(
        0.55,
        Math.min(
          MAX_TOTAL_HP_MULT,
          1 + (loadout.hpMultiplier - 1) + fusionHpBonus + this.playerHeroTechStats.maxHpPct + giantEq.hpPct
        )
      );
      const totalAtkMult = Math.max(
        0.55,
        Math.min(
          MAX_TOTAL_ATK_MULT,
          1 +
            (loadout.atkMultiplier - 1) +
            fusionAtkBonus +
            this.playerHeroTechStats.atkPct +
            this.playerHeroTechStats.turretDamagePct * 0.3 +
            giantEq.atkPct
        )
      );

      m.loadoutId = loadout.id;
      m.maxHp = Math.max(60, Math.round(m.baseMaxHp * totalHpMult));
      m.hp = Math.max(1, Math.round(m.maxHp * hpRatio));
      m.maxShield = Math.round(m.maxHp * this.playerHeroTechStats.shieldPct);
      m.shield = Math.min(m.shield, m.maxShield);
      m.atk = Math.max(12, Math.round(m.baseAtk * totalAtkMult) + this.playerHeroTechStats.atkFlat);
      m.speedPx = Math.max(14, Math.round(loadout.speedPx * Math.max(0.5, 1 + giantEq.moveSpeedPct)));
      m.rangePx = Math.max(
        90,
        Math.round(
          loadout.rangePx *
            (1 + this.playerHeroTechStats.turretRangePct * 0.35) *
            Math.max(0.6, 1 + giantEq.rangePct)
        )
      );
      m.stopDistPx = loadout.stopDistPx;
      m.flying = loadout.flying;
      m.hoverOffsetY = loadout.hoverOffsetY;
      m.isMeleeBias = loadout.attackMode === 'melee_cleave';
      m.fireCooldownMs = Math.min(
        m.fireCooldownMs,
        Math.round(loadout.fireCooldownMs * Math.max(0.5, 1 + giantEq.cooldownPct))
      );
      this.giantLoadoutSwitchCooldownMs = 6000;

      this.playMechPartsFlyInAnimation(m, loadout);
      this.lastMessage = `⚙ 巨機即時換裝：【${loadout.name}】（${loadout.description}）！`;
      this.game.events.emit('combo:cutin', {
        title: `換裝：${loadout.name}`,
        subtitle: loadout.description,
        kind: 'mech_loadout',
        colors: [loadout.accentColor, PALETTE_HEX.GOLD_BRIGHT],
      } satisfies ComboCutinPayload);
    } else {
      audioSystem.playSfx('build');
      this.lastMessage = `⚙ 巨機裝備已設定為【${loadout.name}】（${loadout.description}）！`;
    }
    this.emitHudState();
  };

  /**
   * 巨機換裝演出：4 件裝甲／武器／翼部組件由四方飛來吸附合體＋閃光蒸氣
   */
  private playMechPartsFlyInAnimation(
    mech: NonNullable<BaseScene['liveHeroMech']>,
    loadout: ReturnType<typeof getGiantMechLoadout>
  ): void {
    const groundY = this.getSurfaceGroundY();
    const targetX = mech.sprite.x;
    const targetY = groundY - loadout.hoverOffsetY - 68;
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    const offsets: ReadonlyArray<readonly [number, number]> = [
      [-150, -90],
      [150, -90],
      [-130, 36],
      [130, 36],
    ];

    audioSystem.playSfx('combine');
    for (let i = 0; i < offsets.length; i += 1) {
      const off = offsets[i]!;
      const part = this.acquirePooledFx(
        hasCombatSheet ? 'fx-combat-sheet' : 'fx-spark',
        hasCombatSheet
          ? i % 2 === 0
            ? FX_COMBAT_FRAME.MISSILE
            : FX_COMBAT_FRAME.ENERGY_ORB
          : undefined
      );
      if (!part) continue;
      part.setPosition(targetX + off[0], targetY + off[1]);
      part.setScale(hasCombatSheet ? 0.28 : 1.5);
      part.setTint(loadout.accentColor);
      part.setBlendMode(Phaser.BlendModes.ADD);
      part.setRotation(Math.atan2(-off[1], -off[0]));
      this.tweens.add({
        targets: part,
        x: targetX + (i % 2 === 0 ? -18 : 18),
        y: targetY + (i < 2 ? -14 : 14),
        scaleX: hasCombatSheet ? 0.14 : 0.8,
        scaleY: hasCombatSheet ? 0.14 : 0.8,
        duration: 280,
        delay: i * 35,
        ease: 'Back.easeIn',
        onComplete: () => this.releasePooledFx(part),
      });
    }

    this.time.delayedCall(340, () => {
      if (!this.scene.isActive() || !mech.sprite.active) return;
      this.applyMechLoadoutVisual(mech, loadout);
      this.tweens.add({
        targets: mech.sprite,
        y: groundY - loadout.hoverOffsetY,
        duration: 220,
        ease: 'Cubic.easeOut',
      });
      this.spawnHangarLaunchSteam(mech.sprite.x, groundY, 4);
      this.spawnSparkBurst(mech.sprite.x, targetY, true);
      this.triggerSubtleShake('light');

      const g = this.comboFxGraphics;
      g.clear();
      g.lineStyle(4, loadout.accentColor, 0.95);
      g.strokeCircle(mech.sprite.x, targetY, 54);
      g.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.95);
      g.strokeCircle(mech.sprite.x, targetY, 34);
      this.time.delayedCall(180, () => {
        if (this.scene.isActive()) g.clear();
      });
    });
  }

  private getAliveSentaiDefenders(): BaseScene['liveDefenders'] {
    const spec = SENTAI_FUSION_CONFIG[this.faction];
    const result: BaseScene['liveDefenders'] = [];
    for (let i = 0; i < spec.memberIds.length; i += 1) {
      const id = spec.memberIds[i]!;
      const found = this.liveDefenders.find((d) => d.id === id && d.hp > 0);
      if (found) result.push(found);
    }
    return result;
  }

  /**
   * 戰隊五人合體深化觸發（[C] 鍵或 UI 按鈕）：
   * - 未合體且 5 人齊集冷卻完畢：集結動畫 → 合體巨機登場（+45% HP / +55% 攻）→ 自動發動全屏必殺！
   * - 合體中且必殺冷卻完畢：再次發動全屏合體必殺斬／光束！
   */
  private readonly onTriggerSentaiFusion = (): void => {
    if (this.inBattle) return;
    const spec = SENTAI_FUSION_CONFIG[this.faction];

    if (!this.liveBattleActive) {
      this.lastMessage = `【${spec.teamName}】需於地面即時戰鬥中五人出擊時方可觸發合體！`;
      this.emitHudState();
      return;
    }

    if (this.sentaiFusingInProgress) return;

    if (this.sentaiFusionActive) {
      if (this.sentaiFinisherCooldownMs > 0) {
        const sec = Math.ceil(this.sentaiFinisherCooldownMs / 1000);
        this.lastMessage = `【${spec.finisherName}】充能中（尚餘 ${sec} 秒）！`;
        audioSystem.playSfx('alert');
        this.emitHudState();
        return;
      }
      this.executeSentaiFullScreenFinisher();
      return;
    }

    if (this.sentaiFusionCooldownMs > 0) {
      const sec = Math.ceil(this.sentaiFusionCooldownMs / 1000);
      this.lastMessage = `五機合體冷卻中（尚餘 ${sec} 秒）！`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    const sentaiMembers = this.getAliveSentaiDefenders();
    if (sentaiMembers.length < 5) {
      this.lastMessage = `五機合體需要【${spec.teamName}】5 人同時在場（目前 ${sentaiMembers.length}/5）！`;
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    this.sentaiFusingInProgress = true;
    const sessionId = this.battleSessionId;
    const groundY = this.getSurfaceGroundY();
    let sumX = 0;
    for (let i = 0; i < sentaiMembers.length; i += 1) {
      sumX += sentaiMembers[i]!.sprite.x;
    }
    const fusionX = sumX / sentaiMembers.length;
    const fusionCenterY = groundY - 82;

    // 若場上原有非戰隊巨機，先撤回待機，避免「巨機變巨機」的錯誤視覺！
    if (this.liveHeroMech && this.liveHeroMech.sprite.active) {
      const cur = this.liveHeroMech;
      this.syncGiantWalkAnimation(
        cur.sprite,
        cur.walkAnimKey,
        cur.idleTextureKey,
        cur.idleFrame,
        false,
        true
      );
      this.sentaiMechWasSpawnedByFusion = false;
      this.sentaiPreFusionMechState = {
        id: cur.id,
        name: cur.name,
        specialName: cur.specialName,
        baseMaxHp: cur.baseMaxHp,
        baseAtk: cur.baseAtk,
        isGiantSheet: cur.isGiantSheet,
        isSentai: cur.isSentai,
        isMeleeBias: cur.isMeleeBias,
        textureKey: cur.idleTextureKey ?? cur.sprite.texture.key,
        frame: cur.idleFrame ?? (Number(cur.sprite.frame.name) || 0),
      };
      cur.sprite.setVisible(false);
      cur.shadow.setVisible(false);
    } else {
      this.sentaiMechWasSpawnedByFusion = true;
      this.sentaiPreFusionMechState = null;
    }

    audioSystem.playSfx('combine');
    this.triggerSubtleShake('light');
    this.showFusionLetterbox();
    this.game.events.emit('combo:cutin', {
      title: `五機合體！${spec.mechName}`,
      subtitle: '戰機(胴體) × 戰車(右腳) × 跑車(右腕) × 直升機(左腕) × 列車(基座)',
      kind: 'sentai_fusion',
      colors: [spec.auraColors[0], spec.auraColors[2]],
    } satisfies ComboCutinPayload);
    this.emitHudState();

    // 標記 5 部戰隊載具進入合體演繹（停用戰鬥 AI，但保留載具本體演出飛來與對接！）
    for (let i = 0; i < sentaiMembers.length; i += 1) {
      const member = sentaiMembers[i]!;
      member.fusedHidden = true;
      member.shadow.setVisible(false);
      this.tweens.killTweensOf(member.sprite);
    }

    if (this.sentaiDockingText && this.sentaiDockingText.active) {
      this.sentaiDockingText.destroy();
    }
    const dockingStatusTxt = this.add
      .text(fusionX, fusionCenterY - 102, '★ 五機編隊飛來・準備合體對接！', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
        fontSize: '12px',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9592)
      .setResolution(2);
    this.sentaiDockingText = dockingStatusTxt;

    const flashVehicleTag = (
      tx: number,
      ty: number,
      label: string,
      accentHex: number,
      delayMs = 0
    ): void => {
      const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;
      const tag = this.add
        .text(tx, ty, label, {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: PALETTE.PURE_WHITE,
          stroke: hexStr,
          strokeThickness: 3,
          backgroundColor: 'rgba(11, 16, 32, 0.88)',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(9596)
        .setScale(0.7)
        .setAlpha(0)
        .setResolution(2);
      this.tweens.add({
        targets: tag,
        alpha: 1,
        scaleX: 1.12,
        scaleY: 1.12,
        delay: delayMs,
        duration: 110,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!tag.active) return;
          this.tweens.add({
            targets: tag,
            y: ty - 22,
            alpha: 0,
            scaleX: 0.96,
            scaleY: 0.96,
            delay: 240,
            duration: 240,
            ease: 'Cubic.easeOut',
            onComplete: () => {
              if (tag.active) tag.destroy();
            },
          });
        },
      });
    };

    // Stage 1 (0–400ms): 五部載具飛向合體點周圍編隊待命＋繪製合體導引線＋每部載具名稱標籤閃現
    const g = this.comboFxGraphics;
    g.clear();
    for (let i = 0; i < sentaiMembers.length; i += 1) {
      const member = sentaiMembers[i]!;
      const vSpec = member.vehicleSpec ?? spec.vehicles[i]!;
      const appX = fusionX + vSpec.approachOffsetX;
      const appY = fusionCenterY + vSpec.approachOffsetY;
      g.lineStyle(2, vSpec.color, 0.72);
      g.lineBetween(appX, appY, fusionX + vSpec.dockOffsetX, fusionCenterY + vSpec.dockOffsetY);
      g.lineStyle(1, PALETTE_HEX.PURE_WHITE, 0.85);
      g.strokeCircle(fusionX + vSpec.dockOffsetX, fusionCenterY + vSpec.dockOffsetY, 10);

      member.sprite.setDepth(9580 + i);
      member.sprite.setFlipX(vSpec.approachOffsetX > 0);
      const vLabelOffsetY = this.getSentaiVehicleVisualMetrics(vSpec.vehicleKind).labelOffsetY;
      if (member.vehicleLabel) {
        member.vehicleLabel
          .setText(`${vSpec.vehicleName}[${vSpec.partLabel}]`)
          .setVisible(true)
          .setDepth(9588)
          .setScale(1.18);
        this.tweens.add({
          targets: member.vehicleLabel,
          scaleX: 1,
          scaleY: 1,
          duration: 260,
          ease: 'Cubic.easeOut',
        });
      }
      flashVehicleTag(
        appX,
        appY - vLabelOffsetY - 12,
        `${vSpec.unitNumber}號機・${vSpec.vehicleName}`,
        vSpec.color,
        i * 50
      );
      this.battleParticlePool.spawnHitSparks(
        member.sprite.x,
        member.sprite.y - 10,
        vSpec.approachOffsetX > 0 ? -1 : 1,
        false
      );
      this.tweens.add({
        targets: member.sprite,
        x: appX,
        y: appY,
        duration: 380,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          if (member.vehicleLabel && member.vehicleLabel.active) {
            member.vehicleLabel.setPosition(member.sprite.x, member.sprite.y - vLabelOffsetY);
          }
        },
      });
    }

    const dockPart = (
      slots: readonly SentaiVehicleSpec['partSlot'][],
      statusMsg: string,
      sfx: 'click' | 'build' | 'combine'
    ): void => {
      if (!this.scene.isActive() || !this.liveBattleActive || this.battleSessionId !== sessionId) {
        return;
      }
      if (dockingStatusTxt.active) dockingStatusTxt.setText(statusMsg);
      audioSystem.playSfx(sfx);
      let dockOrder = 0;
      for (let i = 0; i < sentaiMembers.length; i += 1) {
        const member = sentaiMembers[i]!;
        const vSpec = member.vehicleSpec ?? spec.vehicles[i]!;
        if (!slots.includes(vSpec.partSlot)) continue;
        this.flashFusionDockingBanner(vSpec, dockOrder);
        dockOrder += 1;
        const dx = fusionX + vSpec.dockOffsetX;
        const dy = fusionCenterY + vSpec.dockOffsetY;
        const dockLabelOffsetY = this.getSentaiVehicleVisualMetrics(vSpec.vehicleKind).labelOffsetY;
        this.tweens.add({
          targets: member.sprite,
          x: dx,
          y: dy,
          duration: 190,
          ease: 'Back.easeIn',
          onUpdate: () => {
            if (member.vehicleLabel && member.vehicleLabel.active) {
              member.vehicleLabel.setPosition(member.sprite.x, member.sprite.y - dockLabelOffsetY);
            }
          },
          onComplete: () => {
            this.spawnSparkBurst(dx, dy - 12, false);
            this.battleParticlePool.spawnSpecialBurst(
              dx,
              dy - 10,
              vSpec.color,
              PALETTE_HEX.GOLD_BRIGHT,
              false
            );
            this.battleParticlePool.spawnHitSparks(
              dx,
              dy - 10,
              i % 2 === 0 ? 1 : -1,
              false
            );
            g.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.95);
            g.strokeCircle(dx, dy - 10, 18);
            flashVehicleTag(
              dx,
              dy - dockLabelOffsetY - 10,
              `★ ${vSpec.vehicleName} 對接鎖定！`,
              vSpec.color
            );
            this.triggerSubtleShake('light');
          },
        });
      }
    };

    // Stage 2a (420ms): 戰車(右腳)＋列車/潛艦(左腳/基座) 下半身對接鎖定
    this.time.delayedCall(420, () => {
      dockPart(['right_leg', 'left_leg_base'], '【1/3】戰車 × 列車 下半身基座對接！', 'click');
    });

    // Stage 2b (620ms): 戰機(胴體/頭部) 垂直降落對接核心
    this.time.delayedCall(620, () => {
      dockPart(['torso_head'], '【2/3】戰機 胴體核心降落鎖定！', 'build');
    });

    // Stage 2c (820ms): 直升機(左腕)＋跑車(右腕) 雙腕武裝連結
    this.time.delayedCall(820, () => {
      dockPart(['left_arm', 'right_arm'], '【3/3】直升機 × 跑車 雙腕武裝連結！', 'combine');
    });

    // Stage 3 (1050ms): 五機對接完成 → 閃光爆發 → 巨大合體機器人登場！
    this.time.delayedCall(1050, () => {
      if (dockingStatusTxt.active) dockingStatusTxt.destroy();
      if (this.sentaiDockingText === dockingStatusTxt) {
        this.sentaiDockingText = null;
      }
      if (!this.scene.isActive() || !this.liveBattleActive || this.battleSessionId !== sessionId) {
        this.sentaiFusingInProgress = false;
        return;
      }
      g.clear();

      for (let i = 0; i < sentaiMembers.length; i += 1) {
        const m = sentaiMembers[i]!;
        m.sprite.setVisible(false);
        m.shadow.setVisible(false);
        if (m.vehicleLabel) m.vehicleLabel.setVisible(false);
      }

      const loadout = getGiantMechLoadout(this.giantMechLoadout);
      const sentaiGiantDef =
        GIANT_HERO_UNITS.find((u) => u.id === spec.mechId) ?? GIANT_HERO_UNITS[0];
      const sentaiFrame = getGiantRobotSheetFrame(spec.mechId);
      const hasGiantSheet =
        sentaiFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY);

      const fusedHpMult = Math.min(
        MAX_TOTAL_HP_MULT,
        1 +
          (loadout.hpMultiplier - 1) +
          (spec.hpBonusMultiplier - 1) +
          this.playerHeroTechStats.maxHpPct
      );
      const fusedAtkMult = Math.min(
        MAX_TOTAL_ATK_MULT,
        1 +
          (loadout.atkMultiplier - 1) +
          (spec.atkBonusMultiplier - 1) +
          this.playerHeroTechStats.atkPct +
          this.playerHeroTechStats.turretDamagePct * 0.3
      );

      const sentaiWalkSpec = getGiantWalkAnimSpec(spec.mechId);
      const hasSentaiWalkSheet = Boolean(
        sentaiWalkSpec && this.textures.exists(sentaiWalkSpec.sheetKey)
      );
      const sentaiActionSpec = getGiantActionAnimSpec(spec.mechId);
      const hasSentaiActionSheet = Boolean(
        sentaiActionSpec && this.textures.exists(sentaiActionSpec.sheetKey)
      );
      const hasSentaiArt = hasSentaiWalkSheet || hasSentaiActionSheet || hasGiantSheet;
      const sentaiIdleTex = hasSentaiWalkSheet
        ? sentaiWalkSpec!.sheetKey
        : hasSentaiActionSheet
          ? sentaiActionSpec!.sheetKey
          : hasGiantSheet
            ? GIANT_ROBOTS_SHEET_KEY
            : undefined;
      const sentaiIdleFrame = hasSentaiWalkSheet
        ? 0
        : hasSentaiActionSheet
          ? sentaiActionSpec!.idleFrame
          : hasGiantSheet
            ? sentaiFrame
            : undefined;
      const sentaiWalkAnimKey =
        hasSentaiWalkSheet && sentaiWalkSpec && this.anims.exists(sentaiWalkSpec.animKey)
          ? sentaiWalkSpec.animKey
          : undefined;

      if (this.liveHeroMech && this.liveHeroMech.sprite.active) {
        const cur = this.liveHeroMech;
        if (hasSentaiArt && sentaiIdleTex !== undefined) {
          cur.sprite.stop();
          cur.sprite.setTexture(sentaiIdleTex, sentaiIdleFrame);
          cur.isGiantSheet = true;
          cur.idleTextureKey = sentaiIdleTex;
          cur.idleFrame = sentaiIdleFrame;
          cur.walkAnimKey = sentaiWalkAnimKey;
          cur.actionSpec = hasSentaiActionSheet ? sentaiActionSpec : undefined;
          cur.motion.hasWalkFrames = sentaiWalkAnimKey !== undefined;
          cur.motion.hasActionFrames = hasSentaiActionSheet;
        }
        cur.id = spec.mechId;
        cur.name = spec.mechName;
        cur.specialName = spec.finisherName;
        cur.isSentai = true;
        cur.isFusedSentai = true;
        cur.launching = false;
        cur.baseMaxHp = Math.max(cur.baseMaxHp, sentaiGiantDef?.maxHp ?? 540);
        cur.baseAtk = Math.max(cur.baseAtk, sentaiGiantDef?.atk ?? 112);
        cur.maxHp = Math.round(cur.baseMaxHp * fusedHpMult);
        cur.hp = cur.maxHp;
        cur.maxShield = Math.round(cur.maxHp * this.playerHeroTechStats.shieldPct);
        cur.shield = cur.maxShield;
        cur.atk = Math.round(cur.baseAtk * fusedAtkMult) + this.playerHeroTechStats.atkFlat;
        cur.sprite.setPosition(fusionX, groundY - loadout.hoverOffsetY).setVisible(true);
        cur.shadow.setPosition(fusionX, groundY + 1).setAlpha(1).setVisible(true);
        this.applyMechLoadoutVisual(cur, loadout);
      } else {
        const mechShadow = this.add
          .image(fusionX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(3.3);
        let mechSpr: Phaser.GameObjects.Sprite;
        if (hasSentaiArt && sentaiIdleTex !== undefined) {
          mechSpr = this.add
            .sprite(fusionX, groundY - loadout.hoverOffsetY, sentaiIdleTex, sentaiIdleFrame)
            .setOrigin(0.5, 1)
            .setDisplaySize(166, 166);
        } else if (this.textures.exists('hero-mech-sheet')) {
          mechSpr = this.add
            .sprite(fusionX, groundY - loadout.hoverOffsetY, 'hero-mech-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(134, 144);
          mechSpr.play('hero-mech-ai-walk');
        } else {
          mechSpr = this.add
            .sprite(fusionX, groundY - loadout.hoverOffsetY, 'hero-mech-0')
            .setOrigin(0.5, 1)
            .setScale(2.4);
          mechSpr.play('hero-mech-walk');
        }
        this.surfaceBattleLayer.add([mechShadow, mechSpr]);
        const baseMaxHp = sentaiGiantDef?.maxHp ?? 540;
        const baseAtk = sentaiGiantDef?.atk ?? 112;
        const fusedMaxHp = Math.round(baseMaxHp * fusedHpMult);
        const fusedShield = Math.round(fusedMaxHp * this.playerHeroTechStats.shieldPct);
        const fusedAtk = Math.round(baseAtk * fusedAtkMult) + this.playerHeroTechStats.atkFlat;
        this.liveHeroMech = {
          sprite: mechSpr,
          shadow: mechShadow,
          id: spec.mechId,
          name: spec.mechName,
          specialName: spec.finisherName,
          isGiantSheet: hasSentaiArt,
          idleTextureKey: sentaiIdleTex,
          idleFrame: sentaiIdleFrame,
          walkAnimKey: sentaiWalkAnimKey,
          actionSpec: hasSentaiActionSheet ? sentaiActionSpec : undefined,
          isSentai: true,
          isMeleeBias: loadout.attackMode === 'melee_cleave',
          launching: false,
          hp: fusedMaxHp,
          maxHp: fusedMaxHp,
          baseMaxHp,
          shield: fusedShield,
          maxShield: fusedShield,
          atk: fusedAtk,
          baseAtk,
          fireCooldownMs: loadout.fireCooldownMs,
          attackCount: 0,
          motion: createProceduralMotionState(mechSpr, mechShadow, {
            isGiant: true,
            isFlying: loadout.flying,
            hasWalkFrames: sentaiWalkAnimKey !== undefined,
            hasActionFrames: hasSentaiActionSheet,
            weightClass: 'giant',
            phaseOffset: 0.35,
            heightOffsetY: hasSentaiArt ? 80 : 64,
          }),
          loadoutId: loadout.id,
          speedPx: loadout.speedPx,
          rangePx: loadout.rangePx,
          stopDistPx: loadout.stopDistPx,
          flying: loadout.flying,
          hoverOffsetY: loadout.hoverOffsetY,
          baseDisplayW: hasSentaiArt ? 152 : 126,
          baseDisplayH: hasSentaiArt ? 152 : 134,
          thrusterAccumMs: 0,
          isFusedSentai: true,
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
        };
        this.applyMechLoadoutVisual(this.liveHeroMech, loadout);
      }

      this.sentaiFusionActive = true;
      this.sentaiFusingInProgress = false;
      this.sentaiFusionRemainingMs = spec.durationMs;
      this.sentaiFinisherCooldownMs = 0;

      this.triggerSentaiCombineEffect(fusionX, groundY - 76);
      this.playFusionSilhouetteReveal(this.liveHeroMech?.sprite ?? null, fusionX, groundY - 76);
      this.time.delayedCall(820, () => {
        if (this.scene.isActive()) {
          this.hideFusionLetterbox(false);
        }
      });
      this.spawnHangarLaunchSteam(fusionX, groundY, 5);
      this.lastMessage = `★ 五機對接合體完成！【${spec.mechName}】降臨（HP+45%、攻擊+55%，持續 ${Math.round(spec.durationMs / 1000)} 秒）！`;
      this.emitHudState();

      // 登場 480ms 後自動揮出開幕合體必殺！
      this.time.delayedCall(480, () => {
        if (
          this.scene.isActive() &&
          this.liveBattleActive &&
          this.battleSessionId === sessionId &&
          this.sentaiFusionActive
        ) {
          this.executeSentaiFullScreenFinisher();
        }
      });
    });
  };

  /**
   * 合體必殺：全屏斬擊＋五色終極光束，重創全場所有敵人（對巨大怪獸／據點額外 +25%）
   */
  private executeSentaiFullScreenFinisher(): void {
    if (!this.liveBattleActive || !this.sentaiFusionActive || !this.liveHeroMech) return;
    const spec = SENTAI_FUSION_CONFIG[this.faction];
    const mech = this.liveHeroMech;
    const groundY = this.getSurfaceGroundY();
    const ox = this.mapOriginX;
    const mapPixelW = this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;

    this.sentaiFinisherCooldownMs = spec.finisherCooldownMs;
    if (mech.actionSpec) {
      this.playGiantActionAnim(mech.sprite, mech.actionSpec.specialAnimKey, 'high');
    }
    audioSystem.playSfx('special');
    audioSystem.playSfx('laser');
    if (this.visualEffectsEnabled && isScreenShakeEnabled()) {
      this.cameras.main.shake(280, 0.0052);
    }

    this.game.events.emit('combo:cutin', {
      title: `合體必殺：${spec.finisherName}`,
      subtitle: `${spec.mechName} 全屏斬擊光束解放！`,
      kind: 'sentai_finisher',
      colors: [spec.auraColors[0], spec.auraColors[1]],
    } satisfies ComboCutinPayload);

    const g = this.comboFxGraphics;
    g.clear();
    // 壓迫感暗場閃幕＋五色全屏貫穿光束＋斜向巨大必殺劍斬痕
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.42);
    g.fillRect(ox, this.mapOriginY, mapPixelW, GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + 80);

    const originX = mech.sprite.x + 32;
    const originY = groundY - 84;
    const endX = ox + mapPixelW;
    for (let i = 0; i < spec.auraColors.length; i += 1) {
      const col = spec.auraColors[i]!;
      const ySpread = (i - 2) * 14;
      g.lineStyle(12, col, 0.45);
      g.lineBetween(originX, originY + ySpread * 0.4, endX, groundY - 56 + ySpread);
      g.lineStyle(5, col, 0.95);
      g.lineBetween(originX, originY + ySpread * 0.4, endX, groundY - 56 + ySpread);
    }
    g.lineStyle(4, PALETTE_HEX.PURE_WHITE, 1);
    g.lineBetween(originX, originY, endX, groundY - 56);

    // 全屏黃金／緋紅對角巨斬
    g.lineStyle(14, spec.auraColors[2], 0.5);
    g.lineBetween(originX - 40, groundY - 190, endX - 60, groundY + 12);
    g.lineStyle(6, PALETTE_HEX.PURE_WHITE, 0.98);
    g.lineBetween(originX - 40, groundY - 190, endX - 60, groundY + 12);

    this.time.delayedCall(420, () => {
      if (this.scene.isActive()) g.clear();
    });

    // 全場敵軍承受合體必殺傷害
    let hitCount = 0;
    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      const e = this.liveEnemies[i]!;
      if (!e.sprite.active || e.hp <= 0) continue;
      const mult = e.isGiant || e.isOutpost ? spec.giantBonusMultiplier : 1;
      const dmg = Math.round(spec.finisherDamage * mult);
      this.applyHeroTechHitToEnemy(e, dmg, false, null, ['fire', 'lightning', 'artillery'], true);
      hitCount += 1;
      const ey = e.flying ? e.sprite.y - 26 : groundY - (e.isGiant ? 68 : 26);
      this.applyUnitHitFeedback(
        e.sprite,
        e.shadow,
        e.isOutpost || e.isTurretDefender ? 0 : 1,
        e.isGiant
      );
      this.triggerGiantHitOrBlockAction(e);
      this.spawnSparkBurst(e.sprite.x, ey, true);
      this.spawnSurfaceExplosion(e.sprite.x, ey, true);
    }

    this.lastMessage = `⚡ 合體必殺【${spec.finisherName}】命中 ${hitCount} 個敵人！（冷卻 ${Math.round(spec.finisherCooldownMs / 1000)} 秒）`;
    this.emitHudState();
  }

  /**
   * 戰隊五人合體解體（時限歸零／耐久低於 20% 強制緊急解體）
   */
  private triggerSentaiDefusion(reason: 'timeout' | 'low_hp'): void {
    if (!this.sentaiFusionActive) return;
    const spec = SENTAI_FUSION_CONFIG[this.faction];
    const groundY = this.getSurfaceGroundY();
    const anchorX =
      this.liveHeroMech && this.liveHeroMech.sprite.active
        ? this.liveHeroMech.sprite.x
        : this.mapOriginX + Math.floor(this.mapSystem.width / 2) * GAME_CONSTANTS.CROSS_TILE_WIDTH;

    this.sentaiFusionActive = false;
    this.sentaiFusionRemainingMs = 0;
    this.sentaiFinisherCooldownMs = 0;
    this.sentaiFusionCooldownMs = spec.cooldownMs;

    // 5 部戰隊載具由合體機分離歸位，恢復載具作戰與標籤顯示
    let reIdx = 0;
    for (let i = 0; i < this.liveDefenders.length; i += 1) {
      const d = this.liveDefenders[i]!;
      if (!d.fusedHidden) continue;
      d.fusedHidden = false;
      const rx = anchorX - 60 + reIdx * 30;
      const ry = d.vehicleSpec
        ? groundY - d.vehicleSpec.cruiseOffsetY
        : d.flying
          ? groundY - 14
          : groundY;
      d.sprite.setPosition(rx, ry).setFlipX(false);
      d.sprite.setDepth(d.vehicleSpec?.flying ? 4960 : 4920);
      d.sprite.setAlpha(1).setVisible(true);
      d.shadow.setPosition(rx, groundY + 1).setAlpha(1).setVisible(true);
      if (d.vehicleLabel && d.vehicleSpec) {
        const defuseLabelOffsetY = this.getSentaiVehicleVisualMetrics(
          d.vehicleSpec.vehicleKind
        ).labelOffsetY;
        d.vehicleLabel
          .setText(`${d.vehicleSpec.shortLabel}[${d.vehicleSpec.partLabel}]`)
          .setPosition(rx, ry - defuseLabelOffsetY)
          .setDepth(4975)
          .setVisible(true);
      }
      if (reason === 'low_hp') {
        d.hp = Math.max(Math.round(d.maxHp * 0.25), Math.min(d.hp, Math.round(d.maxHp * 0.55)));
      }
      reIdx += 1;
    }

    if (this.liveHeroMech) {
      if (this.sentaiMechWasSpawnedByFusion) {
        this.spawnHangarLaunchSteam(anchorX, groundY, 4);
        this.liveHeroMech.sprite.destroy();
        this.liveHeroMech.shadow.destroy();
        this.liveHeroMech = null;
      } else if (this.sentaiPreFusionMechState && this.liveHeroMech.sprite.active) {
        const pre = this.sentaiPreFusionMechState;
        const m = this.liveHeroMech;
        const loadout = getGiantMechLoadout(this.giantMechLoadout);
        const ratio = m.maxHp > 0 ? Phaser.Math.Clamp(m.hp / m.maxHp, 0.25, 1) : 0.5;
        m.id = pre.id;
        m.name = pre.name;
        m.specialName = pre.specialName;
        m.baseMaxHp = pre.baseMaxHp;
        m.baseAtk = pre.baseAtk;
        m.isGiantSheet = pre.isGiantSheet;
        m.isSentai = pre.isSentai;
        m.isMeleeBias = loadout.attackMode === 'melee_cleave';
        m.isFusedSentai = false;
        const restoredHpMult = Math.min(
          MAX_TOTAL_HP_MULT,
          1 + (loadout.hpMultiplier - 1) + this.playerHeroTechStats.maxHpPct
        );
        const restoredAtkMult = Math.min(
          MAX_TOTAL_ATK_MULT,
          1 +
            (loadout.atkMultiplier - 1) +
            this.playerHeroTechStats.atkPct +
            this.playerHeroTechStats.turretDamagePct * 0.3
        );
        m.maxHp = Math.round(m.baseMaxHp * restoredHpMult);
        m.hp = Math.max(1, Math.round(m.maxHp * ratio));
        m.maxShield = Math.round(m.maxHp * this.playerHeroTechStats.shieldPct);
        m.shield = Math.min(m.shield, m.maxShield);
        m.atk = Math.round(m.baseAtk * restoredAtkMult) + this.playerHeroTechStats.atkFlat;
        m.sprite.stop();
        if (this.textures.exists(pre.textureKey)) {
          m.sprite.setTexture(pre.textureKey, pre.frame);
        }
        const restoredWalkSpec = pre.isGiantSheet ? getGiantWalkAnimSpec(pre.id) : undefined;
        const restoredWalkAnimKey =
          restoredWalkSpec && this.anims.exists(restoredWalkSpec.animKey)
            ? restoredWalkSpec.animKey
            : undefined;
        const restoredActionSpec = pre.isGiantSheet ? getGiantActionAnimSpec(pre.id) : undefined;
        const hasRestoredActionSheet = Boolean(
          restoredActionSpec && this.textures.exists(restoredActionSpec.sheetKey)
        );
        m.idleTextureKey = pre.isGiantSheet ? pre.textureKey : undefined;
        m.idleFrame = pre.isGiantSheet ? pre.frame : undefined;
        m.walkAnimKey = restoredWalkAnimKey;
        m.actionSpec = hasRestoredActionSheet ? restoredActionSpec : undefined;
        m.motion.hasWalkFrames = restoredWalkAnimKey !== undefined;
        m.motion.hasActionFrames = hasRestoredActionSheet;
        m.sprite.setVisible(true);
        m.shadow.setVisible(true);
        this.applyMechLoadoutVisual(m, loadout);
      }
    }
    this.sentaiMechWasSpawnedByFusion = false;
    this.sentaiPreFusionMechState = null;

    this.spawnSparkBurst(anchorX, groundY - 56, true);
    audioSystem.playSfx(reason === 'low_hp' ? 'alarm' : 'click');
    this.lastMessage =
      reason === 'low_hp'
        ? `⚠ 合體巨機耐久告急，緊急強制解體！戰隊成員已安全彈出（冷卻 ${Math.round(spec.cooldownMs / 1000)} 秒）。`
        : `五機合體時限結束，解體歸位！（冷卻 ${Math.round(spec.cooldownMs / 1000)} 秒）`;
    this.emitHudState();
  }

  /**
   * 英雄配對組合技觸發（[Y] 鍵或 UI 按鈕）：
   * 兩人同時在場且能量 100% 時發動雙人特寫＋光束交錯／巨斬＋震屏＋範圍傷害！
   */
  private readonly onTriggerPairCombo = (requestedComboId?: string): void => {
    if (this.inBattle) return;
    if (!this.liveBattleActive) {
      this.lastMessage = '英雄配對組合技需於地面即時戰鬥中觸發！';
      this.emitHudState();
      return;
    }

    let chosen: HeroPairComboDef | null = null;
    let chosenIdx = -1;
    let partnerA: BaseScene['liveDefenders'][number] | null = null;
    let partnerB: BaseScene['liveDefenders'][number] | null = null;

    for (let i = 0; i < HERO_PAIR_COMBOS.length; i += 1) {
      const c = HERO_PAIR_COMBOS[i]!;
      if (c.faction !== this.faction) continue;
      if (requestedComboId && c.id !== requestedComboId) continue;
      const a = this.liveDefenders.find(
        (d) => d.id === c.memberIds[0] && d.hp > 0 && !d.fusedHidden
      );
      const b = this.liveDefenders.find(
        (d) => d.id === c.memberIds[1] && d.hp > 0 && !d.fusedHidden
      );
      if (!a || !b) continue;
      const cd = this.pairComboCooldownArr[i] ?? 0;
      if (cd <= 0 && a.energy >= c.energyCost && b.energy >= c.energyCost) {
        chosen = c;
        chosenIdx = i;
        partnerA = a;
        partnerB = b;
        break;
      }
      if (requestedComboId && c.id === requestedComboId) {
        if (cd > 0) {
          this.lastMessage = `【${c.name}】冷卻中（尚餘 ${Math.ceil(cd / 1000)} 秒）！`;
        } else {
          const pct = Math.floor(Math.min(a.energy, b.energy));
          this.lastMessage = `【${c.name}】能量未滿（目前 ${pct}% / 100%）！`;
        }
        audioSystem.playSfx('alert');
        this.emitHudState();
        return;
      }
    }

    if (!chosen || chosenIdx < 0 || !partnerA || !partnerB) {
      this.lastMessage = '目前沒有能量已滿且冷卻完畢嘅英雄配對組合技！';
      audioSystem.playSfx('alert');
      this.emitHudState();
      return;
    }

    partnerA.energy = 0;
    partnerB.energy = 0;
    this.pairComboCooldownArr[chosenIdx] = chosen.cooldownMs;
    this.recordAchievementProgress('pair_combo_master', 1, 'add');

    const primaryTarget = this.liveEnemies[0];
    const groundY = this.getSurfaceGroundY();
    const impactX = primaryTarget
      ? primaryTarget.sprite.x
      : Math.max(partnerA.sprite.x, partnerB.sprite.x) + 180;
    const impactY = primaryTarget
      ? primaryTarget.flying
        ? primaryTarget.sprite.y - 26
        : groundY - (primaryTarget.isGiant ? 66 : 26)
      : groundY - 34;

    // 雙人特寫 Cut-in
    this.game.events.emit('combo:cutin', {
      title: chosen.name,
      subtitle: `${partnerA.name} × ${partnerB.name}｜${chosen.subtitle}`,
      kind: 'pair_combo',
      leftUnitId: partnerA.id,
      rightUnitId: partnerB.id,
      colors: chosen.colors,
    } satisfies ComboCutinPayload);

    this.executePairComboVfx(chosen, partnerA, partnerB, impactX, impactY);
    if (partnerA.heroActionSpec) {
      this.playGiantActionAnim(partnerA.sprite, partnerA.heroActionSpec.anims.special, 'high');
    }
    if (partnerB.heroActionSpec) {
      this.playGiantActionAnim(partnerB.sprite, partnerB.heroActionSpec.anims.special, 'high');
    }

    let hitCount = 0;
    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      const e = this.liveEnemies[i]!;
      if (!e.sprite.active || e.hp <= 0) continue;
      if (Math.abs(e.sprite.x - impactX) <= chosen.radiusPx) {
        const pairWeakTypes: BossWeaknessType[] = [
          ...(partnerA.weaknessTypes ?? []),
          ...(partnerB.weaknessTypes ?? []),
        ];
        this.applyHeroTechHitToEnemy(e, chosen.damage, false, null, pairWeakTypes, true);
        hitCount += 1;
        const ey = e.flying ? e.sprite.y - 24 : groundY - (e.isGiant ? 64 : 24);
        this.applyUnitHitFeedback(
          e.sprite,
          e.shadow,
          e.isOutpost || e.isTurretDefender ? 0 : 1,
          e.isGiant
        );
        this.triggerGiantHitOrBlockAction(e);
        this.spawnSparkBurst(e.sprite.x, ey, true);
        this.spawnSurfaceExplosion(e.sprite.x, ey, e.isGiant || i === 0);
      }
    }

    this.lastMessage = `🔥 組合技【${chosen.name}】發動！範圍重創 ${hitCount} 個敵人（冷卻 ${Math.round(chosen.cooldownMs / 1000)} 秒）！`;
    this.emitHudState();
  };

  private executePairComboVfx(
    combo: HeroPairComboDef,
    a: BaseScene['liveDefenders'][number],
    b: BaseScene['liveDefenders'][number],
    impactX: number,
    impactY: number
  ): void {
    const groundY = this.getSurfaceGroundY();
    const ax = a.sprite.x;
    const ay = a.sprite.y - 28;
    const bx = b.sprite.x;
    const by = b.sprite.y - 28;
    const [colA, colB] = combo.colors;

    audioSystem.playSfx('special');
    audioSystem.playSfx('laser');
    if (this.visualEffectsEnabled && isScreenShakeEnabled()) {
      this.cameras.main.shake(220, 0.0044);
    }

    // 雙人衝刺爆發動作（透過動作狀態機驅動，零位移衝突）
    triggerProceduralSpecialBurst(
      a.motion,
      ax,
      ay,
      colA,
      PALETTE_HEX.PURE_WHITE,
      this.battleParticlePool,
      1
    );
    triggerProceduralSpecialBurst(
      b.motion,
      bx,
      by,
      colB,
      PALETTE_HEX.PURE_WHITE,
      this.battleParticlePool,
      1
    );

    const g = this.comboFxGraphics;
    g.clear();

    if (combo.style === 'cross_slash') {
      // 蛛網光絲鎖敵＋交叉巨斬
      g.lineStyle(3, colB, 0.8);
      g.lineBetween(bx, by, impactX, impactY);
      g.strokeCircle(impactX, impactY, 44);
      g.lineStyle(10, colA, 0.75);
      g.lineBetween(impactX - 75, impactY - 58, impactX + 75, impactY + 42);
      g.lineBetween(impactX - 75, impactY + 42, impactX + 75, impactY - 58);
      g.lineStyle(4, PALETTE_HEX.PURE_WHITE, 1);
      g.lineBetween(impactX - 70, impactY - 54, impactX + 70, impactY + 38);
      g.lineBetween(impactX - 70, impactY + 38, impactX + 70, impactY - 54);
    } else if (combo.style === 'beam_refract') {
      // 裝甲粒子砲直射星盾再扇形折射三路貫穿光束
      const shieldX = (ax + bx) * 0.5 + 36;
      const shieldY = groundY - 38;
      g.lineStyle(9, colA, 0.85);
      g.lineBetween(ax, ay, shieldX, shieldY);
      g.lineStyle(4, PALETTE_HEX.PURE_WHITE, 1);
      g.lineBetween(ax, ay, shieldX, shieldY);
      g.lineStyle(4, colB, 0.95);
      g.strokeCircle(shieldX, shieldY, 18);
      for (let k = -1; k <= 1; k += 1) {
        g.lineStyle(10, colB, 0.65);
        g.lineBetween(shieldX, shieldY, impactX + 90, impactY + k * 28);
        g.lineStyle(4, PALETTE_HEX.PURE_WHITE, 0.98);
        g.lineBetween(shieldX, shieldY, impactX + 90, impactY + k * 28);
      }
    } else if (combo.style === 'thunder_quake') {
      // 巨巖撼地衝擊波＋九天雷霆落雷交錯
      g.lineStyle(8, colA, 0.85);
      g.strokeEllipse(impactX, groundY - 4, combo.radiusPx * 0.9, 34);
      for (let bolt = -1; bolt <= 1; bolt += 1) {
        const lx = impactX + bolt * 58;
        g.lineStyle(9, colB, 0.75);
        g.lineBetween(lx - 18, groundY - 220, lx + 12, groundY - 110);
        g.lineBetween(lx + 12, groundY - 110, lx, groundY - 4);
        g.lineStyle(3, PALETTE_HEX.PURE_WHITE, 1);
        g.lineBetween(lx - 18, groundY - 220, lx + 12, groundY - 110);
        g.lineBetween(lx + 12, groundY - 110, lx, groundY - 4);
      }
    } else {
      // 雙重光束交錯（chaos_beam / cross_beam）
      g.lineStyle(11, colA, 0.75);
      g.lineBetween(ax, ay, impactX + 45, impactY - 18);
      g.lineStyle(11, colB, 0.75);
      g.lineBetween(bx, by, impactX + 45, impactY + 18);
      g.lineStyle(4, PALETTE_HEX.PURE_WHITE, 1);
      g.lineBetween(ax, ay, impactX + 45, impactY - 18);
      g.lineBetween(bx, by, impactX + 45, impactY + 18);
      g.lineStyle(5, colA, 0.9);
      g.strokeCircle(impactX, impactY, 52);
      g.lineStyle(3, colB, 0.9);
      g.strokeCircle(impactX, impactY, 32);
    }

    // 物件池光粒擴散
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    for (let p = 0; p < 6; p += 1) {
      const fx = this.acquirePooledFx(
        hasCombatSheet ? 'fx-combat-sheet' : 'fx-spark',
        hasCombatSheet ? FX_COMBAT_FRAME.SPARK_BURST : undefined
      );
      if (!fx) continue;
      const angle = (Math.PI * 2 * p) / 6;
      fx.setPosition(impactX, impactY);
      fx.setScale(hasCombatSheet ? 0.24 : 1.3);
      fx.setTint(p % 2 === 0 ? colA : colB);
      fx.setBlendMode(Phaser.BlendModes.ADD);
      fx.setAlpha(0.2);
      this.tweens.add({
        targets: fx,
        alpha: 0.95,
        duration: 55,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!fx.active) return;
          this.tweens.add({
            targets: fx,
            alpha: 0,
            delay: 65,
            duration: 220,
            ease: 'Cubic.easeOut',
          });
        },
      });
      this.tweens.add({
        targets: fx,
        x: impactX + Math.cos(angle) * 76,
        y: impactY + Math.sin(angle) * 52,
        duration: 340,
        ease: 'Cubic.easeOut',
        onComplete: () => this.releasePooledFx(fx),
      });
    }

    this.time.delayedCall(340, () => {
      if (this.scene.isActive()) g.clear();
    });
  }

  private triggerSubtleShake(intensity: 'footstep' | 'light' | 'heavy'): void {
    if (!this.visualEffectsEnabled || !isScreenShakeEnabled()) return;
    if (intensity === 'footstep' && this.qualityProfile.tier === 'low') return;
    const now = this.time.now;
    const minIntervalMs = intensity === 'footstep' ? 350 : 180;
    if (now - this.lastShakeAtMs < minIntervalMs) return;
    this.lastShakeAtMs = now;
    if (intensity === 'heavy') {
      this.cameras.main.shake(140, 0.0032);
    } else if (intensity === 'footstep') {
      this.cameras.main.shake(65, 0.0009);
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
    if (this.particleDensityScale > 0) {
      this.battleParticlePool.spawnMuzzleParticles(x, y, dir, scale >= 0.25);
    }
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    const flash = this.acquirePooledFx(
      hasCombatSheet ? 'fx-combat-sheet' : 'fx-spark',
      hasCombatSheet ? FX_COMBAT_FRAME.MUZZLE_FLASH : undefined
    );
    if (!flash) return;
    const initScale = hasCombatSheet ? scale : 1.1;
    flash
      .setPosition(x, y)
      .setDepth(9525)
      .setScale(initScale)
      .setFlipX(dir < 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.25);
    if (!hasCombatSheet) flash.setTint(PALETTE_HEX.GOLD_BRIGHT);
    this.tweens.add({
      targets: flash,
      scaleX: initScale * 1.12,
      scaleY: initScale * 1.12,
      alpha: 0.95,
      duration: 35,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!flash.active) return;
        this.tweens.add({
          targets: flash,
          scaleX: initScale * 1.25,
          scaleY: initScale * 1.25,
          alpha: 0,
          duration: 85,
          ease: 'Cubic.easeOut',
          onComplete: () => this.releasePooledFx(flash),
        });
      },
    });
  }

  private spawnSparkBurst(x: number, y: number, big = false): void {
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    if (hasCombatSheet) {
      const spark = this.acquirePooledFx('fx-combat-sheet', FX_COMBAT_FRAME.SPARK_BURST);
      if (!spark) return;
      const baseScale = big ? 0.28 : 0.18;
      spark
        .setPosition(x, y)
        .setDepth(9535)
        .setScale(baseScale)
        .setRotation((this.rng() - 0.5) * 0.9)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.25);
      this.tweens.add({
        targets: spark,
        scaleX: baseScale * 1.15,
        scaleY: baseScale * 1.15,
        alpha: 0.95,
        duration: 40,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!spark.active) return;
          this.tweens.add({
            targets: spark,
            scaleX: baseScale * 1.35,
            scaleY: baseScale * 1.35,
            alpha: 0,
            duration: 130,
            ease: 'Cubic.easeOut',
            onComplete: () => this.releasePooledFx(spark),
          });
        },
      });
      return;
    }
    const count = big ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const p = this.acquirePooledFx('fx-spark');
      if (!p) break;
      const angle = (Math.PI * 2 * i) / count + this.rng() * 0.6;
      p.setPosition(x, y).setDepth(9535).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25);
      this.tweens.add({
        targets: p,
        alpha: 0.95,
        duration: 40,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!p.active) return;
          this.tweens.add({
            targets: p,
            alpha: 0,
            duration: 140,
            ease: 'Cubic.easeOut',
          });
        },
      });
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * 14,
        y: y + Math.sin(angle) * 14,
        duration: 180,
        ease: 'Cubic.easeOut',
        onComplete: () => this.releasePooledFx(p),
      });
    }
  }

  private spawnMissileSmokeParticle(x: number, y: number): void {
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    const puff = this.acquirePooledFx(
      hasCombatSheet ? 'fx-combat-sheet' : 'fx-explosion-puff',
      hasCombatSheet ? FX_COMBAT_FRAME.STEAM_PUFF : undefined
    );
    if (!puff) return;
    const startScale = hasCombatSheet ? 0.08 + this.rng() * 0.03 : 0.32;
    puff
      .setPosition(x, y)
      .setDepth(9495)
      .setScale(startScale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.15);
    if (!hasCombatSheet) puff.setTint(PALETTE_HEX.SILVER_MIST);
    this.tweens.add({
      targets: puff,
      alpha: 0.65,
      duration: 55,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!puff.active) return;
        this.tweens.add({
          targets: puff,
          alpha: 0,
          duration: 265,
          ease: 'Cubic.easeOut',
        });
      },
    });
    this.tweens.add({
      targets: puff,
      y: y - 8,
      scaleX: startScale * 1.65,
      scaleY: startScale * 1.65,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => this.releasePooledFx(puff),
    });
  }

  private spawnHangarLaunchSteam(launchX: number, groundY: number, count = 4): void {
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    const baseCapped = Math.min(count, 5);
    const capped = Math.max(1, Math.round(baseCapped * this.qualityProfile.particleScale));
    for (let i = 0; i < capped; i += 1) {
      const steam = this.acquirePooledFx(
        hasCombatSheet ? 'fx-combat-sheet' : 'fx-explosion-puff',
        hasCombatSheet ? FX_COMBAT_FRAME.STEAM_PUFF : undefined
      );
      if (!steam) break;
      const side = i % 2 === 0 ? -1 : 1;
      const spreadX = side * (16 + this.rng() * 34);
      const startX = launchX + side * (6 + this.rng() * 14);
      const startY = groundY - 4 - this.rng() * 8;
      const startScale = hasCombatSheet ? 0.18 + this.rng() * 0.08 : 0.7;
      const totalDur = 600 + Math.round(this.rng() * 220);
      steam
        .setPosition(startX, startY)
        .setDepth(9522)
        .setScale(startScale)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.15);
      if (!hasCombatSheet) steam.setTint(PALETTE_HEX.PURE_WHITE);
      this.tweens.add({
        targets: steam,
        alpha: 0.78,
        duration: 90,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!steam.active) return;
          this.tweens.add({
            targets: steam,
            alpha: 0,
            duration: totalDur - 90,
            ease: 'Cubic.easeOut',
          });
        },
      });
      this.tweens.add({
        targets: steam,
        x: startX + spreadX,
        y: startY - 18 - this.rng() * 24,
        scaleX: startScale * 1.85,
        scaleY: startScale * 1.85,
        duration: totalDur,
        ease: 'Cubic.easeOut',
        onComplete: () => this.releasePooledFx(steam),
      });
    }
  }

  private createEnergyOrbSprite(
    x: number,
    y: number,
    dir: number,
    scaleMult = 1,
    tint?: number
  ): Phaser.GameObjects.Image | null {
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');
    const orb = this.acquirePooledProjectile(
      hasCombatSheet ? 'fx-combat-sheet' : 'fx-energy-orb',
      hasCombatSheet ? FX_COMBAT_FRAME.ENERGY_ORB : undefined
    );
    if (!orb) return null;
    orb
      .setPosition(x, y)
      .setDepth(9510)
      .setScale(hasCombatSheet ? 0.16 * scaleMult : scaleMult)
      .setFlipX(dir < 0)
      .setBlendMode(Phaser.BlendModes.ADD);
    if (tint !== undefined) {
      orb.setTint(tint);
    }
    return orb;
  }

  private playExplosionSpriteFx(
    x: number,
    y: number,
    depth: number,
    scale: number,
    onDone?: () => void,
    sheetKey = 'fx-explosion-sheet',
    animKey = 'fx-explosion-anim'
  ): void {
    const blast = this.add
      .sprite(x, y, sheetKey, 0)
      .setDepth(depth)
      .setScale(scale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);
    this.tweens.add({
      targets: blast,
      alpha: 0.95,
      duration: 55,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!blast.active) return;
        this.tweens.add({
          targets: blast,
          alpha: 0,
          delay: 160,
          duration: 210,
          ease: 'Cubic.easeIn',
        });
      },
    });
    blast.play(animKey);
    blast.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      onDone?.();
      if (blast.active) blast.destroy();
    });
  }

  private spawnSurfaceExplosion(x: number, y: number, big = false): void {
    const hasBigAnimExplosion =
      this.textures.exists('fx-explosion-big-sheet') &&
      this.anims.exists('fx-explosion-big-anim');
    const hasSmallAnimExplosion =
      this.textures.exists('fx-explosion-sheet') &&
      this.anims.exists('fx-explosion-anim');
    const useBigSheet = big && hasBigAnimExplosion;
    const hasAnimExplosion = useBigSheet || hasSmallAnimExplosion;
    if (hasAnimExplosion && this.activeExplosionCount < MAX_ACTIVE_EXPLOSIONS) {
      const mainSheet = useBigSheet ? 'fx-explosion-big-sheet' : 'fx-explosion-sheet';
      const mainAnim = useBigSheet ? 'fx-explosion-big-anim' : 'fx-explosion-anim';
      this.activeExplosionCount += 1;
      const mainScale = useBigSheet ? 0.92 : big ? 0.62 : 0.32;
      this.playExplosionSpriteFx(
        x,
        y - 6,
        9520,
        mainScale,
        () => {
          this.activeExplosionCount = Math.max(0, this.activeExplosionCount - 1);
        },
        mainSheet,
        mainAnim
      );

      if (big && this.activeExplosionCount < MAX_ACTIVE_EXPLOSIONS) {
        const ox = (this.rng() - 0.5) * 34;
        const oy = -10 + (this.rng() - 0.5) * 20;
        const subScale = useBigSheet ? 0.56 + this.rng() * 0.14 : 0.36 + this.rng() * 0.12;
        const subSheet = hasSmallAnimExplosion ? 'fx-explosion-sheet' : mainSheet;
        const subAnim = hasSmallAnimExplosion ? 'fx-explosion-anim' : mainAnim;
        this.time.delayedCall(95, () => {
          if (!this.scene.isActive() || this.activeExplosionCount >= MAX_ACTIVE_EXPLOSIONS) return;
          this.activeExplosionCount += 1;
          this.playExplosionSpriteFx(
            x + ox,
            y + oy,
            9521,
            subScale,
            () => {
              this.activeExplosionCount = Math.max(0, this.activeExplosionCount - 1);
            },
            subSheet,
            subAnim
          );
        });
      }
    } else {
      const count = big ? 3 : 2;
      for (let i = 0; i < count; i += 1) {
        const puff = this.acquirePooledFx('fx-explosion-puff');
        if (!puff) break;
        const dur = 360 + i * 80;
        puff
          .setPosition(x + (this.rng() - 0.5) * 24, y - 10 + (this.rng() - 0.5) * 16)
          .setDepth(9520)
          .setScale(big ? 1.3 : 0.9)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.2);
        this.tweens.add({
          targets: puff,
          alpha: 0.92,
          duration: 60,
          ease: 'Quad.easeOut',
          onComplete: () => {
            if (!puff.active) return;
            this.tweens.add({
              targets: puff,
              alpha: 0,
              duration: dur - 60,
              ease: 'Cubic.easeOut',
            });
          },
        });
        this.tweens.add({
          targets: puff,
          scaleX: big ? 1.8 : 1.25,
          scaleY: big ? 1.8 : 1.25,
          y: puff.y - 12,
          duration: dur,
          ease: 'Cubic.easeOut',
          onComplete: () => this.releasePooledFx(puff),
        });
      }
    }

    // 焦痕改用固定容量環形物件池（上限 MAX_SCORCH_DECALS，零配置／零銷毀）
    if (this.scorchPool.length > 0) {
      const scorch = this.scorchPool[this.scorchRingIdx % this.scorchPool.length]!;
      this.scorchRingIdx = (this.scorchRingIdx + 1) % this.scorchPool.length;
      if (scorch.scene) {
        this.tweens.killTweensOf(scorch);
        const groundY = this.getSurfaceGroundY();
        const hasCombatSheet = this.textures.exists('fx-combat-sheet');
        scorch
          .setPosition(x, hasCombatSheet ? groundY + 2 : groundY + 1)
          .setScale(hasCombatSheet ? (big ? 0.32 : 0.2) : 1)
          .setAlpha(big ? 0.85 : 0.7)
          .setActive(true)
          .setVisible(true);
        this.tweens.add({
          targets: scorch,
          alpha: 0,
          delay: 3000,
          duration: 1200,
          onComplete: () => {
            if (scorch.scene) scorch.setActive(false).setVisible(false);
          },
        });
      }
    }
    if (big) {
      audioSystem.playSfx('explosion');
      this.triggerSubtleShake('heavy');
    }
  }

  private syncGiantWalkAnimation(
    sprite: Phaser.GameObjects.Sprite,
    walkAnimKey: string | undefined,
    idleTextureKey: string | undefined,
    idleFrame: number | undefined,
    shouldWalk: boolean,
    forceIdle = false
  ): void {
    if (!idleTextureKey || idleFrame === undefined || !sprite.active) return;
    if (forceIdle) {
      if (sprite.anims.isPlaying) {
        sprite.stop();
      }
      if (
        this.textures.exists(idleTextureKey) &&
        (sprite.texture.key !== idleTextureKey || Number(sprite.frame.name) !== idleFrame)
      ) {
        sprite.setTexture(idleTextureKey, idleFrame);
      }
      return;
    }
    // 若正在播放專屬動作動畫（如 attack / block / hurt / special），唔好中斷，播完會自然交返 idle／walk
    if (sprite.anims.isPlaying && sprite.anims.currentAnim?.key !== walkAnimKey) {
      return;
    }
    if (shouldWalk && walkAnimKey && this.anims.exists(walkAnimKey)) {
      if (!sprite.anims.isPlaying || sprite.anims.currentAnim?.key !== walkAnimKey) {
        sprite.play(walkAnimKey, true);
      }
    } else if (
      walkAnimKey &&
      sprite.anims.isPlaying &&
      sprite.anims.currentAnim?.key === walkAnimKey
    ) {
      sprite.stop();
      if (this.textures.exists(idleTextureKey)) {
        sprite.setTexture(idleTextureKey, idleFrame);
      }
    } else if (
      !sprite.anims.isPlaying &&
      (sprite.texture.key !== idleTextureKey || Number(sprite.frame.name) !== idleFrame)
    ) {
      if (this.textures.exists(idleTextureKey)) {
        sprite.setTexture(idleTextureKey, idleFrame);
      }
    }
  }

  private playGiantActionAnim(
    sprite: Phaser.GameObjects.Sprite,
    animKey: string | undefined,
    priority: 'low' | 'normal' | 'high' = 'normal'
  ): boolean {
    if (!animKey || !sprite.active || !this.anims.exists(animKey)) return false;
    if (
      priority === 'low' &&
      sprite.anims.isPlaying &&
      sprite.anims.currentAnim?.key.endsWith('-special')
    ) {
      return false;
    }
    sprite.play(animKey, false);
    return true;
  }

  private triggerGiantHitOrBlockAction(
    unit: {
      sprite: Phaser.GameObjects.Sprite;
      hp: number;
      maxHp?: number;
      shield: number;
      actionSpec?: GiantActionAnimSpec;
      heroActionSpec?: HeroActionAnimSpec;
      lowHpSpecialTriggered?: boolean;
      isOutpost?: boolean;
      isTurretDefender?: boolean;
      isEnemyFacility?: boolean;
    },
    blocked = false
  ): void {
    if (unit.hp <= 0) return;
    if (unit.actionSpec) {
      const animKey =
        blocked || unit.shield > 0
          ? unit.actionSpec.blockAnimKey
          : unit.actionSpec.hurtAnimKey;
      this.playGiantActionAnim(unit.sprite, animKey, 'low');
    } else if (unit.heroActionSpec) {
      if (
        !unit.lowHpSpecialTriggered &&
        unit.maxHp !== undefined &&
        unit.maxHp > 0 &&
        unit.hp <= unit.maxHp * 0.3
      ) {
        unit.lowHpSpecialTriggered = true;
        this.playGiantActionAnim(unit.sprite, unit.heroActionSpec.anims.special, 'high');
        return;
      }
      const animKey =
        blocked || unit.shield > 0
          ? unit.heroActionSpec.anims.block
          : unit.heroActionSpec.anims.hurt;
      this.playGiantActionAnim(unit.sprite, animKey, 'low');
    } else if (
      !unit.isOutpost &&
      !unit.isTurretDefender &&
      !unit.isEnemyFacility &&
      unit.sprite.texture.key === 'enemy-trooper-sheet'
    ) {
      this.playGiantActionAnim(unit.sprite, 'enemy-trooper-ai-hit', 'low');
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

  private initDyingUnitPool(): void {
    this.dyingUnits = [];
    for (let i = 0; i < 24; i += 1) {
      this.dyingUnits.push({
        active: false,
        sprite: null,
        shadow: null,
        label: null,
        motion: null,
        baseY: 0,
        facingDir: 1,
      });
    }
  }

  private enqueueDyingUnit(
    sprite: Phaser.GameObjects.Sprite,
    shadow: Phaser.GameObjects.Image,
    motion: ProceduralMotionState,
    baseY: number,
    facingDir: 1 | -1,
    knockbackDir: number,
    label?: Phaser.GameObjects.Text
  ): void {
    triggerProceduralDeath(motion, knockbackDir);
    for (let i = 0; i < this.dyingUnits.length; i += 1) {
      const slot = this.dyingUnits[i]!;
      if (!slot.active) {
        slot.active = true;
        slot.sprite = sprite;
        slot.shadow = shadow;
        slot.label = label ?? null;
        slot.motion = motion;
        slot.baseY = baseY;
        slot.facingDir = facingDir;
        if (label && label.active) {
          label.setVisible(false);
        }
        return;
      }
    }
    if (sprite.active) sprite.destroy();
    if (shadow.active) shadow.destroy();
    if (label && label.active) label.destroy();
  }

  private updateDyingUnits(delta: number): void {
    const tier = this.qualityProfile.tier;
    for (let i = 0; i < this.dyingUnits.length; i += 1) {
      const slot = this.dyingUnits[i]!;
      if (!slot.active) continue;
      if (!slot.sprite || !slot.sprite.active || !slot.motion || !slot.shadow) {
        if (slot.shadow && slot.shadow.active) slot.shadow.destroy();
        if (slot.label && slot.label.active) slot.label.destroy();
        slot.active = false;
        slot.sprite = null;
        slot.shadow = null;
        slot.label = null;
        slot.motion = null;
        continue;
      }
      stepProceduralMotion(
        slot.sprite,
        slot.shadow,
        slot.motion,
        delta,
        slot.baseY,
        false,
        slot.facingDir,
        null,
        null,
        tier,
        false
      );
      if (isProceduralDeathDone(slot.motion)) {
        if (slot.sprite.active) slot.sprite.destroy();
        if (slot.shadow.active) slot.shadow.destroy();
        if (slot.label && slot.label.active) slot.label.destroy();
        slot.active = false;
        slot.sprite = null;
        slot.shadow = null;
        slot.label = null;
        slot.motion = null;
      }
    }
  }

  private clearDyingUnits(): void {
    for (let i = 0; i < this.dyingUnits.length; i += 1) {
      const slot = this.dyingUnits[i]!;
      if (!slot.active) continue;
      if (slot.sprite && slot.sprite.active) slot.sprite.destroy();
      if (slot.shadow && slot.shadow.active) slot.shadow.destroy();
      if (slot.label && slot.label.active) slot.label.destroy();
      slot.active = false;
      slot.sprite = null;
      slot.shadow = null;
      slot.label = null;
      slot.motion = null;
    }
  }

  private applyUnitBlockFeedback(
    sprite: Phaser.GameObjects.Sprite,
    knockbackDir: number,
    motion: ProceduralMotionState,
    guardAnimKey?: string,
    returnAnimKey?: string
  ): void {
    if (!sprite.active) return;
    triggerProceduralBlock(
      motion,
      knockbackDir,
      sprite.x,
      sprite.y - motion.heightOffsetY,
      this.battleParticlePool
    );
    audioSystem.playSfx('click');
    if (guardAnimKey && returnAnimKey) {
      this.playOneShotAnim(sprite, guardAnimKey, returnAnimKey);
    }
  }

  private applyUnitHitFeedback(
    sprite: Phaser.GameObjects.Sprite,
    shadow: Phaser.GameObjects.Image,
    knockbackDir: number,
    isGiant: boolean,
    hitAnimKey?: string,
    walkAnimKey?: string,
    motion?: ProceduralMotionState,
    restoreTint?: number
  ): void {
    if (!sprite.active) return;

    if (motion) {
      triggerProceduralHit(motion, knockbackDir, isGiant);
      this.battleParticlePool.spawnHitSparks(
        sprite.x,
        sprite.y - motion.heightOffsetY,
        knockbackDir,
        isGiant
      );
    } else {
      sprite.setTint(0xff9c9c);
      this.time.delayedCall(75, () => {
        if (!sprite.active) return;
        if (restoreTint !== undefined) {
          sprite.setTint(restoreTint);
        } else {
          sprite.clearTint();
        }
      });

      const kb = isGiant ? 5 : 8;
      if (knockbackDir !== 0) {
        sprite.x += knockbackDir * kb;
        if (shadow.active) shadow.x = sprite.x;
      }
    }

    audioSystem.playSfx('hit');
    if (hitAnimKey && walkAnimKey) {
      this.playOneShotAnim(sprite, hitAnimKey, walkAnimKey);
    }
    if (isGiant) {
      this.triggerSubtleShake('light');
    }
  }

  private resetProjectileKindStats(): void {
    this.projectileKindsFired.missile = 0;
    this.projectileKindsFired.scatter = 0;
    this.projectileKindsFired.homing = 0;
    this.projectileKindsFired.beam = 0;
    this.projectileKindsFired.orb = 0;
    this.projectileKindsFired.tracer = 0;
  }

  private recordProjectileFired(kind: ProjectileKind): void {
    this.projectileKindsFired[kind] += 1;
  }

  private spawnLaserBeam(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number = PALETTE_HEX.CYBER_CYAN,
    width = 3
  ): void {
    this.recordProjectileFired('beam');
    audioSystem.playSfx('laser');
    for (let i = 0; i < this.activeBeams.length; i += 1) {
      const b = this.activeBeams[i]!;
      if (!b.active) {
        b.active = true;
        b.x1 = x1;
        b.y1 = y1;
        b.x2 = x2;
        b.y2 = y2;
        b.color = color;
        b.width = width;
        b.lifeMs = 180;
        b.maxLifeMs = 180;
        return;
      }
    }
  }

  private resolveDefenderProjectileKind(
    def: BaseScene['liveDefenders'][number]
  ): Exclude<ProjectileKind, 'homing'> | 'homing' {
    if (def.vehicleSpec) {
      const vk = def.vehicleSpec.vehicleKind;
      if (vk === 'jet' || vk === 'tank' || vk === 'submarine_train') return 'missile';
      if (vk === 'helicopter') return 'homing';
      return 'tracer';
    }
    const wt = def.weaknessTypes;
    if (wt?.includes('lightning') || def.id === 'hero_h01' || def.id === 'hero_h04' || def.id === 'hero_zero') {
      return 'beam';
    }
    if (wt?.includes('artillery')) {
      return 'scatter';
    }
    if (wt?.includes('firearms') || wt?.includes('wind') || def.id === 'hero_h02' || def.id === 'hero_h07' || def.id === 'hero_hayabusa') {
      return 'tracer';
    }
    return 'orb';
  }

  private resolveEnemyProjectileKind(
    enemy: BaseScene['liveEnemies'][number]
  ): ProjectileKind {
    if (enemy.isGiantMonster) {
      return (enemy.attackCount ?? 0) % 2 === 1 ? 'scatter' : 'missile';
    }
    if (enemy.isOutpost) {
      return 'missile';
    }
    if (enemy.isTurretDefender) {
      return 'tracer';
    }
    if (enemy.isGiant) {
      return (enemy.attackCount ?? 0) % 2 === 0 ? 'beam' : 'missile';
    }
    if (enemy.isR1Villain) {
      const uid = enemy.unitId ?? '';
      if (uid === 'villain_v01' || uid === 'villain_v04' || uid === 'villain_v07' || uid === 'villain_v10') {
        return 'beam';
      }
      if (uid === 'villain_v02' || uid === 'villain_v05' || uid === 'villain_v08') {
        return 'tracer';
      }
      return 'orb';
    }
    return 'tracer';
  }

  private spawnStyledProjectile(params: {
    kind: Exclude<ProjectileKind, 'beam'>;
    fromSide: 'player' | 'enemy';
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    damage: number;
    tint?: number;
    scaleMult?: number;
    applyHeroTechEffects?: boolean;
    attackWeaknessTypes?: readonly BossWeaknessType[];
    pelletCount?: number;
    fromGiantMech?: boolean;
    attackerHeroId?: string;
    attackerHeroName?: string;
    attackerHeroAtk?: number;
  }): void {
    const {
      kind,
      fromSide,
      x,
      y,
      targetX,
      targetY,
      damage,
      tint,
      scaleMult = 1,
      applyHeroTechEffects,
      attackWeaknessTypes,
      fromGiantMech,
      attackerHeroId,
      attackerHeroName,
      attackerHeroAtk,
    } = params;
    const dx = targetX - x;
    const dy = targetY - y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const dir = dx >= 0 ? 1 : -1;
    const hasCombatSheet = this.textures.exists('fx-combat-sheet');

    if (kind === 'scatter') {
      const count = Phaser.Math.Clamp(params.pelletCount ?? 3, 3, 5);
      // 總傷害分攤，避免散射令 DPS 爆表
      const pelletDmg = Math.max(4, Math.round(damage / count));
      const baseAngle = Math.atan2(dy, dx);
      const spreadHalf = 0.24;
      const speed = fromSide === 'player' ? 350 : 285;
      const pelletTint =
        tint ?? (fromSide === 'player' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.AMBER_ORANGE);
      let firedAny = false;
      for (let i = 0; i < count; i += 1) {
        const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
        const ang = baseAngle + frac * spreadHalf * 2;
        const proj = this.acquirePooledProjectile(
          hasCombatSheet ? 'fx-combat-sheet' : 'fx-energy-orb',
          hasCombatSheet ? FX_COMBAT_FRAME.ENERGY_ORB : undefined
        );
        if (!proj) break;
        const sx = (hasCombatSheet ? 0.14 : 0.9) * scaleMult;
        const sy = (hasCombatSheet ? 0.08 : 0.55) * scaleMult;
        proj
          .setPosition(x, y)
          .setDepth(9510)
          .setScale(sx, sy)
          .setRotation(ang)
          .setTint(pelletTint)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.liveProjectiles.push({
          sprite: proj,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          fromSide,
          damage: pelletDmg,
          explosive: false,
          lifeMs: 1450,
          kind: 'scatter',
          applyHeroTechEffects,
          attackWeaknessTypes,
          fromGiantMech,
          attackerHeroId,
          attackerHeroName,
          attackerHeroAtk,
        });
        firedAny = true;
      }
      if (firedAny) {
        this.recordProjectileFired('scatter');
      }
      return;
    }

    if (kind === 'missile') {
      const proj = this.acquirePooledProjectile(
        hasCombatSheet ? 'fx-combat-sheet' : 'fx-missile',
        hasCombatSheet ? FX_COMBAT_FRAME.MISSILE : undefined
      );
      if (!proj) return;
      // 弧線彈道：計算拋物線初速，令飛彈呈明顯拱形飛向目標並帶小範圍爆炸
      const gravity = 320;
      const flightSec = Phaser.Math.Clamp(dist / 300, 0.42, 1.35);
      const vx = dx / flightSec;
      const vy = (dy - 0.5 * gravity * flightSec * flightSec) / flightSec;
      proj
        .setPosition(x, y)
        .setDepth(9512)
        .setScale((hasCombatSheet ? 0.24 : 1.0) * scaleMult)
        .setRotation(Math.atan2(vy, vx));
      if (tint !== undefined) {
        proj.setTint(tint);
      }
      this.liveProjectiles.push({
        sprite: proj,
        vx,
        vy,
        fromSide,
        damage,
        explosive: true,
        lifeMs: 2600,
        kind: 'missile',
        gravity,
        aoeRadiusPx: 68,
        smokeAccumMs: 0,
        applyHeroTechEffects,
        attackWeaknessTypes,
        fromGiantMech,
        attackerHeroId,
        attackerHeroName,
        attackerHeroAtk,
      });
      this.recordProjectileFired('missile');
      return;
    }

    if (kind === 'homing') {
      const proj = this.acquirePooledProjectile(
        hasCombatSheet ? 'fx-combat-sheet' : 'fx-missile',
        hasCombatSheet ? FX_COMBAT_FRAME.MISSILE : undefined
      );
      if (!proj) return;
      const speed = 290;
      const launchAngle = Math.atan2(dy - 55, dx);
      const vx = Math.cos(launchAngle) * speed;
      const vy = Math.sin(launchAngle) * speed;
      proj
        .setPosition(x, y)
        .setDepth(9512)
        .setScale((hasCombatSheet ? 0.22 : 0.95) * scaleMult)
        .setRotation(launchAngle)
        .setTint(tint ?? (fromSide === 'player' ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.ROYAL_PURPLE));
      this.liveProjectiles.push({
        sprite: proj,
        vx,
        vy,
        fromSide,
        damage,
        explosive: true,
        lifeMs: 2800,
        kind: 'homing',
        speedPx: speed,
        turnRateRadPerSec: 3.1,
        smokeAccumMs: 0,
        applyHeroTechEffects,
        attackWeaknessTypes,
        fromGiantMech,
        attackerHeroId,
        attackerHeroName,
        attackerHeroAtk,
      });
      this.recordProjectileFired('homing');
      return;
    }

    if (kind === 'tracer') {
      const hasTracerTex = this.textures.exists('fx-tracer');
      const proj = this.acquirePooledProjectile(
        hasTracerTex ? 'fx-tracer' : hasCombatSheet ? 'fx-combat-sheet' : 'fx-energy-orb',
        !hasTracerTex && hasCombatSheet ? FX_COMBAT_FRAME.ENERGY_ORB : undefined
      );
      if (!proj) return;
      const speed = fromSide === 'player' ? 430 : 350;
      const ang = Math.atan2(dy, dx);
      proj
        .setPosition(x, y)
        .setDepth(9506)
        .setRotation(ang)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(tint ?? (fromSide === 'player' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CRIMSON_RED));
      if (hasTracerTex) {
        proj.setScale(1.15 * scaleMult, 0.9 * scaleMult);
      } else {
        proj.setScale(0.22 * scaleMult, 0.055 * scaleMult);
      }
      this.liveProjectiles.push({
        sprite: proj,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        fromSide,
        damage,
        explosive: false,
        lifeMs: 1600,
        kind: 'tracer',
        applyHeroTechEffects,
        attackWeaknessTypes,
        fromGiantMech,
        attackerHeroId,
        attackerHeroName,
        attackerHeroAtk,
      });
      this.recordProjectileFired('tracer');
      return;
    }

    // orb（魔法／神秘能量球）
    const orb = this.createEnergyOrbSprite(
      x,
      y,
      dir,
      scaleMult,
      tint ?? (fromSide === 'player' ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.ROYAL_PURPLE)
    );
    if (!orb) return;
    const orbSpeed = fromSide === 'player' ? 280 : 245;
    const ang = Math.atan2(dy, dx);
    orb.setFlipX(false).setRotation(ang);
    this.liveProjectiles.push({
      sprite: orb,
      vx: Math.cos(ang) * orbSpeed,
      vy: Math.sin(ang) * orbSpeed,
      fromSide,
      damage,
      explosive: false,
      lifeMs: 2000,
      kind: 'orb',
      applyHeroTechEffects,
      attackWeaknessTypes,
      fromGiantMech,
      attackerHeroId,
      attackerHeroName,
      attackerHeroAtk,
    });
    this.recordProjectileFired('orb');
  }

  /**
   * 批22：依難度為本波敵軍分配戰術分工（輕鬆全 normal／普通少量分工／地獄全員分工）並建立頭頂簡短標籤
   */
  private assignEnemyTacticsForCurrentWave(): void {
    const isChapter1FirstWave =
      (this.missionId === 1 && this.wavesCleared === 0 && !this.liveWaveIsMidBoss) ||
      this.liveWaveIsEarlyMonster;
    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      const e = this.liveEnemies[i]!;
      if (e.combatUid === undefined) {
        e.combatUid = this.nextEnemyCombatUid;
        this.nextEnemyCombatUid += 1;
      }
      if (e.tacticState) continue;
      const isStationary = Boolean(e.isOutpost || e.isTurretDefender || e.isEnemyFacility);
      const role = isChapter1FirstWave
        ? 'normal'
        : assignTacticalRole(this.difficulty, i, e.isGiant, isStationary);
      e.tacticState = createEnemyTacticState(role);

      if (role !== 'normal') {
        const meta = TACTICAL_ROLE_META[role];
        const yOff = e.isGiantMonster ? 174 : e.isGiant ? 148 : e.isR1Villain ? 78 : 66;
        const badge = this.add
          .text(e.sprite.x, e.sprite.y - yOff, meta.shortLabel, {
            fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
            fontSize: '10px',
            fontStyle: 'bold',
            color: meta.colorCss,
            backgroundColor: 'rgba(13, 14, 21, 0.88)',
            padding: { x: 3, y: 1 },
          })
          .setOrigin(0.5, 1)
          .setDepth(4985)
          .setResolution(2);
        this.surfaceBattleLayer.add(badge);
        e.tacticBadge = badge;
      }
    }
  }

  private areHeroesPairComboPartners(idA: string, idB: string): boolean {
    for (let i = 0; i < HERO_PAIR_COMBOS.length; i += 1) {
      const c = HERO_PAIR_COMBOS[i]!;
      if (
        (c.memberIds[0] === idA && c.memberIds[1] === idB) ||
        (c.memberIds[0] === idB && c.memberIds[1] === idA)
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * 批22：英雄連攜技結算——兩名英雄短時間攻擊同一目標累積連攜值，滿即觸發額外傷害＋「連攜技!」橫幅＋雙人特效線
   */
  private handleHeroComboHit(
    heroId: string,
    heroName: string,
    heroAtk: number,
    target: BaseScene['liveEnemies'][number]
  ): void {
    if (!this.liveBattleActive || target.hp <= 0 || !target.sprite.active) return;
    if (target.combatUid === undefined) {
      target.combatUid = this.nextEnemyCombatUid;
      this.nextEnemyCombatUid += 1;
    }

    // 判斷是否有與該目標最近攻擊者構成 HERO_PAIR_COMBOS 羈絆
    const snapBefore = this.comboSystem.getSnapshot();
    const prevTracker = snapBefore.activeTrackers.find((t) => t.targetUid === target.combatUid);
    const isPartner =
      prevTracker !== undefined &&
      prevTracker.lastHeroId !== heroId &&
      this.areHeroesPairComboPartners(prevTracker.lastHeroId, heroId);

    const evt = this.comboSystem.recordHeroHit({
      heroId,
      heroName,
      heroAtk,
      targetUid: target.combatUid,
      nowMs: this.simTimeMs,
      isPairComboPartner: isPartner,
    });
    if (!evt) return;

    const bonusDealt = this.applyHeroTechHitToEnemy(
      target,
      evt.bonusDamage,
      false,
      null,
      undefined,
      true
    );

    const groundY = this.getSurfaceGroundY();
    const hitY = target.isEnemyFacility
      ? target.sprite.y - 24
      : target.flying
        ? target.sprite.y - 26
        : groundY - (target.isGiant ? 66 : 28);

    this.spawnDamageNumber(target.sprite.x, hitY - 22, bonusDealt, 'crit');
    this.spawnStatusPopup(target.sprite.x, hitY - 40, `★ ${evt.bannerTitle} +${bonusDealt}`, PALETTE.GOLD_BRIGHT);
    this.battleParticlePool.spawnSpecialBurst(
      target.sprite.x,
      hitY,
      PALETTE_HEX.GOLD_BRIGHT,
      PALETTE_HEX.CYBER_CYAN,
      target.isGiant
    );
    audioSystem.playSfx('special');

    // 雙人能量充能連動 pair_combo
    const defA = this.liveDefenders.find((d) => d.id === evt.heroAId && d.hp > 0 && d.sprite.active);
    const defB = this.liveDefenders.find((d) => d.id === evt.heroBId && d.hp > 0 && d.sprite.active);
    if (defA) defA.energy = Math.min(100, defA.energy + 15);
    if (defB) defB.energy = Math.min(100, defB.energy + 15);

    // 雙人特效線與閃光（繪製於既有 comboFxGraphics）
    const g = this.comboFxGraphics;
    g.clear();
    const ax = defA ? defA.sprite.x : target.sprite.x - 110;
    const ay = defA ? defA.sprite.y - 28 : hitY;
    const bx = defB ? defB.sprite.x : target.sprite.x - 70;
    const by = defB ? defB.sprite.y - 28 : hitY - 12;
    g.lineStyle(7, PALETTE_HEX.GOLD_BRIGHT, 0.55);
    g.lineBetween(ax, ay, target.sprite.x, hitY);
    g.lineStyle(7, PALETTE_HEX.CYBER_CYAN, 0.55);
    g.lineBetween(bx, by, target.sprite.x, hitY);
    g.lineStyle(2.5, PALETTE_HEX.PURE_WHITE, 0.96);
    g.lineBetween(ax, ay, target.sprite.x, hitY);
    g.lineBetween(bx, by, target.sprite.x, hitY);
    g.lineStyle(3.5, PALETTE_HEX.GOLD_BRIGHT, 0.92);
    g.strokeCircle(target.sprite.x, hitY, 34);
    this.time.delayedCall(280, () => {
      if (this.scene.isActive()) g.clear();
    });

    // 非阻斷式頂部橫幅「連攜技!」
    const vw = this.scale.width;
    const banner = this.trackOrigPresentationObject(
      this.add
        .container(vw * 0.5, 114)
        .setScrollFactor(0)
        .setDepth(9646)
        .setAlpha(0)
        .setScale(0.85)
    );
    const bg = this.add.graphics();
    bg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    bg.fillRoundedRect(-170, -24, 340, 48, 6);
    bg.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.96);
    bg.strokeRoundedRect(-170, -24, 340, 48, 6);
    const titleTxt = this.add
      .text(0, -8, `⚡ ${evt.bannerTitle} ⚡`, {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);
    const subTxt = this.add
      .text(0, 12, evt.subtitle, {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
        fontSize: '11px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);
    banner.add([bg, titleTxt, subTxt]);
    this.tweens.add({
      targets: banner,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 140,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!banner.active) return;
        this.tweens.add({
          targets: banner,
          alpha: 0,
          y: 92,
          delay: 680,
          duration: 240,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (banner.active) banner.destroy();
          },
        });
      },
    });
  }

  private spawnChainLightningArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number
  ): void {
    const midX = (x1 + x2) * 0.5;
    const midY = (y1 + y2) * 0.5 - 14 + (this.rng() - 0.5) * 18;
    const q1X = (x1 + midX) * 0.5;
    const q1Y = (y1 + midY) * 0.5 + (this.rng() - 0.5) * 14;
    const q2X = (midX + x2) * 0.5;
    const q2Y = (midY + y2) * 0.5 + (this.rng() - 0.5) * 14;

    for (let i = 0; i < this.activeLightningArcs.length; i += 1) {
      const a = this.activeLightningArcs[i]!;
      if (!a.active) {
        a.active = true;
        a.x1 = x1;
        a.y1 = y1;
        a.q1x = q1X;
        a.q1y = q1Y;
        a.mx = midX;
        a.my = midY;
        a.q2x = q2X;
        a.q2y = q2Y;
        a.x2 = x2;
        a.y2 = y2;
        a.color = color;
        a.lifeMs = 210;
        a.maxLifeMs = 210;
        return;
      }
    }
  }

  private spawnStatusPopup(x: number, y: number, label: string, color: string): void {
    const poolLen = this.damageNumberPool.length;
    if (poolLen === 0) return;

    let slot: PooledDamageNumber | undefined;
    for (let i = 0; i < poolLen; i += 1) {
      const candidate = this.damageNumberPool[i];
      if (candidate && !candidate.active) {
        slot = candidate;
        break;
      }
    }
    if (!slot) {
      slot = this.damageNumberPool[this.damageNumberCursor];
      this.damageNumberCursor = (this.damageNumberCursor + 1) % poolLen;
    }
    if (!slot) return;

    slot.active = true;
    slot.elapsedMs = 0;
    slot.x = x;
    slot.y = y;
    slot.vy = -38;
    slot.durationMs = 520;
    slot.baseScale = 0.85;
    slot.text.setText(label);
    slot.text.setColor(color);
    slot.text.setStroke(PALETTE.VOID_BLACK, 3);
    slot.text.setPosition(slot.x, slot.y);
    slot.text.setScale(0.95);
    slot.text.setAlpha(1);
    slot.text.setVisible(true);
  }

  private applyShieldAndHpDamage(
    target: { hp: number; shield: number },
    rawDamage: number,
    damageReductionPct: number
  ): number {
    const reduced = Math.max(1, Math.round(rawDamage * (1 - damageReductionPct)));
    let remaining = reduced;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, remaining);
      target.shield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      target.hp -= remaining;
    }
    return reduced;
  }

  private applyHeroTechHitToEnemy(
    enemy: BaseScene['liveEnemies'][number],
    rawDamage: number,
    applyHeroEffects: boolean,
    healer?: { hp: number; maxHp: number } | null,
    attackWeaknessTypes?: readonly BossWeaknessType[],
    isHeavyCounter = false
  ): number {
    const pHeroTech = this.playerHeroTechStats;
    const eHeroTech = this.enemyHeroTechStats;
    let dmg = rawDamage;
    let isCrit = false;
    let weaknessHit = false;

    const weatherAcc = this.weatherCitizenNews?.getWeatherSpec().accuracyMult ?? 1;
    if (weatherAcc < 1 && !isHeavyCounter && this.rng() > weatherAcc) {
      dmg = Math.max(1, Math.round(dmg * 0.3));
    }

    if (enemy.bossProfile && enemy.hp > 0) {
      const weaknesses = enemy.bossProfile.weaknesses;
      if (attackWeaknessTypes && attackWeaknessTypes.length > 0) {
        for (let wi = 0; wi < attackWeaknessTypes.length; wi += 1) {
          if (weaknesses.includes(attackWeaknessTypes[wi]!)) {
            weaknessHit = true;
            break;
          }
        }
      }
      if (!weaknessHit && applyHeroEffects) {
        if (
          (weaknesses.includes('fire') && pHeroTech.burnChance > 0) ||
          (weaknesses.includes('lightning') && pHeroTech.chainChance > 0) ||
          (weaknesses.includes('ice') && pHeroTech.freezeChance > 0) ||
          (weaknesses.includes('water') && pHeroTech.slowChance > 0) ||
          (weaknesses.includes('wind') && pHeroTech.moveSpeedPct > 0.05) ||
          (weaknesses.includes('firearms') && pHeroTech.gunAtkPct > 0.05) ||
          (weaknesses.includes('artillery') && pHeroTech.turretDamagePct > 0.05)
        ) {
          weaknessHit = true;
        }
      }
      if (weaknessHit) {
        dmg = Math.round(dmg * BOSS_WEAKNESS_BONUS_MULT);
      }
    }

    if (applyHeroEffects && pHeroTech.critChance > 0 && this.rng() < pHeroTech.critChance) {
      dmg = Math.round(dmg * pHeroTech.critMult);
      isCrit = true;
    }

    const effectiveEnemyDr = Math.max(0, eHeroTech.damageReductionPct * (1 - pHeroTech.armorPenPct));
    const dealt = this.applyShieldAndHpDamage(enemy, dmg, effectiveEnemyDr);
    const fxY = enemy.flying ? enemy.sprite.y - 26 : enemy.sprite.y - (enemy.isGiant ? 70 : 28);

    if (weaknessHit && enemy.bossProfile) {
      this.spawnStatusPopup(enemy.sprite.x, fxY - 26, `⚡ 弱點命中 +35%!`, PALETTE.GOLD_BRIGHT);
      this.spawnSparkBurst(enemy.sprite.x, fxY, true);
      if (!enemy.weaknessExposedShown) {
        enemy.weaknessExposedShown = true;
        audioSystem.playSfx('special');
        this.game.events.emit('cutscene:show', {
          header: `⚡ 弱點暴露 // ${enemy.bossProfile.name}`,
          lines: [enemy.bossProfile.weaknessExposedLine],
          durationMs: 2600,
          speakerSide: 'enemy',
        });
      }
    }

    if (enemy.bossProfile && enemy.telegraphState === 'charging' && enemy.hp > 0) {
      if (isHeavyCounter) {
        this.interruptBossTelegraph(enemy);
      } else if (weaknessHit) {
        enemy.telegraphCounterHits = (enemy.telegraphCounterHits ?? 0) + 1;
        if (enemy.telegraphCounterHits >= 2) {
          this.interruptBossTelegraph(enemy);
        }
      }
    }

    if (eHeroTech.thornsPct > 0 && healer && healer.hp > 0) {
      const reflected = Math.max(1, Math.round(dealt * eHeroTech.thornsPct * 0.6));
      healer.hp = Math.max(1, healer.hp - reflected);
    }

    if (isCrit) {
      this.spawnStatusPopup(enemy.sprite.x, fxY - 12, `暴擊 ${dealt}!`, PALETTE.GOLD_BRIGHT);
    }

    if (applyHeroEffects) {
      // 吸血
      if (pHeroTech.lifestealPct > 0) {
        const healAmt = Math.max(1, Math.round(dealt * pHeroTech.lifestealPct));
        const healTarget =
          healer ??
          this.liveDefenders.find((d) => !d.fusedHidden && d.hp > 0) ??
          (this.liveHeroMech && !this.liveHeroMech.launching ? this.liveHeroMech : null);
        if (healTarget && healTarget.hp > 0) {
          healTarget.hp = Math.min(healTarget.maxHp, healTarget.hp + healAmt);
        }
      }

      // 燃燒 DoT
      if (pHeroTech.burnChance > 0 && pHeroTech.burnDps > 0 && this.rng() < pHeroTech.burnChance) {
        enemy.burnMs = Math.max(enemy.burnMs, Math.max(2500, pHeroTech.burnDurationMs));
        enemy.burnDps = Math.max(enemy.burnDps, pHeroTech.burnDps);
      }

      // 緩速
      if (pHeroTech.slowChance > 0 && pHeroTech.slowPct > 0 && this.rng() < pHeroTech.slowChance) {
        enemy.slowMs = Math.max(enemy.slowMs, 2600);
        enemy.slowPct = Math.max(enemy.slowPct, pHeroTech.slowPct);
      }

      // 冰凍
      if (pHeroTech.freezeChance > 0 && this.rng() < pHeroTech.freezeChance) {
        const maxFreeze = enemy.isGiant || enemy.isOutpost ? 1100 : Math.max(1200, pHeroTech.freezeDurationMs);
        if (enemy.freezeMs <= 0) {
          this.spawnStatusPopup(enemy.sprite.x, fxY - 22, '冰凍!', PALETTE.CYBER_CYAN);
        }
        enemy.freezeMs = Math.max(enemy.freezeMs, maxFreeze);
      }

      // 連鎖閃電（零熱迴圈陣列配置：線性掃描範圍內目標）
      if (pHeroTech.chainChance > 0 && pHeroTech.chainTargets > 0 && this.rng() < pHeroTech.chainChance) {
        let prevX = enemy.sprite.x;
        let prevY = fxY;
        const chainDmg = Math.max(4, Math.round(dealt * Math.max(0.35, pHeroTech.chainDmgPct)));
        let chainedCount = 0;
        for (let ci = 0; ci < this.liveEnemies.length && chainedCount < pHeroTech.chainTargets; ci += 1) {
          const nextTarget = this.liveEnemies[ci]!;
          if (
            nextTarget === enemy ||
            nextTarget.hp <= 0 ||
            !nextTarget.sprite.active ||
            Math.abs(nextTarget.sprite.x - enemy.sprite.x) > 340
          ) {
            continue;
          }
          const nextY = nextTarget.flying
            ? nextTarget.sprite.y - 26
            : nextTarget.sprite.y - (nextTarget.isGiant ? 66 : 26);
          this.spawnChainLightningArc(prevX, prevY, nextTarget.sprite.x, nextY, PALETTE_HEX.GOLD_BRIGHT);
          this.applyShieldAndHpDamage(nextTarget, chainDmg, eHeroTech.damageReductionPct);
          this.spawnSparkBurst(nextTarget.sprite.x, nextY, false);
          prevX = nextTarget.sprite.x;
          prevY = nextY;
          chainedCount += 1;
        }
        if (chainedCount > 0) {
          this.spawnStatusPopup(enemy.sprite.x, fxY - 28, `⚡連鎖×${chainedCount}`, PALETTE.GOLD_BRIGHT);
        }
      }
    }

    return dealt;
  }

  private applyHeroTechHitToPlayerTarget(
    target: {
      sprite: Phaser.GameObjects.Sprite;
      hp: number;
      maxHp: number;
      shield: number;
      burnMs: number;
      burnDps: number;
      slowMs: number;
      slowPct: number;
      freezeMs: number;
    },
    mitigatedBaseDamage: number,
    isGiantMech: boolean
  ): number {
    const pHeroTech = this.playerHeroTechStats;
    const eHeroTech = this.enemyHeroTechStats;
    let dmg = mitigatedBaseDamage;
    let isCrit = false;

    if (eHeroTech.critChance > 0 && this.rng() < eHeroTech.critChance) {
      dmg = Math.round(dmg * eHeroTech.critMult);
      isCrit = true;
    }

    const eqDefPct = getEquippedModifiers(this.equipmentState, isGiantMech ? 'giant' : 'hero').defPct;
    const effectivePlayerDr = Phaser.Math.Clamp(
      pHeroTech.damageReductionPct * (1 - eHeroTech.armorPenPct) + eqDefPct * 0.55,
      -0.35,
      0.75
    );
    const dealt = this.applyShieldAndHpDamage(target, dmg, effectivePlayerDr);
    const fxY = target.sprite.y - (isGiantMech ? 72 : 28);

    // 裝甲反傷：反彈傷害予最近敵軍
    if (pHeroTech.thornsPct > 0 && this.liveEnemies.length > 0) {
      const nearestEnemy = this.liveEnemies.find((e) => e.hp > 0 && e.sprite.active);
      if (nearestEnemy) {
        const thornsDmg = Math.max(1, Math.round(dealt * pHeroTech.thornsPct));
        this.applyShieldAndHpDamage(nearestEnemy, thornsDmg, 0);
      }
    }

    if (isCrit) {
      this.spawnStatusPopup(target.sprite.x, fxY - 12, `敵暴擊 ${dealt}!`, PALETTE.CRIMSON_RED);
    }

    // 敵方吸血
    if (eHeroTech.lifestealPct > 0 && this.liveEnemies.length > 0) {
      const healAmt = Math.max(1, Math.round(dealt * eHeroTech.lifestealPct));
      const enemyHealer = this.liveEnemies.find((e) => e.hp > 0 && e.hp < e.maxHp);
      if (enemyHealer) {
        enemyHealer.hp = Math.min(enemyHealer.maxHp, enemyHealer.hp + healAmt);
      }
    }

    // 敵方燃燒
    if (eHeroTech.burnChance > 0 && eHeroTech.burnDps > 0 && this.rng() < eHeroTech.burnChance) {
      target.burnMs = Math.max(target.burnMs, Math.max(2500, eHeroTech.burnDurationMs));
      target.burnDps = Math.max(target.burnDps, eHeroTech.burnDps);
    }

    // 敵方緩速
    if (eHeroTech.slowChance > 0 && eHeroTech.slowPct > 0 && this.rng() < eHeroTech.slowChance) {
      target.slowMs = Math.max(target.slowMs, 2400);
      target.slowPct = Math.max(target.slowPct, eHeroTech.slowPct);
    }

    // 敵方冰凍
    if (eHeroTech.freezeChance > 0 && this.rng() < eHeroTech.freezeChance) {
      const maxFreeze = isGiantMech ? 900 : Math.min(1400, Math.max(1000, eHeroTech.freezeDurationMs));
      if (target.freezeMs <= 0) {
        this.spawnStatusPopup(target.sprite.x, fxY - 20, '遭冰凍!', PALETTE.SILVER_MIST);
      }
      target.freezeMs = Math.max(target.freezeMs, maxFreeze);
    }

    // 敵方連鎖閃電
    if (eHeroTech.chainChance > 0 && eHeroTech.chainTargets > 0 && this.rng() < eHeroTech.chainChance) {
      const chainDmg = Math.max(3, Math.round(dealt * Math.max(0.3, eHeroTech.chainDmgPct)));
      let chained = 0;
      for (const other of this.liveDefenders) {
        if (other === target || other.hp <= 0 || !other.sprite.active || other.fusedHidden) continue;
        if (Math.abs(other.sprite.x - target.sprite.x) <= 280) {
          this.spawnChainLightningArc(
            target.sprite.x,
            fxY,
            other.sprite.x,
            other.sprite.y - 26,
            PALETTE_HEX.ROYAL_PURPLE
          );
          this.applyShieldAndHpDamage(other, chainDmg, pHeroTech.damageReductionPct);
          chained += 1;
          if (chained >= eHeroTech.chainTargets) break;
        }
      }
    }

    return dealt;
  }

  private tickUnitStatusesAndRegen(
    unit: {
      sprite: Phaser.GameObjects.Sprite;
      hp: number;
      maxHp: number;
      shield: number;
      maxShield: number;
      burnMs: number;
      burnDps: number;
      burnTickAccumMs: number;
      slowMs: number;
      slowPct: number;
      freezeMs: number;
    },
    regenPctPerSec: number,
    shieldRegenPctPerSec: number,
    delta: number,
    isEnemyTurret = false
  ): void {
    const dt = delta / 1000;
    if (regenPctPerSec > 0 && unit.hp > 0 && unit.hp < unit.maxHp) {
      unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * regenPctPerSec * dt);
    }
    if (
      shieldRegenPctPerSec > 0 &&
      unit.hp > 0 &&
      unit.maxShield > 0 &&
      unit.shield < unit.maxShield
    ) {
      unit.shield = Math.min(
        unit.maxShield,
        unit.shield + unit.maxShield * shieldRegenPctPerSec * dt
      );
    }

    if (unit.burnMs > 0) {
      unit.burnMs = Math.max(0, unit.burnMs - delta);
      unit.burnTickAccumMs += delta;
      if (unit.burnTickAccumMs >= 500) {
        unit.burnTickAccumMs -= 500;
        const burnTickDmg = Math.max(1, Math.round(unit.burnDps * 0.5));
        this.applyShieldAndHpDamage(unit, burnTickDmg, 0);
        this.spawnSparkBurst(unit.sprite.x, unit.sprite.y - 26, false);
      }
    } else {
      unit.burnTickAccumMs = 0;
    }

    if (unit.slowMs > 0) {
      unit.slowMs = Math.max(0, unit.slowMs - delta);
      if (unit.slowMs <= 0) unit.slowPct = 0;
    }

    if (unit.freezeMs > 0) {
      unit.freezeMs = Math.max(0, unit.freezeMs - delta);
      if (unit.sprite.active) {
        unit.sprite.setTint(0x88e8ff);
      }
      if (unit.freezeMs <= 0 && unit.sprite.active) {
        if (isEnemyTurret) unit.sprite.setTint(0xff9999);
        else unit.sprite.clearTint();
      }
    }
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
      // 敵軍血條與紅光陣營輪廓環（含反攻目標：敵方前線據點、防禦砲塔與地下剖面設施）
      for (const e of this.liveEnemies) {
        if (!e.sprite.active) continue;
        const rimW = e.isOutpost || e.isGiantMonster ? 72 : e.isGiant ? 58 : 30;
        const rimH = e.isOutpost || e.isGiant ? 16 : 9;
        this.battleHpGraphics.lineStyle(1.5, PALETTE_HEX.CRIMSON_RED, 0.55);
        this.battleHpGraphics.strokeEllipse(e.sprite.x, groundY + 1, rimW, rimH);
        const w = e.isOutpost
          ? 92
          : e.isEnemyFacility
            ? 68
            : e.isGiantMonster
              ? 76
              : e.isGiant
                ? 56
                : e.isTurretDefender
                  ? 34
                  : e.isR1Villain
                    ? 32
                    : 26;
        const h = e.isOutpost ? 7 : e.isGiantMonster ? 6 : e.isGiant || e.isEnemyFacility ? 5 : 4;
        const yOffset = e.isOutpost
          ? 106
          : e.isEnemyFacility
            ? 52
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
          : e.isEnemyFacility
            ? ratio < 0.4
              ? PALETTE_HEX.GOLD_BRIGHT
              : PALETTE_HEX.AMBER_ORANGE
            : ratio < 0.35
              ? PALETTE_HEX.AMBER_ORANGE
              : PALETTE_HEX.CRIMSON_RED;
        const barX = Math.round(e.sprite.x - w / 2);
        const barY = Math.round(e.sprite.y - yOffset);
        this.drawPixelHpBar(barX, barY, w, h, ratio, color);
        if (e.maxShield > 0 && e.shield > 0) {
          this.drawPixelHpBar(barX, barY - 4, w, 2, e.shield / e.maxShield, PALETTE_HEX.CYBER_CYAN);
        }
        if (e.burnMs > 0) {
          this.battleHpGraphics.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
          this.battleHpGraphics.fillRect(barX + w + 2, barY, 3, 3);
        }
        if (e.freezeMs > 0 || e.slowMs > 0) {
          this.battleHpGraphics.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
          this.battleHpGraphics.fillRect(barX - 5, barY, 3, 3);
        }
        if (e.tacticState && e.tacticState.role !== 'normal') {
          const tMeta = TACTICAL_ROLE_META[e.tacticState.role];
          this.battleHpGraphics.fillStyle(tMeta.colorHex, 1);
          this.battleHpGraphics.fillCircle(barX - 6, barY + Math.floor(h * 0.5), 3);
        }
      }

      // 我方英雄血條＋組合技能量條
      for (const d of this.liveDefenders) {
        if (!d.sprite.active || d.fusedHidden) continue;
        this.battleHpGraphics.lineStyle(1.5, 0xb8ecff, 0.55);
        this.battleHpGraphics.strokeEllipse(d.sprite.x, groundY + 1, 30, 9);
        const w = 28;
        const h = 4;
        const ratio = d.maxHp > 0 ? d.hp / d.maxHp : 0;
        const color =
          ratio < 0.3
            ? PALETTE_HEX.CRIMSON_RED
            : ratio < 0.55
              ? PALETTE_HEX.GOLD_BRIGHT
              : PALETTE_HEX.EMERALD_GREEN;
        const bx = Math.round(d.sprite.x - w / 2);
        const by = Math.round(d.sprite.y - 56);
        this.drawPixelHpBar(bx, by, w, h, ratio, color);
        if (d.maxShield > 0 && d.shield > 0) {
          this.drawPixelHpBar(bx, by - 4, w, 2, d.shield / d.maxShield, PALETTE_HEX.CYBER_CYAN);
        }
        if (d.burnMs > 0) {
          this.battleHpGraphics.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
          this.battleHpGraphics.fillRect(bx + w + 2, by, 3, 3);
        }
        if (d.freezeMs > 0 || d.slowMs > 0) {
          this.battleHpGraphics.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
          this.battleHpGraphics.fillRect(bx - 5, by, 3, 3);
        }
        if (d.isR1Hero) {
          this.drawPixelHpBar(
            bx,
            by + 5,
            w,
            2,
            d.energy / 100,
            d.energy >= 100 ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN
          );
        }
      }

      // 我方巨大機械人血條（合體期間額外顯示金色剩餘時間條）
      if (
        this.liveHeroMech &&
        !this.liveHeroMech.launching &&
        this.liveHeroMech.sprite.active &&
        this.liveHeroMech.sprite.visible
      ) {
        const m = this.liveHeroMech;
        this.battleHpGraphics.lineStyle(2, 0xb8ecff, 0.62);
        this.battleHpGraphics.strokeEllipse(m.sprite.x, groundY + 1, m.isGiantSheet ? 74 : 58, 16);
        const w = m.isFusedSentai ? 84 : m.isGiantSheet ? 72 : 56;
        const h = m.isGiantSheet ? 6 : 5;
        const ratio = m.maxHp > 0 ? m.hp / m.maxHp : 0;
        const color =
          ratio < 0.3
            ? PALETTE_HEX.CRIMSON_RED
            : m.isFusedSentai
              ? PALETTE_HEX.GOLD_BRIGHT
              : ratio < 0.55
                ? PALETTE_HEX.GOLD_BRIGHT
                : PALETTE_HEX.CYBER_CYAN;
        const mx = Math.round(m.sprite.x - w / 2);
        const my = Math.round(m.sprite.y - (m.isGiantSheet ? 158 : 136));
        this.drawPixelHpBar(mx, my, w, h, ratio, color);
        if (m.maxShield > 0 && m.shield > 0) {
          this.drawPixelHpBar(mx, my - 4, w, 2, m.shield / m.maxShield, PALETTE_HEX.PURE_WHITE);
        }
        if (this.sentaiFusionActive) {
          const durRatio =
            this.sentaiFusionRemainingMs / SENTAI_FUSION_CONFIG[this.faction].durationMs;
          this.drawPixelHpBar(mx, my - 9, w, 3, durRatio, PALETTE_HEX.AMBER_ORANGE);
        }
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

    // 地底入侵步兵血條與受傷基地人員血條（含陣營腳下輪廓環＋頭頂醒目紅警定位箭頭）
    if (this.undergroundInvaderUnits.length > 0) {
      const markerBob = Math.sin(this.simTimeMs * 0.012) * 3;
      for (const inv of this.undergroundInvaderUnits) {
        if (!inv.sprite.active || inv.hp <= 0) continue;
        this.battleHpGraphics.lineStyle(2, PALETTE_HEX.CRIMSON_RED, 0.85);
        this.battleHpGraphics.strokeEllipse(inv.sprite.x, inv.sprite.y + 1, 28, 9);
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
        // 入侵者位置醒目定位箭頭（紅底金邊倒三角）
        const tipY = Math.round(inv.sprite.y - 56 + markerBob);
        const cx = Math.round(inv.sprite.x);
        this.battleHpGraphics.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.96);
        this.battleHpGraphics.fillTriangle(cx - 6, tipY - 9, cx + 6, tipY - 9, cx, tipY);
        this.battleHpGraphics.lineStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.95);
        this.battleHpGraphics.strokeTriangle(cx - 6, tipY - 9, cx + 6, tipY - 9, cx, tipY);
      }
      for (const st of this.ambientStaff) {
        if (!st.sprite.active || !st.sprite.visible || st.hp <= 0) continue;
        if (st.reaction === 'engage' || st.isTemporaryHero) {
          this.battleHpGraphics.lineStyle(1.5, 0xb8ecff, 0.55);
          this.battleHpGraphics.strokeEllipse(st.sprite.x, st.sprite.y + 1, 26, 8);
        }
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

  private interruptBossTelegraph(boss: BaseScene['liveEnemies'][number]): void {
    if (boss.telegraphState !== 'charging') return;
    boss.telegraphState = 'idle';
    boss.telegraphRemainingMs = 0;
    boss.telegraphCounterHits = 0;
    boss.telegraphCooldownMs = boss.bossProfile?.telegraphCooldownMs ?? 5600;
    boss.freezeMs = Math.max(boss.freezeMs, 1400);
    const bonusCounterDmg = Math.max(24, Math.round(boss.maxHp * 0.06));
    this.applyShieldAndHpDamage(boss, bonusCounterDmg, 0);
    this.triggerGiantHitOrBlockAction(boss, false);

    const fxY = boss.sprite.y - (boss.isGiant ? 78 : 34);
    this.spawnStatusPopup(boss.sprite.x, fxY - 26, `★ 破招中斷 -${bonusCounterDmg}!`, PALETTE.CYBER_CYAN);
    this.spawnSparkBurst(boss.sprite.x, fxY, true);
    this.triggerSubtleShake('light');
    audioSystem.playSfx('special');
    this.lastMessage = `★ 破招成功！成功中斷【${boss.name}】大招並造成 ${bonusCounterDmg} 反擊傷害！`;
  }

  private spawnBossQuakeShockwaveRing(
    originX: number,
    groundY: number,
    maxRadius: number,
    colorHex: number
  ): void {
    const ring = this.add.graphics().setDepth(9538);
    this.surfaceBattleLayer.add(ring);
    const state = { radius: 22, alpha: 0.95 };
    this.tweens.add({
      targets: state,
      radius: maxRadius,
      alpha: 0,
      duration: 540,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        if (!ring.active) return;
        ring.clear();
        ring.lineStyle(5, colorHex, state.alpha);
        ring.strokeEllipse(originX, groundY - 6, state.radius * 2, Math.max(14, state.radius * 0.28));
        ring.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, state.alpha * 0.85);
        ring.strokeEllipse(
          originX,
          groundY - 6,
          state.radius * 1.45,
          Math.max(10, state.radius * 0.2)
        );
      },
      onComplete: () => {
        ring.destroy();
      },
    });
  }

  private spawnMonsterSwarmMinions(
    boss: BaseScene['liveEnemies'][number],
    groundY: number,
    count: number
  ): number {
    const existingSummons = this.liveEnemies.filter(
      (e) => e.isSummonedMinion && e.hp > 0 && e.sprite.active
    ).length;
    const canSpawn = Math.max(0, Math.min(count, 6 - existingSummons));
    if (canSpawn <= 0) return 0;

    const hasTrooperSheet = this.textures.exists('enemy-trooper-sheet');
    const minionTint = boss.variantTint ?? 0xe879f9;
    for (let i = 0; i < canSpawn; i += 1) {
      const mx = boss.sprite.x - 58 - i * 34;
      const mShadow = this.add
        .image(mx, groundY + 1, 'unit-shadow')
        .setOrigin(0.5, 0.5)
        .setScale(0.85);
      const mSpr = hasTrooperSheet
        ? this.add
            .sprite(mx, groundY, 'enemy-trooper-sheet', 0)
            .setOrigin(0.5, 1)
            .setDisplaySize(44, 48)
            .setTint(minionTint)
        : this.add
            .sprite(mx, groundY, 'enemy-trooper-0')
            .setOrigin(0.5, 1)
            .setScale(1.25)
            .setTint(minionTint);
      if (hasTrooperSheet) mSpr.play('enemy-trooper-ai-walk');
      else mSpr.play('enemy-trooper-walk');
      this.applyFactionOutlineGlow(mSpr, 'enemy', false);
      this.surfaceBattleLayer.add([mShadow, mSpr]);
      this.spawnSparkBurst(mx, groundY - 22, false);

      const mHp = Math.max(42, Math.round(boss.maxHp * 0.09));
      const mAtk = Math.max(12, Math.round(boss.atk * 0.28));
      this.liveEnemies.push({
        sprite: mSpr,
        shadow: mShadow,
        name: `母巢工蜂・${i + 1}號`,
        isGiant: false,
        isGiantMonster: false,
        isR1Villain: false,
        idleTextureKey: hasTrooperSheet ? 'enemy-trooper-sheet' : 'enemy-trooper-0',
        idleFrame: 0,
        walkAnimKey: hasTrooperSheet ? 'enemy-trooper-ai-walk' : 'enemy-trooper-walk',
        flying: false,
        hp: mHp,
        maxHp: mHp,
        shield: 0,
        maxShield: 0,
        atk: mAtk,
        speed: 62,
        fireCooldownMs: 900 + i * 160,
        rangePx: 120,
        motion: createProceduralMotionState(mSpr, mShadow, {
          isGiant: false,
          isFlying: false,
          hasWalkFrames: true,
          hasActionFrames: hasTrooperSheet,
          phaseOffset: 0.4 + i * 0.8,
          heightOffsetY: 22,
          baseTint: minionTint,
        }),
        burnMs: 0,
        burnDps: 0,
        burnTickAccumMs: 0,
        slowMs: 0,
        slowPct: 0,
        freezeMs: 0,
        variantTint: minionTint,
        isSummonedMinion: true,
      });
    }
    return canSpawn;
  }

  /**
   * 巨機打擊巨大怪獸時嘅部位／弱點打擊感回饋：
   * - 標記部位命中座標、高光閃爍、命中圓環＋火花、複用音效
   * - 每 3 次命中部位（或命中弱點）觸發「部位破甲」：額外傷害、削盾 35%、短暫硬直
   */
  private triggerGiantMechPartHitFeedback(
    enemy: BaseScene['liveEnemies'][number],
    dealt: number,
    hitX: number,
    dir: number,
    attackWeaknessTypes?: readonly BossWeaknessType[]
  ): void {
    if (!enemy.isGiantMonster || !enemy.sprite.active || enemy.hp <= 0) return;

    const partName = enemy.bossProfile?.weakPartName ?? '核心裝甲';
    const partRatio = enemy.bossProfile?.weakPartHeightRatio ?? 0.55;
    const partY = Math.round(enemy.sprite.y - enemy.sprite.displayHeight * partRatio);

    const weaknesses = enemy.bossProfile?.weaknesses ?? [];
    const hitWeakness = Boolean(
      attackWeaknessTypes?.some((w) => weaknesses.includes(w))
    );

    enemy.weakPartHits = (enemy.weakPartHits ?? 0) + 1;
    const isPartBreak = enemy.weakPartHits % 3 === 0 || (hitWeakness && enemy.weakPartHits % 2 === 0);

    // 部位受擊高光閃爍（保留變體著色；破部位保留金閃，普通弱點受擊用相乘紅閃避免全白過曝）
    const restoreTint = enemy.variantTint;
    if (isPartBreak) {
      enemy.sprite.setTintFill(PALETTE_HEX.GOLD_BRIGHT);
    } else {
      enemy.sprite.setTint(0xff9c9c);
    }
    this.time.delayedCall(isPartBreak ? 140 : 70, () => {
      if (!enemy.sprite.active) return;
      if (restoreTint !== undefined) {
        enemy.sprite.setTint(restoreTint);
      } else {
        enemy.sprite.clearTint();
      }
    });

    // 程序部位衝擊環
    const ring = this.add.graphics().setDepth(9552);
    this.surfaceBattleLayer.add(ring);
    const ringState = { r: 10, a: 1 };
    const ringColor = isPartBreak
      ? PALETTE_HEX.GOLD_BRIGHT
      : hitWeakness
        ? PALETTE_HEX.CYBER_CYAN
        : PALETTE_HEX.AMBER_ORANGE;
    this.tweens.add({
      targets: ringState,
      r: isPartBreak ? 54 : 32,
      a: 0,
      duration: isPartBreak ? 320 : 210,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        if (!ring.active) return;
        ring.clear();
        ring.lineStyle(isPartBreak ? 4 : 2.5, ringColor, ringState.a);
        ring.strokeCircle(hitX, partY, ringState.r);
      },
      onComplete: () => ring.destroy(),
    });

    this.spawnSparkBurst(hitX, partY, isPartBreak || hitWeakness);

    if (isPartBreak) {
      const bonusDmg = Math.max(20, Math.round(dealt * 0.25));
      if (enemy.shield > 0) {
        const stripped = Math.max(15, Math.round(enemy.shield * 0.35));
        enemy.shield = Math.max(0, enemy.shield - stripped);
      }
      const breakDealt = this.applyShieldAndHpDamage(enemy, bonusDmg, 0);
      enemy.freezeMs = Math.max(enemy.freezeMs, 650);
      this.spawnDamageNumber(hitX + dir * 10, partY - 14, breakDealt, 'crit');
      this.spawnStatusPopup(
        enemy.sprite.x,
        partY - 34,
        `💥 部位破甲【${partName}】!`,
        PALETTE.GOLD_BRIGHT
      );
      this.triggerSubtleShake('heavy');
      audioSystem.playSfx('explosion');
      audioSystem.playSfx('special');
    } else {
      this.spawnStatusPopup(
        enemy.sprite.x,
        partY - 22,
        hitWeakness ? `⚡ 弱點部位【${partName}】` : `🎯 命中【${partName}】`,
        hitWeakness ? PALETTE.GOLD_BRIGHT : PALETTE.CYBER_CYAN
      );
      audioSystem.playSfx(hitWeakness ? 'special' : 'hit');
    }
  }

  private executeBossTelegraphedSkill(
    boss: BaseScene['liveEnemies'][number],
    groundY: number
  ): void {
    const pattern = boss.telegraphPattern ?? 'spread_barrage';
    const targetX = boss.telegraphTargetX ?? boss.sprite.x - 180;
    const dir: 1 | -1 = targetX >= boss.sprite.x ? 1 : -1;
    const originX = boss.sprite.x + dir * (boss.isGiant ? 48 : 20);
    const originY = groundY - (boss.isGiant ? 72 : 28);
    const phaseMult = boss.bossPhase === 3 ? 1.25 : boss.bossPhase === 2 ? 1.12 : 1.0;
    const skillDmg = Math.max(16, Math.round(boss.atk * 0.55 * phaseMult));

    if (boss.actionSpec) {
      this.playGiantActionAnim(boss.sprite, boss.actionSpec.specialAnimKey, 'high');
    } else if (boss.heroActionSpec) {
      this.playGiantActionAnim(boss.sprite, boss.heroActionSpec.anims.special, 'high');
    }
    audioSystem.playSfx('explosion');
    this.triggerSubtleShake('heavy');

    if (pattern === 'quake_shockwave') {
      const waveCount = boss.bossPhase === 3 ? 2 : 1;
      const shockRadius = boss.bossPhase === 3 ? 340 : 275;
      const shockColor = boss.variantAuraColor ?? PALETTE_HEX.CYBER_CYAN;
      this.spawnBossQuakeShockwaveRing(boss.sprite.x, groundY, shockRadius, shockColor);
      if (waveCount > 1) {
        this.time.delayedCall(200, () => {
          if (boss.sprite.active) {
            this.spawnBossQuakeShockwaveRing(
              boss.sprite.x,
              groundY,
              shockRadius + 45,
              PALETTE_HEX.GOLD_BRIGHT
            );
          }
        });
      }
      this.spawnStatusPopup(
        boss.sprite.x,
        originY - 32,
        boss.bossPhase === 3 ? '💥 終焉晶核大地震！' : '💥 結晶地裂震波！',
        PALETTE.CYBER_CYAN
      );
      const quakeDmg = Math.round(skillDmg * (boss.bossPhase === 3 ? 1.15 : 0.95));
      for (const d of this.liveDefenders) {
        if (d.fusedHidden || d.hp <= 0 || d.flying) continue;
        if (Math.abs(d.sprite.x - boss.sprite.x) <= shockRadius) {
          const dealt = this.applyHeroTechHitToPlayerTarget(d, quakeDmg, false);
          this.spawnDamageNumber(d.sprite.x, d.sprite.y - 44, dealt, 'enemy');
          d.sprite.x -= 16;
          d.shadow.x = d.sprite.x;
        }
      }
      if (
        this.liveHeroMech &&
        !this.liveHeroMech.launching &&
        this.liveHeroMech.sprite.active &&
        Math.abs(this.liveHeroMech.sprite.x - boss.sprite.x) <= shockRadius + 30
      ) {
        const dealt = this.applyHeroTechHitToPlayerTarget(this.liveHeroMech, quakeDmg, true);
        this.spawnDamageNumber(
          this.liveHeroMech.sprite.x,
          this.liveHeroMech.sprite.y - 96,
          dealt,
          'enemy'
        );
        this.triggerGiantHitOrBlockAction(this.liveHeroMech);
      }
      return;
    }

    if (pattern === 'aegis_barrier') {
      const shieldAdd = Math.max(90, Math.round(boss.maxHp * 0.22));
      boss.shield += shieldAdd;
      boss.maxShield = Math.max(boss.maxShield, boss.shield);
      this.spawnBossQuakeShockwaveRing(
        boss.sprite.x,
        groundY - 24,
        145,
        boss.variantAuraColor ?? PALETTE_HEX.CYBER_CYAN
      );
      this.spawnStatusPopup(
        boss.sprite.x,
        originY - 36,
        `🛡 稜鏡結晶護盾 +${shieldAdd}！`,
        PALETTE.CYBER_CYAN
      );
      audioSystem.playSfx('special');
      this.lastMessage = `🛡 【${boss.name}】展開稜鏡結晶護盾（+${shieldAdd} 護盾）！巨機破甲可快速削盾！`;
      return;
    }

    if (pattern === 'summon_swarm') {
      const wantCount = boss.bossPhase === 3 ? 3 : 2;
      const spawned = this.spawnMonsterSwarmMinions(boss, groundY, wantCount);
      this.spawnBossQuakeShockwaveRing(
        boss.sprite.x,
        groundY,
        165,
        boss.variantAuraColor ?? PALETTE_HEX.ROYAL_PURPLE
      );
      this.spawnStatusPopup(
        boss.sprite.x,
        originY - 36,
        spawned > 0 ? `👾 母巢召喚 ${spawned} 隻幼蟲！` : '👾 母巢衝擊波！',
        PALETTE.GOLD_BRIGHT
      );
      audioSystem.playSfx('alert');
      if (boss.bossPhase === 3) {
        boss.frenzyRemainingMs = Math.max(boss.frenzyRemainingMs ?? 0, 5000);
      }
      this.lastMessage =
        spawned > 0
          ? `👾 【${boss.name}】孵化 ${spawned} 隻母巢工蜂增援戰場！`
          : `👾 【${boss.name}】母巢能量震盪！`;
      return;
    }

    if (pattern === 'frenzy_enrage') {
      boss.frenzyRemainingMs = 7000;
      const curPhaseSpec = boss.bossProfile?.phases.find((p) => p.phase === boss.bossPhase);
      const baseAtk = Math.round((boss.bossBaseAtk ?? boss.atk) * (curPhaseSpec?.atkMult ?? 1));
      const baseSpd = Math.round((boss.bossBaseSpeed ?? boss.speed) * (curPhaseSpec?.speedMult ?? 1));
      boss.atk = Math.round(baseAtk * 1.3);
      boss.speed = Math.round(baseSpd * 1.28);
      this.spawnBossQuakeShockwaveRing(boss.sprite.x, groundY, 210, PALETTE_HEX.CRIMSON_RED);
      this.spawnStatusPopup(boss.sprite.x, originY - 38, '🔥 噬核狂暴覺醒 (7秒)！', PALETTE.CRIMSON_RED);
      audioSystem.playSfx('alarm_critical');
      // 狂暴爆發即時對近距離目標造成衝擊
      for (const d of this.liveDefenders) {
        if (d.fusedHidden || d.hp <= 0) continue;
        if (Math.abs(d.sprite.x - boss.sprite.x) <= 150) {
          const dealt = this.applyHeroTechHitToPlayerTarget(d, Math.round(skillDmg * 0.9), false);
          this.spawnDamageNumber(d.sprite.x, d.sprite.y - 44, dealt, 'enemy');
        }
      }
      if (
        this.liveHeroMech &&
        !this.liveHeroMech.launching &&
        this.liveHeroMech.sprite.active &&
        Math.abs(this.liveHeroMech.sprite.x - boss.sprite.x) <= 165
      ) {
        const dealt = this.applyHeroTechHitToPlayerTarget(
          this.liveHeroMech,
          Math.round(skillDmg * 0.95),
          true
        );
        this.spawnDamageNumber(
          this.liveHeroMech.sprite.x,
          this.liveHeroMech.sprite.y - 96,
          dealt,
          'enemy'
        );
        this.triggerGiantHitOrBlockAction(this.liveHeroMech);
      }
      this.lastMessage = `🔥 【${boss.name}】進入狂暴狀態，攻擊力與移速大幅暴增！`;
      return;
    }

    if (pattern === 'spread_barrage') {
      const count = boss.bossPhase === 3 ? 5 : 3;
      for (let i = 0; i < count; i += 1) {
        const spread = (i - (count - 1) * 0.5) * 34;
        const orb = this.createEnergyOrbSprite(
          originX,
          originY + spread * 0.35,
          dir,
          boss.isGiant ? 1.45 : 1.1,
          PALETTE_HEX.AMBER_ORANGE
        );
        if (!orb) continue;
        this.liveProjectiles.push({
          sprite: orb,
          vx: dir * 285,
          vy: spread * 0.65,
          fromSide: 'enemy',
          damage: skillDmg,
          explosive: true,
          lifeMs: 2200,
          kind: 'orb',
        });
      }
      return;
    }

    if (pattern === 'laser_sweep') {
      const beamEndX = originX + dir * 320;
      this.spawnLaserBeam(originX, originY, beamEndX, groundY - 26);
      this.spawnSurfaceExplosion(targetX, groundY - 24, true);
      for (const d of this.liveDefenders) {
        if (d.fusedHidden || d.hp <= 0) continue;
        if (Math.abs(d.sprite.x - targetX) <= 130) {
          const dealt = this.applyHeroTechHitToPlayerTarget(d, skillDmg, false);
          this.spawnDamageNumber(d.sprite.x, d.sprite.y - 44, dealt, 'enemy');
        }
      }
      if (
        this.liveHeroMech &&
        !this.liveHeroMech.launching &&
        this.liveHeroMech.sprite.active &&
        Math.abs(this.liveHeroMech.sprite.x - targetX) <= 150
      ) {
        const dealt = this.applyHeroTechHitToPlayerTarget(this.liveHeroMech, skillDmg, true);
        this.spawnDamageNumber(this.liveHeroMech.sprite.x, this.liveHeroMech.sprite.y - 96, dealt, 'enemy');
        this.triggerGiantHitOrBlockAction(this.liveHeroMech);
      }
      return;
    }

    if (pattern === 'charge_rush') {
      const rushDist = Math.min(130, Math.abs(boss.sprite.x - targetX) * 0.55);
      boss.sprite.x += dir * rushDist;
      boss.shadow.x = boss.sprite.x;
      this.spawnSurfaceExplosion(boss.sprite.x + dir * 24, groundY - 22, true);
      for (const d of this.liveDefenders) {
        if (d.fusedHidden || d.hp <= 0) continue;
        if (Math.abs(d.sprite.x - boss.sprite.x) <= 115) {
          const dealt = this.applyHeroTechHitToPlayerTarget(d, Math.round(skillDmg * 1.1), false);
          this.spawnDamageNumber(d.sprite.x, d.sprite.y - 44, dealt, 'enemy');
        }
      }
      if (
        this.liveHeroMech &&
        !this.liveHeroMech.launching &&
        this.liveHeroMech.sprite.active &&
        Math.abs(this.liveHeroMech.sprite.x - boss.sprite.x) <= 135
      ) {
        const dealt = this.applyHeroTechHitToPlayerTarget(
          this.liveHeroMech,
          Math.round(skillDmg * 1.1),
          true
        );
        this.spawnDamageNumber(this.liveHeroMech.sprite.x, this.liveHeroMech.sprite.y - 96, dealt, 'enemy');
        this.triggerGiantHitOrBlockAction(this.liveHeroMech);
      }
      return;
    }

    // meteor_rain / gravity_crush: 多點高空落彈或重力衝擊環
    const drops = pattern === 'meteor_rain' ? (boss.bossPhase === 3 ? 4 : 3) : 2;
    for (let k = 0; k < drops; k += 1) {
      const dropX = targetX + (k - (drops - 1) * 0.5) * 68;
      this.spawnSurfaceExplosion(dropX, groundY - 18, true);
      for (const d of this.liveDefenders) {
        if (d.fusedHidden || d.hp <= 0) continue;
        if (Math.abs(d.sprite.x - dropX) <= 68) {
          const dealt = this.applyHeroTechHitToPlayerTarget(d, skillDmg, false);
          this.spawnDamageNumber(d.sprite.x, d.sprite.y - 42, dealt, 'enemy');
        }
      }
      if (
        this.liveHeroMech &&
        !this.liveHeroMech.launching &&
        this.liveHeroMech.sprite.active &&
        Math.abs(this.liveHeroMech.sprite.x - dropX) <= 84
      ) {
        const dealt = this.applyHeroTechHitToPlayerTarget(this.liveHeroMech, skillDmg, true);
        this.spawnDamageNumber(this.liveHeroMech.sprite.x, this.liveHeroMech.sprite.y - 96, dealt, 'enemy');
        this.triggerGiantHitOrBlockAction(this.liveHeroMech);
      }
    }
  }

  private updateBossAIInLiveBattle(delta: number, groundY: number, entranceX: number): void {
    this.bossTelegraphGraphics.clear();
    let shownTelegraphLabel = false;

    const activeHeroMech =
      this.liveHeroMech &&
      !this.liveHeroMech.launching &&
      this.liveHeroMech.sprite.active &&
      this.liveHeroMech.sprite.visible
        ? this.liveHeroMech
        : null;

    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      const boss = this.liveEnemies[i]!;
      const profile = boss.bossProfile;
      if (!profile || boss.hp <= 0 || !boss.sprite.active) continue;

      // 0. 變體程序光環／護盾力場／狂暴狀態倒數渲染
      const gFx = this.bossTelegraphGraphics;
      const fxPulse = 0.5 + 0.5 * Math.sin(this.time.now * 0.012 + i);
      if (boss.frenzyRemainingMs && boss.frenzyRemainingMs > 0) {
        boss.frenzyRemainingMs = Math.max(0, boss.frenzyRemainingMs - delta);
        const rageCenterY = boss.sprite.y - (boss.isGiant ? 76 : 30);
        gFx.lineStyle(3.5, PALETTE_HEX.CRIMSON_RED, 0.55 + fxPulse * 0.4);
        gFx.strokeCircle(boss.sprite.x, rageCenterY, (boss.isGiant ? 68 : 34) + fxPulse * 10);
        if (boss.frenzyRemainingMs <= 0) {
          const curPhaseSpec = profile.phases.find((p) => p.phase === boss.bossPhase);
          boss.atk = Math.round((boss.bossBaseAtk ?? boss.atk) * (curPhaseSpec?.atkMult ?? 1));
          boss.speed = Math.round((boss.bossBaseSpeed ?? boss.speed) * (curPhaseSpec?.speedMult ?? 1));
        }
      } else if (boss.variantAuraColor !== undefined) {
        gFx.lineStyle(2.2, boss.variantAuraColor, 0.35 + fxPulse * 0.35);
        gFx.strokeEllipse(boss.sprite.x, groundY - 4, 138 + fxPulse * 14, 24);
      }
      if (boss.isGiantMonster && boss.shield > 0) {
        const shY = boss.sprite.y - 76;
        gFx.lineStyle(2.5, PALETTE_HEX.CYBER_CYAN, 0.5 + fxPulse * 0.35);
        gFx.strokeCircle(boss.sprite.x, shY, 64 + fxPulse * 4);
      }

      // 1. 檢查 HP 階段轉換（Phase 2 / Phase 3）
      const hpRatio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
      const curPhase = boss.bossPhase ?? 1;
      const maxPhases = boss.bossMaxPhases ?? 3;
      for (let pi = 0; pi < profile.phases.length; pi += 1) {
        const ph = profile.phases[pi]!;
        if (ph.phase <= maxPhases && curPhase < ph.phase && hpRatio <= ph.hpThresholdRatio) {
          boss.bossPhase = ph.phase;
          boss.atk = Math.round((boss.bossBaseAtk ?? boss.atk) * ph.atkMult);
          boss.speed = Math.round((boss.bossBaseSpeed ?? boss.speed) * ph.speedMult);
          if (boss.bossBaseFireCooldownMs) {
            boss.fireCooldownMs = Math.min(
              boss.fireCooldownMs,
              Math.round(boss.bossBaseFireCooldownMs * ph.fireCooldownMult)
            );
          }
          boss.telegraphCooldownMs = Math.min(boss.telegraphCooldownMs ?? 3000, 1600);
          const fxY = boss.sprite.y - (boss.isGiant ? 76 : 32);
          this.spawnSparkBurst(boss.sprite.x, fxY, true);
          this.battleParticlePool.spawnSpecialBurst(
            boss.sprite.x,
            fxY,
            PALETTE_HEX.CRIMSON_RED,
            PALETTE_HEX.GOLD_BRIGHT,
            true
          );
          this.triggerSubtleShake('heavy');
          audioSystem.playSfx('alarm_critical');
          const phasePayload: BossPhaseBannerPayload = {
            bossName: profile.name,
            phase: ph.phase,
            phaseTitle: ph.title,
            dialogueLine: ph.dialogueLine,
            weaknessSummary: formatBossWeaknesses(profile.weaknesses),
          };
          this.game.events.emit('boss:phaseChange', phasePayload);
          this.game.events.emit('cutscene:show', {
            header: `🔥 BOSS PHASE ${ph.phase} // ${ph.title}`,
            lines: [ph.dialogueLine],
            durationMs: 2800,
            speakerSide: 'enemy',
          });
          this.lastMessage = `🔥 【${profile.name}】進入 ${ph.title}！（速度與火力提升）`;
          break;
        }
      }

      // 2. 技能預警與大招倒數（冰凍／破招硬直期間暫停）
      if (boss.freezeMs > 0) continue;

      let targetX = entranceX + 60;
      const frontDef = this.liveDefenders.find((d) => !d.fusedHidden && d.hp > 0);
      if (frontDef) targetX = frontDef.sprite.x;
      else if (activeHeroMech) targetX = activeHeroMech.sprite.x;

      if (boss.telegraphState === 'charging') {
        boss.telegraphRemainingMs = Math.max(0, (boss.telegraphRemainingMs ?? 0) - delta);
        const totalDur = Math.max(400, boss.telegraphDurationMs ?? 1600);
        const progress = 1 - boss.telegraphRemainingMs / totalDur;
        const pulse = 0.5 + 0.5 * Math.sin(this.time.now * 0.022);
        const zoneX = boss.telegraphTargetX ?? targetX;
        const zoneW = boss.telegraphPattern === 'laser_sweep' ? 280 : 180;

        // 繪製地面紅色閃爍危險區＋Boss 蓄力警告光環＋倒數充能條
        const g = this.bossTelegraphGraphics;
        g.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.16 + pulse * 0.24);
        g.fillRect(zoneX - zoneW * 0.5, groundY - 14, zoneW, 18);
        g.lineStyle(2.5, PALETTE_HEX.GOLD_BRIGHT, 0.65 + pulse * 0.35);
        g.strokeRect(zoneX - zoneW * 0.5, groundY - 14, zoneW, 18);

        const bossCenterY = boss.sprite.y - (boss.isGiant ? 74 : 30);
        g.lineStyle(3, PALETTE_HEX.CRIMSON_RED, 0.7 + pulse * 0.3);
        g.strokeCircle(boss.sprite.x, bossCenterY, (boss.isGiant ? 58 : 30) * (1 - progress * 0.3));
        g.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.9);
        g.lineBetween(boss.sprite.x, bossCenterY, zoneX, groundY - 6);

        // Boss 頭頂蓄力進度條
        const barW = 86;
        const barX = Math.round(boss.sprite.x - barW * 0.5);
        const barY = Math.round(boss.sprite.y - (boss.isGiant ? 174 : 78));
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
        g.fillRect(barX - 1, barY - 1, barW + 2, 7);
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        g.fillRect(barX, barY, Math.round(barW * progress), 5);

        if (!shownTelegraphLabel) {
          shownTelegraphLabel = true;
          this.bossTelegraphText
            .setText(`⚠ 蓄力：【${boss.telegraphSkillName ?? profile.baseSkillName}】！弱點／組合技可破招！`)
            .setPosition(boss.sprite.x, barY - 4)
            .setVisible(true);
        }

        if (boss.telegraphRemainingMs <= 0) {
          boss.telegraphState = 'idle';
          boss.telegraphCounterHits = 0;
          const phaseCdFactor = boss.bossPhase === 3 ? 0.74 : boss.bossPhase === 2 ? 0.86 : 1;
          boss.telegraphCooldownMs = Math.round(profile.telegraphCooldownMs * phaseCdFactor);
          this.executeBossTelegraphedSkill(boss, groundY);
        }
      } else {
        boss.telegraphCooldownMs = Math.max(0, (boss.telegraphCooldownMs ?? 4500) - delta);
        if (boss.telegraphCooldownMs <= 0 && Math.abs(boss.sprite.x - targetX) <= boss.rangePx + 140) {
          const activePhaseSpec = profile.phases.find((p) => p.phase === boss.bossPhase);
          const dur = Math.max(
            1250,
            Math.round(profile.telegraphDurationMs * (boss.bossPhase === 3 ? 0.84 : boss.bossPhase === 2 ? 0.92 : 1))
          );
          boss.telegraphState = 'charging';
          boss.telegraphDurationMs = dur;
          boss.telegraphRemainingMs = dur;
          boss.telegraphCounterHits = 0;
          boss.telegraphTargetX = targetX;
          boss.telegraphSkillName = activePhaseSpec?.skillName ?? profile.baseSkillName;
          boss.telegraphPattern = activePhaseSpec?.skillPattern ?? profile.baseSkillPattern;
          boss.telegraphWarningText = activePhaseSpec?.telegraphWarning ?? profile.baseTelegraphWarning;
          audioSystem.playSfx('alert');

          const telePayload: BossTelegraphPayload = {
            bossName: profile.name,
            skillName: boss.telegraphSkillName,
            warningText: boss.telegraphWarningText,
            durationMs: dur,
            phase: boss.bossPhase ?? 1,
          };
          this.game.events.emit('boss:telegraph', telePayload);
        }
      }
    }

    if (!shownTelegraphLabel && this.bossTelegraphText.visible) {
      this.bossTelegraphText.setVisible(false);
    }
  }

  private resolveSurfaceFacilityTarget(enemyX: number): {
    kind: 'turret' | 'surface' | 'entrance';
    key: string;
    id: number;
    x: number;
    name: string;
    loss: number;
    maxHp: number;
  } {
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const leftSlotStart = centerTx - 11;
    const rightSlotStart = centerTx + 1;

    if (this.facilitySystem.turrets.length > 0) {
      let bestSlot = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let slot = 0; slot < this.facilitySystem.turrets.length; slot += 1) {
        const cx = ox + (rightSlotStart + slot) * tw + tw / 2;
        const d = Math.abs(enemyX - cx);
        if (d < bestDist) {
          bestDist = d;
          bestSlot = slot;
        }
      }
      const turret = this.facilitySystem.turrets[bestSlot]!;
      const def = TURRET_DEFS[turret.type];
      return {
        kind: 'turret',
        key: `turret-${turret.id}`,
        id: turret.id,
        x: ox + (rightSlotStart + bestSlot) * tw + tw / 2,
        name: def.name,
        loss: Math.max(100, Math.round(def.cost * 0.15)),
        maxHp: 120,
      };
    }

    if (this.facilitySystem.surface.length > 0) {
      let bestSlot = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      for (let slot = 0; slot < this.facilitySystem.surface.length; slot += 1) {
        const cx = ox + (leftSlotStart + slot) * tw + tw / 2;
        const d = Math.abs(enemyX - cx);
        if (d < bestDist) {
          bestDist = d;
          bestSlot = slot;
        }
      }
      const surf = this.facilitySystem.surface[bestSlot]!;
      const def = SURFACE_FACILITIES[surf.type];
      return {
        kind: 'surface',
        key: `surf-${surf.id}`,
        id: surf.id,
        x: ox + (leftSlotStart + bestSlot) * tw + tw / 2,
        name: def.name,
        loss: Math.max(150, Math.round(def.cost * 0.2)),
        maxHp: 140,
      };
    }

    return {
      kind: 'entrance',
      key: 'entrance',
      id: 0,
      x: ox + centerTx * tw,
      name: '秘密基地入口',
      loss: 300,
      maxHp: this.surfaceEntranceMaxHp,
    };
  }

  private damageSurfaceStructure(
    target: ReturnType<BaseScene['resolveSurfaceFacilityTarget']>,
    damage: number,
    groundY: number
  ): boolean {
    if (target.kind === 'entrance') {
      this.surfaceEntranceHp = Math.max(0, this.surfaceEntranceHp - damage);
      this.spawnDamageNumber(target.x, groundY - 64, damage, 'enemy');
      this.spawnSparkBurst(target.x, groundY - 34, true);
      this.spawnSurfaceExplosion(target.x, groundY - 26, this.surfaceEntranceHp <= 0);
      if (this.surfaceEntranceHp <= 0) {
        const hasMonster = this.liveEnemies.some((e) => e.isGiantMonster && e.hp > 0);
        this.weatherCitizenNews.onCityDamaged(
          Math.floor(this.gameHours / 24) + 1,
          target.name,
          true,
          hasMonster
        );
        const loss = Math.min(this.economySystem.state.funds, target.loss);
        if (loss > 0) {
          this.economySystem.addFunds(-loss);
        }
        audioSystem.playSfx('explosion');
        return true;
      }
      return false;
    }

    let state = this.surfaceFacilityHpMap.get(target.key);
    if (!state) {
      state = { hp: target.maxHp, maxHp: target.maxHp };
      this.surfaceFacilityHpMap.set(target.key, state);
    }
    state.hp = Math.max(0, state.hp - damage);
    const hpRatio = state.maxHp > 0 ? state.hp / state.maxHp : 0;
    this.playSurfaceStructureHitVisual(target.key, target.x, groundY, hpRatio, state.hp <= 0);
    this.spawnDamageNumber(target.x, groundY - 56, damage, 'enemy');
    this.spawnSparkBurst(target.x, groundY - 28, state.hp <= 0);
    this.spawnSurfaceExplosion(target.x, groundY - 22, state.hp <= 0);

    if (state.hp <= 0) {
      this.surfaceFacilityHpMap.delete(target.key);
      this.surfaceDamageVisuals.delete(target.key);
      this.playSurfaceStructureCollapseVisual(target.x, groundY);
      if (target.kind === 'turret') {
        const idx = this.facilitySystem.turrets.findIndex((t) => t.id === target.id);
        if (idx >= 0) {
          this.facilitySystem.turrets.splice(idx, 1);
          this.turretFireCooldowns.splice(idx, 1);
        }
      } else {
        const idx = this.facilitySystem.surface.findIndex((s) => s.id === target.id);
        if (idx >= 0) {
          this.facilitySystem.surface.splice(idx, 1);
        }
      }
      this.rebuildSurfaceVisuals();
      const loss = Math.min(this.economySystem.state.funds, target.loss);
      if (loss > 0) {
        this.economySystem.addFunds(-loss);
      }
      const hasMonster = this.liveEnemies.some((e) => e.isGiantMonster && e.hp > 0);
      this.weatherCitizenNews.onCityDamaged(
        Math.floor(this.gameHours / 24) + 1,
        target.name,
        true,
        hasMonster
      );
      this.adjustMorale(-3);
      audioSystem.playSfx('explosion');
      const pop = this.add
        .text(target.x, groundY - 66, `💥 ${target.name} 遭摧毀！-${loss}萬`, {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
          fontSize: '10px',
          color: PALETTE.CRIMSON_RED,
          backgroundColor: PALETTE.VOID_BLACK,
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 1)
        .setDepth(9570)
        .setResolution(2);
      this.tweens.add({
        targets: pop,
        y: pop.y - 24,
        alpha: 0,
        duration: 1400,
        ease: 'Cubic.easeOut',
        onComplete: () => pop.destroy(),
      });
      this.lastMessage = `💥 地面設施【${target.name}】遭敵軍摧毀！（損壞損失 -${loss.toLocaleString()} 萬，士氣 -3）`;
      this.emitHudState();
    }
    return false;
  }

  private updateLiveSurfaceBattle(delta: number): void {
    const dt = delta / 1000;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;
    const qualityTier = this.qualityProfile.tier;
    const camView = this.cameras.main.worldView;
    const viewLeft = camView.x - 120;
    const viewRight = camView.x + camView.width + 120;

    // 0. 推進合體／組合技／巨機換裝冷卻與解體條件判定（零熱迴圈配置）
    this.updateSurfaceCityDamageFx(delta);
    if (this.giantLoadoutSwitchCooldownMs > 0) {
      this.giantLoadoutSwitchCooldownMs = Math.max(0, this.giantLoadoutSwitchCooldownMs - delta);
    }
    if (this.sentaiFusionCooldownMs > 0) {
      this.sentaiFusionCooldownMs = Math.max(0, this.sentaiFusionCooldownMs - delta);
    }
    if (this.sentaiFinisherCooldownMs > 0) {
      this.sentaiFinisherCooldownMs = Math.max(0, this.sentaiFinisherCooldownMs - delta);
    }
    for (let i = 0; i < this.pairComboCooldownArr.length; i += 1) {
      const rem = this.pairComboCooldownArr[i]!;
      if (rem > 0) {
        this.pairComboCooldownArr[i] = rem > delta ? rem - delta : 0;
      }
    }
    if (this.sentaiFusionActive) {
      this.sentaiFusionRemainingMs -= delta;
      const spec = SENTAI_FUSION_CONFIG[this.faction];
      const lowHpDefuse =
        !this.liveHeroMech ||
        this.liveHeroMech.hp <= this.liveHeroMech.maxHp * spec.defuseHpThresholdRatio;
      if (lowHpDefuse) {
        this.triggerSentaiDefusion('low_hp');
      } else if (this.sentaiFusionRemainingMs <= 0) {
        this.triggerSentaiDefusion('timeout');
      }
    }

    let hasShieldTurret = false;
    for (let ti = 0; ti < this.facilitySystem.turrets.length; ti += 1) {
      if (this.facilitySystem.turrets[ti]?.type === 'shield') {
        hasShieldTurret = true;
        break;
      }
    }

    // 1. 地上砲台自動鎖定開火
    const pAtkSpeedDiv = 1 + this.playerHeroTechStats.attackSpeedPct;
    const eAtkSpeedDiv = 1 + this.enemyHeroTechStats.attackSpeedPct;

    // 0. 元素狀態與再生每幀結算（燃燒 DoT、緩速、冰凍、自動回血、護盾再生）
    for (const e of this.liveEnemies) {
      this.tickUnitStatusesAndRegen(
        e,
        this.enemyHeroTechStats.regenPctPerSec,
        this.enemyHeroTechStats.shieldRegenPctPerSec,
        delta,
        Boolean(e.isTurretDefender)
      );
    }
    for (const d of this.liveDefenders) {
      if (d.fusedHidden) continue;
      this.tickUnitStatusesAndRegen(
        d,
        this.playerHeroTechStats.regenPctPerSec,
        this.playerHeroTechStats.shieldRegenPctPerSec,
        delta,
        false
      );
    }
    if (this.liveHeroMech && !this.liveHeroMech.launching) {
      this.tickUnitStatusesAndRegen(
        this.liveHeroMech,
        this.playerHeroTechStats.regenPctPerSec,
        this.playerHeroTechStats.shieldRegenPctPerSec,
        delta,
        false
      );
    }

    // 1. 地上砲台自動鎖定開火（管理科技樹＋火砲天賦＋砲台裝備模組，封頂防膨脹）
    const turretManageBonuses = this.getManageTechBonuses();
    const turretEq = getEquippedModifiers(this.equipmentState, 'turret');
    const totalTurretDmgMult = Math.max(
      0.55,
      Math.min(
        MAX_TOTAL_TURRET_DMG_MULT,
        turretManageBonuses.turretDamageMult + this.playerHeroTechStats.turretDamagePct + turretEq.atkPct
      )
    );
    const weatherSpec = this.weatherCitizenNews.getWeatherSpec();
    const weatherVisionMult = weatherSpec.visionMult;
    const weatherMoveMult = weatherSpec.moveSpeedMult;
    const pTurretRangeMult =
      Math.max(0.6, 1 + this.playerHeroTechStats.turretRangePct + turretEq.rangePct) *
      weatherVisionMult;
    const totalTurretRateMult = Math.min(
      MAX_TOTAL_TURRET_RATE_MULT,
      turretManageBonuses.turretFireRateMult + this.playerHeroTechStats.turretFireRatePct
    );
    const turretEqCdMult = Math.max(0.5, 1 + turretEq.cooldownPct);
    for (let slot = 0; slot < this.facilitySystem.turrets.length; slot += 1) {
      const turret = this.facilitySystem.turrets[slot];
      if (!turret || turret.type === 'shield') continue;
      this.turretFireCooldowns[slot] = (this.turretFireCooldowns[slot] ?? 0) - delta;
      if ((this.turretFireCooldowns[slot] ?? 0) > 0 || this.liveEnemies.length === 0) continue;

      const turretX = ox + (centerTx + 1 + slot) * tw + tw / 2;
      const turretY = groundY - 40;
      const target = this.liveEnemies[0]!;
      const dx = target.sprite.x - turretX;
      const baseRangePx =
        turret.type === 'drill_bomb' ? 1400 : turret.type === 'missile' ? 620 : 440;
      const rangePx = Math.round(baseRangePx * pTurretRangeMult * weatherVisionMult);
      if (Math.abs(dx) > rangePx) continue;

      const dir = dx >= 0 ? 1 : -1;
      const hasAmmo = this.economySystem.state.ammo > 0;
      if (hasAmmo) {
        const savedAmmo =
          this.playerHeroTechStats.ammoSaveChance > 0 &&
          this.rng() < this.playerHeroTechStats.ammoSaveChance;
        if (!savedAmmo) {
          this.economySystem.state.ammo = Math.max(0, this.economySystem.state.ammo - 1);
        }
      }

      const baseDmg =
        turret.type === 'drill_bomb'
          ? 34
          : turret.type === 'missile'
            ? 24
            : turret.type === 'laser'
              ? 18
              : 12;
      const dmg = Math.max(1, Math.round(baseDmg * totalTurretDmgMult));
      this.triggerTurretRecoil(slot, dir);
      this.spawnMuzzleFlash(
        turretX + dir * 20,
        turretY - 2,
        dir,
        turret.type === 'missile' || turret.type === 'drill_bomb' ? 0.26 : 0.2
      );
      if (turret.type === 'laser') {
        const targetY = target.isEnemyFacility
          ? target.sprite.y - 24
          : target.flying
            ? target.sprite.y - 26
            : groundY - (target.isGiant ? 66 : 24);
        this.spawnLaserBeam(turretX, turretY, target.sprite.x, targetY);
        const dealt = this.applyHeroTechHitToEnemy(target, dmg, false, null, ['lightning']);
        this.spawnDamageNumber(target.sprite.x, targetY - 12, dealt, 'player');
        const isStationary = Boolean(
          target.isOutpost || target.isTurretDefender || target.isEnemyFacility
        );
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
          walkAnim,
          target.motion
        );
        this.triggerGiantHitOrBlockAction(target);
        this.spawnSparkBurst(target.sprite.x, targetY, target.isGiant);
        this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
      } else {
        const aimY = target.isEnemyFacility
          ? target.sprite.y - 24
          : target.flying
            ? target.sprite.y - 26
            : groundY - (target.isGiant ? 52 : 22);
        if (turret.type === 'missile') {
          this.spawnStyledProjectile({
            kind: 'homing',
            fromSide: 'player',
            x: turretX,
            y: turretY,
            targetX: target.sprite.x,
            targetY: aimY,
            damage: dmg,
            tint: PALETTE_HEX.CYBER_CYAN,
            attackWeaknessTypes: ['artillery'],
          });
        } else if (turret.type === 'drill_bomb') {
          this.spawnStyledProjectile({
            kind: 'missile',
            fromSide: 'player',
            x: turretX,
            y: turretY,
            targetX: target.sprite.x,
            targetY: aimY,
            damage: dmg,
            tint: PALETTE_HEX.AMBER_ORANGE,
            scaleMult: 1.15,
            attackWeaknessTypes: ['artillery'],
          });
        } else {
          // 機槍砲台：直射曳光彈為主，每第 3 輪改以 3 發散射壓制（傷害分攤）
          const useScatter = Math.floor(this.simTimeMs / 480 + slot) % 3 === 0;
          this.spawnStyledProjectile({
            kind: useScatter ? 'scatter' : 'tracer',
            fromSide: 'player',
            x: turretX,
            y: turretY,
            targetX: target.sprite.x,
            targetY: aimY,
            damage: dmg,
            pelletCount: 3,
            attackWeaknessTypes: ['firearms'],
          });
        }
        audioSystem.playSfx('click');
      }
      this.turretFireCooldowns[slot] = Math.round(
        ((turret.type === 'machine_gun' ? 480 : turret.type === 'laser' ? 850 : 1200) *
          (hasAmmo ? 1 : 1.6) *
          turretEqCdMult) /
          totalTurretRateMult
      );
    }

    const isBaseDefenseWave = !this.liveWaveIsCounterattack && !this.liveWaveIsEarlyMonster;
    const hasAnyAliveSurfaceAlly =
      this.liveDefenders.some((d) => d.hp > 0 && (d.sprite.active || d.fusedHidden)) ||
      (this.liveHeroMech !== null &&
        this.liveHeroMech.hp > 0 &&
        this.liveHeroMech.sprite.active);

    // 1.5 高空戰機空中掠襲＋俯衝光彈支援
    if (this.liveJet) {
      const j = this.liveJet;
      j.sprite.x += j.dir * 260 * dt;
      j.divingMs = Math.max(0, j.divingMs - delta);
      const diveOffset = j.divingMs > 0 ? Math.sin((j.divingMs / 450) * Math.PI) * 18 : 0;
      j.sprite.y = this.mapOriginY + 84 + Math.sin(this.simTimeMs * 0.005) * 10 + diveOffset;
      if (j.sprite.x > ox + 23 * tw) {
        j.dir = -1;
        j.sprite.setFlipX(true);
      } else if (j.sprite.x < ox + 1 * tw) {
        j.dir = 1;
        j.sprite.setFlipX(false);
      }
      const isStaticJetArt = j.sprite.texture.key === 'support-jet-art';
      if (isStaticJetArt && j.divingMs <= 0 && !this.tweens.isTweening(j.sprite)) {
        j.sprite.setAngle(j.dir * Math.cos(this.simTimeMs * 0.005) * 3.5);
      }
      j.fireCooldownMs -= delta;
      const target = !isBaseDefenseWave || hasAnyAliveSurfaceAlly ? this.liveEnemies[0] : undefined;
      if (
        target &&
        j.fireCooldownMs > 0 &&
        j.fireCooldownMs <= 450 &&
        j.divingMs <= 0 &&
        Math.abs(target.sprite.x - j.sprite.x) < 420
      ) {
        j.divingMs = 450;
        if (isStaticJetArt) {
          this.tweens.killTweensOf(j.sprite);
          this.tweens.add({
            targets: j.sprite,
            angle: j.dir * 13,
            duration: 210,
            yoyo: true,
            ease: 'Sine.easeInOut',
          });
        } else if (
          j.sprite instanceof Phaser.GameObjects.Sprite &&
          j.sprite.texture.key === 'hero-jet-sheet'
        ) {
          this.playOneShotAnim(j.sprite, 'hero-jet-ai-dive', 'hero-jet-ai-fly');
        }
      }
      if (target && j.fireCooldownMs <= 0 && Math.abs(target.sprite.x - j.sprite.x) < 380) {
        // 支援戰機必定發射弧線空對地飛彈（missile，唔准用能量球）
        const aimY = target.isEnemyFacility
          ? target.sprite.y - 24
          : target.flying
            ? target.sprite.y - 26
            : groundY - (target.isGiant ? 56 : 22);
        this.spawnStyledProjectile({
          kind: 'missile',
          fromSide: 'player',
          x: j.sprite.x + j.dir * 16,
          y: j.sprite.y + 10,
          targetX: target.sprite.x,
          targetY: aimY,
          damage: Math.round(22 * (1 + this.playerHeroTechStats.turretDamagePct * 0.5)),
          tint: PALETTE_HEX.GOLD_BRIGHT,
          scaleMult: 0.95,
          applyHeroTechEffects: true,
          attackWeaknessTypes: ['artillery'],
        });
        this.spawnMuzzleFlash(j.sprite.x + j.dir * 26, j.sprite.y + 8, j.dir, 0.18);
        if (isStaticJetArt) {
          this.tweens.killTweensOf(j.sprite);
          this.tweens.add({
            targets: j.sprite,
            angle: -j.dir * 6,
            duration: 120,
            yoyo: true,
            ease: 'Quad.easeOut',
          });
        } else if (
          j.sprite instanceof Phaser.GameObjects.Sprite &&
          j.sprite.texture.key === 'hero-jet-sheet'
        ) {
          this.playOneShotAnim(j.sprite, 'hero-jet-ai-fire', 'hero-jet-ai-fly');
        }
        j.fireCooldownMs = 1150;
      }
    }

    // 1.6 我方巨大機械人推進＋依換裝形態執行專屬攻擊（近戰重裝／遠程炮擊／飛行高速）
    if (
      this.liveHeroMech &&
      this.liveHeroMech.hp > 0 &&
      !this.liveHeroMech.launching &&
      this.liveHeroMech.sprite.active &&
      this.liveHeroMech.sprite.visible
    ) {
      const m = this.liveHeroMech;
      const loadout = getGiantMechLoadout(m.loadoutId);
      const mechSlowMult = m.slowMs > 0 ? Math.max(0.35, 1 - m.slowPct) : 1;
      if (m.freezeMs <= 0) {
        m.fireCooldownMs -= delta * mechSlowMult;
      }
      if (m.flying) {
        m.thrusterAccumMs += delta;
        if (m.thrusterAccumMs >= 160) {
          m.thrusterAccumMs = 0;
          const puff = this.acquirePooledFx(
            this.textures.exists('fx-combat-sheet') ? 'fx-combat-sheet' : 'fx-explosion-puff',
            this.textures.exists('fx-combat-sheet') ? FX_COMBAT_FRAME.STEAM_PUFF : undefined
          );
          if (puff) {
            puff.setPosition(m.sprite.x + (m.sprite.flipX ? 14 : -14), m.sprite.y - 18);
            puff.setScale(this.textures.exists('fx-combat-sheet') ? 0.12 : 0.45);
            puff.setTint(loadout.accentColor);
            puff.setBlendMode(Phaser.BlendModes.ADD);
            puff.setAlpha(0.75);
            this.tweens.add({
              targets: puff,
              y: puff.y + 18,
              alpha: 0,
              duration: 240,
              onComplete: () => this.releasePooledFx(puff),
            });
          }
        }
      }
      let target: BaseScene['liveEnemies'][number] | undefined;
      let nearestMechEnemyDist = Infinity;
      for (let ei = 0; ei < this.liveEnemies.length; ei += 1) {
        const cand = this.liveEnemies[ei];
        if (!cand || cand.hp <= 0 || !cand.sprite.active) continue;
        const d = Math.abs(cand.sprite.x - m.sprite.x);
        if (d < nearestMechEnemyDist) {
          nearestMechEnemyDist = d;
          target = cand;
        }
      }
      let mechMoving = false;
      let mechDir: 1 | -1 = m.sprite.flipX ? -1 : 1;
      if (target && m.freezeMs <= 0) {
        const dist = target.sprite.x - m.sprite.x;
        mechDir = dist >= 0 ? 1 : -1;
        if (Math.abs(dist) > m.stopDistPx && !isProceduralAttackLocked(m.motion)) {
          mechMoving = true;
          const turnMoveMult = m.motion.turnTimerMs > 0 ? 0.2 : 1;
          m.sprite.x +=
            mechDir *
            m.speedPx *
            (1 + this.playerHeroTechStats.moveSpeedPct) *
            mechSlowMult *
            turnMoveMult *
            weatherMoveMult *
            dt;
          m.shadow.setPosition(m.sprite.x, groundY + 1);
        }
        const isNextSpecial =
          m.id === 'giant_g04' ||
          m.id === 'giant_g01' ||
          (m.isSentai && (m.attackCount + 1) % 3 === 0);
        if (
          isNextSpecial &&
          m.fireCooldownMs > 0 &&
          m.fireCooldownMs <= 360 &&
          Math.abs(dist) <= m.rangePx
        ) {
          startProceduralSpecialCharge(
            m.motion,
            360,
            m.id === 'giant_g04' ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.GOLD_BRIGHT,
            mechDir
          );
        }
        if (m.fireCooldownMs <= 0 && Math.abs(dist) <= m.rangePx) {
          const dir = mechDir;
          m.attackCount += 1;
          const targetY = target.isEnemyFacility
            ? target.sprite.y - 24
            : target.flying
              ? target.sprite.y - 26
              : groundY - (target.isGiant ? 76 : 26);
          const fireY = m.sprite.y - (m.isGiantSheet ? 78 : 62);

          if (loadout.attackMode === 'melee_cleave' || Math.abs(dist) <= 130) {
            triggerProceduralAttack(m.motion, dir, 'melee', true);
            if (m.actionSpec) {
              const meleeAnimKey =
                m.attackCount % 3 === 0
                  ? m.actionSpec.specialAnimKey
                  : m.attackCount % 2 === 1
                    ? m.actionSpec.attack1AnimKey
                    : m.actionSpec.attack2AnimKey;
              this.playGiantActionAnim(
                m.sprite,
                meleeAnimKey,
                m.attackCount % 3 === 0 ? 'high' : 'normal'
              );
            }
            this.battleParticlePool.spawnSpecialBurst(
              target.sprite.x - dir * 16,
              targetY,
              PALETTE_HEX.GOLD_BRIGHT,
              PALETTE_HEX.CYBER_CYAN,
              true
            );
            const slash = this.acquirePooledFx('fx-claw-slash');
            if (slash) {
              slash
                .setPosition(target.sprite.x - dir * 16, targetY)
                .setDepth(9545)
                .setFlipX(dir < 0)
                .setTint(loadout.accentColor)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setScale(2.15);
              this.tweens.add({
                targets: slash,
                alpha: 0,
                scaleX: 2.75,
                scaleY: 2.75,
                duration: 260,
                onComplete: () => this.releasePooledFx(slash),
              });
            }
            // 近戰重裝「破甲巨刃」可順劈目標周圍 130px 敵軍
            const cleaveDmg = Math.max(36, Math.round(m.atk * 0.74));
            for (let ei = 0; ei < this.liveEnemies.length; ei += 1) {
              const e = this.liveEnemies[ei]!;
              if (!e.sprite.active || e.hp <= 0) continue;
              if (Math.abs(e.sprite.x - target.sprite.x) <= 130) {
                const dmg = ei === 0 ? cleaveDmg : Math.round(cleaveDmg * 0.7);
                const dealt = this.applyHeroTechHitToEnemy(
                  e,
                  dmg,
                  ei === 0,
                  ei === 0 ? m : null,
                  ['fire', 'artillery'],
                  ei === 0
                );
                this.spawnDamageNumber(e.sprite.x, targetY - 18, dealt, ei === 0 ? 'crit' : 'player');
                const isStat = Boolean(e.isOutpost || e.isTurretDefender || e.isEnemyFacility);
                this.applyUnitHitFeedback(
                  e.sprite,
                  e.shadow,
                  isStat ? 0 : dir,
                  e.isGiant,
                  undefined,
                  undefined,
                  e.motion
                );
                this.triggerGiantHitOrBlockAction(e);
                this.spawnSparkBurst(e.sprite.x, targetY, true);
                this.triggerGiantMechPartHitFeedback(
                  e,
                  dealt,
                  e.sprite.x - dir * 14,
                  dir,
                  ['fire', 'artillery']
                );
              }
            }
            if (m.attackCount === 1 || m.attackCount % 3 === 0) {
              this.triggerSpecialCloseup(
                (m.sprite.x + target.sprite.x) * 0.5,
                groundY - 58,
                m.name,
                m.specialName,
                PALETTE_HEX.GOLD_BRIGHT,
                1100
              );
            }
            this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
            audioSystem.playSfx('special');
            const giantEqCd = Math.max(0.5, 1 + getEquippedModifiers(this.equipmentState, 'giant').cooldownPct);
            m.fireCooldownMs = Math.round((loadout.fireCooldownMs * giantEqCd) / pAtkSpeedDiv);
          } else if (
            (m.id === 'giant_g04' && loadout.attackMode !== 'artillery_salvo') ||
            (m.isSentai && m.attackCount % 3 === 0)
          ) {
            // HEAD 專屬必殺：g04／合體機鐳射（炮擊形態已由齊射分支處理，避免重複）
            if (m.actionSpec) {
              this.playGiantActionAnim(m.sprite, m.actionSpec.specialAnimKey, 'high');
            }
            triggerProceduralSpecialBurst(
              m.motion,
              m.sprite.x + dir * 46,
              fireY,
              PALETTE_HEX.CYBER_CYAN,
              PALETTE_HEX.GOLD_BRIGHT,
              this.battleParticlePool,
              dir
            );
            this.spawnMuzzleFlash(m.sprite.x + dir * 48, fireY, dir, 0.34);
            this.spawnLaserBeam(m.sprite.x + dir * 46, fireY, target.sprite.x, targetY);
            const beamDmg = Math.max(30, Math.round(m.atk * 0.65));
            const beamDealt = this.applyHeroTechHitToEnemy(
              target,
              beamDmg,
              true,
              m,
              ['lightning', 'artillery'],
              true
            );
            this.spawnDamageNumber(target.sprite.x, targetY - 18, beamDealt, 'crit');
            this.triggerSpecialCloseup(
              (m.sprite.x + target.sprite.x) * 0.5,
              groundY - 62,
              m.name,
              m.specialName,
              PALETTE_HEX.CYBER_CYAN,
              1150
            );
            const isStationary = Boolean(
              target.isOutpost || target.isTurretDefender || target.isEnemyFacility
            );
            const hitAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-hit'
                  : undefined;
            const walkAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-walk'
                  : undefined;
            this.applyUnitHitFeedback(
              target.sprite,
              target.shadow,
              isStationary ? 0 : dir,
              target.isGiant,
              hitAnim,
              walkAnim,
              target.motion
            );
            this.triggerGiantHitOrBlockAction(target);
            this.spawnSparkBurst(target.sprite.x, targetY, true);
            this.triggerGiantMechPartHitFeedback(
              target,
              beamDealt,
              target.sprite.x - dir * 12,
              dir,
              ['lightning', 'artillery']
            );
            this.spawnSurfaceExplosion(target.sprite.x, targetY, false);
            m.fireCooldownMs = Math.round(
              (1120 * Math.max(0.5, 1 + getEquippedModifiers(this.equipmentState, 'giant').cooldownPct)) /
                pAtkSpeedDiv
            );
          } else if (m.id === 'giant_g01' && m.attackCount % 3 === 0) {
            // HEAD 專屬必殺：g01 火箭飛拳（每 3 發一次，其餘跟換裝形態攻擊）
            if (m.actionSpec) {
              this.playGiantActionAnim(m.sprite, m.actionSpec.specialAnimKey, 'high');
            } else if (!m.isGiantSheet && this.textures.exists('hero-mech-sheet')) {
              this.playOneShotAnim(m.sprite, 'hero-mech-ai-fire', 'hero-mech-ai-walk');
            }
            const fireX = m.sprite.x + dir * 48;
            triggerProceduralRecoil(m.motion, dir, true);
            triggerProceduralSpecialBurst(
              m.motion,
              m.sprite.x + dir * 48,
              fireY,
              PALETTE_HEX.AMBER_ORANGE,
              PALETTE_HEX.GOLD_BRIGHT,
              this.battleParticlePool
            );
            this.spawnMuzzleFlash(m.sprite.x + dir * 50, fireY, dir, 0.32);
            this.spawnStyledProjectile({
              kind: 'missile',
              fromSide: 'player',
              x: fireX,
              y: fireY,
              targetX: target.sprite.x,
              targetY: targetY,
              damage: Math.max(26, Math.round(m.atk * 0.6)),
              tint: PALETTE_HEX.AMBER_ORANGE,
              scaleMult: 1.25,
              applyHeroTechEffects: true,
              attackWeaknessTypes: ['artillery'],
              fromGiantMech: true,
            });
            m.fireCooldownMs = Math.round(
              (loadout.fireCooldownMs *
                Math.max(0.5, 1 + getEquippedModifiers(this.equipmentState, 'giant').cooldownPct)) /
                pAtkSpeedDiv
            );
          } else if (loadout.attackMode === 'artillery_salvo') {
            // 遠程炮擊「重砲殲滅」：雙肩導彈齊射＋每第 2 發追加貫穿鐳射！
            triggerProceduralRecoil(m.motion, dir, true);
            if (m.actionSpec) {
              const salvoAnimKey =
                m.attackCount % 3 === 0
                  ? m.actionSpec.specialAnimKey
                  : m.attackCount % 2 === 1
                    ? m.actionSpec.attack1AnimKey
                    : m.actionSpec.attack2AnimKey;
              this.playGiantActionAnim(
                m.sprite,
                salvoAnimKey,
                m.attackCount % 3 === 0 ? 'high' : 'normal'
              );
            }
            this.spawnMuzzleFlash(m.sprite.x + dir * 48, fireY, dir, 0.34);
            if (m.attackCount % 2 === 0 || m.id === 'giant_g04') {
              this.spawnLaserBeam(m.sprite.x + dir * 46, fireY, target.sprite.x, targetY);
              const salvoDmg = Math.max(36, Math.round(m.atk * 0.72));
              const salvoDealt = this.applyHeroTechHitToEnemy(
                target,
                salvoDmg,
                true,
                m,
                ['artillery'],
                true
              );
              this.spawnDamageNumber(target.sprite.x, targetY - 18, salvoDealt, 'crit');
              const isStat = Boolean(target.isOutpost || target.isTurretDefender || target.isEnemyFacility);
              this.applyUnitHitFeedback(
                target.sprite,
                target.shadow,
                isStat ? 0 : dir,
                target.isGiant,
                undefined,
                undefined,
                target.motion
              );
              this.triggerGiantHitOrBlockAction(target);
              this.spawnSparkBurst(target.sprite.x, targetY, true);
              this.triggerGiantMechPartHitFeedback(
                target,
                salvoDealt,
                target.sprite.x - dir * 12,
                dir,
                ['artillery']
              );
              this.spawnSurfaceExplosion(target.sprite.x, targetY, true);
            } else {
              for (let sal = 0; sal < 2; sal += 1) {
                const sy = fireY - 12 + sal * 20;
                this.spawnStyledProjectile({
                  kind: 'missile',
                  fromSide: 'player',
                  x: m.sprite.x + dir * 48,
                  y: sy,
                  targetX: target.sprite.x + (sal === 0 ? -12 : 12),
                  targetY: targetY,
                  damage: Math.max(22, Math.round(m.atk * 0.42)),
                  tint: loadout.accentColor,
                  scaleMult: 1.15,
                  applyHeroTechEffects: true,
                  attackWeaknessTypes: ['artillery'],
                  fromGiantMech: true,
                });
              }
              audioSystem.playSfx('special');
            }
            m.fireCooldownMs = Math.round(
              (loadout.fireCooldownMs *
                Math.max(0.5, 1 + getEquippedModifiers(this.equipmentState, 'giant').cooldownPct)) /
                pAtkSpeedDiv
            );
          } else {
            // 飛行高速「蒼穹疾翼」：4 發散射重砲／追蹤彈（總傷害分攤，唔用單調能量球）
            triggerProceduralRecoil(m.motion, dir, false);
            if (m.actionSpec) {
              const rapidAnimKey =
                m.attackCount % 2 === 1
                  ? m.actionSpec.attack1AnimKey
                  : m.actionSpec.attack2AnimKey;
              this.playGiantActionAnim(m.sprite, rapidAnimKey, 'normal');
            }
            this.spawnMuzzleFlash(m.sprite.x + dir * 46, fireY, dir, 0.28);
            this.spawnStyledProjectile({
              kind: 'scatter',
              fromSide: 'player',
              x: m.sprite.x + dir * 44,
              y: fireY,
              targetX: target.sprite.x,
              targetY: targetY,
              damage: Math.max(36, Math.round(m.atk * 0.76)),
              tint: loadout.accentColor,
              scaleMult: 1.15,
              pelletCount: 4,
              applyHeroTechEffects: true,
              attackWeaknessTypes: ['wind', 'firearms'],
              fromGiantMech: true,
            });
            audioSystem.playSfx('special');
            m.fireCooldownMs = Math.round(
              (loadout.fireCooldownMs *
                Math.max(0.5, 1 + getEquippedModifiers(this.equipmentState, 'giant').cooldownPct)) /
                pAtkSpeedDiv
            );
          }
        }
      }
      const mechBaseY = m.flying ? groundY - m.hoverOffsetY : groundY;
      const mechOffscreen = m.sprite.x < viewLeft || m.sprite.x > viewRight;
      const mechAnimState = m.motion.machine.state;
      const mechShouldPlayWalk =
        mechMoving &&
        !m.flying &&
        (mechAnimState === 'idle' || mechAnimState === 'walk');
      this.syncGiantWalkAnimation(
        m.sprite,
        m.walkAnimKey,
        m.idleTextureKey,
        m.idleFrame,
        mechShouldPlayWalk
      );
      stepProceduralMotion(
        m.sprite,
        m.shadow,
        m.motion,
        delta,
        mechBaseY,
        mechMoving,
        mechDir,
        this.battleAuraGraphics,
        this.battleParticlePool,
        qualityTier,
        mechOffscreen,
        this.onHeavyFootstepThud
      );
      if (m.motion.footstepTriggered) {
        m.motion.footstepTriggered = false;
        this.triggerSubtleShake('footstep');
      }
    }

    // 2. 我方英雄與戰隊載具推進＋近戰揮爪／載具火砲光彈＋組合技能量累積（含自訂英雄必殺技）
    for (const def of this.liveDefenders) {
      if (def.fusedHidden || def.hp <= 0 || !def.sprite.active) continue;
      if (def.freezeMs > 0) continue;
      const defSlowMult = def.slowMs > 0 ? Math.max(0.35, 1 - def.slowPct) : 1;
      def.attackCooldownMs = Math.max(0, def.attackCooldownMs - delta * defSlowMult);
      if (def.customSpecialId !== undefined && def.customSpecialCooldownMs !== undefined) {
        def.customSpecialCooldownMs = Math.max(0, def.customSpecialCooldownMs - delta * defSlowMult);
        if (def.customSpecialCooldownMs <= 0 && this.liveEnemies.length > 0) {
          this.triggerCustomHeroSpecial(def, groundY);
          def.customSpecialCooldownMs = 4600;
        }
      }
      if (def.energy < 100) {
        def.energy = Math.min(100, def.energy + 6.5 * dt);
      }
      let target: BaseScene['liveEnemies'][number] | undefined;
      let nearestDefEnemyDist = Infinity;
      for (let ei = 0; ei < this.liveEnemies.length; ei += 1) {
        const cand = this.liveEnemies[ei];
        if (!cand || cand.hp <= 0 || !cand.sprite.active) continue;
        const d = Math.abs(cand.sprite.x - def.sprite.x);
        if (d < nearestDefEnemyDist) {
          nearestDefEnemyDist = d;
          target = cand;
        }
      }
      let defMoving = false;
      let defDir: 1 | -1 = def.motion.defaultFacesLeft
        ? def.sprite.flipX
          ? 1
          : -1
        : def.sprite.flipX
          ? -1
          : 1;
      const defBaseY = def.vehicleSpec
        ? groundY - def.vehicleSpec.cruiseOffsetY
        : def.isR1Hero && def.flying
          ? groundY - 14
          : groundY;
      const defOffscreen = def.sprite.x < viewLeft || def.sprite.x > viewRight;
      if (!target) {
        if (def.heroActionSpec) {
          this.syncGiantWalkAnimation(
            def.sprite,
            def.heroActionSpec.anims.walk,
            def.heroActionSpec.sheetKey,
            0,
            false
          );
        } else if (def.walkAnimKey && def.idleTextureKey !== undefined) {
          this.syncGiantWalkAnimation(
            def.sprite,
            def.walkAnimKey,
            def.idleTextureKey,
            def.idleFrame ?? 0,
            false
          );
        }
        stepProceduralMotion(
          def.sprite,
          def.shadow,
          def.motion,
          delta,
          defBaseY,
          defMoving,
          defDir,
          this.battleAuraGraphics,
          this.battleParticlePool,
          qualityTier,
          defOffscreen
        );
        if (def.vehicleLabel && def.vehicleLabel.active && def.vehicleSpec) {
          const vehLabelOffsetY = this.getSentaiVehicleVisualMetrics(
            def.vehicleSpec.vehicleKind
          ).labelOffsetY;
          def.vehicleLabel.setPosition(def.sprite.x, def.sprite.y - vehLabelOffsetY);
        }
        continue;
      }
      const dist = target.sprite.x - def.sprite.x;
      defDir = dist >= 0 ? 1 : -1;
      const heroEqLoop = getEquippedModifiers(this.equipmentState, 'hero');
      const baseStopDist = def.vehicleSpec
        ? def.vehicleSpec.rangePx
        : def.isWolverine
          ? 44
          : def.isMelee
            ? 52
            : def.isR1Hero
              ? 135
              : 110;
      const stopDist =
        def.isMelee || def.isWolverine
          ? Math.max(36, Math.round(baseStopDist * Math.max(0.6, 1 + heroEqLoop.rangePct)))
          : Math.max(
              56,
              Math.round(
                baseStopDist * Math.max(0.6, 1 + heroEqLoop.rangePct) * weatherVisionMult
              )
            );
      if (Math.abs(dist) > stopDist && !isProceduralAttackLocked(def.motion)) {
        defMoving = true;
        const engageSpeed = Math.max(def.speed, def.isMelee ? 92 : 80);
        def.sprite.x += defDir * engageSpeed * defSlowMult * weatherMoveMult * dt;
        def.shadow.setPosition(def.sprite.x, groundY + 1);
      } else if (Math.abs(dist) <= stopDist) {
        if (
          (def.isWolverine || def.isR1Hero) &&
          def.attackCooldownMs > 0 &&
          def.attackCooldownMs <= 240
        ) {
          startProceduralSpecialCharge(
            def.motion,
            240,
            def.isMelee ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN,
            defDir
          );
        }
        if (def.attackCooldownMs <= 0) {
          def.energy = Math.min(100, def.energy + 14);
          if (def.heroActionSpec) {
            def.attackCount = (def.attackCount ?? 0) + 1;
            const useHeroSpecial = def.energy >= 100 && def.attackCount % 4 === 0;
            const heroAtkAnim = useHeroSpecial
              ? def.heroActionSpec.anims.special
              : def.attackCount % 2 === 1
                ? def.heroActionSpec.anims.attackPunch
                : def.heroActionSpec.anims.attackClaw;
            this.playGiantActionAnim(
              def.sprite,
              heroAtkAnim,
              useHeroSpecial ? 'high' : 'normal'
            );
          } else if (def.fireAnimKey) {
            this.playGiantActionAnim(def.sprite, def.fireAnimKey, 'normal');
          }
          if (def.isMelee) {
            if (!def.heroActionSpec && def.isWolverine && this.textures.exists('wolverine-sheet')) {
              this.playOneShotAnim(def.sprite, 'wolv-attack', 'wolv-run');
            }
            const slashY = target.isEnemyFacility ? target.sprite.y - 24 : groundY - 26;
            triggerProceduralAttack(def.motion, defDir, 'melee', def.isR1Hero || def.isWolverine);
            this.battleParticlePool.spawnSpecialBurst(
              target.sprite.x - defDir * 10,
              slashY,
              PALETTE_HEX.GOLD_BRIGHT,
              PALETTE_HEX.CYBER_CYAN,
              false
            );
            const slash = this.acquirePooledFx('fx-claw-slash');
            if (slash) {
              slash
                .setPosition(target.sprite.x - defDir * 10, slashY)
                .setDepth(9540)
                .setFlipX(defDir < 0)
                .setBlendMode(Phaser.BlendModes.ADD);
              this.tweens.add({
                targets: slash,
                alpha: 0,
                scaleX: 1.4,
                scaleY: 1.4,
                duration: 240,
                onComplete: () => this.releasePooledFx(slash),
              });
            }
            const defMeleeDmg = Math.max(12, Math.round(def.atk * 0.55));
            const defMeleeDealt = this.applyHeroTechHitToEnemy(
              target,
              defMeleeDmg,
              true,
              def,
              def.weaknessTypes
            );
            this.handleHeroComboHit(def.id, def.name, def.atk, target);
            const isHeroSpecialHit = def.isWolverine || def.isR1Hero;
            this.spawnDamageNumber(
              target.sprite.x,
              target.isEnemyFacility ? slashY - 12 : groundY - (target.isGiant ? 64 : 38),
              defMeleeDealt,
              isHeroSpecialHit && defMeleeDealt >= 18 ? 'crit' : 'player'
            );
            if (isHeroSpecialHit && !this.liveHeroMech) {
              this.triggerSpecialCloseup(
                (def.sprite.x + target.sprite.x) * 0.5,
                target.isEnemyFacility ? slashY : groundY - 32,
                def.name,
                def.isWolverine ? '鋼爪狂斬！' : '英雄必殺技！',
                PALETTE_HEX.GOLD_BRIGHT,
                950
              );
            }
            const isStationary = Boolean(
              target.isOutpost || target.isTurretDefender || target.isEnemyFacility
            );
            const hitAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-hit'
                  : undefined;
            const walkAnim =
              isStationary || target.isR1Villain || target.isGiantMonster
                ? undefined
                : target.isGiant
                  ? 'enemy-mech-ai-walk'
                  : undefined;
            this.applyUnitHitFeedback(
              target.sprite,
              target.shadow,
              isStationary ? 0 : defDir,
              target.isGiant,
              hitAnim,
              walkAnim,
              target.motion
            );
            this.triggerGiantHitOrBlockAction(target);
            this.spawnSparkBurst(target.sprite.x, slashY, target.isGiant);
            audioSystem.playSfx('special');
          } else {
            const muzzleY = def.vehicleSpec
              ? def.sprite.y - 16
              : def.flying
                ? def.sprite.y - 26
                : groundY - 26;
            const muzzleX = def.sprite.x + defDir * (def.vehicleSpec ? 26 : 14);
            triggerProceduralAttack(def.motion, defDir, 'ranged', Boolean(def.vehicleSpec));
            this.spawnMuzzleFlash(muzzleX, muzzleY, defDir, 0.16);
            if (def.isR1Hero) {
              triggerProceduralSpecialBurst(
                def.motion,
                muzzleX,
                muzzleY,
                PALETTE_HEX.CYBER_CYAN,
                PALETTE_HEX.PURE_WHITE,
                this.battleParticlePool,
                defDir
              );
            }
            const aimY = target.isEnemyFacility
              ? target.sprite.y - 24
              : target.flying
                ? target.sprite.y - 26
                : groundY - (target.isGiant ? 56 : 24);
            const defDmg = Math.max(10, Math.round(def.atk * (def.vehicleSpec ? 0.5 : 0.45)));
            const projKind = this.resolveDefenderProjectileKind(def);
            if (projKind === 'beam') {
              const beamCol = def.vehicleSpec?.color ?? def.customColorHex ?? PALETTE_HEX.CYBER_CYAN;
              this.spawnLaserBeam(muzzleX, muzzleY, target.sprite.x, aimY, beamCol, 2.8);
              const dealt = this.applyHeroTechHitToEnemy(
                target,
                defDmg,
                true,
                def,
                def.weaknessTypes
              );
              this.handleHeroComboHit(def.id, def.name, def.atk, target);
              this.spawnDamageNumber(target.sprite.x, aimY - 12, dealt, 'player');
              const isStationary = Boolean(
                target.isOutpost || target.isTurretDefender || target.isEnemyFacility
              );
              this.applyUnitHitFeedback(
                target.sprite,
                target.shadow,
                isStationary ? 0 : defDir,
                target.isGiant,
                undefined,
                undefined,
                target.motion
              );
              this.triggerGiantHitOrBlockAction(target);
              this.spawnSparkBurst(target.sprite.x, aimY, target.isGiant);
            } else {
              this.spawnStyledProjectile({
                kind: projKind,
                fromSide: 'player',
                x: muzzleX,
                y: muzzleY,
                targetX: target.sprite.x,
                targetY: aimY,
                damage: defDmg,
                tint: def.vehicleSpec?.color ?? def.customColorHex,
                scaleMult: def.vehicleSpec ? 0.95 : 0.85,
                pelletCount: 3,
                applyHeroTechEffects: true,
                attackWeaknessTypes: def.weaknessTypes,
                attackerHeroId: def.id,
                attackerHeroName: def.name,
                attackerHeroAtk: def.atk,
              });
            }
          }
          def.attackCooldownMs = Math.round(
            ((def.isMelee ? 680 : def.vehicleSpec ? 880 : 950) *
              Math.max(0.5, 1 + heroEqLoop.cooldownPct)) /
              pAtkSpeedDiv
          );
        }
      }
      if (def.heroActionSpec) {
        const defAnimState = def.motion.machine.state;
        const defShouldWalk =
          defMoving && (defAnimState === 'idle' || defAnimState === 'walk');
        this.syncGiantWalkAnimation(
          def.sprite,
          def.heroActionSpec.anims.walk,
          def.heroActionSpec.sheetKey,
          0,
          defShouldWalk
        );
      } else if (def.walkAnimKey && def.idleTextureKey !== undefined) {
        const defAnimState = def.motion.machine.state;
        const defShouldWalk =
          defMoving && (defAnimState === 'idle' || defAnimState === 'walk');
        this.syncGiantWalkAnimation(
          def.sprite,
          def.walkAnimKey,
          def.idleTextureKey,
          def.idleFrame ?? 0,
          defShouldWalk
        );
      }
      stepProceduralMotion(
        def.sprite,
        def.shadow,
        def.motion,
        delta,
        defBaseY,
        defMoving,
        defDir,
        this.battleAuraGraphics,
        this.battleParticlePool,
        qualityTier,
        defOffscreen
      );
      if (def.vehicleLabel && def.vehicleLabel.active && def.vehicleSpec) {
        const vehLabelOffsetY = this.getSentaiVehicleVisualMetrics(
          def.vehicleSpec.vehicleKind
        ).labelOffsetY;
        def.vehicleLabel.setPosition(def.sprite.x, def.sprite.y - vehLabelOffsetY);
      }
    }

    // 3. 敵軍推進與反擊光彈（含批22 敵 AI 分工佯攻／包抄／集火＋巨大怪獸 Boss 攻擊）
    let entranceBreached = false;
    const activeHeroMech =
      this.liveHeroMech &&
      this.liveHeroMech.hp > 0 &&
      !this.liveHeroMech.launching &&
      this.liveHeroMech.sprite.active &&
      this.liveHeroMech.sprite.visible
        ? this.liveHeroMech
        : null;
    if (
      isBaseDefenseWave &&
      !this.surfaceAlliesWipedNotified &&
      !hasAnyAliveSurfaceAlly
    ) {
      this.surfaceAlliesWipedNotified = true;
      audioSystem.playSfx('alarm');
      this.lastMessage = '⚠ 地面出擊部隊全滅！敵軍轉攻地上設施與秘密入口，請準備地底迎擊！';
      this.game.events.emit(
        'cutscene:show',
        '⚠ 地面部隊全滅！怪獸正破壞地上設施並進逼基地入口！'
      );
      this.emitHudState();
    }

    // 批22：收集我方存活目標清單供戰術分工決策（零配置重用 buffer）
    this.tacticCandidatesBuf.length = 0;
    for (let di = 0; di < this.liveDefenders.length; di += 1) {
      const cand = this.liveDefenders[di]!;
      if (cand.fusedHidden || cand.hp <= 0 || !cand.sprite.active) continue;
      this.tacticCandidatesBuf.push({
        id: cand.id,
        x: cand.sprite.x,
        hp: cand.hp,
        maxHp: cand.maxHp,
        def: cand.def,
        isMelee: cand.isMelee,
        isMech: false,
      });
    }
    if (activeHeroMech) {
      this.tacticCandidatesBuf.push({
        id: activeHeroMech.id,
        x: activeHeroMech.sprite.x,
        hp: activeHeroMech.hp,
        maxHp: activeHeroMech.maxHp,
        def: 40,
        isMelee: activeHeroMech.isMeleeBias,
        isMech: true,
      });
    }
    const squadFocusTargetId = selectFocusTargetId(this.tacticCandidatesBuf);

    for (const enemy of this.liveEnemies) {
      if (enemy.tacticBadge && enemy.tacticBadge.active) {
        const bOff = enemy.isGiantMonster
          ? 174
          : enemy.isGiant
            ? 148
            : enemy.isR1Villain
              ? 78
              : 66;
        enemy.tacticBadge.setPosition(enemy.sprite.x, enemy.sprite.y - bOff);
      }
      if (enemy.freezeMs > 0) {
        this.syncGiantWalkAnimation(
          enemy.sprite,
          enemy.walkAnimKey,
          enemy.idleTextureKey,
          enemy.idleFrame,
          false,
          true
        );
        continue;
      }
      const enemySlowMult = enemy.slowMs > 0 ? Math.max(0.35, 1 - enemy.slowPct) : 1;
      enemy.fireCooldownMs = Math.max(0, enemy.fireCooldownMs - delta * enemySlowMult);
      const isStationary = Boolean(
        enemy.isOutpost || enemy.isTurretDefender || enemy.isEnemyFacility
      );
      if (!enemy.tacticState) {
        enemy.tacticState = createEnemyTacticState('normal');
      }

      const tacticalDecision = resolveEnemyTacticalDecision({
        state: enemy.tacticState,
        enemyX: enemy.sprite.x,
        enemyRangePx: enemy.rangePx,
        candidates: this.tacticCandidatesBuf,
        focusTargetId: squadFocusTargetId,
        entranceX,
        deltaMs: delta,
      });

      let nearestDef: BaseScene['liveDefenders'][number] | undefined;
      if (tacticalDecision.targetId) {
        for (let di = 0; di < this.liveDefenders.length; di += 1) {
          const cand = this.liveDefenders[di]!;
          if (!cand.fusedHidden && cand.hp > 0 && cand.sprite.active && cand.id === tacticalDecision.targetId) {
            nearestDef = cand;
            break;
          }
        }
      }
      if (!nearestDef && (!activeHeroMech || tacticalDecision.targetId !== activeHeroMech.id)) {
        for (let di = 0; di < this.liveDefenders.length; di += 1) {
          const cand = this.liveDefenders[di]!;
          if (!cand.fusedHidden && cand.hp > 0 && cand.sprite.active) {
            nearestDef = cand;
            break;
          }
        }
      }

      let targetX = tacticalDecision.targetX;
      const hasPlayerTarget = this.tacticCandidatesBuf.length > 0;
      const surfFacilityTarget =
        !hasPlayerTarget && isBaseDefenseWave && !isStationary
          ? this.resolveSurfaceFacilityTarget(enemy.sprite.x)
          : null;
      if (surfFacilityTarget) {
        targetX = surfFacilityTarget.x;
      }
      const dist = enemy.sprite.x - targetX;
      const absDist = Math.abs(dist);
      let enemyMoving = false;
      const enemyDir: 1 | -1 = dist >= 0 ? -1 : 1;
      const stopDistForEnemy = surfFacilityTarget
        ? enemy.isGiant
          ? 68
          : 44
        : enemy.rangePx * 0.65;
      if (
        !isStationary &&
        enemy.speed > 0 &&
        !isProceduralAttackLocked(enemy.motion)
      ) {
        if (surfFacilityTarget) {
          if (absDist > stopDistForEnemy) {
            enemyMoving = true;
            const turnMoveMult = enemy.isGiant && enemy.motion.turnTimerMs > 0 ? 0.2 : 1;
            enemy.sprite.x += enemyDir * enemy.speed * enemySlowMult * turnMoveMult * weatherMoveMult * dt;
          }
        } else if (tacticalDecision.desiredMoveDir !== 0) {
          enemyMoving = true;
          const turnMoveMult = enemy.isGiant && enemy.motion.turnTimerMs > 0 ? 0.2 : 1;
          enemy.sprite.x +=
            tacticalDecision.desiredMoveDir *
            enemy.speed *
            tacticalDecision.speedMult *
            enemySlowMult *
            turnMoveMult *
            weatherMoveMult *
            dt;
        } else if (!tacticalDecision.canFire || absDist > enemy.rangePx * 0.85) {
          // 防止敵軍喺射程邊緣企定唔郁：未入有效射程即主動壓上接戰
          enemyMoving = true;
          const turnMoveMult = enemy.isGiant && enemy.motion.turnTimerMs > 0 ? 0.2 : 1;
          enemy.sprite.x +=
            enemyDir *
            enemy.speed *
            enemySlowMult *
            turnMoveMult *
            weatherMoveMult *
            dt;
        }
        // 限制非固定敵軍於地面戰場邊界內，避免後撤出界導致無法接戰
        const minEnemyX = ox + tw;
        const maxEnemyX = ox + (this.mapSystem.width - 1.5) * tw;
        if (enemy.sprite.x < minEnemyX) {
          enemy.sprite.x = minEnemyX;
        } else if (enemy.sprite.x > maxEnemyX) {
          enemy.sprite.x = maxEnemyX;
        }
      }
      if (
        !isStationary &&
        !surfFacilityTarget &&
        enemy.sprite.x <= entranceX + 12 &&
        !hasPlayerTarget
      ) {
        entranceBreached = true;
      }
      if (
        surfFacilityTarget &&
        enemy.atk > 0 &&
        absDist <= Math.max(76, enemy.rangePx) &&
        enemy.fireCooldownMs <= 0
      ) {
        enemy.attackCount = (enemy.attackCount ?? 0) + 1;
        if (enemy.actionSpec) {
          const atkAnimKey =
            enemy.attackCount % 2 === 1
              ? enemy.actionSpec.attack1AnimKey
              : enemy.actionSpec.attack2AnimKey;
          this.playGiantActionAnim(enemy.sprite, atkAnimKey, 'normal');
        } else if (enemy.heroActionSpec) {
          const useSpecial = enemy.attackCount % 4 === 0;
          const atkAnimKey = useSpecial
            ? enemy.heroActionSpec.anims.special
            : enemy.attackCount % 2 === 1
              ? enemy.heroActionSpec.anims.attackPunch
              : enemy.heroActionSpec.anims.attackClaw;
          this.playGiantActionAnim(enemy.sprite, atkAnimKey, useSpecial ? 'high' : 'normal');
        } else if (
          enemy.isGiant &&
          !enemy.isGiantMonster &&
          !enemy.isOutpost &&
          this.textures.exists('enemy-mech-sheet')
        ) {
          this.playOneShotAnim(enemy.sprite, 'enemy-mech-ai-fire', 'enemy-mech-ai-walk');
        } else if (
          !enemy.isGiant &&
          !enemy.isTurretDefender &&
          !enemy.isEnemyFacility &&
          enemy.sprite.texture.key === 'enemy-trooper-sheet'
        ) {
          this.playGiantActionAnim(enemy.sprite, 'enemy-trooper-ai-fire', 'normal');
        }
        triggerProceduralRecoil(enemy.motion, enemyDir, enemy.isGiant);
        this.spawnMuzzleFlash(
          enemy.sprite.x + enemyDir * (enemy.isGiant ? 44 : 18),
          enemy.isGiant ? groundY - 64 : groundY - 24,
          enemyDir,
          enemy.isGiant ? 0.3 : 0.16
        );
        const structDmg = Math.max(
          enemy.isGiantMonster ? 24 : 12,
          Math.round(enemy.atk * (enemy.isGiantMonster ? 0.52 : 0.42))
        );
        if (this.damageSurfaceStructure(surfFacilityTarget, structDmg, groundY)) {
          entranceBreached = true;
        }
        enemy.fireCooldownMs = Math.round(
          (enemy.isGiantMonster ? 1200 : enemy.isGiant ? 1250 : 1050) / eAtkSpeedDiv
        );
      }
      if (
        hasPlayerTarget &&
        enemy.atk > 0 &&
        enemy.rangePx > 0 &&
        Math.abs(dist) <= enemy.rangePx &&
        enemy.isGiant &&
        !enemy.isOutpost &&
        enemy.fireCooldownMs > 0 &&
        enemy.fireCooldownMs <= 380
      ) {
        startProceduralSpecialCharge(
          enemy.motion,
          380,
          enemy.isGiantMonster ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.CRIMSON_RED,
          enemyDir
        );
      }
      if (
        hasPlayerTarget &&
        enemy.atk > 0 &&
        enemy.rangePx > 0 &&
        Math.abs(dist) <= enemy.rangePx &&
        enemy.fireCooldownMs <= 0
      ) {
        enemy.attackCount = (enemy.attackCount ?? 0) + 1;
        if (enemy.actionSpec) {
          const useSpecialFrame = !enemy.bossProfile && enemy.attackCount % 3 === 0;
          const atkAnimKey = useSpecialFrame
            ? enemy.actionSpec.specialAnimKey
            : enemy.attackCount % 2 === 1
              ? enemy.actionSpec.attack1AnimKey
              : enemy.actionSpec.attack2AnimKey;
          this.playGiantActionAnim(
            enemy.sprite,
            atkAnimKey,
            useSpecialFrame ? 'high' : 'normal'
          );
        } else if (enemy.heroActionSpec) {
          const useLowHpSpecial =
            !enemy.lowHpSpecialTriggered &&
            enemy.maxHp > 0 &&
            enemy.hp > 0 &&
            enemy.hp <= enemy.maxHp * 0.3;
          if (useLowHpSpecial) {
            enemy.lowHpSpecialTriggered = true;
          }
          const useSpecialFrame =
            useLowHpSpecial || (!enemy.bossProfile && enemy.attackCount % 3 === 0);
          const atkAnimKey = useSpecialFrame
            ? enemy.heroActionSpec.anims.special
            : enemy.attackCount % 2 === 1
              ? enemy.heroActionSpec.anims.attackPunch
              : enemy.heroActionSpec.anims.attackClaw;
          this.playGiantActionAnim(
            enemy.sprite,
            atkAnimKey,
            useSpecialFrame ? 'high' : 'normal'
          );
        } else if (
          enemy.isGiant &&
          !enemy.isGiantMonster &&
          !enemy.isOutpost &&
          this.textures.exists('enemy-mech-sheet')
        ) {
          this.playOneShotAnim(enemy.sprite, 'enemy-mech-ai-fire', 'enemy-mech-ai-walk');
        } else if (
          !enemy.isGiant &&
          !enemy.isTurretDefender &&
          !enemy.isEnemyFacility &&
          enemy.sprite.texture.key === 'enemy-trooper-sheet'
        ) {
          this.playGiantActionAnim(enemy.sprite, 'enemy-trooper-ai-fire', 'normal');
        }
        triggerProceduralRecoil(enemy.motion, enemyDir, enemy.isGiant || Boolean(enemy.isOutpost));
        const flashY = enemy.isOutpost
          ? groundY - 40
          : enemy.isEnemyFacility
            ? enemy.sprite.y - 24
            : enemy.isTurretDefender
              ? groundY - 34
              : enemy.isGiantMonster
                ? groundY - 80
                : enemy.isGiant
                  ? groundY - 62
                  : enemy.flying
                    ? enemy.sprite.y - 26
                    : groundY - (enemy.isR1Villain ? 28 : 22);
        const flashOffsetX = enemy.isOutpost
          ? 44
          : enemy.isTurretDefender
            ? 22
            : enemy.isGiant || enemy.isEnemyFacility
              ? 48
              : 18;
        this.spawnMuzzleFlash(
          enemy.sprite.x + enemyDir * flashOffsetX,
          flashY,
          enemyDir,
          enemy.isTurretDefender || enemy.isEnemyFacility
            ? 0.22
            : enemy.isGiant || enemy.isOutpost
              ? 0.34
              : 0.16
        );
        if (enemy.isGiant && !enemy.isOutpost) {
          triggerProceduralSpecialBurst(
            enemy.motion,
            enemy.sprite.x + enemyDir * 44,
            flashY,
            enemy.isGiantMonster ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.CRIMSON_RED,
            PALETTE_HEX.GOLD_BRIGHT,
            this.battleParticlePool,
            enemyDir
          );
        }
        const orbY = enemy.isOutpost
          ? groundY - 40
          : enemy.isEnemyFacility
            ? enemy.sprite.y - 24
            : enemy.isTurretDefender
              ? groundY - 34
              : enemy.isGiantMonster
                ? groundY - 76
                : enemy.isGiant
                  ? groundY - 62
                  : enemy.flying
                    ? enemy.sprite.y - 26
                    : groundY - (enemy.isR1Villain ? 28 : 22);
        const orbX = enemy.sprite.x + enemyDir * (enemy.isOutpost ? 44 : enemy.isGiant ? 46 : 18);
        const enemyProjKind = this.resolveEnemyProjectileKind(enemy);
        const enemyDmg = Math.max(
          enemy.isGiantMonster ? 12 : 6,
          Math.round(enemy.atk * (enemy.isGiantMonster ? 0.42 : 0.35))
        );
        const enemyTargetY =
          activeHeroMech && Math.abs(targetX - activeHeroMech.sprite.x) < 28
            ? groundY - 56
            : groundY - 26;
        const enemyTint =
          enemy.isOutpost || enemy.isGiantMonster || enemy.isEnemyFacility
            ? PALETTE_HEX.AMBER_ORANGE
            : enemy.isR1Villain
              ? PALETTE_HEX.ROYAL_PURPLE
              : PALETTE_HEX.CRIMSON_RED;
        if (enemyProjKind === 'beam') {
          this.spawnLaserBeam(
            orbX,
            orbY,
            targetX,
            enemyTargetY,
            enemyTint,
            enemy.isGiant ? 3.5 : 2.4
          );
          if (activeHeroMech && Math.abs(targetX - activeHeroMech.sprite.x) < 42) {
            const mitigated = Math.max(3, Math.round(enemyDmg * (hasShieldTurret ? 0.45 : 0.75)));
            const dealt = this.applyHeroTechHitToPlayerTarget(activeHeroMech, mitigated, true);
            this.spawnDamageNumber(activeHeroMech.sprite.x, activeHeroMech.sprite.y - 96, dealt, 'enemy');
            this.applyUnitHitFeedback(
              activeHeroMech.sprite,
              activeHeroMech.shadow,
              enemyDir,
              true,
              undefined,
              undefined,
              activeHeroMech.motion
            );
            this.spawnSparkBurst(activeHeroMech.sprite.x, enemyTargetY, true);
          } else if (nearestDef) {
            const mitigated = Math.max(
              2,
              Math.round((enemyDmg - nearestDef.def * 0.15) * (hasShieldTurret ? 0.5 : 1))
            );
            const dealt = this.applyHeroTechHitToPlayerTarget(nearestDef, mitigated, false);
            if (dealt > 0) {
              this.spawnDamageNumber(nearestDef.sprite.x, nearestDef.sprite.y - 42, dealt, 'enemy');
            }
            this.applyUnitHitFeedback(
              nearestDef.sprite,
              nearestDef.shadow,
              enemyDir,
              false,
              undefined,
              undefined,
              nearestDef.motion,
              nearestDef.customColorHex
            );
            this.spawnSparkBurst(nearestDef.sprite.x, enemyTargetY, false);
          }
        } else {
          this.spawnStyledProjectile({
            kind: enemyProjKind,
            fromSide: 'enemy',
            x: orbX,
            y: orbY,
            targetX,
            targetY: enemyTargetY,
            damage: enemyDmg,
            tint: enemyTint,
            scaleMult: enemy.isGiantMonster ? 1.25 : enemy.isGiant ? 1.15 : 0.9,
            pelletCount: enemy.isGiantMonster ? 4 : 3,
          });
        }
        enemy.fireCooldownMs = Math.round(
          (enemy.isOutpost
            ? 1250
            : enemy.isTurretDefender
              ? 1050
              : enemy.isGiantMonster
                ? 1300
                : enemy.isGiant
                  ? 1350
                  : 1150) / eAtkSpeedDiv
        );
      }
      const enemyBaseY = enemy.isEnemyFacility
        ? enemy.sprite.y
        : enemy.isR1Villain && enemy.flying
          ? groundY - 14
          : groundY;
      const enemyOffscreen = enemy.sprite.x < viewLeft || enemy.sprite.x > viewRight;
      const enemyAnimState = enemy.motion.machine.state;
      const enemyShouldPlayWalk =
        enemyMoving &&
        (!enemy.flying ||
          Boolean(enemy.heroActionSpec) ||
          enemy.sprite.texture.key === 'enemy-trooper-sheet') &&
        enemy.telegraphState !== 'charging' &&
        (enemyAnimState === 'idle' || enemyAnimState === 'walk');
      this.syncGiantWalkAnimation(
        enemy.sprite,
        enemy.walkAnimKey,
        enemy.idleTextureKey,
        enemy.idleFrame,
        enemyShouldPlayWalk
      );
      stepProceduralMotion(
        enemy.sprite,
        enemy.shadow,
        enemy.motion,
        delta,
        enemyBaseY,
        enemyMoving,
        enemyDir,
        this.battleAuraGraphics,
        this.battleParticlePool,
        qualityTier,
        enemyOffscreen,
        enemy.isGiant ? this.onHeavyFootstepThud : undefined
      );
      if (enemy.motion.footstepTriggered) {
        enemy.motion.footstepTriggered = false;
        this.triggerSubtleShake('footstep');
      }
    }

    // 3.5 Boss 階段轉換、技能預警繪製與大招結算
    this.updateBossAIInLiveBattle(delta, groundY, entranceX);

    // 4. 更新飛行子彈／飛彈／追蹤彈／散射彈／光彈碰撞與爆炸（零配置熱迴圈）
    for (let i = this.liveProjectiles.length - 1; i >= 0; i -= 1) {
      const p = this.liveProjectiles[i]!;
      p.lifeMs -= delta;
      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      if (p.kind === 'homing') {
        // 有限轉向率追蹤最近敵對目標
        let hTargetX = 0;
        let hTargetY = 0;
        let hasHTarget = false;
        let bestDist = Infinity;
        if (p.fromSide === 'player') {
          for (let ei = 0; ei < this.liveEnemies.length; ei += 1) {
            const cand = this.liveEnemies[ei]!;
            if (cand.hp <= 0 || !cand.sprite.active) continue;
            const d = Math.abs(cand.sprite.x - p.sprite.x);
            if (d < bestDist) {
              bestDist = d;
              hTargetX = cand.sprite.x;
              hTargetY = cand.isEnemyFacility
                ? cand.sprite.y - 24
                : cand.flying
                  ? cand.sprite.y - 26
                  : groundY - (cand.isGiant ? 52 : 24);
              hasHTarget = true;
            }
          }
        } else {
          for (let di = 0; di < this.liveDefenders.length; di += 1) {
            const cand = this.liveDefenders[di]!;
            if (cand.fusedHidden || cand.hp <= 0 || !cand.sprite.active) continue;
            const d = Math.abs(cand.sprite.x - p.sprite.x);
            if (d < bestDist) {
              bestDist = d;
              hTargetX = cand.sprite.x;
              hTargetY = cand.sprite.y - 24;
              hasHTarget = true;
            }
          }
          if (
            this.liveHeroMech &&
            this.liveHeroMech.hp > 0 &&
            this.liveHeroMech.sprite.active &&
            Math.abs(this.liveHeroMech.sprite.x - p.sprite.x) < bestDist
          ) {
            hTargetX = this.liveHeroMech.sprite.x;
            hTargetY = this.liveHeroMech.sprite.y - 54;
            hasHTarget = true;
          }
        }
        if (hasHTarget) {
          const desiredAng = Math.atan2(hTargetY - p.sprite.y, hTargetX - p.sprite.x);
          const curAng = Math.atan2(p.vy, p.vx);
          let diffAng = desiredAng - curAng;
          while (diffAng > Math.PI) diffAng -= Math.PI * 2;
          while (diffAng < -Math.PI) diffAng += Math.PI * 2;
          const maxTurn = (p.turnRateRadPerSec ?? 3.1) * dt;
          const nextAng = curAng + Phaser.Math.Clamp(diffAng, -maxTurn, maxTurn);
          const spd = p.speedPx ?? 290;
          p.vx = Math.cos(nextAng) * spd;
          p.vy = Math.sin(nextAng) * spd;
        }
      }
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.gravity || p.kind === 'homing') {
        p.sprite.setRotation(Math.atan2(p.vy, p.vx));
      }
      if (p.kind === 'missile' || p.kind === 'homing') {
        p.smokeAccumMs = (p.smokeAccumMs ?? 0) + delta;
        if (p.smokeAccumMs >= 80) {
          p.smokeAccumMs = 0;
          const spdLen = Math.max(1, Math.hypot(p.vx, p.vy));
          this.spawnMissileSmokeParticle(
            p.sprite.x - (p.vx / spdLen) * 14,
            p.sprite.y - (p.vy / spdLen) * 14 + (this.rng() - 0.5) * 4
          );
        }
      }

      let hit = false;
      const groundImpact = p.gravity !== undefined && p.sprite.y >= groundY - 4;
      if (p.fromSide === 'player') {
        for (const e of this.liveEnemies) {
          const hitRadius = e.isOutpost
            ? 46
            : e.isEnemyFacility
              ? 36
              : e.isGiantMonster
                ? 44
                : e.isGiant
                  ? 30
                  : e.isTurretDefender
                    ? 24
                    : 20;
          const yMatched =
            !e.isEnemyFacility || Math.abs(p.sprite.y - (e.sprite.y - 24)) < 40;
          if (Math.abs(p.sprite.x - e.sprite.x) < hitRadius && yMatched) {
            const dealt = this.applyHeroTechHitToEnemy(
              e,
              p.damage,
              Boolean(p.applyHeroTechEffects),
              null,
              p.attackWeaknessTypes
            );
            if (p.attackerHeroId && p.attackerHeroName) {
              this.handleHeroComboHit(
                p.attackerHeroId,
                p.attackerHeroName,
                p.attackerHeroAtk ?? p.damage,
                e
              );
            }
            this.spawnDamageNumber(
              e.sprite.x,
              p.sprite.y - 12,
              dealt,
              p.explosive && dealt >= 28 ? 'crit' : 'player'
            );
            if (p.fromGiantMech && e.isGiantMonster) {
              this.triggerGiantMechPartHitFeedback(
                e,
                dealt,
                p.sprite.x,
                p.vx >= 0 ? 1 : -1,
                p.attackWeaknessTypes
              );
            }
            const isStationary = Boolean(
              e.isOutpost || e.isTurretDefender || e.isEnemyFacility
            );
            const hitAnim =
              isStationary || e.isR1Villain || e.isGiantMonster
                ? undefined
                : e.isGiant
                  ? 'enemy-mech-ai-hit'
                  : undefined;
            const walkAnim =
              isStationary || e.isR1Villain || e.isGiantMonster
                ? undefined
                : e.isGiant
                  ? 'enemy-mech-ai-walk'
                  : undefined;
            if (!isStationary && e.shield > 0) {
              this.applyUnitBlockFeedback(e.sprite, p.vx >= 0 ? 1 : -1, e.motion);
              this.triggerGiantHitOrBlockAction(e, true);
            } else {
              this.applyUnitHitFeedback(
                e.sprite,
                e.shadow,
                isStationary ? 0 : p.vx >= 0 ? 1 : -1,
                e.isGiant,
                hitAnim,
                walkAnim,
                e.motion
              );
              this.triggerGiantHitOrBlockAction(e, false);
            }
            // 飛彈小範圍濺射爆炸（missile AoE）
            if (p.kind === 'missile' && p.aoeRadiusPx) {
              const splashDmg = Math.max(4, Math.round(p.damage * 0.55));
              for (let si = 0; si < this.liveEnemies.length; si += 1) {
                const other = this.liveEnemies[si]!;
                if (other === e || other.hp <= 0 || !other.sprite.active) continue;
                if (Math.abs(other.sprite.x - p.sprite.x) <= p.aoeRadiusPx) {
                  const sDealt = this.applyHeroTechHitToEnemy(
                    other,
                    splashDmg,
                    false,
                    null,
                    p.attackWeaknessTypes
                  );
                  this.spawnDamageNumber(other.sprite.x, p.sprite.y - 16, sDealt, 'player');
                }
              }
            }
            // 依彈道類型區分命中特效
            if (p.kind === 'missile' || p.kind === 'homing') {
              this.spawnSparkBurst(p.sprite.x, p.sprite.y, true);
              this.spawnSurfaceExplosion(p.sprite.x, p.sprite.y, p.kind === 'missile');
            } else if (p.kind === 'orb') {
              this.battleParticlePool.spawnSpecialBurst(
                p.sprite.x,
                p.sprite.y,
                PALETTE_HEX.CYBER_CYAN,
                PALETTE_HEX.ROYAL_PURPLE,
                false
              );
              this.spawnSparkBurst(p.sprite.x, p.sprite.y, false);
            } else {
              this.spawnSparkBurst(p.sprite.x, p.sprite.y, false);
            }
            hit = true;
            break;
          }
        }
        if (!hit && groundImpact) {
          if (p.kind === 'missile' && p.aoeRadiusPx) {
            const splashDmg = Math.max(4, Math.round(p.damage * 0.55));
            for (let si = 0; si < this.liveEnemies.length; si += 1) {
              const other = this.liveEnemies[si]!;
              if (other.hp <= 0 || !other.sprite.active) continue;
              if (Math.abs(other.sprite.x - p.sprite.x) <= p.aoeRadiusPx) {
                const sDealt = this.applyHeroTechHitToEnemy(
                  other,
                  splashDmg,
                  false,
                  null,
                  p.attackWeaknessTypes
                );
                this.spawnDamageNumber(other.sprite.x, groundY - 22, sDealt, 'player');
              }
            }
            this.spawnSurfaceExplosion(p.sprite.x, groundY - 6, true);
          }
          hit = true;
        }
      } else {
        for (const d of this.liveDefenders) {
          if (d.fusedHidden) continue;
          if (Math.abs(p.sprite.x - d.sprite.x) < 22) {
            let mitigated = Math.max(
              2,
              Math.round((p.damage - d.def * 0.15) * (hasShieldTurret ? 0.5 : 1))
            );
            if (d.shieldHp && d.shieldHp > 0) {
              const absorbed = Math.min(d.shieldHp, mitigated);
              d.shieldHp -= absorbed;
              mitigated -= absorbed;
            }
            const dealt = mitigated > 0 ? this.applyHeroTechHitToPlayerTarget(d, mitigated, false) : 0;
            d.energy = Math.min(100, d.energy + 10);
            if (dealt > 0) {
              this.spawnDamageNumber(d.sprite.x, d.sprite.y - 42, dealt, 'enemy');
            }
            const blockedHit =
              d.hp > 0 &&
              (d.shield > 0 ||
                (d.shieldHp !== undefined && d.shieldHp > 0) ||
                (hasShieldTurret && dealt < d.maxHp * 0.2) ||
                ((d.id === 'hero_h05' || d.id === 'hero_h04' || d.isWolverine) &&
                  dealt < d.maxHp * 0.14));
            if (blockedHit) {
              this.applyUnitBlockFeedback(
                d.sprite,
                p.vx >= 0 ? 1 : -1,
                d.motion,
                !d.heroActionSpec && d.isWolverine && this.textures.exists('wolverine-sheet')
                  ? 'wolv-guard'
                  : undefined,
                !d.heroActionSpec && d.isWolverine && this.textures.exists('wolverine-sheet')
                  ? 'wolv-run'
                  : undefined
              );
              if (d.heroActionSpec) {
                this.playGiantActionAnim(d.sprite, d.heroActionSpec.anims.block, 'low');
              }
            } else {
              this.applyUnitHitFeedback(
                d.sprite,
                d.shadow,
                p.vx >= 0 ? 1 : -1,
                false,
                undefined,
                undefined,
                d.motion,
                d.customColorHex
              );
              if (d.heroActionSpec && d.hp > 0) {
                this.playGiantActionAnim(d.sprite, d.heroActionSpec.anims.hurt, 'low');
              } else if (d.hitAnimKey && d.hp > 0) {
                this.playGiantActionAnim(d.sprite, d.hitAnimKey, 'low');
              } else if (d.isWolverine && this.textures.exists('wolverine-sheet')) {
                this.playOneShotAnim(d.sprite, 'wolv-guard', 'wolv-run');
              }
            }
            if (p.kind === 'missile' || p.kind === 'homing') {
              this.spawnSparkBurst(p.sprite.x, p.sprite.y, true);
              this.spawnSurfaceExplosion(p.sprite.x, p.sprite.y, p.kind === 'missile');
            } else {
              this.spawnSparkBurst(p.sprite.x, p.sprite.y, false);
            }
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
          this.liveHeroMech.sprite.visible &&
          Math.abs(p.sprite.x - this.liveHeroMech.sprite.x) < 38
        ) {
          const m = this.liveHeroMech;
          const mitigated = Math.max(3, Math.round(p.damage * (hasShieldTurret ? 0.45 : 0.75)));
          const dealt = this.applyHeroTechHitToPlayerTarget(m, mitigated, true);
          this.spawnDamageNumber(m.sprite.x, m.sprite.y - 96, dealt, 'enemy');
          const hitAnim = !m.isGiantSheet && this.textures.exists('hero-mech-sheet')
            ? 'hero-mech-ai-hit'
            : undefined;
          const walkAnim = !m.isGiantSheet && this.textures.exists('hero-mech-sheet')
            ? 'hero-mech-ai-walk'
            : undefined;
          if (m.hp > 0 && (m.shield > 0 || (hasShieldTurret && dealt < m.maxHp * 0.12))) {
            this.applyUnitBlockFeedback(m.sprite, p.vx >= 0 ? 1 : -1, m.motion);
            if (m.actionSpec) {
              this.playGiantActionAnim(m.sprite, m.actionSpec.blockAnimKey, 'low');
            }
          } else {
            this.applyUnitHitFeedback(
              m.sprite,
              m.shadow,
              p.vx >= 0 ? 1 : -1,
              true,
              hitAnim,
              walkAnim,
              m.motion
            );
            if (m.hp > 0 && m.actionSpec) {
              this.playGiantActionAnim(m.sprite, m.actionSpec.hurtAnimKey, 'low');
            }
          }
          this.spawnSparkBurst(p.sprite.x, p.sprite.y, true);
          if (p.kind === 'missile' || p.kind === 'homing') {
            this.spawnSurfaceExplosion(p.sprite.x, p.sprite.y, true);
          }
          if (m.hp <= 0) {
            this.syncGiantWalkAnimation(
              m.sprite,
              m.walkAnimKey,
              m.idleTextureKey,
              m.idleFrame,
              false,
              true
            );
            this.spawnSurfaceExplosion(m.sprite.x, groundY - 48, true);
            audioSystem.playSfx('explosion');
            this.enqueueDyingUnit(
              m.sprite,
              m.shadow,
              m.motion,
              m.flying ? groundY - m.hoverOffsetY : groundY,
              m.sprite.flipX ? -1 : 1,
              p.vx >= 0 ? 1 : -1
            );
            const trackedMech = this.activeBattleGiants.get(m.id);
            if (trackedMech) {
              trackedMech.hp = 0;
              trackedMech.destroyed = true;
            }
            this.liveHeroMech = null;
          }
          hit = true;
        }
        if (!hit && groundImpact) {
          if (p.kind === 'missile') {
            this.spawnSurfaceExplosion(p.sprite.x, groundY - 6, false);
          }
          hit = true;
        }
      }

      if (hit || p.lifeMs <= 0) {
        this.releasePooledProjectile(p.sprite);
        this.liveProjectiles.splice(i, 1);
      }
    }

    // 5. 清除陣亡單位（含敵方剖面設施摧毀結算，即時降低敵基地開發度）
    for (let i = this.liveEnemies.length - 1; i >= 0; i -= 1) {
      const e = this.liveEnemies[i]!;
      if (e.hp <= 0) {
        if (e.tacticBadge && e.tacticBadge.active) {
          e.tacticBadge.destroy();
          e.tacticBadge = undefined;
        }
        if (e.combatUid !== undefined) {
          this.comboSystem.removeTarget(e.combatUid);
        }
        if (e.isGiantMonster) {
          this.recordAchievementProgress('defeat_boss', 1, 'add');
        }
        if (e.bossProfile) {
          this.game.events.emit('cutscene:show', {
            header: `🏆 BOSS 擊破 // ${e.bossProfile.name}`,
            lines: [e.bossProfile.defeatLine],
            durationMs: 2800,
            speakerSide: 'enemy',
          });
        }
        const boomY = e.isEnemyFacility
          ? e.sprite.y - 24
          : e.flying
            ? e.sprite.y - 20
            : groundY - 20;
        this.spawnSurfaceExplosion(e.sprite.x, boomY, true);
        audioSystem.playSfx('explosion');
        if (e.isEnemyFacility && e.enemyFacilityId) {
          const destroyRes = this.enemyAISystem.destroyFacility(e.enemyFacilityId);
          if (destroyRes.destroyed) {
            this.counterattackFacilitiesDestroyed += 1;
            this.counterattackDevReduced += destroyRes.devReduced;
            this.lastMessage = destroyRes.message;
            const rubbleBox = this.add
              .rectangle(e.sprite.x, e.sprite.y - 24, 76, 46, PALETTE_HEX.VOID_BLACK, 0.88)
              .setStrokeStyle(1, PALETTE_HEX.CRIMSON_RED, 0.7);
            const rubbleTxt = this.add
              .text(e.sprite.x, e.sprite.y - 24, '已摧毀', {
                fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
                fontSize: '10px',
                color: PALETTE.CRIMSON_RED,
              })
              .setOrigin(0.5, 0.5)
              .setResolution(2);
            this.surfaceBattleLayer.add([rubbleBox, rubbleTxt]);

            const pop = this.add
              .text(e.sprite.x, e.sprite.y - 48, `💥 敵勢 -${destroyRes.devReduced}%`, {
                fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", monospace',
                fontSize: '11px',
                color: PALETTE.GOLD_BRIGHT,
                backgroundColor: PALETTE.VOID_BLACK,
                padding: { x: 4, y: 1 },
              })
              .setOrigin(0.5, 1)
              .setDepth(9570)
              .setResolution(2);
            this.tweens.add({
              targets: pop,
              y: pop.y - 26,
              alpha: 0,
              duration: 1300,
              ease: 'Cubic.easeOut',
              onComplete: () => pop.destroy(),
            });
            this.emitHudState();
          }
          e.sprite.destroy();
          e.shadow.destroy();
        } else {
          this.syncGiantWalkAnimation(
            e.sprite,
            e.walkAnimKey,
            e.idleTextureKey,
            e.idleFrame,
            false,
            true
          );
          this.enqueueDyingUnit(
            e.sprite,
            e.shadow,
            e.motion,
            e.isR1Villain && e.flying ? groundY - 14 : groundY,
            -1,
            1
          );
        }
        this.liveEnemies.splice(i, 1);
      }
    }
    for (let i = this.liveDefenders.length - 1; i >= 0; i -= 1) {
      const d = this.liveDefenders[i]!;
      if (d.hp <= 0) {
        if (d.heroActionSpec) {
          this.syncGiantWalkAnimation(
            d.sprite,
            d.heroActionSpec.anims.walk,
            d.heroActionSpec.sheetKey,
            0,
            false,
            true
          );
        } else if (d.walkAnimKey && d.idleTextureKey !== undefined) {
          this.syncGiantWalkAnimation(
            d.sprite,
            d.walkAnimKey,
            d.idleTextureKey,
            d.idleFrame ?? 0,
            false,
            true
          );
        }
        this.spawnSurfaceExplosion(d.sprite.x, groundY - 16, false);
        this.enqueueDyingUnit(
          d.sprite,
          d.shadow,
          d.motion,
          d.vehicleSpec
            ? groundY - d.vehicleSpec.cruiseOffsetY
            : d.isR1Hero && d.flying
              ? groundY - 14
              : groundY,
          d.sprite.flipX ? -1 : 1,
          -1,
          d.vehicleLabel
        );
        if (this.activeBattleGiants.has(d.id)) {
          const trackedExtra = this.activeBattleGiants.get(d.id);
          if (trackedExtra) {
            trackedExtra.hp = 0;
            trackedExtra.destroyed = true;
          }
        } else {
          this.activeBattleFallenHeroes.add(d.id);
        }
        this.liveDefenders.splice(i, 1);
      }
    }
    if (this.liveHeroMech && this.liveHeroMech.hp <= 0) {
      const m = this.liveHeroMech;
      this.tweens.killTweensOf(m.sprite);
      this.syncGiantWalkAnimation(
        m.sprite,
        m.walkAnimKey,
        m.idleTextureKey,
        m.idleFrame,
        false,
        true
      );
      this.spawnSurfaceExplosion(m.sprite.x, groundY - 48, true);
      audioSystem.playSfx('explosion');
      this.enqueueDyingUnit(
        m.sprite,
        m.shadow,
        m.motion,
        m.flying ? groundY - m.hoverOffsetY : groundY,
        m.sprite.flipX ? -1 : 1,
        -1
      );
      const trackedMech = this.activeBattleGiants.get(m.id);
      if (trackedMech) {
        trackedMech.hp = 0;
        trackedMech.destroyed = true;
      }
      this.liveHeroMech = null;
    }

    // 6. 勝負結算與節流血條更新（20fps 血條重繪，節省 Graphics 三角化開銷）
    // 地面防衛戰我方單位全滅唔會即刻判輸：敵軍繼續攻打地上設施與入口，攻破入口後先結束地面戰並啟動地下入侵
    if (this.liveEnemies.length === 0) {
      this.finishLiveSurfaceBattle(true);
    } else if (
      entranceBreached ||
      ((this.liveWaveIsCounterattack || this.liveWaveIsEarlyMonster) &&
        this.liveDefenders.length === 0 &&
        !this.liveHeroMech)
    ) {
      this.finishLiveSurfaceBattle(false);
    } else {
      this.hpBarRedrawAccumMs += delta;
      if (this.hpBarRedrawAccumMs >= HP_BAR_REDRAW_INTERVAL_MS) {
        this.hpBarRedrawAccumMs = 0;
        this.renderLiveBattleHpBars();
      }
    }
  }

  private triggerCustomHeroSpecial(
    def: (typeof this.liveDefenders)[number],
    groundY: number
  ): void {
    const specialId = def.customSpecialId;
    if (!specialId || !def.sprite.active) return;
    const spec = getCustomHeroSpecial(specialId);
    const labelColor =
      this.customHero !== null
        ? getCustomHeroColor(this.customHero.colorId).css
        : PALETTE.GOLD_BRIGHT;

    const tag = this.add
      .text(def.sprite.x, def.sprite.y - 62, `★ ${def.name}：${spec.name}！`, {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: labelColor,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9590);
    this.tweens.add({
      targets: tag,
      y: def.sprite.y - 92,
      alpha: 0,
      delay: 650,
      duration: 450,
      ease: 'Cubic.easeOut',
      onComplete: () => tag.destroy(),
    });
    audioSystem.playSfx('special');
    triggerProceduralSpecialBurst(
      def.motion,
      def.sprite.x,
      def.sprite.y - 26,
      def.customColorHex ?? PALETTE_HEX.GOLD_BRIGHT,
      PALETTE_HEX.PURE_WHITE,
      this.battleParticlePool,
      def.sprite.flipX ? -1 : 1
    );

    if (specialId === 'beam_aoe') {
      const targets = this.liveEnemies.slice(0, 3);
      const dmg = Math.max(24, Math.round(def.atk * 0.75));
      for (const e of targets) {
        if (!e.sprite.active) continue;
        const targetY = e.flying ? e.sprite.y - 24 : groundY - (e.isGiant ? 66 : 26);
        this.spawnLaserBeam(def.sprite.x + 12, groundY - 30, e.sprite.x, targetY);
        this.applyHeroTechHitToEnemy(e, dmg, false);
        this.spawnSparkBurst(e.sprite.x, targetY, true);
        this.spawnSurfaceExplosion(e.sprite.x, targetY, false);
      }
      return;
    }

    if (specialId === 'heal_allies') {
      for (const ally of this.liveDefenders) {
        if (!ally.sprite.active || ally.fusedHidden) continue;
        ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.25));
        const ring = this.add.graphics({ x: ally.sprite.x, y: groundY - 24 }).setDepth(9560);
        ring.lineStyle(3, PALETTE_HEX.EMERALD_GREEN, 0.95);
        ring.strokeCircle(0, 0, 14);
        this.tweens.add({
          targets: ring,
          scaleX: 2.2,
          scaleY: 2.2,
          alpha: 0,
          duration: 420,
          onComplete: () => ring.destroy(),
        });
      }
      if (this.liveHeroMech && this.liveHeroMech.sprite.active) {
        this.liveHeroMech.hp = Math.min(
          this.liveHeroMech.maxHp,
          this.liveHeroMech.hp + Math.round(this.liveHeroMech.maxHp * 0.15)
        );
      }
      return;
    }

    if (specialId === 'shield') {
      for (const ally of this.liveDefenders) {
        if (!ally.sprite.active || ally.fusedHidden) continue;
        ally.shieldHp = (ally.shieldHp ?? 0) + 65;
        const ring = this.add.graphics({ x: ally.sprite.x, y: groundY - 24 }).setDepth(9560);
        ring.lineStyle(3, PALETTE_HEX.CYBER_CYAN, 0.95);
        ring.strokeCircle(0, 0, 16);
        this.tweens.add({
          targets: ring,
          scaleX: 2.0,
          scaleY: 2.0,
          alpha: 0,
          duration: 460,
          onComplete: () => ring.destroy(),
        });
      }
      const front = this.liveEnemies[0];
      if (front && front.sprite.active) {
        this.applyHeroTechHitToEnemy(front, 18, true, def);
        this.spawnSparkBurst(front.sprite.x, groundY - 26, false);
      }
      return;
    }

    // multi_hit: 3 連高速斬擊
    const front = this.liveEnemies[0];
    if (!front || !front.sprite.active) return;
    const perHitDmg = Math.max(16, Math.round(def.atk * 0.45));
    for (let hitIdx = 0; hitIdx < 3; hitIdx += 1) {
      this.time.delayedCall(hitIdx * 120, () => {
        if (!this.liveBattleActive || !front.sprite.active || front.hp <= 0) return;
        this.applyHeroTechHitToEnemy(front, perHitDmg, true, def);
        const slash = this.add
          .image(front.sprite.x + (hitIdx - 1) * 10, groundY - 28 - hitIdx * 5, 'fx-claw-slash')
          .setDepth(9545)
          .setScale(1.25)
          .setTint(def.customColorHex ?? PALETTE_HEX.GOLD_BRIGHT);
        this.tweens.add({
          targets: slash,
          alpha: 0,
          scaleX: 1.65,
          scaleY: 1.65,
          duration: 220,
          onComplete: () => slash.destroy(),
        });
        this.spawnSparkBurst(front.sprite.x, groundY - 28, false);
      });
    }
  }

  private finishLiveSurfaceBattle(victory: boolean): void {
    const wasCounterattack = this.liveWaveIsCounterattack;
    const wasEarlyMonster = this.liveWaveIsEarlyMonster;
    this.liveWaveIsCounterattack = false;
    this.liveWaveIsEarlyMonster = false;
    this.liveBattleActive = false;
    this.battleSessionId += 1;
    if (this.sentaiDockingText) {
      if (this.sentaiDockingText.active) this.sentaiDockingText.destroy();
      this.sentaiDockingText = null;
    }
    if (this.camAutoMode === 'special_closeup') {
      this.game.events.emit('special:closeupEnd');
    }
    this.camAutoMode = 'none';
    this.camAutoTimerMs = 0;
    this.sentaiFusionActive = false;
    this.sentaiFusingInProgress = false;
    this.sentaiFusionRemainingMs = 0;
    this.sentaiFusionCooldownMs = 0;
    this.sentaiFinisherCooldownMs = 0;
    this.sentaiMechWasSpawnedByFusion = false;
    this.sentaiPreFusionMechState = null;
    this.giantLoadoutSwitchCooldownMs = 0;
    this.resetPairComboCooldowns();
    this.comboSystem.reset();
    if (this.comboFxGraphics) this.comboFxGraphics.clear();
    if (this.battleLaserGraphics) this.battleLaserGraphics.clear();
    this.clearActiveBeams();
    this.releaseAllBattlePools();
    if (wasCounterattack || wasEarlyMonster) {
      this.undergroundBreachDeferred = false;
      this.undergroundReinforceDeferred = false;
      this.undergroundPostVictoryWavePending = false;
      this.undergroundPostVictoryDelayMs = 0;
      this.undergroundPostVictoryWarned = false;
    } else if (victory) {
      // 迎擊勝利後：若地面戰期間累積咗延後入侵，改以「新一波／另一波」延遲 7.5 秒登場＋預警訊息，唔好即刻無交代突破入口
      if (this.undergroundBreachDeferred || this.undergroundReinforceDeferred) {
        this.undergroundPostVictoryWavePending = true;
        this.undergroundPostVictoryDelayMs = 7500;
        this.undergroundPostVictoryWarned = false;
      }
    } else {
      // 地面入口被攻破：地面戰結束後立即銜接既有 deferred 地下入侵系統
      this.undergroundPostVictoryWavePending = false;
      this.undergroundPostVictoryDelayMs = 0;
      this.undergroundPostVictoryWarned = false;
      if (!this.undergroundBreachTriggered) {
        this.undergroundBreachDeferred = true;
      } else if (
        this.undergroundInvaderUnits.length === 0 &&
        this.pendingInvaderSpawns === 0
      ) {
        this.undergroundReinforceDeferred = true;
      }
    }
    this.surfaceAlliesWipedNotified = false;
    this.surfaceFacilityHpMap.clear();
    this.surfaceDamageVisuals.clear();
    this.playSurfaceDisguiseTransform(false);
    this.clearSurfaceRubbleOverlays();
    this.hideFusionLetterbox(true);
    const hasActiveEventInvaders =
      this.undergroundInvaderUnits.some((inv) => inv.source === 'event') ||
      (this.pendingInvaderSpawns > 0 && this.nextInvaderSpawnSource === 'event');
    const hasActiveBreachInvaders =
      !victory &&
      !wasCounterattack &&
      !wasEarlyMonster &&
      (this.undergroundInvaderUnits.length > 0 || this.pendingInvaderSpawns > 0);
    const hasDeferredUndergroundInvasion =
      this.undergroundBreachDeferred || this.undergroundReinforceDeferred;
    if (
      !hasDeferredUndergroundInvasion &&
      !hasActiveEventInvaders &&
      !hasActiveBreachInvaders
    ) {
      this.cleanupUndergroundInvasion();
    }
    this.battleAuraGraphics.clear();
    this.battleHpGraphics.clear();
    this.bossTelegraphGraphics.clear();
    this.bossTelegraphText.setVisible(false);
    // 結算巨機損傷（地獄難度進入維修冷卻）與英雄跨戰鬥血量保留
    if (this.liveHeroMech) {
      const tracked = this.activeBattleGiants.get(this.liveHeroMech.id);
      if (tracked) {
        tracked.hp = Math.max(0, this.liveHeroMech.hp);
        tracked.maxHp = Math.max(1, this.liveHeroMech.maxHp);
        tracked.destroyed = this.liveHeroMech.hp <= 0;
      }
    }
    for (const d of this.liveDefenders) {
      const tracked = this.activeBattleGiants.get(d.id);
      if (tracked) {
        tracked.hp = Math.max(0, d.hp);
        tracked.maxHp = Math.max(1, d.maxHp);
        tracked.destroyed = d.hp <= 0;
      }
    }
    const giantCdNote = this.applyHellGiantCooldownsAfterBattle();
    this.rebuildRoomVisuals();

    this.liveJet = null;
    this.liveHeroMech = null;
    this.liveProjectiles = [];
    this.surfaceBattleLayer.removeAll(true);
    this.liveEnemies = [];

    const survivors: Array<{ id: string; hp: number; survived: boolean }> = [];
    for (const d of this.liveDefenders) {
      if (GIANT_HERO_UNITS.some((g) => g.id === d.id)) continue;
      const rosterUnit = this.personnelSystem.roster.find((u) => u.id === d.id);
      const hpRatio = Phaser.Math.Clamp(d.hp / Math.max(1, d.maxHp), 0, 1);
      const mappedHp = rosterUnit
        ? Math.max(1, Math.round(rosterUnit.maxHp * hpRatio))
        : Math.max(1, Math.round(d.hp));
      survivors.push({
        id: d.id,
        hp: mappedHp,
        survived: d.hp > 0,
      });
    }
    for (const fallenId of this.activeBattleFallenHeroes) {
      if (!survivors.some((s) => s.id === fallenId)) {
        survivors.push({ id: fallenId, hp: 1, survived: false });
      }
    }
    this.activeBattleFallenHeroes.clear();
    this.liveDefenders = [];
    this.personnelSystem.applyBattleResults(survivors, victory);
    const liveBondLogs = this.bondSystem.recordBattleTogether(survivors.map((s) => s.id));
    if (liveBondLogs.length > 0) {
      this.game.events.emit('cutscene:show', liveBondLogs[0]!);
    }

    const postMedEff = this.getFacilityEfficiencies();
    const postMedStatus = this.personnelSystem.getHeroMedicalStatus(
      this.roomSystem.rooms,
      postMedEff.medical * postMedEff.powerGridFactor
    );
    const medWarnNote =
      postMedStatus.injuredCount > 0 && postMedStatus.operationalMedicalRooms === 0
        ? '｜⚠ 無保健室，傷兵回復極慢！'
        : '';
    const postBattleExtraNote = `${giantCdNote ? `｜${giantCdNote}` : ''}${medWarnNote}`;

    // 戰鬥結束：鋼爪俠同警衛返入地底基地，恢復顯示
    if (this.testUnit) this.testUnit.setVisible(true);
    if (this.wolverineShadow) this.wolverineShadow.setVisible(true);
    for (const st of this.ambientStaff) {
      st.sprite.setVisible(true);
      st.shadow.setVisible(true);
      st.reaction = 'ambient';
      st.sprite.setAngle(0);
    }

    if (wasEarlyMonster) {
      if (victory) {
        this.economySystem.addFunds(1500);
        this.economySystem.state.ammo = Math.min(
          ECONOMY_LIMITS.MAX_AMMO,
          this.economySystem.state.ammo + 10
        );
        this.lastMessage = EARLY_ONBOARDING_MONSTER.victoryLine;
        this.game.events.emit('transition:stinger', {
          kind: 'victory',
          title: '★ FIRST VICTORY // 初陣大捷 ★',
          subtitle: '成功擊退來襲怪獸（+1,500 萬、繳獲彈藥 +10 發）',
        });
        this.game.events.emit('cutscene:show', {
          header: '★ FIRST VICTORY // 初陣捷報',
          lines: [EARLY_ONBOARDING_MONSTER.victoryLine],
          durationMs: 3200,
        });
      } else {
        this.lastMessage = EARLY_ONBOARDING_MONSTER.retreatLine;
        this.game.events.emit('transition:stinger', {
          kind: 'defeat',
          title: '✖ SCOUT RETREAT // 先遣撤離 ✖',
          subtitle: '先遣怪獸偵察後撤離・隨時可按 [K] 主動出擊',
        });
        this.game.events.emit('cutscene:show', {
          header: '▲ 劇情通報 // 先遣怪獸撤離',
          lines: [EARLY_ONBOARDING_MONSTER.retreatLine],
          durationMs: 3400,
        });
      }
      this.emitHudState();
      return;
    }
    const diff = getDifficultyConfig(this.difficulty);
    const diffRewardNote = diff.rewardMult !== 1 ? `｜${diff.label}獎勵 ×${diff.rewardMult}` : '';

    if (wasCounterattack) {
      const facTag =
        this.counterattackFacilitiesDestroyed > 0
          ? `｜摧毀 ${this.counterattackFacilitiesDestroyed} 座敵設施（敵開發度 -${this.counterattackDevReduced}%）`
          : '';
      if (victory) {
        const counterFunds = Math.round(
          3000 * diff.rewardMult * (1 + this.playerHeroTechStats.battleBountyPct)
        );
        const counterFood = Math.round(80 * diff.rewardMult);
        this.grantPlayerHeroTechPoints(2);
        this.economySystem.addFunds(counterFunds);
        this.economySystem.state.food = Math.min(
          ECONOMY_LIMITS.MAX_FOOD,
          this.economySystem.state.food + counterFood
        );
        this.enemyAISystem.state.enemyBaseHp = Math.max(
          20,
          this.enemyAISystem.state.enemyBaseHp - 15
        );
        this.moraleBattleMod = Math.min(20, this.moraleBattleMod + 10);
        this.adjustMorale(8);
        this.game.events.emit('transition:stinger', {
          kind: 'victory',
          title: '★ COUNTERATTACK VICTORY // 反攻大捷 ★',
          subtitle: `戰利品 +${counterFunds.toLocaleString()} 萬、糧食 +${counterFood}t、+2 天賦點`,
        });
        this.lastMessage = `🏆 反攻大捷！摧毀敵方前線據點${facTag}（戰利品 +${counterFunds.toLocaleString()} 萬、糧食 +${counterFood}t、+2 天賦點、士氣 +8${diffRewardNote}）！`;
        this.game.events.emit(
          'cutscene:show',
          `🏆 反攻大捷！敵方據點與剖面設施遭重創${facTag}！（+${counterFunds.toLocaleString()} 萬、糧食 +${counterFood}t、+2 天賦點）`
        );
        this.advanceEnemyHeroTechAI(1, '反攻警戒');
      } else {
        this.moraleBattleMod = Math.max(-20, this.moraleBattleMod - 6);
        this.adjustMorale(-5);
        this.game.events.emit('transition:stinger', {
          kind: 'defeat',
          title: '✖ COUNTERATTACK HALTED // 反攻撤回 ✖',
          subtitle: '部隊安全撤回秘密基地重整',
        });
        this.lastMessage =
          this.counterattackFacilitiesDestroyed > 0
            ? `⚠ 反攻受阻撤退，但已摧毀 ${this.counterattackFacilitiesDestroyed} 座敵設施（敵開發度 -${this.counterattackDevReduced}%）！`
            : '⚠ 反攻據點受阻，部隊已安全撤回秘密基地重整！';
        this.game.events.emit(
          'cutscene:show',
          this.counterattackFacilitiesDestroyed > 0
            ? `⚠ 反攻撤回基地，但已成功削弱敵基地開發度 -${this.counterattackDevReduced}%！`
            : '⚠ 反攻部隊安全撤回基地，整備後再戰！'
        );
      }
      this.weatherCitizenNews.onBattleResult(
        Math.floor(this.gameHours / 24) + 1,
        victory,
        true,
        this.wavesCleared,
        this.faction
      );
      this.emitHudState();
      return;
    }

    if (victory) {
      this.wavesCleared += 1;
      this.weatherCitizenNews.onBattleResult(
        Math.floor(this.gameHours / 24) + 1,
        true,
        false,
        this.wavesCleared,
        this.faction
      );
      const endlessClearedSpec =
        this.gameMode === 'endless' ? getEndlessWaveScaling(this.wavesCleared) : null;
      const pts =
        endlessClearedSpec?.isMilestoneBossWave
          ? 4
          : this.liveWaveIsMidBoss || endlessClearedSpec?.isBossWave
            ? 3
            : 2;
      const baseWaveFunds = endlessClearedSpec ? endlessClearedSpec.rewardFunds : 2000;
      const dailyRewardMult = this.gameMode === 'daily' ? this.dailyChallenge.rewardMult : 1;
      const waveFunds = Math.round(
        baseWaveFunds *
          diff.rewardMult *
          dailyRewardMult *
          (1 + this.playerHeroTechStats.battleBountyPct)
      );
      this.grantPlayerHeroTechPoints(pts);
      this.economySystem.addFunds(waveFunds);
      const firstWaveAmmoBonus = this.missionId === 1 && this.wavesCleared === 1 ? 5 : 0;
      if (firstWaveAmmoBonus > 0) {
        this.economySystem.state.ammo = Math.min(
          ECONOMY_LIMITS.MAX_AMMO,
          this.economySystem.state.ammo + firstWaveAmmoBonus
        );
      }
      const ammoBonusNote =
        firstWaveAmmoBonus > 0 ? `、繳獲彈藥 +${firstWaveAmmoBonus} 發` : '';
      this.moraleBattleMod = Math.min(20, this.moraleBattleMod + 8);
      this.adjustMorale(6);
      this.recordAchievementProgress('first_battle_win', 1, 'add');
      this.recordAchievementProgress('battle_veteran_5', 1, 'add');
      if (this.liveWaveIsMidBoss || endlessClearedSpec?.isBossWave) {
        this.recordAchievementProgress('defeat_boss', 1, 'add');
      }
      audioSystem.playSfx('victory');
      if (this.gameMode === 'endless' && endlessClearedSpec) {
        if (endlessClearedSpec.isBossWave) {
          this.endlessBossesDefeated += 1;
        }
        const daysSurvived = Math.floor(this.gameHours / 24) + 1;
        this.endlessScore = computeEndlessScore(
          this.wavesCleared,
          daysSurvived,
          this.endlessBossesDefeated,
          this.economySystem.state.funds
        );
        const nextSpec = getEndlessWaveScaling(this.wavesCleared + 1);
        this.game.events.emit('transition:stinger', {
          kind: 'victory',
          title: `★ ENDLESS WAVE ${this.wavesCleared} CLEARED ★`,
          subtitle: `分數 ${this.endlessScore.toLocaleString()}｜+${waveFunds.toLocaleString()} 萬、+${pts} 天賦點`,
        });
        this.lastMessage = `♾ 無盡第 ${this.wavesCleared} 波突破！（+${waveFunds.toLocaleString()} 萬，+${pts} 天賦點，分數 ${this.endlessScore.toLocaleString()}）下波預告：${nextSpec.bossTitle}`;
        this.game.events.emit(
          'cutscene:show',
          `♾ 無盡第 ${this.wavesCleared} 波殲滅！目前分數 ${this.endlessScore.toLocaleString()}（+${pts} 天賦點）`
        );
      } else {
        this.game.events.emit('transition:stinger', {
          kind: 'victory',
          title: '★ WAVE CLEARED // 防衛勝利 ★',
          subtitle: `獲得 +${waveFunds.toLocaleString()} 萬${ammoBonusNote}、+${pts} 天賦點、士氣 +6`,
        });
        const aiMsg = this.enemyAISystem.recordWaveVictory(this.liveWaveIsMidBoss);
        this.lastMessage = `🎉 地面防衛勝利！（+${waveFunds.toLocaleString()} 萬${ammoBonusNote}${diffRewardNote}，+${pts} 天賦點，士氣 +6，英雄返入基地）${aiMsg}${postBattleExtraNote}`;
        this.game.events.emit('cutscene:show', `🏆 地面敵軍全數殲滅！秘密基地守住咗！（+${pts} 天賦點）`);
        if (
          this.gameMode === 'daily' &&
          this.wavesCleared >= this.dailyChallenge.targetWaves &&
          !this.dailyCompletedThisRun
        ) {
          this.completeDailyChallengeIfNeeded(`守住 ${this.dailyChallenge.targetWaves} 波敵襲`);
        }
      }
      this.advanceEnemyHeroTechAI(this.liveWaveIsMidBoss ? 2 : 1, '波次反制');
      if (this.gameMode !== 'endless') {
        this.scheduleCounterattackIfEligible();
      }
    } else {
      // 地面入口遭攻破唔判落敗：轉入地下入侵攻防，只有司令室被占領先判落敗
      this.moraleBattleMod = Math.max(-20, this.moraleBattleMod - 6);
      this.adjustMorale(-6);
      audioSystem.playSfx('alarm');
      this.lastMessage = `🚨 秘密基地入口遭敵軍攻破！敵軍正入侵地底，務必守住司令室！${postBattleExtraNote}`;
      this.game.events.emit(
        'cutscene:show',
        '🚨 基地入口失守！敵軍展開地下入侵——守住司令室就仲有機會反敗為勝！'
      );
      this.weatherCitizenNews.onBattleResult(
        Math.floor(this.gameHours / 24) + 1,
        false,
        false,
        this.wavesCleared,
        this.faction
      );
    }
    this.emitHudState();
  }

  private isPointerBlockedByUi(pointer: Phaser.Input.Pointer): boolean {
    if (this.registry.get('uiModalOpen') === true) return true;
    if (this.registry.get('uiTouchPointerId') === pointer.id) return true;
    if (pointer.wasTouch && !this.photoModeActive) {
      const topH = Number(this.registry.get('uiTopBarH') ?? 0);
      const bottomH = Number(this.registry.get('uiBottomDockH') ?? 0);
      if (topH > 0 && pointer.y <= topH) return true;
      if (bottomH > 0 && pointer.y >= this.scale.height - bottomH) return true;
    }
    return !pointer.wasTouch && this.registry.get('pointerOverUI') === true;
  }

  private beginPinchGesture(): void {
    const iter = this.activeTouches.values();
    const p1 = iter.next().value;
    const p2 = iter.next().value;
    if (!p1 || !p2) return;

    const cam = this.cameras.main;
    this.cancelCameraAutoFocus();
    this.camVelX = 0;
    this.camVelY = 0;
    this.pinchStartDist = Math.max(10, Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y));
    this.pinchStartZoom = this.camTargetZoom;
    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5;
    this.pinchWorldX =
      this.camTargetCenterX + (midX - cam.width * 0.5) / this.camTargetZoom;
    this.pinchWorldY =
      this.camTargetCenterY + (midY - cam.height * 0.5) / this.camTargetZoom;
    this.isPinching = true;
    this.hadPinchGesture = true;
    this.touchTapPointerId = null;
    this.touchDragMoved = true;
    this.hoverMarker.setVisible(false);
  }

  private resetTouchState(): void {
    this.activeTouches.clear();
    this.touchTapPointerId = null;
    this.touchDragMoved = false;
    this.touchActionCooldownUntil = 0;
    this.isPinching = false;
    this.hadPinchGesture = false;
    this.isPanning = false;
  }

  private setupInput(): void {
    this.input.mouse?.disableContextMenu();
    if (this.input.manager.pointers.length < 4) {
      this.input.addPointer(2);
    }
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };

      const guardKey = (fn: (event?: KeyboardEvent) => void): ((event?: KeyboardEvent) => void) =>
        (event?: KeyboardEvent) => {
          if (this.isTextInputFocused(event?.target)) return;
          fn(event);
        };

      this.input.keyboard.on('keydown-ONE', guardKey(() => this.selectTool('move')));
      this.input.keyboard.on('keydown-TWO', guardKey(() => this.selectTool('dig')));
      this.input.keyboard.on('keydown-THREE', guardKey(() => this.selectTool('corridor')));
      this.input.keyboard.on('keydown-FOUR', guardKey(() => this.selectTool('stairs')));
      this.input.keyboard.on('keydown-FIVE', guardKey(() => this.selectTool('elevator')));
      this.input.keyboard.on('keydown-Q', guardKey(() => this.selectTool('room:command')));
      this.input.keyboard.on('keydown-E', guardKey(() => this.selectTool('room:power')));
      this.input.keyboard.on('keydown-F', guardKey(() => this.selectTool('room:research')));
      this.input.keyboard.on('keydown-G', guardKey(() => this.selectTool('room:factory')));
      this.input.keyboard.on('keydown-H', guardKey(() => this.selectTool('room:warehouse')));
      this.input.keyboard.on('keydown-J', guardKey(() => this.selectTool('room:security')));
      this.input.keyboard.on('keydown-R', guardKey(() => this.selectTool('repair')));
      this.input.keyboard.on('keydown-X', guardKey(() => this.selectTool('demolish')));
      this.input.keyboard.on('keydown-T', guardKey(() => this.selectTool('damage_test')));
      this.input.keyboard.on('keydown-B', guardKey(() => this.onBuildFarm()));
      this.input.keyboard.on('keydown-V', guardKey(() => this.onCycleFood()));
      this.input.keyboard.on('keydown-O', guardKey(() => this.onAssignSecurity()));
      this.input.keyboard.on(
        'keydown-P',
        guardKey(() => {
          if (this.inBattle) return;
          if (this.photoModeActive) this.onPhotoExit();
          else this.onPhotoEnter();
        })
      );
      this.input.keyboard.on(
        'keydown-ESC',
        guardKey(() => {
          if (this.pendingSurfaceBuildType !== null || this.surfaceDemolishMode) {
            this.cancelSurfaceMode(false);
            return;
          }
          if (this.photoModeActive) this.onPhotoExit();
        })
      );
      this.input.keyboard.on(
        'keydown-ENTER',
        guardKey(() => {
          if (this.photoModeActive) this.game.events.emit('photo:captureRequest');
        })
      );
      this.input.keyboard.on('keydown-M', guardKey(() => this.onRestStaff()));
      this.input.keyboard.on('keydown-U', guardKey(() => this.onTransformUnits()));
      this.input.keyboard.on('keydown-K', guardKey(() => this.onStartWaveBattle()));
      this.input.keyboard.on('keydown-I', guardKey(() => this.onRallyUndergroundDefense()));
      this.input.keyboard.on('keydown-L', guardKey(() => this.onAssaultEnemyBase()));
      this.input.keyboard.on('keydown-C', guardKey(() => this.onTriggerSentaiFusion()));
      this.input.keyboard.on('keydown-Y', guardKey(() => this.onTriggerPairCombo()));
      this.input.keyboard.on('keydown-N', guardKey(() => this.onSetGiantMechLoadout()));
      this.input.keyboard.on(
        'keydown-SPACE',
        guardKey((event?: KeyboardEvent) => {
          if (event?.repeat) return;
          if (this.photoModeActive) {
            this.game.events.emit('photo:captureRequest');
            return;
          }
          if (!this.inBattle && !this.bossIntroPaused) {
            event?.preventDefault();
            this.togglePauseMode();
          }
        })
      );
      this.input.keyboard.on(
        'keydown-Z',
        guardKey(() => {
          if (!this.inBattle && !this.photoModeActive) {
            this.triggerWolverineGuard();
            audioSystem.playSfx('click');
          }
        })
      );
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.inBattle) return;
      if (pointer.wasTouch) {
        if (!this.activeTouches.has(pointer.id)) return;
        this.activeTouches.set(pointer.id, { x: pointer.x, y: pointer.y });
        const cam = this.cameras.main;

        if (this.isPinching && this.activeTouches.size >= 2) {
          const iter = this.activeTouches.values();
          const p1 = iter.next().value;
          const p2 = iter.next().value;
          if (!p1 || !p2) return;

          const currDist = Math.max(10, Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y));
          const nextZoom = Phaser.Math.Clamp(
            this.pinchStartZoom * (currDist / this.pinchStartDist),
            0.38,
            2.0
          );
          const midX = (p1.x + p2.x) * 0.5;
          const midY = (p1.y + p2.y) * 0.5;
          this.camTargetZoom = nextZoom;
          this.camTargetCenterX =
            this.pinchWorldX - (midX - cam.width * 0.5) / nextZoom;
          this.camTargetCenterY =
            this.pinchWorldY - (midY - cam.height * 0.5) / nextZoom;
          this.clampCameraTarget();
          return;
        }

        if (this.activeTouches.size === 1 && this.touchTapPointerId === pointer.id) {
          const dx = pointer.x - this.touchTapStartX;
          const dy = pointer.y - this.touchTapStartY;
          if (!this.touchDragMoved && Math.hypot(dx, dy) >= 14) {
            this.touchDragMoved = true;
            this.cancelCameraAutoFocus();
            this.camVelX = 0;
            this.camVelY = 0;
            this.lastDragVelX = 0;
            this.lastDragVelY = 0;
            this.lastDragMoveTime = this.time.now;
            this.hoverMarker.setVisible(false);
          }
          if (this.touchDragMoved) {
            const nextX = this.touchCamStartX - dx / this.camTargetZoom;
            const nextY = this.touchCamStartY - dy / this.camTargetZoom;
            const now = this.time.now;
            const dtMove = Math.max(8, now - this.lastDragMoveTime);
            this.lastDragVelX = ((nextX - this.camTargetCenterX) / dtMove) * 1000;
            this.lastDragVelY = ((nextY - this.camTargetCenterY) / dtMove) * 1000;
            this.lastDragMoveTime = now;
            this.camTargetCenterX = nextX;
            this.camTargetCenterY = nextY;
            this.clampCameraTarget();
          }
        }
        return;
      }

      if (this.isPanning) {
        const nextX = this.camStartX - (pointer.x - this.panStartX) / this.camTargetZoom;
        const nextY = this.camStartY - (pointer.y - this.panStartY) / this.camTargetZoom;
        const now = this.time.now;
        const dtMove = Math.max(8, now - this.lastDragMoveTime);
        this.lastDragVelX = ((nextX - this.camTargetCenterX) / dtMove) * 1000;
        this.lastDragVelY = ((nextY - this.camTargetCenterY) / dtMove) * 1000;
        this.lastDragMoveTime = now;
        this.camTargetCenterX = nextX;
        this.camTargetCenterY = nextY;
        this.clampCameraTarget();
        return;
      }
      if (this.registry.get('pointerOverUI') === true || this.photoModeActive) {
        this.hoverMarker.setVisible(false);
        return;
      }
      const tile = this.pointerToTile(pointer);
      const now = this.time.now;
      if (this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) {
        const changed =
          this.lastHoverCoord === null ||
          this.lastHoverCoord.tx !== tile.tx ||
          this.lastHoverCoord.ty !== tile.ty;
        if (changed) {
          const pos = crossTileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
          this.hoverMarker.setPosition(pos.x, pos.y);
          this.hoverMarker.setVisible(true);
          this.lastHoverCoord = tile;
          this.updateTrapPlacementPreview(tile);
          if (now - this.lastHoverEmitAtMs >= HOVER_HUD_THROTTLE_MS) {
            this.lastHoverEmitAtMs = now;
            this.emitHudState();
          }
        }
      } else if (this.lastHoverCoord !== null) {
        this.hoverMarker.setVisible(false);
        this.lastHoverCoord = null;
        this.updateTrapPlacementPreview(null);
        if (now - this.lastHoverEmitAtMs >= HOVER_HUD_THROTTLE_MS) {
          this.lastHoverEmitAtMs = now;
          this.emitHudState();
        }
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.inBattle || this.isPointerBlockedByUi(pointer)) return;

      if (pointer.wasTouch) {
        this.activeTouches.set(pointer.id, { x: pointer.x, y: pointer.y });
        if (this.activeTouches.size === 1 && !this.hadPinchGesture) {
          this.touchTapPointerId = pointer.id;
          this.touchTapStartX = pointer.x;
          this.touchTapStartY = pointer.y;
          this.touchCamStartX = this.camTargetCenterX;
          this.touchCamStartY = this.camTargetCenterY;
          this.touchDragMoved = false;

          const tile = this.pointerToTile(pointer);
          if (this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) {
            const pos = crossTileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
            this.hoverMarker.setPosition(pos.x, pos.y);
            this.hoverMarker.setVisible(true);
            this.lastHoverCoord = tile;
            this.emitHudState();
          }
        } else if (this.activeTouches.size >= 2) {
          this.beginPinchGesture();
        }
        return;
      }

      if (pointer.rightButtonDown() || pointer.middleButtonDown()) {
        if (
          pointer.rightButtonDown() &&
          (this.pendingSurfaceBuildType !== null || this.surfaceDemolishMode)
        ) {
          this.cancelSurfaceMode(false);
          return;
        }
        this.cancelCameraAutoFocus();
        this.isPanning = true;
        this.panStartX = pointer.x;
        this.panStartY = pointer.y;
        this.camStartX = this.camTargetCenterX;
        this.camStartY = this.camTargetCenterY;
        this.camVelX = 0;
        this.camVelY = 0;
        this.lastDragVelX = 0;
        this.lastDragVelY = 0;
        this.lastDragMoveTime = this.time.now;
        return;
      }
      if (pointer.leftButtonDown()) {
        if (this.photoModeActive) {
          this.isPanning = true;
          this.panStartX = pointer.x;
          this.panStartY = pointer.y;
          this.camStartX = this.cameras.main.scrollX;
          this.camStartY = this.cameras.main.scrollY;
          return;
        }
        if (this.economySystem.state.bankrupt || this.enemyAISystem.state.missionCleared) return;
        if (this.pendingSurfaceBuildType !== null || this.surfaceDemolishMode) {
          const hitSlot = this.pointerToSurfaceSlot(pointer);
          if (hitSlot !== null) {
            if (this.pendingSurfaceBuildType !== null) {
              this.tryPlaceSurfaceAtSlot(hitSlot);
            } else {
              this.tryDemolishSurfaceAtSlot(hitSlot);
            }
            return;
          }
        }
        const tile = this.pointerToTile(pointer);
        if (!this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) return;
        this.handleTileAction(tile);
      }
    });

    const handlePointerRelease = (pointer: Phaser.Input.Pointer, isOutside: boolean): void => {
      if (pointer.wasTouch) {
        if (!this.activeTouches.has(pointer.id)) return;
        const shouldTap =
          !isOutside &&
          !this.photoModeActive &&
          !this.isPinching &&
          !this.hadPinchGesture &&
          !this.touchDragMoved &&
          this.touchTapPointerId === pointer.id &&
          this.time.now >= this.touchActionCooldownUntil;

        this.activeTouches.delete(pointer.id);
        if (this.touchDragMoved || this.hadPinchGesture || this.isPinching) {
          this.touchActionCooldownUntil = this.time.now + 220;
        }
        if (
          this.touchDragMoved &&
          !this.hadPinchGesture &&
          this.activeTouches.size === 0 &&
          this.time.now - this.lastDragMoveTime < 90
        ) {
          this.camVelX = Phaser.Math.Clamp(this.lastDragVelX * 0.45, -900, 900);
          this.camVelY = Phaser.Math.Clamp(this.lastDragVelY * 0.45, -900, 900);
        }

        if (
          shouldTap &&
          !this.inBattle &&
          !this.isPointerBlockedByUi(pointer) &&
          !this.economySystem.state.bankrupt &&
          !this.enemyAISystem.state.missionCleared
        ) {
          if (this.pendingSurfaceBuildType !== null || this.surfaceDemolishMode) {
            const hitSlot = this.pointerToSurfaceSlot(pointer);
            if (hitSlot !== null) {
              if (this.pendingSurfaceBuildType !== null) {
                this.tryPlaceSurfaceAtSlot(hitSlot);
              } else {
                this.tryDemolishSurfaceAtSlot(hitSlot);
              }
              return;
            }
          }
          const tile = this.pointerToTile(pointer);
          if (this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) {
            const pos = crossTileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
            this.hoverMarker.setPosition(pos.x, pos.y);
            this.hoverMarker.setVisible(true);
            this.lastHoverCoord = tile;
            this.handleTileAction(tile);
          }
        }

        if (this.activeTouches.size < 2) {
          this.isPinching = false;
        }
        if (this.activeTouches.size === 1) {
          const remaining = this.activeTouches.entries().next().value;
          if (remaining) {
            const [remId, remPos] = remaining;
            this.touchTapPointerId = remId;
            this.touchTapStartX = remPos.x;
            this.touchTapStartY = remPos.y;
            this.touchCamStartX = this.camTargetCenterX;
            this.touchCamStartY = this.camTargetCenterY;
            this.touchDragMoved = true;
          }
        } else if (this.activeTouches.size === 0) {
          this.touchTapPointerId = null;
          this.touchDragMoved = false;
          this.hadPinchGesture = false;
          this.isPinching = false;
        }
        return;
      }

      if (this.isPanning) {
        this.isPanning = false;
        if (this.time.now - this.lastDragMoveTime < 90) {
          this.camVelX = Phaser.Math.Clamp(this.lastDragVelX * 0.45, -900, 900);
          this.camVelY = Phaser.Math.Clamp(this.lastDragVelY * 0.45, -900, 900);
        }
      }
    };

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      handlePointerRelease(pointer, false);
    });
    this.input.on('pointerupoutside', (pointer: Phaser.Input.Pointer) => {
      handlePointerRelease(pointer, true);
    });
    this.input.on('gameout', () => {
      this.resetTouchState();
    });

    this.input.on(
      'wheel',
      (pointer: Phaser.Input.Pointer, _o: Phaser.GameObjects.GameObject[], _dx: number, deltaY: number) => {
        if (this.inBattle || this.registry.get('pointerOverUI') === true) return;
        this.cancelCameraAutoFocus();
        const cam = this.cameras.main;
        const screenOffX = pointer.x - cam.width * 0.5;
        const screenOffY = pointer.y - cam.height * 0.5;
        const worldAtCursorX = this.camTargetCenterX + screenOffX / this.camTargetZoom;
        const worldAtCursorY = this.camTargetCenterY + screenOffY / this.camTargetZoom;
        const factor = Math.exp(-deltaY * 0.0012);
        const nextZoom = Phaser.Math.Clamp(this.camTargetZoom * factor, 0.38, 2.0);
        this.camTargetZoom = nextZoom;
        this.camTargetCenterX = worldAtCursorX - screenOffX / nextZoom;
        this.camTargetCenterY = worldAtCursorY - screenOffY / nextZoom;
        this.clampCameraTarget();
      }
    );
  }

  private selectTool(tool: BaseToolMode): void {
    if (this.inBattle) return;
    this.currentTool = tool;
    this.updateTrapPlacementPreview(this.lastHoverCoord);
    this.rebuildBuildHintOverlay();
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
        this.recordAchievementProgress('first_dig', 1, 'add');
        this.recordAchievementProgress('dig_master_30', 1, 'add');
        this.refreshTileVisual(tile.tx, tile.ty);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-dirt', 6);
        audioSystem.playSfx('dig');
        if (res.fundsDelta) this.economySystem.addFunds(res.fundsDelta);
        if (res.treasureFound) {
          this.recordAchievementProgress('treasure_hunter_3', 1, 'add');
          this.spawnTreasureEffect(tile.tx, tile.ty);
          this.grantPlayerHeroTechPoints(1);
          res.message = `${res.message}（+1 科技點）`;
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
      if (res.ok) this.completeOnboardingStep('dig');
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'corridor' || this.currentTool === 'stairs') {
      const res = this.mapSystem.buildPassage(tile.tx, tile.ty, this.currentTool, currentFunds);
      if (res.ok) {
        this.recordAchievementProgress('first_room', 1, 'add');
        if (res.fundsDelta) {
          this.economySystem.addFunds(res.fundsDelta);
          this.applyHeroTechCostRebate(res.fundsDelta);
        }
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
        this.recordAchievementProgress('first_room', 1, 'add');
        if (res.fundsDelta) {
          this.economySystem.addFunds(res.fundsDelta);
          this.applyHeroTechCostRebate(res.fundsDelta);
        }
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
      if (
        this.gameMode === 'daily' &&
        this.dailyChallenge.forbidAuxPower &&
        roomType === 'aux_power'
      ) {
        audioSystem.playSfx('alert');
        this.lastMessage = '🚫 每日挑戰詞綴【禁輔動力】生效中：無法建造輔助動力室！';
        this.emitHudState();
        return;
      }
      const res = this.roomSystem.buildRoom(roomType, tile.tx, tile.ty, this.mapSystem, currentFunds);
      if (res.ok) {
        this.recordAchievementProgress('first_room', 1, 'add');
        this.recordAchievementProgress('room_builder_8', 1, 'add');
        if (res.fundsDelta) {
          this.economySystem.addFunds(res.fundsDelta);
          this.applyHeroTechCostRebate(res.fundsDelta);
        }
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-spark', 6);
        audioSystem.playSfx('build');
        this.economySystem.state.dailyMaintenance =
          this.economySystem.calculateDailyMaintenance(this.roomSystem.rooms);
        this.rebuildRoomVisuals();
        this.syncAmbientStaffPopulation();
        // 起完房自動切返移動工具，避免誤連點再起同款房
        this.currentTool = 'move';
        this.updateTrapPlacementPreview(this.lastHoverCoord);
        this.markSpaceConnectionsDirty();
      }
      this.lastMessage = res.message;
      if (res.ok) {
        this.completeOnboardingStep('build');
      }
      this.emitHudState();
      return;
    }

    if (this.currentTool.startsWith('trap:')) {
      const trapType = this.currentTool.slice(5) as TrapId;
      const existingTrap = this.roomSystem.getTrapAt(tile.tx, tile.ty);
      if (existingTrap && existingTrap.type === trapType) {
        const upgRes = this.roomSystem.upgradeTrap(existingTrap, currentFunds);
        if (upgRes.ok) {
          if (upgRes.fundsDelta) {
            this.economySystem.addFunds(upgRes.fundsDelta);
            this.applyHeroTechCostRebate(upgRes.fundsDelta);
          }
          this.spawnPixelBurst(tile.tx, tile.ty, 'fx-gold', 6);
          audioSystem.playSfx('victory');
          this.rebuildRoomVisuals();
        } else {
          audioSystem.playSfx('alert');
        }
        this.lastMessage = upgRes.message;
        this.emitHudState();
        return;
      }

      const res = this.roomSystem.buildTrap(trapType, tile.tx, tile.ty, this.mapSystem, currentFunds);
      if (res.ok) {
        this.recordAchievementProgress('first_room', 1, 'add');
        if (res.fundsDelta) {
          this.economySystem.addFunds(res.fundsDelta);
          this.applyHeroTechCostRebate(res.fundsDelta);
        }
        audioSystem.playSfx('build');
        this.rebuildRoomVisuals();
        this.markBuildHintDirty();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'repair') {
      const targetTrap = this.roomSystem.getTrapAt(tile.tx, tile.ty);
      if (targetTrap) {
        const trapRes = this.roomSystem.rearmTrap(targetTrap, currentFunds);
        if (trapRes.ok) {
          if (trapRes.fundsDelta) {
            this.economySystem.addFunds(trapRes.fundsDelta);
            this.applyHeroTechCostRebate(trapRes.fundsDelta);
          }
          this.spawnPixelBurst(tile.tx, tile.ty, 'fx-gold', 5);
          audioSystem.playSfx('build');
          this.rebuildRoomVisuals();
        } else {
          audioSystem.playSfx('alert');
        }
        this.lastMessage = trapRes.message;
        this.emitHudState();
        return;
      }

      const res = this.roomSystem.repairRoomAt(tile.tx, tile.ty, currentFunds);
      if (res.ok) {
        this.recordAchievementProgress('first_room', 1, 'add');
        if (res.fundsDelta) {
          this.economySystem.addFunds(res.fundsDelta);
          this.applyHeroTechCostRebate(res.fundsDelta);
        }
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-gold', 5);
        audioSystem.playSfx('build');
        this.rebuildRoomVisuals();
        this.markBuildHintDirty();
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
        this.recordAchievementProgress('first_dig', 1, 'add');
        this.refreshTileVisual(tile.tx, tile.ty);
        this.spawnPixelBurst(tile.tx, tile.ty, 'fx-dirt', 6);
        audioSystem.playSfx('explosion');
        this.economySystem.state.dailyMaintenance =
          this.economySystem.calculateDailyMaintenance(this.roomSystem.rooms);
        this.rebuildRoomVisuals();
        this.syncAmbientStaffPopulation();
        this.markSpaceConnectionsDirty();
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
    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }
    this.wolverineIdleMs = 0;

    // 批25止穿牆：英雄改用BFS逐格尋路，垂直段只准經升降機／樓梯；
    // 目標去唔到就停最近可達格，唔再直線斜穿泥岩／房間／槽。
    const path = this.findUndergroundPath({ ...this.unitTile }, target);
    const destination = path.length > 0 ? path[path.length - 1]! : { ...this.unitTile };
    const destWorld = crossTileToWorld(
      destination.tx,
      destination.ty,
      this.mapOriginX,
      this.mapOriginY
    );
    this.targetMarker.setPosition(destWorld.x, destWorld.y);
    this.targetMarker.setVisible(true);

    if (path.length === 0) {
      this.targetMarker.setVisible(false);
      this.emitHudState();
      return;
    }

    let stepIndex = 0;
    const runStep = (): void => {
      const stepTile = path[stepIndex];
      if (!stepTile) {
        this.moveTween = null;
        this.targetMarker.setVisible(false);
        this.testUnit.setAlpha(1);
        this.triggerWolverineSlash();
        this.emitHudState();
        return;
      }
      const stepWorld = crossTileToWorld(
        stepTile.tx,
        stepTile.ty,
        this.mapOriginX,
        this.mapOriginY
      );
      const floorY = stepWorld.y + GAME_CONSTANTS.CROSS_TILE_HEIGHT / 2 - 5;
      const startY = this.wolverineBaseY;
      const isVertical = Math.abs(floorY - startY) > 4;
      if (Math.abs(stepWorld.x - this.testUnit.x) > 2) {
        this.testUnit.setFlipX(stepWorld.x < this.testUnit.x);
      }
      const dist = Phaser.Math.Distance.Between(
        this.testUnit.x,
        startY,
        stepWorld.x,
        floorY
      );
      // 垂直段即乘搭升降機：慢少少＋廂體同步跟層＋輕微入廂壓暗（配合槽前門框遮罩），唔浮喺槽前跌落去
      const speed = isVertical ? 150 : 220;
      const duration = Math.max(120, Math.min(900, (dist / speed) * 1000));
      const tracker = { y: startY };
      // 批25 QA修正：廂體唔用獨立 tween（會同英雄唔同步先到站），
      // 垂直段開始時廂體定位喺英雄所在層，之後逐幀跟英雄 Y 插值。
      let cabinFollow: {
        sprite: Phaser.GameObjects.Image;
        fromY: number;
        toY: number;
      } | null = null;
      if (isVertical) {
        const isElevStep =
          this.mapSystem.getTile(this.unitTile.tx, this.unitTile.ty)?.structure === 'elevator' ||
          this.mapSystem.getTile(stepTile.tx, stepTile.ty)?.structure === 'elevator';
        if (isElevStep) {
          this.syncElevatorCabinForColumn(stepTile.tx);
          const entry = this.elevatorCabins.get(stepTile.tx);
          if (entry) {
            entry.tween?.stop();
            entry.tween = null;
            const fromPos = crossTileToWorld(
              stepTile.tx,
              this.unitTile.ty,
              this.mapOriginX,
              this.mapOriginY
            );
            entry.sprite.setPosition(fromPos.x, fromPos.y);
            entry.currentTy = stepTile.ty;
            cabinFollow = { sprite: entry.sprite, fromY: fromPos.y, toY: stepWorld.y };
          }
        }
        this.tweens.add({
          targets: this.testUnit,
          alpha: 0.78,
          duration: duration * 0.35,
          yoyo: true,
          hold: duration * 0.3,
        });
      }
      this.moveTween = this.tweens.add({
        targets: this.testUnit,
        x: stepWorld.x,
        duration,
        ease: 'Sine.easeInOut',
        onUpdate: (tween) => {
          tracker.y = Phaser.Math.Linear(
            startY,
            floorY,
            Phaser.Math.Clamp(tween.progress, 0, 1)
          );
          this.wolverineBaseY = tracker.y;
          if (cabinFollow) {
            const ratio =
              Math.abs(floorY - startY) > 0.001
                ? Phaser.Math.Clamp((tracker.y - startY) / (floorY - startY), 0, 1)
                : 1;
            cabinFollow.sprite.y = Phaser.Math.Linear(
              cabinFollow.fromY,
              cabinFollow.toY,
              ratio
            );
          }
        },
        onComplete: () => {
          if (cabinFollow) cabinFollow.sprite.y = cabinFollow.toY;
          this.wolverineBaseY = floorY;
          this.testUnit.y = floorY;
          this.unitTile = { ...stepTile };
          stepIndex += 1;
          runStep();
        },
      });
      if (this.simulationPaused && this.moveTween) {
        this.moveTween.pause();
      }
    };
    runStep();
  }

  private describeRoomStatus(room: RoomInstance): string {
    if (room.status === 'constructing') return `建造中（剩 ${room.remainingBuildHours.toFixed(1)}h）`;
    if (room.status === 'unpowered') return '停運（斷動力）';
    return '運作中';
  }

  private emitHudState(): void {
    // dev mode 無限資金：每次 HUD 同步前回填（正常模式 devModeActive=false，零影響）
    if (this.devModeActive) this.refillDevResources();
    const hoverData = this.lastHoverCoord
      ? this.mapSystem.getTile(this.lastHoverCoord.tx, this.lastHoverCoord.ty)
      : null;
    const hoverRoom = hoverData
      ? this.roomSystem.getRoomAt(hoverData.tx, hoverData.ty)
      : null;
    const hoverTrap = hoverData
      ? this.roomSystem.getTrapAt(hoverData.tx, hoverData.ty)
      : null;
    if (hoverTrap) {
      this.roomSystem.normalizeTrap(hoverTrap);
    }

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
    const mirrorSummary = this.enemyAISystem.getMirrorSummary();
    const enemyResStage = this.enemyAISystem.getEnemyResourceStage();
    const econProj = this.calculateGoodsEconomyDailyProjection();
    const aliveGiants = this.giantWeaponSystem.getAliveUnits();
    const moraleFx = this.getMoraleEffect();
    const moraleBreakdown = this.getCurrentMoraleBreakdown();
    const manageTechBonuses = this.getManageTechBonuses();
    const personnelSummary = this.personnelSystem.getSummary(this.roomSystem.rooms);
    // 敵方基地改由獨立場景呈現；我方基地主畫面不再疊加敵基即時建設進度條（保留里程碑警告通訊）
    this.enemyMirrorHud.setVisible(false);
    this.updateEnemyMirrorHud();

    const sentaiSpec = SENTAI_FUSION_CONFIG[this.faction];
    const squadMembers = this.personnelSystem.getSquadMembers();
    const sentaiAliveCount = this.liveBattleActive
      ? this.sentaiFusionActive
        ? 5
        : this.getAliveSentaiDefenders().length
      : sentaiSpec.memberIds.filter((id) => squadMembers.some((m) => m.id === id && m.hp > 0))
          .length;
    const sentaiReady =
      this.liveBattleActive &&
      !this.sentaiFusionActive &&
      !this.sentaiFusingInProgress &&
      this.sentaiFusionCooldownMs <= 0 &&
      sentaiAliveCount >= 5;

    const unitPool =
      this.faction === 'evil' ? ALL_EXPANDED_VILLAIN_UNITS : ALL_EXPANDED_HERO_UNITS;
    const pairCombosHud: NonNullable<HudStatePayload['comboHud']>['pairCombos'] = [];
    for (let i = 0; i < HERO_PAIR_COMBOS.length; i += 1) {
      const c = HERO_PAIR_COMBOS[i]!;
      if (c.faction !== this.faction) continue;
      const defA = this.liveDefenders.find(
        (d) => d.id === c.memberIds[0] && d.hp > 0 && !d.fusedHidden
      );
      const defB = this.liveDefenders.find(
        (d) => d.id === c.memberIds[1] && d.hp > 0 && !d.fusedHidden
      );
      const onField = this.liveBattleActive && Boolean(defA && defB);
      const energyPct =
        onField && defA && defB ? Math.floor(Math.min(defA.energy, defB.energy)) : 0;
      const cdMs = this.pairComboCooldownArr[i] ?? 0;
      const ready = onField && cdMs <= 0 && energyPct >= c.energyCost;
      const nameA = unitPool.find((u) => u.id === c.memberIds[0])?.name.split('・')[0] ?? '英雄A';
      const nameB = unitPool.find((u) => u.id === c.memberIds[1])?.name.split('・')[0] ?? '英雄B';
      pairCombosHud.push({
        id: c.id,
        name: c.name,
        partnerNames: `${nameA}×${nameB}`,
        energyPct,
        ready,
        cooldownSec: Math.ceil(cdMs / 1000),
        onField,
      });
    }

    const activeLoadout = getGiantMechLoadout(this.giantMechLoadout);

    const pHeroTechHud = this.playerHeroTechStats;
    personnelSummary.doctorCapacity += pHeroTechHud.doctorCapBonus;
    const hudIncomeMult = Math.min(
      MAX_TOTAL_INCOME_MULT,
      manageTechBonuses.incomeMult + pHeroTechHud.surfaceIncomePct
    );
    const hudExtraIncomeRatio = Math.max(
      0,
      hudIncomeMult / Math.max(1, manageTechBonuses.incomeMult) - 1
    );
    const effectiveDailySurfaceIncome =
      econProj.totalIncome +
      Math.round(econProj.surfaceBase * hudExtraIncomeRatio) +
      pHeroTechHud.dailyBonusFunds;
    const hudTurretEq = getEquippedModifiers(this.equipmentState, 'turret');
    const effectiveTurretPower = Math.round(
      this.facilitySystem.getTotalTurretPower() *
        Math.max(
          0.55,
          Math.min(
            MAX_TOTAL_TURRET_DMG_MULT,
            manageTechBonuses.turretDamageMult + pHeroTechHud.turretDamagePct + hudTurretEq.atkPct
          )
        )
    );

    const trapHudList: TrapHudItem[] = [];
    let depletedTrapCount = 0;
    let damagedTrapCount = 0;
    let totalRearmCost = 0;
    for (let i = 0; i < this.roomSystem.traps.length; i += 1) {
      const t = this.roomSystem.normalizeTrap(this.roomSystem.traps[i]!);
      const lv = t.level ?? 1;
      const charges = t.charges ?? 0;
      const maxCharges = t.maxCharges ?? getTrapMaxCharges(t.type, lv);
      const rearmCost = getTrapRearmCost(t.type, lv);
      const upgradeCost = getTrapUpgradeCost(t.type, lv);
      if (charges <= 0) depletedTrapCount += 1;
      if (charges < maxCharges) {
        damagedTrapCount += 1;
        totalRearmCost += rearmCost;
      }
      trapHudList.push({
        id: t.id,
        type: t.type,
        name: TRAP_DEFS[t.type].name,
        tx: t.tx,
        ty: t.ty,
        level: lv,
        maxLevel: MAX_TRAP_LEVEL,
        charges,
        maxCharges,
        rearmCost,
        upgradeCost,
      });
    }

    const patrolRoutesHud: PatrolRouteHudItem[] = [];
    let starterSoldiers = 0;
    for (let i = 0; i < this.ambientStaff.length; i += 1) {
      const ag = this.ambientStaff[i]!;
      if (ag.patrolSquadId >= 0 && ag.homeRoomId === null && ag.hp > 0) starterSoldiers += 1;
    }
    const starterRoute = this.ensurePatrolRoute(0, 1);
    patrolRoutesHud.push({
      roomId: 0,
      label: '常駐保安隊',
      floor: 1,
      preset: starterRoute.preset,
      presetLabel: PATROL_ROUTE_PRESETS[starterRoute.preset].label,
      floors: [...starterRoute.floors],
      floorsLabel: formatPatrolFloorsLabel(starterRoute.floors),
      activeSoldiers: starterSoldiers,
    });

    let securityRoomCount = 0;
    for (let r = 0; r < this.roomSystem.rooms.length; r += 1) {
      const rm = this.roomSystem.rooms[r]!;
      if (rm.type !== 'security' || rm.status === 'constructing') continue;
      securityRoomCount += 1;
      const baseFloor = rm.ty + rm.height - 1;
      const route = this.ensurePatrolRoute(rm.id, baseFloor);
      let soldiers = 0;
      for (let i = 0; i < this.ambientStaff.length; i += 1) {
        const ag = this.ambientStaff[i]!;
        if (ag.homeRoomId === rm.id && ag.hp > 0) soldiers += 1;
      }
      patrolRoutesHud.push({
        roomId: rm.id,
        label: `保安室 #${rm.id} (B${baseFloor})`,
        floor: baseFloor,
        preset: route.preset,
        presetLabel: PATROL_ROUTE_PRESETS[route.preset].label,
        floors: [...route.floors],
        floorsLabel: formatPatrolFloorsLabel(route.floors),
        activeSoldiers: soldiers,
      });
    }

    this.invasionAlarmFloorsBuf.length = 0;
    let deepestInvaderFloor = 1;
    let focusInvTx = Math.floor(this.mapSystem.width / 2);
    let focusInvTy = 1;
    for (let i = 0; i < this.undergroundInvaderUnits.length; i += 1) {
      const inv = this.undergroundInvaderUnits[i]!;
      const f = Math.max(1, inv.ty);
      if (!this.invasionAlarmFloorsBuf.includes(f)) {
        this.invasionAlarmFloorsBuf.push(f);
      }
      if (f >= deepestInvaderFloor) {
        deepestInvaderFloor = f;
        focusInvTx = inv.tx;
        focusInvTy = f;
      }
    }
    this.invasionAlarmFloorsBuf.sort((a, b) => a - b);
    const invasionAlarmHud: InvasionAlarmHudState = {
      active: this.undergroundInvasionActive || this.undergroundInvaderUnits.length > 0,
      invaderCount: this.undergroundInvaderUnits.length + this.pendingInvaderSpawns,
      floors: [...this.invasionAlarmFloorsBuf],
      deepestFloor: deepestInvaderFloor,
      commandBreached: this.undergroundCommandAlarmed,
      focusTx: focusInvTx,
      focusTy: focusInvTy,
    };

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
      dailySurfaceIncome: effectiveDailySurfaceIncome,
      dailyFoodConsumption: econ.dailyFoodConsumption,
      farmCount: econ.farmCount,
      farmBuildingCount: econ.farmQueue.length,
      maxFarms: ECONOMY_LIMITS.MAX_FARMS,
      surfaceCount: this.facilitySystem.surface.length,
      maxSurface: MAX_SURFACE_FACILITIES,
      turretCount: this.facilitySystem.turrets.length,
      maxTurrets: MAX_TURRETS,
      turretPower: effectiveTurretPower,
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
      personnel: personnelSummary,
      enemySummary: {
        commanderName: mission.enemyCommanderName,
        commanderLevel: mission.enemyCommanderLevel,
        activeMidBossLabel: activeMb
          ? `${activeMb.spec.name} (${activeMb.stage === 'boss_deployed' ? '即將親征' : '先遣中'})｜敵勢Lv.${mirrorSummary.devLevel}(${mirrorSummary.devPercent}%)｜軍資:${enemyResStage.label}${enemyResStage.bar}`
          : `全數中Boss 已擊破｜敵勢Lv.${mirrorSummary.devLevel}(${mirrorSummary.devPercent}%)｜軍資:${enemyResStage.label}${enemyResStage.bar}`,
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
            trapName: hoverTrap ? TRAP_DEFS[hoverTrap.type].name : null,
            trapLevel: hoverTrap ? (hoverTrap.level ?? 1) : undefined,
            trapCharges: hoverTrap ? (hoverTrap.charges ?? 0) : undefined,
            trapMaxCharges: hoverTrap
              ? (hoverTrap.maxCharges ?? getTrapMaxCharges(hoverTrap.type, hoverTrap.level ?? 1))
              : undefined,
            trapRearmCost: hoverTrap
              ? getTrapRearmCost(hoverTrap.type, hoverTrap.level ?? 1)
              : undefined,
            trapUpgradeCost: hoverTrap
              ? getTrapUpgradeCost(hoverTrap.type, hoverTrap.level ?? 1)
              : undefined,
          }
        : null,
      defenseSummary: {
        traps: trapHudList,
        depletedTrapCount,
        damagedTrapCount,
        totalRearmCost,
        patrolRoutes: patrolRoutesHud,
        securityRoomCount,
        availableFloors: this.getExcavatedFloors().slice(0, 6),
      },
      invasionAlarm: invasionAlarmHud,
      lastMessage: this.lastMessage,
      onboarding: {
        active: this.onboardingActive,
        skipped: this.onboardingSkipped,
        completed: this.onboardingCompleted,
        currentStep: this.getCurrentOnboardingStep(),
        completedSteps: { ...this.onboardingSteps },
        prompt: this.getOnboardingPrompt(this.getCurrentOnboardingStep()),
        ...this.getOnboardingRoomFlags(),
        liveBattleActive: this.liveBattleActive,
      },
      difficulty: this.difficulty,
      pendingEventActive: this.pendingDynamicEvent !== null,
      morale: {
        value: this.moraleValue,
        tier: moraleFx.tier,
        label: moraleFx.label,
        shortTag: moraleFx.shortTag,
        workSpeedMult: moraleFx.workSpeedMult,
        efficiencyMult: moraleFx.efficiencyMult,
        isStrike: moraleFx.isStrike,
        quitRisk: moraleFx.quitRisk,
        breakdown: moraleBreakdown,
        staffCap: this.getStaffCap(),
        staffCount: this.staffHiringSystem.getTotalHired(),
      },
      staffHiring: this.staffHiringSystem.getHudSnapshot(
        this.roomSystem.rooms,
        econ.funds,
        econ.bankrupt,
        manageTechBonuses.staffCapBonus + pHeroTechHud.staffCapBonus
      ),
      bonds: this.bondSystem.getHudSnapshot(
        this.personnelSystem.getSquadMembers().map((u) => u.id),
        this.roomSystem.rooms,
        this.personnelSystem.getActiveRoster(),
        this.staffHiringSystem.counts
      ),
      spy: this.spySystem.getHudSnapshot({
        gameHours: this.gameHours,
        rooms: this.roomSystem.rooms,
        soldierCount: this.staffHiringSystem.counts.soldier ?? 0,
        roster: this.personnelSystem.roster,
        securityEff: this.getFacilityEfficiencies().security * this.getFacilityEfficiencies().powerGridFactor,
        enemyAI: this.enemyAISystem,
      }),
      life: this.lifeSystem.getHudSnapshot(
        this.personnelSystem.roster,
        this.facilitySystem.surface.filter((s) => s.type === 'onsen').length,
        this.surfaceFacilityLevels.onsen ?? 1
      ),
      techTree: {
        researchPoints: Math.floor(this.researchPoints),
        rpPerHour: this.getResearchPointsPerHour(),
        unlockedIds: [...this.unlockedManageTechIds],
        bonuses: manageTechBonuses,
      },
      equipment: {
        unlockedIds: [...this.equipmentState.unlockedIds],
        equipped: { ...this.equipmentState.equipped },
      },
      goodsEconomy: {
        pricingMode: this.pricingMode,
        publicSupport: this.publicSupport,
        demandIndex: this.demandIndex,
        demandPct: Math.round(this.demandIndex * 100),
        marketEventLabel: this.marketEventLabel,
        goodsStock: econ.goods,
        goodsCapacity: this.getGoodsCapacity(),
        dailyGoodsProduction: this.getDailyGoodsProduction(),
        facilityLevels: { ...this.surfaceFacilityLevels },
        projectedSurfaceBase: econProj.surfaceBase,
        projectedGoodsSales: econProj.goodsSales,
        projectedNetProfit: econProj.netProfit,
        ledger: [...this.dailyLedger],
      },
      comboHud: {
        inLiveBattle: this.liveBattleActive,
        sentai: {
          teamName: sentaiSpec.teamName,
          mechName: sentaiSpec.mechName,
          finisherName: sentaiSpec.finisherName,
          membersAlive: sentaiAliveCount,
          membersRequired: 5,
          ready: sentaiReady,
          fusing: this.sentaiFusingInProgress,
          active: this.sentaiFusionActive,
          remainingSec: Math.ceil(this.sentaiFusionRemainingMs / 1000),
          cooldownSec: Math.ceil(this.sentaiFusionCooldownMs / 1000),
          finisherReady: this.sentaiFusionActive && this.sentaiFinisherCooldownMs <= 0,
          finisherCooldownSec: Math.ceil(this.sentaiFinisherCooldownMs / 1000),
          hpBonusPct: Math.round((sentaiSpec.hpBonusMultiplier - 1) * 100),
          atkBonusPct: Math.round((sentaiSpec.atkBonusMultiplier - 1) * 100),
        },
        pairCombos: pairCombosHud,
        mechLoadout: {
          activeId: activeLoadout.id,
          activeName: activeLoadout.name,
          activeShortLabel: activeLoadout.shortLabel,
          switchCooldownSec: Math.ceil(this.giantLoadoutSwitchCooldownMs / 1000),
          mechActive: Boolean(
            this.liveHeroMech && !this.liveHeroMech.launching && this.liveHeroMech.sprite.active
          ),
        },
      },
      customHero: this.customHero ? { ...this.customHero } : null,
      achievements: {
        unlocked: { ...this.achievementState.unlocked },
        progress: { ...this.achievementState.progress },
      },
      photoMode: this.photoModeActive,
      photoPanorama: this.photoPanoramaActive,
      heroTechTree: {
        playerPoints: this.heroTechTreeState.playerPoints,
        playerTotalEarned: this.heroTechTreeState.playerTotalEarned,
        playerAllocated: [...this.heroTechTreeState.playerAllocated],
        enemyPoints: this.heroTechTreeState.enemyPoints,
        enemyAllocated: [...this.heroTechTreeState.enemyAllocated],
        enemyMajorUnlocked: this.heroTechTreeState.enemyAllocated.filter(
          (id) => HERO_TECH_NODE_MAP[id]?.isMajor === true
        ),
      },
      replay: {
        gameMode: this.gameMode,
        mapSeedCode: this.mapSeedCode,
        dailyChallenge: this.dailyChallenge,
        dailyCompletedToday: Boolean(this.dailyRecords[this.dailyChallenge.dateKey]),
        dailyTodayRecord: this.dailyRecords[this.dailyChallenge.dateKey] ?? null,
        dailyRecordsCount: Object.keys(this.dailyRecords).length,
        dailyStreak: getDailyStreakCount(this.dailyRecords, this.dailyChallenge.dateKey),
        endlessScore:
          this.gameMode === 'endless'
            ? computeEndlessScore(
                this.wavesCleared,
                Math.floor(this.gameHours / 24) + 1,
                this.endlessBossesDefeated,
                Math.max(0, econ.funds)
              )
            : this.endlessScore,
        endlessBossesDefeated: this.endlessBossesDefeated,
        endlessNextWaveTitle: getEndlessWaveScaling(this.wavesCleared + 1).bossTitle,
        endlessLeaderboard: [...this.endlessLeaderboard],
        endlessLastRank: this.endlessLastRank,
      },
      counterattackReadiness: this.evaluateAllCounterattackReadiness(),
      weatherCitizenNews: this.weatherCitizenNews.getHudSnapshot(),
    };

    void RESEARCH_CATALOG.length;
    this.game.events.emit('hud:update', payload);
  }

  private isQaHookEnabled(): boolean {
    if (typeof window === 'undefined' || !window.location) return false;
    try {
      const params = new URLSearchParams(window.location.search);
      // dev mode（?dev=1）同時啟用 qa hook，方便無限生成／testing
      return params.get('qa') === '1' || params.get('dev') === '1';
    } catch {
      return false;
    }
  }

  private devModeActive = false;

  /** dev mode 資源回填上限（無限資金）；正常模式完全唔行呢段 */
  private refillDevResources(): void {
    const s = this.economySystem.state;
    s.funds = ECONOMY_LIMITS.MAX_FUNDS;
    s.food = ECONOMY_LIMITS.MAX_FOOD;
    s.ammo = ECONOMY_LIMITS.MAX_AMMO;
    s.goods = ECONOMY_LIMITS.MAX_GOODS;
    s.bankrupt = false;
    s.foodShortage = false;
  }

  private installDevModeIfEnabled(): void {
    if (!isDevModeEnabled()) return;
    this.devModeActive = true;
    this.refillDevResources();
    // 畫面標示，避免誤以為正常模式
    this.add
      .text(8, 104, 'DEV MODE 無限資金（?dev=1）', {
        fontSize: '14px',
        color: '#ffd94d',
        backgroundColor: 'rgba(0,0,0,0.55)',
        padding: { x: 6, y: 3 },
      })
      .setScrollFactor(0)
      .setDepth(99999);
    const devState = (): Record<string, unknown> => ({
      devMode: true,
      funds: this.economySystem.state.funds,
      food: this.economySystem.state.food,
      ammo: this.economySystem.state.ammo,
      goods: this.economySystem.state.goods,
      roomCount: this.roomSystem.rooms.length,
      rooms: this.roomSystem.rooms.map((r) => ({
        type: r.type,
        tx: r.tx,
        ty: r.ty,
        status: r.status,
      })),
    });
    const hook: DevModeHook = {
      state: devState,
      refill: (): Record<string, unknown> => {
        this.refillDevResources();
        this.emitHudState();
        return devState();
      },
      spawnUnit: (id: string, side: 'player' | 'enemy'): Record<string, unknown> => {
        const qa = this.qaHookRef;
        if (!qa) return { ok: false, reason: 'qa hook 未掛載' };
        qa.spawnQaUnit(id, side);
        return { ok: true, id, side, ...devState() };
      },
      buildRoomFree: (roomId: string, tx: number, ty: number): Record<string, unknown> => {
        const def = ALL_ROOMS[roomId as RoomId];
        if (!def) return { ok: false, reason: `未知房間 ${roomId}` };
        for (let dx = 0; dx < def.width; dx += 1) {
          for (let dy = 0; dy < def.height; dy += 1) {
            const tile = this.mapSystem.getTile(tx + dx, ty + dy);
            if (tile && tile.geology !== 'excavated') {
              tile.geology = 'excavated';
              tile.structure = 'none';
              tile.hiddenTreasure = null;
            }
            this.refreshTileVisual(tx + dx, ty + dy, true);
          }
        }
        this.refillDevResources();
        const res = this.roomSystem.buildRoom(
          roomId as RoomId,
          tx,
          ty,
          this.mapSystem,
          this.economySystem.state.funds
        );
        if (res.ok && res.affectedRoom && res.affectedRoom.remainingBuildHours > 0) {
          this.roomSystem.advanceBuildQueue(
            res.affectedRoom.remainingBuildHours,
            this.mapSystem
          );
        }
        this.roomSystem.recomputePower(this.mapSystem);
        this.rebuildRoomVisuals();
        this.markSpaceConnectionsDirty();
        this.flushSpaceConnectionsIfDirty();
        this.refillDevResources();
        this.emitHudState();
        return {
          ok: res.ok,
          message: res.message ?? null,
          roomId,
          tx,
          ty,
          status: res.affectedRoom?.status ?? null,
          ...devState(),
        };
      },
    };
    window.__SECRET_BASE_DEV__ = hook;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (window.__SECRET_BASE_DEV__ === hook) {
        delete window.__SECRET_BASE_DEV__;
      }
    });
  }

  private getQaStateSnapshot(): QaStateSnapshot {
    const playerSurfaceUnits: QaSurfaceUnitSnapshot[] = [];
    for (const d of this.liveDefenders) {
      if (d.hp <= 0 || !d.sprite.active || d.fusedHidden) continue;
      playerSurfaceUnits.push({
        id: d.id,
        kind: d.vehicleSpec
          ? 'sentai_vehicle'
          : d.isWolverine
            ? 'wolverine'
            : d.isR1Hero
              ? 'r1_hero'
              : 'hero',
        hp: Math.round(d.hp),
        maxHp: Math.round(d.maxHp),
        x: Math.round(d.sprite.x),
        y: Math.round(d.sprite.y),
        animKey: d.sprite.anims?.currentAnim?.key ?? null,
        textureKey: d.sprite.texture?.key ?? null,
      });
    }
    if (this.liveHeroMech && this.liveHeroMech.hp > 0 && this.liveHeroMech.sprite.active) {
      const m = this.liveHeroMech;
      playerSurfaceUnits.push({
        id: m.id,
        kind: m.isFusedSentai ? 'sentai_mech' : 'giant_mech',
        hp: Math.round(m.hp),
        maxHp: Math.round(m.maxHp),
        x: Math.round(m.sprite.x),
        y: Math.round(m.sprite.y),
        animKey: m.sprite.anims?.currentAnim?.key ?? null,
        textureKey: m.sprite.texture?.key ?? null,
      });
    }

    const enemySurfaceUnits: QaSurfaceUnitSnapshot[] = [];
    for (let i = 0; i < this.liveEnemies.length; i += 1) {
      const e = this.liveEnemies[i]!;
      if (e.hp <= 0 || !e.sprite.active) continue;
      enemySurfaceUnits.push({
        id: e.unitId ?? e.enemyFacilityId ?? `enemy-${i}-${e.name}`,
        kind: e.isEnemyFacility
          ? 'enemy_facility'
          : e.isOutpost
            ? 'outpost'
            : e.isTurretDefender
              ? 'turret_defender'
              : e.isGiantMonster
                ? 'giant_monster'
                : e.isGiant
                  ? 'giant_enemy'
                  : e.isR1Villain
                    ? 'r1_villain'
                    : 'enemy',
        hp: Math.round(e.hp),
        maxHp: Math.round(e.maxHp),
        x: Math.round(e.sprite.x),
        y: Math.round(e.sprite.y),
        animKey: e.sprite.anims?.currentAnim?.key ?? null,
        textureKey: e.sprite.texture?.key ?? null,
        fireCooldownMs: Math.round(e.fireCooldownMs),
        attackCount: e.attackCount ?? 0,
        tacticRole: e.tacticState?.role ?? 'normal',
        tacticTargetId: e.tacticState?.lockedTargetId ?? null,
      });
    }

    const cmdRoom = this.roomSystem.rooms.find((r) => r.type === 'command') ?? null;
    const commandRoom: QaCommandRoomSnapshot | null = cmdRoom
      ? {
          hp: Math.round(cmdRoom.hp),
          maxHp: Math.round(cmdRoom.maxHp),
          status: cmdRoom.status,
        }
      : null;

    let surfaceFacilityTotalHp = Math.max(0, Math.round(this.surfaceEntranceHp));
    for (const s of this.facilitySystem.surface) {
      const st = this.surfaceFacilityHpMap.get(`surf-${s.id}`);
      surfaceFacilityTotalHp += Math.max(0, Math.round(st ? st.hp : 140));
    }
    for (const t of this.facilitySystem.turrets) {
      const st = this.surfaceFacilityHpMap.get(`turret-${t.id}`);
      surfaceFacilityTotalHp += Math.max(0, Math.round(st ? st.hp : 120));
    }

    const undergroundInvaderCount = this.undergroundInvaderUnits.filter(
      (u) => !u.surrendered && u.hp > 0
    ).length;
    const hangarReady = this.isHangarOperational();
    const giantLockReason = !hangarReady
      ? HANGAR_LOCK_REASON
      : (this.formatResourceDeficit(GIANT_SORTIE_FUNDS_COST, GIANT_SORTIE_AMMO_COST) ?? null);

    const hellCdEnabled = this.isHellGiantCooldownActive();
    const giantCooldownUnits: QaStateSnapshot['giantCooldown']['units'] = {};
    if (hellCdEnabled) {
      for (const [gid, cd] of Object.entries(this.giantRepairCooldowns)) {
        if (cd.remainingHours > 0) {
          giantCooldownUnits[gid] = {
            remainingHours: Math.round(cd.remainingHours * 10) / 10,
            totalHours: Math.round(cd.totalHours * 10) / 10,
            repairCost: cd.repairCost,
            damageRatio: cd.damageRatio,
          };
        }
      }
    }

    const qaFacEff = this.getFacilityEfficiencies();
    const qaMedStatus = this.personnelSystem.getHeroMedicalStatus(
      this.roomSystem.rooms,
      qaFacEff.medical * qaFacEff.powerGridFactor
    );
    const qaHeroes = this.personnelSystem
      .getActiveRoster()
      .filter((u) => u.category === 'hero')
      .map((h) => {
        const hpPct = Math.round((Math.max(0, h.hp) / Math.max(1, h.maxHp)) * 100);
        return {
          id: h.id,
          name: h.name,
          hp: Math.round(h.hp),
          maxHp: Math.round(h.maxHp),
          hpPct,
          critical: hpPct <= 35,
        };
      });
    const qaEnemyRes = this.enemyAISystem.getEnemyResourceSnapshot();
    const qaEcon = this.economySystem.state;
    const qaProj = this.calculateGoodsEconomyDailyProjection();
    const qaDailyExpense = qaEcon.dailySalary + qaEcon.dailyMaintenance;
    const qaEnemyMirror = this.enemyAISystem.getMirrorSummary();
    const qaWaveScaling = this.enemyAISystem.getWaveScalingProfile();
    const qaDay = Math.floor(this.gameHours / 24) + 1;
    const qaFundsRunway =
      qaDailyExpense > 0
        ? Math.round((Math.max(0, qaEcon.funds) / qaDailyExpense) * 10) / 10
        : 999;
    const qaFoodRunway =
      qaEcon.dailyFoodConsumption > 0
        ? Math.round((Math.max(0, qaEcon.food) / qaEcon.dailyFoodConsumption) * 10) / 10
        : 999;

    return {
      liveBattleActive: this.liveBattleActive,
      inBattle: this.inBattle,
      currentTool: this.currentTool,
      pendingDeploy: this.pendingDeployWave !== null,
      bankrupt: this.economySystem.state.bankrupt,
      bankruptReason: this.economySystem.state.bankruptReason,
      lastMessage: this.lastMessage,
      wavesCleared: this.wavesCleared,
      playerSurfaceUnitCount: playerSurfaceUnits.length,
      playerSurfaceUnits,
      enemySurfaceUnitCount: enemySurfaceUnits.length,
      enemySurfaceUnits,
      defenders: playerSurfaceUnits.map((u) => ({
        id: u.id,
        animKey: u.animKey,
        textureKey: u.textureKey,
      })),
      enemies: enemySurfaceUnits.map((u) => ({
        id: u.id,
        animKey: u.animKey,
        textureKey: u.textureKey,
      })),
      commandRoom,
      surfaceFacilityTotalHp,
      undergroundInvaderCount,
      hangarReady,
      giantLocked: giantLockReason !== null,
      giantLockReason,
      jetSelected: this.lastJetSelected,
      jetActive: Boolean(this.liveJet && this.liveJet.sprite.active),
      currentFunds: Math.floor(this.economySystem.state.funds),
      currentAmmo: Math.floor(this.economySystem.state.ammo),
      projectileKindsFired: {
        missile: this.projectileKindsFired.missile,
        scatter: this.projectileKindsFired.scatter,
        homing: this.projectileKindsFired.homing,
        beam: this.projectileKindsFired.beam,
        orb: this.projectileKindsFired.orb,
        tracer: this.projectileKindsFired.tracer,
      },
      difficulty: this.difficulty,
      giantCooldown: {
        enabled: hellCdEnabled,
        activeCount: Object.keys(giantCooldownUnits).length,
        units: giantCooldownUnits,
      },
      heroMedical: {
        operationalMedicalRooms: qaMedStatus.operationalMedicalRooms,
        medicalEfficiency: qaMedStatus.medicalEfficiency,
        hpPerHour: qaMedStatus.hpPerHour,
        injuredCount: qaMedStatus.injuredCount,
        criticalCount: qaMedStatus.criticalCount,
        heroes: qaHeroes,
      },
      enemyResources: qaEnemyRes,
      balance: {
        day: qaDay,
        dailySalary: qaEcon.dailySalary,
        dailyMaintenance: qaEcon.dailyMaintenance,
        dailyExpense: qaDailyExpense,
        projectedDailyIncome: qaProj.totalIncome,
        projectedNetProfit: qaProj.netProfit,
        fundsRunwayDays: qaFundsRunway,
        dailyFoodConsumption: qaEcon.dailyFoodConsumption,
        foodRunwayDays: qaFoodRunway,
        enemyDevLevel: qaEnemyMirror.devLevel,
        enemyDevPoints: qaEnemyMirror.devPercent,
        waveHpMultiplier: qaWaveScaling.hpMultiplier,
        waveAtkMultiplier: qaWaveScaling.atkMultiplier,
        sortieCosts: {
          giantFunds: GIANT_SORTIE_FUNDS_COST,
          giantAmmo: GIANT_SORTIE_AMMO_COST,
          sentaiFunds: SENTAI_SORTIE_FUNDS_COST,
          sentaiAmmo: SENTAI_SORTIE_AMMO_COST,
          jetFunds: SUPPORT_JET_FUNDS_COST,
          jetAmmo: SUPPORT_JET_AMMO_COST,
        },
      },
      roomLighting: (() => {
        const diag = this.roomLighting?.getDiagnostics();
        return {
          enabled: diag?.enabled ?? false,
          litRoomCount: diag?.litRoomCount ?? 0,
          activeDustCount: diag?.activeDustCount ?? 0,
          parallaxEnabled: diag?.parallaxEnabled ?? false,
        };
      })(),
      tacticsRoles: enemySurfaceUnits.map((u) => ({
        id: u.id,
        role: u.tacticRole ?? 'normal',
        targetId: u.tacticTargetId ?? null,
      })),
      heroCombo: this.comboSystem.getSnapshot(),
      citizenEconomy: (() => {
        const wcnSnap = this.weatherCitizenNews.getHudSnapshot();
        return {
          satisfaction: wcnSnap.satisfaction,
          panic: wcnSnap.panic,
          citizenIncomeMult: wcnSnap.citizenIncomeMult,
          combinedSurfaceIncomeMult: wcnSnap.combinedSurfaceIncomeMult,
          projectedSurfaceBase: qaProj.surfaceBase,
        };
      })(),
      trapCombos: this.roomSystem.traps.map((t) => {
        const c = evaluateTrapCombo(t, this.roomSystem.traps);
        return {
          id: t.id,
          type: t.type,
          tx: t.tx,
          ty: t.ty,
          combos: c.combos,
          label: c.label,
        };
      }),
    };
  }

  private applyCommandRoomDamage(amount: number): void {
    const cmdRoom = this.roomSystem.rooms.find((r) => r.type === 'command');
    if (!cmdRoom) return;
    const dmg = Math.max(1, Math.round(amount));
    const res = this.roomSystem.damageRoomAt(cmdRoom.tx, cmdRoom.ty, dmg, true);
    if (!res.ok) return;
    const center = crossTileToWorld(
      cmdRoom.tx + Math.floor(cmdRoom.width / 2),
      cmdRoom.ty,
      this.mapOriginX,
      this.mapOriginY
    );
    this.spawnSparkBurst(center.x, center.y - 22, true);
    this.spawnPixelBurst(cmdRoom.tx, cmdRoom.ty, 'fx-boom', 4);
    this.rebuildRoomVisuals();
    if (cmdRoom.hp <= 0 && !this.economySystem.state.bankrupt) {
      this.economySystem.state.bankrupt = true;
      this.economySystem.state.bankruptReason =
        '司令室遭敵軍占領，秘密基地淪陷！防衛作戰失敗。';
      this.cleanupUndergroundInvasion();
      this.enterDefeatPause();
      audioSystem.playSfx('alarm_critical');
      this.lastMessage = '✖ 司令室遭敵軍占領！秘密基地淪陷，作戰落敗！';
      this.game.events.emit('cutscene:show', '✖ 司令室遭敵軍占領！秘密基地淪陷！');
    }
    this.emitHudState();
  }

  private bringQaUnitsToCombat(): void {
    const groundY = this.getSurfaceGroundY();
    const activeDefenders = this.liveDefenders.filter(
      (d) => d.hp > 0 && d.sprite.active && !d.fusedHidden
    );
    const activeMech =
      this.liveHeroMech && this.liveHeroMech.hp > 0 && this.liveHeroMech.sprite.active
        ? this.liveHeroMech
        : null;
    const activeEnemies = this.liveEnemies.filter(
      (e) => e.hp > 0 && e.sprite.active && !e.isEnemyFacility
    );
    if ((activeDefenders.length === 0 && !activeMech) || activeEnemies.length === 0) {
      return;
    }

    const firstEnemy = activeEnemies[0]!;
    const firstEnemyStationary = Boolean(firstEnemy.isOutpost || firstEnemy.isTurretDefender);
    let playerFrontX: number;
    let enemyFrontX: number;

    if (firstEnemyStationary) {
      enemyFrontX = firstEnemy.sprite.x;
      playerFrontX = enemyFrontX - 44;
    } else {
      const mapPixelW = this.mapSystem.width * GAME_CONSTANTS.CROSS_TILE_WIDTH;
      const minAnchorX = this.mapOriginX + 180;
      const maxAnchorX = this.mapOriginX + Math.max(180, mapPixelW - 180);
      const view = this.cameras.main.worldView;
      const rawAnchorX =
        view.width > 0
          ? view.centerX
          : this.mapOriginX + Math.floor(this.mapSystem.width / 2) * GAME_CONSTANTS.CROSS_TILE_WIDTH;
      const anchorX = Phaser.Math.Clamp(rawAnchorX, minAnchorX, maxAnchorX);
      playerFrontX = anchorX - 22;
      enemyFrontX = anchorX + 22;
    }

    const orderedDefenders = [...activeDefenders].sort((a, b) => {
      const rankA = a.heroActionSpec ? 0 : a.isMelee ? 1 : 2;
      const rankB = b.heroActionSpec ? 0 : b.isMelee ? 1 : 2;
      return rankA - rankB;
    });
    for (let i = 0; i < orderedDefenders.length; i += 1) {
      const d = orderedDefenders[i]!;
      const px = playerFrontX - i * 6;
      const py = d.vehicleSpec
        ? groundY - d.vehicleSpec.cruiseOffsetY
        : d.isR1Hero && d.flying
          ? groundY - 14
          : groundY;
      d.motion.lastAppliedOffsetX = 0;
      const defFlipX = d.motion.defaultFacesLeft;
      d.sprite.setPosition(px, py).setFlipX(defFlipX);
      d.motion.currentFlipX = defFlipX;
      d.motion.desiredFlipX = defFlipX;
      d.shadow.setPosition(px, groundY + 1);
      if (d.vehicleLabel && d.vehicleLabel.active) {
        const qaLabelOffsetY = d.vehicleSpec
          ? this.getSentaiVehicleVisualMetrics(d.vehicleSpec.vehicleKind).labelOffsetY
          : 40;
        d.vehicleLabel.setPosition(px, py - qaLabelOffsetY);
      }
    }

    if (activeMech) {
      const mx = playerFrontX - (activeDefenders.length > 0 ? 18 : 0);
      const my = activeMech.launching
        ? activeMech.sprite.y
        : activeMech.flying
          ? groundY - activeMech.hoverOffsetY
          : groundY;
      activeMech.motion.lastAppliedOffsetX = 0;
      activeMech.sprite.setPosition(mx, my).setFlipX(false);
      activeMech.shadow.setPosition(mx, groundY + 1);
    }

    const orderedMobileEnemies = activeEnemies
      .filter((e) => !e.isOutpost && !e.isTurretDefender)
      .sort((a, b) => (a.isGiant ? 1 : 0) - (b.isGiant ? 1 : 0) || (a.heroActionSpec ? 0 : 1) - (b.heroActionSpec ? 0 : 1));
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const minEnemyX = this.mapOriginX + 1.5 * tw;
    const maxEnemyX = this.mapOriginX + (this.mapSystem.width - 1.5) * tw;
    const regularEnemies = orderedMobileEnemies.filter((e) => !e.isGiant);
    const giantEnemies = orderedMobileEnemies.filter((e) => e.isGiant);

    for (let i = 0; i < regularEnemies.length; i += 1) {
      const e = regularEnemies[i]!;
      const ex = Phaser.Math.Clamp(enemyFrontX + i * 20, minEnemyX, maxEnemyX);
      const ey = e.flying ? e.sprite.y : groundY;
      e.motion.lastAppliedOffsetX = 0;
      const enemyFlipX = !e.motion.defaultFacesLeft;
      e.sprite.setPosition(ex, ey).setFlipX(enemyFlipX);
      e.motion.currentFlipX = enemyFlipX;
      e.motion.desiredFlipX = enemyFlipX;
      e.shadow.setPosition(ex, groundY + 1);
    }

    if (giantEnemies.length > 0) {
      const giantSpacingPx = 176;
      const totalGiantSpan = (giantEnemies.length - 1) * giantSpacingPx;
      const preferredStart = enemyFrontX + (regularEnemies.length > 0 ? 72 : 24);
      const giantStartX = Math.max(minEnemyX, Math.min(preferredStart, maxEnemyX - totalGiantSpan));
      for (let i = 0; i < giantEnemies.length; i += 1) {
        const e = giantEnemies[i]!;
        const ex = Math.min(maxEnemyX, giantStartX + i * giantSpacingPx);
        const ey = e.flying ? e.sprite.y : groundY;
        e.motion.lastAppliedOffsetX = 0;
        const enemyFlipX = !e.motion.defaultFacesLeft;
        e.sprite.setPosition(ex, ey).setFlipX(enemyFlipX);
        e.motion.currentFlipX = enemyFlipX;
        e.motion.desiredFlipX = enemyFlipX;
        e.shadow.setPosition(ex, groundY + 1);
      }
    }
  }

  private ensureQaCommandRoom(): RoomInstance | null {
    const existing = this.roomSystem.rooms.find((r) => r.type === 'command');
    if (existing) {
      if (existing.status === 'constructing' && existing.remainingBuildHours > 0) {
        this.roomSystem.advanceBuildQueue(existing.remainingBuildHours, this.mapSystem);
        this.rebuildRoomVisuals();
        this.emitHudState();
      }
      return existing;
    }

    const def = ALL_ROOMS.command;
    const buildFunds = Math.max(this.economySystem.state.funds, def.cost);
    const maxTx = this.mapSystem.width - 1 - def.width;
    const maxTy = this.mapSystem.height - 1 - def.height;
    const preferredTx = Math.max(1, Math.min(maxTx, Math.floor(this.mapSystem.width / 2) - def.width));

    const canPlaceAt = (tx: number, ty: number, allowDig: boolean): boolean => {
      for (let dx = 0; dx < def.width; dx += 1) {
        for (let dy = 0; dy < def.height; dy += 1) {
          const cx = tx + dx;
          const cy = ty + dy;
          const tile = this.mapSystem.getTile(cx, cy);
          if (!tile) return false;
          if (tile.structure === 'stairs' || tile.structure === 'elevator') return false;
          if (this.roomSystem.getRoomAt(cx, cy) !== null) return false;
          if (tile.geology === 'excavated') continue;
          if (!allowDig) return false;
          if (tile.geology === 'soft') continue;
          if (tile.geology === 'hard' && this.mapSystem.hasSpecialDevice) continue;
          return false;
        }
      }
      return true;
    };

    const orderedTx: number[] = [preferredTx];
    for (let offset = 1; offset <= this.mapSystem.width; offset += 1) {
      const left = preferredTx - offset;
      const right = preferredTx + offset;
      if (left >= 1 && left <= maxTx) orderedTx.push(left);
      if (right >= 1 && right <= maxTx) orderedTx.push(right);
    }

    for (const allowDig of [false, true]) {
      for (let ty = 1; ty <= maxTy; ty += 1) {
        for (let ti = 0; ti < orderedTx.length; ti += 1) {
          const tx = orderedTx[ti]!;
          if (!canPlaceAt(tx, ty, allowDig)) continue;

          if (allowDig) {
            let digFailed = false;
            for (let dx = 0; dx < def.width; dx += 1) {
              for (let dy = 0; dy < def.height; dy += 1) {
                const cx = tx + dx;
                const cy = ty + dy;
                const tile = this.mapSystem.getTile(cx, cy);
                if (tile && tile.geology !== 'excavated') {
                  const digRes = this.mapSystem.dig(cx, cy);
                  if (!digRes.ok) {
                    digFailed = true;
                    break;
                  }
                  this.refreshTileVisual(cx, cy);
                  if (digRes.fundsDelta) {
                    this.economySystem.addFunds(digRes.fundsDelta);
                  }
                }
              }
              if (digFailed) break;
            }
            if (digFailed) continue;
          }

          const res = this.roomSystem.buildRoom('command', tx, ty, this.mapSystem, buildFunds);
          if (res.ok && res.affectedRoom) {
            if (res.fundsDelta && this.economySystem.state.funds >= Math.abs(res.fundsDelta)) {
              this.economySystem.addFunds(res.fundsDelta);
            }
            if (
              res.affectedRoom.status === 'constructing' &&
              res.affectedRoom.remainingBuildHours > 0
            ) {
              this.roomSystem.advanceBuildQueue(
                res.affectedRoom.remainingBuildHours,
                this.mapSystem
              );
            }
            this.economySystem.state.dailyMaintenance =
              this.economySystem.calculateDailyMaintenance(this.roomSystem.rooms);
            this.rebuildRoomVisuals();
            this.syncAmbientStaffPopulation();
            this.markSpaceConnectionsDirty();
            this.emitHudState();
            return res.affectedRoom;
          }
        }
      }
    }

    return this.roomSystem.rooms.find((r) => r.type === 'command') ?? null;
  }

  /** ?qa=1 專用：起一間運作中格納庫＋選定停泊巨機＋鏡頭對準，畀截圖驗證比例。 */
  private ensureQaHangar(giantId: string): void {
    this.onboardingActive = false;
    let hangar = this.roomSystem.rooms.find((r) => r.type === 'hangar');
    if (!hangar) {
      const def = ALL_ROOMS.hangar;
      const buildFunds = Math.max(this.economySystem.state.funds, def.cost);
      const maxTx = this.mapSystem.width - 1 - def.width;
      const maxTy = this.mapSystem.height - 1 - def.height;
      outer: for (let ty = 2; ty <= maxTy; ty += 1) {
        for (let tx = 1; tx <= maxTx; tx += 1) {
          let ok = true;
          for (let dx = 0; dx < def.width && ok; dx += 1) {
            for (let dy = 0; dy < def.height && ok; dy += 1) {
              const tile = this.mapSystem.getTile(tx + dx, ty + dy);
              if (!tile || tile.structure === 'stairs' || tile.structure === 'elevator') ok = false;
              else if (this.roomSystem.getRoomAt(tx + dx, ty + dy) !== null) ok = false;
              else if (tile.geology === 'hard' && !this.mapSystem.hasSpecialDevice) ok = false;
            }
          }
          if (!ok) continue;
          for (let dx = 0; dx < def.width; dx += 1) {
            for (let dy = 0; dy < def.height; dy += 1) {
              const tile = this.mapSystem.getTile(tx + dx, ty + dy);
              if (tile && tile.geology !== 'excavated') {
                const digRes = this.mapSystem.dig(tx + dx, ty + dy);
                if (digRes.ok) this.refreshTileVisual(tx + dx, ty + dy);
              }
            }
          }
          const res = this.roomSystem.buildRoom('hangar', tx, ty, this.mapSystem, buildFunds);
          if (res.ok && res.affectedRoom) {
            hangar = res.affectedRoom;
            break outer;
          }
        }
      }
    }
    if (hangar && hangar.status === 'constructing' && hangar.remainingBuildHours > 0) {
      this.roomSystem.advanceBuildQueue(hangar.remainingBuildHours, this.mapSystem);
    }
    // 先完工任何建造中嘅動力室並重算電力
    for (const r of this.roomSystem.rooms) {
      if (r.type === 'power' && r.status === 'constructing' && r.remainingBuildHours > 0) {
        this.roomSystem.advanceBuildQueue(r.remainingBuildHours, this.mapSystem);
      }
    }
    this.roomSystem.recomputePower(this.mapSystem);
    // 若格納庫仍未通電，喺隔籬起動力室並即刻完工通電，確保 ensureHangar 後 hangarReady 必為 true
    if (hangar && hangar.status !== 'operational') {
      const spots: Array<[number, number]> = [
        [hangar.tx + hangar.width, hangar.ty],
        [hangar.tx - 2, hangar.ty],
        [hangar.tx, hangar.ty + hangar.height],
        [hangar.tx, hangar.ty - 1],
      ];
      for (const [px, py] of spots) {
        let ok = px >= 1 && py >= 1 && px + 1 < this.mapSystem.width - 1 && py < this.mapSystem.height - 1;
        for (let dx = 0; dx < 2 && ok; dx += 1) {
          const tile = this.mapSystem.getTile(px + dx, py);
          if (!tile || this.roomSystem.getRoomAt(px + dx, py) !== null) ok = false;
          else if (tile.geology === 'hard' && !this.mapSystem.hasSpecialDevice) ok = false;
        }
        if (!ok) continue;
        for (let dx = 0; dx < 2; dx += 1) {
          const tile = this.mapSystem.getTile(px + dx, py);
          if (tile && tile.geology !== 'excavated') {
            const digRes = this.mapSystem.dig(px + dx, py);
            if (digRes.ok) this.refreshTileVisual(px + dx, py);
          }
        }
        const res = this.roomSystem.buildRoom(
          'power',
          px,
          py,
          this.mapSystem,
          Math.max(this.economySystem.state.funds, ALL_ROOMS.power.cost)
        );
        if (res.ok && res.affectedRoom) {
          if (res.affectedRoom.status === 'constructing' && res.affectedRoom.remainingBuildHours > 0) {
            this.roomSystem.advanceBuildQueue(res.affectedRoom.remainingBuildHours, this.mapSystem);
          }
          break;
        }
      }
      this.roomSystem.recomputePower(this.mapSystem);
    }
    if (hangar) {
      if (hangar.hp <= 0) {
        hangar.hp = hangar.maxHp;
      }
      this.roomSystem.recomputePower(this.mapSystem);
    }
    if (hangar) {
      this.giantWeaponSystem.units = this.giantWeaponSystem.units.filter(
        (u) => u.hangarRoomId !== hangar.id
      );
      if (giantId !== 'none' && giantId !== '') {
        const defIdByGiant: Record<string, string> = {
          giant_g01: 'gw_robot_mk1',
          giant_g02: 'gw_fighter_hawk',
          giant_g03: 'gw_ship_radiant',
          giant_g04: 'gw_justice_titan',
        };
        const targetDefId = defIdByGiant[giantId] ?? 'gw_robot_mk1';
        this.giantWeaponSystem.acquireWeapon(targetDefId, [hangar], 999999);
      }
    }
    this.rebuildRoomVisuals();
    this.syncAmbientStaffPopulation();
    this.markSpaceConnectionsDirty();
    this.emitHudState();
    if (hangar) {
      const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
      const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
      const cx = this.mapOriginX + (hangar.tx + hangar.width / 2) * tw;
      const cy =
        this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + (hangar.ty + hangar.height / 2) * th;
      this.focusCameraSmooth(cx, cy, 2.4, 'none', 0);
    }
  }

  private spawnQaSurfaceUnit(id: string, side: 'player' | 'enemy'): void {
    if (!this.liveBattleActive) return;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;

    if (side === 'enemy') {
      const monsterDef = GIANT_MONSTER_UNITS.find((u) => u.id === id);
      if (monsterDef) {
        const giantIdx = this.liveEnemies.filter((e) => e.isGiant).length;
        const variantVisual = getGiantMonsterVariantVisual(monsterDef.id);
        const mFrame = getGiantMonsterSheetFrame(monsterDef.id);
        const giantMonstersTexKey = resolveGiantMonstersSheetKey(this.textures);
        const hasGiantMonstersSheet = this.textures.exists(giantMonstersTexKey);
        const monsterWalkSpec = getGiantWalkAnimSpec(monsterDef.id);
        const hasMonsterWalkSheet = Boolean(
          monsterWalkSpec && this.textures.exists(monsterWalkSpec.sheetKey)
        );
        const monsterActionSpec = getGiantActionAnimSpec(monsterDef.id);
        const hasMonsterActionSheet = Boolean(
          monsterActionSpec && this.textures.exists(monsterActionSpec.sheetKey)
        );
        const useGiantMonsterArt =
          hasMonsterWalkSheet ||
          hasMonsterActionSheet ||
          (hasGiantMonstersSheet && mFrame !== undefined);
        const monsterIdleTex = hasMonsterWalkSheet
          ? monsterWalkSpec!.sheetKey
          : hasMonsterActionSheet
            ? monsterActionSpec!.sheetKey
            : hasGiantMonstersSheet && mFrame !== undefined
              ? giantMonstersTexKey
              : 'enemy-mech-sheet';
        const monsterIdleFrame = hasMonsterWalkSheet
          ? 0
          : hasMonsterActionSheet
            ? monsterActionSpec!.idleFrame
            : hasGiantMonstersSheet && mFrame !== undefined
              ? mFrame
              : 0;
        const variantScale = variantVisual?.scaleMult ?? 1;
        const qaGiantSpacingPx = Math.max(176, Math.round(156 * variantScale) + 20);
        const qaMinBossX = Math.round(ox + 1.5 * tw);
        const qaMaxBossX = Math.round(ox + (this.mapSystem.width - 1.5) * tw);
        const qaStartBossX = Math.round(ox + (centerTx + 2.2) * tw);
        const existingGiants = this.liveEnemies
          .filter((e) => e.isGiant && e.hp > 0 && e.sprite && e.sprite.active)
          .sort((a, b) => a.sprite.x - b.sprite.x);
        let bossX =
          existingGiants.length === 0
            ? qaStartBossX
            : Math.round(existingGiants[existingGiants.length - 1]!.sprite.x) + qaGiantSpacingPx;
        if (bossX > qaMaxBossX) {
          bossX = qaMaxBossX;
        }
        const bossShadow = this.add
          .image(bossX, groundY + 1, 'unit-shadow')
          .setOrigin(0.5, 0.5)
          .setScale(3.1 * variantScale);
        const bSize = Math.round(156 * variantScale);
        const bossSpr = this.add
          .sprite(bossX, groundY, monsterIdleTex, monsterIdleFrame)
          .setOrigin(0.5, 1)
          .setDisplaySize(bSize, bSize);
        if (variantVisual) {
          bossSpr.setTint(variantVisual.tint);
        }
        this.applyFactionOutlineGlow(bossSpr, 'enemy', true);
        this.surfaceBattleLayer.add([bossShadow, bossSpr]);
        const monsterWalkAnimKey =
          hasMonsterWalkSheet &&
          monsterWalkSpec &&
          this.anims.exists(monsterWalkSpec.animKey)
            ? monsterWalkSpec.animKey
            : undefined;
        const monsterProfile = resolveBossProfileByNameOrId(
          monsterDef.id,
          monsterDef.name,
          this.missionId
        );
        this.liveEnemies.push({
          sprite: bossSpr,
          shadow: bossShadow,
          unitId: monsterDef.id,
          name: monsterDef.name,
          isGiant: true,
          isGiantMonster: useGiantMonsterArt,
          isR1Villain: false,
          idleTextureKey: monsterIdleTex,
          idleFrame: monsterIdleFrame,
          walkAnimKey: monsterWalkAnimKey,
          actionSpec: hasMonsterActionSheet ? monsterActionSpec : undefined,
          attackCount: 0,
          flying: false,
          hp: monsterDef.maxHp,
          maxHp: monsterDef.maxHp,
          shield: 0,
          maxShield: 0,
          atk: monsterDef.atk,
          speed: monsterDef.speed === 'normal' ? 32 : 24,
          fireCooldownMs: 950,
          rangePx: 255,
          motion: createProceduralMotionState(bossSpr, bossShadow, {
            isGiant: true,
            isFlying: false,
            hasWalkFrames: monsterWalkAnimKey !== undefined,
            hasActionFrames: hasMonsterActionSheet,
            weightClass: 'giant',
            phaseOffset: 0.7 + giantIdx * 1.1,
            heightOffsetY: Math.round(78 * variantScale),
            defaultFacesLeft: true,
            baseTint: variantVisual?.tint,
          }),
          burnMs: 0,
          burnDps: 0,
          burnTickAccumMs: 0,
          slowMs: 0,
          slowPct: 0,
          freezeMs: 0,
          bossProfile: monsterProfile,
          bossPhase: 1,
          bossMaxPhases: 3,
          bossBaseAtk: monsterDef.atk,
          bossBaseSpeed: monsterDef.speed === 'normal' ? 32 : 24,
          bossBaseFireCooldownMs: 950,
          weaknessExposedShown: false,
          telegraphState: 'idle',
          telegraphCooldownMs: 1200,
          variantTint: variantVisual?.tint,
          variantAuraColor: variantVisual?.auraColor,
          frenzyRemainingMs: 0,
          weakPartHits: 0,
        });
        // 確保連續 spawn（任何次序或已有移位巨獸）時，全體在場巨獸相鄰間距均 >= 176px 且不越右界
        const activeGiants = this.liveEnemies
          .filter((e) => e.isGiant && e.hp > 0 && e.sprite && e.sprite.active)
          .sort((a, b) => a.sprite.x - b.sprite.x);
        if (activeGiants.length > 1) {
          const xs = activeGiants.map((g) => Math.round(g.sprite.x));
          for (let i = 1; i < xs.length; i += 1) {
            if (xs[i]! < xs[i - 1]! + qaGiantSpacingPx) {
              xs[i] = xs[i - 1]! + qaGiantSpacingPx;
            }
          }
          const overflow = xs[xs.length - 1]! - qaMaxBossX;
          if (overflow > 0) {
            const maxLeftShift = Math.max(0, xs[0]! - qaMinBossX);
            const shift = Math.min(overflow, maxLeftShift);
            for (let i = 0; i < xs.length; i += 1) {
              xs[i] = xs[i]! - shift;
            }
            // 若仍微幅超右界（極多巨獸情境），從右界向左回填保持 >= qaGiantSpacingPx
            if (xs[xs.length - 1]! > qaMaxBossX) {
              xs[xs.length - 1] = qaMaxBossX;
              for (let i = xs.length - 2; i >= 0; i -= 1) {
                xs[i] = Math.max(qaMinBossX, Math.min(xs[i]!, xs[i + 1]! - qaGiantSpacingPx));
              }
            }
          }
          for (let i = 0; i < activeGiants.length; i += 1) {
            const g = activeGiants[i]!;
            const nx = xs[i]!;
            g.motion.lastAppliedOffsetX = 0;
            g.sprite.setPosition(nx, g.sprite.y);
            g.shadow.setPosition(nx, groundY + 1);
          }
        }
        this.assignEnemyTacticsForCurrentWave();
        return;
      }
      const villainDef = ALL_EXPANDED_VILLAIN_UNITS.find((u) => u.id === id);
      if (!villainDef) return;
      const vIdx = this.liveEnemies.length;
      const spawnX = ox + (centerTx + 9.5 + vIdx * 0.85) * tw;
      this.spawnExpandedVillainEnemy(villainDef, spawnX, groundY, vIdx, 1, 1);
      this.assignEnemyTacticsForCurrentWave();
      return;
    }

    if (GIANT_HERO_UNITS.some((g) => g.id === id)) {
      const squad = this.personnelSystem.getSquadMembers();
      this.spawnSurfacePlayerForces(squad, entranceX, groundY, {
        giantIds: [id],
        heroIds: [],
        includeSentaiGroup: false,
      });
      return;
    }

    const existing = this.liveDefenders.find((d) => d.id === id && d.hp > 0 && d.sprite.active);
    if (existing) return;
    const rec = this.personnelSystem.recruitExpandedUnit(id);
    if (rec.ok) {
      this.syncPersonnelToEconomy();
    }
    const squad = this.personnelSystem.getSquadMembers();
    const hasInSquad = squad.some((u) => u.id === id);
    if (hasInSquad) {
      this.spawnSurfacePlayerForces(squad, entranceX, groundY, {
        giantIds: [],
        heroIds: [id],
        includeSentaiGroup: false,
      });
    }
  }

  private forceBatch7BattleForQa(): void {
    if (this.inBattle) return;
    this.bossIntroPaused = false;
    this.pendingDeployWave = null;
    this.onboardingActive = false;
    const rec = this.personnelSystem.recruitExpandedUnit('hero_h06');
    if (rec.ok) {
      this.syncPersonnelToEconomy();
    }
    const turretPower = this.facilitySystem.getTotalTurretPower();
    const wave = this.enemyAISystem.buildNextIncomingWave(turretPower);
    const squad = this.personnelSystem.getSquadMembers();
    this.startLiveSurfaceWave(wave, squad, {
      giantIds: [],
      heroIds: ['hero_h06'],
      includeSentaiGroup: false,
    });
    for (const reqVillainId of ['villain_v01', 'villain_v03'] as const) {
      if (!this.liveEnemies.some((e) => e.unitId === reqVillainId && e.hp > 0)) {
        this.spawnQaSurfaceUnit(reqVillainId, 'enemy');
      }
    }
    this.liveEnemies.sort((a, b) => (a.heroActionSpec ? 0 : 1) - (b.heroActionSpec ? 0 : 1));
    this.bringQaUnitsToCombat();
    const groundY = this.getSurfaceGroundY();
    const focusX =
      this.liveDefenders[0]?.sprite.x ??
      this.mapOriginX + Math.floor(this.mapSystem.width / 2) * GAME_CONSTANTS.CROSS_TILE_WIDTH;
    this.focusCameraSmooth(focusX + 20, groundY - 26, 1.15, 'none', 0);
  }

  private installQaHookIfEnabled(): void {
    if (!this.isQaHookEnabled()) return;
    const hook: BaseSceneQaHook = {
      state: (): QaStateSnapshot => this.getQaStateSnapshot(),
      startBattle: (): QaStateSnapshot => {
        this.game.events.emit('battle:startWave');
        return this.getQaStateSnapshot();
      },
      confirmDeploy: (): QaStateSnapshot => {
        if (this.pendingDeployWave) {
          const promptPayload = this.buildDeployPromptPayload(
            this.pendingDeployWave.wave,
            this.pendingDeployWave.squad
          );
          this.game.events.emit('deploy:confirm', promptPayload.initialSelection);
        }
        return this.getQaStateSnapshot();
      },
      forceBattleBypassGates: (options?: {
        withGiant?: boolean;
        withJet?: boolean;
        withSentai?: boolean;
      }): QaStateSnapshot => {
        if (this.inBattle) return this.getQaStateSnapshot();
        this.bossIntroPaused = false;
        this.pendingDeployWave = null;
        this.onboardingActive = false;
        const turretPower = this.facilitySystem.getTotalTurretPower();
        const wave = this.enemyAISystem.buildNextIncomingWave(turretPower, {
          wavesCleared: this.wavesCleared,
          day: Math.floor(this.gameHours / 24) + 1,
        });
        const squad = this.personnelSystem.getSquadMembers();
        const withGiant = options?.withGiant !== false;
        const withJet = options?.withJet !== false;
        const withSentai = Boolean(options?.withSentai);
        const heroIds = squad.slice(0, 3).map((u) => u.id);
        this.qaBypassDeployGatesOnce = true;
        this.startLiveSurfaceWave(wave, squad, {
          giantIds: withGiant && GIANT_HERO_UNITS[0] ? [GIANT_HERO_UNITS[0].id] : [],
          heroIds,
          includeSentaiGroup: withSentai,
          includeSupportJet: withJet,
        });
        this.bringQaUnitsToCombat();
        return this.getQaStateSnapshot();
      },
      bringUnitsToCombat: (): QaStateSnapshot => {
        this.bringQaUnitsToCombat();
        return this.getQaStateSnapshot();
      },
      ensureCommandRoom: (): QaStateSnapshot => {
        this.ensureQaCommandRoom();
        return this.getQaStateSnapshot();
      },
      ensureHangar: (giantId = 'giant_g01'): QaStateSnapshot => {
        this.ensureQaHangar(giantId);
        return this.getQaStateSnapshot();
      },
      forceExplosion: (): QaStateSnapshot => {
        const player =
          this.liveDefenders.find((d) => d.hp > 0 && d.sprite.active && !d.fusedHidden) ??
          (this.liveHeroMech && this.liveHeroMech.hp > 0 && this.liveHeroMech.sprite.active
            ? this.liveHeroMech
            : null);
        const enemy = this.liveEnemies.find((e) => e.hp > 0 && e.sprite.active);
        let x: number;
        let y: number;
        if (player && enemy) {
          x = (player.sprite.x + enemy.sprite.x) * 0.5;
          y = Math.min(player.sprite.y, enemy.sprite.y) - 24;
        } else if (enemy) {
          x = enemy.sprite.x;
          y = enemy.sprite.y - 24;
        } else if (player) {
          x = player.sprite.x;
          y = player.sprite.y - 24;
        } else {
          const view = this.cameras.main.worldView;
          if (view.width > 0 && view.height > 0) {
            x = view.centerX;
            y = view.centerY;
          } else {
            x = this.mapOriginX + (GAME_CONSTANTS.MAP_WIDTH * GAME_CONSTANTS.CROSS_TILE_WIDTH) / 2;
            y = this.getSurfaceGroundY() - 24;
          }
        }
        this.spawnSurfaceExplosion(x, y, true);
        this.spawnSparkBurst(x, y, true);
        return this.getQaStateSnapshot();
      },
      forceBatch7Battle: (): QaStateSnapshot => {
        this.forceBatch7BattleForQa();
        return this.getQaStateSnapshot();
      },
      spawnQaUnit: (id: string, side: 'player' | 'enemy'): QaStateSnapshot => {
        this.spawnQaSurfaceUnit(id, side);
        return this.getQaStateSnapshot();
      },
      killPlayerSurfaceUnits: (): QaStateSnapshot => {
        for (const d of this.liveDefenders) {
          d.shield = 0;
          d.hp = 0;
        }
        if (this.liveHeroMech) {
          this.liveHeroMech.shield = 0;
          this.liveHeroMech.hp = 0;
        }
        return this.getQaStateSnapshot();
      },
      damageCommandRoom: (amount = 50): QaStateSnapshot => {
        this.applyCommandRoomDamage(amount);
        return this.getQaStateSnapshot();
      },
      occupyCommandRoom: (): QaStateSnapshot => {
        this.ensureQaCommandRoom();
        const cmdRoom = this.roomSystem.rooms.find((r) => r.type === 'command');
        const lethal = cmdRoom ? Math.max(cmdRoom.hp, cmdRoom.maxHp, 1) : 9999;
        this.applyCommandRoomDamage(lethal);
        return this.getQaStateSnapshot();
      },
      skipOnboarding: (): QaStateSnapshot => {
        this.game.events.emit('onboarding:skip');
        return this.getQaStateSnapshot();
      },
      triggerOrigPresentation: (kind: string): boolean => {
        return this.triggerOrigPresentationForQa(kind);
      },
      setDifficulty: (difficulty: DifficultyId): QaStateSnapshot => {
        if (isDifficultyId(difficulty)) {
          this.difficulty = difficulty;
          this.persistDifficulty(difficulty);
          this.emitHudState();
        }
        return this.getQaStateSnapshot();
      },
      setCitizenSatisfaction: (satisfaction: number, panic?: number): QaStateSnapshot => {
        this.weatherCitizenNews.satisfaction = Phaser.Math.Clamp(Math.round(satisfaction), 0, 100);
        if (typeof panic === 'number' && Number.isFinite(panic)) {
          this.weatherCitizenNews.panic = Phaser.Math.Clamp(Math.round(panic), 0, 100);
        }
        this.emitHudState();
        return this.getQaStateSnapshot();
      },
      triggerHeroComboTest: (): QaStateSnapshot => {
        if (!this.liveBattleActive) {
          return this.getQaStateSnapshot();
        }
        const target = this.liveEnemies.find((e) => e.hp > 0 && e.sprite.active);
        const defs = this.liveDefenders.filter((d) => !d.fusedHidden && d.hp > 0 && d.sprite.active);
        if (target && defs.length >= 2) {
          const heroA = defs[0]!;
          const heroB = defs[1]!;
          for (let step = 0; step < 3; step += 1) {
            this.simTimeMs += 200;
            this.handleHeroComboHit(heroA.id, heroA.name, heroA.atk, target);
            this.simTimeMs += 200;
            this.handleHeroComboHit(heroB.id, heroB.name, heroB.atk, target);
          }
        }
        return this.getQaStateSnapshot();
      },
      elevatorTest: (action: string, tx = 0, ty = 0): Record<string, unknown> => {
        // 批25/26 QA：英雄BFS移動／入侵者落槽／員工跨層升降機狀態機
        let actionAccepted: boolean | undefined;
        const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
        const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
        if (action === 'moveHero') this.moveUnitTo({ tx, ty });
        if (action === 'spawnInvader') this.spawnSingleUndergroundInvader(0, 'event');
        if (action === 'staffMoveTo') {
          // 優先揀選同目標唔同層嘅工程師，否則揀任何唔同層嘅可見員工，否則揀第一位可見員工
          const candidates = this.ambientStaff.filter(
            (a) => a.sprite.visible && a.hp > 0 && !a.isTemporaryHero
          );
          const chosen =
            (this.qaTrackedStaffAgent &&
            this.qaTrackedStaffAgent.sprite.visible &&
            this.qaTrackedStaffAgent.hp > 0 &&
            this.qaTrackedStaffAgent.ty !== ty
              ? this.qaTrackedStaffAgent
              : null) ??
            candidates.find((a) => a.roleKey === 'engineer' && a.ty !== ty) ??
            candidates.find((a) => a.ty !== ty) ??
            candidates[0] ??
            null;
          if (chosen) {
            this.qaTrackedStaffAgent = chosen;
            actionAccepted = this.assignStaffCrossFloorGoal(chosen, tx, ty);
          } else {
            actionAccepted = false;
          }
        }
        if (action === 'staffRide') {
          const agent = this.ambientStaff.find((a) => a.sprite.visible && a.hp > 0);
          if (agent) {
            this.qaTrackedStaffAgent = agent;
            const nextTy = agent.ty >= 2 ? agent.ty - 1 : agent.ty + 1;
            const currTx = Math.floor((agent.sprite.x - this.mapOriginX) / tw);
            const goalTx = this.mapSystem.canWalkOn(currTx - 1, nextTy)
              ? currTx - 1
              : currTx;
            actionAccepted = this.assignStaffCrossFloorGoal(agent, goalTx, nextTy);
          }
        }
        if (action === 'path') {
          return {
            path: this.findUndergroundPath({ ...this.unitTile }, { tx, ty }),
            unitTile: { ...this.unitTile },
          };
        }
        const serializeStaff = (a: AmbientStaffAgent) => {
          const p = a.elevatorPlan;
          return {
            roleKey: a.roleKey,
            tx: Math.floor((a.sprite.x - this.mapOriginX) / tw),
            ty: a.ty,
            x: Number(a.sprite.x.toFixed(1)),
            y: Number(a.sprite.y.toFixed(1)),
            floorY: Number((a.sprite.y - a.footBottomPadPx).toFixed(1)),
            footBottomPadPx: a.footBottomPadPx,
            alpha: Number(a.sprite.alpha.toFixed(2)),
            state: p.state,
            elevatorTx: p.elevatorTx,
            fromTy: p.fromTy,
            toTy: p.toTy,
            goalTx: p.goalTx,
            goalTy: p.goalTy,
            isStairs: p.isStairs,
          };
        };
        const activeElevatorStaff = this.ambientStaff
          .filter((a) => a.elevatorPlan.state !== 'none')
          .map(serializeStaff);
        const riding = this.ambientStaff.filter(
          (a) => a.elevatorRideMs > 0 || a.elevatorPlan.state === 'riding'
        );
        return {
          actionAccepted,
          unitTile: { ...this.unitTile },
          heroX: Math.round(this.testUnit.x),
          heroY: Math.round(this.wolverineBaseY),
          heroAlpha: Number(this.testUnit.alpha.toFixed(2)),
          heroMoving: Boolean(this.moveTween && this.moveTween.isPlaying()),
          invaders: this.undergroundInvaderUnits.map((u) => ({
            tx: u.tx,
            ty: u.ty,
            x: Math.round(u.x),
            y: Math.round(u.y),
            wpLeft: u.waypoints.length - u.waypointIndex,
            nextWp: u.waypoints[u.waypointIndex] ?? null,
          })),
          trackedStaff: this.qaTrackedStaffAgent ? serializeStaff(this.qaTrackedStaffAgent) : null,
          activeElevatorStaff,
          ridingStaff: riding.map((a) => ({
            ty: a.ty,
            state: a.elevatorPlan.state,
            rideMs: Math.round(a.elevatorRideMs),
            alpha: Number(a.sprite.alpha.toFixed(2)),
            y: Math.round(a.sprite.y),
          })),
          cabins: Array.from(this.elevatorCabins.entries()).map(([ctx, c]) => ({
            tx: ctx,
            ty: c.currentTy,
            targetTy: c.targetTy,
            y: Number(c.sprite.y.toFixed(1)),
            floorY: Number((c.sprite.y + th * 0.5 - 4).toFixed(1)),
            moving: Boolean(c.moving || (c.tween && c.tween.isPlaying())),
          })),
        };
      },
      setupTrapComboTest: (): QaStateSnapshot => {
        // 於 B1 已開挖連續 3 格放置 damage + capture + instakill 驗證三連組合
        const ty = 1;
        const startTx = Math.max(2, Math.floor(this.mapSystem.width / 2) - 4);
        const types: readonly TrapId[] = ['damage_trap', 'capture_trap', 'instakill_trap'];
        let offset = 0;
        for (let i = 0; i < types.length; i += 1) {
          const tx = startTx + offset;
          const tile = this.mapSystem.getTile(tx, ty);
          if (tile && tile.geology !== 'excavated') {
            this.mapSystem.dig(tx, ty);
            this.refreshTileVisual(tx, ty);
          }
          if (this.roomSystem.getRoomAt(tx, ty) === null && this.roomSystem.getTrapAt(tx, ty) === null) {
            this.roomSystem.buildTrap(types[i]!, tx, ty, this.mapSystem, 999999);
          }
          offset += TRAP_DEFS[types[i]!].width;
        }
        this.rebuildRoomVisuals();
        this.markSpaceConnectionsDirty();
        this.flushSpaceConnectionsIfDirty();
        this.emitHudState();
        return this.getQaStateSnapshot();
      },
      spaceConnectionTest: (
        action: string,
        arg?: string | number,
        arg2?: number,
        arg3?: number
      ): Record<string, unknown> => {
        const centerTx = Math.floor(this.mapSystem.width / 2);
        const pocketX = Math.max(2, centerTx - 9);
        const pocketY = 4;
        const pocketW = 4;
        const pocketH = 2;
        const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
        const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
        const baseOy = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT;

        let perfResult: Record<string, unknown> | undefined;

        if (action === 'setupSample') {
          for (let dy = 0; dy < pocketH; dy += 1) {
            for (let dx = 0; dx < pocketW; dx += 1) {
              const tx = pocketX + dx;
              const ty = pocketY + dy;
              const tile = this.mapSystem.getTile(tx, ty);
              if (tile) {
                tile.geology = 'excavated';
                tile.structure = 'none';
                tile.hiddenTreasure = null;
                this.refreshTileVisual(tx, ty, true);
              }
            }
          }
          this.flushSpaceConnectionsIfDirty();
        } else if (action === 'setupFullBase') {
          this.onboardingActive = false;
          const setCell = (
            tx: number,
            ty: number,
            geology: GeologyType,
            structure: 'none' | 'corridor' | 'stairs' | 'elevator' = 'none'
          ): void => {
            const tile = this.mapSystem.getTile(tx, ty);
            if (!tile) return;
            tile.geology = geology;
            tile.structure = structure;
            tile.hiddenTreasure = null;
            this.refreshTileVisual(tx, ty, true);
          };

          // 1. 多層連通網絡：中央電梯井 (tx=18, ty=1..8) + 3 層橫向連通走廊 (B2/B5/B8) + 樓梯連接
          for (let ty = 1; ty <= 8; ty += 1) {
            setCell(centerTx, ty, 'excavated', 'elevator');
          }
          const floors: ReadonlyArray<{
            ty: number;
            xMin: number;
            xMax: number;
            corrMin: number;
            corrMax: number;
          }> = [
            { ty: 2, xMin: 10, xMax: 26, corrMin: 14, corrMax: 22 },
            { ty: 5, xMin: 9, xMax: 27, corrMin: 15, corrMax: 21 },
            { ty: 8, xMin: 10, xMax: 26, corrMin: 16, corrMax: 20 },
          ];
          for (const fl of floors) {
            for (let tx = fl.xMin; tx <= fl.xMax; tx += 1) {
              if (tx === centerTx) continue;
              const struct = tx >= fl.corrMin && tx <= fl.corrMax ? 'corridor' : 'none';
              setCell(tx, fl.ty, 'excavated', struct);
            }
          }
          // 樓梯連接 B2<->B5 (tx=12) 同 B5<->B8 (tx=24)
          for (let ty = 2; ty <= 5; ty += 1) {
            setCell(12, ty, 'excavated', 'stairs');
          }
          for (let ty = 5; ty <= 8; ty += 1) {
            setCell(24, ty, 'excavated', 'stairs');
          }

          // 至少 2 間房（實起 3 間：command、power、research）貼住連通格
          const tryBuildQaRoom = (roomId: RoomId, tx: number, ty: number): void => {
            const def = ALL_ROOMS[roomId];
            for (let dx = 0; dx < def.width; dx += 1) {
              for (let dy = 0; dy < def.height; dy += 1) {
                if (this.roomSystem.getRoomAt(tx + dx, ty + dy) !== null) return;
                setCell(tx + dx, ty + dy, 'excavated', 'none');
              }
            }
            const res = this.roomSystem.buildRoom(
              roomId,
              tx,
              ty,
              this.mapSystem,
              Math.max(this.economySystem.state.funds, def.cost + 10000)
            );
            if (res.ok && res.affectedRoom && res.affectedRoom.remainingBuildHours > 0) {
              this.roomSystem.advanceBuildQueue(
                res.affectedRoom.remainingBuildHours,
                this.mapSystem
              );
            }
          };
          tryBuildQaRoom('command', centerTx + 1, 2); // 3×1 貼住中央電梯與 B2 走廊
          tryBuildQaRoom('power', centerTx - 4, 5); // 2×1 貼住 B5 走廊
          tryBuildQaRoom('research', centerTx + 2, 8); // 2×1 貼住 B8 走廊

          // 2. 多個未連通洞穴口袋（先保證外圍 1 格未挖掘隔離帶，再挖口袋）
          const carveIsolatedPocket = (cells: ReadonlyArray<readonly [number, number]>): void => {
            const cellSet = new Set<string>(cells.map(([x, y]) => `${x},${y}`));
            for (const [cx, cy] of cells) {
              for (let oy = -1; oy <= 1; oy += 1) {
                for (let ox = -1; ox <= 1; ox += 1) {
                  const nx = cx + ox;
                  const ny = cy + oy;
                  if (cellSet.has(`${nx},${ny}`)) continue;
                  if (this.roomSystem.getRoomAt(nx, ny) !== null) continue;
                  const nt = this.mapSystem.getTile(nx, ny);
                  if (nt && nt.geology === 'excavated' && nt.structure === 'none') {
                    setCell(nx, ny, 'hard', 'none');
                  }
                }
              }
            }
            for (const [cx, cy] of cells) {
              setCell(cx, cy, 'excavated', 'none');
            }
          };

          // 單格口袋 (4, 3)
          carveIsolatedPocket([[4, 3]]);
          // L 形口袋 (3..5, 7) + (3, 8..9)
          carveIsolatedPocket([
            [3, 7],
            [4, 7],
            [5, 7],
            [3, 8],
            [3, 9],
          ]);
          // 6×3 大口袋 (29..34, 4..6)
          const bigPocket: Array<[number, number]> = [];
          for (let py = 4; py <= 6; py += 1) {
            for (let px = 29; px <= 34; px += 1) {
              bigPocket.push([px, py]);
            }
          }
          carveIsolatedPocket(bigPocket);
          // 額外 4×2 深層口袋 (11..14, 12..13)
          const deepPocket: Array<[number, number]> = [];
          for (let py = 12; py <= 13; py += 1) {
            for (let px = 11; px <= 14; px += 1) {
              deepPocket.push([px, py]);
            }
          }
          carveIsolatedPocket(deepPocket);

          this.syncElevatorCabinForColumn(centerTx);
          this.roomSystem.recomputePower(this.mapSystem);
          this.rebuildRoomVisuals();
          this.syncAmbientStaffPopulation();
          this.markSpaceConnectionsDirty();
          this.flushSpaceConnectionsIfDirty();
          this.emitHudState();
        } else if (action === 'setTool') {
          const nextTool = (typeof arg === 'string' && arg.length > 0
            ? arg
            : 'move') as BaseToolMode;
          this.selectTool(nextTool);
          this.flushSpaceConnectionsIfDirty();
        } else if (action === 'focusPanorama') {
          const cam = this.cameras.main;
          const totalW = this.mapSystem.width * tw;
          const totalH = GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + this.mapSystem.height * th;
          const fitZoom = Math.min(cam.width / (totalW * 0.96), cam.height / (totalH * 0.85));
          const zoom = Phaser.Math.Clamp(
            typeof arg === 'number' && Number.isFinite(arg) ? arg : fitZoom,
            0.38,
            1.2
          );
          const worldX = this.mapOriginX + totalW * 0.5;
          const worldY = baseOy + this.mapSystem.height * th * 0.36;
          this.focusCameraSmooth(worldX, worldY, zoom, 'none', 0);
          this.cameras.main.setZoom(this.camTargetZoom);
          this.cameras.main.centerOn(this.camTargetCenterX, this.camTargetCenterY);
        } else if (action === 'focusCell') {
          let tx = centerTx;
          let ty = 2;
          let zoom = 1.9;
          if (typeof arg === 'string' && arg.includes(',')) {
            const parts = arg.split(',').map((s) => Number(s.trim()));
            if (Number.isFinite(parts[0])) tx = parts[0]!;
            if (Number.isFinite(parts[1])) ty = parts[1]!;
            if (Number.isFinite(parts[2])) zoom = parts[2]!;
          } else {
            if (typeof arg === 'number' && Number.isFinite(arg)) tx = arg;
            if (typeof arg2 === 'number' && Number.isFinite(arg2)) ty = arg2;
            if (typeof arg3 === 'number' && Number.isFinite(arg3)) zoom = arg3;
          }
          const worldX = this.mapOriginX + (tx + 0.5) * tw;
          const worldY = baseOy + (ty + 0.5) * th;
          this.focusCameraSmooth(worldX, worldY, zoom, 'none', 0);
          this.cameras.main.setZoom(this.camTargetZoom);
          this.cameras.main.centerOn(this.camTargetCenterX, this.camTargetCenterY);
        } else if (action === 'focusSample') {
          const target = typeof arg === 'string' ? arg : 'connected';
          let worldX: number;
          let worldY: number;
          let zoom: number;
          if (target === 'cave') {
            worldX = this.mapOriginX + (pocketX + pocketW * 0.5) * tw;
            worldY = baseOy + (pocketY + pocketH * 0.5) * th;
            zoom = 2.0;
          } else {
            worldX = this.mapOriginX + (centerTx - 0.0) * tw;
            worldY = baseOy + 1.45 * th;
            zoom = 1.95;
          }
          this.focusCameraSmooth(worldX, worldY, zoom, 'none', 0);
          this.cameras.main.setZoom(this.camTargetZoom);
          this.cameras.main.centerOn(this.camTargetCenterX, this.camTargetCenterY);
        } else if (action === 'perf') {
          this.flushSpaceConnectionsIfDirty();
          // 1. 單次分類量測（目前地圖 & 滿挖掘 36×24=864 格虛擬情境）
          const clsRuns = 10;
          const tCls0 = performance.now();
          for (let i = 0; i < clsRuns; i += 1) {
            this.recomputeSpaceClassificationOnly();
          }
          const classifyMs = (performance.now() - tCls0) / clsRuns;

          const fullTile = { geology: 'excavated' as GeologyType, structure: 'none' as const };
          const fullGrid = {
            width: this.mapSystem.width,
            height: this.mapSystem.height,
            seed: this.mapSystem.seed,
            getTile: (x: number, y: number) =>
              x >= 0 && y >= 0 && x < this.mapSystem.width && y < this.mapSystem.height
                ? fullTile
                : null,
            hasRoomAt: () => false,
          };
          const tFull0 = performance.now();
          for (let i = 0; i < clsRuns; i += 1) {
            classifySpaceConnections(fullGrid);
          }
          const classifyFull864Ms = (performance.now() - tFull0) / clsRuns;

          // 2. 單次全圖刷新量測（分類＋貼圖＋邊緣＋虛線）
          const refRuns = 5;
          const tRef0 = performance.now();
          for (let i = 0; i < refRuns; i += 1) {
            this.recomputeSpaceConnectionsAndRefresh();
          }
          const refreshMs = (performance.now() - tRef0) / refRuns;

          // 3. 連續挖 20 格量測（dirty flag 合併重算後，還原場地）
          const targets: Array<{
            tx: number;
            ty: number;
            prevGeology: GeologyType;
            prevStructure: 'none' | 'corridor' | 'stairs' | 'elevator';
          }> = [];
          for (let ty = 14; ty < this.mapSystem.height - 1 && targets.length < 20; ty += 1) {
            for (let tx = 2; tx < this.mapSystem.width - 2 && targets.length < 20; tx += 1) {
              const t = this.mapSystem.getTile(tx, ty);
              if (t && t.geology !== 'excavated' && t.geology !== 'bedrock') {
                targets.push({
                  tx,
                  ty,
                  prevGeology: t.geology,
                  prevStructure: t.structure,
                });
              }
            }
          }
          const tDig0 = performance.now();
          for (const item of targets) {
            const t = this.mapSystem.getTile(item.tx, item.ty);
            if (t) {
              t.geology = 'excavated';
              t.structure = 'none';
              this.refreshTileVisual(item.tx, item.ty);
            }
          }
          this.flushSpaceConnectionsIfDirty();
          const dig20Ms = performance.now() - tDig0;

          // 還原測試格
          for (const item of targets) {
            const t = this.mapSystem.getTile(item.tx, item.ty);
            if (t) {
              t.geology = item.prevGeology;
              t.structure = item.prevStructure;
              this.refreshTileVisual(item.tx, item.ty, true);
            }
          }
          this.flushSpaceConnectionsIfDirty();

          perfResult = {
            mapCells: this.mapSystem.width * this.mapSystem.height,
            classifyMs: Number(classifyMs.toFixed(4)),
            classifyFull864Ms: Number(classifyFull864Ms.toFixed(4)),
            refreshMs: Number(refreshMs.toFixed(4)),
            dig20Ms: Number(dig20Ms.toFixed(4)),
            dig20TileCount: targets.length,
          };
        }

        this.flushSpaceConnectionsIfDirty();
        const cls = this.spaceClassification ?? this.recomputeSpaceClassificationOnly();

        // 全圖審計：brownTileCount、adjacentDuplicateCount、textureKeyHistogram
        let brownTileCount = 0;
        let adjacentDuplicateCount = 0;
        const textureKeyHistogram: Record<string, number> = {};
        // 批26修正：審計埋結構 overlay 層（之前只數地質磚，漏咗走廊兩種風格）
        const structureTextureHistogram: Record<string, number> = {};
        let corridorOldArtCount = 0;
        for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
          for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
            const tile = this.mapSystem.getTile(tx, ty);
            if (!tile || tile.geology !== 'excavated') continue;
            const key = this.tileSprites[ty]?.[tx]?.texture.key ?? '';
            textureKeyHistogram[key] = (textureKeyHistogram[key] ?? 0) + 1;
            const structKey = this.structureSprites[ty]?.[tx]?.texture.key ?? null;
            if (structKey) {
              structureTextureHistogram[structKey] =
                (structureTextureHistogram[structKey] ?? 0) + 1;
              if (tile.structure === 'corridor' && structKey === 'struct-art-corridor') {
                corridorOldArtCount += 1;
              }
            }
            if (key === 'tile-excavated') {
              brownTileCount += 1;
            }
            if (cls.kindGrid[ty]?.[tx] === 'cave') {
              const v = cls.caveVariantGrid[ty]?.[tx] ?? null;
              if (v !== null) {
                if (
                  tx + 1 < this.mapSystem.width &&
                  cls.kindGrid[ty]?.[tx + 1] === 'cave' &&
                  cls.caveVariantGrid[ty]?.[tx + 1] === v
                ) {
                  adjacentDuplicateCount += 1;
                }
                if (
                  ty + 1 < this.mapSystem.height &&
                  cls.kindGrid[ty + 1]?.[tx] === 'cave' &&
                  cls.caveVariantGrid[ty + 1]?.[tx] === v
                ) {
                  adjacentDuplicateCount += 1;
                }
              }
            }
          }
        }

        const openingTiles: Array<{
          tx: number;
          ty: number;
          kind: string | null;
          structure: string;
          textureKey: string;
        }> = [];
        for (let ty = 1; ty <= 2; ty += 1) {
          for (let tx = centerTx - 2; tx <= centerTx + 1; tx += 1) {
            const tile = this.mapSystem.getTile(tx, ty);
            openingTiles.push({
              tx,
              ty,
              kind: cls.kindGrid[ty]?.[tx] ?? null,
              structure: tile?.structure ?? 'none',
              textureKey: this.tileSprites[ty]?.[tx]?.texture.key ?? '',
            });
          }
        }

        const cavePocketVariants: (number | null)[][] = [];
        let hasAdjacentDuplicate = false;
        for (let dy = 0; dy < pocketH; dy += 1) {
          const row: (number | null)[] = [];
          for (let dx = 0; dx < pocketW; dx += 1) {
            const v = cls.caveVariantGrid[pocketY + dy]?.[pocketX + dx] ?? null;
            row.push(v);
            if (v !== null) {
              if (dx > 0 && row[dx - 1] === v) hasAdjacentDuplicate = true;
              if (dy > 0 && cavePocketVariants[dy - 1]?.[dx] === v) {
                hasAdjacentDuplicate = true;
              }
            }
          }
          cavePocketVariants.push(row);
        }

        return {
          connectedCount: cls.connectedCount,
          caveCount: cls.caveCount,
          caveVariantCounts: cls.caveVariantCounts,
          brownTileCount,
          adjacentDuplicateCount,
          textureKeyHistogram,
          structureTextureHistogram,
          corridorOldArtCount,
          currentTool: this.currentTool,
          isBuildTool: isBuildToolMode(this.currentTool),
          buildHintVisible: Boolean(this.buildHintGraphics?.visible),
          buildHintTileCount: this.lastBuildHintTileCount,
          roomCount: this.roomSystem.rooms.length,
          openingTiles,
          cavePocketOrigin: { tx: pocketX, ty: pocketY, w: pocketW, h: pocketH },
          cavePocketVariants,
          hasAdjacentDuplicate,
          ...(perfResult ? { perf: perfResult } : {}),
        };
      },
      inspectSurfaceUnits: (): Record<string, unknown> => {
        const mKeys = [
          'monster-m05-action-sheet',
          'monster-m05-walk-sheet',
          'monster-m06-action-sheet',
          'monster-m06-walk-sheet',
        ];
        const aKeys = [
          'monster-m05-walk',
          'monster-m05-attack1',
          'monster-m05-attack2',
          'monster-m05-block',
          'monster-m05-hurt',
          'monster-m05-special',
          'monster-m06-walk',
          'monster-m06-attack1',
          'monster-m06-attack2',
          'monster-m06-block',
          'monster-m06-hurt',
          'monster-m06-special',
        ];
        return {
          textures: Object.fromEntries(mKeys.map((k) => [k, this.textures.exists(k)])),
          anims: Object.fromEntries(aKeys.map((k) => [k, this.anims.exists(k)])),
          enemies: this.liveEnemies.map((e) => ({
            unitId: e.unitId ?? null,
            name: e.name,
            isGiant: Boolean(e.isGiant),
            isGiantMonster: Boolean(e.isGiantMonster),
            texKey: e.sprite?.texture?.key ?? null,
            frameName: e.sprite?.frame ? String(e.sprite.frame.name) : null,
            animKey: e.sprite?.anims?.currentAnim?.key ?? null,
            isPlaying: Boolean(e.sprite?.anims?.isPlaying),
            walkAnimKey: e.walkAnimKey ?? null,
            actionSheet: e.actionSpec?.sheetKey ?? null,
            isTinted: Boolean(e.sprite?.isTinted),
            tintTopLeft: e.sprite?.tintTopLeft ?? null,
            hp: e.hp,
            maxHp: e.maxHp,
            x: e.sprite ? Math.round(e.sprite.x) : null,
            y: e.sprite ? Math.round(e.sprite.y) : null,
          })),
          defenders: this.liveDefenders.map((d) => ({
            id: d.id,
            name: d.name,
            texKey: d.sprite?.texture?.key ?? null,
            animKey: d.sprite?.anims?.currentAnim?.key ?? null,
            hp: d.hp,
            maxHp: d.maxHp,
          })),
          heroMech: this.liveHeroMech
            ? {
                name: this.liveHeroMech.name,
                texKey: this.liveHeroMech.sprite?.texture?.key ?? null,
                animKey: this.liveHeroMech.sprite?.anims?.currentAnim?.key ?? null,
                hp: this.liveHeroMech.hp,
                maxHp: this.liveHeroMech.maxHp,
              }
            : null,
        };
      },
      playQaMonsterAnim: (
        unitId: string,
        kind: 'idle' | 'walk' | 'attack1' | 'attack2' | 'block' | 'hurt' | 'special'
      ): boolean => {
        const target = this.liveEnemies.find(
          (e) => e.unitId === unitId && e.sprite && e.sprite.active
        );
        if (!target) return false;
        const spec = target.actionSpec;
        if (kind === 'idle') {
          if (spec && this.textures.exists(spec.sheetKey)) {
            target.sprite.anims.stop();
            target.sprite.setTexture(spec.sheetKey, spec.idleFrame);
            return true;
          }
          if (target.idleTextureKey && this.textures.exists(target.idleTextureKey)) {
            target.sprite.anims.stop();
            target.sprite.setTexture(target.idleTextureKey, target.idleFrame ?? 0);
            return true;
          }
          return false;
        }
        if (kind === 'walk') {
          if (!target.walkAnimKey || !this.anims.exists(target.walkAnimKey)) return false;
          target.sprite.play(target.walkAnimKey, true);
          return true;
        }
        if (!spec) return false;
        if (this.simulationPaused && this.textures.exists(spec.sheetKey)) {
          const frameMap = {
            attack1: 1,
            attack2: 2,
            block: 3,
            hurt: 4,
            special: 5,
          } as const;
          target.sprite.anims.stop();
          target.sprite.setTexture(spec.sheetKey, frameMap[kind]);
          return true;
        }
        const map = {
          attack1: spec.attack1AnimKey,
          attack2: spec.attack2AnimKey,
          block: spec.blockAnimKey,
          hurt: spec.hurtAnimKey,
          special: spec.specialAnimKey,
        } as const;
        const key = map[kind];
        if (!key || !this.anims.exists(key)) return false;
        target.sprite.play(key, true);
        return true;
      },
      setQaPaused: (paused: boolean): QaStateSnapshot => {
        this.applyPauseState(Boolean(paused));
        return this.getQaStateSnapshot();
      },
      focusQaCamera: (x: number, y: number, zoom: number): QaStateSnapshot => {
        const cam = this.cameras.main;
        this.camVelX = 0;
        this.camVelY = 0;
        this.camAutoMode = 'none';
        this.camAutoTimerMs = 0;
        if (Number.isFinite(zoom) && zoom > 0) {
          this.camTargetZoom = zoom;
        }
        if (Number.isFinite(x)) {
          this.camTargetCenterX = x;
        }
        if (Number.isFinite(y)) {
          this.camTargetCenterY = y;
        }
        this.clampCameraTarget();
        cam.setZoom(this.camTargetZoom);
        cam.centerOn(this.camTargetCenterX, this.camTargetCenterY);
        return this.getQaStateSnapshot();
      },
      clearQaOverlays: (): QaStateSnapshot => {
        this.game.events.emit('qa:clearOverlays');
        return this.getQaStateSnapshot();
      },
    };
    this.qaHookRef = hook;
    (window as unknown as { __SECRET_BASE_QA__?: BaseSceneQaHook }).__SECRET_BASE_QA__ = hook;
  }

  private uninstallQaHook(): void {
    if (typeof window === 'undefined') return;
    const win = window as unknown as { __SECRET_BASE_QA__?: BaseSceneQaHook };
    if (this.qaHookRef && win.__SECRET_BASE_QA__ === this.qaHookRef) {
      delete win.__SECRET_BASE_QA__;
    }
    this.qaHookRef = null;
  }

  // =========================================================================
  // 原作（Azito 3 精神）八項演出強化層（純視覺，零玩法改動，統一清理）
  // =========================================================================

  private trackOrigPresentationObject<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    // 定期壓縮已銷毀引用，避免陣列增長
    if (this.origPresentationObjects.length > 64) {
      let writeIdx = 0;
      for (let i = 0; i < this.origPresentationObjects.length; i += 1) {
        const cur = this.origPresentationObjects[i]!;
        if (cur.active && cur.scene) {
          this.origPresentationObjects[writeIdx] = cur;
          writeIdx += 1;
        }
      }
      this.origPresentationObjects.length = writeIdx;
    }
    this.origPresentationObjects.push(obj);
    return obj;
  }

  private clearSurfaceDisguiseOverlays(): void {
    for (let i = 0; i < this.surfaceDisguiseOverlays.length; i += 1) {
      const obj = this.surfaceDisguiseOverlays[i];
      if (obj && obj.active) {
        this.tweens.killTweensOf(obj);
        obj.destroy();
      }
    }
    this.surfaceDisguiseOverlays = [];
    this.surfaceDisguiseActive = false;
  }

  private clearSurfaceRubbleOverlays(): void {
    for (let i = 0; i < this.surfaceRubbleOverlays.length; i += 1) {
      const obj = this.surfaceRubbleOverlays[i];
      if (obj && obj.active) {
        this.tweens.killTweensOf(obj);
        obj.destroy();
      }
    }
    this.surfaceRubbleOverlays = [];
  }

  private clearInterrogationPresentation(): void {
    for (let i = 0; i < this.interrogationTimers.length; i += 1) {
      this.interrogationTimers[i]?.remove(false);
    }
    this.interrogationTimers = [];
    if (this.interrogationOverlay) {
      if (this.interrogationOverlay.active) {
        this.tweens.killTweensOf(this.interrogationOverlay);
        this.interrogationOverlay.destroy(true);
      }
      this.interrogationOverlay = null;
    }
  }

  private cleanupAllOrigPresentations(): void {
    this.clearSurfaceDisguiseOverlays();
    this.clearSurfaceRubbleOverlays();
    this.clearInterrogationPresentation();
    this.hideFusionLetterbox(true);
    this.surfaceDamageVisuals.clear();
    for (let i = 0; i < this.origPresentationObjects.length; i += 1) {
      const obj = this.origPresentationObjects[i];
      if (obj && obj.active) {
        this.tweens.killTweensOf(obj);
        obj.destroy();
      }
    }
    this.origPresentationObjects = [];
    this.activeCityDebrisCount = 0;
    this.activeFleePaperCount = 0;
    this.activeRoomAlarmCount = 0;
  }

  /**
   * 1. 發射井升起演出：裝甲艙門左右滑開＋黃黑斜紋＋紅色警示燈＋噴射尾焰光錐＋短橫幅＋合門清理
   */
  private playHangarLaunchPresentation(
    launchX: number,
    groundY: number,
    mechSpr?: Phaser.GameObjects.Sprite | null
  ): void {
    const hatchY = groundY - 6;
    const leafW = 54;
    const leafH = 14;

    const makeDoorLeaf = (offsetX: number): Phaser.GameObjects.Graphics => {
      const leaf = this.add.graphics({ x: launchX + offsetX, y: hatchY }).setDepth(4955);
      leaf.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      leaf.fillRect(-leafW / 2, -leafH / 2, leafW, leafH);
      // 黃黑警示斜紋
      leaf.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
      leaf.fillRect(-leafW / 2 + 2, -leafH / 2 + 2, leafW - 4, 5);
      leaf.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.96);
      for (let sx = -leafW / 2 + 2; sx < leafW / 2 - 4; sx += 12) {
        leaf.fillRect(sx, -leafH / 2 + 2, 6, 5);
      }
      leaf.lineStyle(1.5, PALETTE_HEX.STEEL_GRAY, 0.95);
      leaf.strokeRect(-leafW / 2, -leafH / 2, leafW, leafH);
      return this.trackOrigPresentationObject(leaf);
    };

    const leftDoor = makeDoorLeaf(-leafW / 2);
    const rightDoor = makeDoorLeaf(leafW / 2);

    // 井口左右兩盞紅色警示燈閃爍
    const leftBeacon = this.trackOrigPresentationObject(
      this.add.circle(launchX - leafW - 8, hatchY - 4, 5, PALETTE_HEX.CRIMSON_RED, 0.95).setDepth(4956)
    );
    const rightBeacon = this.trackOrigPresentationObject(
      this.add.circle(launchX + leafW + 8, hatchY - 4, 5, PALETTE_HEX.CRIMSON_RED, 0.95).setDepth(4956)
    );
    this.tweens.add({
      targets: [leftBeacon, rightBeacon],
      alpha: 0.2,
      scaleX: 1.45,
      scaleY: 1.45,
      duration: 160,
      yoyo: true,
      repeat: 7,
    });

    // 艙門向左右滑開
    this.tweens.add({
      targets: leftDoor,
      x: launchX - leafW - 34,
      duration: 260,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: rightDoor,
      x: launchX + leafW + 34,
      duration: 260,
      ease: 'Cubic.easeOut',
    });

    // 短橫幅「發射井開放・巨機升空」
    const vw = this.scale.width;
    const banner = this.trackOrigPresentationObject(
      this.add
        .container(vw * 0.5, 94)
        .setScrollFactor(0)
        .setDepth(9645)
        .setAlpha(0)
        .setScale(1, 0.2)
    );
    const bg = this.add.graphics();
    const bw = 356;
    const bh = 38;
    bg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.88);
    bg.fillRect(-bw / 2, -bh / 2, bw, bh);
    bg.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.95);
    bg.fillRect(-bw / 2, -bh / 2, bw, 3);
    bg.fillRect(-bw / 2, bh / 2 - 3, bw, 3);
    const txt = this.add
      .text(0, 0, '▲ 發射井開放・巨機升空 ▲', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setResolution(2);
    banner.add([bg, txt]);
    this.tweens.add({
      targets: banner,
      alpha: 1,
      scaleY: 1,
      duration: 150,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!banner.active) return;
        this.tweens.add({
          targets: banner,
          alpha: 0,
          scaleY: 0.4,
          delay: 860,
          duration: 220,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (banner.active) banner.destroy();
          },
        });
      },
    });

    // 巨機上升期間噴射尾焰光錐（ADD blend）
    const flameCone = this.trackOrigPresentationObject(
      this.add
        .graphics({ x: launchX, y: mechSpr && mechSpr.active ? mechSpr.y : groundY + 46 })
        .setDepth(4952)
        .setBlendMode(Phaser.BlendModes.ADD)
    );
    flameCone.fillStyle(PALETTE_HEX.AMBER_ORANGE, 0.62);
    flameCone.fillTriangle(-24, 0, 24, 0, 0, 74);
    flameCone.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.85);
    flameCone.fillTriangle(-14, 0, 14, 0, 0, 52);
    flameCone.fillStyle(PALETTE_HEX.PURE_WHITE, 0.9);
    flameCone.fillTriangle(-6, 0, 6, 0, 0, 28);

    this.tweens.add({
      targets: flameCone,
      y: groundY - 6,
      scaleX: 1.15,
      scaleY: 0.85,
      duration: 920,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        if (mechSpr && mechSpr.active && flameCone.active) {
          flameCone.setPosition(mechSpr.x, mechSpr.y);
        }
      },
      onComplete: () => {
        if (!flameCone.active) return;
        this.tweens.add({
          targets: flameCone,
          alpha: 0,
          scaleY: 0.2,
          duration: 180,
          onComplete: () => {
            if (flameCone.active) flameCone.destroy();
          },
        });
      },
    });

    // 巨機離開後艙門合返並清理物件
    this.time.delayedCall(1120, () => {
      if (!this.scene.isActive()) return;
      if (leftDoor.active) {
        this.tweens.add({
          targets: leftDoor,
          x: launchX - leafW / 2,
          duration: 280,
          ease: 'Cubic.easeInOut',
        });
      }
      if (rightDoor.active) {
        this.tweens.add({
          targets: rightDoor,
          x: launchX + leafW / 2,
          duration: 280,
          ease: 'Cubic.easeInOut',
        });
      }
      this.time.delayedCall(380, () => {
        if (leftDoor.active) leftDoor.destroy();
        if (rightDoor.active) rightDoor.destroy();
        if (leftBeacon.active) leftBeacon.destroy();
        if (rightBeacon.active) rightBeacon.destroy();
      });
    });
  }

  private spawnHangarLandingDustRing(launchX: number, groundY: number): void {
    const ring = this.trackOrigPresentationObject(
      this.add.graphics({ x: launchX, y: groundY + 1 }).setDepth(4954)
    );
    ring.lineStyle(4, PALETTE_HEX.SILVER_MIST, 0.85);
    ring.strokeEllipse(0, 0, 56, 16);
    ring.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.65);
    ring.strokeEllipse(0, 0, 38, 10);
    ring.setScale(0.45, 0.55);
    this.tweens.add({
      targets: ring,
      scaleX: 2.25,
      scaleY: 1.55,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (ring.active) ring.destroy();
      },
    });
  }

  /**
   * 2. 偽裝設施變形出砲（純演出，唔改砲台數值/開火邏輯）：
   * 戰鬥開始時屋頂面板左右分開、砲台升起＋閃光＋標籤「偽裝解除・砲台展開」；
   * 戰鬥結束時收返屋頂並清理物件。
   */
  private playSurfaceDisguiseTransform(deploying: boolean): void {
    if (!deploying) {
      if (!this.surfaceDisguiseActive && this.surfaceDisguiseOverlays.length === 0) return;
      this.surfaceDisguiseActive = false;
      for (let i = 0; i < this.turretSprites.length; i += 1) {
        const entry = this.turretSprites[i];
        if (!entry || !entry.img.active) continue;
        this.tweens.killTweensOf(entry.img);
        const origY = entry.img.getData('origGroundY') as number | undefined;
        const origScaleY = entry.img.getData('origScaleY') as number | undefined;
        if (origY !== undefined) entry.img.setY(origY);
        if (origScaleY !== undefined) entry.img.setScale(entry.img.scaleX, origScaleY);
      }
      const overlays = this.surfaceDisguiseOverlays;
      this.surfaceDisguiseOverlays = [];
      for (let i = 0; i < overlays.length; i += 1) {
        const obj = overlays[i];
        if (!obj || !obj.active) continue;
        const closedX = obj.getData('closedX') as number | undefined;
        if (closedX !== undefined && 'x' in obj) {
          this.tweens.add({
            targets: obj,
            x: closedX,
            alpha: 0,
            duration: 280,
            ease: 'Cubic.easeInOut',
            onComplete: () => {
              if (obj.active) obj.destroy();
            },
          });
        } else {
          this.tweens.add({
            targets: obj,
            alpha: 0,
            duration: 240,
            onComplete: () => {
              if (obj.active) obj.destroy();
            },
          });
        }
      }
      return;
    }

    this.clearSurfaceDisguiseOverlays();
    this.surfaceDisguiseActive = true;
    const groundY = this.getSurfaceGroundY();
    let labelShown = false;

    const addRoofPanels = (cx: number, roofY: number, withBeacon: boolean): void => {
      const panelW = 24;
      const panelH = 8;
      const leftPanel = this.add
        .rectangle(cx - panelW / 2, roofY, panelW, panelH, PALETTE_HEX.SLATE_BLUE, 0.96)
        .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9)
        .setDepth(4915);
      const rightPanel = this.add
        .rectangle(cx + panelW / 2, roofY, panelW, panelH, PALETTE_HEX.SLATE_BLUE, 0.96)
        .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9)
        .setDepth(4915);
      leftPanel.setData('closedX', cx - panelW / 2);
      rightPanel.setData('closedX', cx + panelW / 2);
      this.surfaceDisguiseOverlays.push(leftPanel, rightPanel);

      this.tweens.add({
        targets: leftPanel,
        x: cx - panelW - 14,
        duration: 300,
        ease: 'Cubic.easeOut',
      });
      this.tweens.add({
        targets: rightPanel,
        x: cx + panelW + 14,
        duration: 300,
        ease: 'Cubic.easeOut',
      });

      if (withBeacon) {
        const beacon = this.add
          .circle(cx, roofY - 6, 4.5, PALETTE_HEX.CRIMSON_RED, 0.95)
          .setDepth(4916);
        this.surfaceDisguiseOverlays.push(beacon);
        this.tweens.add({
          targets: beacon,
          alpha: 0.2,
          scaleX: 1.4,
          scaleY: 1.4,
          duration: 260,
          yoyo: true,
          repeat: -1,
        });
      }
    };

    const spawnDeployTag = (x: number, y: number, text: string): void => {
      const tag = this.trackOrigPresentationObject(
        this.add
          .text(x, y, text, {
            fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: PALETTE.GOLD_BRIGHT,
            backgroundColor: 'rgba(13, 14, 21, 0.88)',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5, 1)
          .setDepth(9575)
          .setResolution(2)
      );
      this.tweens.add({
        targets: tag,
        y: y - 22,
        alpha: 0,
        delay: 950,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          if (tag.active) tag.destroy();
        },
      });
    };

    // 1. 地上偽裝設施屋頂開合＋警示燈
    for (let i = 0; i < this.surfaceFacilityVisuals.length; i += 1) {
      const fac = this.surfaceFacilityVisuals[i]!;
      if (fac.constructing || !fac.img.active) continue;
      addRoofPanels(fac.baseX, fac.groundY - 56, true);
    }

    // 2. 砲台由屋頂裝甲板升起＋閃光＋「偽裝解除・砲台展開」標籤
    for (let slot = 0; slot < this.turretSprites.length; slot += 1) {
      const entry = this.turretSprites[slot];
      if (!entry || !entry.img.active) continue;
      const img = entry.img;
      const origY = (img.getData('origGroundY') as number | undefined) ?? img.y;
      const origScaleY = (img.getData('origScaleY') as number | undefined) ?? img.scaleY;
      img.setData('origGroundY', origY);
      img.setData('origScaleY', origScaleY);

      addRoofPanels(entry.baseX, groundY - 46, false);

      this.tweens.killTweensOf(img);
      img.setY(origY + 18);
      img.setScale(img.scaleX, origScaleY * 0.25);
      this.tweens.add({
        targets: img,
        y: origY,
        scaleY: origScaleY,
        duration: 360,
        ease: 'Back.easeOut',
      });

      const flash = this.trackOrigPresentationObject(
        this.add
          .circle(entry.baseX, groundY - 34, 18, PALETTE_HEX.CYBER_CYAN, 0.8)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(4918)
      );
      this.tweens.add({
        targets: flash,
        scaleX: 2.1,
        scaleY: 2.1,
        alpha: 0,
        duration: 300,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          if (flash.active) flash.destroy();
        },
      });

      if (!labelShown) {
        labelShown = true;
        spawnDeployTag(entry.baseX, groundY - 76, '⚙ 偽裝解除・砲台展開！');
      }
    }

    // 若只有偽裝設施而未建砲台，仍在首座設施上方顯示偽裝警戒標籤
    if (!labelShown && this.surfaceFacilityVisuals.length > 0) {
      const first = this.surfaceFacilityVisuals[0]!;
      spawnDeployTag(first.baseX, groundY - 76, '⚙ 偽裝解除・警戒展開！');
    }
  }

  /**
   * 4. 怪獸破壞城市（純視覺）：建築搖晃＋碎片飛散＋塵煙＋hp<60%冒煙/<30%起火＋摧毀瓦礫倒塌
   */
  private playSurfaceStructureHitVisual(
    key: string,
    x: number,
    groundY: number,
    hpRatio: number,
    destroyed: boolean
  ): void {
    // 建築／砲台受擊搖晃
    const fac = this.surfaceFacilityVisuals.find((f) => f.key === key);
    if (fac && fac.img.active) {
      this.tweens.killTweensOf(fac.img);
      fac.img.setX(fac.baseX - 4);
      this.tweens.add({
        targets: fac.img,
        x: fac.baseX + 4,
        duration: 45,
        yoyo: true,
        repeat: 2,
        onComplete: () => {
          if (fac.img.active) fac.img.setX(fac.baseX);
        },
      });
    } else if (key.startsWith('turret-')) {
      const tId = Number(key.slice(7));
      const idx = this.facilitySystem.turrets.findIndex((t) => t.id === tId);
      const tEntry = idx >= 0 ? this.turretSprites[idx] : null;
      if (tEntry && tEntry.img.active) {
        this.tweens.killTweensOf(tEntry.img);
        tEntry.img.setX(tEntry.baseX - 4);
        this.tweens.add({
          targets: tEntry.img,
          x: tEntry.baseX + 4,
          duration: 45,
          yoyo: true,
          repeat: 2,
          onComplete: () => {
            if (tEntry.img.active) tEntry.img.setX(tEntry.baseX);
          },
        });
      }
    }

    // 碎片飛散（上限 24 塊）
    const debrisToSpawn = Math.min(destroyed ? 6 : 4, Math.max(0, 24 - this.activeCityDebrisCount));
    for (let i = 0; i < debrisToSpawn; i += 1) {
      this.activeCityDebrisCount += 1;
      const chunk = this.trackOrigPresentationObject(
        this.add
          .rectangle(
            x + (this.rng() - 0.5) * 28,
            groundY - 22 - this.rng() * 24,
            4 + Math.round(this.rng() * 4),
            4 + Math.round(this.rng() * 3),
            i % 2 === 0 ? PALETTE_HEX.STEEL_GRAY : PALETTE_HEX.ROCK_DARK,
            0.95
          )
          .setDepth(9524)
      );
      const dx = (this.rng() - 0.5) * 64;
      const peakY = chunk.y - 16 - this.rng() * 22;
      this.tweens.add({
        targets: chunk,
        x: chunk.x + dx,
        y: peakY,
        angle: (this.rng() - 0.5) * 320,
        duration: 210,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!chunk.active) {
            this.activeCityDebrisCount = Math.max(0, this.activeCityDebrisCount - 1);
            return;
          }
          this.tweens.add({
            targets: chunk,
            y: groundY + 2,
            alpha: 0,
            duration: 260,
            ease: 'Quad.easeIn',
            onComplete: () => {
              this.activeCityDebrisCount = Math.max(0, this.activeCityDebrisCount - 1);
              if (chunk.active) chunk.destroy();
            },
          });
        },
      });
    }

    // 塵煙（重用物件池，零額外配置）
    this.spawnHangarLaunchSteam(x, groundY, 2);

    if (!destroyed) {
      const existing = this.surfaceDamageVisuals.get(key);
      if (existing) {
        existing.hpRatio = hpRatio;
        existing.x = x;
        existing.y = groundY;
      } else {
        this.surfaceDamageVisuals.set(key, {
          hpRatio,
          x,
          y: groundY,
          smokeAccumMs: 0,
          fireAccumMs: 0,
        });
      }
    }
  }

  private playSurfaceStructureCollapseVisual(x: number, groundY: number): void {
    // 建築倒塌下沉剪影＋瓦礫堆＋焦痕（戰鬥結束清理）
    const collapseBlock = this.trackOrigPresentationObject(
      this.add
        .rectangle(x, groundY - 26, 54, 52, PALETTE_HEX.ROCK_DARK, 0.86)
        .setStrokeStyle(1.5, PALETTE_HEX.CRIMSON_RED, 0.7)
        .setDepth(4912)
    );
    this.tweens.add({
      targets: collapseBlock,
      y: groundY - 4,
      scaleY: 0.14,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (collapseBlock.active) collapseBlock.destroy();
      },
    });

    const rubble = this.add.graphics({ x, y: groundY }).setDepth(3520);
    // 焦痕底墊
    rubble.fillStyle(PALETTE_HEX.VOID_BLACK, 0.75);
    rubble.fillEllipse(0, 1, 66, 12);
    // 瓦礫堆
    rubble.fillStyle(PALETTE_HEX.ROCK_DARK, 0.96);
    rubble.fillTriangle(-28, 2, -10, -16, 8, 2);
    rubble.fillTriangle(-4, 2, 14, -12, 30, 2);
    rubble.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.9);
    rubble.fillRect(-16, -6, 12, 6);
    rubble.fillRect(6, -5, 10, 5);
    rubble.fillStyle(PALETTE_HEX.AMBER_ORANGE, 0.72);
    rubble.fillCircle(-4, -5, 3);
    rubble.fillCircle(10, -4, 2.5);
    this.surfaceRubbleOverlays.push(rubble);
  }

  private updateSurfaceCityDamageFx(delta: number): void {
    if (this.surfaceDamageVisuals.size === 0 || this.particleDensityScale <= 0) return;
    this.surfaceDamageVisuals.forEach((st) => {
      if (st.hpRatio >= 0.6) return;
      st.smokeAccumMs += delta;
      if (st.smokeAccumMs >= 420) {
        st.smokeAccumMs = 0;
        const puff = this.acquirePooledFx('fx-explosion-puff');
        if (puff) {
          puff
            .setPosition(st.x + (this.rng() - 0.5) * 24, st.y - 34)
            .setDepth(9518)
            .setScale(0.55)
            .setTint(0x3a3d4a)
            .setAlpha(0.65);
          this.tweens.add({
            targets: puff,
            y: puff.y - 26,
            scaleX: 1.1,
            scaleY: 1.1,
            alpha: 0,
            duration: 620,
            ease: 'Cubic.easeOut',
            onComplete: () => this.releasePooledFx(puff),
          });
        }
      }
      if (st.hpRatio < 0.3) {
        st.fireAccumMs += delta;
        if (st.fireAccumMs >= 260) {
          st.fireAccumMs = 0;
          const flame = this.acquirePooledFx('fx-spark');
          if (flame) {
            flame
              .setPosition(st.x + (this.rng() - 0.5) * 26, st.y - 22 - this.rng() * 14)
              .setDepth(9519)
              .setScale(1.1)
              .setTint(this.rng() < 0.5 ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.CRIMSON_RED)
              .setBlendMode(Phaser.BlendModes.ADD)
              .setAlpha(0.9);
            this.tweens.add({
              targets: flame,
              y: flame.y - 20,
              scaleX: 0.4,
              scaleY: 0.4,
              alpha: 0,
              duration: 340,
              ease: 'Cubic.easeOut',
              onComplete: () => this.releasePooledFx(flame),
            });
          }
        }
      }
    });
  }

  /**
   * 5. 人員逃跑細節：散落文件紙片粒子（上限 14）與房間警報燈紅閃（上限 4）
   */
  private spawnFleePaperParticles(x: number, y: number): void {
    const count = Math.min(3, Math.max(0, 14 - this.activeFleePaperCount));
    for (let i = 0; i < count; i += 1) {
      this.activeFleePaperCount += 1;
      const paper = this.trackOrigPresentationObject(
        this.add
          .rectangle(
            x + (this.rng() - 0.5) * 14,
            y - 8 - this.rng() * 10,
            5,
            6,
            i % 2 === 0 ? PALETTE_HEX.PURE_WHITE : 0xf2ebd9,
            0.95
          )
          .setStrokeStyle(0.5, PALETTE_HEX.STEEL_GRAY, 0.8)
          .setDepth(9205)
      );
      const driftX = (this.rng() - 0.5) * 34;
      this.tweens.add({
        targets: paper,
        x: paper.x + driftX,
        y: y + 12,
        angle: (this.rng() - 0.5) * 240,
        alpha: 0,
        duration: 680 + Math.round(this.rng() * 240),
        ease: 'Sine.easeInOut',
        onComplete: () => {
          this.activeFleePaperCount = Math.max(0, this.activeFleePaperCount - 1);
          if (paper.active) paper.destroy();
        },
      });
    }
  }

  private triggerRoomAlarmLamp(tx: number, ty: number): void {
    if (this.activeRoomAlarmCount >= 4) return;
    const room = this.roomSystem.getRoomAt(tx, ty);
    const pos = room
      ? crossTileToWorld(
          room.tx + (room.width - 1) * 0.5,
          room.ty,
          this.mapOriginX,
          this.mapOriginY
        )
      : crossTileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const lampY = pos.y - GAME_CONSTANTS.CROSS_TILE_HEIGHT * 0.5 + 8;
    this.activeRoomAlarmCount += 1;
    const glow = this.trackOrigPresentationObject(
      this.add
        .circle(pos.x, lampY, 12, PALETTE_HEX.CRIMSON_RED, 0.65)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(4680)
    );
    const bulb = this.trackOrigPresentationObject(
      this.add.circle(pos.x, lampY, 3.5, PALETTE_HEX.GOLD_BRIGHT, 0.95).setDepth(4681)
    );
    this.tweens.add({
      targets: [glow, bulb],
      alpha: 0.12,
      duration: 180,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        this.activeRoomAlarmCount = Math.max(0, this.activeRoomAlarmCount - 1);
        if (glow.active) glow.destroy();
        if (bulb.active) bulb.destroy();
      },
    });
  }

  /**
   * 6. 合體全屏演出強化：上下黑邊 letterbox＋逐部載具對接特寫條＋巨機剪影顯形再現真身
   */
  private showFusionLetterbox(): void {
    this.hideFusionLetterbox(true);
    const vw = this.scale.width;
    const vh = this.scale.height;
    const barH = Math.min(58, Math.max(40, Math.round(vh * 0.075)));

    this.fusionLetterboxTop = this.add
      .rectangle(0, -barH, vw, barH, PALETTE_HEX.VOID_BLACK, 0.96)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(9640);
    this.fusionLetterboxBottom = this.add
      .rectangle(0, vh, vw, barH, PALETTE_HEX.VOID_BLACK, 0.96)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(9640);

    this.tweens.add({
      targets: this.fusionLetterboxTop,
      y: 0,
      duration: 180,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: this.fusionLetterboxBottom,
      y: vh - barH,
      duration: 180,
      ease: 'Cubic.easeOut',
    });
  }

  private hideFusionLetterbox(immediate: boolean): void {
    const top = this.fusionLetterboxTop;
    const bot = this.fusionLetterboxBottom;
    this.fusionLetterboxTop = null;
    this.fusionLetterboxBottom = null;
    if (immediate) {
      if (top && top.active) {
        this.tweens.killTweensOf(top);
        top.destroy();
      }
      if (bot && bot.active) {
        this.tweens.killTweensOf(bot);
        bot.destroy();
      }
      return;
    }
    const vh = this.scale.height;
    if (top && top.active) {
      this.tweens.killTweensOf(top);
      this.tweens.add({
        targets: top,
        y: -(top.height || 54),
        duration: 240,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          if (top.active) top.destroy();
        },
      });
    }
    if (bot && bot.active) {
      this.tweens.killTweensOf(bot);
      this.tweens.add({
        targets: bot,
        y: vh,
        duration: 240,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          if (bot.active) bot.destroy();
        },
      });
    }
  }

  private flashFusionDockingBanner(vSpec: SentaiVehicleSpec, staggerIdx: number): void {
    const vw = this.scale.width;
    const y = 78 + staggerIdx * 34;
    const strip = this.trackOrigPresentationObject(
      this.add
        .container(vw * 0.5 - 120, y)
        .setScrollFactor(0)
        .setDepth(9648)
        .setAlpha(0)
    );
    const bg = this.add.graphics();
    const bw = 340;
    const bh = 28;
    bg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    bg.fillRect(-bw / 2, -bh / 2, bw, bh);
    bg.fillStyle(vSpec.color, 0.95);
    bg.fillRect(-bw / 2, -bh / 2, 8, bh);
    bg.lineStyle(1.5, vSpec.color, 0.95);
    bg.strokeRect(-bw / 2, -bh / 2, bw, bh);
    const lbl = this.add
      .text(
        0,
        0,
        `★ 0${vSpec.unitNumber}號機・${vSpec.vehicleName}【${vSpec.partLabel}】對接！`,
        {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
          stroke: PALETTE.VOID_BLACK,
          strokeThickness: 3,
        }
      )
      .setOrigin(0.5, 0.5)
      .setResolution(2);
    strip.add([bg, lbl]);

    this.tweens.add({
      targets: strip,
      x: vw * 0.5,
      alpha: 1,
      delay: staggerIdx * 90,
      duration: 120,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (!strip.active) return;
        this.tweens.add({
          targets: strip,
          x: vw * 0.5 + 110,
          alpha: 0,
          delay: 240,
          duration: 180,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            if (strip.active) strip.destroy();
          },
        });
      },
    });
  }

  private playFusionSilhouetteReveal(
    mechSpr: Phaser.GameObjects.Sprite | null,
    x: number,
    y: number
  ): void {
    // 背後耀眼白光背光環
    const halo = this.trackOrigPresentationObject(
      this.add
        .circle(x, y, 74, PALETTE_HEX.PURE_WHITE, 0.9)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(4945)
        .setScale(0.4)
    );
    this.tweens.add({
      targets: halo,
      scaleX: 1.55,
      scaleY: 1.55,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (halo.active) halo.destroy();
      },
    });

    if (mechSpr && mechSpr.active) {
      // 剪影顯形 → 純白閃現 → 還原真身
      mechSpr.setTintFill(PALETTE_HEX.VOID_BLACK);
      this.time.delayedCall(220, () => {
        if (!this.scene.isActive() || !mechSpr.active) return;
        mechSpr.setTintFill(PALETTE_HEX.PURE_WHITE);
        this.time.delayedCall(100, () => {
          if (!this.scene.isActive() || !mechSpr.active) return;
          mechSpr.clearTint();
        });
      });
    }
  }

  /**
   * 7. 尋問俘虜演出（純視覺）：
   * 房內俘虜坐姿剪影＋單燈光錐搖曳＋對白氣泡輪播情報台詞＋尋問進度條＋結算「情報入手」橫幅
   */
  private startInterrogationPresentation(
    targetRoom: RoomInstance | null,
    allowFallback: boolean
  ): boolean {
    const room =
      targetRoom ??
      this.roomSystem.rooms.find(
        (r) => r.type === 'interrogation' && r.status !== 'constructing'
      ) ??
      (allowFallback
        ? (this.roomSystem.rooms.find((r) => r.type === 'command') ?? this.roomSystem.rooms[0] ?? null)
        : null);

    let cx: number;
    let cy: number;
    let roomW: number;
    let roomH: number;
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const th = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    if (room) {
      roomW = room.width * tw;
      roomH = room.height * th;
      cx = this.mapOriginX + room.tx * tw + roomW * 0.5;
      cy = this.mapOriginY + GAME_CONSTANTS.SURFACE_STRIP_HEIGHT + room.ty * th + roomH * 0.5;
    } else if (allowFallback) {
      roomW = tw * 2;
      roomH = th;
      const centerPos = crossTileToWorld(
        Math.floor(this.mapSystem.width / 2),
        1,
        this.mapOriginX,
        this.mapOriginY
      );
      cx = centerPos.x;
      cy = centerPos.y;
    } else {
      return false;
    }

    this.clearInterrogationPresentation();

    const container = this.add.container(cx, cy).setDepth(4820);
    this.interrogationOverlay = container;

    // 1. 單燈光錐（掛喺天花，左右輕輕搖曳）
    const lampPivot = this.add.container(0, -roomH * 0.5 + 4);
    const cone = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    cone.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.24);
    cone.fillTriangle(0, 6, -42, roomH - 8, 42, roomH - 8);
    cone.fillStyle(PALETTE_HEX.PURE_WHITE, 0.35);
    cone.fillTriangle(0, 6, -18, roomH - 8, 18, roomH - 8);
    const fixture = this.add.graphics();
    fixture.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    fixture.fillRect(-1, 0, 2, 6);
    fixture.fillTriangle(-7, 10, 7, 10, 0, 5);
    fixture.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    fixture.fillCircle(0, 10, 3);
    lampPivot.add([cone, fixture]);
    lampPivot.setAngle(-8);
    this.tweens.add({
      targets: lampPivot,
      angle: 8,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 2. 俘虜坐姿剪影（椅子＋低頭坐姿剪影）
    const floorOffsetY = roomH * 0.5 - 6;
    const silhouette = this.add.graphics();
    // 椅子
    silhouette.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.95);
    silhouette.fillRect(-10, floorOffsetY - 14, 20, 3);
    silhouette.fillRect(-9, floorOffsetY - 12, 3, 12);
    silhouette.fillRect(6, floorOffsetY - 12, 3, 12);
    silhouette.fillRect(-10, floorOffsetY - 30, 3, 18);
    // 坐姿俘虜剪影
    silhouette.fillStyle(PALETTE_HEX.VOID_BLACK, 0.96);
    silhouette.fillCircle(1, floorOffsetY - 31, 6.5);
    silhouette.fillRoundedRect(-6, floorOffsetY - 24, 14, 14, 3);
    silhouette.fillRect(4, floorOffsetY - 12, 9, 4);
    silhouette.fillRect(10, floorOffsetY - 10, 3, 10);
    silhouette.lineStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.55);
    silhouette.strokeCircle(1, floorOffsetY - 31, 6.5);

    // 3. 尋問進度條
    const barW = Math.min(104, roomW - 20);
    const barY = floorOffsetY + 2;
    const barBg = this.add
      .rectangle(0, barY, barW, 7, PALETTE_HEX.VOID_BLACK, 0.9)
      .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9);
    const barFill = this.add
      .rectangle(-barW * 0.5 + 1, barY, barW - 2, 5, PALETTE_HEX.CYBER_CYAN, 1)
      .setOrigin(0, 0.5)
      .setScale(0.02, 1);
    this.tweens.add({
      targets: barFill,
      scaleX: 1,
      duration: 3900,
      ease: 'Linear',
    });

    // 4. 對白氣泡輪播繁中港式情報台詞
    const bubbleY = -roomH * 0.5 - 12;
    const bubbleText = this.add
      .text(0, bubbleY, '「我講！敵軍下一波會由東面嚟！」', {
        fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
        backgroundColor: 'rgba(13, 14, 21, 0.92)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setResolution(2);

    container.add([lampPivot, silhouette, barBg, barFill, bubbleText]);

    const lines = [
      '「我講！敵軍下一波會由東面嚟！」',
      '「佢哋裝甲接縫位最脆，打嗰度就得！」',
      '「放過我啦！敵基佈防圖我全部講晒！」',
    ];
    for (let li = 1; li < lines.length; li += 1) {
      const t = this.time.delayedCall(li * 1300, () => {
        if (bubbleText.active) {
          bubbleText.setText(lines[li]!);
        }
      });
      this.interrogationTimers.push(t);
    }

    // 5. 結算彈「情報入手」橫幅並清理尋問演出
    const finishTimer = this.time.delayedCall(3950, () => {
      if (!this.scene.isActive()) return;
      audioSystem.playSfx('treasure');
      const vw = this.scale.width;
      const intelBanner = this.trackOrigPresentationObject(
        this.add
          .container(vw * 0.5, 118)
          .setScrollFactor(0)
          .setDepth(9646)
          .setAlpha(0)
          .setScale(0.85)
      );
      const ibg = this.add.graphics();
      ibg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.92);
      ibg.fillRect(-165, -22, 330, 44);
      ibg.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.98);
      ibg.strokeRect(-165, -22, 330, 44);
      const itxt = this.add
        .text(0, 0, '★ 情報入手！敵軍動向已掌握 ★', {
          fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
          stroke: PALETTE.VOID_BLACK,
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0.5)
        .setResolution(2);
      intelBanner.add([ibg, itxt]);
      this.tweens.add({
        targets: intelBanner,
        alpha: 1,
        scaleX: 1,
        scaleY: 1,
        duration: 160,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!intelBanner.active) return;
          this.tweens.add({
            targets: intelBanner,
            alpha: 0,
            y: 96,
            delay: 1150,
            duration: 280,
            ease: 'Cubic.easeIn',
            onComplete: () => {
              if (intelBanner.active) intelBanner.destroy();
            },
          });
        },
      });
      this.clearInterrogationPresentation();
    });
    this.interrogationTimers.push(finishTimer);
    return true;
  }

  /**
   * ?qa=1 專用演出驗收入口（零玩法改動，正常玩家完全不掛載）
   */
  private triggerOrigPresentationForQa(kind: string): boolean {
    const tw = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const ox = this.mapOriginX;
    const groundY = this.getSurfaceGroundY();
    const centerTx = Math.floor(this.mapSystem.width / 2);
    const entranceX = ox + centerTx * tw;

    if (kind === 'launch') {
      const hangar = this.roomSystem.rooms.find((r) => r.type === 'hangar');
      const launchX = hangar ? ox + (hangar.tx + hangar.width / 2) * tw : entranceX;
      this.focusCameraSmooth(launchX, groundY - 36, 0.95, 'none', 0);
      this.playHangarLaunchPresentation(launchX, groundY, this.liveHeroMech?.sprite ?? null);
      this.spawnHangarLaunchSteam(launchX, groundY, 5);
      this.time.delayedCall(920, () => {
        if (this.scene.isActive()) this.spawnHangarLandingDustRing(launchX, groundY);
      });
      return true;
    }

    if (kind === 'disguise') {
      this.focusCameraSmooth(entranceX, groundY - 30, 0.95, 'none', 0);
      if (this.surfaceFacilityVisuals.length > 0 || this.turretSprites.some((t) => t !== null)) {
        this.playSurfaceDisguiseTransform(true);
        if (!this.liveBattleActive) {
          this.time.delayedCall(2200, () => {
            if (this.scene.isActive() && !this.liveBattleActive) {
              this.playSurfaceDisguiseTransform(false);
            }
          });
        }
      } else {
        // 無地上設施時亦於地表中央顯示純視覺示範屋頂開合＋展開標籤（唔改 facilitySystem）
        const demoX = entranceX + tw * 2;
        const leftP = this.trackOrigPresentationObject(
          this.add
            .rectangle(demoX - 14, groundY - 42, 26, 8, PALETTE_HEX.SLATE_BLUE, 0.96)
            .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.95)
            .setDepth(4915)
        );
        const rightP = this.trackOrigPresentationObject(
          this.add
            .rectangle(demoX + 14, groundY - 42, 26, 8, PALETTE_HEX.SLATE_BLUE, 0.96)
            .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.95)
            .setDepth(4915)
        );
        const tag = this.trackOrigPresentationObject(
          this.add
            .text(demoX, groundY - 68, '⚙ 偽裝解除・砲台展開！', {
              fontFamily: '"Microsoft JhengHei", "PingFang HK", "Noto Sans TC", sans-serif',
              fontSize: '11px',
              fontStyle: 'bold',
              color: PALETTE.GOLD_BRIGHT,
              backgroundColor: 'rgba(13, 14, 21, 0.9)',
              padding: { x: 5, y: 2 },
            })
            .setOrigin(0.5, 1)
            .setDepth(9575)
            .setResolution(2)
        );
        this.tweens.add({ targets: leftP, x: demoX - 36, duration: 300, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: rightP, x: demoX + 36, duration: 300, ease: 'Cubic.easeOut' });
        this.time.delayedCall(1500, () => {
          if (leftP.active) leftP.destroy();
          if (rightP.active) rightP.destroy();
          if (tag.active) tag.destroy();
        });
      }
      return true;
    }

    if (kind === 'cutin') {
      this.game.events.emit('special:closeup', {
        unitId: 'hero_h01',
        unitName: '蒼穹劍俠',
        specialName: '蒼穹烈焰斬',
        accentColor: PALETTE_HEX.GOLD_BRIGHT,
        durationMs: 1200,
      });
      return true;
    }

    if (kind === 'city') {
      const targetFac = this.surfaceFacilityVisuals[0];
      const cx = targetFac ? targetFac.baseX : entranceX - tw * 2;
      const key = targetFac ? targetFac.key : 'qa-city-demo';
      this.focusCameraSmooth(cx, groundY - 24, 1.0, 'none', 0);
      this.playSurfaceStructureHitVisual(key, cx, groundY, 0.25, false);
      this.spawnSurfaceExplosion(cx, groundY - 24, true);
      this.time.delayedCall(650, () => {
        if (!this.scene.isActive()) return;
        this.surfaceDamageVisuals.delete(key);
        this.playSurfaceStructureCollapseVisual(cx, groundY);
        this.time.delayedCall(2200, () => {
          if (this.scene.isActive() && !this.liveBattleActive) {
            this.clearSurfaceRubbleOverlays();
          }
        });
      });
      return true;
    }

    if (kind === 'flee') {
      const b1Center = crossTileToWorld(centerTx, 1, ox, this.mapOriginY);
      const civilian = this.ambientStaff.find((a) => a.behavior === 'flee' && a.sprite.visible);
      const soldier = this.ambientStaff.find((a) => a.behavior === 'engage' && a.sprite.visible);
      const fxX = civilian ? civilian.sprite.x : b1Center.x - 36;
      const fxY = civilian ? civilian.sprite.y : b1Center.y + 18;
      const sX = soldier ? soldier.sprite.x : b1Center.x + 36;
      const sY = soldier ? soldier.sprite.y : b1Center.y + 18;
      this.focusCameraSmooth((fxX + sX) * 0.5, fxY - 12, 1.08, 'none', 0);
      this.spawnStaffStatusIcon(fxX, fxY, 'flee');
      this.spawnStaffStatusIcon(sX, sY, 'engage');
      this.triggerRoomAlarmLamp(centerTx, 1);
      return true;
    }

    if (kind === 'fusion') {
      const spec = SENTAI_FUSION_CONFIG[this.faction];
      this.focusCameraSmooth(entranceX, groundY - 48, 0.92, 'none', 0);
      this.showFusionLetterbox();
      spec.vehicles.slice(0, 3).forEach((v, idx) => {
        this.flashFusionDockingBanner(v, idx);
      });
      this.time.delayedCall(650, () => {
        if (!this.scene.isActive()) return;
        this.playFusionSilhouetteReveal(this.liveHeroMech?.sprite ?? null, entranceX, groundY - 64);
        this.game.events.emit('combo:cutin', {
          title: `五機合體！${spec.mechName}`,
          subtitle: `${spec.teamName} // 必殺：${spec.finisherName}`,
          kind: 'sentai_fusion',
          colors: [spec.auraColors[0], spec.auraColors[2]],
        } satisfies ComboCutinPayload);
      });
      this.time.delayedCall(1550, () => {
        if (this.scene.isActive()) {
          this.hideFusionLetterbox(false);
        }
      });
      return true;
    }

    if (kind === 'interrogate') {
      const interRoom =
        this.roomSystem.rooms.find((r) => r.type === 'interrogation') ??
        this.roomSystem.rooms.find((r) => r.type === 'command') ??
        null;
      const focusPos = interRoom
        ? crossTileToWorld(
            interRoom.tx + Math.floor(interRoom.width / 2),
            interRoom.ty,
            ox,
            this.mapOriginY
          )
        : crossTileToWorld(centerTx, 1, ox, this.mapOriginY);
      this.focusCameraSmooth(focusPos.x, focusPos.y, 1.08, 'none', 0);
      return this.startInterrogationPresentation(interRoom, true);
    }

    return false;
  }
}
