import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import {
  DIFFICULTY_ORDER,
  DifficultyId,
  DynamicEventPromptPayload,
  findEventStoryByMessage,
  getDifficultyConfig,
} from '../data/events';
import type { SuddenEventModalPayload } from '../systems/eventSystem';
import type { FactionId } from '../data/goods';
import { GIANT_WEAPONS } from '../data/giantWeapons';
import {
  getMoraleEffect,
  getSurfaceUpgradeCost,
  MAX_SURFACE_FACILITY_LEVEL,
  PRICING_POLICIES,
  PricingMode,
} from '../data/management';
import {
  getHeroJoinStoryBeat,
  getMissionById,
  MISSIONS,
  ONBOARDING_STEPS,
  type OnboardingStepId,
} from '../data/missions';
import {
  BossPhaseBannerPayload,
  BossTelegraphPayload,
  CHAPTER_BOSS_PROFILES,
  formatBossWeaknesses,
  getChapterBossProfile,
  getMonsterBossProfile,
} from '../data/bossAI';
// 管理研究科技樹（techTree.ts：12 項，研究抽屜內）——與英雄天賦星盤並存
import {
  getTechNodeById as getManageTechNodeById,
  getTechNodeStatus as getManageTechNodeStatus,
  TECH_BRANCHES as MANAGE_TECH_BRANCHES,
  TECH_TREE_NODES as MANAGE_TECH_TREE_NODES,
} from '../data/techTree';
// 英雄天賦星盤（heroTechTree.ts：100 節點／10 分支）——與管理科技樹 techTree.ts（12 項）並存，勿混淆
import {
  computeAggregatedTechStats as computeAggregatedHeroTechStats,
  formatTechStatsBrief as formatHeroTechStatsBrief,
  getTechNodeState as getHeroTechNodeState,
  HERO_TECH_NODE_MAP,
  HERO_TECH_NODES,
  HeroTechTreeHudState,
  TECH_ELEMENT_ORDER as HERO_TECH_ELEMENT_ORDER,
  TECH_ELEMENTS as HERO_TECH_ELEMENTS,
  TechNodeDef as HeroTechNodeDef,
} from '../data/heroTechTree';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_DEFS,
  AchievementCategory,
  AchievementSaveState,
  createDefaultAchievementState,
  CUSTOM_HERO_COLORS,
  CUSTOM_HERO_ROLE_PRESETS,
  CUSTOM_HERO_SPECIALS,
  CustomHeroConfig,
  CustomHeroRoleId,
  CustomHeroSpecialId,
  EVIL_UNITS,
  getCustomHeroColor,
  getCustomHeroRole,
  getCustomHeroSpecial,
  GIANT_HERO_UNITS,
  GIANT_MECH_LOADOUTS,
  GIANT_MONSTER_UNITS,
  GiantMechLoadoutId,
  JUSTICE_UNITS,
  loadAchievementsFromStorage,
  loadCustomHeroFromStorage,
  R1_HERO_UNITS,
  R1_VILLAIN_UNITS,
  R2_HERO_UNITS,
  R2_VILLAIN_UNITS,
  SQUAD_COMBOS,
} from '../data/units';
import {
  getGiantActionAnimSpec,
  getGiantMonsterSheetFrame,
  getGiantMonsterVariantVisual,
  getGiantRobotSheetFrame,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  GIANT_MONSTERS_SHEET_KEY,
  GIANT_ROBOTS_SHEET_KEY,
  R1_HEROES_SHEET_KEY,
  R1_VILLAINS_SHEET_KEY,
} from '../graphics/rosterSprites';
import { audioSystem } from '../systems/audioSystem';
import { isScreenShakeEnabled, setScreenShakeEnabled } from '../systems/screenShake';
import {
  QUALITY_MODE_LABELS,
  QUALITY_MODE_ORDER,
  QUALITY_TIER_LABELS,
  qualitySystem,
  type QualityMode,
  type QualitySnapshot,
} from '../systems/qualitySystem';
import { RESEARCH_CATALOG } from '../systems/research';
import {
  deleteSaveSlot,
  isAutosaveEnabled,
  listSaveSlots,
  migrateLegacySaveIfNeeded,
  SAVE_SLOT_IDS,
  type SaveSlotId,
  setAutosaveEnabled,
  setPendingLoadSlot,
  setPendingSaveSlot,
} from '../systems/save';
import {
  getDailyChallengeForDate,
  type ReplayHudState,
} from '../systems/replayMode';
import type {
  BaseToolMode,
  DefenseSummaryHud,
  DeployPromptPayload,
  DeploySelection,
  GameSpeedMode,
  HudStatePayload,
  InvasionAlarmHudState,
  OnboardingHudState,
  ComboCutinPayload,
  RoomUpgradeModalPayload,
} from './BaseScene';
import type { GeologyType, StructureType } from '../systems/mapSystem';
import type { SurfaceFacilityId, TurretId } from '../data/rooms';
import { BOND_DEFINITIONS } from '../systems/bondSystem';
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_CATEGORY_ORDER,
  EquipmentCategory,
  formatEquipmentComparisonText,
  getEquipmentByCategory,
  getEquipmentById,
  getEquipmentPrereqName,
  getEquippedItem,
  isEquipmentPrereqMet,
} from '../data/equipment';
import {
  HIRING_ROLE_DEFS,
  HIRING_ROLE_ORDER,
  type HiringRoleId,
  MAX_HIRED_STAFF_CAP,
  STAFF_CAP_PER_ROOM,
} from '../systems/staffHiring';
import {
  SPY_FUNDING_CONFIGS,
  SPY_FUNDING_ORDER,
  SPY_MISSION_DEFS,
  SPY_MISSION_ORDER,
  type SpyFundingTier,
  type SpyHudSnapshot,
  type SpyMissionType,
} from '../systems/spySystem';
import {
  MAX_ONSEN_ENHANCE_LEVEL,
  RECRUIT_POOL_SIZE,
  RECRUIT_RARITIES,
  TRAINING_COURSE_ORDER,
  TRAINING_COURSES,
  type TrainingCourseId,
} from '../systems/lifeSystem';
import {
  BossIntroOverlay,
  type BossIntroPayload,
  ChapterTransitionOverlay,
  type DialogueShowPayload,
  PortraitDialogueOverlay,
} from '../ui/storyPresentation';
import { WeatherNewsOverlay } from '../ui/weatherNewsOverlay';

const GEOLOGY_LABELS: Record<GeologyType, string> = {
  soft: '軟土（可挖）',
  hard: '硬土（需特殊裝置）',
  rock: '岩石（不可挖）',
  bedrock: '剛石（邊界）',
  excavated: '已挖空地（可建造）',
};

const STRUCTURE_LABELS: Record<StructureType, string> = {
  none: '無',
  corridor: '通路',
  stairs: '樓梯',
  elevator: '普通電梯',
};

type RightTabId = 'build' | 'surface' | 'research' | 'giants' | 'strategy' | 'manage';
type BuildSubTabId = 'rooms' | 'defense';
type ResearchSubTabId = 'tree' | 'equipment' | 'legacy';
type ManageSubTabId = 'hiring' | 'overview' | 'bonds' | 'life';
type UiFontPreset = 'S' | 'M' | 'L';
type TopBarTier = 'wide' | 'medium' | 'narrow';
type SaveOverlayMode = 'save' | 'load';

interface SaveSlotRowUi {
  slotId: SaveSlotId;
  cardBg: Phaser.GameObjects.Rectangle;
  badgeRect: Phaser.GameObjects.Rectangle;
  badgeText: Phaser.GameObjects.Text;
  chapterText: Phaser.GameObjects.Text;
  detailText: Phaser.GameObjects.Text;
  timeText: Phaser.GameObjects.Text;
  saveBtn: Phaser.GameObjects.Rectangle;
  saveBtnText: Phaser.GameObjects.Text;
  loadBtn: Phaser.GameObjects.Rectangle;
  loadBtnText: Phaser.GameObjects.Text;
  delBtn: Phaser.GameObjects.Rectangle;
  delBtnText: Phaser.GameObjects.Text;
  hasData: boolean;
}

interface SpecialCloseupPayload {
  unitId?: string;
  unitName: string;
  specialName: string;
  accentColor?: number;
  durationMs?: number;
}

export type GraphicsQualityLevel = 'high' | 'medium' | 'low';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  particleQuality: GraphicsQualityLevel;
  effectsEnabled: boolean;
}

export interface ChapterTransitionPayload {
  missionId: number;
  chapterTitle: string;
  missionTitle: string;
  faction: FactionId;
  subtitle?: string;
  briefingText?: string;
}

export interface WaveWarningPayload {
  title: string;
  subtitle?: string;
  level: 'warning' | 'critical';
}

export interface StingerPayload {
  kind: 'victory' | 'defeat';
  title?: string;
  subtitle?: string;
}

const GAME_SETTINGS_STORAGE_KEY = 'secret_base_settings_v1';
const DEFAULT_GAME_SETTINGS: GameSettings = {
  masterVolume: 0.85,
  musicVolume: 0.7,
  sfxVolume: 0.85,
  particleQuality: 'high',
  effectsEnabled: true,
};

const UI_FONT_FAMILY =
  '"Noto Sans TC", "PingFang TC", "PingFang HK", "Microsoft JhengHei", "Heiti TC", "Noto Sans CJK TC", "Noto Serif CJK TC", sans-serif';
const UI_FONT_WEIGHT = '700';
const UI_FONT_STORAGE_KEY = 'secret_base_ui_font_preset';
const UI_FONT_LABEL: Record<UiFontPreset, string> = {
  S: '字:細',
  M: '字:中',
  L: '字:大',
};
const UI_FONT_LABEL_SHORT: Record<UiFontPreset, string> = {
  S: '細',
  M: '中',
  L: '大',
};
const UI_FONT_SCALE: Record<UiFontPreset, number> = {
  S: 0.92,
  M: 1.0,
  L: 1.18,
};
const UI_PANEL_SCALE: Record<UiFontPreset, number> = {
  S: 0.92,
  M: 1.0,
  L: 1.15,
};
const UI_OVERLAY_SCALE: Record<UiFontPreset, number> = {
  S: 0.92,
  M: 1.0,
  L: 1.12,
};

const TOP_BAR_H = 64;
const BOTTOM_DOCK_H = 54;
const DRAWER_W = 440;
const DRAWER_H = 780;
const DRAWER_VIEW_Y = 60;
const DRAWER_VIEW_H = 708;

const BASE_TOOLS: Array<{
  tool: BaseToolMode;
  label: string;
  shortLabel: string;
  touchLabel: string;
}> = [
  { tool: 'move', label: '[1]移', shortLabel: '1移', touchLabel: '移動' },
  { tool: 'dig', label: '[2]挖地', shortLabel: '2挖', touchLabel: '挖地' },
  { tool: 'corridor', label: '[3]通路', shortLabel: '3路', touchLabel: '通路' },
  { tool: 'stairs', label: '[4]樓梯', shortLabel: '4梯', touchLabel: '樓梯' },
  { tool: 'elevator', label: '[5]電梯', shortLabel: '5電', touchLabel: '電梯' },
  { tool: 'repair', label: '[R]修', shortLabel: 'R修', touchLabel: '修復' },
  { tool: 'demolish', label: '[X]拆', shortLabel: 'X拆', touchLabel: '拆除' },
  { tool: 'damage_test', label: '[T]傷', shortLabel: 'T傷', touchLabel: '測試' },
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

const ALL_TOOLS: ReadonlyArray<{ tool: BaseToolMode; label: string }> = [
  ...BASE_TOOLS,
  ...ALL_ROOM_TOOLS,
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
  private currentDifficulty: DifficultyId = 'normal';
  private fontBtnText!: Phaser.GameObjects.Text;

  private topBarBg!: Phaser.GameObjects.Rectangle;
  private topBarChrome!: Phaser.GameObjects.Graphics;
  private topBarLeftGroup!: Phaser.GameObjects.Container;
  private topBarLeftChrome!: Phaser.GameObjects.Graphics;
  private topLedGraphics!: Phaser.GameObjects.Graphics;
  private topBarRightGroup!: Phaser.GameObjects.Container;
  private topUtilGroup!: Phaser.GameObjects.Container;
  private topUtilBg!: Phaser.GameObjects.Graphics;
  private topUtilHitRect!: Phaser.GameObjects.Rectangle;
  private moreBtnContainer!: Phaser.GameObjects.Container;
  private moreBtnRect!: Phaser.GameObjects.Rectangle;
  private moreBtnText!: Phaser.GameObjects.Text;
  private topDrawerBtnRects = new Map<RightTabId, Phaser.GameObjects.Rectangle>();
  private topDrawerBtnTexts = new Map<RightTabId, Phaser.GameObjects.Text>();
  private topDrawerTabsMeta: Array<{ id: RightTabId; label: string; shortLabel: string }> = [
    { id: 'build', label: '建造', shortLabel: '建' },
    { id: 'surface', label: '地上', shortLabel: '地' },
    { id: 'research', label: '研產', shortLabel: '研' },
    { id: 'manage', label: '管理', shortLabel: '管' },
    { id: 'giants', label: '兵器', shortLabel: '兵' },
    { id: 'strategy', label: '戰略', shortLabel: '戰' },
  ];
  private topUtilBtns: Array<{
    id: 'replay' | 'heroTech' | 'customHero' | 'achievements' | 'photo' | 'font' | 'surface' | 'codex' | 'save' | 'load' | 'help' | 'settings' | 'sfx' | 'bgm';
    rect: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
    bevel: Phaser.GameObjects.Graphics;
    wideLabel: string;
    medLabel: string;
    narrowLabel: string;
    wideW: number;
    medW: number;
    narrowW: number;
  }> = [];
  private skipDayRect!: Phaser.GameObjects.Rectangle;
  private skipDayText!: Phaser.GameObjects.Text;
  private topBarTier: TopBarTier = 'wide';
  private topLcdW = 450;
  private topLedX = 512;
  private topSpeedEndX = 700;
  private lastTopLedColors: [number, number, number] = [
    PALETTE_HEX.EMERALD_GREEN,
    PALETTE_HEX.EMERALD_GREEN,
    PALETTE_HEX.CYBER_CYAN,
  ];
  private lastBottomLedColor: number = PALETTE_HEX.EMERALD_GREEN;
  private lastHudState: HudStatePayload | null = null;
  private bottomDockBg!: Phaser.GameObjects.Rectangle;
  private bottomDockChrome!: Phaser.GameObjects.Graphics;
  private bottomLedGraphics!: Phaser.GameObjects.Graphics;
  private bottomToolGroup!: Phaser.GameObjects.Container;
  private bottomLogWellX = 672;
  private lastLogMessage = '';
  private topBarHeight = TOP_BAR_H;
  private topRow1Height = TOP_BAR_H;
  private topLcdX = 56;
  private bottomDockHeight = BOTTOM_DOCK_H;
  private bottomLogWellY = 6;
  private bottomLogWellW = 200;
  private bottomLogWellH = BOTTOM_DOCK_H - 12;
  private compactMode = false;
  private narrowMode = false;
  private moreMenuOpen = false;

  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private cashflowText!: Phaser.GameObjects.Text;
  private tileInfoText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private portraitImg!: Phaser.GameObjects.Image;
  private enemyIntelPortrait!: Phaser.GameObjects.Image;
  private sfxBtnText!: Phaser.GameObjects.Text;
  private bgmBtnText!: Phaser.GameObjects.Text;
  private heroTechBtnRect!: Phaser.GameObjects.Rectangle;
  private heroTechBtnText!: Phaser.GameObjects.Text;

  private heroTechTreeOverlay!: Phaser.GameObjects.Container;
  private heroTechTreeCanvasContainer!: Phaser.GameObjects.Container;
  private heroTechTreeMaskGfx!: Phaser.GameObjects.Graphics;
  private heroTechTreeGraphGfx!: Phaser.GameObjects.Graphics;
  private heroTechTreeHeaderPointsText!: Phaser.GameObjects.Text;
  private weatherNewsOverlay!: WeatherNewsOverlay;
  private heroTechTreeViewToggleRect!: Phaser.GameObjects.Rectangle;
  private heroTechTreeViewToggleText!: Phaser.GameObjects.Text;
  private heroTechTreeResetBtnRect!: Phaser.GameObjects.Rectangle;
  private heroTechTreeZoomText!: Phaser.GameObjects.Text;
  private heroTechTreeNodeLabels = new Map<string, Phaser.GameObjects.Text>();
  private heroTechTreeTooltipTitle!: Phaser.GameObjects.Text;
  private heroTechTreeTooltipMeta!: Phaser.GameObjects.Text;
  private heroTechTreeTooltipPrereq!: Phaser.GameObjects.Text;
  private heroTechTreeTooltipDesc!: Phaser.GameObjects.Text;
  private heroTechTreeLearnBtnRect!: Phaser.GameObjects.Rectangle;
  private heroTechTreeLearnBtnText!: Phaser.GameObjects.Text;
  private heroTechTreeEnemyIntelText!: Phaser.GameObjects.Text;
  private heroTechTreeStatsSummaryText!: Phaser.GameObjects.Text;
  private heroTechTreeViewMode: 'player' | 'enemy' = 'player';
  private heroTechTreeSelectedNodeId: string = 'fire_root';
  private heroTechTreeZoom = 0.48;
  private heroTechTreePanX = 0;
  private heroTechTreePanY = 0;
  private heroTechTreeDragging = false;
  private heroTechTreeDragMoved = false;
  private heroTechTreeDragStartX = 0;
  private heroTechTreeDragStartY = 0;
  private heroTechTreePanStartX = 0;
  private heroTechTreePanStartY = 0;
  private lastHeroTechTreeState: HeroTechTreeHudState = {
    playerPoints: 0,
    playerTotalEarned: 0,
    playerAllocated: [],
    enemyPoints: 0,
    enemyAllocated: [],
    enemyMajorUnlocked: [],
  };

  private surfaceSummaryText!: Phaser.GameObjects.Text;
  private buildSubTab: BuildSubTabId = 'rooms';
  private buildSubRoomsBtn!: Phaser.GameObjects.Rectangle;
  private buildSubRoomsTxt!: Phaser.GameObjects.Text;
  private buildSubDefenseBtn!: Phaser.GameObjects.Rectangle;
  private buildSubDefenseTxt!: Phaser.GameObjects.Text;
  private buildRoomsContainer!: Phaser.GameObjects.Container;
  private buildDefenseContainer!: Phaser.GameObjects.Container;
  private trapSummaryText!: Phaser.GameObjects.Text;
  private trapEmptyText!: Phaser.GameObjects.Text;
  private trapPageText!: Phaser.GameObjects.Text;
  private trapPageIndex = 0;
  private rearmAllTrapsBtn!: Phaser.GameObjects.Rectangle;
  private rearmAllTrapsTxt!: Phaser.GameObjects.Text;
  private trapRowUis: Array<{
    container: Phaser.GameObjects.Container;
    infoText: Phaser.GameObjects.Text;
    rearmBtn: Phaser.GameObjects.Rectangle;
    rearmTxt: Phaser.GameObjects.Text;
    upgradeBtn: Phaser.GameObjects.Rectangle;
    upgradeTxt: Phaser.GameObjects.Text;
    trapId: number;
  }> = [];
  private patrolSummaryText!: Phaser.GameObjects.Text;
  private patrolRowUis: Array<{
    container: Phaser.GameObjects.Container;
    titleText: Phaser.GameObjects.Text;
    routeText: Phaser.GameObjects.Text;
    presetBtn: Phaser.GameObjects.Rectangle;
    presetTxt: Phaser.GameObjects.Text;
    floorBtns: Array<{
      floor: number;
      rect: Phaser.GameObjects.Rectangle;
      txt: Phaser.GameObjects.Text;
    }>;
    roomId: number;
  }> = [];

  private invasionAlarmBanner!: Phaser.GameObjects.Container;
  private invasionAlarmBg!: Phaser.GameObjects.Graphics;
  private invasionAlarmLedL!: Phaser.GameObjects.Arc;
  private invasionAlarmLedR!: Phaser.GameObjects.Arc;
  private invasionAlarmTitleText!: Phaser.GameObjects.Text;
  private invasionAlarmDetailText!: Phaser.GameObjects.Text;
  private invasionAlarmCamBtn!: Phaser.GameObjects.Rectangle;
  private invasionAlarmCamTxt!: Phaser.GameObjects.Text;
  private invasionAlarmDefendBtn!: Phaser.GameObjects.Rectangle;
  private invasionAlarmDefendTxt!: Phaser.GameObjects.Text;
  private invasionAlarmCommandState = false;

  private researchSummaryText!: Phaser.GameObjects.Text;
  private researchSubTab: ResearchSubTabId = 'tree';
  private researchSubTreeBtn!: Phaser.GameObjects.Rectangle;
  private researchSubTreeTxt!: Phaser.GameObjects.Text;
  private researchSubEquipBtn!: Phaser.GameObjects.Rectangle;
  private researchSubEquipTxt!: Phaser.GameObjects.Text;
  private researchSubLegacyBtn!: Phaser.GameObjects.Rectangle;
  private researchSubLegacyTxt!: Phaser.GameObjects.Text;
  private manageTechTreeContainer!: Phaser.GameObjects.Container;
  private equipmentContainer!: Phaser.GameObjects.Container;
  private legacyResearchContainer!: Phaser.GameObjects.Container;
  private activeEquipCategory: EquipmentCategory = 'hero';
  private selectedEquipmentId = 'eq_hero_overdrive';
  private equipCatBtnRects = new Map<EquipmentCategory, Phaser.GameObjects.Rectangle>();
  private equipCatBtnTexts = new Map<EquipmentCategory, Phaser.GameObjects.Text>();
  private equipCurrentText!: Phaser.GameObjects.Text;
  private equipUnequipBtnRect!: Phaser.GameObjects.Rectangle;
  private equipUnequipBtnText!: Phaser.GameObjects.Text;
  private equipCardSlots: Array<{
    rect: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
    itemId: string;
  }> = [];
  private equipDetailText!: Phaser.GameObjects.Text;
  private equipActionBtnRect!: Phaser.GameObjects.Rectangle;
  private equipActionBtnText!: Phaser.GameObjects.Text;
  private equipOverviewText!: Phaser.GameObjects.Text;
  private manageTechTreeLinesGraphics!: Phaser.GameObjects.Graphics;
  private manageTechNodeRects = new Map<string, Phaser.GameObjects.Rectangle>();
  private manageTechNodeTexts = new Map<string, Phaser.GameObjects.Text>();
  private selectedManageTechNodeId = 'tech_w1';
  private manageTechDetailText!: Phaser.GameObjects.Text;
  private manageTechUnlockBtnRect!: Phaser.GameObjects.Rectangle;
  private manageTechUnlockBtnText!: Phaser.GameObjects.Text;
  private manageTechBonusesText!: Phaser.GameObjects.Text;

  private manageSubTab: ManageSubTabId = 'hiring';
  private manageSubHiringBtn!: Phaser.GameObjects.Rectangle;
  private manageSubHiringTxt!: Phaser.GameObjects.Text;
  private manageSubOverviewBtn!: Phaser.GameObjects.Rectangle;
  private manageSubOverviewTxt!: Phaser.GameObjects.Text;
  private manageSubBondsBtn!: Phaser.GameObjects.Rectangle;
  private manageSubBondsTxt!: Phaser.GameObjects.Text;
  private manageHiringContainer!: Phaser.GameObjects.Container;
  private manageOverviewContainer!: Phaser.GameObjects.Container;
  private manageBondsContainer!: Phaser.GameObjects.Container;
  private bondsSummaryText!: Phaser.GameObjects.Text;
  private bondRows = new Map<
    string,
    {
      bg: Phaser.GameObjects.Rectangle;
      titleText: Phaser.GameObjects.Text;
      statusText: Phaser.GameObjects.Text;
      membersText: Phaser.GameObjects.Text;
      bonusText: Phaser.GameObjects.Text;
      progressText: Phaser.GameObjects.Text;
      barGfx: Phaser.GameObjects.Graphics;
    }
  >();
  private manageSubLifeBtn!: Phaser.GameObjects.Rectangle;
  private manageSubLifeTxt!: Phaser.GameObjects.Text;
  private manageLifeContainer!: Phaser.GameObjects.Container;
  private lifeSelectedUnitIdx = 0;
  private lifeSelectedUnitId: string | null = null;
  private lifeTrainingInfoText!: Phaser.GameObjects.Text;
  private lifeTrainingQueueText!: Phaser.GameObjects.Text;
  private lifeMascotInfoText!: Phaser.GameObjects.Text;
  private lifeMascotBtn!: Phaser.GameObjects.Rectangle;
  private lifeMascotBtnText!: Phaser.GameObjects.Text;
  private lifeRecruitHeaderText!: Phaser.GameObjects.Text;
  private lifeRecruitRows: Array<{
    titleText: Phaser.GameObjects.Text;
    summaryText: Phaser.GameObjects.Text;
    hireBtn: Phaser.GameObjects.Rectangle;
    hireBtnText: Phaser.GameObjects.Text;
    candidateId: string | null;
    canHire: boolean;
  }> = [];
  private lifeOnsenInfoText!: Phaser.GameObjects.Text;
  private lifeOnsenBtn!: Phaser.GameObjects.Rectangle;
  private lifeOnsenBtnText!: Phaser.GameObjects.Text;
  private hiringSummaryText!: Phaser.GameObjects.Text;
  private hiringShortageText!: Phaser.GameObjects.Text;
  private hiringRoleRows = new Map<
    HiringRoleId,
    {
      titleText: Phaser.GameObjects.Text;
      costText: Phaser.GameObjects.Text;
      purposeText: Phaser.GameObjects.Text;
      hireBtn: Phaser.GameObjects.Rectangle;
      hireBtnText: Phaser.GameObjects.Text;
      canHire: boolean;
    }
  >();

  private moraleSummaryText!: Phaser.GameObjects.Text;
  private moraleBreakdownText!: Phaser.GameObjects.Text;
  private moraleBarGraphics!: Phaser.GameObjects.Graphics;
  private economyMarketText!: Phaser.GameObjects.Text;
  private pricingBtnRects = new Map<PricingMode, Phaser.GameObjects.Rectangle>();
  private pricingBtnTexts = new Map<PricingMode, Phaser.GameObjects.Text>();
  private surfaceUpgradeTexts = new Map<SurfaceFacilityId, Phaser.GameObjects.Text>();
  private ledgerText!: Phaser.GameObjects.Text;

  private giantsSummaryText!: Phaser.GameObjects.Text;
  private strategySummaryText!: Phaser.GameObjects.Text;
  private comboTransformText!: Phaser.GameObjects.Text;
  private readinessViewMode: 'raid' | 'assault' = 'raid';
  private readinessHeaderText!: Phaser.GameObjects.Text;
  private readinessBarGfx!: Phaser.GameObjects.Graphics;
  private readinessModeRaidBtn!: Phaser.GameObjects.Rectangle;
  private readinessModeRaidTxt!: Phaser.GameObjects.Text;
  private readinessModeAssaultBtn!: Phaser.GameObjects.Rectangle;
  private readinessModeAssaultTxt!: Phaser.GameObjects.Text;
  private readinessChecklistText!: Phaser.GameObjects.Text;
  private readinessHintText!: Phaser.GameObjects.Text;
  private raidBtnRect!: Phaser.GameObjects.Rectangle;
  private raidBtnText!: Phaser.GameObjects.Text;
  private assaultBtnRect!: Phaser.GameObjects.Rectangle;
  private assaultBtnText!: Phaser.GameObjects.Text;
  private raidBtnReady = false;
  private assaultBtnReady = false;
  private spyEntryBtnRect!: Phaser.GameObjects.Rectangle;
  private spyEntryBtnText!: Phaser.GameObjects.Text;
  private evilOpsGroup!: Phaser.GameObjects.Container;

  // 間諜情報局獨立彈窗（批20）
  private spyOverlay!: Phaser.GameObjects.Container;
  private selectedSpyFunding: SpyFundingTier = 'standard';
  private spyStatusText!: Phaser.GameObjects.Text;
  private spyDefenseText!: Phaser.GameObjects.Text;
  private spyTrainBtnRect!: Phaser.GameObjects.Rectangle;
  private spyTrainBtnText!: Phaser.GameObjects.Text;
  private spyFundingBtns: Array<{
    tier: SpyFundingTier;
    rect: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
  }> = [];
  private spyMissionCards: Array<{
    missionType: SpyMissionType;
    rect: Phaser.GameObjects.Rectangle;
    titleText: Phaser.GameObjects.Text;
    oddsText: Phaser.GameObjects.Text;
    descText: Phaser.GameObjects.Text;
  }> = [];
  private spyIntelText!: Phaser.GameObjects.Text;
  private spyReportText!: Phaser.GameObjects.Text;

  private rightPanel!: Phaser.GameObjects.Container;
  private drawerViewportContainer!: Phaser.GameObjects.Container;
  private drawerMaskGfx!: Phaser.GameObjects.Graphics;
  private drawerScrollbarGfx!: Phaser.GameObjects.Graphics;
  private tabScrollOffsets = new Map<RightTabId, number>();
  private tabContainers = new Map<RightTabId, Phaser.GameObjects.Container>();
  private tabRects = new Map<RightTabId, Phaser.GameObjects.Rectangle>();
  private tabTexts = new Map<RightTabId, Phaser.GameObjects.Text>();

  private portraitDialogueOverlay!: PortraitDialogueOverlay;
  private chapterTransitionOverlay!: ChapterTransitionOverlay;
  private bossIntroOverlay!: BossIntroOverlay;
  private pendingCutsceneAfterIntro: DialogueShowPayload | null = null;
  private letterboxTop!: Phaser.GameObjects.Rectangle;
  private letterboxBottom!: Phaser.GameObjects.Rectangle;
  private specialBanner!: Phaser.GameObjects.Container;
  private specialBannerBg!: Phaser.GameObjects.Graphics;
  private specialSpeedLines!: Phaser.GameObjects.Graphics;
  private specialPortraitImg!: Phaser.GameObjects.Image;
  private specialSilhouetteGfx!: Phaser.GameObjects.Graphics;
  private specialNamePlateText!: Phaser.GameObjects.Text;
  private specialUnitText!: Phaser.GameObjects.Text;
  private specialMoveText!: Phaser.GameObjects.Text;
  private specialHideTimer: Phaser.Time.TimerEvent | null = null;
  private specialActive = false;
  private currentMissionId = 1;
  private currentClearMissionId = 1;
  private storyInitializedMissionId = 0;
  private lastSeenStoryMessage = '';
  private lastDefeatedMidBosses = 0;
  private lastActiveMidBossLabel = '';
  private lastGiantAliveCount = 0;
  private clearStoryPlayedMissionId: number | null = null;
  private shownStoryBeatIds = new Set<string>();
  private tutorialOverlay!: Phaser.GameObjects.Container;
  private codexOverlay!: Phaser.GameObjects.Container;
  private settingsOverlay!: Phaser.GameObjects.Container;
  private settingsQualityRects = new Map<QualityMode, Phaser.GameObjects.Rectangle>();
  private settingsQualityTexts = new Map<QualityMode, Phaser.GameObjects.Text>();
  private settingsStatusText!: Phaser.GameObjects.Text;
  private settingsBgmRect!: Phaser.GameObjects.Rectangle;
  private settingsBgmText!: Phaser.GameObjects.Text;
  private settingsFontRect!: Phaser.GameObjects.Rectangle;
  private settingsFontText!: Phaser.GameObjects.Text;
  private settingsAutosaveRect!: Phaser.GameObjects.Rectangle;
  private settingsAutosaveText!: Phaser.GameObjects.Text;
  private qualityUnsubscribe: (() => void) | null = null;
  private lastSettingsFpsRefreshMs = 0;
  private saveOverlay!: Phaser.GameObjects.Container;
  private saveOverlayMode: SaveOverlayMode = 'save';
  private saveOverlayModeSaveBtn!: Phaser.GameObjects.Rectangle;
  private saveOverlayModeSaveTxt!: Phaser.GameObjects.Text;
  private saveOverlayModeLoadBtn!: Phaser.GameObjects.Rectangle;
  private saveOverlayModeLoadTxt!: Phaser.GameObjects.Text;
  private autosaveToggleBtn!: Phaser.GameObjects.Rectangle;
  private autosaveToggleTxt!: Phaser.GameObjects.Text;
  private saveOverlayHintText!: Phaser.GameObjects.Text;
  private saveSlotRows: SaveSlotRowUi[] = [];
  private autosaveEnabled = true;
  private autosaveInitialized = false;
  private lastAutosaveMissionId = 1;
  private lastAutosaveDay = 1;
  private lastAutosaveWaves = 0;
  private lastAutosaveClearMissionId: number | null = null;
  private lastAutosaveGameHours = 0;
  private autosavePending = false;
  private suppressNextAutosave = false;
  private autosaveIntervalTimer: Phaser.Time.TimerEvent | null = null;
  private bankruptOverlay!: Phaser.GameObjects.Container;
  private bankruptHeadingText!: Phaser.GameObjects.Text;
  private bankruptReasonText!: Phaser.GameObjects.Text;
  private bankruptStatsText!: Phaser.GameObjects.Text;
  private eventPromptQueue: DynamicEventPromptPayload[] = [];
  private clearOverlay!: Phaser.GameObjects.Container;
  private clearDetailText!: Phaser.GameObjects.Text;
  private nextMissionBtn!: Phaser.GameObjects.Rectangle;
  private nextMissionBtnText!: Phaser.GameObjects.Text;
  private replayEndingBtn!: Phaser.GameObjects.Rectangle;
  private replayEndingBtnText!: Phaser.GameObjects.Text;
  private clearEndlessBtn!: Phaser.GameObjects.Rectangle;
  private clearEndlessBtnText!: Phaser.GameObjects.Text;

  // 重玩與模式中心（地圖種子／每日挑戰／無盡模式）
  private replayOverlay!: Phaser.GameObjects.Container;
  private replayActiveTab: 'seed' | 'daily' | 'endless' = 'seed';
  private replayTabRects = new Map<'seed' | 'daily' | 'endless', Phaser.GameObjects.Rectangle>();
  private replayTabTexts = new Map<'seed' | 'daily' | 'endless', Phaser.GameObjects.Text>();
  private replayTabContainers = new Map<'seed' | 'daily' | 'endless', Phaser.GameObjects.Container>();
  private replaySeedCurrentText!: Phaser.GameObjects.Text;
  private replaySeedFeedbackText!: Phaser.GameObjects.Text;
  private replaySeedInputEl: HTMLInputElement | null = null;
  private replaySeedDraft = '';
  private replayDailyHeaderText!: Phaser.GameObjects.Text;
  private replayDailyBriefingText!: Phaser.GameObjects.Text;
  private replayDailyModifiersText!: Phaser.GameObjects.Text;
  private replayDailyStatusText!: Phaser.GameObjects.Text;
  private replayEndlessStatusText!: Phaser.GameObjects.Text;
  private replayEndlessLeaderboardText!: Phaser.GameObjects.Text;
  private replayEndlessFinishBtn!: Phaser.GameObjects.Rectangle;
  private replayEndlessFinishText!: Phaser.GameObjects.Text;
  private latestReplayState: ReplayHudState | null = null;
  private eventOverlay!: Phaser.GameObjects.Container;
  private suddenEventOverlay!: Phaser.GameObjects.Container;
  private suddenEventCardChrome!: Phaser.GameObjects.Graphics;
  private suddenEventPortrait!: Phaser.GameObjects.Image;
  private suddenEventHeaderText!: Phaser.GameObjects.Text;
  private suddenEventBadgeText!: Phaser.GameObjects.Text;
  private suddenEventTitleText!: Phaser.GameObjects.Text;
  private suddenEventDescText!: Phaser.GameObjects.Text;
  private suddenEventActionContainer!: Phaser.GameObjects.Container;
  private eventCardChrome!: Phaser.GameObjects.Graphics;
  private eventPortrait!: Phaser.GameObjects.Image;
  private eventHeaderText!: Phaser.GameObjects.Text;
  private eventTitleText!: Phaser.GameObjects.Text;
  private eventDescText!: Phaser.GameObjects.Text;
  private eventChoiceContainer!: Phaser.GameObjects.Container;
  private activeEventPrompt: DynamicEventPromptPayload | null = null;

  // 自訂英雄（Custom Hero）
  private customHeroOverlay!: Phaser.GameObjects.Container;
  private customHeroInputEl: HTMLInputElement | null = null;
  private customHeroDraft: CustomHeroConfig = {
    name: '蒼穹原創俠',
    colorId: CUSTOM_HERO_COLORS[0]!.id,
    specialId: 'beam_aoe',
    roleId: 'atk',
  };
  private currentCustomHero: CustomHeroConfig | null = null;
  private customHeroPreviewSprite!: Phaser.GameObjects.Sprite;
  private customHeroPreviewName!: Phaser.GameObjects.Text;
  private customHeroPreviewStats!: Phaser.GameObjects.Text;
  private customHeroColorRects = new Map<string, Phaser.GameObjects.Rectangle>();
  private customHeroSpecialRects = new Map<CustomHeroSpecialId, Phaser.GameObjects.Rectangle>();
  private customHeroSpecialTexts = new Map<CustomHeroSpecialId, Phaser.GameObjects.Text>();
  private customHeroRoleRects = new Map<CustomHeroRoleId, Phaser.GameObjects.Rectangle>();
  private customHeroRoleTexts = new Map<CustomHeroRoleId, Phaser.GameObjects.Text>();
  private codexCustomHeroPage!: Phaser.GameObjects.Container;
  private codexCustomHeroContent!: Phaser.GameObjects.Container;

  // 成就系統（Achievements）
  private achievementsOverlay!: Phaser.GameObjects.Container;
  private achievementsHeaderText!: Phaser.GameObjects.Text;
  private achievementsFilterContainer!: Phaser.GameObjects.Container;
  private achievementsListContainer!: Phaser.GameObjects.Container;
  private achievementsPageContainer!: Phaser.GameObjects.Container;
  private achievementCategoryFilter: 'all' | AchievementCategory = 'all';
  private achievementPage = 0;
  private currentAchievements: AchievementSaveState = createDefaultAchievementState();
  private achievementToast!: Phaser.GameObjects.Container;
  private achievementToastTitle!: Phaser.GameObjects.Text;
  private achievementToastDesc!: Phaser.GameObjects.Text;
  private topBannerQueue: Array<
    | { kind: 'waveWarning'; payload: WaveWarningPayload }
    | { kind: 'achievement'; title: string; description: string }
  > = [];
  private activeTopBanner: 'waveWarning' | 'achievement' | null = null;

  // 手機橫屏建議提示與抽屜觸控捲動
  private landscapePromptOverlay!: Phaser.GameObjects.Container;
  private portraitPromptDismissed = false;
  private drawerTouchScrollPointerId: number | null = null;
  private drawerTouchScrollStartY = 0;
  private drawerTouchScrollLastY = 0;
  private drawerTouchScrollMoved = false;

  // 拍照模式（Photo Mode）
  private photoModeBar!: Phaser.GameObjects.Container;
  private photoPanoramaBtnRect!: Phaser.GameObjects.Rectangle;
  private photoPanoramaBtnText!: Phaser.GameObjects.Text;
  private photoTooltip!: Phaser.GameObjects.Container;
  private photoModeActive = false;
  private savedHudVisibility = new Map<Phaser.GameObjects.GameObject, boolean>();

  private toolRects = new Map<BaseToolMode, Phaser.GameObjects.Rectangle>();
  private toolTexts = new Map<BaseToolMode, Phaser.GameObjects.Text>();
  private speedRects = new Map<GameSpeedMode, Phaser.GameObjects.Rectangle>();
  private speedTexts = new Map<GameSpeedMode, Phaser.GameObjects.Text>();
  private difficultyButtons: Array<{
    id: DifficultyId;
    rect: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
  }> = [];

  private firstResearchBtnRect: Phaser.GameObjects.Rectangle | null = null;
  private waveBtnRect!: Phaser.GameObjects.Rectangle;

  private onboardingPanel!: Phaser.GameObjects.Container;
  private onboardingHeaderText!: Phaser.GameObjects.Text;
  private onboardingPromptText!: Phaser.GameObjects.Text;
  private onboardingRowTexts = new Map<OnboardingStepId, Phaser.GameObjects.Text>();
  private onboardingHighlightGraphics!: Phaser.GameObjects.Graphics;
  private latestOnboardingState: OnboardingHudState | null = null;
  private onboardingWasActive = false;
  private onboardingCompleteHideTimer: Phaser.Time.TimerEvent | null = null;

  private combatComboBar!: Phaser.GameObjects.Container;
  private sentaiBtnRect!: Phaser.GameObjects.Rectangle;
  private sentaiBtnText!: Phaser.GameObjects.Text;
  private pairComboBtnRect!: Phaser.GameObjects.Rectangle;
  private pairComboBtnText!: Phaser.GameObjects.Text;
  private activeReadyPairId: string | undefined = undefined;
  private combatLoadoutRects = new Map<GiantMechLoadoutId, Phaser.GameObjects.Rectangle>();
  private combatLoadoutTexts = new Map<GiantMechLoadoutId, Phaser.GameObjects.Text>();
  private drawerLoadoutRects = new Map<GiantMechLoadoutId, Phaser.GameObjects.Rectangle>();
  private drawerLoadoutTexts = new Map<GiantMechLoadoutId, Phaser.GameObjects.Text>();
  private drawerLoadoutStatusText!: Phaser.GameObjects.Text;

  private comboCutinOverlay!: Phaser.GameObjects.Container;
  private comboCutinBg!: Phaser.GameObjects.Graphics;
  private comboCutinSpeedLines!: Phaser.GameObjects.Graphics;
  private comboCutinSilhouetteLeft!: Phaser.GameObjects.Graphics;
  private comboCutinSilhouetteRight!: Phaser.GameObjects.Graphics;
  private comboCutinLeftPortrait!: Phaser.GameObjects.Image;
  private comboCutinRightPortrait!: Phaser.GameObjects.Image;
  private comboCutinTitle!: Phaser.GameObjects.Text;
  private comboCutinSub!: Phaser.GameObjects.Text;
  private comboCutinTimer: Phaser.Time.TimerEvent | null = null;

  /** 批28：敵人攻防態勢 HUD 徽章 */
  private enemyStanceBadge!: Phaser.GameObjects.Container;
  private enemyStanceBg!: Phaser.GameObjects.Rectangle;
  private enemyStanceText!: Phaser.GameObjects.Text;

  /** 批28：在場英雄頭像＋技能冷卻遮罩／秒數列＋雙英雄連攜按鈕 */
  private heroSkillStrip!: Phaser.GameObjects.Container;
  private heroSkillSlots: Array<{
    container: Phaser.GameObjects.Container;
    bg: Phaser.GameObjects.Rectangle;
    portrait: Phaser.GameObjects.Image;
    cooldownMask: Phaser.GameObjects.Rectangle;
    cooldownText: Phaser.GameObjects.Text;
    nameText: Phaser.GameObjects.Text;
    hpBarFill: Phaser.GameObjects.Rectangle;
    heroId: string;
  }> = [];
  private dualComboCardRect!: Phaser.GameObjects.Rectangle;
  private dualComboCardText!: Phaser.GameObjects.Text;

  /** 批28：地下設施 3 級升級樹彈窗 */
  private roomUpgradeOverlay!: Phaser.GameObjects.Container;
  private roomUpgradeTitleText!: Phaser.GameObjects.Text;
  private roomUpgradeLevelText!: Phaser.GameObjects.Text;
  private roomUpgradeCompareText!: Phaser.GameObjects.Text;
  private roomUpgradeReqText!: Phaser.GameObjects.Text;
  private roomUpgradeBtnRect!: Phaser.GameObjects.Rectangle;
  private roomUpgradeBtnText!: Phaser.GameObjects.Text;
  private activeRoomUpgradePayload: RoomUpgradeModalPayload | null = null;

  /** HUD 節流與髒檢查快取（避免每幀重繪 HiDPI Canvas2D 文字與 Graphics） */
  private lastHudPayload: HudStatePayload | null = null;
  private portraitInitialized = false;
  private lastPowerLed = -1;
  private lastEconLed = -1;
  private lastSpeedLed = -1;
  private lastBottomLed = -1;
  private lastSpeedMode: GameSpeedMode | null = null;
  private lastActiveTool: BaseToolMode | null = null;
  private onboardingHighlightDrawn = false;

  // 設定選單與持久化設定（主音量／音樂／音效／畫質／特效開關）
  private gameSettings: GameSettings = { ...DEFAULT_GAME_SETTINGS };
  private settingsSliderFills: Record<'master' | 'music' | 'sfx', Phaser.GameObjects.Rectangle | null> = {
    master: null,
    music: null,
    sfx: null,
  };
  private settingsSliderThumbs: Record<'master' | 'music' | 'sfx', Phaser.GameObjects.Rectangle | null> = {
    master: null,
    music: null,
    sfx: null,
  };
  private settingsSliderTexts: Record<'master' | 'music' | 'sfx', Phaser.GameObjects.Text | null> = {
    master: null,
    music: null,
    sfx: null,
  };
  private settingsMuteBtnRect!: Phaser.GameObjects.Rectangle;
  private settingsMuteBtnText!: Phaser.GameObjects.Text;
  private settingsQualityBtns = new Map<
    GraphicsQualityLevel,
    { rect: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.Text }
  >();
  private settingsEffectsBtnRect!: Phaser.GameObjects.Rectangle;
  private settingsEffectsBtnText!: Phaser.GameObjects.Text;
  private settingsShakeBtnRect!: Phaser.GameObjects.Rectangle;
  private settingsShakeBtnText!: Phaser.GameObjects.Text;

  // 出戰編成選擇面板（敵襲觸發時先勾選出戰單位）
  private deployOverlay!: Phaser.GameObjects.Container;
  private deployHeaderSubText!: Phaser.GameObjects.Text;
  private deploySummaryText!: Phaser.GameObjects.Text;
  private deployContentContainer!: Phaser.GameObjects.Container;
  private deployConfirmBtnRect!: Phaser.GameObjects.Rectangle;
  private deployConfirmBtnText!: Phaser.GameObjects.Text;
  private activeDeployPrompt: DeployPromptPayload | null = null;
  private deploySelectedGiants = new Set<string>();
  private deploySelectedHeroes = new Set<string>();
  private deployIncludeSentai = false;
  private deployIncludeSupportJet = false;

  // 過場演出：敵襲警示橫幅／勝利敗北 Stinger（章節過場與 Boss 登場由 storyPresentation 統一管理）
  private waveWarningContainer!: Phaser.GameObjects.Container;
  private waveWarningBg!: Phaser.GameObjects.Graphics;
  private waveWarningHeader!: Phaser.GameObjects.Text;
  private waveWarningTitle!: Phaser.GameObjects.Text;
  private waveWarningTimer: Phaser.Time.TimerEvent | null = null;
  private waveWarningActiveLevel: 'warning' | 'critical' | null = null;

  private stingerContainer!: Phaser.GameObjects.Container;
  private stingerFlash!: Phaser.GameObjects.Rectangle;
  private stingerBanner!: Phaser.GameObjects.Container;
  private stingerBg!: Phaser.GameObjects.Graphics;
  private stingerTitle!: Phaser.GameObjects.Text;
  private stingerSubtitle!: Phaser.GameObjects.Text;
  private stingerTimer: Phaser.Time.TimerEvent | null = null;
  private lastStingerClearMissionId: number | null = null;
  private lastStingerBankrupt = false;

  constructor() {
    super({ key: 'UIScene' });
  }

  public create(): void {
    this.registry.set('pointerOverUI', false);
    this.registry.set('uiTouchPointerId', -1);
    const clearUiTouch = (pointer: Phaser.Input.Pointer): void => {
      if (this.registry.get('uiTouchPointerId') === pointer.id) {
        this.registry.set('uiTouchPointerId', -1);
      }
    };
    this.input.on('pointerup', clearUiTouch);
    this.input.on('pointerupoutside', clearUiTouch);
    try {
      const saved = window.localStorage.getItem(UI_FONT_STORAGE_KEY);
      if (saved === 'S' || saved === 'M' || saved === 'L') {
        this.fontPreset = saved;
      }
    } catch {
      // ignore storage errors
    }

    this.autosaveEnabled = isAutosaveEnabled();
    migrateLegacySaveIfNeeded();
    this.gameSettings = this.loadSettingsFromStorage();
    this.applyGameSettingsLive(false);
    this.currentCustomHero = loadCustomHeroFromStorage();
    this.currentAchievements = loadAchievementsFromStorage();
    if (this.currentCustomHero) {
      this.customHeroDraft = { ...this.currentCustomHero };
    }

    this.createTopStatusBar();
    this.createRightTabbedPanel();
    this.createBottomToolAndLogDock();
    this.weatherNewsOverlay = new WeatherNewsOverlay(this);
    this.createOnboardingChecklistHud();
    this.createInvasionAlarmBanner();
    this.createCombatComboBar();
    this.createEnemyStanceBadge();
    this.createHeroSkillStrip();
    this.createRoomUpgradeOverlay();
    this.createComboCutinOverlay();
    this.createCutsceneBanner();
    this.createSpecialCloseupOverlay();
    this.createTutorialOverlay();
    this.createCodexOverlay();
    this.createSettingsOverlay();
    this.createSaveOverlay();
    this.createCustomHeroOverlay();
    this.createAchievementsOverlay();
    this.createAchievementToast();
    this.createLandscapePromptOverlay();
    this.createPhotoModeBar();
    this.createHeroTechTreeOverlay();
    this.createReplayOverlay();
    this.createBankruptOverlay();
    this.createMissionClearOverlay();
    this.createEventChoiceOverlay();
    this.createSuddenEventOverlay();
    this.createSpyOverlay();
    this.createDeployOverlay();
    this.createWaveWarningBanner();
    this.createStingerOverlay();
    this.createChapterTransitionOverlay();
    this.bossIntroOverlay = new BossIntroOverlay(this, 10075);

    this.onboardingHighlightGraphics = this.add.graphics().setDepth(9860);

    // 定期自動存檔計時器（每 90 秒於遊戲進行中自動備份至自動存檔槽）
    this.autosaveIntervalTimer = this.time.addEvent({
      delay: 90000,
      loop: true,
      callback: () => {
        const st = this.lastHudState;
        if (
          !this.autosaveEnabled ||
          this.autosavePending ||
          !st ||
          st.bankrupt ||
          st.speedMode === 'PAUSED'
        ) {
          return;
        }
        if (st.gameHours > this.lastAutosaveGameHours + 0.5) {
          this.triggerAutosave(st);
        }
      },
    });

    // 默認收合右側抽屜，將 90%+ 畫面還返畀秘密基地
    this.drawerOpen = false;
    this.rightPanel.setVisible(false);
    this.moreMenuOpen = false;

    // 關閉 UI 鏡頭像素取整並統一為全部 UI 文字啟用高解像 LINEAR 濾鏡，避免中文筆劃鋸齒／壓扁
    this.cameras.main.setRoundPixels(false);
    this.applyCrispFontPreset();
    this.layoutResponsiveElements();

    const onHudUpdate = (payload: HudStatePayload): void => {
      this.renderState(payload);
    };
    const onCutsceneShow = (payload: DialogueShowPayload): void => {
      this.enqueueCutsceneBanner(payload);
    };
    const onAchievementUnlocked = (payload: {
      id: string;
      title: string;
      description: string;
    }): void => {
      this.enqueueAchievementToast(payload.title, payload.description);
    };
    const onPhotoState = (payload: { active: boolean; panorama: boolean }): void => {
      this.applyPhotoModeState(payload.active, payload.panorama);
    };
    const onPhotoCaptureRequest = (): void => {
      this.triggerPhotoCapture();
    };

    const onSpecialCloseup = (payload: SpecialCloseupPayload): void => {
      this.showSpecialCloseup(payload);
    };
    const onSpecialCloseupEnd = (): void => {
      this.hideSpecialCloseup();
    };
    this.game.events.on('special:closeup', onSpecialCloseup);
    this.game.events.on('special:closeupEnd', onSpecialCloseupEnd);
    const onEventPrompt = (payload: DynamicEventPromptPayload): void => {
      this.enqueueEventChoiceModal(payload);
    };
    this.game.events.on('event:prompt', onEventPrompt);
    const onSuddenEventShow = (payload: SuddenEventModalPayload): void => {
      this.openSuddenEventModal(payload);
    };
    const onSuddenEventHide = (): void => {
      this.closeSuddenEventModal();
    };
    const onUiOpenTab = (tab: RightTabId): void => {
      this.drawerOpen = true;
      this.switchRightTab(tab);
      this.layoutResponsiveElements();
    };
    this.game.events.on('suddenEvent:show', onSuddenEventShow);
    this.game.events.on('suddenEvent:hide', onSuddenEventHide);
    this.game.events.on('suddenEvent:clear', onSuddenEventHide);
    this.game.events.on('ui:openTab', onUiOpenTab);
    const onDeployPrompt = (payload: DeployPromptPayload): void => {
      this.openDeployOverlay(payload);
    };
    const onDeployConfirmedExternal = (): void => {
      if (this.deployOverlay?.visible) {
        this.activeDeployPrompt = null;
        this.deployOverlay.setVisible(false);
        this.registry.set('pointerOverUI', false);
        this.flushPendingCutsceneAfterIntro();
      }
    };
    this.game.events.on('deploy:prompt', onDeployPrompt);
    this.game.events.on('deploy:confirm', onDeployConfirmedExternal);
    const onComboCutin = (payload: ComboCutinPayload): void => {
      this.showComboCutin(payload);
    };
    this.game.events.on('combo:cutin', onComboCutin);
    const onRoomInspect = (payload: RoomUpgradeModalPayload): void => {
      this.openRoomUpgradeOverlay(payload);
    };
    this.game.events.on('room:inspect', onRoomInspect);

    const onChapterTransition = (payload: ChapterTransitionPayload): void => {
      this.playChapterTransition(payload);
    };
    const onWaveWarning = (payload: WaveWarningPayload): void => {
      this.playWaveWarningBanner(payload);
    };
    const onStinger = (payload: StingerPayload): void => {
      this.playStingerSequence(payload);
    };
    const onBossPhaseChange = (payload: BossPhaseBannerPayload): void => {
      this.playWaveWarningBanner({
        title: `🔥 ${payload.bossName} — ${payload.phaseTitle}`,
        subtitle: `弱點：${payload.weaknessSummary}（速度與火力強化！）`,
        level: 'critical',
      });
    };
    const onBossTelegraph = (payload: BossTelegraphPayload): void => {
      this.playWaveWarningBanner({
        title: `⚠ ${payload.bossName} 蓄力：【${payload.skillName}】`,
        subtitle: '弱點連擊／[C]合體／[Y]組合技可立即破招！',
        level: payload.phase >= 2 ? 'critical' : 'warning',
      });
    };
    const onBossIntro = (payload: BossIntroPayload): void => {
      this.playBossIntroSequence(payload);
    };
    const onQaClearOverlays = (): void => {
      this.topBannerQueue = [];
      this.dismissActiveTopBanners();
      if (this.invasionAlarmBanner) {
        this.tweens.killTweensOf(this.invasionAlarmBanner);
        this.invasionAlarmBanner.setVisible(false);
      }
      if (this.specialBanner) {
        this.tweens.killTweensOf(this.specialBanner);
        this.specialBanner.setVisible(false);
      }
      if (this.comboCutinOverlay) {
        this.tweens.killTweensOf(this.comboCutinOverlay);
        this.comboCutinOverlay.setVisible(false);
      }
      if (this.stingerContainer) {
        this.tweens.killTweensOf(this.stingerContainer);
        this.stingerContainer.setVisible(false);
      }
      if (this.drawerOpen) {
        this.drawerOpen = false;
        this.rightPanel.setVisible(false);
        this.syncDialogueDrawerAvoidance();
        this.syncTopDrawerButtons();
      }
      this.portraitDialogueOverlay?.skipAll();
    };
    this.game.events.on('transition:chapter', onChapterTransition);
    this.game.events.on('transition:waveWarning', onWaveWarning);
    this.game.events.on('transition:stinger', onStinger);
    this.game.events.on('boss:phaseChange', onBossPhaseChange);
    this.game.events.on('boss:telegraph', onBossTelegraph);
    this.game.events.on('boss:intro', onBossIntro);
    this.game.events.on('qa:clearOverlays', onQaClearOverlays);

    const isStoryInputFocused = (): boolean => {
      const el = document.activeElement;
      return (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        (el instanceof HTMLElement && el.isContentEditable)
      );
    };
    const onKeyDownEsc = (): void => {
      if (isStoryInputFocused()) return;
      if (this.bossIntroOverlay?.isActive()) {
        this.bossIntroOverlay.skipImmediate();
        return;
      }
      if (this.chapterTransitionOverlay?.isActive()) {
        this.chapterTransitionOverlay.skipImmediate();
        return;
      }
      if (this.portraitDialogueOverlay?.isActive()) {
        this.portraitDialogueOverlay.skipAll();
        return;
      }
      if (this.deployOverlay?.visible) {
        this.cancelDeployOverlay();
        return;
      }
      if (this.weatherNewsOverlay?.isModalOpen()) {
        this.weatherNewsOverlay.closeModal();
        return;
      }
      if (this.settingsOverlay?.visible) {
        this.settingsOverlay.setVisible(false);
        this.registry.set('pointerOverUI', false);
      }
    };
    const onKeyDownStoryAdvance = (): void => {
      if (isStoryInputFocused()) return;
      if (this.bossIntroOverlay?.isActive()) {
        this.bossIntroOverlay.skipOrAdvance();
        return;
      }
      if (this.chapterTransitionOverlay?.isActive()) {
        this.chapterTransitionOverlay.skipOrAdvance();
        return;
      }
      if (this.portraitDialogueOverlay?.isActive()) {
        this.portraitDialogueOverlay.advanceOrComplete();
      }
    };
    const onKeyDownEnter = (): void => {
      if (isStoryInputFocused()) return;
      if (this.deployOverlay?.visible) {
        this.confirmDeployOverlay();
        return;
      }
      onKeyDownStoryAdvance();
    };
    const onEventChoiceKey = (idx: number) => (): void => {
      if (this.eventOverlay?.visible && this.activeEventPrompt) {
        this.resolveEventChoice(idx);
      }
    };
    const onKeyOne = onEventChoiceKey(0);
    const onKeyTwo = onEventChoiceKey(1);
    const onKeyThree = onEventChoiceKey(2);
    this.input.keyboard?.on('keydown-ONE', onKeyOne);
    this.input.keyboard?.on('keydown-TWO', onKeyTwo);
    this.input.keyboard?.on('keydown-THREE', onKeyThree);
    this.input.keyboard?.on('keydown-ESC', onKeyDownEsc);
    // Space 只負責暫停／繼續（由 BaseScene 處理），對話／過場改以 Enter 或點擊推進，避免按鍵衝突
    this.input.keyboard?.on('keydown-ENTER', onKeyDownEnter);

    this.game.events.on('hud:update', onHudUpdate);
    this.game.events.on('cutscene:show', onCutsceneShow);
    this.game.events.on('achievement:unlocked', onAchievementUnlocked);
    this.game.events.on('photo:state', onPhotoState);
    this.game.events.on('photo:captureRequest', onPhotoCaptureRequest);

    this.qualityUnsubscribe = qualitySystem.onChange((_snap: QualitySnapshot) => {
      if (this.deployOverlay?.visible) {
        this.cancelDeployOverlay();
        return;
      }
      if (this.settingsOverlay?.visible) {
        this.refreshSettingsOverlay();
      }
    });

    const onScaleResize = (): void => {
      this.layoutResponsiveElements();
      if (this.lastHudState) {
        this.renderState(this.lastHudState);
      }
    };
    const onOrientationChange = (): void => {
      this.time.delayedCall(120, onScaleResize);
    };
    this.scale.on('resize', onScaleResize);
    window.addEventListener('orientationchange', onOrientationChange);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.qualityUnsubscribe) {
        this.qualityUnsubscribe();
        this.qualityUnsubscribe = null;
      }
      this.scale.off('resize', onScaleResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      this.game.events.off('special:closeup', onSpecialCloseup);
      this.game.events.off('special:closeupEnd', onSpecialCloseupEnd);
      this.game.events.off('event:prompt', onEventPrompt);
      this.game.events.off('suddenEvent:show', onSuddenEventShow);
      this.game.events.off('suddenEvent:hide', onSuddenEventHide);
      this.game.events.off('suddenEvent:clear', onSuddenEventHide);
      this.game.events.off('ui:openTab', onUiOpenTab);
      this.game.events.off('deploy:prompt', onDeployPrompt);
      this.game.events.off('deploy:confirm', onDeployConfirmedExternal);
      this.game.events.off('transition:chapter', onChapterTransition);
      this.game.events.off('transition:waveWarning', onWaveWarning);
      this.game.events.off('transition:stinger', onStinger);
      this.game.events.off('boss:phaseChange', onBossPhaseChange);
      this.game.events.off('boss:telegraph', onBossTelegraph);
      this.game.events.off('boss:intro', onBossIntro);
      this.game.events.off('qa:clearOverlays', onQaClearOverlays);
      this.input.keyboard?.off('keydown-ONE', onKeyOne);
      this.input.keyboard?.off('keydown-TWO', onKeyTwo);
      this.input.keyboard?.off('keydown-THREE', onKeyThree);
      this.input.keyboard?.off('keydown-ESC', onKeyDownEsc);
      this.input.keyboard?.off('keydown-ENTER', onKeyDownEnter);
      this.clearSpecialTimer();
      if (this.comboCutinTimer) {
        this.comboCutinTimer.remove(false);
        this.comboCutinTimer = null;
      }
      this.clearCutsceneQueue();
      if (this.bossIntroOverlay?.isActive()) {
        this.game.events.emit('boss:introEnd');
      }
      this.bossIntroOverlay?.destroy();
      this.chapterTransitionOverlay?.destroy();
      this.portraitDialogueOverlay?.destroy();
      this.pendingCutsceneAfterIntro = null;
      if (this.waveWarningTimer) {
        this.waveWarningTimer.remove(false);
        this.waveWarningTimer = null;
      }
      if (this.stingerTimer) {
        this.stingerTimer.remove(false);
        this.stingerTimer = null;
      }
      if (this.onboardingCompleteHideTimer) {
        this.onboardingCompleteHideTimer.remove(false);
        this.onboardingCompleteHideTimer = null;
      }
      if (this.autosaveIntervalTimer) {
        this.autosaveIntervalTimer.remove(false);
        this.autosaveIntervalTimer = null;
      }
      this.activeEventPrompt = null;
      this.eventPromptQueue = [];
      this.game.events.off('combo:cutin', onComboCutin);
      this.game.events.off('room:inspect', onRoomInspect);
      this.destroyCustomHeroInput();
      this.destroyReplaySeedInput();
      this.weatherNewsOverlay?.destroy();
      this.game.events.off('hud:update', onHudUpdate);
      this.game.events.off('cutscene:show', onCutsceneShow);
      this.game.events.off('achievement:unlocked', onAchievementUnlocked);
      this.game.events.off('photo:state', onPhotoState);
      this.game.events.off('photo:captureRequest', onPhotoCaptureRequest);
    });

    this.switchRightTab('build');
    this.game.events.emit('hud:request');
  }

  public update(time: number, rawDelta = 16): void {
    const delta = rawDelta > 50 ? 50 : rawDelta;
    this.chapterTransitionOverlay?.update(delta);
    this.portraitDialogueOverlay?.update(delta);
    this.bossIntroOverlay?.update(delta);
    this.weatherNewsOverlay?.update(delta);

    const anyModalVisible = Boolean(
      this.achievementsOverlay?.visible ||
        this.settingsOverlay?.visible ||
        this.codexOverlay?.visible ||
        this.tutorialOverlay?.visible ||
        this.roomUpgradeOverlay?.visible ||
        this.saveOverlay?.visible ||
        this.deployOverlay?.visible ||
        this.eventOverlay?.visible ||
        this.customHeroOverlay?.visible ||
        this.replayOverlay?.visible ||
        this.heroTechTreeOverlay?.visible ||
        this.bankruptOverlay?.visible ||
        this.clearOverlay?.visible ||
        this.landscapePromptOverlay?.visible
    );
    if (this.registry.get('uiModalOpen') !== anyModalVisible) {
      this.registry.set('uiModalOpen', anyModalVisible);
    }

    if (this.settingsOverlay?.visible && time - this.lastSettingsFpsRefreshMs >= 500) {
      this.lastSettingsFpsRefreshMs = time;
      this.refreshSettingsOverlay();
    }

    if (this.invasionAlarmBanner && this.invasionAlarmBanner.visible) {
      const rate = this.invasionAlarmCommandState ? 0.015 : 0.009;
      const blink = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * rate));
      this.invasionAlarmLedL.setAlpha(blink);
      this.invasionAlarmLedR.setAlpha(1.25 - blink);
    }

    if (!this.onboardingHighlightGraphics) return;
    const g = this.onboardingHighlightGraphics;

    const ob = this.latestOnboardingState;
    if (
      !ob ||
      !ob.active ||
      ob.liveBattleActive ||
      this.tutorialOverlay?.visible ||
      this.codexOverlay?.visible ||
      this.settingsOverlay?.visible ||
      this.deployOverlay?.visible ||
      this.saveOverlay?.visible ||
      this.replayOverlay?.visible ||
      this.bankruptOverlay?.visible ||
      this.clearOverlay?.visible
    ) {
      if (this.onboardingHighlightDrawn) {
        g.clear();
        this.onboardingHighlightDrawn = false;
      }
      return;
    }

    const target = this.resolveOnboardingHighlightTarget(ob);
    if (!target || !target.visible) {
      if (this.onboardingHighlightDrawn) {
        g.clear();
        this.onboardingHighlightDrawn = false;
      }
      return;
    }

    const bounds = target.getBounds();
    if (bounds.width <= 0 || bounds.height <= 0) {
      if (this.onboardingHighlightDrawn) {
        g.clear();
        this.onboardingHighlightDrawn = false;
      }
      return;
    }

    g.clear();
    this.onboardingHighlightDrawn = true;

    const pulse = 0.55 + 0.45 * Math.sin(time * 0.008);
    const pad = 3;
    const x = bounds.x - pad;
    const y = bounds.y - pad;
    const w = bounds.width + pad * 2;
    const h = bounds.height + pad * 2;

    g.lineStyle(3, PALETTE_HEX.GOLD_BRIGHT, 0.72 + 0.28 * pulse);
    g.strokeRect(x, y, w, h);

    const c = Math.min(10, Math.floor(Math.min(w, h) * 0.4));
    g.lineStyle(2, PALETTE_HEX.CYBER_CYAN, 0.95);
    g.lineBetween(x - 1, y - 1, x - 1 + c, y - 1);
    g.lineBetween(x - 1, y - 1, x - 1, y - 1 + c);
    g.lineBetween(x + w + 1, y - 1, x + w + 1 - c, y - 1);
    g.lineBetween(x + w + 1, y - 1, x + w + 1, y - 1 + c);
    g.lineBetween(x - 1, y + h + 1, x - 1 + c, y + h + 1);
    g.lineBetween(x - 1, y + h + 1, x - 1, y + h + 1 - c);
    g.lineBetween(x + w + 1, y + h + 1, x + w + 1 - c, y + h + 1);
    g.lineBetween(x + w + 1, y + h + 1, x + w + 1, y + h + 1 - c);
  }

  private resolveOnboardingHighlightTarget(
    ob: OnboardingHudState
  ): Phaser.GameObjects.Rectangle | null {
    switch (ob.currentStep) {
      case 'dig':
        return this.toolRects.get('dig') ?? null;
      case 'build':
        if (!this.drawerOpen || this.activeTab !== 'build') {
          return this.topDrawerBtnRects.get('build') ?? null;
        }
        return ob.hasPowerRoom
          ? (this.toolRects.get('room:research') ?? null)
          : (this.toolRects.get('room:power') ?? null);
      case 'research':
        if (!ob.hasPoweredResearchRoom) {
          if (!ob.hasPowerRoom) {
            return this.drawerOpen && this.activeTab === 'build'
              ? (this.toolRects.get('room:power') ?? null)
              : (this.topDrawerBtnRects.get('build') ?? null);
          }
          if (!ob.hasResearchRoom) {
            return this.drawerOpen && this.activeTab === 'build'
              ? (this.toolRects.get('room:research') ?? null)
              : (this.topDrawerBtnRects.get('build') ?? null);
          }
          return this.skipDayRect ?? null;
        }
        if (!this.drawerOpen || this.activeTab !== 'research') {
          return this.topDrawerBtnRects.get('research') ?? null;
        }
        return this.firstResearchBtnRect;
      case 'factory': {
        const ps = this.lastHudState?.powerSummary;
        const hasAnyFactory = Boolean(ps && (ps.factoryActive > 0 || ps.factoryPaused > 0));
        const hasPoweredFactory = Boolean(ps && ps.factoryActive > 0);
        if (!hasAnyFactory) {
          if (!this.drawerOpen || this.activeTab !== 'build') {
            return this.topDrawerBtnRects.get('build') ?? null;
          }
          return this.toolRects.get('room:factory') ?? null;
        }
        if (!hasPoweredFactory) {
          if (!ob.hasPowerRoom) {
            return this.drawerOpen && this.activeTab === 'build'
              ? (this.toolRects.get('room:power') ?? null)
              : (this.topDrawerBtnRects.get('build') ?? null);
          }
          return this.skipDayRect ?? null;
        }
        if (!this.drawerOpen || this.activeTab !== 'research') {
          return this.topDrawerBtnRects.get('research') ?? null;
        }
        if (this.researchSubTab !== 'legacy') {
          return this.researchSubLegacyBtn ?? null;
        }
        return null;
      }
      case 'sortie':
        if (!this.drawerOpen || this.activeTab !== 'strategy') {
          return this.topDrawerBtnRects.get('strategy') ?? null;
        }
        return this.waveBtnRect ?? null;
      default:
        return null;
    }
  }

  private isTouchDevice(): boolean {
    return (
      this.sys.game.device.input.touch ||
      (typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0))
    );
  }

  private bindUiHover(obj: Phaser.GameObjects.GameObject): void {
    obj.on('pointerover', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch) this.registry.set('pointerOverUI', true);
    });
    obj.on('pointerout', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch) this.registry.set('pointerOverUI', false);
    });
    obj.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.wasTouch) {
        this.registry.set('uiTouchPointerId', pointer.id);
      }
    });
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

  private applyTextContrast(obj: Phaser.GameObjects.Text): void {
    const isDarkText =
      String(obj.style.color || '').toLowerCase() === PALETTE.VOID_BLACK.toLowerCase();
    if (isDarkText) {
      obj.setShadow(0, 0, PALETTE.VOID_BLACK, 0, false, false);
    } else {
      obj.setShadow(0, 1, PALETTE.VOID_BLACK, 2, false, true);
    }
  }

  /**
   * 確保每次更新動態文字後維持 1:1 比例與 LINEAR 濾鏡（保持高解像中文平滑渲染）
   */
  private setCrispText(txt: Phaser.GameObjects.Text, value: string): void {
    if (txt.text === value) return;
    txt.setText(value);
    txt.setScale(1, 1);
    txt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  private setCrispTextColor(txt: Phaser.GameObjects.Text, color: string): void {
    if (String(txt.style.color || '').toLowerCase() === color.toLowerCase()) return;
    txt.setColor(color);
    this.applyTextContrast(txt);
    txt.setScale(1, 1);
    txt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  private fitTextToWidth(txt: Phaser.GameObjects.Text, raw: string, maxW: number): void {
    if (!raw) {
      this.setCrispText(txt, '');
      return;
    }
    this.setCrispText(txt, raw);
    if (txt.displayWidth <= maxW) return;

    let lo = 1;
    let hi = raw.length - 1;
    let best = 1;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      this.setCrispText(txt, `${raw.slice(0, mid)}…`);
      if (txt.displayWidth <= maxW) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    this.setCrispText(txt, `${raw.slice(0, best)}…`);
  }

  private repositionButton(
    rect: Phaser.GameObjects.Rectangle,
    text: Phaser.GameObjects.Text,
    x: number,
    y: number,
    w: number,
    h: number,
    label?: string
  ): void {
    rect.setPosition(x, y);
    rect.setSize(w, h);
    if (rect.input && rect.input.hitArea instanceof Phaser.Geom.Rectangle) {
      rect.input.hitArea.setTo(0, 0, w, h);
    }
    const tx = Math.round(x + w / 2);
    const ty = Math.round(y + h / 2);
    text.setData('baseX', tx);
    text.setData('baseY', ty);
    text.setPosition(tx, ty);
    if (label !== undefined) {
      this.setCrispText(text, label);
    }
    const redraw = rect.getData('redrawBevel') as (() => void) | undefined;
    if (redraw) {
      redraw();
    }
  }

  /**
   * 將 UIScene 內所有文字統一設為高解像 HiDPI + Bold 700 + LINEAR 濾鏡清晰繁體字型（維持自然 1:1 字形比例）
   */
  private applyCrispFontPreset(): void {
    const scale = UI_FONT_SCALE[this.fontPreset];
    if (this.fontBtnText) {
      this.setCrispText(
        this.fontBtnText,
        this.topBarTier === 'narrow'
          ? UI_FONT_LABEL_SHORT[this.fontPreset]
          : UI_FONT_LABEL[this.fontPreset]
      );
    }

    const upgradeText = (obj: Phaser.GameObjects.GameObject, insideScaledPanel: boolean): void => {
      if (obj instanceof Phaser.GameObjects.Text) {
        const stored = obj.getData('baseFontSize') as number | undefined;
        let basePx = stored;
        if (!basePx) {
          const parsed = parseFloat(String(obj.style.fontSize || '14'));
          basePx = Number.isFinite(parsed) ? parsed : 14;
          obj.setData('baseFontSize', basePx);
        }
        const storedLetter = obj.getData('baseLetterSpacing') as number | undefined;
        let letterSp = storedLetter;
        if (letterSp === undefined) {
          letterSp = obj.letterSpacing > 0 ? obj.letterSpacing : basePx >= 18 ? 0.8 : 0.5;
          obj.setData('baseLetterSpacing', letterSp);
        }
        // 抽屜／對話／彈窗由 container 等比縮放並自適應視窗；頂欄／底欄 1:1 渲染，直接依字體預設縮放字號
        const minPx = this.fontPreset === 'S' ? 12 : 13;
        const rawPx = insideScaledPanel ? Math.round(basePx) : Math.round(basePx * scale);
        const nextPx = Math.max(minPx, rawPx);
        const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
        obj.setResolution(dpr);
        obj.setFontFamily(UI_FONT_FAMILY);
        obj.setFontStyle(UI_FONT_WEIGHT);
        obj.setFontSize(nextPx);
        obj.setPadding(2, 2, 2, 2);
        obj.setLetterSpacing(letterSp);
        obj.setScale(1, 1);
        this.applyTextContrast(obj);
        obj.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      } else if (obj instanceof Phaser.GameObjects.Container) {
        const isPanel =
          insideScaledPanel ||
          obj === this.rightPanel ||
          obj === this.onboardingPanel ||
          obj === this.invasionAlarmBanner ||
          obj === this.tutorialOverlay ||
          obj === this.codexOverlay ||
          obj === this.settingsOverlay ||
          obj === this.saveOverlay ||
          obj === this.bankruptOverlay ||
          obj === this.clearOverlay ||
          obj === this.eventOverlay ||
          obj === this.spyOverlay ||
          obj === this.deployOverlay ||
          obj === this.specialBanner ||
          obj === this.combatComboBar ||
          obj === this.comboCutinOverlay ||
          obj === this.customHeroOverlay ||
          obj === this.achievementsOverlay ||
          obj === this.achievementToast ||
          obj === this.landscapePromptOverlay ||
          obj === this.photoModeBar ||
          obj === this.photoTooltip ||
          obj === this.heroTechTreeOverlay ||
          obj === this.replayOverlay ||
          obj === this.waveWarningContainer ||
          obj === this.stingerContainer;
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
    if (this.moreMenuOpen) {
      this.moreMenuOpen = false;
      this.layoutResponsiveElements();
    }
    if (this.drawerOpen && this.activeTab === tab) {
      this.drawerOpen = false;
      this.rightPanel.setVisible(false);
      this.registry.set('pointerOverUI', false);
    } else {
      this.drawerOpen = true;
      this.rightPanel.setVisible(true);
      this.switchRightTab(tab);
      this.updateDrawerMask();
      if (this.lastHudPayload) {
        this.renderDrawerState(this.lastHudPayload);
      }
    }
    this.syncDialogueDrawerAvoidance();
    this.syncTopDrawerButtons();
  }

  /**
   * 抽屜開啟時令底部通訊對話框避讓右側抽屜區域（寬螢幕左移不重疊、窄螢幕暫降對話層級至抽屜下方，
   * 兩者皆保持低於結算／設定等模態面板 10000+，避免對話框遮擋下半截工具並吸收點擊）。
   */
  private syncDialogueDrawerAvoidance(): void {
    if (!this.portraitDialogueOverlay || !this.rightPanel) return;
    const w = this.scale.width;
    if (this.drawerOpen && this.rightPanel.visible) {
      if (w >= 480) {
        const reservedRight = Math.max(0, w - this.rightPanel.x + 12);
        this.rightPanel.setDepth(0);
        this.portraitDialogueOverlay.setDepth();
        this.portraitDialogueOverlay.setRightReservedPx(reservedRight);
      } else {
        this.portraitDialogueOverlay.setRightReservedPx(0);
        this.rightPanel.setDepth(9900);
        this.portraitDialogueOverlay.setDepth(9890);
      }
    } else {
      this.rightPanel.setDepth(0);
      this.portraitDialogueOverlay.setRightReservedPx(0);
      this.portraitDialogueOverlay.setDepth();
    }
  }

  private setTextIfChanged(txt: Phaser.GameObjects.Text | undefined, next: string): void {
    if (txt && txt.text !== next) {
      txt.setText(next);
      txt.setScale(1, 1);
      txt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  private syncTopDrawerButtons(): void {
    this.topDrawerBtnRects.forEach((r, id) => {
      const isOpenTab = this.drawerOpen && this.activeTab === id;
      r.setFillStyle(isOpenTab ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      const txt = this.topDrawerBtnTexts.get(id);
      if (txt) {
        this.setCrispTextColor(txt, isOpenTab ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      }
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
    fillAlpha: number = 0.98,
    scanlines: boolean = true
  ): void {
    if (w <= 4 || h <= 4) return;
    g.fillStyle(fillColor, fillAlpha);
    g.fillRect(x, y, w, h);

    if (scanlines) {
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.16);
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

  private drawButtonBevel(
    g: Phaser.GameObjects.Graphics,
    bx: number,
    by: number,
    bw: number,
    bh: number,
    pressed: boolean,
    accentColor?: number
  ): void {
    g.clear();
    if (!pressed) {
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.14);
      g.fillRect(bx + 2, by + 2, Math.max(0, bw - 4), Math.max(2, Math.floor(bh * 0.32)));
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.85);
      g.fillRect(bx + 1, by + 1, Math.max(0, bw - 2), 1);
      g.fillRect(bx + 1, by + 1, 1, Math.max(0, bh - 2));
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.78);
      g.fillRect(bx + 2, by + bh - 2, Math.max(0, bw - 3), 1);
      g.fillRect(bx + bw - 2, by + 2, 1, Math.max(0, bh - 3));
    } else {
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
  }

  private createDynamicButton(
    bw: number,
    bh: number,
    fillColor: number,
    label: string,
    fontSize: string,
    onClick: () => void,
    accentColor?: number
  ): {
    container: Phaser.GameObjects.Container;
    rect: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
    bevel: Phaser.GameObjects.Graphics;
  } {
    const container = this.add.container(0, 0);
    const rect = this.add.rectangle(0, 0, bw, bh, fillColor, 1);
    rect.setOrigin(0, 0);
    rect.setInteractive({ useHandCursor: true });
    this.bindUiHover(rect);
    rect.on('pointerdown', onClick);

    const bevel = this.add.graphics();
    const text = this.add
      .text(Math.round(bw / 2), Math.round(bh / 2), label, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize,
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      })
      .setOrigin(0.5, 0.5);

    this.drawButtonBevel(bevel, 0, 0, bw, bh, false, accentColor);
    rect.on('pointerdown', () => {
      this.drawButtonBevel(bevel, 0, 0, rect.width, rect.height, true, accentColor);
      text.setPosition(Math.round(rect.width / 2) + 1, Math.round(rect.height / 2) + 1);
    });
    const resetPressed = (): void => {
      this.drawButtonBevel(bevel, 0, 0, rect.width, rect.height, false, accentColor);
      text.setPosition(Math.round(rect.width / 2), Math.round(rect.height / 2));
    };
    rect.on('pointerup', resetPressed);
    rect.on('pointerout', resetPressed);

    container.add([rect, bevel, text]);
    return { container, rect, text, bevel };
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
    text.setData('baseX', text.x);
    text.setData('baseY', text.y);

    const g = this.add.graphics();
    const renderBevel = (pressed: boolean): void => {
      const bx = rect.x - rect.width * rect.originX;
      const by = rect.y - rect.height * rect.originY;
      const bw = rect.width;
      const bh = rect.height;
      g.clear();
      if (!pressed) {
        // 凸起金屬按鈕：上方受光面＋亮邊＋暗底
        g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.1);
        g.fillRect(bx + 2, by + 2, Math.max(0, bw - 4), Math.max(2, Math.floor(bh * 0.3)));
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
    rect.setData('redrawBevel', () => renderBevel(false));

    rect.on('pointerdown', () => {
      renderBevel(true);
      const bx = (text.getData('baseX') as number | undefined) ?? text.x;
      const by = (text.getData('baseY') as number | undefined) ?? text.y;
      text.setPosition(bx + 1, by + 1);
    });
    const resetPressed = (): void => {
      renderBevel(false);
      const bx = (text.getData('baseX') as number | undefined) ?? text.x;
      const by = (text.getData('baseY') as number | undefined) ?? text.y;
      text.setPosition(bx, by);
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

    // 頂部工業金屬主機殼（桌機單排；小螢幕／觸控雙排大按鈕）
    this.drawMetalPanel(g, 0, 0, w, this.topBarHeight, {
      baseColor: PALETTE_HEX.SLATE_BLUE,
      alpha: 0.97,
      rivets: true,
    });

    if (this.topBarHeight > this.topRow1Height + 4) {
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.78);
      g.fillRect(4, this.topRow1Height - 1, Math.max(0, w - 8), 1);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.3);
      g.fillRect(4, this.topRow1Height, Math.max(0, w - 8), 1);
    }

    if (!this.topBarLeftChrome) return;
    const lg = this.topBarLeftChrome;
    lg.clear();

    // 金屬面板垂直接縫凹槽（隨 1:1 動態佈局對齊，不縮放文字）
    for (const seamX of [52, this.topLedX - 3, this.topSpeedEndX + 3]) {
      if (seamX <= 0 || seamX >= w - 4) continue;
      lg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.75);
      lg.fillRect(seamX, 4, 1, this.topRow1Height - 8);
      lg.fillStyle(PALETTE_HEX.SILVER_MIST, 0.35);
      lg.fillRect(seamX + 1, 4, 1, this.topRow1Height - 8);
    }

    // 左上角通訊員立繪內凹儀表框＋陣營底條（窄螢幕隱藏立繪時不畫）
    if (this.portraitImg && this.portraitImg.visible) {
      this.drawRecessedWell(
        lg,
        6,
        4,
        44,
        this.topRow1Height - 8,
        PALETTE_HEX.DEEP_NAVY,
        0.96,
        true
      );
      lg.fillStyle(
        this.currentFaction === 'evil' ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.CYBER_CYAN,
        0.95
      );
      lg.fillRect(8, this.topRow1Height - 7, 40, 2);
    }

    // 主 LCD 數據顯示槽（動態寬度，1:1 清晰高對比顯示時間／糧食／資金／座標）
    if (this.topLcdW > 40) {
      this.drawRecessedWell(
        lg,
        this.topLcdX,
        4,
        this.topLcdW,
        this.topRow1Height - 8,
        PALETTE_HEX.VOID_BLACK,
        0.98,
        true
      );
    }

    // 狀態指示燈窄槽（電力／糧食經濟／模擬速度；窄螢幕隱藏）
    if (this.topLedX > 0) {
      this.drawRecessedWell(
        lg,
        this.topLedX,
        5,
        12,
        this.topRow1Height - 10,
        PALETTE_HEX.DEEP_NAVY,
        0.94,
        false
      );
    }
  }

  private updateTopLeds(powerColor: number, econColor: number, speedColor: number): void {
    this.lastTopLedColors = [powerColor, econColor, speedColor];
    if (!this.topLedGraphics) return;
    const g = this.topLedGraphics;
    g.clear();
    if (this.topLedX <= 0) return;
    const cx = this.topLedX + 6;
    const step = Math.max(10, Math.floor((this.topRow1Height - 16) / 3));
    const startY = Math.round(this.topRow1Height / 2 - step);
    this.drawIndicatorLight(g, cx, startY, powerColor, true);
    this.drawIndicatorLight(g, cx, startY + step, econColor, true);
    this.drawIndicatorLight(g, cx, startY + step * 2, speedColor, true);
  }

  private redrawBottomDockChrome(w: number, h: number): void {
    if (!this.bottomDockChrome) return;
    const g = this.bottomDockChrome;
    g.clear();

    const y = h - this.bottomDockHeight;
    this.drawMetalPanel(g, 0, y, w, this.bottomDockHeight, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.96,
      rivets: true,
    });

    if (this.bottomLogWellW > 64) {
      this.drawRecessedWell(
        g,
        this.bottomLogWellX,
        y + this.bottomLogWellY,
        this.bottomLogWellW,
        this.bottomLogWellH,
        PALETTE_HEX.VOID_BLACK,
        0.98,
        true
      );
    }
  }

  private updateBottomLed(color: number): void {
    this.lastBottomLedColor = color;
    if (!this.bottomLedGraphics) return;
    const g = this.bottomLedGraphics;
    g.clear();
    if (this.bottomLogWellW > 64) {
      this.drawIndicatorLight(
        g,
        this.bottomLogWellX + 12,
        this.bottomLogWellY + Math.round(this.bottomLogWellH / 2),
        color,
        true
      );
    }
  }

  /**
   * Azito 風格頂部工業金屬控制台狀態欄（56px 高清繁中大字；小螢幕雙排大觸控按鈕）
   */
  private createTopStatusBar(): void {
    this.topBarBg = this.add.rectangle(
      0,
      0,
      this.scale.width,
      TOP_BAR_H,
      PALETTE_HEX.SLATE_BLUE,
      0.001
    );
    this.topBarBg.setOrigin(0, 0);
    this.topBarBg.setInteractive();
    this.bindUiHover(this.topBarBg);

    this.topBarChrome = this.add.graphics();
    this.topBarLeftGroup = this.add.container(0, 0);
    this.topBarLeftChrome = this.add.graphics();
    this.topLedGraphics = this.add.graphics();
    this.topBarLeftGroup.add([this.topBarLeftChrome, this.topLedGraphics]);

    this.redrawTopBarChrome(this.scale.width);
    this.updateTopLeds(PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.CYBER_CYAN);

    // 左上角原創 16-bit 通訊員立繪
    this.portraitImg = this.add.image(28, 27, 'portrait-justice');
    this.applyOperatorPortrait(this.portraitImg, this.currentFaction, 38, 40);
    this.topBarLeftGroup.add(this.portraitImg);

    this.titleText = this.add.text(64, 18, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '17px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.5,
    }).setOrigin(0, 0.5);
    this.statusText = this.add.text(64, 46, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '16px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.5,
    }).setOrigin(0, 0.5);
    this.topBarLeftGroup.add([this.titleText, this.statusText]);

    this.cashflowText = this.add.text(-999, -999, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '14px',
      color: PALETTE.AMBER_ORANGE,
    });

    // 速度按鈕＋快轉 +1 日（立體金屬斜面＋放大點擊區 >=40px）
    SPEED_BUTTONS.forEach((sp, idx) => {
      const bx = 528 + idx * 42;
      const rect = this.add.rectangle(bx, 8, 38, 40, PALETTE_HEX.DEEP_NAVY, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('speed:select', sp.mode));

      const txt = this.add.text(bx + 19, 28, sp.label, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0.5, 0.5);
      this.topBarLeftGroup.add(rect);
      this.attachButtonBevel(rect, txt, this.topBarLeftGroup);
      this.topBarLeftGroup.add(txt);
      this.speedRects.set(sp.mode, rect);
      this.speedTexts.set(sp.mode, txt);
    });

    this.skipDayRect = this.add.rectangle(696, 8, 60, 40, PALETTE_HEX.AMBER_ORANGE, 1);
    this.skipDayRect.setOrigin(0, 0);
    this.skipDayRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.skipDayRect);
    this.skipDayRect.on('pointerdown', () => this.game.events.emit('time:skipDay'));
    this.skipDayText = this.add.text(726, 28, '+1日', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '15.5px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.4,
    }).setOrigin(0.5, 0.5);
    this.topBarLeftGroup.add(this.skipDayRect);
    this.attachButtonBevel(
      this.skipDayRect,
      this.skipDayText,
      this.topBarLeftGroup,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.topBarLeftGroup.add(this.skipDayText);

    // 右側可折疊選單按鈕＋常用捷徑（1:1 動態 reflow，絕不橫向壓縮文字）
    this.topBarRightGroup = this.add.container(0, 0);
    let rx = 0;
    this.topDrawerTabsMeta.forEach((t) => {
      const r = this.add.rectangle(rx, 8, 64, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.toggleDrawerTab(t.id));
      const txt = this.add.text(rx + 32, 28, t.label, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.5,
      }).setOrigin(0.5, 0.5);
      this.topBarRightGroup.add(r);
      this.attachButtonBevel(r, txt, this.topBarRightGroup, PALETTE_HEX.GOLD_BRIGHT);
      this.topBarRightGroup.add(txt);
      this.topDrawerBtnRects.set(t.id, r);
      this.topDrawerBtnTexts.set(t.id, txt);
      rx += 68;
    });

    // 窄螢幕「更多」按鈕（展開常用工具 2×4 大按鈕浮動面板）
    this.moreBtnContainer = this.add.container(rx, 8);
    const moreBtn = this.createDynamicButton(
      64,
      40,
      PALETTE_HEX.DEEP_NAVY,
      '更多',
      '15px',
      () => {
        audioSystem.playSfx('click');
        this.moreMenuOpen = !this.moreMenuOpen;
        this.layoutResponsiveElements();
      },
      PALETTE_HEX.CYBER_CYAN
    );
    this.moreBtnRect = moreBtn.rect;
    this.moreBtnText = moreBtn.text;
    this.moreBtnContainer.add(moreBtn.container);
    this.moreBtnContainer.setVisible(false);
    this.topBarRightGroup.add(this.moreBtnContainer);
    this.topBarRightGroup.setDepth(9700);

    // 「更多」浮動面板底（按鈕本體仍在 topBarRightGroup，layout 時排入面板座標）
    this.topUtilGroup = this.add.container(0, 0);
    this.topUtilGroup.setDepth(9600);
    this.topUtilHitRect = this.add.rectangle(0, 0, 10, 10, PALETTE_HEX.DEEP_NAVY, 0.001);
    this.topUtilHitRect.setOrigin(0, 0);
    this.topUtilHitRect.setInteractive();
    this.bindUiHover(this.topUtilHitRect);
    this.topUtilHitRect.setVisible(false);
    this.topUtilBg = this.add.graphics();
    this.topUtilGroup.add([this.topUtilHitRect, this.topUtilBg]);
    this.topUtilGroup.setVisible(false);

    rx += 4;
    this.topUtilBtns = [];
    const utilDefs: Array<{
      id: 'replay' | 'heroTech' | 'customHero' | 'achievements' | 'photo' | 'font' | 'surface' | 'codex' | 'save' | 'load' | 'help' | 'settings' | 'sfx' | 'bgm';
      wideLabel: string;
      medLabel: string;
      narrowLabel: string;
      wideW: number;
      medW: number;
      narrowW: number;
      accent?: number;
      onClick: () => void;
    }> = [
      {
        id: 'replay',
        wideLabel: '模式',
        medLabel: '模式',
        narrowLabel: '模',
        wideW: 48,
        medW: 44,
        narrowW: 30,
        accent: PALETTE_HEX.CYBER_CYAN,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.openReplayOverlay();
        },
      },
      {
        id: 'heroTech',
        wideLabel: '天賦',
        medLabel: '天賦',
        narrowLabel: '賦',
        wideW: 72,
        medW: 68,
        narrowW: 44,
        accent: PALETTE_HEX.GOLD_BRIGHT,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.heroTechTreeOverlay.setVisible(!this.heroTechTreeOverlay.visible);
          if (this.heroTechTreeOverlay.visible) {
            this.updateHeroTechTreeMask();
            this.renderHeroTechTreeOverlay();
          } else {
            this.heroTechTreeDragging = false;
            this.registry.set('pointerOverUI', false);
          }
        },
      },
      {
        id: 'customHero',
        wideLabel: '英雄',
        medLabel: '英雄',
        narrowLabel: '英',
        wideW: 46,
        medW: 44,
        narrowW: 30,
        accent: PALETTE_HEX.GOLD_BRIGHT,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.openCustomHeroOverlay();
        },
      },
      {
        id: 'achievements',
        wideLabel: '成就',
        medLabel: '成就',
        narrowLabel: '成',
        wideW: 46,
        medW: 44,
        narrowW: 30,
        accent: PALETTE_HEX.EMERALD_GREEN,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.openAchievementsOverlay();
        },
      },
      {
        id: 'photo',
        wideLabel: '拍照',
        medLabel: '拍照',
        narrowLabel: '拍',
        wideW: 46,
        medW: 44,
        narrowW: 30,
        accent: PALETTE_HEX.ROYAL_PURPLE,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.game.events.emit('photo:enter');
        },
      },
      {
        id: 'font',
        wideLabel: UI_FONT_LABEL[this.fontPreset],
        medLabel: UI_FONT_LABEL[this.fontPreset],
        narrowLabel: UI_FONT_LABEL_SHORT[this.fontPreset],
        wideW: 52,
        medW: 48,
        narrowW: 34,
        onClick: () => this.cycleFontPreset(),
      },
      {
        id: 'surface',
        wideLabel: '地面/基地',
        medLabel: '地/基',
        narrowLabel: '視角',
        wideW: 82,
        medW: 52,
        narrowW: 42,
        onClick: () => {
          audioSystem.playSfx('click');
          this.game.events.emit('camera:toggleSurface');
          if (this.narrowMode) {
            this.moreMenuOpen = false;
            this.layoutResponsiveElements();
          }
        },
      },
      {
        id: 'codex',
        wideLabel: '圖鑑',
        medLabel: '圖鑑',
        narrowLabel: '圖',
        wideW: 46,
        medW: 44,
        narrowW: 30,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.refreshCodexCustomHeroPage();
          this.codexOverlay.setVisible(true);
        },
      },
      {
        id: 'save',
        wideLabel: '存',
        medLabel: '存',
        narrowLabel: '存',
        wideW: 30,
        medW: 30,
        narrowW: 28,
        onClick: () => {
          if (this.narrowMode) {
            this.moreMenuOpen = false;
            this.layoutResponsiveElements();
          }
          this.openSaveOverlay('save');
        },
      },
      {
        id: 'load',
        wideLabel: '讀',
        medLabel: '讀',
        narrowLabel: '讀',
        wideW: 30,
        medW: 30,
        narrowW: 28,
        onClick: () => {
          if (this.narrowMode) {
            this.moreMenuOpen = false;
            this.layoutResponsiveElements();
          }
          this.openSaveOverlay('load');
        }
      },
      {
        id: 'help',
        wideLabel: '教學',
        medLabel: '教學',
        narrowLabel: '教',
        wideW: 46,
        medW: 44,
        narrowW: 30,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.tutorialOverlay.setVisible(true);
        },
      },
      {
        id: 'settings',
        wideLabel: '設定',
        medLabel: '設定',
        narrowLabel: '設',
        wideW: 46,
        medW: 44,
        narrowW: 30,
        accent: PALETTE_HEX.GOLD_BRIGHT,
        onClick: () => {
          audioSystem.playSfx('click');
          this.moreMenuOpen = false;
          this.layoutResponsiveElements();
          this.openSettingsOverlay();
        },
      },
      {
        id: 'sfx',
        wideLabel: '聲',
        medLabel: '聲',
        narrowLabel: '聲',
        wideW: 30,
        medW: 30,
        narrowW: 28,
        onClick: () => {
          const on = audioSystem.toggleMute();
          this.setCrispText(this.sfxBtnText, on ? '聲' : '靜');
          if (this.settingsOverlay) {
            this.refreshSettingsOverlay();
          }
        },
      },
      {
        id: 'bgm',
        wideLabel: '♪',
        medLabel: '♪',
        narrowLabel: '♪',
        wideW: 30,
        medW: 30,
        narrowW: 28,
        onClick: () => {
          const on = audioSystem.toggleBgm('base');
          this.setCrispText(this.bgmBtnText, on ? '♪' : '✕');
          if (this.deployOverlay?.visible) {
        this.cancelDeployOverlay();
        return;
      }
      if (this.settingsOverlay?.visible) {
            this.refreshSettingsOverlay();
          }
        },
      },
    ];
    utilDefs.forEach((u) => {
      const r = this.add.rectangle(rx, 8, u.wideW, 40, PALETTE_HEX.DEEP_NAVY, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', u.onClick);
      if (u.id === 'photo') {
        r.on('pointerover', () => {
          if (this.photoTooltip && !this.photoModeActive) {
            this.photoTooltip.setVisible(true);
          }
        });
        r.on('pointerout', () => {
          if (this.photoTooltip) {
            this.photoTooltip.setVisible(false);
          }
        });
      }
      const t = this.add.text(rx + u.wideW / 2, 28, u.wideLabel, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0.5, 0.5);
      if (u.id === 'sfx') this.sfxBtnText = t;
      if (u.id === 'bgm') this.bgmBtnText = t;
      if (u.id === 'font') this.fontBtnText = t;
      if (u.id === 'heroTech') {
        this.heroTechBtnRect = r;
        this.heroTechBtnText = t;
      }
      this.topBarRightGroup.add(r);
      const bevel = this.attachButtonBevel(r, t, this.topBarRightGroup, u.accent ?? PALETTE_HEX.CYBER_CYAN);
      this.topBarRightGroup.add(t);
      this.topUtilBtns.push({
        id: u.id,
        rect: r,
        text: t,
        bevel,
        wideLabel: u.wideLabel,
        medLabel: u.medLabel,
        narrowLabel: u.narrowLabel,
        wideW: Math.round(u.wideW * 1.24),
        medW: Math.round(u.medW * 1.12),
        narrowW: Math.round(u.narrowW * 1.15),
      });
      rx += u.wideW + 4;
    });

    // 拍照按鈕懸停提示標籤（繁體中文）
    this.photoTooltip = this.add.container(0, 58).setDepth(9950).setVisible(false);
    const tipBg = this.add.graphics();
    this.drawMetalPanel(tipBg, -200, 0, 400, 32, {
      baseColor: PALETTE_HEX.VOID_BLACK,
      alpha: 0.94,
      accentBorder: PALETTE_HEX.ROYAL_PURPLE,
    });
    const tipTxt = this.add
      .text(0, 16, '📷 拍照模式 [P]：隱藏介面並拍攝基地 PNG 截圖', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13.5px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);
    this.photoTooltip.add([tipBg, tipTxt]);
  }

  /**
   * 底部工業金屬工具列＋內凹 LCD 訊息欄（54px 大字高按鈕；觸控／小螢幕加大按鈕、2×4 拇指網格）
   */
  private createBottomToolAndLogDock(): void {
    this.bottomDockBg = this.add.rectangle(
      0,
      0,
      this.scale.width,
      BOTTOM_DOCK_H,
      PALETTE_HEX.DEEP_NAVY,
      0.001
    );
    this.bottomDockBg.setOrigin(0, 0);
    this.bottomDockBg.setInteractive();
    this.bindUiHover(this.bottomDockBg);

    this.bottomDockChrome = this.add.graphics();

    this.bottomToolGroup = this.add.container(0, 0);
    let tx = 12;
    BASE_TOOLS.forEach((btn) => {
      const bw = btn.label.length <= 4 ? 76 : 96;
      const rect = this.add.rectangle(tx, 6, bw, 42, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.game.events.emit('tool:select', btn.tool));

      const txt = this.add.text(tx + bw / 2, BOTTOM_DOCK_H / 2, btn.label, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0.5, 0.5);
      this.bottomToolGroup.add(rect);
      this.attachButtonBevel(rect, txt, this.bottomToolGroup);
      this.bottomToolGroup.add(txt);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
      tx += bw + 6;
    });

    this.bottomLogWellX = tx + 4;
    this.bottomLedGraphics = this.add.graphics();
    this.bottomToolGroup.add(this.bottomLedGraphics);
    this.updateBottomLed(PALETTE_HEX.EMERALD_GREEN);

    this.logText = this.add.text(this.bottomLogWellX + 24, BOTTOM_DOCK_H / 2, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '15px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    this.bottomToolGroup.add(this.logText);

    this.tileInfoText = this.add.text(0, BOTTOM_DOCK_H / 2, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(1, 0.5);
    this.bottomToolGroup.add(this.tileInfoText);
  }

  private createRightTabbedPanel(): void {
    this.rightPanel = this.add.container(0, 0);
    const panelW = DRAWER_W;
    const panelH = DRAWER_H;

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
    drawerChrome.fillRect(8, 55, panelW - 16, 2);
    drawerChrome.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.5);
    drawerChrome.fillRect(8, 57, panelW - 16, 1);
    this.drawIndicatorLight(drawerChrome, panelW - 28, panelH - 8, PALETTE_HEX.EMERALD_GREEN, true);
    this.drawIndicatorLight(drawerChrome, panelW - 16, panelH - 8, PALETTE_HEX.CYBER_CYAN, true);
    this.rightPanel.add(drawerChrome);

    const tabs: Array<{ id: RightTabId; label: string }> = [
      { id: 'build', label: '建造' },
      { id: 'surface', label: '地上' },
      { id: 'research', label: '研產' },
      { id: 'manage', label: '管理' },
      { id: 'giants', label: '兵器' },
      { id: 'strategy', label: '戰略' },
    ];

    tabs.forEach((t, idx) => {
      const bx = 10 + idx * 62;
      const rect = this.add.rectangle(bx, 12, 58, 40, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => this.switchRightTab(t.id));

      const txt = this.add.text(bx + 29, 32, t.label, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.5,
      });
      txt.setOrigin(0.5, 0.5);

      this.rightPanel.add(rect);
      this.attachButtonBevel(rect, txt, this.rightPanel);
      this.rightPanel.add(txt);
      this.tabRects.set(t.id, rect);
      this.tabTexts.set(t.id, txt);
    });

    // 右上角收合抽屜按鈕
    const closeDrawer = this.add.rectangle(panelW - 50, 12, 40, 40, PALETTE_HEX.CRIMSON_RED, 1);
    closeDrawer.setOrigin(0, 0);
    closeDrawer.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeDrawer);
    closeDrawer.on('pointerdown', () => {
      this.drawerOpen = false;
      this.rightPanel.setVisible(false);
      this.registry.set('pointerOverUI', false);
      this.syncDialogueDrawerAvoidance();
      this.syncTopDrawerButtons();
    });
    const closeDrawerTxt = this.add.text(panelW - 30, 32, '✕', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.PURE_WHITE,
    }).setOrigin(0.5, 0.5);
    this.rightPanel.add(closeDrawer);
    this.attachButtonBevel(closeDrawer, closeDrawerTxt, this.rightPanel);
    this.rightPanel.add(closeDrawerTxt);

    // 可捲動內容視窗（搭配幾何遮罩與右側捲軸，確保大字體絕不爆版或截斷）
    this.drawerViewportContainer = this.add.container(0, DRAWER_VIEW_Y);
    this.rightPanel.add(this.drawerViewportContainer);
    this.drawerMaskGfx = this.add.graphics().setVisible(false);
    this.drawerViewportContainer.setMask(this.drawerMaskGfx.createGeometryMask());

    this.drawerScrollbarGfx = this.add.graphics();
    this.rightPanel.add(this.drawerScrollbarGfx);

    this.input.on(
      'wheel',
      (pointer: Phaser.Input.Pointer, _o: Phaser.GameObjects.GameObject[], _dx: number, deltaY: number) => {
        if (!this.drawerOpen || !this.rightPanel.visible || this.heroTechTreeOverlay?.visible) {
          return;
        }
        const sx = this.rightPanel.scaleX || 1;
        const sy = this.rightPanel.scaleY || 1;
        const rx = this.rightPanel.x;
        const ry = this.rightPanel.y;
        const rw = DRAWER_W * sx;
        const rh = DRAWER_H * sy;
        if (pointer.x >= rx && pointer.x <= rx + rw && pointer.y >= ry && pointer.y <= ry + rh) {
          this.scrollActiveDrawerBy(deltaY > 0 ? 48 : -48);
        }
      }
    );

    // 觸控垂直拖動捲動抽屜內容（手機／平板操作）
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch || !this.drawerOpen || !this.rightPanel.visible || this.heroTechTreeOverlay?.visible) {
        return;
      }
      const sx = this.rightPanel.scaleX || 1;
      const sy = this.rightPanel.scaleY || 1;
      const rx = this.rightPanel.x;
      const ry = this.rightPanel.y + DRAWER_VIEW_Y * sy;
      const rw = DRAWER_W * sx;
      const rh = DRAWER_VIEW_H * sy;
      if (pointer.x >= rx && pointer.x <= rx + rw && pointer.y >= ry && pointer.y <= ry + rh) {
        this.drawerTouchScrollPointerId = pointer.id;
        this.drawerTouchScrollStartY = pointer.y;
        this.drawerTouchScrollLastY = pointer.y;
        this.drawerTouchScrollMoved = false;
      }
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.wasTouch || this.drawerTouchScrollPointerId !== pointer.id) return;
      if (!this.drawerOpen || !this.rightPanel.visible) {
        this.drawerTouchScrollPointerId = null;
        return;
      }
      if (!this.drawerTouchScrollMoved && Math.abs(pointer.y - this.drawerTouchScrollStartY) >= 8) {
        this.drawerTouchScrollMoved = true;
      }
      const dy = this.drawerTouchScrollLastY - pointer.y;
      if (Math.abs(dy) >= 2) {
        const sy = this.rightPanel.scaleY || 1;
        this.scrollActiveDrawerBy(dy / sy);
        this.drawerTouchScrollLastY = pointer.y;
      }
    });
    const endDrawerTouchScroll = (pointer: Phaser.Input.Pointer): void => {
      if (this.drawerTouchScrollPointerId === pointer.id) {
        this.drawerTouchScrollPointerId = null;
      }
    };
    this.input.on('pointerup', endDrawerTouchScroll);
    this.input.on('pointerupoutside', endDrawerTouchScroll);

    this.buildTabBuild();
    this.buildTabSurface();
    this.buildTabResearch();
    this.buildTabManage();
    this.buildTabGiants();
    this.buildTabStrategy();
  }

  private getActiveDrawerContentHeight(): number {
    switch (this.activeTab) {
      case 'build':
        return this.buildSubTab === 'rooms' ? 776 : 820;
      case 'surface':
        return 708;
      case 'research':
        return this.researchSubTab === 'tree'
          ? 758
          : this.researchSubTab === 'equipment'
            ? 768
            : DRAWER_VIEW_H;
      case 'manage':
        if (this.manageSubTab === 'hiring') return 736;
        if (this.manageSubTab === 'bonds') return 976;
        if (this.manageSubTab === 'life') return 866;
        return 786;
      case 'giants':
        return 734;
      case 'strategy':
        return this.evilOpsGroup?.visible ? 1090 : 910;
      default:
        return DRAWER_VIEW_H;
    }
  }

  private updateDrawerMask(): void {
    if (!this.drawerMaskGfx || !this.rightPanel) return;
    const sx = this.rightPanel.scaleX || 1;
    const sy = this.rightPanel.scaleY || 1;
    const mx = this.rightPanel.x + 4 * sx;
    const my = this.rightPanel.y + DRAWER_VIEW_Y * sy;
    const mw = (DRAWER_W - 8) * sx;
    const mh = DRAWER_VIEW_H * sy;
    this.drawerMaskGfx.clear();
    this.drawerMaskGfx.fillStyle(0xffffff, 1);
    this.drawerMaskGfx.fillRect(mx, my, mw, mh);
  }

  private applyActiveDrawerScroll(): void {
    const contentH = this.getActiveDrawerContentHeight();
    const maxScroll = Math.max(0, contentH - DRAWER_VIEW_H);
    const prev = this.tabScrollOffsets.get(this.activeTab) ?? 0;
    const clamped = Phaser.Math.Clamp(prev, 0, maxScroll);
    this.tabScrollOffsets.set(this.activeTab, clamped);

    const activeContainer = this.tabContainers.get(this.activeTab);
    if (activeContainer) {
      activeContainer.setY(-clamped);
    }

    if (this.drawerScrollbarGfx) {
      const g = this.drawerScrollbarGfx;
      g.clear();
      if (maxScroll > 0) {
        const trackX = DRAWER_W - 7;
        const trackY = DRAWER_VIEW_Y + 4;
        const trackH = DRAWER_VIEW_H - 8;
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.7);
        g.fillRect(trackX, trackY, 4, trackH);
        const thumbH = Math.max(36, Math.round((DRAWER_VIEW_H / contentH) * trackH));
        const thumbY = trackY + Math.round((clamped / maxScroll) * (trackH - thumbH));
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.85);
        g.fillRect(trackX, thumbY, 4, thumbH);
      }
    }
  }

  private isPointerInDrawerViewport(pointer: Phaser.Input.Pointer): boolean {
    if (!this.drawerOpen || !this.rightPanel || !this.rightPanel.visible) return false;
    const sx = this.rightPanel.scaleX || 1;
    const sy = this.rightPanel.scaleY || 1;
    const rx = this.rightPanel.x;
    const ry = this.rightPanel.y + DRAWER_VIEW_Y * sy;
    const rw = DRAWER_W * sx;
    const rh = DRAWER_VIEW_H * sy;
    return pointer.x >= rx && pointer.x <= rx + rw && pointer.y >= ry && pointer.y <= ry + rh;
  }

  private selectBuildDrawerTool(tool: BaseToolMode): void {
    this.game.events.emit('tool:select', tool);
    if (this.narrowMode) {
      this.drawerOpen = false;
      this.rightPanel.setVisible(false);
      this.syncDialogueDrawerAvoidance();
      this.syncTopDrawerButtons();
    }
  }

  private scrollActiveDrawerBy(deltaY: number): void {
    const cur = this.tabScrollOffsets.get(this.activeTab) ?? 0;
    this.tabScrollOffsets.set(this.activeTab, cur + deltaY);
    this.applyActiveDrawerScroll();
  }

  private switchRightTab(tab: RightTabId): void {
    this.activeTab = tab;
    this.tabContainers.forEach((c, id) => c.setVisible(id === tab));
    this.tabRects.forEach((r, id) => {
      const active = id === tab;
      r.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      const txt = this.tabTexts.get(id);
      if (txt) {
        this.setCrispTextColor(txt, active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      }
    });
    this.applyActiveDrawerScroll();
    this.syncTopDrawerButtons();
  }

  private switchBuildSubTab(sub: BuildSubTabId): void {
    this.buildSubTab = sub;
    if (this.buildRoomsContainer) this.buildRoomsContainer.setVisible(sub === 'rooms');
    if (this.buildDefenseContainer) this.buildDefenseContainer.setVisible(sub === 'defense');
    if (this.buildSubRoomsBtn && this.buildSubDefenseBtn) {
      this.buildSubRoomsBtn.setFillStyle(
        sub === 'rooms' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.buildSubRoomsTxt,
        sub === 'rooms' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
      this.buildSubDefenseBtn.setFillStyle(
        sub === 'defense' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.buildSubDefenseTxt,
        sub === 'defense' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
    }
    this.tabScrollOffsets.set('build', 0);
    this.applyActiveDrawerScroll();
    if (sub === 'defense' && this.lastHudState?.defenseSummary) {
      this.renderDefenseTabUI(this.lastHudState.defenseSummary);
    }
  }

  private buildTabBuild(): void {
    const c = this.add.container(0, 0);

    // 子分頁切換：建造設施 vs 陷阱與保安巡邏管理
    this.buildSubRoomsBtn = this.add.rectangle(12, 2, 202, 40, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.buildSubRoomsBtn.setOrigin(0, 0);
    this.buildSubRoomsBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.buildSubRoomsBtn);
    this.buildSubRoomsBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchBuildSubTab('rooms');
    });
    this.buildSubRoomsTxt = this.add
      .text(113, 22, '🏗 房間與陷阱', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.buildSubRoomsBtn);
    this.attachButtonBevel(this.buildSubRoomsBtn, this.buildSubRoomsTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(this.buildSubRoomsTxt);

    this.buildSubDefenseBtn = this.add.rectangle(222, 2, 202, 40, PALETTE_HEX.SLATE_BLUE, 1);
    this.buildSubDefenseBtn.setOrigin(0, 0);
    this.buildSubDefenseBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.buildSubDefenseBtn);
    this.buildSubDefenseBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchBuildSubTab('defense');
    });
    this.buildSubDefenseTxt = this.add
      .text(323, 22, '🛡 陷阱／巡邏', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.buildSubDefenseBtn);
    this.attachButtonBevel(this.buildSubDefenseBtn, this.buildSubDefenseTxt, c, PALETTE_HEX.CRIMSON_RED);
    c.add(this.buildSubDefenseTxt);

    // ===== 子頁 1：12 種地下房間 ＋ 3 種陷阱建造清單（可捲動） =====
    this.buildRoomsContainer = this.add.container(0, 48);
    ALL_ROOM_TOOLS.forEach((btn, idx) => {
      const y = idx * 48;
      const isTrap = btn.tool.startsWith('trap:');
      const rect = this.add.rectangle(12, y, 412, 42, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (!this.isPointerInDrawerViewport(pointer)) return;
        if (!pointer.wasTouch) {
          this.selectBuildDrawerTool(btn.tool);
        }
      });
      rect.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (!pointer.wasTouch || this.drawerTouchScrollMoved) return;
        if (!this.isPointerInDrawerViewport(pointer)) return;
        this.selectBuildDrawerTool(btn.tool);
      });
      const txt = this.add.text(24, y + 21, btn.label, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0, 0.5);
      this.buildRoomsContainer.add(rect);
      this.attachButtonBevel(
        rect,
        txt,
        this.buildRoomsContainer,
        isTrap ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT
      );
      this.buildRoomsContainer.add(txt);
      this.toolRects.set(btn.tool, rect);
      this.toolTexts.set(btn.tool, txt);
    });
    c.add(this.buildRoomsContainer);

    // ===== 子頁 2：陷阱補裝／升級 ＋ 保安巡邏路線配置 =====
    this.buildDefenseContainer = this.add.container(0, 48);
    this.buildDefenseContainer.setVisible(false);

    const trapHeaderWell = this.add.graphics();
    this.drawRecessedWell(trapHeaderWell, 12, 0, 412, 62, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.buildDefenseContainer.add(trapHeaderWell);

    this.trapSummaryText = this.add.text(20, 8, '陷阱：0/20｜耗盡：0｜總補裝費：0 萬', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 6,
      wordWrap: { width: 396 },
    });
    this.buildDefenseContainer.add(this.trapSummaryText);

    this.rearmAllTrapsBtn = this.add.rectangle(12, 68, 266, 40, PALETTE_HEX.EMERALD_GREEN, 1);
    this.rearmAllTrapsBtn.setOrigin(0, 0);
    this.rearmAllTrapsBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.rearmAllTrapsBtn);
    this.rearmAllTrapsBtn.on('pointerdown', () => {
      this.game.events.emit('trap:rearmAll');
    });
    this.rearmAllTrapsTxt = this.add
      .text(145, 88, '🔧 一鍵補裝全部陷阱', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.buildDefenseContainer.add(this.rearmAllTrapsBtn);
    this.attachButtonBevel(
      this.rearmAllTrapsBtn,
      this.rearmAllTrapsTxt,
      this.buildDefenseContainer,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.buildDefenseContainer.add(this.rearmAllTrapsTxt);

    // 陷阱分頁切換（◀ 1/1 ▶）
    const prevPageBtn = this.add.rectangle(284, 68, 40, 40, PALETTE_HEX.SLATE_BLUE, 1).setOrigin(0, 0);
    prevPageBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(prevPageBtn);
    prevPageBtn.on('pointerdown', () => {
      if (this.trapPageIndex > 0) {
        this.trapPageIndex -= 1;
        audioSystem.playSfx('click');
        if (this.lastHudState?.defenseSummary) {
          this.renderDefenseTabUI(this.lastHudState.defenseSummary);
        }
      }
    });
    const prevPageTxt = this.add
      .text(304, 88, '◀', { fontFamily: UI_FONT_FAMILY, fontSize: '14px', color: PALETTE.PURE_WHITE })
      .setOrigin(0.5, 0.5);

    this.trapPageText = this.add
      .text(354, 88, '1/1', { fontFamily: UI_FONT_FAMILY, fontSize: '14px', color: PALETTE.SILVER_MIST })
      .setOrigin(0.5, 0.5);

    const nextPageBtn = this.add.rectangle(384, 68, 40, 40, PALETTE_HEX.SLATE_BLUE, 1).setOrigin(0, 0);
    nextPageBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(nextPageBtn);
    nextPageBtn.on('pointerdown', () => {
      const total = this.lastHudState?.defenseSummary?.traps.length ?? 0;
      const maxPage = Math.max(0, Math.ceil(total / 5) - 1);
      if (this.trapPageIndex < maxPage) {
        this.trapPageIndex += 1;
        audioSystem.playSfx('click');
        if (this.lastHudState?.defenseSummary) {
          this.renderDefenseTabUI(this.lastHudState.defenseSummary);
        }
      }
    });
    const nextPageTxt = this.add
      .text(404, 88, '▶', { fontFamily: UI_FONT_FAMILY, fontSize: '14px', color: PALETTE.PURE_WHITE })
      .setOrigin(0.5, 0.5);
    this.buildDefenseContainer.add([prevPageBtn, prevPageTxt, this.trapPageText, nextPageBtn, nextPageTxt]);

    this.trapEmptyText = this.add.text(
      20,
      124,
      '尚未部署陷阱。\n請切回「房間與陷阱」於地下走廊放置陷阱。\n（提示：亦可用 [R] 修理工具直接點擊陷阱補裝）',
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.SILVER_MIST,
        lineSpacing: 7,
        wordWrap: { width: 396 },
      }
    );
    this.buildDefenseContainer.add(this.trapEmptyText);

    this.trapRowUis = [];
    for (let i = 0; i < 5; i += 1) {
      const ry = 116 + i * 52;
      const rowC = this.add.container(12, ry).setVisible(false);
      const rowBg = this.add
        .rectangle(0, 0, 412, 46, PALETTE_HEX.DEEP_NAVY, 0.92)
        .setOrigin(0, 0)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.8);
      const infoText = this.add
        .text(10, 23, '', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0, 0.5);

      const rearmBtn = this.add
        .rectangle(244, 3, 78, 40, PALETTE_HEX.AMBER_ORANGE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(rearmBtn);
      const rearmTxt = this.add
        .text(283, 23, '補裝', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          color: PALETTE.VOID_BLACK,
        })
        .setOrigin(0.5, 0.5);

      const upgradeBtn = this.add
        .rectangle(328, 3, 78, 40, PALETTE_HEX.CYBER_CYAN, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(upgradeBtn);
      const upgradeTxt = this.add
        .text(367, 23, '升級', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          color: PALETTE.VOID_BLACK,
        })
        .setOrigin(0.5, 0.5);

      const rowEntry = {
        container: rowC,
        infoText,
        rearmBtn,
        rearmTxt,
        upgradeBtn,
        upgradeTxt,
        trapId: -1,
      };
      rearmBtn.on('pointerdown', () => {
        if (rowEntry.trapId > 0) this.game.events.emit('trap:rearm', rowEntry.trapId);
      });
      upgradeBtn.on('pointerdown', () => {
        if (rowEntry.trapId > 0) this.game.events.emit('trap:upgrade', rowEntry.trapId);
      });

      rowC.add([rowBg, infoText, rearmBtn, rearmTxt, upgradeBtn, upgradeTxt]);
      this.buildDefenseContainer.add(rowC);
      this.trapRowUis.push(rowEntry);
    }

    // ===== 下半部：保安巡邏路線設定區 =====
    const patrolHeaderWell = this.add.graphics();
    this.drawRecessedWell(patrolHeaderWell, 12, 384, 412, 42, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.buildDefenseContainer.add(patrolHeaderWell);

    this.patrolSummaryText = this.add
      .text(20, 405, '🛡 保安巡邏路線（點擊樓層可自訂跨層巡防）', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);
    this.buildDefenseContainer.add(this.patrolSummaryText);

    this.patrolRowUis = [];
    for (let i = 0; i < 3; i += 1) {
      const py = 434 + i * 110;
      const pC = this.add.container(12, py).setVisible(false);
      const pBg = this.add
        .rectangle(0, 0, 412, 102, PALETTE_HEX.DEEP_NAVY, 0.92)
        .setOrigin(0, 0)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
      const titleText = this.add.text(10, 8, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.GOLD_BRIGHT,
      });
      const routeText = this.add.text(10, 32, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        color: PALETTE.SILVER_MIST,
      });
      const presetBtn = this.add
        .rectangle(296, 8, 108, 36, PALETTE_HEX.SLATE_BLUE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(presetBtn);
      const presetTxt = this.add
        .text(350, 26, '切換路線', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);

      const floorBtns: Array<{
        floor: number;
        rect: Phaser.GameObjects.Rectangle;
        txt: Phaser.GameObjects.Text;
      }> = [];

      const pEntry = {
        container: pC,
        titleText,
        routeText,
        presetBtn,
        presetTxt,
        floorBtns,
        roomId: 0,
      };
      presetBtn.on('pointerdown', () => {
        this.game.events.emit('patrol:cyclePreset', pEntry.roomId);
      });

      pC.add([pBg, titleText, routeText, presetBtn, presetTxt]);

      for (let f = 1; f <= 6; f += 1) {
        const fx = 10 + (f - 1) * 66;
        const fRect = this.add
          .rectangle(fx, 56, 60, 40, PALETTE_HEX.SLATE_BLUE, 1)
          .setOrigin(0, 0)
          .setInteractive({ useHandCursor: true });
        this.bindUiHover(fRect);
        const fTxt = this.add
          .text(fx + 30, 76, `B${f}`, {
            fontFamily: UI_FONT_FAMILY,
            fontSize: '14px',
            color: PALETTE.PURE_WHITE,
          })
          .setOrigin(0.5, 0.5);
        const floorNum = f;
        fRect.on('pointerdown', () => {
          this.game.events.emit('patrol:toggleFloor', {
            roomId: pEntry.roomId,
            floor: floorNum,
          });
        });
        floorBtns.push({ floor: floorNum, rect: fRect, txt: fTxt });
        pC.add([fRect, fTxt]);
      }

      this.buildDefenseContainer.add(pC);
      this.patrolRowUis.push(pEntry);
    }

    c.add(this.buildDefenseContainer);

    this.drawerViewportContainer.add(c);
    this.tabContainers.set('build', c);
  }

  private renderDefenseTabUI(def: DefenseSummaryHud): void {
    const traps = def.traps;
    this.setCrispText(
      this.trapSummaryText,
      `已部署陷阱：${traps.length}/20｜已耗盡：${def.depletedTrapCount}｜待補裝：${def.damagedTrapCount}\n` +
        `全部補裝費用：${def.totalRearmCost.toLocaleString()} 萬（[R]修理亦可直接點陷阱）`
    );

    const canRearmAll = def.damagedTrapCount > 0;
    this.rearmAllTrapsBtn.setFillStyle(
      canRearmAll ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.ROCK_DARK,
      1
    );
    this.setCrispText(
      this.rearmAllTrapsTxt,
      canRearmAll
        ? `🔧 一鍵補裝全部 (${def.totalRearmCost.toLocaleString()}萬)`
        : '🔧 全部陷阱已滿裝填'
    );
    this.setCrispTextColor(
      this.rearmAllTrapsTxt,
      canRearmAll ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST
    );

    const totalPages = Math.max(1, Math.ceil(traps.length / 5));
    if (this.trapPageIndex >= totalPages) this.trapPageIndex = totalPages - 1;
    this.setCrispText(this.trapPageText, `${this.trapPageIndex + 1}/${totalPages}`);
    this.trapEmptyText.setVisible(traps.length === 0);

    const startIdx = this.trapPageIndex * 5;
    for (let i = 0; i < this.trapRowUis.length; i += 1) {
      const row = this.trapRowUis[i]!;
      const item = traps[startIdx + i];
      if (!item) {
        row.container.setVisible(false);
        row.trapId = -1;
        continue;
      }
      row.container.setVisible(true);
      row.trapId = item.id;
      const statusTag =
        item.charges <= 0
          ? '耗盡!'
          : `${item.charges}/${item.maxCharges}次`;
      this.setCrispText(
        row.infoText,
        `${item.name} Lv.${item.level} (B${item.ty}) ${statusTag}`
      );
      this.setCrispTextColor(
        row.infoText,
        item.charges <= 0
          ? PALETTE.CRIMSON_RED
          : item.charges < item.maxCharges
            ? PALETTE.AMBER_ORANGE
            : PALETTE.PURE_WHITE
      );

      const needsRearm = item.charges < item.maxCharges;
      row.rearmBtn.setFillStyle(
        needsRearm ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.ROCK_DARK,
        1
      );
      this.setCrispText(row.rearmTxt, needsRearm ? `補${item.rearmCost}` : '滿載');
      this.setCrispTextColor(
        row.rearmTxt,
        needsRearm ? PALETTE.VOID_BLACK : PALETTE.STEEL_GRAY
      );

      const canUpg = item.upgradeCost !== null;
      row.upgradeBtn.setFillStyle(
        canUpg ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.ROCK_DARK,
        1
      );
      this.setCrispText(
        row.upgradeTxt,
        canUpg ? `升${item.upgradeCost}` : `Lv.${item.maxLevel}滿`
      );
      this.setCrispTextColor(
        row.upgradeTxt,
        canUpg ? PALETTE.VOID_BLACK : PALETTE.GOLD_BRIGHT
      );
    }

    this.setCrispText(
      this.patrolSummaryText,
      `🛡 保安室：${def.securityRoomCount} 間｜巡邏隊：${def.patrolRoutes.length} 組（跨層自動攔截）`
    );

    for (let i = 0; i < this.patrolRowUis.length; i += 1) {
      const row = this.patrolRowUis[i]!;
      const pItem = def.patrolRoutes[i];
      if (!pItem) {
        row.container.setVisible(false);
        continue;
      }
      row.container.setVisible(true);
      row.roomId = pItem.roomId;
      this.setCrispText(row.titleText, `${pItem.label}｜巡邏兵 ${pItem.activeSoldiers} 名`);
      this.setCrispText(
        row.routeText,
        `模式：${pItem.presetLabel}｜樓層：${pItem.floorsLabel}`
      );
      for (let b = 0; b < row.floorBtns.length; b += 1) {
        const fb = row.floorBtns[b]!;
        const active = pItem.floors.includes(fb.floor);
        const excavated = def.availableFloors.includes(fb.floor);
        fb.rect.setFillStyle(
          active
            ? PALETTE_HEX.GOLD_BRIGHT
            : excavated
              ? PALETTE_HEX.SLATE_BLUE
              : PALETTE_HEX.ROCK_DARK,
          active ? 1 : excavated ? 0.95 : 0.45
        );
        this.setCrispTextColor(
          fb.txt,
          active ? PALETTE.VOID_BLACK : excavated ? PALETTE.PURE_WHITE : PALETTE.STEEL_GRAY
        );
      }
    }
  }

  /**
   * 地下侵入警報橫幅（紅警閃爍燈＋入侵人數／警戒樓層＋鏡頭定位按鈕）
   */
  private createInvasionAlarmBanner(): void {
    const w = 760;
    this.invasionAlarmBanner = this.add.container(0, 0);
    this.invasionAlarmBanner.setDepth(9850);
    this.invasionAlarmBanner.setVisible(false);

    this.invasionAlarmBg = this.add.graphics();
    this.redrawInvasionAlarmBg(false);

    this.invasionAlarmLedL = this.add.circle(-w / 2 + 20, 0, 7, PALETTE_HEX.CRIMSON_RED, 1);
    this.invasionAlarmLedR = this.add.circle(w / 2 - 20, 0, 7, PALETTE_HEX.CRIMSON_RED, 1);

    this.invasionAlarmTitleText = this.add
      .text(-w / 2 + 38, -13, '🚨 地下侵入警報！', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '16.5px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.5,
      })
      .setOrigin(0, 0.5);

    this.invasionAlarmDetailText = this.add
      .text(-w / 2 + 38, 14, '入侵者：0 名 ｜ 警戒樓層：B1', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.3,
      })
      .setOrigin(0, 0.5);

    this.invasionAlarmDefendBtn = this.add
      .rectangle(w / 2 - 234, 0, 138, 42, PALETTE_HEX.EMERALD_GREEN, 1)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.invasionAlarmDefendBtn);
    this.invasionAlarmDefendBtn.on('pointerdown', () => {
      this.game.events.emit('defense:rallyUnderground');
    });
    this.invasionAlarmDefendTxt = this.add
      .text(w / 2 - 234, 0, '🛡 [I] 一鍵迎擊', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.invasionAlarmCamBtn = this.add
      .rectangle(w / 2 - 86, 0, 136, 42, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.invasionAlarmCamBtn);
    this.invasionAlarmCamBtn.on('pointerdown', () => {
      this.game.events.emit('camera:focusUndergroundInvasion');
    });
    this.invasionAlarmCamTxt = this.add
      .text(w / 2 - 86, 0, '🎥 定位至 B1', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.invasionAlarmBanner.add([
      this.invasionAlarmBg,
      this.invasionAlarmLedL,
      this.invasionAlarmLedR,
      this.invasionAlarmTitleText,
      this.invasionAlarmDetailText,
      this.invasionAlarmDefendBtn,
      this.invasionAlarmCamBtn,
    ]);
    this.attachButtonBevel(
      this.invasionAlarmDefendBtn,
      this.invasionAlarmDefendTxt,
      this.invasionAlarmBanner,
      PALETTE_HEX.CYBER_CYAN
    );
    this.attachButtonBevel(
      this.invasionAlarmCamBtn,
      this.invasionAlarmCamTxt,
      this.invasionAlarmBanner,
      PALETTE_HEX.CRIMSON_RED
    );
    this.invasionAlarmBanner.add([this.invasionAlarmDefendTxt, this.invasionAlarmCamTxt]);
  }

  private redrawInvasionAlarmBg(commandBreached: boolean): void {
    if (!this.invasionAlarmBg) return;
    const w = 760;
    const h = 68;
    const g = this.invasionAlarmBg;
    g.clear();
    this.drawMetalPanel(g, -w / 2, -h / 2, w, h, {
      baseColor: commandBreached ? 0x3b0b12 : PALETTE_HEX.DEEP_NAVY,
      alpha: 0.94,
      rivets: true,
      hazardTop: true,
      hazardColor: commandBreached ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CRIMSON_RED,
      accentBorder: PALETTE_HEX.CRIMSON_RED,
    });
  }

  private renderInvasionAlarmBanner(alarm: InvasionAlarmHudState | undefined): void {
    if (!this.invasionAlarmBanner) return;
    if (
      !alarm ||
      !alarm.active ||
      this.photoModeActive ||
      this.bossIntroOverlay?.isActive() ||
      this.chapterTransitionOverlay?.isActive() ||
      this.waveWarningContainer?.visible
    ) {
      this.invasionAlarmBanner.setVisible(false);
      return;
    }

    if (this.invasionAlarmCommandState !== alarm.commandBreached) {
      this.invasionAlarmCommandState = alarm.commandBreached;
      this.redrawInvasionAlarmBg(alarm.commandBreached);
    }

    const floorsStr =
      alarm.floors.length > 0 ? alarm.floors.map((f) => `B${f}`).join('・') : `B${alarm.deepestFloor}`;
    this.setCrispText(
      this.invasionAlarmTitleText,
      alarm.commandBreached
        ? '🚨 緊急紅警！司令室遭突入！'
        : '🚨 地下侵入警報 — 敵軍突破地底防線！'
    );
    this.setCrispText(
      this.invasionAlarmDetailText,
      `侵入者：${alarm.invaderCount} 名 ｜ 警戒樓層：${floorsStr}（最深 B${alarm.deepestFloor}）`
    );
    this.setCrispText(this.invasionAlarmCamTxt, `🎥 定位 B${alarm.deepestFloor}`);
    this.invasionAlarmBanner.setVisible(true);
  }

  private buildTabSurface(): void {
    const c = this.add.container(0, 0);
    const summaryWell = this.add.graphics();
    this.drawRecessedWell(summaryWell, 12, 2, 412, 76, PALETTE_HEX.VOID_BLACK, 0.92, true);
    c.add(summaryWell);
    this.surfaceSummaryText = this.add.text(20, 10, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 7,
      letterSpacing: 0.4,
      wordWrap: { width: 396 },
    });
    c.add(this.surfaceSummaryText);

    const surfaceBtns: Array<{ id: SurfaceFacilityId; label: string }> = [
      { id: 'farm', label: '建 農田   (1000萬｜左區・每5日+500t)' },
      { id: 'dept_store', label: '建 百貨店 (500萬｜中區・日賺450萬)' },
      { id: 'broadcast', label: '建 放送局 (2.5萬萬｜中區・百貨+50%)' },
      { id: 'hotel', label: '建 旅館   (600萬｜右區・日賺500萬)' },
      { id: 'hospital', label: '建 醫院   (2.5萬萬｜右區・日賺1200萬)' },
      { id: 'onsen', label: '建 溫泉   (10萬萬｜右區・第3關解鎖)' },
    ];
    surfaceBtns.forEach((b, idx) => {
      const y = 84 + idx * 42;
      const r = this.add.rectangle(12, y, 412, 36, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('facility:buildSurface', b.id));
      const txt = this.add.text(24, y + 18, b.label, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0, 0.5);
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.EMERALD_GREEN);
      c.add(txt);
    });

    const delSurf = this.add.rectangle(12, 340, 412, 38, PALETTE_HEX.ROCK_DARK, 1);
    delSurf.setOrigin(0, 0);
    delSurf.setInteractive({ useHandCursor: true });
    this.bindUiHover(delSurf);
    delSurf.on('pointerdown', () => this.game.events.emit('facility:demolishSurface'));
    const delSurfTxt = this.add.text(24, 359, '拆除指定地上偽裝設施（點地面選擇）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    c.add(delSurf);
    this.attachButtonBevel(delSurf, delSurfTxt, c, PALETTE_HEX.CRIMSON_RED);
    c.add(delSurfTxt);

    c.add(
      this.add.text(14, 388, '防禦砲台（上限 10 座）', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15.5px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.5,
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
      const y = 412 + idx * 48;
      const r = this.add.rectangle(12, y, 412, 42, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('facility:buildTurret', b.id));
      const txt = this.add.text(24, y + 21, b.label, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0, 0.5);
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.AMBER_ORANGE);
      c.add(txt);
    });

    const delTur = this.add.rectangle(12, 656, 412, 42, PALETTE_HEX.ROCK_DARK, 1);
    delTur.setOrigin(0, 0);
    delTur.setInteractive({ useHandCursor: true });
    this.bindUiHover(delTur);
    delTur.on('pointerdown', () => this.game.events.emit('facility:demolishTurret'));
    const delTurTxt = this.add.text(24, 677, '拆除最後一座砲台', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    c.add(delTur);
    this.attachButtonBevel(delTur, delTurTxt, c, PALETTE_HEX.CRIMSON_RED);
    c.add(delTurTxt);

    this.drawerViewportContainer.add(c);
    this.tabContainers.set('surface', c);
  }

  private switchResearchSubTab(sub: ResearchSubTabId): void {
    this.researchSubTab = sub;
    if (this.manageTechTreeContainer) this.manageTechTreeContainer.setVisible(sub === 'tree');
    if (this.equipmentContainer) this.equipmentContainer.setVisible(sub === 'equipment');
    if (this.legacyResearchContainer) this.legacyResearchContainer.setVisible(sub === 'legacy');
    if (this.researchSubTreeBtn && this.researchSubEquipBtn && this.researchSubLegacyBtn) {
      this.researchSubTreeBtn.setFillStyle(
        sub === 'tree' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.researchSubTreeTxt,
        sub === 'tree' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
      this.researchSubEquipBtn.setFillStyle(
        sub === 'equipment' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.researchSubEquipTxt,
        sub === 'equipment' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
      this.researchSubLegacyBtn.setFillStyle(
        sub === 'legacy' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.researchSubLegacyTxt,
        sub === 'legacy' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
    }
    this.tabScrollOffsets.set('research', 0);
    this.applyActiveDrawerScroll();
    if (sub === 'equipment' && this.lastHudState) {
      this.renderEquipmentUI(this.lastHudState);
    }
  }

  private buildTabResearch(): void {
    const c = this.add.container(0, 0);
    const summaryWell = this.add.graphics();
    this.drawRecessedWell(summaryWell, 12, 2, 412, 124, PALETTE_HEX.VOID_BLACK, 0.92, true);
    c.add(summaryWell);
    this.researchSummaryText = this.add.text(20, 10, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.CYBER_CYAN,
      lineSpacing: 6,
      letterSpacing: 0.3,
      wordWrap: { width: 396 },
    });
    c.add(this.researchSummaryText);

    // 子分頁切換：科技樹 vs 裝備模組 vs 專項研究與生產
    this.researchSubTreeBtn = this.add.rectangle(12, 134, 132, 40, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.researchSubTreeBtn.setOrigin(0, 0);
    this.researchSubTreeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.researchSubTreeBtn);
    this.researchSubTreeBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchResearchSubTab('tree');
    });
    this.researchSubTreeTxt = this.add
      .text(78, 154, '🌳 科技樹', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.researchSubTreeBtn);
    this.attachButtonBevel(this.researchSubTreeBtn, this.researchSubTreeTxt, c, PALETTE_HEX.CYBER_CYAN);
    c.add(this.researchSubTreeTxt);

    this.researchSubEquipBtn = this.add.rectangle(150, 134, 136, 40, PALETTE_HEX.SLATE_BLUE, 1);
    this.researchSubEquipBtn.setOrigin(0, 0);
    this.researchSubEquipBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.researchSubEquipBtn);
    this.researchSubEquipBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchResearchSubTab('equipment');
    });
    this.researchSubEquipTxt = this.add
      .text(218, 154, '⚙ 裝備模組', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.researchSubEquipBtn);
    this.attachButtonBevel(this.researchSubEquipBtn, this.researchSubEquipTxt, c, PALETTE_HEX.AMBER_ORANGE);
    c.add(this.researchSubEquipTxt);

    this.researchSubLegacyBtn = this.add.rectangle(292, 134, 132, 40, PALETTE_HEX.SLATE_BLUE, 1);
    this.researchSubLegacyBtn.setOrigin(0, 0);
    this.researchSubLegacyBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.researchSubLegacyBtn);
    this.researchSubLegacyBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchResearchSubTab('legacy');
    });
    this.researchSubLegacyTxt = this.add
      .text(358, 154, '🔬 專項生產', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.researchSubLegacyBtn);
    this.attachButtonBevel(this.researchSubLegacyBtn, this.researchSubLegacyTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(this.researchSubLegacyTxt);

    // ===== 子頁 1：可視化科技樹（兵器／防禦／經營 × 4 階） =====
    this.manageTechTreeContainer = this.add.container(0, 182);
    const colXs = [12, 153, 294];
    const colW = 130;

    MANAGE_TECH_BRANCHES.forEach((branch, colIdx) => {
      const cx = colXs[colIdx] ?? 12;
      const hdr = this.add
        .text(cx + colW / 2, 10, branch.name, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          color: branch.accentCss,
        })
        .setOrigin(0.5, 0.5);
      this.manageTechTreeContainer.add(hdr);
    });

    this.manageTechTreeLinesGraphics = this.add.graphics();
    this.manageTechTreeContainer.add(this.manageTechTreeLinesGraphics);

    MANAGE_TECH_TREE_NODES.forEach((node) => {
      const colIdx = MANAGE_TECH_BRANCHES.findIndex((b) => b.id === node.branch);
      const x = colXs[colIdx] ?? 12;
      const y = 26 + (node.tier - 1) * 64;
      const rect = this.add.rectangle(x, y, colW, 52, PALETTE_HEX.DEEP_NAVY, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        if (this.selectedManageTechNodeId === node.id) {
          this.game.events.emit('manage-tech:unlock', node.id);
        } else {
          this.selectedManageTechNodeId = node.id;
          audioSystem.playSfx('click');
          if (this.lastHudState) {
            this.renderManageTechTreeUI(this.lastHudState);
          }
        }
      });

      const txt = this.add
        .text(x + colW / 2, y + 26, `🔒 ${node.shortName}\n${node.rpCost}RP/${node.fundsCost}萬`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          color: PALETTE.SILVER_MIST,
          align: 'center',
          lineSpacing: 4,
        })
        .setOrigin(0.5, 0.5);

      this.manageTechTreeContainer.add([rect, txt]);
      this.manageTechNodeRects.set(node.id, rect);
      this.manageTechNodeTexts.set(node.id, txt);
    });

    const detailWell = this.add.graphics();
    this.drawRecessedWell(detailWell, 12, 284, 412, 146, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageTechTreeContainer.add(detailWell);

    this.manageTechDetailText = this.add.text(20, 292, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.PURE_WHITE,
      wordWrap: { width: 396 },
      lineSpacing: 5,
    });
    this.manageTechTreeContainer.add(this.manageTechDetailText);

    this.manageTechUnlockBtnRect = this.add.rectangle(12, 438, 412, 42, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.manageTechUnlockBtnRect.setOrigin(0, 0);
    this.manageTechUnlockBtnRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.manageTechUnlockBtnRect);
    this.manageTechUnlockBtnRect.on('pointerdown', () => {
      this.game.events.emit('manage-tech:unlock', this.selectedManageTechNodeId);
    });
    this.manageTechUnlockBtnText = this.add
      .text(218, 459, '解鎖選定科技', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.manageTechTreeContainer.add(this.manageTechUnlockBtnRect);
    this.attachButtonBevel(
      this.manageTechUnlockBtnRect,
      this.manageTechUnlockBtnText,
      this.manageTechTreeContainer,
      PALETTE_HEX.CYBER_CYAN
    );
    this.manageTechTreeContainer.add(this.manageTechUnlockBtnText);

    const bonusWell = this.add.graphics();
    this.drawRecessedWell(bonusWell, 12, 488, 412, 80, PALETTE_HEX.VOID_BLACK, 0.9, false);
    this.manageTechTreeContainer.add(bonusWell);
    this.manageTechBonusesText = this.add.text(20, 496, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    this.manageTechTreeContainer.add(this.manageTechBonusesText);
    c.add(this.manageTechTreeContainer);

    // ===== 子頁 2：升級裝備橫擴模組（英雄／巨機／砲台，各 4 件，可裝備／卸下／數值比較） =====
    this.equipmentContainer = this.add.container(0, 182);
    const catXs = [12, 150, 292];
    const catWs = [132, 136, 132];
    EQUIPMENT_CATEGORY_ORDER.forEach((catId, idx) => {
      const meta = EQUIPMENT_CATEGORIES[catId];
      const bx = catXs[idx] ?? 12;
      const bw = catWs[idx] ?? 132;
      const r = this.add.rectangle(bx, 0, bw, 38, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.activeEquipCategory = catId;
        const catItems = getEquipmentByCategory(catId);
        const equippedId = this.lastHudState?.equipment?.equipped[catId];
        this.selectedEquipmentId = equippedId ?? catItems[0]?.id ?? this.selectedEquipmentId;
        if (this.lastHudState) {
          this.renderEquipmentUI(this.lastHudState);
        }
      });
      const txt = this.add
        .text(bx + bw / 2, 19, `${meta.icon} ${meta.shortLabel}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.equipmentContainer.add(r);
      this.attachButtonBevel(r, txt, this.equipmentContainer, meta.accentHex);
      this.equipmentContainer.add(txt);
      this.equipCatBtnRects.set(catId, r);
      this.equipCatBtnTexts.set(catId, txt);
    });

    // 目前裝備狀態條＋快速卸下掣
    const curWell = this.add.graphics();
    this.drawRecessedWell(curWell, 12, 46, 322, 44, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.equipmentContainer.add(curWell);
    this.equipCurrentText = this.add.text(20, 56, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.GOLD_BRIGHT,
      wordWrap: { width: 306 },
    });
    this.equipmentContainer.add(this.equipCurrentText);

    this.equipUnequipBtnRect = this.add.rectangle(340, 46, 84, 44, PALETTE_HEX.CRIMSON_RED, 1);
    this.equipUnequipBtnRect.setOrigin(0, 0);
    this.equipUnequipBtnRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.equipUnequipBtnRect);
    this.equipUnequipBtnRect.on('pointerdown', () => {
      this.game.events.emit('equipment:unequip', this.activeEquipCategory);
    });
    this.equipUnequipBtnText = this.add
      .text(382, 68, '卸下', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.equipmentContainer.add(this.equipUnequipBtnRect);
    this.attachButtonBevel(
      this.equipUnequipBtnRect,
      this.equipUnequipBtnText,
      this.equipmentContainer,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.equipmentContainer.add(this.equipUnequipBtnText);

    // 4 件裝備卡片（2×2 網格）
    this.equipCardSlots = [];
    for (let i = 0; i < 4; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = col === 0 ? 12 : 223;
      const cy = 98 + row * 70;
      const rect = this.add.rectangle(cx, cy, 201, 62, PALETTE_HEX.DEEP_NAVY, 1);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      const slotIdx = i;
      rect.on('pointerdown', () => {
        const slot = this.equipCardSlots[slotIdx];
        if (!slot || !slot.itemId) return;
        if (this.selectedEquipmentId === slot.itemId) {
          const eqState = this.lastHudState?.equipment;
          const isUnlocked = Boolean(eqState?.unlockedIds.includes(slot.itemId));
          const isEquipped = eqState?.equipped[this.activeEquipCategory] === slot.itemId;
          if (isEquipped) {
            this.game.events.emit('equipment:unequip', this.activeEquipCategory);
          } else if (isUnlocked) {
            this.game.events.emit('equipment:equip', slot.itemId);
          } else {
            this.game.events.emit('equipment:unlock', slot.itemId);
          }
        } else {
          this.selectedEquipmentId = slot.itemId;
          audioSystem.playSfx('click');
          if (this.lastHudState) {
            this.renderEquipmentUI(this.lastHudState);
          }
        }
      });
      const txt = this.add
        .text(cx + 100, cy + 31, '', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          color: PALETTE.PURE_WHITE,
          align: 'center',
          lineSpacing: 4,
          wordWrap: { width: 192 },
        })
        .setOrigin(0.5, 0.5);
      this.equipmentContainer.add([rect, txt]);
      this.equipCardSlots.push({ rect, text: txt, itemId: '' });
    }

    // 數值比較與詳細說明區
    const equipDetailWell = this.add.graphics();
    this.drawRecessedWell(equipDetailWell, 12, 240, 412, 206, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.equipmentContainer.add(equipDetailWell);
    this.equipDetailText = this.add.text(20, 248, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    this.equipmentContainer.add(this.equipDetailText);

    // 主動作掣：研發並裝備／裝備／卸下
    this.equipActionBtnRect = this.add.rectangle(12, 454, 412, 44, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.equipActionBtnRect.setOrigin(0, 0);
    this.equipActionBtnRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.equipActionBtnRect);
    this.equipActionBtnRect.on('pointerdown', () => {
      const item = getEquipmentById(this.selectedEquipmentId);
      if (!item) return;
      const eqState = this.lastHudState?.equipment;
      const isUnlocked = Boolean(eqState?.unlockedIds.includes(item.id));
      const isEquipped = eqState?.equipped[item.category] === item.id;
      if (isEquipped) {
        this.game.events.emit('equipment:unequip', item.category);
      } else if (isUnlocked) {
        this.game.events.emit('equipment:equip', item.id);
      } else {
        this.game.events.emit('equipment:unlock', item.id);
      }
    });
    this.equipActionBtnText = this.add
      .text(218, 476, '研發並裝備', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.equipmentContainer.add(this.equipActionBtnRect);
    this.attachButtonBevel(
      this.equipActionBtnRect,
      this.equipActionBtnText,
      this.equipmentContainer,
      PALETTE_HEX.CYBER_CYAN
    );
    this.equipmentContainer.add(this.equipActionBtnText);

    // 三類裝備總覽
    const equipOverviewWell = this.add.graphics();
    this.drawRecessedWell(equipOverviewWell, 12, 506, 412, 68, PALETTE_HEX.VOID_BLACK, 0.9, false);
    this.equipmentContainer.add(equipOverviewWell);
    this.equipOverviewText = this.add.text(20, 514, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    this.equipmentContainer.add(this.equipOverviewText);
    c.add(this.equipmentContainer);

    // ===== 子頁 2：傳統專項研究與工場生產排程（固定高度零捲動偏移，防誤排） =====
    this.legacyResearchContainer = this.add.container(0, 182);
    RESEARCH_CATALOG.forEach((p, idx) => {
      const y = idx * 38;
      const r = this.add.rectangle(12, y, 412, 34, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('research:start', p.id));
      if (idx === 0) {
        this.firstResearchBtnRect = r;
      }
      const txt = this.add.text(22, y + 17, `研發 ${p.name} (${p.requiredDoctors}博/${p.cost}萬)`, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.25,
      }).setOrigin(0, 0.5);
      this.legacyResearchContainer.add(r);
      this.attachButtonBevel(r, txt, this.legacyResearchContainer, PALETTE_HEX.CYBER_CYAN);
      this.legacyResearchContainer.add(txt);
    });

    const prodHeaderY = RESEARCH_CATALOG.length * 38 + 6;
    this.legacyResearchContainer.add(
      this.add.text(14, prodHeaderY, '工場生產排程（每間輔動力 -2h｜早期保底 ≥85%・首彈 1 日內到帳）', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12.5px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.2,
      })
    );
    this.legacyResearchContainer.add(
      this.add.text(14, prodHeaderY + 18, '💡 增聘工程師／清潔（管理→聘用）可推上 100% 滿效產能', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '11.5px',
        color: PALETTE.SILVER_MIST,
      })
    );

    const prodBtns = [
      { id: 'food_ration_30', label: '排程 壓縮軍糧 +30t (80萬/24h)' },
      { id: 'ammo_mg', label: '排程 機關砲彈 +30發 (300萬/首批1日內)' },
      { id: 'merch_auto', label: '排程 陣營原創商品 (補貨至倉庫)' },
    ];
    prodBtns.forEach((b, idx) => {
      const y = prodHeaderY + 38 + idx * 42;
      const r = this.add.rectangle(12, y, 412, 36, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('production:enqueue', b.id));
      const txt = this.add.text(22, y + 18, b.label, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.3,
      }).setOrigin(0, 0.5);
      this.legacyResearchContainer.add(r);
      this.attachButtonBevel(r, txt, this.legacyResearchContainer, PALETTE_HEX.GOLD_BRIGHT);
      this.legacyResearchContainer.add(txt);
    });
    c.add(this.legacyResearchContainer);

    this.switchResearchSubTab('tree');
    this.drawerViewportContainer.add(c);
    this.tabContainers.set('research', c);
  }

  private switchManageSubTab(sub: ManageSubTabId): void {
    this.manageSubTab = sub;
    if (this.manageHiringContainer) this.manageHiringContainer.setVisible(sub === 'hiring');
    if (this.manageOverviewContainer) this.manageOverviewContainer.setVisible(sub === 'overview');
    if (this.manageBondsContainer) this.manageBondsContainer.setVisible(sub === 'bonds');
    if (this.manageLifeContainer) this.manageLifeContainer.setVisible(sub === 'life');
    if (
      this.manageSubHiringBtn &&
      this.manageSubOverviewBtn &&
      this.manageSubBondsBtn &&
      this.manageSubLifeBtn
    ) {
      this.manageSubHiringBtn.setFillStyle(
        sub === 'hiring' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.manageSubHiringTxt,
        sub === 'hiring' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
      this.manageSubOverviewBtn.setFillStyle(
        sub === 'overview' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.manageSubOverviewTxt,
        sub === 'overview' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
      this.manageSubBondsBtn.setFillStyle(
        sub === 'bonds' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.manageSubBondsTxt,
        sub === 'bonds' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
      this.manageSubLifeBtn.setFillStyle(
        sub === 'life' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(
        this.manageSubLifeTxt,
        sub === 'life' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
    }
    this.tabScrollOffsets.set('manage', 0);
    this.applyActiveDrawerScroll();
  }

  private buildTabManage(): void {
    const c = this.add.container(0, 0);

    // 管理子分頁切換：聘用 vs 帳簿 vs 羈絆 vs 生活（四掣並排）
    this.manageSubHiringBtn = this.add.rectangle(12, 2, 100, 40, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.manageSubHiringBtn.setOrigin(0, 0);
    this.manageSubHiringBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.manageSubHiringBtn);
    this.manageSubHiringBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchManageSubTab('hiring');
    });
    this.manageSubHiringTxt = this.add
      .text(62, 22, '👥 聘用', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.manageSubHiringBtn);
    this.attachButtonBevel(
      this.manageSubHiringBtn,
      this.manageSubHiringTxt,
      c,
      PALETTE_HEX.CYBER_CYAN
    );
    c.add(this.manageSubHiringTxt);

    this.manageSubOverviewBtn = this.add.rectangle(116, 2, 100, 40, PALETTE_HEX.SLATE_BLUE, 1);
    this.manageSubOverviewBtn.setOrigin(0, 0);
    this.manageSubOverviewBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.manageSubOverviewBtn);
    this.manageSubOverviewBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchManageSubTab('overview');
    });
    this.manageSubOverviewTxt = this.add
      .text(166, 22, '📊 帳簿', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.manageSubOverviewBtn);
    this.attachButtonBevel(
      this.manageSubOverviewBtn,
      this.manageSubOverviewTxt,
      c,
      PALETTE_HEX.GOLD_BRIGHT
    );
    c.add(this.manageSubOverviewTxt);

    this.manageSubBondsBtn = this.add.rectangle(220, 2, 100, 40, PALETTE_HEX.SLATE_BLUE, 1);
    this.manageSubBondsBtn.setOrigin(0, 0);
    this.manageSubBondsBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.manageSubBondsBtn);
    this.manageSubBondsBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchManageSubTab('bonds');
    });
    this.manageSubBondsTxt = this.add
      .text(270, 22, '🤝 羈絆', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.manageSubBondsBtn);
    this.attachButtonBevel(
      this.manageSubBondsBtn,
      this.manageSubBondsTxt,
      c,
      PALETTE_HEX.EMERALD_GREEN
    );
    c.add(this.manageSubBondsTxt);
    this.manageSubLifeBtn = this.add.rectangle(324, 2, 100, 40, PALETTE_HEX.SLATE_BLUE, 1);
    this.manageSubLifeBtn.setOrigin(0, 0);
    this.manageSubLifeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.manageSubLifeBtn);
    this.manageSubLifeBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.switchManageSubTab('life');
    });
    this.manageSubLifeTxt = this.add
      .text(374, 22, '♨ 生活', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    c.add(this.manageSubLifeBtn);
    this.attachButtonBevel(
      this.manageSubLifeBtn,
      this.manageSubLifeTxt,
      c,
      PALETTE_HEX.EMERALD_GREEN
    );
    c.add(this.manageSubLifeTxt);

    // ===== 子頁 1：人員聘用介面（全繁體中文・香港用語，沿用 uifix 大字體尺寸） =====
    this.manageHiringContainer = this.add.container(0, 48);
    const hireSummaryWell = this.add.graphics();
    this.drawRecessedWell(hireSummaryWell, 12, 0, 412, 98, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageHiringContainer.add(hireSummaryWell);

    this.hiringSummaryText = this.add.text(20, 8, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '13.5px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 6,
      wordWrap: { width: 396 },
    });
    this.manageHiringContainer.add(this.hiringSummaryText);

    this.hiringRoleRows.clear();
    HIRING_ROLE_ORDER.forEach((roleId, idx) => {
      const def = HIRING_ROLE_DEFS[roleId];
      const ry = 106 + idx * 82;
      const rowC = this.add.container(12, ry);
      const rowBg = this.add
        .rectangle(0, 0, 412, 76, PALETTE_HEX.DEEP_NAVY, 0.94)
        .setOrigin(0, 0)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);

      const titleText = this.add.text(10, 8, `${def.name}  現有 0 人（需求 0）`, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      });

      const costText = this.add.text(
        10,
        31,
        `聘用費 ${def.hireCost.toLocaleString()}萬 ｜ 日薪 ${def.dailySalary}萬`,
        {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13.5px',
          color: PALETTE.CYBER_CYAN,
        }
      );

      const purposeText = this.add.text(10, 52, def.purpose, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: 278 },
      });

      const hireBtn = this.add
        .rectangle(296, 18, 108, 40, PALETTE_HEX.GOLD_BRIGHT, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(hireBtn);

      const hireBtnText = this.add
        .text(350, 38, `聘用 ${def.hireCost}萬`, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '13.5px',
          color: PALETTE.VOID_BLACK,
          align: 'center',
        })
        .setOrigin(0.5, 0.5);

      const rowEntry = {
        titleText,
        costText,
        purposeText,
        hireBtn,
        hireBtnText,
        canHire: true,
      };
      hireBtn.on('pointerdown', () => {
        if (!rowEntry.canHire) return;
        this.game.events.emit('staff:hire', roleId);
      });

      rowC.add([rowBg, titleText, costText, purposeText, hireBtn]);
      this.attachButtonBevel(hireBtn, hireBtnText, rowC, PALETTE_HEX.CYBER_CYAN);
      rowC.add(hireBtnText);
      this.manageHiringContainer.add(rowC);
      this.hiringRoleRows.set(roleId, rowEntry);
    });

    const shortageWell = this.add.graphics();
    this.drawRecessedWell(shortageWell, 12, 602, 412, 74, PALETTE_HEX.VOID_BLACK, 0.92, false);
    this.manageHiringContainer.add(shortageWell);

    this.hiringShortageText = this.add.text(20, 610, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    this.manageHiringContainer.add(this.hiringShortageText);
    c.add(this.manageHiringContainer);

    // ===== 子頁 2：士氣儀表、商品經濟與每日收支總帳 =====
    this.manageOverviewContainer = this.add.container(0, 48);

    // 1. 人員士氣儀表與因素拆解
    const moraleWell = this.add.graphics();
    this.drawRecessedWell(moraleWell, 12, 2, 412, 188, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageOverviewContainer.add(moraleWell);

    this.moraleSummaryText = this.add.text(20, 8, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.manageOverviewContainer.add(this.moraleSummaryText);

    this.moraleBarGraphics = this.add.graphics();
    this.manageOverviewContainer.add(this.moraleBarGraphics);

    this.moraleBreakdownText = this.add.text(20, 48, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
      wordWrap: { width: 396 },
    });
    this.manageOverviewContainer.add(this.moraleBreakdownText);

    const restQuickBtn = this.add.rectangle(12, 198, 202, 40, PALETTE_HEX.SLATE_BLUE, 1);
    restQuickBtn.setOrigin(0, 0);
    restQuickBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(restQuickBtn);
    restQuickBtn.on('pointerdown', () => this.game.events.emit('personnel:rest'));
    const restQuickTxt = this.add
      .text(113, 218, '休整降反逆 (+8士氣)', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.manageOverviewContainer.add(restQuickBtn);
    this.attachButtonBevel(
      restQuickBtn,
      restQuickTxt,
      this.manageOverviewContainer,
      PALETTE_HEX.CYBER_CYAN
    );
    this.manageOverviewContainer.add(restQuickTxt);

    const bonusBtn = this.add.rectangle(222, 198, 202, 40, PALETTE_HEX.EMERALD_GREEN, 1);
    bonusBtn.setOrigin(0, 0);
    bonusBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(bonusBtn);
    bonusBtn.on('pointerdown', () => this.game.events.emit('morale:bonus'));
    const bonusTxt = this.add
      .text(323, 218, '發放獎金 +15 (-500萬)', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.manageOverviewContainer.add(bonusBtn);
    this.attachButtonBevel(
      bonusBtn,
      bonusTxt,
      this.manageOverviewContainer,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.manageOverviewContainer.add(bonusTxt);

    // 2. 商品經濟、定價策略與地上設施升級
    const econWell = this.add.graphics();
    this.drawRecessedWell(econWell, 12, 246, 412, 88, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.manageOverviewContainer.add(econWell);

    this.economyMarketText = this.add.text(20, 254, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 6,
      wordWrap: { width: 396 },
    });
    this.manageOverviewContainer.add(this.economyMarketText);

    const pricingModes: Array<{ mode: PricingMode; label: string }> = [
      { mode: 'discount', label: '薄利多銷' },
      { mode: 'standard', label: '合理定價' },
      { mode: 'premium', label: '高價精品' },
    ];
    pricingModes.forEach((pm, idx) => {
      const bx = 12 + idx * 140;
      const r = this.add.rectangle(bx, 342, 132, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('economy:setPricing', pm.mode));
      const t = this.add
        .text(bx + 66, 362, pm.label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.manageOverviewContainer.add(r);
      this.attachButtonBevel(r, t, this.manageOverviewContainer, PALETTE_HEX.GOLD_BRIGHT);
      this.manageOverviewContainer.add(t);
      this.pricingBtnRects.set(pm.mode, r);
      this.pricingBtnTexts.set(pm.mode, t);
    });

    this.manageOverviewContainer.add(
      this.add.text(14, 392, '地上偽裝設施升級（每級收益與帶貨 +35%）', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );

    const upgradeSpecs: Array<{ id: SurfaceFacilityId; label: string }> = [
      { id: 'dept_store', label: '百貨' },
      { id: 'hospital', label: '醫院' },
      { id: 'onsen', label: '溫泉' },
      { id: 'farm', label: '農田' },
      { id: 'broadcast', label: '廣播' },
    ];
    upgradeSpecs.forEach((sp, idx) => {
      const bx = 12 + idx * 84;
      const r = this.add.rectangle(bx, 418, 76, 52, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('economy:upgradeSurface', sp.id));
      const t = this.add
        .text(bx + 38, 444, `${sp.label}\nLv1`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          color: PALETTE.PURE_WHITE,
          align: 'center',
          lineSpacing: 4,
        })
        .setOrigin(0.5, 0.5);
      this.manageOverviewContainer.add(r);
      this.attachButtonBevel(r, t, this.manageOverviewContainer, PALETTE_HEX.EMERALD_GREEN);
      this.manageOverviewContainer.add(t);
      this.surfaceUpgradeTexts.set(sp.id, t);
    });

    // ===== 3. 每日收支總帳（Daily Ledger） =====
    this.manageOverviewContainer.add(
      this.add.text(14, 480, '📒 每日收支總帳（單位：萬元）', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );
    const ledgerWell = this.add.graphics();
    this.drawRecessedWell(ledgerWell, 12, 506, 412, 220, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageOverviewContainer.add(ledgerWell);

    this.ledgerText = this.add.text(20, 514, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
      wordWrap: { width: 396 },
    });
    this.manageOverviewContainer.add(this.ledgerText);
    c.add(this.manageOverviewContainer);

    // ===== 子頁 3：英雄／員工羈絆系統 =====
    this.manageBondsContainer = this.add.container(0, 48);
    const bondsSummaryWell = this.add.graphics();
    this.drawRecessedWell(bondsSummaryWell, 12, 0, 412, 82, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageBondsContainer.add(bondsSummaryWell);

    this.bondsSummaryText = this.add.text(20, 8, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '13px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    this.manageBondsContainer.add(this.bondsSummaryText);

    this.bondRows.clear();
    BOND_DEFINITIONS.forEach((def, idx) => {
      const ry = 90 + idx * 102;
      const rowC = this.add.container(12, ry);
      const bg = this.add
        .rectangle(0, 0, 412, 96, PALETTE_HEX.DEEP_NAVY, 0.94)
        .setOrigin(0, 0)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);

      const titleText = this.add.text(10, 7, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.GOLD_BRIGHT,
      });

      const statusText = this.add
        .text(402, 8, '', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '12px',
          color: PALETTE.SILVER_MIST,
        })
        .setOrigin(1, 0);

      const membersText = this.add.text(10, 27, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 392 },
      });

      const bonusText = this.add.text(10, 47, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '12px',
        color: PALETTE.CYBER_CYAN,
        wordWrap: { width: 392 },
      });

      const barGfx = this.add.graphics();
      const progressText = this.add
        .text(402, 74, '', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '11.5px',
          color: PALETTE.SILVER_MIST,
        })
        .setOrigin(1, 0);

      rowC.add([bg, titleText, statusText, membersText, bonusText, barGfx, progressText]);
      this.manageBondsContainer.add(rowC);
      this.bondRows.set(def.id, {
        bg,
        titleText,
        statusText,
        membersText,
        bonusText,
        progressText,
        barGfx,
      });
    });
    c.add(this.manageBondsContainer);

    // ===== 子頁 4：批21 四合一生活系統（訓練 / 吉祥物 / 招募池 / 地面溫泉強化） =====
    this.manageLifeContainer = this.add.container(0, 48);

    // (1) 訓練場區塊 (y = 0..216)
    const trainWell = this.add.graphics();
    this.drawRecessedWell(trainWell, 12, 0, 412, 214, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageLifeContainer.add(trainWell);

    this.manageLifeContainer.add(
      this.add.text(20, 8, '🏋 訓練場（提升屬性・時間／資金／疲勞取捨）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );

    const prevUnitBtn = this.add
      .rectangle(20, 34, 92, 30, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(prevUnitBtn);
    prevUnitBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      const count = this.lastHudState?.life?.units.length ?? 0;
      if (count > 0) {
        this.lifeSelectedUnitIdx = (this.lifeSelectedUnitIdx - 1 + count) % count;
        if (this.lastHudState) this.renderLifeUI(this.lastHudState);
      }
    });
    const prevUnitTxt = this.add
      .text(66, 49, '◀ 上一位', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.manageLifeContainer.add([prevUnitBtn, prevUnitTxt]);

    const nextUnitBtn = this.add
      .rectangle(324, 34, 92, 30, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(nextUnitBtn);
    nextUnitBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      const count = this.lastHudState?.life?.units.length ?? 0;
      if (count > 0) {
        this.lifeSelectedUnitIdx = (this.lifeSelectedUnitIdx + 1) % count;
        if (this.lastHudState) this.renderLifeUI(this.lastHudState);
      }
    });
    const nextUnitTxt = this.add
      .text(370, 49, '下一位 ▶', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.manageLifeContainer.add([nextUnitBtn, nextUnitTxt]);

    this.lifeTrainingInfoText = this.add.text(20, 70, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
      wordWrap: { width: 396 },
    });
    this.manageLifeContainer.add(this.lifeTrainingInfoText);

    TRAINING_COURSE_ORDER.forEach((courseId: TrainingCourseId, idx: number) => {
      const def = TRAINING_COURSES[courseId];
      const bx = 20 + idx * 134;
      const btn = this.add
        .rectangle(bx, 118, 128, 46, PALETTE_HEX.SLATE_BLUE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(btn);
      btn.on('pointerdown', () => {
        if (!this.lifeSelectedUnitId) return;
        this.game.events.emit('life:train', {
          unitId: this.lifeSelectedUnitId,
          courseId,
        });
      });
      const txt = this.add
        .text(bx + 64, 141, `${def.name}\n${def.cost}萬/${def.durationHours}h 累+${def.fatigueGain}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '11.5px',
          color: PALETTE.PURE_WHITE,
          align: 'center',
          lineSpacing: 3,
        })
        .setOrigin(0.5, 0.5);
      this.manageLifeContainer.add(btn);
      this.attachButtonBevel(btn, txt, this.manageLifeContainer, PALETTE_HEX.CYBER_CYAN);
      this.manageLifeContainer.add(txt);
    });

    this.lifeTrainingQueueText = this.add.text(20, 170, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12px',
      color: PALETTE.CYBER_CYAN,
      lineSpacing: 4,
      wordWrap: { width: 396 },
    });
    this.manageLifeContainer.add(this.lifeTrainingQueueText);

    // (2) 基地吉祥物區塊 (y = 224..324)
    const mascotWell = this.add.graphics();
    this.drawRecessedWell(mascotWell, 12, 224, 412, 100, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageLifeContainer.add(mascotWell);

    this.lifeMascotInfoText = this.add.text(20, 232, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
      wordWrap: { width: 268 },
    });
    this.manageLifeContainer.add(this.lifeMascotInfoText);

    this.lifeMascotBtn = this.add
      .rectangle(296, 250, 120, 48, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.lifeMascotBtn);
    this.lifeMascotBtn.on('pointerdown', () => {
      this.game.events.emit('life:mascotInteract');
    });
    this.lifeMascotBtnText = this.add
      .text(356, 274, '🐾 摸頭互動\n士氣 +4', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '12.5px',
        color: PALETTE.VOID_BLACK,
        align: 'center',
        lineSpacing: 3,
      })
      .setOrigin(0.5, 0.5);
    this.manageLifeContainer.add(this.lifeMascotBtn);
    this.attachButtonBevel(
      this.lifeMascotBtn,
      this.lifeMascotBtnText,
      this.manageLifeContainer,
      PALETTE_HEX.EMERALD_GREEN
    );
    this.manageLifeContainer.add(this.lifeMascotBtnText);

    // (3) 招募池區塊 (y = 334..628)
    this.lifeRecruitHeaderText = this.add.text(16, 338, '📋 招募池', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.manageLifeContainer.add(this.lifeRecruitHeaderText);

    const refreshPoolBtn = this.add
      .rectangle(306, 332, 118, 32, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(refreshPoolBtn);
    refreshPoolBtn.on('pointerdown', () => {
      this.game.events.emit('life:recruitRefresh');
    });
    const refreshPoolTxt = this.add
      .text(365, 348, '🔄 刷新 300萬', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.manageLifeContainer.add(refreshPoolBtn);
    this.attachButtonBevel(
      refreshPoolBtn,
      refreshPoolTxt,
      this.manageLifeContainer,
      PALETTE_HEX.CYBER_CYAN
    );
    this.manageLifeContainer.add(refreshPoolTxt);

    this.lifeRecruitRows = [];
    for (let i = 0; i < RECRUIT_POOL_SIZE; i += 1) {
      const ry = 372 + i * 84;
      const rowC = this.add.container(12, ry);
      const rowBg = this.add
        .rectangle(0, 0, 412, 76, PALETTE_HEX.DEEP_NAVY, 0.94)
        .setOrigin(0, 0)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
      const titleText = this.add.text(10, 8, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
      });
      const summaryText = this.add.text(10, 32, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: 276 },
      });
      const hireBtn = this.add
        .rectangle(296, 18, 108, 40, PALETTE_HEX.GOLD_BRIGHT, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(hireBtn);
      const hireBtnText = this.add
        .text(350, 38, '聘用', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '13px',
          color: PALETTE.VOID_BLACK,
          align: 'center',
        })
        .setOrigin(0.5, 0.5);

      const entry = {
        titleText,
        summaryText,
        hireBtn,
        hireBtnText,
        candidateId: null as string | null,
        canHire: false,
      };
      hireBtn.on('pointerdown', () => {
        if (!entry.canHire || !entry.candidateId) return;
        this.game.events.emit('life:recruitHire', entry.candidateId);
      });
      rowC.add([rowBg, titleText, summaryText, hireBtn]);
      this.attachButtonBevel(hireBtn, hireBtnText, rowC, PALETTE_HEX.GOLD_BRIGHT);
      rowC.add(hireBtnText);
      this.manageLifeContainer.add(rowC);
      this.lifeRecruitRows.push(entry);
    }

    // (4) 地面溫泉設施強化區塊 (y = 632..804)
    const onsenWell = this.add.graphics();
    this.drawRecessedWell(onsenWell, 12, 632, 412, 174, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.manageLifeContainer.add(onsenWell);

    this.lifeOnsenInfoText = this.add.text(20, 640, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    this.manageLifeContainer.add(this.lifeOnsenInfoText);

    this.lifeOnsenBtn = this.add
      .rectangle(20, 754, 396, 40, PALETTE_HEX.EMERALD_GREEN, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.lifeOnsenBtn);
    this.lifeOnsenBtn.on('pointerdown', () => {
      this.game.events.emit('life:upgradeOnsen');
    });
    this.lifeOnsenBtnText = this.add
      .text(218, 774, '♨ 開鑿／升級地面溫泉設施', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.manageLifeContainer.add(this.lifeOnsenBtn);
    this.attachButtonBevel(
      this.lifeOnsenBtn,
      this.lifeOnsenBtnText,
      this.manageLifeContainer,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.manageLifeContainer.add(this.lifeOnsenBtnText);

    c.add(this.manageLifeContainer);

    this.switchManageSubTab(this.manageSubTab);
    this.drawerViewportContainer.add(c);
    this.tabContainers.set('manage', c);
  }

  private renderEquipmentUI(state: HudStatePayload): void {
    const eqState = state.equipment;
    if (!eqState || !this.equipmentContainer) return;

    const cat = this.activeEquipCategory;
    const catMeta = EQUIPMENT_CATEGORIES[cat];
    const items = getEquipmentByCategory(cat);

    // 確保選中項目屬於目前分類
    if (!items.some((i) => i.id === this.selectedEquipmentId)) {
      this.selectedEquipmentId = eqState.equipped[cat] ?? items[0]?.id ?? '';
    }

    // 1. 分類按鈕高亮
    for (const cid of EQUIPMENT_CATEGORY_ORDER) {
      const rect = this.equipCatBtnRects.get(cid);
      const txt = this.equipCatBtnTexts.get(cid);
      if (!rect || !txt) continue;
      const active = cid === cat;
      rect.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(txt, active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    }

    // 2. 目前裝備狀態條＋快速卸下掣
    const currentItem = getEquippedItem(eqState, cat);
    this.setTextIfChanged(
      this.equipCurrentText,
      currentItem
        ? `${catMeta.icon} 目前${catMeta.shortLabel}裝備：${currentItem.icon} ${currentItem.name}（${currentItem.roleTag}）`
        : `${catMeta.icon} 目前${catMeta.shortLabel}裝備：未裝備（預設數值）`
    );
    this.equipUnequipBtnRect.setFillStyle(
      currentItem ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.STEEL_GRAY,
      currentItem ? 1 : 0.65
    );
    this.setCrispTextColor(
      this.equipUnequipBtnText,
      currentItem ? PALETTE.PURE_WHITE : PALETTE.SILVER_MIST
    );

    // 3. 4 張裝備卡片
    const unlockedSet = new Set(eqState.unlockedIds);
    for (let i = 0; i < this.equipCardSlots.length; i += 1) {
      const slot = this.equipCardSlots[i]!;
      const item = items[i];
      if (!item) {
        slot.itemId = '';
        slot.rect.setVisible(false);
        slot.text.setVisible(false);
        continue;
      }
      slot.itemId = item.id;
      slot.rect.setVisible(true);
      slot.text.setVisible(true);

      const isEquipped = currentItem?.id === item.id;
      const isUnlocked = unlockedSet.has(item.id);
      const prereqMet = isEquipmentPrereqMet(item, state.techTree.unlockedIds);
      const isSelected = this.selectedEquipmentId === item.id;

      if (isEquipped) {
        slot.rect.setFillStyle(0x14452f, 1);
        slot.rect.setStrokeStyle(
          isSelected ? 2 : 1.5,
          isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.EMERALD_GREEN,
          1
        );
        slot.text.setColor(PALETTE.EMERALD_GREEN);
        slot.text.setText(`✓ ${item.icon} ${item.name}\n[${item.roleTag}] 裝備中`);
      } else if (isUnlocked) {
        slot.rect.setFillStyle(0x1a3a52, 1);
        slot.rect.setStrokeStyle(
          isSelected ? 2 : 1,
          isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CYBER_CYAN,
          1
        );
        slot.text.setColor(PALETTE.PURE_WHITE);
        slot.text.setText(`★ ${item.icon} ${item.name}\n[${item.roleTag}] 已解鎖・免費換裝`);
      } else if (prereqMet) {
        const canAfford =
          state.funds >= item.fundsCost && state.techTree.researchPoints >= item.rpCost;
        slot.rect.setFillStyle(canAfford ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.DEEP_NAVY, 1);
        slot.rect.setStrokeStyle(
          isSelected ? 2 : 1,
          isSelected ? PALETTE_HEX.GOLD_BRIGHT : canAfford ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.STEEL_GRAY,
          1
        );
        slot.text.setColor(canAfford ? PALETTE.GOLD_BRIGHT : PALETTE.SILVER_MIST);
        slot.text.setText(`${item.icon} ${item.name}\n${item.fundsCost}萬 / ${item.rpCost}RP`);
      } else {
        slot.rect.setFillStyle(PALETTE_HEX.DEEP_NAVY, 0.88);
        slot.rect.setStrokeStyle(
          isSelected ? 2 : 1,
          isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.ROCK_DARK,
          0.9
        );
        slot.text.setColor(PALETTE.STEEL_GRAY);
        slot.text.setText(`🔒 ${item.name}\n需前置科技`);
      }
    }

    // 4. 數值比較與詳細面板
    const selected = getEquipmentById(this.selectedEquipmentId) ?? items[0];
    if (selected) {
      const isEquipped = currentItem?.id === selected.id;
      const isUnlocked = unlockedSet.has(selected.id);
      const prereqMet = isEquipmentPrereqMet(selected, state.techTree.unlockedIds);
      const prereqName = getEquipmentPrereqName(selected);
      const canAfford =
        state.funds >= selected.fundsCost && state.techTree.researchPoints >= selected.rpCost;

      const statusStr = isEquipped
        ? '✅ 裝備中'
        : isUnlocked
          ? '★ 已擁有（可免費切換）'
          : prereqMet
            ? canAfford
              ? '⚡ 可研發並裝備'
              : '⚠ 資源未夠'
            : `🔒 未達前置（需科技：${prereqName ?? '未知'}）`;

      const costStr = isUnlocked
        ? '已解鎖（切換免費）'
        : `${selected.fundsCost.toLocaleString()} 萬 ＋ ${selected.rpCost} RP`;
      const prereqStr = prereqName ? `${prereqName}${prereqMet ? ' (已達成)' : ' (未解鎖)'}` : '無';
      const compareStr = formatEquipmentComparisonText(currentItem, selected, cat);

      this.setTextIfChanged(
        this.equipDetailText,
        `【${selected.icon} ${selected.name}】〔${selected.roleTag}〕\n` +
          `狀態：${statusStr}\n` +
          `前置：${prereqStr}｜成本：${costStr}\n` +
          `說明：${selected.description}\n` +
          `📊 數值比較（目前 vs 選定）：\n${compareStr}`
      );

      if (isEquipped) {
        this.equipActionBtnRect.setFillStyle(PALETTE_HEX.CRIMSON_RED, 1);
        this.equipActionBtnText.setText(`卸下【${selected.name}】（回復預設）`);
        this.setCrispTextColor(this.equipActionBtnText, PALETTE.PURE_WHITE);
      } else if (isUnlocked) {
        this.equipActionBtnRect.setFillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
        this.equipActionBtnText.setText(`裝備【${selected.name}】（免費切換）`);
        this.setCrispTextColor(this.equipActionBtnText, PALETTE.VOID_BLACK);
      } else if (!prereqMet) {
        this.equipActionBtnRect.setFillStyle(PALETTE_HEX.STEEL_GRAY, 0.85);
        this.equipActionBtnText.setText(`🔒 需先解鎖科技：${prereqName ?? '前置'}`);
        this.setCrispTextColor(this.equipActionBtnText, PALETTE.SILVER_MIST);
      } else if (!canAfford) {
        this.equipActionBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 0.9);
        this.equipActionBtnText.setText(
          `資源不足（需 ${selected.fundsCost}萬 / ${selected.rpCost}RP）`
        );
        this.setCrispTextColor(this.equipActionBtnText, PALETTE.SILVER_MIST);
      } else {
        this.equipActionBtnRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        this.equipActionBtnText.setText(
          `研發並裝備【${selected.shortName}】（${selected.fundsCost}萬 / ${selected.rpCost}RP）`
        );
        this.setCrispTextColor(this.equipActionBtnText, PALETTE.VOID_BLACK);
      }
    }

    // 5. 三類總覽
    const heroEqName = getEquippedItem(eqState, 'hero')?.name ?? '無';
    const giantEqName = getEquippedItem(eqState, 'giant')?.name ?? '無';
    const turretEqName = getEquippedItem(eqState, 'turret')?.name ?? '無';
    this.setTextIfChanged(
      this.equipOverviewText,
      `已解鎖 ${eqState.unlockedIds.length}/12 件｜存檔自動保存、戰鬥即時生效\n` +
        `🦸英雄：${heroEqName}｜🤖巨機：${giantEqName}｜🔫砲台：${turretEqName}`
    );
  }

  private renderManageTechTreeUI(state: HudStatePayload): void {
    const unlockedSet = new Set(state.techTree.unlockedIds);
    const colXs = [12, 153, 294];
    const colW = 130;

    if (this.manageTechTreeLinesGraphics) {
      const g = this.manageTechTreeLinesGraphics;
      g.clear();
      MANAGE_TECH_TREE_NODES.forEach((node) => {
        if (node.prerequisites.length === 0) return;
        const colIdx = MANAGE_TECH_BRANCHES.findIndex((b) => b.id === node.branch);
        const cx = (colXs[colIdx] ?? 12) + colW / 2;
        const yBottomPrev = 26 + (node.tier - 2) * 64 + 52;
        const yTopCurr = 26 + (node.tier - 1) * 64;
        const prereqDone = node.prerequisites.every((pid) => unlockedSet.has(pid));
        g.lineStyle(2, prereqDone ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.STEEL_GRAY, prereqDone ? 0.95 : 0.55);
        g.beginPath();
        g.moveTo(cx, yBottomPrev);
        g.lineTo(cx, yTopCurr);
        g.strokePath();
      });
    }

    MANAGE_TECH_TREE_NODES.forEach((node) => {
      const rect = this.manageTechNodeRects.get(node.id);
      const txt = this.manageTechNodeTexts.get(node.id);
      if (!rect || !txt) return;
      const status = getManageTechNodeStatus(node, unlockedSet);
      const isSelected = this.selectedManageTechNodeId === node.id;

      if (status === 'done') {
        rect.setFillStyle(0x14452f, 1);
        rect.setStrokeStyle(isSelected ? 2 : 1, isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.EMERALD_GREEN, 1);
        txt.setColor(PALETTE.EMERALD_GREEN);
        txt.setText(`✓ ${node.shortName}\nT${node.tier} 已解鎖`);
      } else if (status === 'available') {
        const canAfford =
          state.techTree.researchPoints >= node.rpCost && state.funds >= node.fundsCost;
        rect.setFillStyle(canAfford ? 0x1a3a52 : PALETTE_HEX.SLATE_BLUE, 1);
        rect.setStrokeStyle(
          isSelected ? 2 : 1,
          isSelected ? PALETTE_HEX.GOLD_BRIGHT : canAfford ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.SILVER_MIST,
          1
        );
        txt.setColor(canAfford ? PALETTE.GOLD_BRIGHT : PALETTE.PURE_WHITE);
        txt.setText(`★ ${node.shortName}\n${node.rpCost}RP/${node.fundsCost}萬`);
      } else {
        rect.setFillStyle(PALETTE_HEX.DEEP_NAVY, 0.9);
        rect.setStrokeStyle(isSelected ? 2 : 1, isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.ROCK_DARK, 0.85);
        txt.setColor(PALETTE.STEEL_GRAY);
        txt.setText(`🔒 ${node.shortName}\n${node.rpCost}RP/${node.fundsCost}萬`);
      }
    });

    const selected = getManageTechNodeById(this.selectedManageTechNodeId) ?? MANAGE_TECH_TREE_NODES[0]!;
    const selStatus = getManageTechNodeStatus(selected, unlockedSet);
    const branchMeta = MANAGE_TECH_BRANCHES.find((b) => b.id === selected.branch);
    const statusLabel =
      selStatus === 'done'
        ? '✅ 已完成研發'
        : selStatus === 'available'
          ? '⚡ 可立即研發'
          : '🔒 需先解鎖前置科技';
    const prereqStr =
      selected.prerequisites.length === 0
        ? '無'
        : selected.prerequisites.map((pid) => getManageTechNodeById(pid)?.name ?? pid).join('、');

    this.manageTechDetailText.setText(
      `【${selected.name}】(${branchMeta?.shortLabel ?? ''} T${selected.tier})\n` +
        `狀態：${statusLabel}\n` +
        `前置：${prereqStr}\n` +
        `消耗：${selected.rpCost} 研究點 ＋ ${selected.fundsCost.toLocaleString()} 萬元\n` +
        `效果：${selected.description}`
    );

    const canUnlock =
      selStatus === 'available' &&
      state.techTree.researchPoints >= selected.rpCost &&
      state.funds >= selected.fundsCost;

    if (selStatus === 'done') {
      this.manageTechUnlockBtnRect.setFillStyle(PALETTE_HEX.EMERALD_GREEN, 0.5);
      this.manageTechUnlockBtnText.setColor(PALETTE.PURE_WHITE);
      this.manageTechUnlockBtnText.setText('✓ 此科技已解鎖生效');
    } else if (canUnlock) {
      this.manageTechUnlockBtnRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      this.manageTechUnlockBtnText.setColor(PALETTE.VOID_BLACK);
      this.manageTechUnlockBtnText.setText(`🔓 立即解鎖【${selected.shortName}】`);
    } else {
      this.manageTechUnlockBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 1);
      this.manageTechUnlockBtnText.setColor(PALETTE.SILVER_MIST);
      this.manageTechUnlockBtnText.setText(
        selStatus === 'locked' ? '🔒 前置科技尚未解鎖' : '研究點或資金不足'
      );
    }

    const b = state.techTree.bonuses;
    this.manageTechBonusesText.setText(
      `已解鎖科技：${state.techTree.unlockedIds.length}/${MANAGE_TECH_TREE_NODES.length}｜研究點：${state.techTree.researchPoints} RP (+${state.techTree.rpPerHour}/h)\n` +
        `累計加成：砲台傷+${Math.round((b.turretDamageMult - 1) * 100)}% 收益+${Math.round((b.incomeMult - 1) * 100)}% 減傷${Math.round(b.roomDamageReduction * 100)}% 士氣+${b.moraleDailyBonus} 上限+${b.staffCapBonus}`
    );
  }

  private renderHiringUI(state: HudStatePayload): void {
    const sh = state.staffHiring;
    if (!sh || !this.hiringSummaryText) return;

    const eff = sh.efficiency;
    const arrearsTag =
      sh.unpaidSalaryDays > 0 ? `  ⚠欠薪第${sh.unpaidSalaryDays}日` : '';
    const capHint =
      sh.staffCap >= MAX_HIRED_STAFF_CAP
        ? `已達最高編制封頂 ${MAX_HIRED_STAFF_CAP} 人`
        : `建造地下設施每間 +${STAFF_CAP_PER_ROOM} 名額（或解鎖科技擴充）`;
    this.setCrispText(
      this.hiringSummaryText,
      `總人手：${sh.totalHired} / ${sh.staffCap} 人（封頂 ${MAX_HIRED_STAFF_CAP}）｜日薪：${sh.dailyHiringSalary.toLocaleString()} 萬/日${arrearsTag}\n` +
        `上限擴充：${capHint}\n` +
        `設施效率：電${Math.round(eff.power * 100)}% 研${Math.round(eff.research * 100)}% 工${Math.round(eff.factory * 100)}% 醫${Math.round(eff.medical * 100)}% 糧${Math.round(eff.granary * 100)}%`
    );
    this.setCrispTextColor(
      this.hiringSummaryText,
      sh.unpaidSalaryDays > 0 ? PALETTE.CRIMSON_RED : PALETTE.GOLD_BRIGHT
    );

    for (const item of sh.roles) {
      const row = this.hiringRoleRows.get(item.id);
      if (!row) continue;
      row.canHire = item.canHire;

      const needTag =
        item.demand > 0
          ? item.count < item.demand
            ? `（需求 ${item.demand}・缺${item.demand - item.count}）`
            : `（需求 ${item.demand}・充足）`
          : '（目前無設施需求）';
      this.setCrispText(row.titleText, `${item.name}  現有 ${item.count} 人 ${needTag}`);
      this.setCrispTextColor(
        row.titleText,
        item.count < item.demand ? PALETTE.AMBER_ORANGE : PALETTE.PURE_WHITE
      );

      this.setCrispText(
        row.costText,
        `聘用費 ${item.hireCost.toLocaleString()}萬 ｜ 日薪 ${item.dailySalary}萬`
      );
      this.setCrispText(row.purposeText, item.purpose);

      if (item.canHire) {
        row.hireBtn.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        row.hireBtn.setAlpha(1);
        if (!row.hireBtn.input?.enabled) {
          row.hireBtn.setInteractive({ useHandCursor: true });
        }
        this.setCrispText(row.hireBtnText, `聘用 ${item.hireCost}萬`);
        this.setCrispTextColor(row.hireBtnText, PALETTE.VOID_BLACK);
      } else {
        row.hireBtn.setFillStyle(PALETTE_HEX.ROCK_DARK, 1);
        row.hireBtn.setAlpha(0.75);
        row.hireBtn.disableInteractive();
        this.setCrispText(row.hireBtnText, item.disableReason ?? '無法聘用');
        this.setCrispTextColor(row.hireBtnText, PALETTE.SILVER_MIST);
      }
    }

    const hasShortage = sh.shortageSummary.startsWith('⚠');
    this.setCrispText(
      this.hiringShortageText,
      `${sh.shortageSummary}\n提示：設施人手不足時效率按比例降至最低 25%，滿編可達 100%。`
    );
    this.setCrispTextColor(
      this.hiringShortageText,
      hasShortage ? PALETTE.AMBER_ORANGE : PALETTE.EMERALD_GREEN
    );
  }

  private renderBondsUI(state: HudStatePayload): void {
    const bonds = state.bonds;
    if (!bonds || !this.bondsSummaryText) return;

    this.setCrispText(
      this.bondsSummaryText,
      `生效羈絆：${bonds.activeBondCount} / ${bonds.items.length} 組｜總羈絆等級：${bonds.totalLevels} / ${bonds.maxTotalLevels}\n` +
        `目前總加成：${bonds.summaryText}\n` +
        `提示：英雄同場出戰或員工同房工作每日累積進度，升級後於戰鬥與基地自動生效。`
    );

    for (const item of bonds.items) {
      const row = this.bondRows.get(item.id);
      if (!row) continue;

      const lvTag =
        item.level >= item.maxLevel
          ? `Lv.${item.level} MAX`
          : `Lv.${item.level}/${item.maxLevel} ${item.levelTitle}`;
      this.setCrispText(row.titleText, `【${item.categoryLabel}】${item.name}  ${lvTag}`);
      this.setCrispTextColor(
        row.titleText,
        item.level > 0 && item.isConditionActive
          ? PALETTE.GOLD_BRIGHT
          : item.level > 0
            ? PALETTE.CYBER_CYAN
            : PALETTE.PURE_WHITE
      );

      const statusLabel = item.isConditionActive
        ? item.level > 0
          ? '🟢 生效中'
          : '🟡 累積中'
        : '⚪ 待達成條件';
      this.setCrispText(row.statusText, statusLabel);
      this.setCrispTextColor(
        row.statusText,
        item.isConditionActive
          ? item.level > 0
            ? PALETTE.EMERALD_GREEN
            : PALETTE.GOLD_BRIGHT
          : PALETTE.SILVER_MIST
      );

      row.bg.setStrokeStyle(
        1,
        item.level > 0 && item.isConditionActive
          ? PALETTE_HEX.EMERALD_GREEN
          : item.isConditionActive
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.STEEL_GRAY,
        0.9
      );

      this.setCrispText(row.membersText, `${item.membersDesc}`);
      const nextNote = item.nextBonusText ? `（下級：${item.nextBonusText}）` : '（已滿級）';
      this.setCrispText(row.bonusText, `加成：${item.bonusText} ${nextNote}`);
      this.setCrispTextColor(
        row.bonusText,
        item.level > 0 ? PALETTE.CYBER_CYAN : PALETTE.SILVER_MIST
      );

      const progStr =
        item.nextThreshold !== null
          ? `進度 ${item.points}/${item.nextThreshold} ${item.unitLabel}`
          : `已滿級（累計 ${item.points} ${item.unitLabel}）`;
      this.setCrispText(row.progressText, progStr);

      const g = row.barGfx;
      g.clear();
      const bx = 10;
      const by = 76;
      const bw = 236;
      const bh = 9;
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
      g.fillRect(bx, by, bw, bh);
      const fillW = Math.round((bw - 2) * item.progressPct);
      const fillColor =
        item.level >= item.maxLevel
          ? PALETTE_HEX.GOLD_BRIGHT
          : item.isConditionActive
            ? PALETTE_HEX.EMERALD_GREEN
            : PALETTE_HEX.CYBER_CYAN;
      if (fillW > 0) {
        g.fillStyle(fillColor, 1);
        g.fillRect(bx + 1, by + 1, fillW, bh - 2);
      }
      g.lineStyle(1, PALETTE_HEX.STEEL_GRAY, 0.85);
      g.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    }
  }

  private renderManageUI(state: HudStatePayload): void {
    this.renderHiringUI(state);
    this.renderBondsUI(state);
    this.renderLifeUI(state);
    const m = state.morale;
    const mFx = getMoraleEffect(m.value);
    this.moraleSummaryText.setColor(mFx.colorCss);
    this.moraleSummaryText.setText(
      `人員士氣：${m.value}/100【${m.label}】│ 編制 ${m.staffCount}/${m.staffCap}`
    );

    if (this.moraleBarGraphics) {
      const g = this.moraleBarGraphics;
      g.clear();
      const bx = 20;
      const by = 32;
      const bw = 396;
      const bh = 11;
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(bx, by, bw, bh);
      g.fillStyle(mFx.colorHex, 1);
      g.fillRect(bx + 1, by + 1, Math.max(0, Math.round(((bw - 2) * m.value) / 100)), bh - 2);
      g.lineStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
      g.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    }

    const bd = m.breakdown;
    const fmt = (n: number): string => (n > 0 ? `+${n}` : `${n}`);
    const effPct = Math.round(m.efficiencyMult * 100);
    const spdPct = Math.round(m.workSpeedMult * 100);
    const strikeWarn = m.quitRisk
      ? ' 🚨極危：員工隨時辭職！'
      : m.isStrike
        ? ' ⚠怠工警戒中！'
        : '';
    this.moraleBreakdownText.setText(
      `效率加成：工作速度 ${spdPct}%｜研產速度 ${effPct}%${strikeWarn}\n` +
        `• 糧食供應：${fmt(bd.food)}   • 保養／醫療室：${fmt(bd.facilities)}\n` +
        `• 戰鬥勝負：${fmt(bd.battle)}   • 入侵受損影響：${fmt(bd.invasionDamage)}\n` +
        `• 薪金財政：${fmt(bd.salaryUpkeep)}   • 定價與科技：${fmt(bd.pricingAndTech)}\n` +
        `▶ 預計每日士氣變化：${fmt(Math.round(bd.netDailyDelta * 0.6))} / 日`
    );

    const ge = state.goodsEconomy;
    const pol = PRICING_POLICIES[ge.pricingMode];
    this.economyMarketText.setText(
      `顧客需求：${ge.demandPct}%【${ge.marketEventLabel}】｜民意 ${ge.publicSupport}/100\n` +
        `商品庫存：${ge.goodsStock}/${ge.goodsCapacity}（工場倉庫日產 +${ge.dailyGoodsProduction}）\n` +
        `現行定價：【${pol.name}】單價×${pol.priceMult.toFixed(2)} 銷量×${pol.volumeMult.toFixed(2)}`
    );

    (['discount', 'standard', 'premium'] as PricingMode[]).forEach((mode) => {
      const r = this.pricingBtnRects.get(mode);
      const t = this.pricingBtnTexts.get(mode);
      if (!r || !t) return;
      const active = ge.pricingMode === mode;
      r.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      t.setColor(active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    const facLabels: Record<SurfaceFacilityId, string> = {
      dept_store: '百貨',
      hospital: '醫院',
      onsen: '溫泉',
      farm: '農田',
      broadcast: '廣播',
      hotel: '旅館',
    };
    (['dept_store', 'hospital', 'onsen', 'farm', 'broadcast', 'hotel'] as SurfaceFacilityId[]).forEach((id) => {
      const txt = this.surfaceUpgradeTexts.get(id);
      if (!txt) return;
      const lvl = ge.facilityLevels[id] ?? 1;
      const nextCost =
        lvl >= MAX_SURFACE_FACILITY_LEVEL ? 'MAX' : `${getSurfaceUpgradeCost(lvl)}萬`;
      txt.setText(`${facLabels[id]} Lv${lvl}\n${nextCost}`);
    });

    const exp = state.dailySalary + state.dailyMaintenance;
    const netSign = ge.projectedNetProfit >= 0 ? '+' : '';
    const lines: string[] = [
      `【今日預估】地上 +${ge.projectedSurfaceBase}｜售貨 +${ge.projectedGoodsSales}｜支出 -${exp}｜淨 ${netSign}${ge.projectedNetProfit}`,
      `────────────────────────────────────`,
    ];
    if (ge.ledger.length === 0) {
      lines.push('尚無跨日結算紀錄（按 +1日 或待跨日後自動入帳）');
    } else {
      for (const entry of ge.ledger.slice(0, 6)) {
        const inc = entry.surfaceBaseIncome + entry.goodsSalesIncome;
        const out = entry.salaryExpense + entry.maintenanceExpense;
        const nSign = entry.netProfit >= 0 ? '+' : '';
        lines.push(
          `D${entry.day} 收+${inc}(貨${entry.goodsSold}) 支-${out} 淨${nSign}${entry.netProfit} [${entry.demandPct}%]`
        );
      }
    }
    this.ledgerText.setText(lines.join('\n'));
  }

  private renderLifeUI(state: HudStatePayload): void {
    const life = state.life;
    if (!life || !this.lifeTrainingInfoText) return;

    // 1. 訓練場渲染
    const units = life.units;
    if (units.length === 0) {
      this.lifeSelectedUnitId = null;
      this.lifeTrainingInfoText.setText('暫無在役英雄或員工可供訓練。');
    } else {
      if (this.lifeSelectedUnitIdx >= units.length) {
        this.lifeSelectedUnitIdx = 0;
      }
      const u = units[this.lifeSelectedUnitIdx]!;
      this.lifeSelectedUnitId = u.id;
      const roleTag = u.category === 'hero' ? '英雄' : u.category === 'doctor' ? '博士' : '員工';
      const fatigueWarn = u.fatigue >= 80 ? ' ⚠過勞(需休整)' : u.fatigue >= 50 ? ' (微累)' : '';
      const trainTag = u.isTraining ? ' 【訓練中】' : '';
      this.lifeTrainingInfoText.setText(
        `對象 (${this.lifeSelectedUnitIdx + 1}/${units.length})：[${roleTag}] ${u.name} Lv${u.level}${trainTag}\n` +
          `屬性：血 ${u.hp}/${u.maxHp}｜攻 ${u.atk}｜防 ${u.def}｜必殺 ${u.special}｜疲勞 ${u.fatigue}%${fatigueWarn}`
      );
    }

    if (life.trainingQueue.length === 0) {
      this.lifeTrainingQueueText.setText(
        `訓練位：0/${life.maxTrainingSlots}（空置中｜休整或溫泉可加速清疲勞）`
      );
    } else {
      const qStr = life.trainingQueue
        .map((t) => `【${t.unitName}】${TRAINING_COURSES[t.courseId].shortLabel} 尚餘 ${t.remainingHours.toFixed(1)}h`)
        .join(' ｜ ');
      this.lifeTrainingQueueText.setText(
        `訓練位：${life.trainingQueue.length}/${life.maxTrainingSlots} — ${qStr}`
      );
    }

    // 2. 基地吉祥物渲染
    const m = life.mascot;
    this.lifeMascotInfoText.setText(
      `🐾 基地吉祥物：【${m.name}】（巡邏中）\n` +
        `心情：${m.mood}/100｜士氣加成：+${m.passiveMoraleBonus}/日｜互動次數：${m.totalPets}\n` +
        `提示：亦可直接喺基地地圖點擊吉祥物互動！`
    );
    if (m.canInteract) {
      this.lifeMascotBtn.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      this.lifeMascotBtnText.setColor(PALETTE.VOID_BLACK);
      this.lifeMascotBtnText.setText('🐾 摸頭互動\n士氣 +4');
    } else {
      this.lifeMascotBtn.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      this.lifeMascotBtnText.setColor(PALETTE.SILVER_MIST);
      this.lifeMascotBtnText.setText(`🐾 互動冷卻\n尚餘 ${Math.ceil(m.interactCooldownHours)}h`);
    }

    // 3. 招募池渲染
    this.lifeRecruitHeaderText.setText(
      `📋 招募池（自動刷新：${life.recruitRefreshInHours}h 後）`
    );
    for (let i = 0; i < this.lifeRecruitRows.length; i += 1) {
      const row = this.lifeRecruitRows[i]!;
      const cand = life.recruitPool[i];
      if (!cand) {
        row.candidateId = null;
        row.canHire = false;
        row.titleText.setText('— 暫無候選人 —');
        row.summaryText.setText('');
        row.hireBtnText.setText('—');
        continue;
      }
      const rarityMeta = RECRUIT_RARITIES[cand.rarity];
      row.candidateId = cand.id;
      row.titleText.setColor(rarityMeta.colorCss);
      row.titleText.setText(`[${cand.rarity} ${rarityMeta.label}] ${cand.name}`);
      row.summaryText.setText(cand.summary);
      if (cand.hired) {
        row.canHire = false;
        row.hireBtn.setFillStyle(PALETTE_HEX.STEEL_GRAY, 0.7);
        row.hireBtnText.setColor(PALETTE.SILVER_MIST);
        row.hireBtnText.setText('已聘用');
      } else if (state.funds < cand.hireCost || state.bankrupt) {
        row.canHire = false;
        row.hireBtn.setFillStyle(PALETTE_HEX.SLATE_BLUE, 0.8);
        row.hireBtnText.setColor(PALETTE.SILVER_MIST);
        row.hireBtnText.setText(`${cand.hireCost.toLocaleString()}萬`);
      } else {
        row.canHire = true;
        row.hireBtn.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        row.hireBtnText.setColor(PALETTE.VOID_BLACK);
        row.hireBtnText.setText(`聘用 ${cand.hireCost}萬`);
      }
    }

    // 4. 地面溫泉強化渲染
    const onsen = life.onsen;
    const synergyTag =
      onsen.surfaceOnsenCount > 0
        ? `（地上溫泉 ×${onsen.surfaceOnsenCount} 協同收益 +50%）`
        : '（建地上溫泉後觀光收益再 +50%）';
    if (onsen.effectiveLevel <= 0) {
      this.lifeOnsenInfoText.setText(
        `♨ 地面溫泉設施強化：未啟用 (Lv0/${MAX_ONSEN_ENHANCE_LEVEL})\n` +
          `開鑿後立即提供：每日觀光收入、英雄／員工回復、全體士氣與市民好感！\n` +
          `效果隨等級提升（最高 Lv5），並與第3關地上溫泉設施疊加。`
      );
      this.lifeOnsenBtn.setFillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      this.lifeOnsenBtnText.setColor(PALETTE.VOID_BLACK);
      this.lifeOnsenBtnText.setText(
        `♨ 開鑿秘密露天溫泉 Lv1（${(onsen.nextUpgradeCost ?? 1200).toLocaleString()} 萬）`
      );
    } else {
      this.lifeOnsenInfoText.setText(
        `♨ 地面溫泉設施強化：Lv${onsen.effectiveLevel}/${MAX_ONSEN_ENHANCE_LEVEL} ${synergyTag}\n` +
          `• 溫泉收入：+${onsen.dailyIncomeBonus.toLocaleString()} 萬／日\n` +
          `• 員工回復：英雄回血 +${onsen.hourlyHeroHeal}/h｜疲勞 -${onsen.hourlyFatigueRelief}/h｜反逆 -${onsen.dailyRebellionRelief}%/日\n` +
          `• 士氣與好感：全體士氣 +${onsen.dailyMoraleBonus}/日｜市民好感(民意) +${onsen.dailyCitizenSupportBonus}/日`
      );
      if (onsen.nextUpgradeCost === null) {
        this.lifeOnsenBtn.setFillStyle(PALETTE_HEX.STEEL_GRAY, 0.8);
        this.lifeOnsenBtnText.setColor(PALETTE.GOLD_BRIGHT);
        this.lifeOnsenBtnText.setText(`♨ 地面溫泉強化已達最高 Lv${MAX_ONSEN_ENHANCE_LEVEL}`);
      } else {
        const canAfford = !state.bankrupt && state.funds >= onsen.nextUpgradeCost;
        this.lifeOnsenBtn.setFillStyle(
          canAfford ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
          1
        );
        this.lifeOnsenBtnText.setColor(canAfford ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST);
        this.lifeOnsenBtnText.setText(
          `♨ 升級溫泉強化 Lv${onsen.enhanceLevel} → Lv${onsen.enhanceLevel + 1}（${onsen.nextUpgradeCost.toLocaleString()} 萬）`
        );
      }
    }
  }

  private buildTabGiants(): void {
    const c = this.add.container(0, 0);
    const summaryWell = this.add.graphics();
    this.drawRecessedWell(summaryWell, 12, 2, 412, 74, PALETTE_HEX.VOID_BLACK, 0.92, true);
    c.add(summaryWell);
    this.giantsSummaryText = this.add.text(20, 10, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '14.5px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 7,
      letterSpacing: 0.4,
      wordWrap: { width: 396 },
    });
    c.add(this.giantsSummaryText);

    // 1. 巨大兵器整備列表（動態遞增 Y 座標，絕不與下方換裝／說明重疊）
    let curY = 84;
    GIANT_WEAPONS.forEach((gw) => {
      const r = this.add.rectangle(12, curY, 412, 42, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('giant:acquire', gw.id));
      const tag = gw.flying ? '飛行' : '地面';
      const txt = this.add.text(24, curY + 21, `整備 ${gw.name} [${tag}/${gw.cost}萬]`, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0, 0.5);
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.ROYAL_PURPLE);
      c.add(txt);
      curY += 48;
    });

    // 2. 巨機換裝形態區（緊接巨大兵器列表之下）
    curY += 6;
    c.add(
      this.add.text(14, curY, '⚙ 巨機換裝形態（快捷鍵 [N]｜戰中即時換裝）', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.4,
      })
    );
    curY += 26;

    GIANT_MECH_LOADOUTS.forEach((lo, idx) => {
      const bx = 12 + idx * 140;
      const r = this.add.rectangle(bx, curY, 132, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.game.events.emit('giant:setLoadout', lo.id);
      });
      const txt = this.add
        .text(bx + 66, curY + 20, lo.shortLabel, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      c.add(r);
      this.attachButtonBevel(r, txt, c, lo.accentColor);
      c.add(txt);
      this.drawerLoadoutRects.set(lo.id, r);
      this.drawerLoadoutTexts.set(lo.id, txt);
    });
    curY += 48;

    const loadoutWell = this.add.graphics();
    this.drawRecessedWell(loadoutWell, 12, curY, 412, 68, PALETTE_HEX.VOID_BLACK, 0.9, false);
    c.add(loadoutWell);
    this.drawerLoadoutStatusText = this.add.text(20, curY + 8, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.CYBER_CYAN,
      lineSpacing: 5,
      wordWrap: { width: 396 },
    });
    c.add(this.drawerLoadoutStatusText);
    curY += 76;

    // 3. 鑽地彈實測按鈕
    const drillBtn = this.add.rectangle(12, curY, 412, 42, PALETTE_HEX.CRIMSON_RED, 1);
    drillBtn.setOrigin(0, 0);
    drillBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(drillBtn);
    drillBtn.on('pointerdown', () => this.game.events.emit('giant:drillBombTest'));
    const drillTxt = this.add.text(24, curY + 21, '💥 模擬敵方鑽地彈擊中格納庫（T11）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    c.add(drillBtn);
    this.attachButtonBevel(drillBtn, drillTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(drillTxt);
    curY += 50;

    // 4. 巨大兵器說明區
    const noteWell = this.add.graphics();
    this.drawRecessedWell(noteWell, 12, curY, 412, 138, PALETTE_HEX.VOID_BLACK, 0.88, false);
    c.add(noteWell);
    c.add(
      this.add.text(
        20,
        curY + 10,
        '說明（設計文件 §5.3、§7.2）：\n• 出擊上限 4 架巨大兵器，會自動聯同小隊出戰。\n• 格納庫通電時每日自動回血 +60 HP。\n• 格納庫被鑽地彈命中即全毀，庫內兵器全死！',
        {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '13.5px',
          color: PALETTE.PURE_WHITE,
          lineSpacing: 6,
          letterSpacing: 0.3,
          wordWrap: { width: 394 },
        }
      )
    );

    this.drawerViewportContainer.add(c);
    this.tabContainers.set('giants', c);
  }

  private buildTabStrategy(): void {
    const c = this.add.container(0, 0);

    const jBtn = this.add.rectangle(12, 4, 202, 40, PALETTE_HEX.CYBER_CYAN, 1);
    jBtn.setOrigin(0, 0);
    jBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(jBtn);
    jBtn.on('pointerdown', () => this.game.events.emit('faction:switch', 'justice'));
    const jTxt = this.add.text(113, 24, '正義方（英雄）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.4,
    }).setOrigin(0.5, 0.5);
    c.add(jBtn);
    this.attachButtonBevel(jBtn, jTxt, c);
    c.add(jTxt);

    const eBtn = this.add.rectangle(222, 4, 202, 40, PALETTE_HEX.ROYAL_PURPLE, 1);
    eBtn.setOrigin(0, 0);
    eBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(eBtn);
    eBtn.on('pointerdown', () => this.game.events.emit('faction:switch', 'evil'));
    const eTxt = this.add.text(323, 24, '惡方（怪人）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0.5, 0.5);
    c.add(eBtn);
    this.attachButtonBevel(eBtn, eTxt, c);
    c.add(eTxt);

    // 8 章關卡選擇（4 欄 × 2 列，大字體＋40px 高度）
    MISSIONS.forEach((mission, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const bx = 12 + col * 105;
      const by = 52 + row * 46;
      const r = this.add.rectangle(bx, by, 98, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('mission:select', mission.id));
      const txt = this.add.text(bx + 49, by + 20, `第${mission.id}關`, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0.5, 0.5);
      c.add(r);
      this.attachButtonBevel(r, txt, c, PALETTE_HEX.GOLD_BRIGHT);
      c.add(txt);
    });

    // 難度選擇（輕鬆／正常／地獄）
    c.add(
      this.add
        .text(12, 166, '難度：', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15px',
          color: PALETTE.GOLD_BRIGHT,
          letterSpacing: 0.4,
        })
        .setOrigin(0, 0.5)
    );
    DIFFICULTY_ORDER.forEach((diffId, idx) => {
      const cfg = getDifficultyConfig(diffId);
      const bx = 68 + idx * 120;
      const accent =
        diffId === 'hell'
          ? PALETTE_HEX.CRIMSON_RED
          : diffId === 'easy'
            ? PALETTE_HEX.EMERALD_GREEN
            : PALETTE_HEX.CYBER_CYAN;
      const r = this.add.rectangle(bx, 146, 114, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('difficulty:select', diffId));
      const txt = this.add
        .text(bx + 57, 166, cfg.label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          color: PALETTE.PURE_WHITE,
          letterSpacing: 0.4,
        })
        .setOrigin(0.5, 0.5);
      c.add(r);
      this.attachButtonBevel(r, txt, c, accent);
      c.add(txt);
      this.difficultyButtons.push({ id: diffId, rect: r, text: txt });
    });

    const intelWell = this.add.graphics();
    this.drawRecessedWell(intelWell, 12, 194, 412, 126, PALETTE_HEX.VOID_BLACK, 0.92, true);
    // 敵方情報立繪內凹槽＋紅色警戒燈
    this.drawRecessedWell(intelWell, 360, 202, 56, 58, PALETTE_HEX.DEEP_NAVY, 0.95, true);
    this.drawIndicatorLight(intelWell, 410, 208, PALETTE_HEX.CRIMSON_RED, true);
    c.add(intelWell);

    this.enemyIntelPortrait = this.add.image(388, 231, 'portrait-evil');
    this.applyOperatorPortrait(this.enemyIntelPortrait, 'evil', 48, 50);
    c.add(this.enemyIntelPortrait);

    this.strategySummaryText = this.add.text(20, 202, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
      letterSpacing: 0.3,
      wordWrap: { width: 332 },
    });
    c.add(this.strategySummaryText);

    const comboWell = this.add.graphics();
    this.drawRecessedWell(comboWell, 12, 328, 412, 74, PALETTE_HEX.VOID_BLACK, 0.9, false);
    c.add(comboWell);
    this.comboTransformText = this.add.text(20, 336, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 6,
      letterSpacing: 0.3,
      wordWrap: { width: 396 },
    });
    c.add(this.comboTransformText);

    const assignBtn = this.add.rectangle(12, 410, 202, 40, PALETTE_HEX.SLATE_BLUE, 1);
    assignBtn.setOrigin(0, 0);
    assignBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(assignBtn);
    assignBtn.on('pointerdown', () => this.game.events.emit('personnel:assignSecurity'));
    const assignTxt = this.add.text(113, 430, '[O] 派駐保安室', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0.5, 0.5);
    c.add(assignBtn);
    this.attachButtonBevel(assignBtn, assignTxt, c, PALETTE_HEX.EMERALD_GREEN);
    c.add(assignTxt);

    const restBtn = this.add.rectangle(222, 410, 202, 40, PALETTE_HEX.SLATE_BLUE, 1);
    restBtn.setOrigin(0, 0);
    restBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(restBtn);
    restBtn.on('pointerdown', () => this.game.events.emit('personnel:rest'));
    const restTxt = this.add.text(323, 430, '[M] 休整降反逆', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0.5, 0.5);
    c.add(restBtn);
    this.attachButtonBevel(restBtn, restTxt, c, PALETTE_HEX.CYBER_CYAN);
    c.add(restTxt);

    const tfBtn = this.add.rectangle(12, 458, 412, 40, PALETTE_HEX.ROYAL_PURPLE, 1);
    tfBtn.setOrigin(0, 0);
    tfBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(tfBtn);
    tfBtn.on('pointerdown', () => this.game.events.emit('personnel:transform'));
    const tfTxt = this.add.text(24, 478, '[U] 觸發英雄變身 ／ 怪人再改造', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    c.add(tfBtn);
    this.attachButtonBevel(tfBtn, tfTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(tfTxt);

    const waveBtn = this.add.rectangle(12, 506, 412, 42, PALETTE_HEX.AMBER_ORANGE, 1);
    waveBtn.setOrigin(0, 0);
    waveBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(waveBtn);
    waveBtn.on('pointerdown', () => this.game.events.emit('battle:startWave'));
    this.waveBtnRect = waveBtn;
    const waveTxt = this.add.text(24, 527, '[K] 迎擊來襲小隊 ／ 中Boss 親征', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    c.add(waveBtn);
    this.attachButtonBevel(waveBtn, waveTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(waveTxt);

    // 反攻就緒度面板（四項資源門檻：資金／彈藥／部隊狀態／設施完好度，全程式向量繪製）
    const readinessWell = this.add.graphics();
    this.drawRecessedWell(readinessWell, 12, 556, 412, 188, PALETTE_HEX.VOID_BLACK, 0.94, true);
    c.add(readinessWell);

    this.readinessHeaderText = this.add.text(20, 563, '反攻就緒度：0%（0/4）', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.3,
    });
    c.add(this.readinessHeaderText);

    this.readinessModeRaidBtn = this.add.rectangle(262, 561, 74, 22, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.readinessModeRaidBtn.setOrigin(0, 0);
    this.readinessModeRaidBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.readinessModeRaidBtn);
    this.readinessModeRaidBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.readinessViewMode = 'raid';
      if (this.lastHudState) this.renderCounterattackReadinessUI(this.lastHudState);
    });
    this.readinessModeRaidTxt = this.add
      .text(299, 572, '突襲門檻', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '11.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    c.add([this.readinessModeRaidBtn, this.readinessModeRaidTxt]);

    this.readinessModeAssaultBtn = this.add.rectangle(342, 561, 74, 22, PALETTE_HEX.SLATE_BLUE, 1);
    this.readinessModeAssaultBtn.setOrigin(0, 0);
    this.readinessModeAssaultBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.readinessModeAssaultBtn);
    this.readinessModeAssaultBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.readinessViewMode = 'assault';
      if (this.lastHudState) this.renderCounterattackReadinessUI(this.lastHudState);
    });
    this.readinessModeAssaultTxt = this.add
      .text(379, 572, '總攻門檻', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '11.5px',
        color: PALETTE.SILVER_MIST,
      })
      .setOrigin(0.5, 0.5);
    c.add([this.readinessModeAssaultBtn, this.readinessModeAssaultTxt]);

    this.readinessBarGfx = this.add.graphics();
    c.add(this.readinessBarGfx);

    this.readinessChecklistText = this.add.text(20, 606, '載入反攻戰備清單中…', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 5,
      letterSpacing: 0.2,
      wordWrap: { width: 396 },
    });
    c.add(this.readinessChecklistText);

    this.readinessHintText = this.add.text(20, 702, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12px',
      color: PALETTE.GOLD_BRIGHT,
      lineSpacing: 4,
      letterSpacing: 0.2,
      wordWrap: { width: 396 },
    });
    c.add(this.readinessHintText);

    const raidBtn = this.add.rectangle(12, 752, 202, 44, PALETTE_HEX.ROCK_DARK, 0.75);
    raidBtn.setOrigin(0, 0);
    raidBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(raidBtn);
    raidBtn.on('pointerdown', () => {
      if (!this.raidBtnReady) return;
      this.game.events.emit('battle:raidEnemyBase');
    });
    raidBtn.disableInteractive();
    this.raidBtnRect = raidBtn;
    const raidTxt = this.add.text(113, 774, '🔒 突襲敵基 (0%)', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.SILVER_MIST,
      letterSpacing: 0.3,
    }).setOrigin(0.5, 0.5);
    this.raidBtnText = raidTxt;
    c.add(raidBtn);
    this.attachButtonBevel(raidBtn, raidTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(raidTxt);

    const assaultBtn = this.add.rectangle(222, 752, 202, 44, PALETTE_HEX.ROCK_DARK, 0.75);
    assaultBtn.setOrigin(0, 0);
    assaultBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(assaultBtn);
    assaultBtn.on('pointerdown', () => {
      if (!this.assaultBtnReady) return;
      this.game.events.emit('battle:assaultBase');
    });
    assaultBtn.disableInteractive();
    this.assaultBtnRect = assaultBtn;
    const assaultTxt = this.add.text(323, 774, '🔒 總攻斬首 (0%)', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.SILVER_MIST,
      letterSpacing: 0.3,
    }).setOrigin(0.5, 0.5);
    this.assaultBtnText = assaultTxt;
    c.add(assaultBtn);
    this.attachButtonBevel(assaultBtn, assaultTxt, c, PALETTE_HEX.GOLD_BRIGHT);
    c.add(assaultTxt);

    const storyBtn = this.add.rectangle(12, 804, 412, 40, PALETTE_HEX.SLATE_BLUE, 1);
    storyBtn.setOrigin(0, 0);
    storyBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(storyBtn);
    storyBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.playChapterStoryRecap();
    });
    const storyTxt = this.add.text(24, 824, '📖 播放本章劇情通訊與英雄對話', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.4,
    }).setOrigin(0, 0.5);
    c.add(storyBtn);
    this.attachButtonBevel(storyBtn, storyTxt, c, PALETTE_HEX.CYBER_CYAN);
    c.add(storyTxt);

    // 批20：間諜情報局入口按鈕（正義方／惡方通用）
    const spyEntryBtn = this.add.rectangle(12, 852, 412, 46, PALETTE_HEX.DEEP_NAVY, 1);
    spyEntryBtn.setOrigin(0, 0);
    spyEntryBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(spyEntryBtn);
    spyEntryBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.openSpyOverlay();
    });
    this.spyEntryBtnRect = spyEntryBtn;
    const spyEntryTxt = this.add
      .text(24, 875, '🕵️ 間諜情報局｜Lv.1｜待命', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.CYBER_CYAN,
        letterSpacing: 0.3,
      })
      .setOrigin(0, 0.5);
    this.spyEntryBtnText = spyEntryTxt;
    c.add(spyEntryBtn);
    this.attachButtonBevel(spyEntryBtn, spyEntryTxt, c, PALETTE_HEX.CYBER_CYAN);
    c.add(spyEntryTxt);

    this.evilOpsGroup = this.add.container(0, 908);
    this.evilOpsGroup.add(
      this.add.text(14, 0, '😈 惡方專屬作戰計劃（T9）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.4,
      })
    );
    const ops: Array<{ id: 'steal_funds' | 'kidnap_doctor' | 'sabotage'; label: string }> = [
      { id: 'steal_funds', label: '作戰：暗影劫金 (+2500萬)' },
      { id: 'kidnap_doctor', label: '作戰：擄拐教授 (+3博士)' },
      { id: 'sabotage', label: '作戰：潛入爆破 (弱化敵軍)' },
    ];
    ops.forEach((op, idx) => {
      const y = 26 + idx * 46;
      const r = this.add.rectangle(12, y, 412, 40, PALETTE_HEX.ROCK_DARK, 1);
      r.setOrigin(0, 0);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('evil:operation', op.id));
      const txt = this.add.text(24, y + 20, op.label, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      }).setOrigin(0, 0.5);
      this.evilOpsGroup.add(r);
      this.attachButtonBevel(r, txt, this.evilOpsGroup, PALETTE_HEX.CRIMSON_RED);
      this.evilOpsGroup.add(txt);
    });
    c.add(this.evilOpsGroup);

    this.drawerViewportContainer.add(c);
    this.tabContainers.set('strategy', c);
  }

  /**
   * 精簡工業金屬新手目標清單 HUD（清晰大字版 316×280px，容納 5 項步驟）
   */
  private createOnboardingChecklistHud(): void {
    const panelW = 316;
    const panelH = 280;

    this.onboardingPanel = this.add.container(10, 114);
    this.onboardingPanel.setDepth(9800);
    this.onboardingPanel.setVisible(false);

    const hitBg = this.add.rectangle(0, 0, panelW, panelH, PALETTE_HEX.DEEP_NAVY, 0.001);
    hitBg.setOrigin(0, 0);
    hitBg.setInteractive();
    this.bindUiHover(hitBg);
    this.onboardingPanel.add(hitBg);

    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, 0, 0, panelW, panelH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.94,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    this.drawIndicatorLight(chrome, 16, 25, PALETTE_HEX.CYBER_CYAN, true);
    // 清單區與下方即時提示槽
    this.drawRecessedWell(chrome, 10, 44, panelW - 20, 146, PALETTE_HEX.VOID_BLACK, 0.9, true);
    this.drawRecessedWell(chrome, 10, 196, panelW - 20, 74, PALETTE_HEX.VOID_BLACK, 0.92, false);
    this.onboardingPanel.add(chrome);

    this.onboardingHeaderText = this.add.text(28, 25, `新手目標 (0/${ONBOARDING_STEPS.length})`, {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '15px',
      color: PALETTE.GOLD_BRIGHT,
    }).setOrigin(0, 0.5);
    this.onboardingPanel.add(this.onboardingHeaderText);

    const skipBtn = this.add.rectangle(panelW - 96, 11, 86, 28, PALETTE_HEX.SLATE_BLUE, 1);
    skipBtn.setOrigin(0, 0);
    skipBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(skipBtn);
    skipBtn.on('pointerdown', () => {
      this.registry.set('pointerOverUI', false);
      this.game.events.emit('onboarding:skip');
    });
    const skipTxt = this.add
      .text(panelW - 53, 25, '跳過引導', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.onboardingPanel.add(skipBtn);
    this.attachButtonBevel(skipBtn, skipTxt, this.onboardingPanel, PALETTE_HEX.CRIMSON_RED);
    this.onboardingPanel.add(skipTxt);

    this.onboardingRowTexts.clear();
    ONBOARDING_STEPS.forEach((step, idx) => {
      const rowTxt = this.add.text(18, 52 + idx * 27, `[ ] ${idx + 1}. ${step.checklistLabel}`, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.SILVER_MIST,
      });
      this.onboardingPanel.add(rowTxt);
      this.onboardingRowTexts.set(step.id, rowTxt);
    });

    this.onboardingPromptText = this.add.text(18, 204, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '13.5px',
      color: PALETTE.GOLD_BRIGHT,
      wordWrap: { width: panelW - 36 },
      lineSpacing: 5,
    });
    this.onboardingPanel.add(this.onboardingPromptText);
  }

  private renderOnboardingHud(ob: OnboardingHudState | undefined): void {
    this.latestOnboardingState = ob ?? null;
    if (!ob) {
      this.onboardingPanel.setVisible(false);
      return;
    }

    let doneCount = 0;
    ONBOARDING_STEPS.forEach((step, idx) => {
      const isDone = ob.completedSteps[step.id];
      if (isDone) doneCount += 1;
      const isCurrent = ob.active && ob.currentStep === step.id;
      const mark = isDone ? '✓' : isCurrent ? '▶' : ' ';
      const row = this.onboardingRowTexts.get(step.id);
      if (row) {
        this.setCrispText(row, `[${mark}] ${idx + 1}. ${step.checklistLabel}`);
        this.setCrispTextColor(
          row,
          isDone
            ? PALETTE.EMERALD_GREEN
            : isCurrent
              ? PALETTE.GOLD_BRIGHT
              : PALETTE.SILVER_MIST
        );
      }
    });

    this.setCrispText(
      this.onboardingHeaderText,
      ob.completed ? '新手目標 完成！' : `新手目標 (${doneCount}/${ONBOARDING_STEPS.length})`
    );
    this.setCrispText(this.onboardingPromptText, ob.prompt);

    if (ob.active) {
      this.onboardingWasActive = true;
      if (this.onboardingCompleteHideTimer) {
        this.onboardingCompleteHideTimer.remove(false);
        this.onboardingCompleteHideTimer = null;
      }
      this.onboardingPanel.setVisible(true);
      return;
    }

    if (ob.skipped) {
      this.onboardingWasActive = false;
      if (this.onboardingCompleteHideTimer) {
        this.onboardingCompleteHideTimer.remove(false);
        this.onboardingCompleteHideTimer = null;
      }
      this.onboardingPanel.setVisible(false);
      return;
    }

    if (ob.completed && this.onboardingWasActive) {
      this.onboardingWasActive = false;
      this.onboardingPanel.setVisible(true);
      if (this.onboardingCompleteHideTimer) {
        this.onboardingCompleteHideTimer.remove(false);
      }
      this.onboardingCompleteHideTimer = this.time.delayedCall(4000, () => {
        this.onboardingCompleteHideTimer = null;
        if (this.scene.isActive() && this.onboardingPanel) {
          this.onboardingPanel.setVisible(false);
        }
      });
      return;
    }

    if (!this.onboardingCompleteHideTimer) {
      this.onboardingPanel.setVisible(false);
    }
  }

  /**
   * 地面即時戰專屬：戰隊五人合體 [C] ＋ 英雄配對組合技 [Y] ＋ 巨機三形態換裝 [N] 控制列
   */
  private createCombatComboBar(): void {
    this.combatComboBar = this.add.container(12, 112);
    this.combatComboBar.setDepth(9700);
    this.combatComboBar.setVisible(false);

    const barW = 860;
    const barH = 52;
    const hitBg = this.add.rectangle(0, 0, barW, barH, PALETTE_HEX.DEEP_NAVY, 0.001).setOrigin(0, 0);
    hitBg.setInteractive();
    this.bindUiHover(hitBg);

    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, 0, 0, barW, barH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.94,
      rivets: false,
      accentBorder: PALETTE_HEX.GOLD_BRIGHT,
    });
    this.combatComboBar.add([hitBg, chrome]);

    // 1. 五機合體按鈕 [C]
    this.sentaiBtnRect = this.add
      .rectangle(8, 6, 248, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.sentaiBtnRect);
    this.sentaiBtnRect.on('pointerdown', () => {
      this.game.events.emit('combo:sentaiTrigger');
    });
    this.sentaiBtnText = this.add
      .text(132, 26, '[C] 五機合體', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.combatComboBar.add(this.sentaiBtnRect);
    this.attachButtonBevel(
      this.sentaiBtnRect,
      this.sentaiBtnText,
      this.combatComboBar,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.combatComboBar.add(this.sentaiBtnText);

    // 2. 英雄配對組合技按鈕 [Y]
    this.pairComboBtnRect = this.add
      .rectangle(264, 6, 266, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.pairComboBtnRect);
    this.pairComboBtnRect.on('pointerdown', () => {
      this.game.events.emit('combo:pairTrigger', this.activeReadyPairId);
    });
    this.pairComboBtnText = this.add
      .text(397, 26, '[Y] 英雄組合技', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.combatComboBar.add(this.pairComboBtnRect);
    this.attachButtonBevel(
      this.pairComboBtnRect,
      this.pairComboBtnText,
      this.combatComboBar,
      PALETTE_HEX.CYBER_CYAN
    );
    this.combatComboBar.add(this.pairComboBtnText);

    // 3. 巨機換裝 3 形態切換 [N]
    GIANT_MECH_LOADOUTS.forEach((lo, idx) => {
      const bx = 538 + idx * 106;
      const r = this.add
        .rectangle(bx, 6, 100, 40, PALETTE_HEX.SLATE_BLUE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => {
        this.game.events.emit('giant:setLoadout', lo.id);
      });
      const txt = this.add
        .text(bx + 50, 26, lo.shortLabel, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.combatComboBar.add(r);
      this.attachButtonBevel(r, txt, this.combatComboBar, lo.accentColor);
      this.combatComboBar.add(txt);
      this.combatLoadoutRects.set(lo.id, r);
      this.combatLoadoutTexts.set(lo.id, txt);
    });
  }

  /**
   * 批28：敵人攻防節奏態勢 HUD 徽章（顯示 counterattack / defensive 與冷卻秒數）
   */
  private createEnemyStanceBadge(): void {
    this.enemyStanceBadge = this.add.container(12, 64);
    this.enemyStanceBadge.setDepth(9680);

    const w = 310;
    const h = 30;
    this.enemyStanceBg = this.add
      .rectangle(0, 0, w, h, PALETTE_HEX.DEEP_NAVY, 0.9)
      .setOrigin(0, 0)
      .setStrokeStyle(2, PALETTE_HEX.AMBER_ORANGE, 0.9);
    this.enemyStanceText = this.add
      .text(10, 15, '⚔ 敵態勢：反擊準備｜冷卻 --s', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);
    this.enemyStanceBadge.add([this.enemyStanceBg, this.enemyStanceText]);
  }

  /**
   * 批28：戰鬥中在場英雄頭像＋技能冷卻遮罩／倒數秒數列＋雙英雄連攜按鈕
   */
  private createHeroSkillStrip(): void {
    this.heroSkillStrip = this.add.container(12, 170);
    this.heroSkillStrip.setDepth(9695);
    this.heroSkillStrip.setVisible(false);

    const slotW = 88;
    const slotH = 66;
    const gap = 8;
    this.heroSkillSlots = [];

    for (let i = 0; i < 6; i += 1) {
      const sx = i * (slotW + gap);
      const slotContainer = this.add.container(sx, 0);

      const bg = this.add
        .rectangle(0, 0, slotW, slotH, PALETTE_HEX.DEEP_NAVY, 0.92)
        .setOrigin(0, 0)
        .setStrokeStyle(1.5, PALETTE_HEX.CYBER_CYAN, 0.85)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(bg);

      const portrait = this.add
        .image(24, 24, 'portrait-justice')
        .setDisplaySize(38, 38);

      // 技能冷卻遮罩（由頂部覆蓋頭像，隨剩餘冷卻比例收縮）
      const cooldownMask = this.add
        .rectangle(5, 5, 38, 38, 0x050812, 0.76)
        .setOrigin(0, 0);

      const cooldownText = this.add
        .text(65, 22, '就緒', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '12px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
          stroke: PALETTE.VOID_BLACK,
          strokeThickness: 2,
        })
        .setOrigin(0.5, 0.5);

      const nameText = this.add
        .text(44, 51, '', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '11px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);

      const hpBarBg = this.add
        .rectangle(5, 60, slotW - 10, 4, 0x1a2236, 1)
        .setOrigin(0, 0);
      const hpBarFill = this.add
        .rectangle(5, 60, slotW - 10, 4, PALETTE_HEX.EMERALD_GREEN, 1)
        .setOrigin(0, 0);

      slotContainer.add([bg, portrait, cooldownMask, cooldownText, nameText, hpBarBg, hpBarFill]);
      slotContainer.setVisible(false);
      this.heroSkillStrip.add(slotContainer);

      const slotEntry = {
        container: slotContainer,
        bg,
        portrait,
        cooldownMask,
        cooldownText,
        nameText,
        hpBarFill,
        heroId: '',
      };
      bg.on('pointerdown', () => {
        if (slotEntry.heroId) {
          this.game.events.emit('hero:castSkill', slotEntry.heroId);
        }
      });
      this.heroSkillSlots.push(slotEntry);
    }

    // 雙英雄在場連攜技觸發卡（附冷卻秒數）
    const dualX = 6 * (slotW + gap);
    this.dualComboCardRect = this.add
      .rectangle(dualX, 0, 148, slotH, PALETTE_HEX.SLATE_BLUE, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.9)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.dualComboCardRect);
    this.dualComboCardRect.on('pointerdown', () => {
      this.game.events.emit('combo:dualTrigger');
    });
    this.dualComboCardText = this.add
      .text(dualX + 74, 33, '🔥 雙雄連攜\n需 2 位英雄', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        align: 'center',
      })
      .setOrigin(0.5, 0.5);
    this.heroSkillStrip.add([this.dualComboCardRect, this.dualComboCardText]);
  }

  /**
   * 批28：地下設施 3 級升級樹彈窗（明示升級前後產出／容量數字對照＋工程師與資金檢查）
   */
  private createRoomUpgradeOverlay(): void {
    this.roomUpgradeOverlay = this.add.container(0, 0);
    this.roomUpgradeOverlay.setDepth(9920);
    this.roomUpgradeOverlay.setVisible(false);

    const w = 480;
    const h = 320;
    const backdrop = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x050812, 0.45)
      .setOrigin(0, 0)
      .setInteractive();
    backdrop.on('pointerdown', () => this.closeRoomUpgradeOverlay());

    const panelX = Math.round((this.scale.width - w) / 2);
    const panelY = Math.round((this.scale.height - h) / 2);
    const panel = this.add.container(panelX, panelY);

    const hitBg = this.add.rectangle(0, 0, w, h, PALETTE_HEX.DEEP_NAVY, 0.001).setOrigin(0, 0);
    hitBg.setInteractive();
    this.bindUiHover(hitBg);

    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, 0, 0, w, h, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.97,
      rivets: true,
      accentBorder: PALETTE_HEX.GOLD_BRIGHT,
    });

    this.roomUpgradeTitleText = this.add.text(18, 16, '🏗 設施升級樹', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '18px',
      fontStyle: 'bold',
      color: PALETTE.GOLD_BRIGHT,
    });

    this.roomUpgradeLevelText = this.add.text(18, 48, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      fontStyle: 'bold',
      color: PALETTE.CYBER_CYAN,
    });

    this.roomUpgradeCompareText = this.add.text(18, 82, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 8,
    });

    this.roomUpgradeReqText = this.add.text(18, 188, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.SILVER_MIST,
      lineSpacing: 6,
    });

    this.roomUpgradeBtnRect = this.add
      .rectangle(18, h - 56, 286, 40, PALETTE_HEX.EMERALD_GREEN, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.roomUpgradeBtnRect);
    this.roomUpgradeBtnRect.on('pointerdown', () => {
      if (!this.activeRoomUpgradePayload) return;
      this.game.events.emit('room:upgrade', this.activeRoomUpgradePayload.roomId);
    });
    this.roomUpgradeBtnText = this.add
      .text(161, h - 36, '⬆ 立即升級', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const closeBtnRect = this.add
      .rectangle(w - 154, h - 56, 136, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtnRect);
    closeBtnRect.on('pointerdown', () => this.closeRoomUpgradeOverlay());
    const closeBtnText = this.add
      .text(w - 86, h - 36, '關閉', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    panel.add([
      hitBg,
      chrome,
      this.roomUpgradeTitleText,
      this.roomUpgradeLevelText,
      this.roomUpgradeCompareText,
      this.roomUpgradeReqText,
      this.roomUpgradeBtnRect,
      this.roomUpgradeBtnText,
      closeBtnRect,
      closeBtnText,
    ]);
    this.roomUpgradeOverlay.add([backdrop, panel]);
  }

  private openRoomUpgradeOverlay(payload: RoomUpgradeModalPayload): void {
    this.activeRoomUpgradePayload = payload;
    const p = payload.preview;
    this.setCrispText(
      this.roomUpgradeTitleText,
      `🏗 設施升級樹 — 【${payload.roomName}】 (#${payload.roomId} @ ${payload.tx},${payload.ty})`
    );

    const lvSteps = [1, 2, 3]
      .map((lv) =>
        lv === p.currentLevel
          ? `【Lv.${lv} 現行】`
          : lv === p.nextLevel
            ? `Lv.${lv} (下一級)`
            : `Lv.${lv}`
      )
      .join('  →  ');
    this.setCrispText(
      this.roomUpgradeLevelText,
      `${lvSteps}   ｜狀態：${payload.status}`
    );

    if (p.nextSpec && p.nextMaxHp !== null) {
      const d1 = Math.round((p.nextSpec.primaryValue - p.currentSpec.primaryValue) * 10) / 10;
      const d2 = Math.round((p.nextSpec.secondaryValue - p.currentSpec.secondaryValue) * 10) / 10;
      const dHp = p.nextMaxHp - p.currentMaxHp;
      this.setCrispText(
        this.roomUpgradeCompareText,
        `升級前後效果對照（Lv.${p.currentLevel} → Lv.${p.nextLevel}）：\n` +
          `• ${p.currentSpec.primaryLabel}：${p.currentSpec.primaryValue}${p.currentSpec.primaryUnit}  →  ${p.nextSpec.primaryValue}${p.nextSpec.primaryUnit}  (+${d1}${p.nextSpec.primaryUnit})\n` +
          `• ${p.currentSpec.secondaryLabel}：${p.currentSpec.secondaryValue}${p.currentSpec.secondaryUnit}  →  ${p.nextSpec.secondaryValue}${p.nextSpec.secondaryUnit}  (+${d2}${p.nextSpec.secondaryUnit})\n` +
          `• 設施最大耐久：${p.currentMaxHp} HP  →  ${p.nextMaxHp} HP  (+${dHp} HP)`
      );
      const engLine = payload.hasEngineer
        ? `🔧 工程師在場：✅ 已在場（${payload.engineerCount} 名）`
        : `🔧 工程師在場：❌ 缺工程師（請到「管理→聘用」聘用工程師）`;
      const costLine =
        payload.currentFunds >= (p.upgradeCost ?? 0)
          ? `💰 升級費用：✅ ${(p.upgradeCost ?? 0).toLocaleString()} 萬（現有 ${Math.floor(payload.currentFunds).toLocaleString()} 萬）`
          : `💰 升級費用：❌ ${(p.upgradeCost ?? 0).toLocaleString()} 萬（現有 ${Math.floor(payload.currentFunds).toLocaleString()} 萬）`;
      this.setCrispText(this.roomUpgradeReqText, `${engLine}\n${costLine}`);

      if (payload.canUpgrade) {
        this.roomUpgradeBtnRect.setFillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
        this.roomUpgradeBtnText.setColor(PALETTE.VOID_BLACK);
        this.setCrispText(
          this.roomUpgradeBtnText,
          `⬆ 升級至 Lv.${p.nextLevel}（-${(p.upgradeCost ?? 0).toLocaleString()}萬）`
        );
      } else {
        this.roomUpgradeBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
        this.roomUpgradeBtnText.setColor(PALETTE.SILVER_MIST);
        this.setCrispText(this.roomUpgradeBtnText, payload.blockReason ?? '暫不可升級');
      }
    } else {
      this.setCrispText(
        this.roomUpgradeCompareText,
        `已達最高等級 Lv.${p.maxLevel}（滿級效果運作中）：\n` +
          `• ${p.currentSpec.primaryLabel}：${p.currentSpec.primaryValue}${p.currentSpec.primaryUnit}\n` +
          `• ${p.currentSpec.secondaryLabel}：${p.currentSpec.secondaryValue}${p.currentSpec.secondaryUnit}\n` +
          `• 設施最大耐久：${p.currentMaxHp} HP（現血 ${payload.hp}/${payload.maxHp}）`
      );
      this.setCrispText(
        this.roomUpgradeReqText,
        `🔧 工程師在場：${payload.engineerCount} 名｜⭐ 此設施已完成全部三級升級！`
      );
      this.roomUpgradeBtnRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.45);
      this.roomUpgradeBtnText.setColor(PALETTE.GOLD_BRIGHT);
      this.setCrispText(this.roomUpgradeBtnText, `★ 已達滿級 Lv.${p.maxLevel}`);
    }

    this.roomUpgradeOverlay.setVisible(true);
  }

  private closeRoomUpgradeOverlay(): void {
    this.activeRoomUpgradePayload = null;
    this.roomUpgradeOverlay?.setVisible(false);
    this.registry.set('pointerOverUI', false);
    this.game.events.emit('room:inspectClose');
  }

  /**
   * 雙人特寫／五機合體／巨機換裝原作式斜切 Cut-in 橫幅（單實例重用，零殘留、零阻塞）
   */
  private createComboCutinOverlay(): void {
    this.comboCutinOverlay = this.add.container(0, 0);
    this.comboCutinOverlay.setDepth(9950);
    this.comboCutinOverlay.setVisible(false);

    this.comboCutinBg = this.add.graphics();
    this.comboCutinSpeedLines = this.add.graphics();
    this.comboCutinSilhouetteLeft = this.add.graphics().setVisible(false);
    this.comboCutinSilhouetteRight = this.add.graphics().setVisible(false);
    this.comboCutinLeftPortrait = this.add
      .image(-245, 0, 'portrait-justice')
      .setDisplaySize(102, 102)
      .setVisible(false);
    this.comboCutinRightPortrait = this.add
      .image(245, 0, 'portrait-justice')
      .setDisplaySize(102, 102)
      .setVisible(false);

    this.comboCutinTitle = this.add
      .text(0, -14, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '26px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5);
    this.comboCutinSub = this.add
      .text(0, 22, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5);

    this.comboCutinOverlay.add([
      this.comboCutinBg,
      this.comboCutinSpeedLines,
      this.comboCutinSilhouetteLeft,
      this.comboCutinSilhouetteRight,
      this.comboCutinLeftPortrait,
      this.comboCutinRightPortrait,
      this.comboCutinTitle,
      this.comboCutinSub,
    ]);
  }

  private drawCutinSilhouette(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    accentHex: number,
    isGiant = false
  ): void {
    g.clear();
    // 英雄／巨機半身剪影（貼圖缺失時嘅程式 fallback）
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.92);
    if (isGiant) {
      g.fillRect(cx - 32, cy - 12, 64, 52);
      g.fillRect(cx - 20, cy - 34, 40, 24);
      g.fillTriangle(cx - 24, cy - 30, cx - 8, cy - 48, cx - 4, cy - 28);
      g.fillTriangle(cx + 24, cy - 30, cx + 8, cy - 48, cx + 4, cy - 28);
    } else {
      g.fillCircle(cx, cy - 22, 18);
      g.fillRoundedRect(cx - 28, cy - 4, 56, 46, 10);
    }
    g.lineStyle(2.5, accentHex, 0.95);
    if (isGiant) {
      g.strokeRect(cx - 32, cy - 12, 64, 52);
      g.strokeRect(cx - 20, cy - 34, 40, 24);
    } else {
      g.strokeCircle(cx, cy - 22, 18);
      g.strokeRoundedRect(cx - 28, cy - 4, 56, 46, 10);
    }
    // 目鏡高光
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.95);
    g.fillRect(cx - 12, cy - 25, 24, 5);
    g.fillStyle(accentHex, 0.95);
    g.fillRect(cx - 10, cy - 24, 20, 3);
  }

  private drawCutinSpeedLines(
    g: Phaser.GameObjects.Graphics,
    halfW: number,
    halfH: number,
    accentHex: number
  ): void {
    g.clear();
    const lines = 11;
    for (let i = 0; i < lines; i += 1) {
      const y = -halfH + 10 + ((halfH * 2 - 20) * i) / (lines - 1);
      const len = 70 + ((i * 53) % 140);
      const xStart = -halfW + ((i * 97) % Math.max(40, Math.round(halfW * 1.4)));
      const col = i % 3 === 0 ? PALETTE_HEX.PURE_WHITE : accentHex;
      g.fillStyle(col, i % 2 === 0 ? 0.45 : 0.28);
      g.fillRect(xStart, y, len, i % 3 === 0 ? 2 : 1.5);
    }
  }

  private applyCutinUnitPortrait(img: Phaser.GameObjects.Image, unitId?: string, size = 104): boolean {
    if (!unitId) {
      img.setVisible(false);
      return false;
    }
    const gFrame = getGiantRobotSheetFrame(unitId);
    if (gFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY)) {
      img.setTexture(GIANT_ROBOTS_SHEET_KEY, gFrame).setDisplaySize(size, size).setVisible(true);
      return true;
    }
    const mActionSpec = getGiantActionAnimSpec(unitId);
    const mFrame = getGiantMonsterSheetFrame(unitId);
    if (mFrame !== undefined && mActionSpec && this.textures.exists(mActionSpec.sheetKey)) {
      img
        .setTexture(mActionSpec.sheetKey, mActionSpec.idleFrame)
        .setDisplaySize(size, size)
        .setVisible(true);
      const variant = getGiantMonsterVariantVisual(unitId);
      if (variant) img.setTint(variant.tint);
      else img.clearTint();
      return true;
    }
    if (mFrame !== undefined && this.textures.exists(GIANT_MONSTERS_SHEET_KEY)) {
      img.setTexture(GIANT_MONSTERS_SHEET_KEY, mFrame).setDisplaySize(size, size).setVisible(true);
      const variant = getGiantMonsterVariantVisual(unitId);
      if (variant) img.setTint(variant.tint);
      else img.clearTint();
      return true;
    }
    const hFrame = getR1HeroSheetFrame(unitId);
    if (hFrame !== undefined && this.textures.exists(R1_HEROES_SHEET_KEY)) {
      img.setTexture(R1_HEROES_SHEET_KEY, hFrame).setDisplaySize(size, size).setVisible(true);
      return true;
    }
    const vFrame = getR1VillainSheetFrame(unitId);
    if (vFrame !== undefined && this.textures.exists(R1_VILLAINS_SHEET_KEY)) {
      img.setTexture(R1_VILLAINS_SHEET_KEY, vFrame).setDisplaySize(size, size).setVisible(true);
      return true;
    }
    if (this.textures.exists(`portrait-${unitId}`)) {
      img.setTexture(`portrait-${unitId}`).setDisplaySize(size - 8, size - 8).setVisible(true);
      return true;
    }
    img.setVisible(false);
    return false;
  }

  private resolveCutinUnitIdByName(unitName: string): string | undefined {
    const clean = unitName.trim();
    if (!clean) return undefined;
    const gHero = GIANT_HERO_UNITS.find((u) => clean.includes(u.name) || u.name.includes(clean));
    if (gHero) return gHero.id;
    const gMon = GIANT_MONSTER_UNITS.find((u) => clean.includes(u.name) || u.name.includes(clean));
    if (gMon) return gMon.id;
    const r1H = R1_HERO_UNITS.find((u) => clean.includes(u.name) || u.name.includes(clean));
    if (r1H) return r1H.id;
    const r1V = R1_VILLAIN_UNITS.find((u) => clean.includes(u.name) || u.name.includes(clean));
    if (r1V) return r1V.id;
    return undefined;
  }

  private showComboCutin(payload: ComboCutinPayload): void {
    if (this.comboCutinTimer) {
      this.comboCutinTimer.remove(false);
      this.comboCutinTimer = null;
    }
    const [colA, colB] = payload.colors;
    const g = this.comboCutinBg;
    g.clear();
    const hw = 340;
    const hh = 54;
    const slant = 32;

    // 斜切色塊背景（左高右低平行四邊形＋雙色斜切飾帶）
    const outerPts = [
      new Phaser.Geom.Point(-hw + slant, -hh),
      new Phaser.Geom.Point(hw + slant, -hh),
      new Phaser.Geom.Point(hw - slant, hh),
      new Phaser.Geom.Point(-hw - slant, hh),
    ];
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    g.fillPoints(outerPts, true);
    g.fillStyle(colA, 0.28);
    g.fillPoints(
      [
        new Phaser.Geom.Point(-hw + slant + 16, -hh + 6),
        new Phaser.Geom.Point(-20, -hh + 6),
        new Phaser.Geom.Point(-52, hh - 6),
        new Phaser.Geom.Point(-hw - slant + 16, hh - 6),
      ],
      true
    );
    g.fillStyle(colB, 0.28);
    g.fillPoints(
      [
        new Phaser.Geom.Point(20, -hh + 6),
        new Phaser.Geom.Point(hw + slant - 16, -hh + 6),
        new Phaser.Geom.Point(hw - slant - 16, hh - 6),
        new Phaser.Geom.Point(-12, hh - 6),
      ],
      true
    );
    g.lineStyle(4, colA, 0.96);
    g.lineBetween(-hw + slant, -hh, hw + slant, -hh);
    g.lineStyle(4, colB, 0.96);
    g.lineBetween(-hw - slant, hh, hw - slant, hh);
    g.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.8);
    g.lineBetween(-hw + slant + 10, -hh + 7, hw + slant - 10, -hh + 7);
    g.lineBetween(-hw - slant + 10, hh - 7, hw - slant - 10, hh - 7);

    this.drawCutinSpeedLines(this.comboCutinSpeedLines, hw, hh - 8, colA);

    const hasLeft = this.applyCutinUnitPortrait(this.comboCutinLeftPortrait, payload.leftUnitId, 104);
    const hasRight = this.applyCutinUnitPortrait(this.comboCutinRightPortrait, payload.rightUnitId, 104);
    const isGiantKind = payload.kind === 'sentai_fusion' || payload.kind === 'sentai_finisher' || payload.kind === 'mech_loadout';
    if (!hasLeft) {
      this.drawCutinSilhouette(this.comboCutinSilhouetteLeft, -245, 4, colA, isGiantKind);
      this.comboCutinSilhouetteLeft.setVisible(true);
    } else {
      this.comboCutinSilhouetteLeft.setVisible(false);
    }
    if (!hasRight && (payload.rightUnitId || payload.kind === 'pair_combo')) {
      this.drawCutinSilhouette(this.comboCutinSilhouetteRight, 245, 4, colB, false);
      this.comboCutinSilhouetteRight.setVisible(true);
    } else {
      this.comboCutinSilhouetteRight.setVisible(false);
    }

    this.setCrispText(this.comboCutinTitle, `【${payload.title}】`);
    this.setCrispText(this.comboCutinSub, payload.subtitle);

    this.tweens.killTweensOf(this.comboCutinOverlay);
    this.tweens.killTweensOf(this.comboCutinSpeedLines);
    this.tweens.killTweensOf(this.comboCutinLeftPortrait);
    this.tweens.killTweensOf(this.comboCutinRightPortrait);
    this.tweens.killTweensOf(this.comboCutinSilhouetteLeft);
    this.tweens.killTweensOf(this.comboCutinSilhouetteRight);
    this.tweens.killTweensOf(this.comboCutinTitle);

    const baseScale = Math.min(1, Math.max(0.7, (this.scale.width - 24) / 720));
    const centerX = this.scale.width * 0.5;
    this.comboCutinOverlay.setPosition(centerX - 120, this.comboCutinOverlay.y || Math.round(this.scale.height * 0.27));
    this.comboCutinOverlay.setVisible(true);
    this.comboCutinOverlay.setAlpha(0);
    this.comboCutinOverlay.setScale(baseScale * 1.08, baseScale * 0.92);

    this.comboCutinSpeedLines.setX(-40);
    this.tweens.add({
      targets: this.comboCutinSpeedLines,
      x: 40,
      duration: 900,
      ease: 'Linear',
    });

    const leftTarget = hasLeft ? this.comboCutinLeftPortrait : this.comboCutinSilhouetteLeft;
    if (leftTarget.visible) {
      if (hasLeft) {
        this.comboCutinLeftPortrait.setX(-330).setScale(this.comboCutinLeftPortrait.scaleX * 1.15);
        this.tweens.add({
          targets: this.comboCutinLeftPortrait,
          x: -245,
          duration: 180,
          ease: 'Back.easeOut',
        });
      } else {
        this.comboCutinSilhouetteLeft.setX(-90);
        this.tweens.add({
          targets: this.comboCutinSilhouetteLeft,
          x: 0,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    }
    const rightTarget = hasRight ? this.comboCutinRightPortrait : this.comboCutinSilhouetteRight;
    if (rightTarget.visible) {
      if (hasRight) {
        this.comboCutinRightPortrait.setX(330);
        this.tweens.add({
          targets: this.comboCutinRightPortrait,
          x: 245,
          duration: 180,
          ease: 'Back.easeOut',
        });
      } else {
        this.comboCutinSilhouetteRight.setX(90);
        this.tweens.add({
          targets: this.comboCutinSilhouetteRight,
          x: 0,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    }

    this.comboCutinTitle.setX(48);
    this.tweens.add({
      targets: this.comboCutinTitle,
      x: 0,
      duration: 170,
      ease: 'Cubic.easeOut',
    });

    this.tweens.add({
      targets: this.comboCutinOverlay,
      x: centerX,
      alpha: 1,
      scaleX: baseScale,
      scaleY: baseScale,
      duration: 160,
      ease: 'Cubic.easeOut',
    });

    // 短暫定格後滑出（總時長 ~1180ms，與既有相若且絕不殘留）
    this.comboCutinTimer = this.time.delayedCall(920, () => {
      this.comboCutinTimer = null;
      if (!this.scene.isActive() || !this.comboCutinOverlay.visible) return;
      this.tweens.add({
        targets: this.comboCutinOverlay,
        x: centerX + 140,
        alpha: 0,
        duration: 240,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.comboCutinOverlay.setVisible(false);
          this.comboCutinOverlay.setX(centerX);
        },
      });
    });
  }

  private createCutsceneBanner(): void {
    this.portraitDialogueOverlay = new PortraitDialogueOverlay(this, 10025);
    this.portraitDialogueOverlay.setFaction(this.currentFaction);
  }

  private clearCutsceneQueue(): void {
    this.pendingCutsceneAfterIntro = null;
    this.portraitDialogueOverlay?.clear();
  }

  private flushPendingCutsceneAfterIntro(): void {
    if (
      this.chapterTransitionOverlay?.isActive() ||
      this.bossIntroOverlay?.isActive() ||
      this.deployOverlay?.visible ||
      this.eventOverlay?.visible
    ) {
      return;
    }
    if (this.eventPromptQueue.length > 0) {
      const nextEvt = this.eventPromptQueue.shift();
      if (nextEvt) {
        this.openEventChoiceModal(nextEvt);
        return;
      }
    }
    const pending = this.pendingCutsceneAfterIntro;
    this.pendingCutsceneAfterIntro = null;
    if (pending) {
      this.portraitDialogueOverlay?.enqueue(pending);
    }
  }

  private enqueueCutsceneBanner(payload: DialogueShowPayload): void {
    if (
      this.chapterTransitionOverlay?.isActive() ||
      this.bossIntroOverlay?.isActive() ||
      this.deployOverlay?.visible ||
      this.eventOverlay?.visible
    ) {
      this.pendingCutsceneAfterIntro = payload;
      return;
    }
    this.portraitDialogueOverlay?.enqueue(payload);
  }

  private playBossIntroSequence(payload: BossIntroPayload): void {
    if (!this.bossIntroOverlay) {
      this.game.events.emit('boss:introEnd');
      return;
    }
    this.portraitDialogueOverlay?.clear();
    // 防止 WARNING 三層疊：Boss 全屏登場警告啟動時即時收起其他警示橫幅
    this.dismissActiveTopBanners();
    this.invasionAlarmBanner?.setVisible(false);
    this.bossIntroOverlay.play(payload, () => {
      if (this.scene.isActive()) {
        this.game.events.emit('boss:introEnd');
        this.flushPendingCutsceneAfterIntro();
      }
    });
  }

  private createSpecialCloseupOverlay(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.letterboxTop = this.add
      .rectangle(0, -64, w, 64, PALETTE_HEX.VOID_BLACK, 0.96)
      .setOrigin(0, 0)
      .setDepth(9940)
      .setVisible(false);

    this.letterboxBottom = this.add
      .rectangle(0, h, w, 64, PALETTE_HEX.VOID_BLACK, 0.96)
      .setOrigin(0, 0)
      .setDepth(9940)
      .setVisible(false);

    this.specialBanner = this.add.container(w * 0.5, Math.round(h * 0.34)).setDepth(9945).setVisible(false);
    this.specialBannerBg = this.add.graphics();
    this.specialSpeedLines = this.add.graphics();
    this.specialSilhouetteGfx = this.add.graphics().setVisible(false);
    this.specialPortraitImg = this.add
      .image(-190, 0, 'portrait-justice')
      .setDisplaySize(124, 124)
      .setVisible(false);
    this.specialNamePlateText = this.add
      .text(-190, 44, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        backgroundColor: 'rgba(13, 14, 21, 0.88)',
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0.5, 0.5)
      .setVisible(false);
    this.specialUnitText = this.add
      .text(44, -22, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.CYBER_CYAN,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5);
    this.specialMoveText = this.add
      .text(44, 16, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '30px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        stroke: PALETTE.VOID_BLACK,
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5);
    this.specialBanner.add([
      this.specialBannerBg,
      this.specialSpeedLines,
      this.specialSilhouetteGfx,
      this.specialPortraitImg,
      this.specialNamePlateText,
      this.specialUnitText,
      this.specialMoveText,
    ]);
  }

  private clearSpecialTimer(): void {
    if (this.specialHideTimer) {
      this.specialHideTimer.remove(false);
      this.specialHideTimer = null;
    }
  }

  private showSpecialCloseup(payload: SpecialCloseupPayload): void {
    if (!this.letterboxTop || !this.letterboxBottom || !this.specialBanner) return;
    this.clearSpecialTimer();
    this.tweens.killTweensOf(this.letterboxTop);
    this.tweens.killTweensOf(this.letterboxBottom);
    this.tweens.killTweensOf(this.specialBanner);
    this.tweens.killTweensOf(this.specialSpeedLines);
    this.tweens.killTweensOf(this.specialPortraitImg);
    this.tweens.killTweensOf(this.specialSilhouetteGfx);
    this.tweens.killTweensOf(this.specialMoveText);

    const w = this.scale.width;
    const h = this.scale.height;
    const barH = Math.min(64, Math.max(46, Math.round(h * 0.085)));
    const accent = payload.accentColor ?? PALETTE_HEX.GOLD_BRIGHT;
    const halfW = Math.min(350, Math.max(220, Math.round(w * 0.38)));
    const halfH = 56;
    const slant = 36;

    // 原作式斜切色塊背景＋高反差斜邊亮帶
    const bg = this.specialBannerBg;
    bg.clear();
    bg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.92);
    bg.fillPoints(
      [
        new Phaser.Geom.Point(-halfW + slant, -halfH),
        new Phaser.Geom.Point(halfW + slant, -halfH),
        new Phaser.Geom.Point(halfW - slant, halfH),
        new Phaser.Geom.Point(-halfW - slant, halfH),
      ],
      true
    );
    bg.fillStyle(accent, 0.34);
    bg.fillPoints(
      [
        new Phaser.Geom.Point(-halfW + slant + 8, -halfH + 4),
        new Phaser.Geom.Point(-halfW + slant + 168, -halfH + 4),
        new Phaser.Geom.Point(-halfW - slant + 168, halfH - 4),
        new Phaser.Geom.Point(-halfW - slant + 8, halfH - 4),
      ],
      true
    );
    bg.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.8);
    bg.fillPoints(
      [
        new Phaser.Geom.Point(-halfW + slant + 164, -halfH + 8),
        new Phaser.Geom.Point(halfW + slant - 14, -halfH + 8),
        new Phaser.Geom.Point(halfW - slant - 14, halfH - 8),
        new Phaser.Geom.Point(-halfW - slant + 164, halfH - 8),
      ],
      true
    );
    bg.lineStyle(4, accent, 0.98);
    bg.lineBetween(-halfW + slant, -halfH, halfW + slant, -halfH);
    bg.lineBetween(-halfW - slant, halfH, halfW - slant, halfH);
    bg.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.9);
    bg.lineBetween(-halfW + slant + 14, -halfH + 8, halfW + slant - 14, -halfH + 8);
    bg.lineBetween(-halfW - slant + 14, halfH - 8, halfW - slant - 14, halfH - 8);

    this.drawCutinSpeedLines(this.specialSpeedLines, halfW, halfH - 8, accent);

    // 角色立繪／剪影解析（優先既有 portrait/roster 貼圖，缺圖用程式剪影＋名字牌）
    const portraitX = -halfW + 96;
    const resolvedUnitId = payload.unitId ?? this.resolveCutinUnitIdByName(payload.unitName);
    const hasPortrait = this.applyCutinUnitPortrait(this.specialPortraitImg, resolvedUnitId, 122);
    const isGiantName = /巨|王|機|霸|獸|神|龍/.test(payload.unitName);
    if (hasPortrait) {
      this.specialSilhouetteGfx.setVisible(false);
      this.specialNamePlateText.setVisible(false);
      const targetScaleX = this.specialPortraitImg.scaleX;
      const targetScaleY = this.specialPortraitImg.scaleY;
      this.specialPortraitImg
        .setPosition(portraitX - 90, -2)
        .setScale(targetScaleX * 1.24, targetScaleY * 1.24)
        .setVisible(true);
      this.tweens.add({
        targets: this.specialPortraitImg,
        x: portraitX,
        scaleX: targetScaleX,
        scaleY: targetScaleY,
        duration: 185,
        ease: 'Back.easeOut',
      });
    } else {
      this.specialPortraitImg.setVisible(false);
      this.drawCutinSilhouette(this.specialSilhouetteGfx, portraitX, 2, accent, isGiantName);
      this.specialSilhouetteGfx.setPosition(-90, 0).setVisible(true);
      this.setCrispText(this.specialNamePlateText, payload.unitName);
      this.specialNamePlateText.setPosition(portraitX, 42).setVisible(true);
      this.tweens.add({
        targets: this.specialSilhouetteGfx,
        x: 0,
        duration: 185,
        ease: 'Back.easeOut',
      });
    }

    const textCenterX = 48;
    this.setCrispText(this.specialUnitText, `★ ${payload.unitName} // 必殺技發動`);
    this.setCrispText(this.specialMoveText, `【${payload.specialName}】`);
    this.specialUnitText.setPosition(textCenterX, -22);
    this.specialMoveText.setPosition(textCenterX + 86, 16);
    this.tweens.add({
      targets: this.specialMoveText,
      x: textCenterX,
      duration: 185,
      ease: 'Cubic.easeOut',
    });

    this.specialSpeedLines.setX(-55);
    this.tweens.add({
      targets: this.specialSpeedLines,
      x: 55,
      duration: Math.max(450, (payload.durationMs ?? 1150) - 220),
      ease: 'Linear',
    });

    const bannerY = Math.max(barH + 74, Math.round(h * 0.28));
    const baseScale = Math.min(1, Math.max(0.68, (w - 28) / (halfW * 2 + 80)));

    this.letterboxTop.setSize(w, barH).setPosition(0, -barH).setVisible(true);
    this.letterboxBottom.setSize(w, barH).setPosition(0, h).setVisible(true);
    this.specialBanner
      .setPosition(w * 0.5 - 120, bannerY)
      .setScale(baseScale * 1.06, baseScale * 0.92)
      .setAlpha(0)
      .setVisible(true);
    this.specialActive = true;

    this.tweens.add({
      targets: this.letterboxTop,
      y: 0,
      duration: 150,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: this.letterboxBottom,
      y: h - barH,
      duration: 150,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: this.specialBanner,
      x: w * 0.5,
      scaleX: baseScale,
      scaleY: baseScale,
      alpha: 1,
      duration: 165,
      ease: 'Cubic.easeOut',
    });

    const totalMs = Math.max(500, payload.durationMs ?? 1150);
    const holdUntilMs = Math.max(260, totalMs - 220);
    this.specialHideTimer = this.time.delayedCall(holdUntilMs, () => {
      this.specialHideTimer = null;
      if (!this.scene.isActive()) return;
      this.hideSpecialCloseup();
    });
  }

  private hideSpecialCloseup(): void {
    this.clearSpecialTimer();
    if (!this.specialActive) return;
    this.specialActive = false;
    if (!this.letterboxTop || !this.letterboxBottom || !this.specialBanner) return;

    this.tweens.killTweensOf(this.letterboxTop);
    this.tweens.killTweensOf(this.letterboxBottom);
    this.tweens.killTweensOf(this.specialBanner);
    this.tweens.killTweensOf(this.specialSpeedLines);

    const w = this.scale.width;
    const h = this.scale.height;
    const barH = this.letterboxTop.height || 58;

    this.tweens.add({
      targets: this.letterboxTop,
      y: -barH,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (!this.specialActive && this.letterboxTop) this.letterboxTop.setVisible(false);
      },
    });
    this.tweens.add({
      targets: this.letterboxBottom,
      y: h,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (!this.specialActive && this.letterboxBottom) this.letterboxBottom.setVisible(false);
      },
    });
    this.tweens.add({
      targets: this.specialBanner,
      x: w * 0.5 + 140,
      alpha: 0,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (!this.specialActive && this.specialBanner) this.specialBanner.setVisible(false);
      },
    });
  }

  private playChapterStoryRecap(): void {
    const mission = getMissionById(this.currentMissionId);
    const story = mission.story;
    const lines: string[] = [
      ...story.missionIntroLines,
      ...(story.operatorCommsLines ?? []),
    ];
    const firstHeroScene = story.heroJoinScenes?.[0];
    if (firstHeroScene) {
      lines.push(...firstHeroScene.lines);
    }
    const commanderTaunt =
      story.bossTauntLines && story.bossTauntLines.length > 0
        ? story.bossTauntLines[story.bossTauntLines.length - 1]
        : undefined;
    if (commanderTaunt) {
      lines.push(commanderTaunt);
    }
    this.game.events.emit('cutscene:show', {
      header: `★ ${story.chapterTitle}`,
      lines,
      durationMs: 3200,
    });
  }

  private playFinalEndingSequence(missionId: number): void {
    const mission = getMissionById(missionId);
    const story = mission.story;
    const lines: string[] = [
      ...(story.endingLines ?? []),
      ...(story.epilogueLines ?? []),
    ];
    if (lines.length === 0) return;
    this.game.events.emit('cutscene:show', {
      header: `★ ${story.chapterTitle}・終極結局`,
      lines,
      durationMs: 3600,
    });
  }

  private syncCampaignStoryTriggers(state: HudStatePayload): void {
    const mission = getMissionById(state.missionId);
    const story = mission.story;
    this.currentMissionId = state.missionId;

    // 切換關卡或重開新局時重置本章劇情追蹤器
    if (
      this.storyInitializedMissionId !== state.missionId ||
      (state.gameHours < 0.25 &&
        state.missionClearScore === null &&
        this.clearStoryPlayedMissionId === state.missionId)
    ) {
      this.storyInitializedMissionId = state.missionId;
      this.lastSeenStoryMessage = state.lastMessage;
      this.lastDefeatedMidBosses = state.enemySummary.defeatedMidBosses;
      this.lastActiveMidBossLabel = state.enemySummary.activeMidBossLabel;
      this.lastGiantAliveCount = state.giantAliveCount;
      this.clearStoryPlayedMissionId = null;
      this.shownStoryBeatIds.clear();
      return;
    }

    // 1. 過關劇情：敵方司令擊敗台詞 + 章節過關對話 + 第八章終極結局與後記
    if (
      state.missionClearScore !== null &&
      this.clearStoryPlayedMissionId !== state.missionClearScore.missionId
    ) {
      this.clearStoryPlayedMissionId = state.missionClearScore.missionId;
      const lines: string[] = [];
      const bossDefeats = story.bossDefeatLines;
      const commanderDefeat =
        bossDefeats && bossDefeats.length > 0
          ? bossDefeats[bossDefeats.length - 1]
          : undefined;
      if (commanderDefeat) lines.push(commanderDefeat);
      if (story.chapterClearLines) lines.push(...story.chapterClearLines);
      if (state.missionClearScore.missionId >= MISSIONS.length) {
        if (story.endingLines) lines.push(...story.endingLines);
        if (story.epilogueLines) lines.push(...story.epilogueLines);
      }
      if (lines.length > 0) {
        this.game.events.emit('cutscene:show', {
          header:
            state.missionClearScore.missionId >= MISSIONS.length
              ? `★ ${story.chapterTitle}・全章制霸結局`
              : `★ ${story.chapterTitle}・過關捷報`,
          lines,
          durationMs: 3400,
        });
      }
      this.lastSeenStoryMessage = state.lastMessage;
      this.lastDefeatedMidBosses = state.enemySummary.defeatedMidBosses;
      this.lastActiveMidBossLabel = state.enemySummary.activeMidBossLabel;
      this.lastGiantAliveCount = state.giantAliveCount;
      return;
    }

    // 2. 巨大兵器新整備：觸發本章（或下一個未播放嘅）巨大機師就位對話
    if (state.giantAliveCount > this.lastGiantAliveCount) {
      const chapterPilotBeat = story.heroJoinScenes?.find(
        (b) => b.role === 'giant_pilot' && !this.shownStoryBeatIds.has(b.id)
      );
      let pilotBeat = chapterPilotBeat;
      if (!pilotBeat) {
        for (const m of MISSIONS) {
          const candidate = m.story.heroJoinScenes?.find(
            (b) => b.role === 'giant_pilot' && !this.shownStoryBeatIds.has(b.id)
          );
          if (candidate) {
            pilotBeat = candidate;
            break;
          }
        }
      }
      if (pilotBeat) {
        this.shownStoryBeatIds.add(pilotBeat.id);
        this.game.events.emit('cutscene:show', {
          header: pilotBeat.header,
          lines: pilotBeat.lines,
          durationMs: 3200,
          unitId: pilotBeat.unitId,
        });
      }
    }
    this.lastGiantAliveCount = state.giantAliveCount;

    // 3. 中Boss 被擊敗：播放對應中Boss 敗退台詞
    if (state.enemySummary.defeatedMidBosses > this.lastDefeatedMidBosses) {
      const defeatIdx = Math.max(0, state.enemySummary.defeatedMidBosses - 1);
      const defeatLine = story.bossDefeatLines?.[defeatIdx];
      if (defeatLine) {
        this.game.events.emit('cutscene:show', {
          header: `▲ 中Boss 敗退 // ${story.chapterTitle}`,
          lines: [defeatLine],
          durationMs: 3000,
          speakerSide: 'enemy',
        });
      }
    }
    this.lastDefeatedMidBosses = state.enemySummary.defeatedMidBosses;

    // 4. 中Boss 親自出動：播放對應中Boss 挑釁台詞
    if (
      state.enemySummary.activeMidBossLabel !== this.lastActiveMidBossLabel &&
      /親征|親自出動|boss_deployed/.test(state.enemySummary.activeMidBossLabel)
    ) {
      const tauntIdx = Math.min(
        state.enemySummary.defeatedMidBosses,
        Math.max(0, (story.bossTauntLines?.length ?? 1) - 1)
      );
      const tauntLine = story.bossTauntLines?.[tauntIdx];
      if (tauntLine) {
        this.game.events.emit('cutscene:show', {
          header: `▲ 中Boss 親征 // ${story.chapterTitle}`,
          lines: [tauntLine],
          durationMs: 3000,
          speakerSide: 'enemy',
        });
      }
    }
    this.lastActiveMidBossLabel = state.enemySummary.activeMidBossLabel;

    // 5. 訊息驅動事件：每日劇情事件、R1/R2 英雄與反派加盟對話、總攻敵司令挑釁
    if (state.lastMessage && state.lastMessage !== this.lastSeenStoryMessage) {
      const msg = state.lastMessage;
      this.lastSeenStoryMessage = msg;

      const matchedEvent = findEventStoryByMessage(msg);
      if (matchedEvent && matchedEvent.storyLines && matchedEvent.storyLines.length > 0) {
        this.game.events.emit('cutscene:show', {
          header: matchedEvent.storyHeader ?? `■ 事件 // ${matchedEvent.title}`,
          lines: matchedEvent.storyLines,
          durationMs: 3000,
        });
        return;
      }

      if (/直取【|突入敵方基地核心/.test(msg)) {
        const taunts = story.bossTauntLines;
        const commanderTaunt =
          taunts && taunts.length > 0 ? taunts[taunts.length - 1] : undefined;
        if (commanderTaunt) {
          this.game.events.emit('cutscene:show', {
            header: `▲ 決戰司令 // ${mission.enemyCommanderName}`,
            lines: [commanderTaunt],
            durationMs: 3000,
            speakerSide: 'enemy',
          });
        }
        return;
      }

      if (/招募|加盟|入隊|研究完成/.test(msg)) {
        const beat = getHeroJoinStoryBeat(msg);
        if (beat && !this.shownStoryBeatIds.has(beat.id)) {
          this.shownStoryBeatIds.add(beat.id);
          this.game.events.emit('cutscene:show', {
            header: beat.header,
            lines: beat.lines,
            durationMs: 3200,
            unitId: beat.unitId,
          });
        }
      }
    }
  }

  private createTutorialOverlay(): void {
    this.tutorialOverlay = this.add.container(0, 0);
    this.tutorialOverlay.setDepth(10002);
    this.tutorialOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.82);
    bg.setInteractive();
    this.bindUiHover(bg);

    const card = this.add.rectangle(0, 0, 760, 520, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setStrokeStyle(3, PALETTE_HEX.CYBER_CYAN, 1);

    const title = this.add.text(0, -222, '📘 新手教學 — 第一關快速通關指南', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '21px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.8,
    });
    title.setOrigin(0.5, 0.5);

    const body = this.add.text(
      -348,
      -186,
      '1. 挖掘尋寶：選用 [2] 挖地工具點擊地下軟土，開闢基地空間並尋找「特殊裝置」解鎖硬土。\n' +
        '2. 觸控操作：手機／平板可單指點選挖地與建造、單指拖曳移動鏡頭、雙指捏合縮放畫面。\n' +
        '3. 建造供電：開啟上方「建造」分頁，優先興建【動力室】，再相鄰建造研究室／保安室（斷動力即停運！）。\n' +
        '4. 格納庫與巨大兵器：建造 2×2【格納庫】並於「兵器」分頁整備巨大機器人，開戰時自動升空出擊。\n' +
        '5. 地上經營：於「地上」分頁興建百貨店＋放送局賺取資金、建農田補糧，並架設防禦砲台。\n' +
        '6. 迎擊與反攻：按 [K] 迎擊來襲敵軍；須資金、彈藥、部隊狀態與設施完好度四項達標（見「戰略」就緒度清單）方可突襲敵基或按 [L] 總攻斬首！',
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15.5px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 696 },
        lineSpacing: 8,
        letterSpacing: 0.4,
      }
    );

    const replayBtn = this.add.rectangle(-124, 214, 212, 44, PALETTE_HEX.CYBER_CYAN, 1);
    replayBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(replayBtn);
    replayBtn.on('pointerdown', () => {
      this.tutorialOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
      this.game.events.emit('onboarding:replay');
    });
    const replayTxt = this.add.text(-124, 214, '▶ 重播新手引導', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.5,
    });
    replayTxt.setOrigin(0.5, 0.5);

    const diffLabel = this.add
      .text(-336, 152, '遊戲難度：', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.4,
      })
      .setOrigin(0, 0.5);

    const tutDiffNodes: Phaser.GameObjects.GameObject[] = [diffLabel];
    DIFFICULTY_ORDER.forEach((diffId, idx) => {
      const cfg = getDifficultyConfig(diffId);
      const bx = -134 + idx * 176;
      const r = this.add.rectangle(bx, 152, 162, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0.5, 0.5);
      r.setStrokeStyle(1, PALETTE_HEX.SILVER_MIST, 0.85);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('difficulty:select', diffId));
      const t = this.add
        .text(bx, 152, cfg.label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15px',
          color: PALETTE.PURE_WHITE,
          letterSpacing: 0.4,
        })
        .setOrigin(0.5, 0.5);
      tutDiffNodes.push(r, t);
      this.difficultyButtons.push({ id: diffId, rect: r, text: t });
    });

    const closeBtn = this.add.rectangle(124, 214, 212, 44, PALETTE_HEX.GOLD_BRIGHT, 1);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      this.tutorialOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const closeTxt = this.add.text(124, 214, '明白，開始遊戲！', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.5,
    });
    closeTxt.setOrigin(0.5, 0.5);

    this.tutorialOverlay.add([
      bg, card, title, body, replayBtn, replayTxt, ...tutDiffNodes, closeBtn, closeTxt,
    ]);
  }

  private createCodexOverlay(): void {
    this.codexOverlay = this.add.container(0, 0);
    this.codexOverlay.setDepth(10002);
    this.codexOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.82);
    bg.setInteractive();
    this.bindUiHover(bg);

    const card = this.add.rectangle(0, 0, 980, 680, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setStrokeStyle(3, PALETTE_HEX.GOLD_BRIGHT, 1);

    const title = this.add.text(-464, -304, '📖 單位圖鑑', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '20px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.6,
    });
    title.setOrigin(0, 0.5);

    const rosterPage = this.add.container(0, 0);
    const r2Page = this.add.container(0, 0);
    const giantPage = this.add.container(0, 0);
    this.codexCustomHeroPage = this.add.container(0, 0);
    this.codexCustomHeroContent = this.add.container(0, 0);
    this.codexCustomHeroPage.add(this.codexCustomHeroContent);
    r2Page.setVisible(false);
    giantPage.setVisible(false);
    this.codexCustomHeroPage.setVisible(false);

    const tabRosterRect = this.add.rectangle(30, -304, 114, 40, PALETTE_HEX.GOLD_BRIGHT, 1);
    tabRosterRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabRosterRect);
    const tabRosterTxt = this.add
      .text(30, -304, '基礎＆R1', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
        letterSpacing: 0.4,
      })
      .setOrigin(0.5, 0.5);

    const tabR2Rect = this.add.rectangle(152, -304, 114, 40, PALETTE_HEX.SLATE_BLUE, 1);
    tabR2Rect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabR2Rect);
    const tabR2Txt = this.add
      .text(152, -304, 'R2新角', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      })
      .setOrigin(0.5, 0.5);

    const tabGiantRect = this.add.rectangle(286, -304, 138, 40, PALETTE_HEX.SLATE_BLUE, 1);
    tabGiantRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabGiantRect);
    const tabGiantTxt = this.add
      .text(286, -304, '巨大機＆怪獸', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.4,
      })
      .setOrigin(0.5, 0.5);

    const tabCustomRect = this.add.rectangle(414, -304, 102, 40, PALETTE_HEX.SLATE_BLUE, 1);
    tabCustomRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(tabCustomRect);
    const tabCustomTxt = this.add
      .text(414, -304, '自訂英雄', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const switchCodexTab = (tab: 'r1' | 'r2' | 'giant' | 'custom'): void => {
      rosterPage.setVisible(tab === 'r1');
      r2Page.setVisible(tab === 'r2');
      giantPage.setVisible(tab === 'giant');
      this.codexCustomHeroPage.setVisible(tab === 'custom');
      if (tab === 'custom') {
        this.refreshCodexCustomHeroPage();
      }
      tabRosterRect.setFillStyle(tab === 'r1' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(tabRosterTxt, tab === 'r1' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      tabR2Rect.setFillStyle(tab === 'r2' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(tabR2Txt, tab === 'r2' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      tabGiantRect.setFillStyle(tab === 'giant' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(tabGiantTxt, tab === 'giant' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      tabCustomRect.setFillStyle(tab === 'custom' ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(tabCustomTxt, tab === 'custom' ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      audioSystem.playSfx('click');
    };
    tabRosterRect.on('pointerdown', () => switchCodexTab('r1'));
    tabR2Rect.on('pointerdown', () => switchCodexTab('r2'));
    tabGiantRect.on('pointerdown', () => switchCodexTab('giant'));
    tabCustomRect.on('pointerdown', () => switchCodexTab('custom'));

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
      -464,
      -274,
      `【初始英雄】${jHeroes}\n` +
        `【初始怪人】${eHeroes}\n` +
        `【巨大兵器】${giants}\n` +
        `【組合技】${combos}`,
      {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 928 },
        lineSpacing: 5,
        letterSpacing: 0.3,
      }
    );

    const r1Header = this.add.text(-464, -148, '★ R1 新增正派英雄（H01–H05）                        ★ R1 新增邪派反派（V01–V05）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.CYBER_CYAN,
      letterSpacing: 0.4,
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
      startY = -114,
      rowStep = 76
    ): void => {
      list.forEach((u, idx) => {
        const y = startY + idx * rowStep;
        const rowBg = this.add.rectangle(startX + 228, y + 26, 456, 68, PALETTE_HEX.SLATE_BLUE, 0.55);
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
              .image(startX + 24, y + 26, r1Sheet.key, r1Sheet.frame)
              .setDisplaySize(42, 42)
          : this.add
              .image(startX + 24, y + 26, useWolvArt ? 'sprite-wolverine-art' : `portrait-${u.id}`)
              .setDisplaySize(38, 38);
        const animSpr = r1Sheet
          ? this.add
              .sprite(startX + 64, y + 26, r1Sheet.key, r1Sheet.frame)
              .setDisplaySize(38, 38)
          : this.add
              .sprite(startX + 64, y + 26, useWolvArt ? 'sprite-wolverine-art' : `sprite-${u.id}-walk-0`)
              .setDisplaySize(34, 34);
        if (!r1Sheet && !useWolvArt && this.anims.exists(`${u.id}-walk`)) {
          animSpr.play(`${u.id}-walk`);
        }

        const method = methodLabel[u.acquireMethod ?? 'event'] ?? '事件';
        const gate = u.unlockMission && u.unlockMission > 1 ? `・關${u.unlockMission}` : '';
        const info = this.add.text(
          startX + 90,
          y + 26,
          `${u.name} [${u.flying ? '飛行' : '地面'}]  取得:${method}${gate}\n` +
            `HP${u.maxHp} 攻${u.atk} 防${u.def} 必殺${u.special}「${u.specialName ?? ''}」`,
          {
            fontFamily: UI_FONT_FAMILY,
            fontSize: '13.5px',
            color: PALETTE.PURE_WHITE,
            lineSpacing: 5,
            letterSpacing: 0.3,
            wordWrap: { width: 358 },
          }
        ).setOrigin(0, 0.5);
        target.push(rowBg, portrait, animSpr, info);
      });
    };

    renderColumn(R1_HERO_UNITS, -464, r1Items);
    renderColumn(R1_VILLAIN_UNITS, 8, r1Items);
    rosterPage.add([body, r1Header, ...r1Items]);

    const r2Header = this.add.text(
      -464,
      -268,
      '★ R2 最終擴充正派英雄（H06–H10）                    ★ R2 最終擴充邪派反派（V06–V10）',
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.CYBER_CYAN,
        letterSpacing: 0.4,
      }
    );
    renderColumn(R2_HERO_UNITS, -464, r2Items, -226, 94);
    renderColumn(R2_VILLAIN_UNITS, 8, r2Items, -226, 94);
    r2Page.add([r2Header, ...r2Items]);

    const giantHeader = this.add.text(
      -464,
      -268,
      '★ 我方巨大機器人（G01–G04）                     ★ 敵方巨大怪獸 Boss（M01–M06，含2種變體）',
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.CYBER_CYAN,
        letterSpacing: 0.4,
      }
    );
    const giantItems: Phaser.GameObjects.GameObject[] = [giantHeader];
    const renderGiantColumn = (
      list: typeof GIANT_HERO_UNITS,
      startX: number,
      isMonster: boolean
    ): void => {
      const compact = list.length > 4;
      const startY = compact ? -232 : -226;
      const rowStep = compact ? 71 : 116;
      const rowH = compact ? 65 : 104;
      const rowHalfH = Math.round(rowH * 0.5);
      const iconDim = compact ? 54 : 76;
      const infoFontSize = compact ? '11.5px' : '14px';
      const infoLineSpacing = compact ? 2.5 : 6;
      list.forEach((u, idx) => {
        const y = startY + idx * rowStep;
        const variantVisual = isMonster ? getGiantMonsterVariantVisual(u.id) : undefined;
        const rowBg = this.add.rectangle(
          startX + 228,
          y + rowHalfH,
          456,
          rowH,
          isMonster ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE,
          0.65
        );
        rowBg.setStrokeStyle(
          1,
          variantVisual
            ? variantVisual.auraColor
            : isMonster
              ? PALETTE_HEX.CRIMSON_RED
              : PALETTE_HEX.GOLD_BRIGHT,
          0.88
        );

        const mActionSpec = isMonster ? getGiantActionAnimSpec(u.id) : undefined;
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
          mActionSpec && this.textures.exists(mActionSpec.sheetKey)
            ? this.add
                .image(startX + 42, y + rowHalfH, mActionSpec.sheetKey, mActionSpec.idleFrame)
                .setDisplaySize(iconDim, iconDim)
            : frame !== undefined && this.textures.exists(sheetKey)
              ? this.add.image(startX + 42, y + rowHalfH, sheetKey, frame).setDisplaySize(iconDim, iconDim)
              : this.add.image(startX + 42, y + rowHalfH, fallbackKey, 0).setDisplaySize(iconDim - 6, iconDim);
        if (variantVisual) {
          icon.setTint(variantVisual.tint);
        }

        const monsterBoss = isMonster ? getMonsterBossProfile(u.id) : undefined;
        const roleTag = isMonster
          ? monsterBoss?.isVariantFallback
            ? '變體・fallback'
            : '怪獸Boss'
          : u.id === 'giant_g03'
            ? '五機合體'
            : '巨大英雄';
        const partTag = monsterBoss?.weakPartName ? `｜部位：${monsterBoss.weakPartName}` : '';
        const skillTag = monsterBoss?.signatureSkillSummary
          ? `｜特技：${monsterBoss.signatureSkillSummary}`
          : '';
        const extraLine = monsterBoss
          ? `弱點：${formatBossWeaknesses(monsterBoss.weaknesses)}${partTag}${skillTag}`
          : `絕招：「${u.specialName ?? ''}」  ${u.flying ? '空戰可' : '陸戰型'}`;
        const info = this.add.text(
          startX + 82,
          y + rowHalfH,
          `${u.name} [${roleTag}]  HP ${u.maxHp} 攻 ${u.atk} 防 ${u.def}\n` +
            extraLine,
          {
            fontFamily: UI_FONT_FAMILY,
            fontSize: infoFontSize,
            color: PALETTE.PURE_WHITE,
            lineSpacing: infoLineSpacing,
            letterSpacing: 0.2,
            wordWrap: { width: 368 },
          }
        ).setOrigin(0, 0.5);
        giantItems.push(rowBg, icon, info);
      });
    };
    renderGiantColumn(GIANT_HERO_UNITS, -464, false);
    renderGiantColumn(GIANT_MONSTER_UNITS, 8, true);

    const chapterWeakEntries = Object.values(CHAPTER_BOSS_PROFILES).map(
      (bp) => `第${bp.missionId}章 ${bp.name.split('・')[1] ?? bp.name}：${formatBossWeaknesses(bp.weaknesses)}`
    );
    const chapterWeakStrip = this.add.text(
      -404,
      206,
      `🔍 8 章司令 Boss 弱點情報（命中 +35% 並可打斷蓄力大招）：\n` +
        `${chapterWeakEntries.slice(0, 4).join(' ｜ ')}\n` +
        `${chapterWeakEntries.slice(4, 8).join(' ｜ ')}`,
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '10.5px',
        color: PALETTE.GOLD_BRIGHT,
        lineSpacing: 4,
        wordWrap: { width: 808 },
      }
    );
    giantItems.push(chapterWeakStrip);
    giantPage.add(giantItems);

    const closeBtn = this.add.rectangle(0, 304, 196, 44, PALETTE_HEX.CYBER_CYAN, 1);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      this.codexOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const closeTxt = this.add.text(0, 304, '關閉圖鑑', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.5,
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
      tabCustomRect,
      tabCustomTxt,
      rosterPage,
      r2Page,
      giantPage,
      this.codexCustomHeroPage,
      closeBtn,
      closeTxt,
    ]);
    this.refreshCodexCustomHeroPage();
  }

  private getCustomHeroSpriteSpec(): { key: string; frame?: number } {
    if (this.textures.exists(R1_HEROES_SHEET_KEY)) {
      return { key: R1_HEROES_SHEET_KEY, frame: 0 };
    }
    if (this.textures.exists('wolverine-sheet')) {
      return { key: 'wolverine-sheet', frame: 0 };
    }
    if (this.textures.exists('staff-guard-sheet')) {
      return { key: 'staff-guard-sheet', frame: 0 };
    }
    return { key: 'portrait-justice' };
  }

  private createHeroTechTreeOverlay(): void {
    this.heroTechTreeOverlay = this.add.container(0, 0);
    this.heroTechTreeOverlay.setDepth(10003);
    this.heroTechTreeOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 2400, 1600, PALETTE_HEX.VOID_BLACK, 0.84);
    bg.setInteractive();
    this.bindUiHover(bg);
    this.heroTechTreeOverlay.add(bg);

    const cardW = 1180;
    const cardH = 700;
    const vpX = -572;
    const vpY = -280;
    const vpW = 776;
    const vpH = 562;
    const vpCx = vpX + vpW / 2;
    const vpCy = vpY + vpH / 2;

    const panelGfx = this.add.graphics();
    this.drawMetalPanel(panelGfx, -cardW / 2, -cardH / 2, cardW, cardH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.98,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    // 左側節點網格內凹視窗（支援縮放與平移）
    this.drawRecessedWell(panelGfx, vpX, vpY, vpW, vpH, PALETTE_HEX.VOID_BLACK, 0.96, false);
    // 右側節點詳情與敵方情報內凹視窗
    this.drawRecessedWell(panelGfx, 216, -280, 356, 330, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.drawRecessedWell(panelGfx, 216, 58, 356, 148, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.drawRecessedWell(panelGfx, 216, 214, 356, 68, PALETTE_HEX.VOID_BLACK, 0.9, false);
    // 底部總加成條
    this.drawRecessedWell(panelGfx, -572, 290, 1144, 44, PALETTE_HEX.VOID_BLACK, 0.95, true);
    this.heroTechTreeOverlay.add(panelGfx);

    const title = this.add.text(-570, -318, '⚡ 全基地科技天賦星盤（10 分支）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '18px',
      color: PALETTE.GOLD_BRIGHT,
    }).setOrigin(0, 0.5);
    this.heroTechTreeHeaderPointsText = this.add.text(-252, -318, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.CYBER_CYAN,
    }).setOrigin(0, 0.5);
    this.heroTechTreeOverlay.add([title, this.heroTechTreeHeaderPointsText]);

    // 切換檢視我方／邪派 AI 科技樹
    this.heroTechTreeViewToggleRect = this.add
      .rectangle(290, -316, 134, 38, PALETTE_HEX.SLATE_BLUE, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.heroTechTreeViewToggleRect);
    this.heroTechTreeViewToggleRect.on('pointerdown', () => {
      this.heroTechTreeViewMode = this.heroTechTreeViewMode === 'player' ? 'enemy' : 'player';
      audioSystem.playSfx('click');
      this.renderHeroTechTreeOverlay();
    });
    this.heroTechTreeViewToggleText = this.add
      .text(290, -316, '檢視：我方', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.heroTechTreeOverlay.add(this.heroTechTreeViewToggleRect);
    this.attachButtonBevel(
      this.heroTechTreeViewToggleRect,
      this.heroTechTreeViewToggleText,
      this.heroTechTreeOverlay,
      PALETTE_HEX.ROYAL_PURPLE
    );
    this.heroTechTreeOverlay.add(this.heroTechTreeViewToggleText);

    // 重置退點按鈕
    this.heroTechTreeResetBtnRect = this.add
      .rectangle(418, -316, 108, 38, PALETTE_HEX.AMBER_ORANGE, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.heroTechTreeResetBtnRect);
    this.heroTechTreeResetBtnRect.on('pointerdown', () => {
      this.game.events.emit('hero-tech:reset');
    });
    const resetTxt = this.add
      .text(418, -316, '重置退點', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.heroTechTreeOverlay.add(this.heroTechTreeResetBtnRect);
    this.attachButtonBevel(
      this.heroTechTreeResetBtnRect,
      resetTxt,
      this.heroTechTreeOverlay,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.heroTechTreeOverlay.add(resetTxt);

    // 關閉按鈕
    const closeRect = this.add
      .rectangle(526, -316, 90, 38, PALETTE_HEX.CRIMSON_RED, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(closeRect);
    closeRect.on('pointerdown', () => {
      this.heroTechTreeOverlay.setVisible(false);
      this.heroTechTreeDragging = false;
      this.registry.set('pointerOverUI', false);
      audioSystem.playSfx('click');
    });
    const closeTxt = this.add
      .text(526, -316, '✕ 關閉', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.heroTechTreeOverlay.add(closeRect);
    this.attachButtonBevel(closeRect, closeTxt, this.heroTechTreeOverlay);
    this.heroTechTreeOverlay.add(closeTxt);

    // 視窗底層平移拖曳熱區
    const panZone = this.add
      .rectangle(vpCx, vpCy, vpW, vpH, PALETTE_HEX.VOID_BLACK, 0.001)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(panZone);
    panZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.beginHeroTechTreeDrag(pointer);
    });
    this.heroTechTreeOverlay.add(panZone);

    // 可縮放平移之星盤畫布容器＋幾何遮罩（嚴格裁切於左側視窗內）
    this.heroTechTreeCanvasContainer = this.add.container(vpCx, vpCy);
    this.heroTechTreeOverlay.add(this.heroTechTreeCanvasContainer);
    this.heroTechTreeMaskGfx = this.add.graphics().setVisible(false);
    this.heroTechTreeCanvasContainer.setMask(this.heroTechTreeMaskGfx.createGeometryMask());

    // 圖形畫布層（連線、背景導引環、節點外框與填色）
    this.heroTechTreeGraphGfx = this.add.graphics();
    this.heroTechTreeCanvasContainer.add(this.heroTechTreeGraphGfx);

    // 中央核心文字
    const coreTxt = this.add
      .text(0, 0, '基地核心', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);
    this.heroTechTreeCanvasContainer.add(coreTxt);

    // 10 大分支外環徽標
    for (const elId of HERO_TECH_ELEMENT_ORDER) {
      const elMeta = HERO_TECH_ELEMENTS[elId];
      const rad = (elMeta.angleDeg * Math.PI) / 180;
      const bx = Math.round(Math.cos(rad) * 572 * 1.08);
      const by = Math.round(Math.sin(rad) * 562);
      const lbl = this.add
        .text(bx, by, `${elMeta.icon} ${elMeta.name}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '16px',
          color: elMeta.color,
          backgroundColor: PALETTE.VOID_BLACK,
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5, 0.5);
      this.heroTechTreeCanvasContainer.add(lbl);
    }

    // 100 個可互動節點熱區與短標籤
    for (const node of HERO_TECH_NODES) {
      const nx = node.x;
      const ny = node.y;
      const hitRadius =
        node.tier === 'keystone'
          ? 24
          : node.tier === 'notable'
            ? 20
            : node.tier === 'root'
              ? 18
              : 15;
      const hitZone = this.add
        .rectangle(nx, ny, hitRadius * 2, hitRadius * 2, PALETTE_HEX.VOID_BLACK, 0.001)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(hitZone);
      hitZone.on('pointerover', () => {
        if (!this.heroTechTreeDragging && this.heroTechTreeSelectedNodeId !== node.id) {
          this.heroTechTreeSelectedNodeId = node.id;
          this.renderHeroTechTreeOverlay();
        }
      });
      hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.beginHeroTechTreeDrag(pointer);
      });
      hitZone.on('pointerup', () => {
        if (this.heroTechTreeDragMoved) return;
        this.heroTechTreeSelectedNodeId = node.id;
        if (this.heroTechTreeViewMode === 'player') {
          this.game.events.emit('hero-tech:allocate', node.id);
        } else {
          this.renderHeroTechTreeOverlay();
        }
      });

      const nodeTxt = this.add
        .text(nx, ny, node.shortLabel, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: node.tier === 'keystone' ? '14px' : node.tier === 'notable' ? '13.5px' : '13px',
          color: PALETTE.SILVER_MIST,
        })
        .setOrigin(0.5, 0.5);
      this.heroTechTreeNodeLabels.set(node.id, nodeTxt);
      this.heroTechTreeCanvasContainer.add([hitZone, nodeTxt]);
    }

    // 左上角縮放控制列（置於視窗上方，不隨畫布裁切）
    const zoomBtnY = -258;
    const makeZoomBtn = (x: number, w: number, label: string, onClick: () => void): void => {
      const r = this.add
        .rectangle(x, zoomBtnY, w, 30, PALETTE_HEX.SLATE_BLUE, 0.92)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => {
        audioSystem.playSfx('click');
        onClick();
      });
      const t = this.add
        .text(x, zoomBtnY, label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.heroTechTreeOverlay.add([r, t]);
    };

    makeZoomBtn(-546, 32, '－', () => this.adjustHeroTechTreeZoom(-0.14));
    this.heroTechTreeZoomText = this.add
      .text(-502, zoomBtnY, '48%', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13.5px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);
    this.heroTechTreeOverlay.add(this.heroTechTreeZoomText);
    makeZoomBtn(-458, 32, '＋', () => this.adjustHeroTechTreeZoom(0.14));
    makeZoomBtn(-406, 56, '全景', () => {
      this.heroTechTreeZoom = 0.48;
      this.heroTechTreePanX = 0;
      this.heroTechTreePanY = 0;
      this.applyHeroTechTreeViewportTransform();
    });
    makeZoomBtn(-344, 56, '置中', () => {
      this.heroTechTreeZoom = 0.88;
      this.heroTechTreePanX = 0;
      this.heroTechTreePanY = 0;
      this.applyHeroTechTreeViewportTransform();
    });

    // 視窗底部 10 大分支快速跳轉列
    const pillStartX = -530;
    const pillStep = 76;
    HERO_TECH_ELEMENT_ORDER.forEach((elId, idx) => {
      const meta = HERO_TECH_ELEMENTS[elId];
      const px = pillStartX + idx * pillStep;
      const py = 262;
      const pill = this.add
        .rectangle(px, py, 72, 28, PALETTE_HEX.DEEP_NAVY, 0.92)
        .setStrokeStyle(1, meta.hex, 0.95)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(pill);
      pill.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.focusHeroTechTreeBranch(elId);
      });
      const pillTxt = this.add
        .text(px, py, `${meta.icon}${meta.shortTag}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          color: meta.color,
        })
        .setOrigin(0.5, 0.5);
      this.heroTechTreeOverlay.add([pill, pillTxt]);
    });

    // 全域滑鼠拖曳與滾輪縮放監聽（僅於天賦星盤開啟時生效）
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.heroTechTreeOverlay.visible || !this.heroTechTreeDragging) return;
      const scale = this.heroTechTreeOverlay.scaleX || 1;
      const dx = (pointer.x - this.heroTechTreeDragStartX) / scale;
      const dy = (pointer.y - this.heroTechTreeDragStartY) / scale;
      if (Math.hypot(dx, dy) > 5) {
        this.heroTechTreeDragMoved = true;
      }
      this.heroTechTreePanX = Phaser.Math.Clamp(this.heroTechTreePanStartX + dx, -560, 560);
      this.heroTechTreePanY = Phaser.Math.Clamp(this.heroTechTreePanStartY + dy, -520, 520);
      this.applyHeroTechTreeViewportTransform();
    });
    this.input.on('pointerup', () => {
      this.heroTechTreeDragging = false;
    });
    this.input.on(
      'wheel',
      (_p: Phaser.Input.Pointer, _o: Phaser.GameObjects.GameObject[], _dx: number, deltaY: number) => {
        if (!this.heroTechTreeOverlay.visible) return;
        this.adjustHeroTechTreeZoom(deltaY > 0 ? -0.09 : 0.09);
      }
    );

    // 右側 Tooltip 詳情面板
    this.heroTechTreeTooltipTitle = this.add.text(228, -268, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '18px',
      color: PALETTE.GOLD_BRIGHT,
      wordWrap: { width: 332 },
    });
    this.heroTechTreeTooltipMeta = this.add.text(228, -238, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.CYBER_CYAN,
      wordWrap: { width: 332 },
    });
    this.heroTechTreeTooltipPrereq = this.add.text(228, -210, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.SILVER_MIST,
      wordWrap: { width: 332 },
      lineSpacing: 5,
    });
    this.heroTechTreeTooltipDesc = this.add.text(228, -162, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
      wordWrap: { width: 332 },
    });

    this.heroTechTreeLearnBtnRect = this.add
      .rectangle(394, 20, 326, 42, PALETTE_HEX.EMERALD_GREEN, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.heroTechTreeLearnBtnRect);
    this.heroTechTreeLearnBtnRect.on('pointerdown', () => {
      if (this.heroTechTreeViewMode === 'player') {
        this.game.events.emit('hero-tech:allocate', this.heroTechTreeSelectedNodeId);
      }
    });
    this.heroTechTreeLearnBtnText = this.add
      .text(394, 20, '點擊學習此節點 (-1點)', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.heroTechTreeEnemyIntelText = this.add.text(228, 66, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.CRIMSON_RED,
      lineSpacing: 5,
      wordWrap: { width: 332 },
    });

    const sourceHintText = this.add.text(
      228,
      222,
      '💡 勝戰(+2~3)｜研究(+2)｜寶箱(+1)｜每日(+1)\n拖曳平移・滾輪縮放・點選下方分支聚焦，免費退點。',
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        color: PALETTE.SILVER_MIST,
        lineSpacing: 5,
        wordWrap: { width: 334 },
      }
    );

    this.heroTechTreeStatsSummaryText = this.add.text(-560, 302, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.GOLD_BRIGHT,
      wordWrap: { width: 1120 },
    });

    this.heroTechTreeOverlay.add([
      this.heroTechTreeTooltipTitle,
      this.heroTechTreeTooltipMeta,
      this.heroTechTreeTooltipPrereq,
      this.heroTechTreeTooltipDesc,
      this.heroTechTreeLearnBtnRect,
      this.heroTechTreeLearnBtnText,
      this.heroTechTreeEnemyIntelText,
      sourceHintText,
      this.heroTechTreeStatsSummaryText,
    ]);

    this.applyHeroTechTreeViewportTransform();
  }

  private beginHeroTechTreeDrag(pointer: Phaser.Input.Pointer): void {
    this.heroTechTreeDragging = true;
    this.heroTechTreeDragMoved = false;
    this.heroTechTreeDragStartX = pointer.x;
    this.heroTechTreeDragStartY = pointer.y;
    this.heroTechTreePanStartX = this.heroTechTreePanX;
    this.heroTechTreePanStartY = this.heroTechTreePanY;
  }

  private adjustHeroTechTreeZoom(delta: number): void {
    this.heroTechTreeZoom = Phaser.Math.Clamp(this.heroTechTreeZoom + delta, 0.4, 1.55);
    this.applyHeroTechTreeViewportTransform();
  }

  private focusHeroTechTreeBranch(elId: (typeof HERO_TECH_ELEMENT_ORDER)[number]): void {
    const meta = HERO_TECH_ELEMENTS[elId];
    const rad = (meta.angleDeg * Math.PI) / 180;
    this.heroTechTreeZoom = 0.88;
    this.heroTechTreePanX = Phaser.Math.Clamp(-Math.round(Math.cos(rad) * 285 * this.heroTechTreeZoom), -560, 560);
    this.heroTechTreePanY = Phaser.Math.Clamp(-Math.round(Math.sin(rad) * 265 * this.heroTechTreeZoom), -520, 520);
    const rootNode = HERO_TECH_NODES.find((n) => n.element === elId && n.tier === 'root');
    if (rootNode) {
      this.heroTechTreeSelectedNodeId = rootNode.id;
    }
    this.applyHeroTechTreeViewportTransform();
    this.renderHeroTechTreeOverlay();
  }

  private applyHeroTechTreeViewportTransform(): void {
    if (!this.heroTechTreeCanvasContainer) return;
    const vpCx = -184;
    const vpCy = 1;
    this.heroTechTreeCanvasContainer.setPosition(vpCx + this.heroTechTreePanX, vpCy + this.heroTechTreePanY);
    this.heroTechTreeCanvasContainer.setScale(this.heroTechTreeZoom);
    if (this.heroTechTreeZoomText) {
      this.heroTechTreeZoomText.setText(`${Math.round(this.heroTechTreeZoom * 100)}%`);
    }
  }

  private updateHeroTechTreeMask(): void {
    if (!this.heroTechTreeMaskGfx || !this.heroTechTreeOverlay) return;
    const sx = this.heroTechTreeOverlay.scaleX || 1;
    const sy = this.heroTechTreeOverlay.scaleY || 1;
    const mx = this.heroTechTreeOverlay.x + -572 * sx;
    const my = this.heroTechTreeOverlay.y + -280 * sy;
    const mw = 776 * sx;
    const mh = 562 * sy;
    this.heroTechTreeMaskGfx.clear();
    this.heroTechTreeMaskGfx.fillStyle(0xffffff, 1);
    this.heroTechTreeMaskGfx.fillRect(mx, my, mw, mh);
  }

  private renderHeroTechTreeOverlay(): void {
    if (!this.heroTechTreeOverlay || !this.heroTechTreeGraphGfx) return;
    const st = this.lastHeroTechTreeState;
    const isPlayerView = this.heroTechTreeViewMode === 'player';
    const activeAllocated = isPlayerView ? st.playerAllocated : st.enemyAllocated;
    const allocatedSet = new Set<string>(activeAllocated);

    this.heroTechTreeHeaderPointsText.setText(
      `剩餘點數：${st.playerPoints}（已點 ${st.playerAllocated.length}/${HERO_TECH_NODES.length}）｜邪派AI：已點 ${st.enemyAllocated.length}`
    );
    this.heroTechTreeViewToggleRect.setFillStyle(
      isPlayerView ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.CRIMSON_RED,
      1
    );
    this.heroTechTreeViewToggleText.setText(isPlayerView ? '檢視：我方' : '檢視：邪派AI');
    this.heroTechTreeResetBtnRect.setVisible(isPlayerView);

    const g = this.heroTechTreeGraphGfx;
    g.clear();

    // 背景同心星盤導引環＋十方位輻射線
    g.lineStyle(1, PALETTE_HEX.SLATE_BLUE, 0.28);
    for (const r of [115, 200, 265, 325, 415, 505]) {
      g.strokeEllipse(0, 0, r * 2.16, r * 2);
    }
    for (const elId of HERO_TECH_ELEMENT_ORDER) {
      const meta = HERO_TECH_ELEMENTS[elId];
      const rad = (meta.angleDeg * Math.PI) / 180;
      g.lineStyle(1, meta.hex, 0.14);
      g.lineBetween(0, 0, Math.cos(rad) * 535 * 1.08, Math.sin(rad) * 535);
    }

    // 繪製中央核心到 10 個起點節點與所有網格分枝／跨系橋接連線
    for (const node of HERO_TECH_NODES) {
      const nx = node.x;
      const ny = node.y;
      const nodeState = getHeroTechNodeState(node.id, allocatedSet);
      const elHex = HERO_TECH_ELEMENTS[node.element].hex;

      if (node.prereqs.length === 0) {
        const lineColor =
          nodeState === 'allocated'
            ? elHex
            : nodeState === 'available'
              ? PALETTE_HEX.GOLD_BRIGHT
              : PALETTE_HEX.STEEL_GRAY;
        const lineW = nodeState === 'allocated' ? 3.5 : 1.8;
        g.lineStyle(lineW, lineColor, nodeState === 'allocated' ? 0.95 : 0.5);
        g.lineBetween(0, 0, nx, ny);
      } else {
        for (const pid of node.prereqs) {
          const parent = HERO_TECH_NODE_MAP[pid];
          if (!parent) continue;
          const parentAlloc = allocatedSet.has(pid);
          let lineColor: number = node.isBridge ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.STEEL_GRAY;
          let lineAlpha = node.isBridge ? 0.42 : 0.34;
          let lineW = 1.6;
          if (parentAlloc && nodeState === 'allocated') {
            lineColor = elHex;
            lineAlpha = 0.96;
            lineW = 3.5;
          } else if (parentAlloc && nodeState === 'available') {
            lineColor = PALETTE_HEX.GOLD_BRIGHT;
            lineAlpha = 0.85;
            lineW = 2.4;
          }
          g.lineStyle(lineW, lineColor, lineAlpha);
          g.lineBetween(parent.x, parent.y, nx, ny);
        }
      }
    }

    // 中央基地核心圓徽
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillCircle(0, 0, 34);
    g.lineStyle(3, isPlayerView ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CRIMSON_RED, 0.95);
    g.strokeCircle(0, 0, 34);
    g.lineStyle(1, PALETTE_HEX.CYBER_CYAN, 0.65);
    g.strokeCircle(0, 0, 39);

    // 繪製 100 個節點本體（已啟用 / 可學習 / 未解鎖三態，並區分起點／小點／跨系樞紐／核心大點／終極基石）
    for (const node of HERO_TECH_NODES) {
      const nx = node.x;
      const ny = node.y;
      const state = getHeroTechNodeState(node.id, allocatedSet);
      const elHex = HERO_TECH_ELEMENTS[node.element].hex;
      const radius =
        node.tier === 'keystone'
          ? 23
          : node.tier === 'notable'
            ? 19
            : node.tier === 'root'
              ? 18
              : 14;

      const fillColor =
        state === 'allocated'
          ? elHex
          : state === 'available'
            ? PALETTE_HEX.SLATE_BLUE
            : PALETTE_HEX.DEEP_NAVY;
      const borderColor =
        state === 'allocated'
          ? PALETTE_HEX.PURE_WHITE
          : state === 'available'
            ? PALETTE_HEX.GOLD_BRIGHT
            : PALETTE_HEX.STEEL_GRAY;
      const borderWidth = state === 'allocated' ? 2.8 : state === 'available' ? 2.2 : 1.3;

      if (node.id === this.heroTechTreeSelectedNodeId) {
        g.lineStyle(2.5, PALETTE_HEX.CYBER_CYAN, 0.98);
        g.strokeCircle(nx, ny, radius + 5);
      }

      if (node.tier === 'keystone') {
        // 終極基石：大型星芒菱形＋外光環
        const pts = [
          new Phaser.Geom.Point(nx, ny - radius - 3),
          new Phaser.Geom.Point(nx + radius + 3, ny),
          new Phaser.Geom.Point(nx, ny + radius + 3),
          new Phaser.Geom.Point(nx - radius - 3, ny),
        ];
        g.fillStyle(fillColor, state === 'locked' ? 0.85 : 1);
        g.fillPoints(pts, true);
        g.lineStyle(borderWidth, borderColor, state === 'locked' ? 0.55 : 1);
        g.strokePoints(pts, true, true);
        g.lineStyle(1.4, elHex, state === 'locked' ? 0.35 : 0.9);
        g.strokeCircle(nx, ny, radius + 2);
      } else if (node.isBridge) {
        // 跨系樞紐大點：八邊雙色徽章
        const secHex = node.secondaryElement
          ? HERO_TECH_ELEMENTS[node.secondaryElement].hex
          : PALETTE_HEX.GOLD_BRIGHT;
        const pts: Phaser.Geom.Point[] = [];
        for (let k = 0; k < 8; k += 1) {
          const a = (Math.PI / 4) * k + Math.PI / 8;
          pts.push(new Phaser.Geom.Point(nx + Math.cos(a) * radius, ny + Math.sin(a) * radius));
        }
        g.fillStyle(fillColor, state === 'locked' ? 0.85 : 1);
        g.fillPoints(pts, true);
        g.lineStyle(borderWidth, borderColor, state === 'locked' ? 0.5 : 1);
        g.strokePoints(pts, true, true);
        g.lineStyle(1.5, secHex, state === 'locked' ? 0.4 : 0.95);
        g.strokeCircle(nx, ny, radius + 3);
      } else {
        g.fillStyle(fillColor, state === 'locked' ? 0.85 : 1);
        g.fillCircle(nx, ny, radius);
        g.lineStyle(borderWidth, borderColor, state === 'locked' ? 0.5 : 1);
        g.strokeCircle(nx, ny, radius);
        if (node.tier === 'notable') {
          g.lineStyle(1.5, elHex, state === 'locked' ? 0.35 : 0.92);
          g.strokeCircle(nx, ny, radius + 3);
        } else if (node.tier === 'root') {
          g.lineStyle(1.2, elHex, 0.75);
          g.strokeCircle(nx, ny, radius + 2);
        }
      }

      const lbl = this.heroTechTreeNodeLabels.get(node.id);
      if (lbl) {
        lbl.setColor(
          state === 'allocated'
            ? PALETTE.VOID_BLACK
            : state === 'available'
              ? PALETTE.PURE_WHITE
              : PALETTE.STEEL_GRAY
        );
      }
    }

    // 更新邪派 AI 多分支科技情報卡
    const enemyBranchCounts = new Map<string, number>();
    for (const id of st.enemyAllocated) {
      const n = HERO_TECH_NODE_MAP[id];
      if (!n) continue;
      const tag = HERO_TECH_ELEMENTS[n.element].shortTag;
      enemyBranchCounts.set(tag, (enemyBranchCounts.get(tag) ?? 0) + 1);
    }
    const branchDistribution = Array.from(enemyBranchCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, cnt]) => `${tag}${cnt}`)
      .join(' ');
    const majorNames = st.enemyMajorUnlocked
      .map((id) => {
        const n = HERO_TECH_NODE_MAP[id];
        return n ? `• ${HERO_TECH_ELEMENTS[n.element].name}：${n.name}` : '';
      })
      .filter((s) => s.length > 0);
    const enemySummaryLines =
      majorNames.length > 0
        ? majorNames.slice(-3).join('\n')
        : '（邪派尚未解鎖核心大點，正跨分支累積科技中…）';
    this.heroTechTreeEnemyIntelText.setText(
      `😈 邪派 AI 跨分支科技情報\n已解鎖：${st.enemyAllocated.length}/${HERO_TECH_NODES.length}${branchDistribution ? `（${branchDistribution}）` : ''}\n核心／基石（${majorNames.length}）：\n${enemySummaryLines}`
    );

    // 底部總加成摘要
    const aggStats = computeAggregatedHeroTechStats(activeAllocated);
    const prefix = isPlayerView ? '【我方全基地＆英雄加成】' : '【邪派軍團有效加成】';
    this.heroTechTreeStatsSummaryText.setText(`${prefix} ${formatHeroTechStatsBrief(aggStats)}`);

    this.updateHeroTechTreeTooltip();
  }

  private updateHeroTechTreeTooltip(): void {
    const node: HeroTechNodeDef | undefined = HERO_TECH_NODE_MAP[this.heroTechTreeSelectedNodeId];
    if (!node) return;
    const st = this.lastHeroTechTreeState;
    const isPlayerView = this.heroTechTreeViewMode === 'player';
    const allocatedSet = new Set<string>(isPlayerView ? st.playerAllocated : st.enemyAllocated);
    const state = getHeroTechNodeState(node.id, allocatedSet);
    const elMeta = HERO_TECH_ELEMENTS[node.element];
    const tierLabel: Record<HeroTechNodeDef['tier'], string> = {
      root: '起始節點',
      minor: '路徑小點',
      notable: node.isBridge ? '跨系樞紐大點' : '核心大點',
      keystone: '終極基石',
    };
    const stateLabel =
      state === 'allocated' ? '已啟用' : state === 'available' ? '可學習' : '未解鎖';

    this.heroTechTreeTooltipTitle.setText(node.name);
    this.heroTechTreeTooltipTitle.setColor(elMeta.color);
    const branchLabel =
      node.isBridge && node.secondaryElement
        ? `${elMeta.name} × ${HERO_TECH_ELEMENTS[node.secondaryElement].name}`
        : elMeta.title;
    this.heroTechTreeTooltipMeta.setText(
      `分支：${branchLabel} ｜ ${tierLabel[node.tier]} ｜ ${stateLabel}`
    );

    if (node.prereqs.length === 0) {
      this.heroTechTreeTooltipPrereq.setText('前置節點：基地核心（起始即可點選）');
    } else {
      const reqStr = node.prereqs
        .map((pid) => HERO_TECH_NODE_MAP[pid]?.name ?? pid)
        .join(node.prereqMode === 'all' ? ' ＋ ' : ' 或 ');
      this.heroTechTreeTooltipPrereq.setText(`前置通路：${reqStr}`);
    }

    this.heroTechTreeTooltipDesc.setText(`效果說明：\n${node.description}`);

    if (!isPlayerView) {
      this.heroTechTreeLearnBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 1);
      this.heroTechTreeLearnBtnText.setText(
        state === 'allocated' ? '邪派 AI 已啟用此節點' : '邪派 AI 尚未啟用'
      );
      this.heroTechTreeLearnBtnText.setColor(PALETTE.SILVER_MIST);
    } else if (state === 'allocated') {
      this.heroTechTreeLearnBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      this.heroTechTreeLearnBtnText.setText('✓ 已啟用（效果生效中）');
      this.heroTechTreeLearnBtnText.setColor(PALETTE.GOLD_BRIGHT);
    } else if (state === 'available' && st.playerPoints > 0) {
      this.heroTechTreeLearnBtnRect.setFillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      this.heroTechTreeLearnBtnText.setText('學習此節點 (-1 科技點)');
      this.heroTechTreeLearnBtnText.setColor(PALETTE.VOID_BLACK);
    } else if (state === 'available') {
      this.heroTechTreeLearnBtnRect.setFillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      this.heroTechTreeLearnBtnText.setText('剩餘科技點數不足');
      this.heroTechTreeLearnBtnText.setColor(PALETTE.VOID_BLACK);
    } else {
      this.heroTechTreeLearnBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 1);
      this.heroTechTreeLearnBtnText.setText('未解鎖（請先點亮前置通路）');
      this.heroTechTreeLearnBtnText.setColor(PALETTE.SILVER_MIST);
    }
  }


  private refreshCodexCustomHeroPage(): void {
    if (!this.codexCustomHeroContent) return;
    this.codexCustomHeroContent.removeAll(true);

    const header = this.add.text(-420, -240, '★ 玩家自訂原創英雄檔案（可隨時修改並按 [K] 派遣出戰）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      fontStyle: 'bold',
      color: PALETTE.CYBER_CYAN,
    });
    this.codexCustomHeroContent.add(header);

    const cardG = this.add.graphics();
    this.drawMetalPanel(cardG, -420, -206, 840, 400, {
      baseColor: PALETTE_HEX.SLATE_BLUE,
      alpha: 0.72,
      rivets: true,
      accentBorder: PALETTE_HEX.GOLD_BRIGHT,
    });
    this.codexCustomHeroContent.add(cardG);

    if (!this.currentCustomHero) {
      const emptyTxt = this.add
        .text(0, -34, '尚未建立自訂英雄\n\n點擊下方按鈕或頂部「英雄」按鈕，即可設計專屬配色、必殺技與能力定位！', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '16px',
          fontStyle: 'bold',
          color: PALETTE.SILVER_MIST,
          align: 'center',
          lineSpacing: 8,
        })
        .setOrigin(0.5, 0.5);
      const createBtn = this.add.rectangle(0, 88, 240, 44, PALETTE_HEX.GOLD_BRIGHT, 1);
      createBtn.setInteractive({ useHandCursor: true });
      this.bindUiHover(createBtn);
      createBtn.on('pointerdown', () => {
        this.codexOverlay.setVisible(false);
        this.openCustomHeroOverlay();
      });
      const createTxt = this.add
        .text(0, 88, '★ 立即建立自訂英雄', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15.5px',
          fontStyle: 'bold',
          color: PALETTE.VOID_BLACK,
        })
        .setOrigin(0.5, 0.5);
      this.codexCustomHeroContent.add([emptyTxt, createBtn, createTxt]);
      this.applyCrispToContainer(this.codexCustomHeroContent);
      return;
    }

    const cfg = this.currentCustomHero;
    const colorOpt = getCustomHeroColor(cfg.colorId);
    const specialOpt = getCustomHeroSpecial(cfg.specialId);
    const roleOpt = getCustomHeroRole(cfg.roleId);

    const wellG = this.add.graphics();
    this.drawRecessedWell(wellG, -396, -176, 200, 260, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.codexCustomHeroContent.add(wellG);

    const spec = this.getCustomHeroSpriteSpec();
    const spr = this.add
      .sprite(-296, -62, spec.key, spec.frame)
      .setDisplaySize(124, 124)
      .setTint(colorOpt.hex);
    const colorBadge = this.add
      .text(-296, 46, `配色：${colorOpt.label}`, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: colorOpt.css,
      })
      .setOrigin(0.5, 0.5);

    const details = this.add.text(
      -172,
      -170,
      `英雄代號：${cfg.name}\n` +
        `戰鬥定位：${roleOpt.label}（${roleOpt.isMelee ? '近戰突擊' : '遠程火力'}）\n` +
        `基礎能力：HP ${roleOpt.maxHp} ｜ 攻 ${roleOpt.atk} ｜ 防 ${roleOpt.def} ｜ 必殺 ${roleOpt.special}\n\n` +
        `專屬必殺技：【${specialOpt.name}】\n` +
        `招式效果：${specialOpt.shortDesc}\n\n` +
        `出擊狀態：已編入主力出擊小隊（按 [K] 迎擊即自動登場並施放必殺技）`,
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
        lineSpacing: 8,
        wordWrap: { width: 560 },
      }
    );

    const editBtn = this.add.rectangle(110, 146, 240, 44, PALETTE_HEX.GOLD_BRIGHT, 1);
    editBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(editBtn);
    editBtn.on('pointerdown', () => {
      this.codexOverlay.setVisible(false);
      this.openCustomHeroOverlay();
    });
    const editTxt = this.add
      .text(110, 146, '✎ 編輯 ／ 重新設計英雄', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.codexCustomHeroContent.add([spr, colorBadge, details, editBtn, editTxt]);
    this.applyCrispToContainer(this.codexCustomHeroContent);
  }

  private applyCrispToContainer(container: Phaser.GameObjects.Container): void {
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    for (const child of container.list) {
      if (child instanceof Phaser.GameObjects.Text) {
        child.setResolution(dpr);
        child.setFontFamily(UI_FONT_FAMILY);
        child.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      } else if (child instanceof Phaser.GameObjects.Container) {
        this.applyCrispToContainer(child);
      }
    }
  }

  // ============================================================================
  // 系統設定面板（畫質自動降級／手動覆寫＋音量滑桿／粒子／特效／介面整合）
  // ============================================================================

  private createSettingsOverlay(): void {
    this.settingsOverlay = this.add.container(0, 0);
    this.settingsOverlay.setDepth(10010);
    this.settingsOverlay.setVisible(false);

    const w = 720;
    const h = 680;
    const x = -w / 2;
    const y = -h / 2;

    const backdrop = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.78);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);
    backdrop.on('pointerdown', () => {
      this.settingsOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });

    const cardHit = this.add.rectangle(0, 0, w, h, PALETTE_HEX.DEEP_NAVY, 0.001);
    cardHit.setOrigin(0.5, 0.5);
    cardHit.setInteractive();
    this.bindUiHover(cardHit);

    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, x, y, w, h, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.97,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    this.drawIndicatorLight(chrome, x + 22, y + 30, PALETTE_HEX.CYBER_CYAN, true);
    this.drawRecessedWell(chrome, x + 16, y + 56, w - 32, 134, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.drawRecessedWell(chrome, x + 16, y + 198, w - 32, 212, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.drawRecessedWell(chrome, x + 16, y + 418, w - 32, 192, PALETTE_HEX.VOID_BLACK, 0.92, true);

    const heading = this.add
      .text(x + 36, y + 30, '⚙ 系統設定 // SYSTEM SETTINGS', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '19px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.6,
      })
      .setOrigin(0, 0.5);

    const closeBtn = this.add
      .rectangle(x + w - 96, y + 12, 80, 38, PALETTE_HEX.CRIMSON_RED, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.settingsOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const closeTxt = this.add
      .text(x + w - 56, y + 31, '關閉', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    // ── Section 1: 畫質設定（自動偵測硬體並依 FPS 動態升降） ──
    const qualitySectionTitle = this.add
      .text(x + 28, y + 72, '■ 畫質設定（自動偵測硬體並依 FPS 動態升降）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);

    this.settingsOverlay.add([
      backdrop,
      cardHit,
      chrome,
      heading,
      closeBtn,
      closeTxt,
      qualitySectionTitle,
    ]);
    this.attachButtonBevel(closeBtn, closeTxt, this.settingsOverlay);

    const qBtnW = 156;
    const qBtnH = 40;
    const qGap = 12;
    const qStartX = -((qBtnW * 4 + qGap * 3) / 2);
    const qBtnY = y + 90;

    QUALITY_MODE_ORDER.forEach((mode, idx) => {
      const bx = qStartX + idx * (qBtnW + qGap);
      const rect = this.add.rectangle(bx, qBtnY, qBtnW, qBtnH, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        audioSystem.playSfx('click');
        qualitySystem.setMode(mode);
        this.refreshSettingsOverlay();
      });
      const txt = this.add
        .text(bx + qBtnW / 2, qBtnY + qBtnH / 2, QUALITY_MODE_LABELS[mode], {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '14.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.settingsOverlay.add(rect);
      this.attachButtonBevel(rect, txt, this.settingsOverlay, PALETTE_HEX.GOLD_BRIGHT);
      this.settingsOverlay.add(txt);
      this.settingsQualityRects.set(mode, rect);
      this.settingsQualityTexts.set(mode, txt);
    });

    this.settingsStatusText = this.add
      .text(x + 28, y + 138, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0, 0);

    const qualityHintText = this.add
      .text(
        x + 28,
        y + 162,
        '高：完整光暈與粒子｜中：粒子減半｜低：精簡粒子停用微動態',
        {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '13px',
          color: PALETTE.SILVER_MIST,
        }
      )
      .setOrigin(0, 0);

    // ── Section 2: 音效與環境音設定（即時套用） ──
    const audioSecTitle = this.add
      .text(x + 28, y + 214, '■ 音效與環境音設定（即時套用）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);

    this.settingsOverlay.add([this.settingsStatusText, qualityHintText, audioSecTitle]);

    const sliderDefs: Array<{
      key: 'master' | 'music' | 'sfx';
      label: string;
      rowY: number;
      fillColor: number;
    }> = [
      { key: 'master', label: '主音量', rowY: y + 248, fillColor: PALETTE_HEX.GOLD_BRIGHT },
      { key: 'music', label: '音樂／環境音', rowY: y + 288, fillColor: PALETTE_HEX.CYBER_CYAN },
      { key: 'sfx', label: '音效／警報', rowY: y + 328, fillColor: PALETTE_HEX.EMERALD_GREEN },
    ];

    const trackX = x + 216;
    const trackW = 310;
    const trackH = 16;

    const updateChannel = (key: 'master' | 'music' | 'sfx', nextVal: number): void => {
      const clamped = Math.max(0, Math.min(1, Math.round(nextVal * 20) / 20));
      if (key === 'master') this.gameSettings.masterVolume = clamped;
      else if (key === 'music') this.gameSettings.musicVolume = clamped;
      else this.gameSettings.sfxVolume = clamped;
      this.applyGameSettingsLive(true);
      this.syncSettingsOverlayUi();
    };

    sliderDefs.forEach((sd) => {
      const lbl = this.add
        .text(x + 28, sd.rowY, sd.label, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '15px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0, 0.5);

      const minusBtn = this.add
        .rectangle(trackX - 42, sd.rowY - 16, 34, 32, PALETTE_HEX.SLATE_BLUE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(minusBtn);
      minusBtn.on('pointerdown', () => {
        const cur =
          sd.key === 'master'
            ? this.gameSettings.masterVolume
            : sd.key === 'music'
              ? this.gameSettings.musicVolume
              : this.gameSettings.sfxVolume;
        updateChannel(sd.key, cur - 0.1);
        audioSystem.playSfx('click');
      });
      const minusTxt = this.add
        .text(trackX - 25, sd.rowY, '−', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '16px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);

      const trackBg = this.add
        .rectangle(trackX, sd.rowY, trackW, trackH, PALETTE_HEX.DEEP_NAVY, 1)
        .setOrigin(0, 0.5)
        .setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
      const fillRect = this.add
        .rectangle(trackX + 1, sd.rowY, trackW - 2, trackH - 4, sd.fillColor, 0.95)
        .setOrigin(0, 0.5);
      const thumbRect = this.add
        .rectangle(trackX, sd.rowY, 12, 24, PALETTE_HEX.PURE_WHITE, 1)
        .setOrigin(0.5, 0.5)
        .setStrokeStyle(1, PALETTE_HEX.VOID_BLACK, 1);

      const hitTrack = this.add
        .rectangle(trackX - 6, sd.rowY, trackW + 12, 32, PALETTE_HEX.VOID_BLACK, 0.001)
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(hitTrack);

      const applyPointerToSlider = (pointer: Phaser.Input.Pointer): void => {
        const scale = this.settingsOverlay.scaleX || 1;
        const localX = (pointer.x - this.settingsOverlay.x) / scale;
        const ratio = (localX - trackX) / trackW;
        updateChannel(sd.key, ratio);
      };
      hitTrack.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        applyPointerToSlider(pointer);
      });
      hitTrack.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        if (pointer.isDown) {
          applyPointerToSlider(pointer);
        }
      });

      const plusBtn = this.add
        .rectangle(trackX + trackW + 8, sd.rowY - 16, 34, 32, PALETTE_HEX.SLATE_BLUE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(plusBtn);
      plusBtn.on('pointerdown', () => {
        const cur =
          sd.key === 'master'
            ? this.gameSettings.masterVolume
            : sd.key === 'music'
              ? this.gameSettings.musicVolume
              : this.gameSettings.sfxVolume;
        updateChannel(sd.key, cur + 0.1);
        audioSystem.playSfx('click');
      });
      const plusTxt = this.add
        .text(trackX + trackW + 25, sd.rowY, '+', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '16px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);

      const pctTxt = this.add
        .text(x + w - 28, sd.rowY, '85%', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '15px',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(1, 0.5);

      this.settingsSliderFills[sd.key] = fillRect;
      this.settingsSliderThumbs[sd.key] = thumbRect;
      this.settingsSliderTexts[sd.key] = pctTxt;

      this.settingsOverlay.add([
        lbl,
        minusBtn,
        minusTxt,
        trackBg,
        fillRect,
        thumbRect,
        hitTrack,
        plusBtn,
        plusTxt,
        pctTxt,
      ]);
      this.attachButtonBevel(minusBtn, minusTxt, this.settingsOverlay);
      this.attachButtonBevel(plusBtn, plusTxt, this.settingsOverlay);
    });

    // 靜音切換＋背景音樂切換＋試聽音效按鈕
    this.settingsMuteBtnRect = this.add
      .rectangle(x + 28, y + 360, 212, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.settingsMuteBtnRect);
    this.settingsMuteBtnRect.on('pointerdown', () => {
      const on = audioSystem.toggleMute();
      if (this.sfxBtnText) {
        this.setCrispText(this.sfxBtnText, on ? '聲' : '靜');
      }
      if (!on && this.bgmBtnText) {
        this.setCrispText(this.bgmBtnText, '✕');
      }
      this.refreshSettingsOverlay();
    });
    this.settingsMuteBtnText = this.add
      .text(x + 134, y + 380, '聲音輸出：開啟', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.settingsBgmRect = this.add
      .rectangle(x + 252, y + 360, 216, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.settingsBgmRect);
    this.settingsBgmRect.on('pointerdown', () => {
      const on = audioSystem.toggleBgm('base');
      if (this.bgmBtnText) {
        this.setCrispText(this.bgmBtnText, on ? '♪' : '✕');
      }
      this.refreshSettingsOverlay();
    });
    this.settingsBgmText = this.add
      .text(x + 360, y + 380, '背景音樂：關閉', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const testSfxBtn = this.add
      .rectangle(x + 480, y + 360, 212, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(testSfxBtn);
    testSfxBtn.on('pointerdown', () => {
      audioSystem.playAlarm('warning');
    });
    const testSfxTxt = this.add
      .text(x + 586, y + 380, '🔊 試聽警報與音效', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);

    this.settingsOverlay.add([
      this.settingsMuteBtnRect,
      this.settingsMuteBtnText,
      this.settingsBgmRect,
      this.settingsBgmText,
      testSfxBtn,
      testSfxTxt,
    ]);
    this.attachButtonBevel(
      this.settingsMuteBtnRect,
      this.settingsMuteBtnText,
      this.settingsOverlay,
      PALETTE_HEX.CYBER_CYAN
    );
    this.attachButtonBevel(
      this.settingsBgmRect,
      this.settingsBgmText,
      this.settingsOverlay,
      PALETTE_HEX.CYBER_CYAN
    );
    this.attachButtonBevel(testSfxBtn, testSfxTxt, this.settingsOverlay, PALETTE_HEX.GOLD_BRIGHT);

    // ── Section 3: 粒子、特效與介面設定 ──
    const gfxTitle = this.add
      .text(x + 28, y + 434, '■ 粒子、特效與介面設定（即時套用）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);

    const particleLbl = this.add
      .text(x + 28, y + 474, '粒子密度：', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0, 0.5);

    this.settingsOverlay.add([gfxTitle, particleLbl]);

    const qOptions: Array<{ id: GraphicsQualityLevel; label: string }> = [
      { id: 'high', label: '高 (100%)' },
      { id: 'medium', label: '中 (50%)' },
      { id: 'low', label: '低 (關閉)' },
    ];
    qOptions.forEach((opt, idx) => {
      const bx = x + 156 + idx * 182;
      const r = this.add
        .rectangle(bx, y + 454, 170, 40, PALETTE_HEX.SLATE_BLUE, 1)
        .setOrigin(0, 0)
        .setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => {
        this.gameSettings.particleQuality = opt.id;
        this.applyGameSettingsLive(true);
        this.syncSettingsOverlayUi();
        audioSystem.playSfx('click');
      });
      const t = this.add
        .text(bx + 85, y + 474, opt.label, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '14.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.settingsOverlay.add([r, t]);
      this.attachButtonBevel(r, t, this.settingsOverlay, PALETTE_HEX.CYBER_CYAN);
      this.settingsQualityBtns.set(opt.id, { rect: r, text: t });
    });

    this.settingsEffectsBtnRect = this.add
      .rectangle(x + 28, y + 504, 324, 40, PALETTE_HEX.EMERALD_GREEN, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.settingsEffectsBtnRect);
    this.settingsEffectsBtnRect.on('pointerdown', () => {
      this.gameSettings.effectsEnabled = !this.gameSettings.effectsEnabled;
      this.applyGameSettingsLive(true);
      this.syncSettingsOverlayUi();
      audioSystem.playSfx('click');
    });
    this.settingsEffectsBtnText = this.add
      .text(x + 190, y + 524, '視覺特效：開啟（紅光／微動）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.settingsShakeBtnRect = this.add
      .rectangle(x + 368, y + 504, 324, 40, PALETTE_HEX.ROCK_DARK, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.settingsShakeBtnRect);
    this.settingsShakeBtnRect.on('pointerdown', () => {
      setScreenShakeEnabled(!isScreenShakeEnabled());
      this.syncSettingsOverlayUi();
      audioSystem.playSfx('click');
    });
    this.settingsShakeBtnText = this.add
      .text(x + 530, y + 524, '畫面震動：關閉（防頭暈）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.SILVER_MIST,
      })
      .setOrigin(0.5, 0.5);

    // 介面字體與自動存檔
    this.settingsFontRect = this.add
      .rectangle(x + 28, y + 556, 324, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.settingsFontRect);
    this.settingsFontRect.on('pointerdown', () => {
      this.cycleFontPreset();
      this.refreshSettingsOverlay();
    });
    this.settingsFontText = this.add
      .text(x + 190, y + 576, '介面字體：中（點擊切換）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.settingsAutosaveRect = this.add
      .rectangle(x + 368, y + 556, 324, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.settingsAutosaveRect);
    this.settingsAutosaveRect.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.autosaveEnabled = !this.autosaveEnabled;
      setAutosaveEnabled(this.autosaveEnabled);
      if (this.autosaveToggleBtn && this.autosaveToggleTxt) {
        this.autosaveToggleBtn.setFillStyle(
          this.autosaveEnabled ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
          1
        );
        this.setCrispText(
          this.autosaveToggleTxt,
          this.autosaveEnabled ? '自動存檔：開' : '自動存檔：關'
        );
      }
      this.refreshSettingsOverlay();
    });
    this.settingsAutosaveText = this.add
      .text(x + 530, y + 576, '自動存檔：開啟', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    // 底部重設與確定掣
    const resetBtn = this.add
      .rectangle(x + 16, y + h - 56, 212, 44, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(resetBtn);
    resetBtn.on('pointerdown', () => {
      this.gameSettings = { ...DEFAULT_GAME_SETTINGS };
      setScreenShakeEnabled(false);
      qualitySystem.setMode('auto');
      if (!audioSystem.enabled) {
        audioSystem.toggleMute();
        if (this.sfxBtnText) this.setCrispText(this.sfxBtnText, '聲');
      }
      this.applyGameSettingsLive(true);
      this.refreshSettingsOverlay();
      audioSystem.playSfx('click');
    });
    const resetTxt = this.add
      .text(x + 122, y + h - 34, '重設預設值', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const doneBtn = this.add
      .rectangle(x + w - 228, y + h - 56, 212, 44, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(doneBtn);
    doneBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.settingsOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const doneTxt = this.add
      .text(x + w - 122, y + h - 34, '完成並返回基地', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.settingsOverlay.add([
      this.settingsEffectsBtnRect,
      this.settingsEffectsBtnText,
      this.settingsShakeBtnRect,
      this.settingsShakeBtnText,
      this.settingsFontRect,
      this.settingsFontText,
      this.settingsAutosaveRect,
      this.settingsAutosaveText,
      resetBtn,
      resetTxt,
      doneBtn,
      doneTxt,
    ]);
    this.attachButtonBevel(
      this.settingsEffectsBtnRect,
      this.settingsEffectsBtnText,
      this.settingsOverlay,
      PALETTE_HEX.GOLD_BRIGHT
    );
    this.attachButtonBevel(
      this.settingsShakeBtnRect,
      this.settingsShakeBtnText,
      this.settingsOverlay,
      PALETTE_HEX.AMBER_ORANGE
    );
    this.attachButtonBevel(
      this.settingsFontRect,
      this.settingsFontText,
      this.settingsOverlay,
      PALETTE_HEX.CYBER_CYAN
    );
    this.attachButtonBevel(
      this.settingsAutosaveRect,
      this.settingsAutosaveText,
      this.settingsOverlay,
      PALETTE_HEX.CYBER_CYAN
    );
    this.attachButtonBevel(resetBtn, resetTxt, this.settingsOverlay);
    this.attachButtonBevel(doneBtn, doneTxt, this.settingsOverlay, PALETTE_HEX.CYBER_CYAN);

    this.refreshSettingsOverlay();
  }

  private openSettingsOverlay(): void {
    if (!this.settingsOverlay) return;
    this.refreshSettingsOverlay();
    this.settingsOverlay.setVisible(!this.settingsOverlay.visible);
    if (this.settingsOverlay.visible) {
      this.lastSettingsFpsRefreshMs = this.time.now;
    } else {
      this.registry.set('pointerOverUI', false);
    }
  }

  private refreshSettingsOverlay(): void {
    const snap = qualitySystem.getSnapshot();

    for (let i = 0; i < QUALITY_MODE_ORDER.length; i += 1) {
      const mode = QUALITY_MODE_ORDER[i]!;
      const rect = this.settingsQualityRects.get(mode);
      const txt = this.settingsQualityTexts.get(mode);
      if (!rect || !txt) continue;
      const isSelected = snap.mode === mode;
      rect.setFillStyle(isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(txt, isSelected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    }

    const modeLabel = QUALITY_MODE_LABELS[snap.mode];
    const effLabel = QUALITY_TIER_LABELS[snap.effectiveTier];
    const detLabel = QUALITY_TIER_LABELS[snap.detectedTier];
    const reasonStr = snap.detectionReasons.join('、');
    const fpsStr = Math.round(snap.rollingFps);
    const modeNote = snap.mode === 'auto' ? `自動（目前：${effLabel}）` : `手動鎖定：${modeLabel}`;
    this.setCrispText(
      this.settingsStatusText,
      `目前畫質：${modeNote}｜滾動 FPS：${fpsStr}｜開機偵測：${detLabel}（${reasonStr}）`
    );

    if (this.settingsBgmRect && this.settingsBgmText) {
      this.settingsBgmRect.setFillStyle(
        audioSystem.bgmPlaying ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispText(
        this.settingsBgmText,
        audioSystem.bgmPlaying ? '背景音樂：開啟' : '背景音樂：關閉'
      );
      this.setCrispTextColor(
        this.settingsBgmText,
        audioSystem.bgmPlaying ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
    }
    if (this.settingsFontRect && this.settingsFontText) {
      this.settingsFontRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispText(
        this.settingsFontText,
        `介面字體：${UI_FONT_LABEL_SHORT[this.fontPreset]}（點擊切換）`
      );
    }
    if (this.settingsAutosaveRect && this.settingsAutosaveText) {
      this.settingsAutosaveRect.setFillStyle(
        this.autosaveEnabled ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispText(
        this.settingsAutosaveText,
        this.autosaveEnabled ? '自動存檔：開啟' : '自動存檔：關閉'
      );
      this.setCrispTextColor(
        this.settingsAutosaveText,
        this.autosaveEnabled ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
    }

    this.syncSettingsOverlayUi();
  }

  // ============================================================================
  // Feature 1: 自訂英雄（Custom Hero）面板與 DOM 輸入框
  // ============================================================================

  private createCustomHeroOverlay(): void {
    this.customHeroOverlay = this.add.container(0, 0);
    this.customHeroOverlay.setDepth(10005);
    this.customHeroOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 2200, 1500, PALETTE_HEX.VOID_BLACK, 0.82);
    bg.setInteractive();
    this.bindUiHover(bg);

    const cardW = 780;
    const cardH = 580;
    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, -cardW / 2, -cardH / 2, cardW, cardH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.98,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    // 左側預覽凹槽
    this.drawRecessedWell(chrome, -366, -214, 226, 386, PALETTE_HEX.VOID_BLACK, 0.94, true);
    // 名稱輸入凹槽
    this.drawRecessedWell(chrome, -120, -184, 484, 42, PALETTE_HEX.VOID_BLACK, 0.96, false);

    const title = this.add
      .text(-366, -252, '★ 自訂英雄工作室 — 建立專屬原創戰士', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '19px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    // 左側即時預覽
    const spec = this.getCustomHeroSpriteSpec();
    this.customHeroPreviewSprite = this.add
      .sprite(-253, -98, spec.key, spec.frame)
      .setDisplaySize(124, 124);

    this.customHeroPreviewName = this.add
      .text(-253, -8, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
        align: 'center',
      })
      .setOrigin(0.5, 0.5);

    this.customHeroPreviewStats = this.add
      .text(-354, 18, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
        lineSpacing: 6,
        wordWrap: { width: 204 },
      })
      .setOrigin(0, 0);

    // 右側表單：1. 名稱
    const nameLbl = this.add.text(-120, -212, '1. 英雄代號（最多 12 字）：', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      fontStyle: 'bold',
      color: PALETTE.CYBER_CYAN,
    });

    // 右側表單：2. 配色方案（6 色）
    const colorLbl = this.add.text(-120, -130, '2. 裝甲配色（6 種原創塗裝）：', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      fontStyle: 'bold',
      color: PALETTE.CYBER_CYAN,
    });

    const colorItems: Phaser.GameObjects.GameObject[] = [];
    CUSTOM_HERO_COLORS.forEach((c, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = -120 + col * 164;
      const by = -102 + row * 46;
      const rect = this.add.rectangle(bx, by, 156, 40, PALETTE_HEX.SLATE_BLUE, 1).setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.customHeroDraft.colorId = c.id;
        audioSystem.playSfx('click');
        this.refreshCustomHeroDraftUI();
      });
      const swatch = this.add.rectangle(bx + 16, by + 20, 16, 16, c.hex, 1);
      swatch.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 0.9);
      const txt = this.add
        .text(bx + 34, by + 20, c.label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          fontStyle: 'bold',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0, 0.5);
      this.customHeroColorRects.set(c.id, rect);
      colorItems.push(rect, swatch, txt);
    });

    // 右側表單：3. 必殺技（4 種效果）
    const specLbl = this.add.text(-120, -2, '3. 專屬必殺技（戰鬥自動施放）：', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      fontStyle: 'bold',
      color: PALETTE.CYBER_CYAN,
    });

    const specItems: Phaser.GameObjects.GameObject[] = [];
    CUSTOM_HERO_SPECIALS.forEach((s, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = -120 + col * 246;
      const by = 24 + row * 64;
      const rect = this.add.rectangle(bx, by, 238, 56, PALETTE_HEX.SLATE_BLUE, 1).setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.customHeroDraft.specialId = s.id;
        audioSystem.playSfx('click');
        this.refreshCustomHeroDraftUI();
      });
      const txt = this.add
        .text(bx + 10, by + 7, `${s.name}\n${s.shortDesc}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          fontStyle: 'bold',
          color: PALETTE.PURE_WHITE,
          lineSpacing: 5,
        })
        .setOrigin(0, 0);
      this.customHeroSpecialRects.set(s.id, rect);
      this.customHeroSpecialTexts.set(s.id, txt);
      specItems.push(rect, txt);
    });

    // 右側表單：4. 戰鬥定位（攻擊 / 防禦 / 速度）
    const roleLbl = this.add.text(-120, 156, '4. 能力定位預設（攻擊 ／ 防禦 ／ 速度）：', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      fontStyle: 'bold',
      color: PALETTE.CYBER_CYAN,
    });

    const roleItems: Phaser.GameObjects.GameObject[] = [];
    CUSTOM_HERO_ROLE_PRESETS.forEach((role, idx) => {
      const bx = -120 + idx * 164;
      const by = 184;
      const rect = this.add.rectangle(bx, by, 156, 42, PALETTE_HEX.SLATE_BLUE, 1).setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.customHeroDraft.roleId = role.id;
        audioSystem.playSfx('click');
        this.refreshCustomHeroDraftUI();
      });
      const txt = this.add
        .text(bx + 78, by + 21, role.label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15px',
          fontStyle: 'bold',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.customHeroRoleRects.set(role.id, rect);
      this.customHeroRoleTexts.set(role.id, txt);
      roleItems.push(rect, txt);
    });

    // 底部操作按鈕
    const saveBtn = this.add.rectangle(-96, 254, 256, 44, PALETTE_HEX.EMERALD_GREEN, 1);
    saveBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(saveBtn);
    saveBtn.on('pointerdown', () => {
      const inputVal = this.customHeroInputEl?.value.trim() ?? '';
      const finalName = (inputVal || this.customHeroDraft.name || '蒼穹原創俠').slice(0, 12);
      const nextCfg: CustomHeroConfig = {
        name: finalName,
        colorId: this.customHeroDraft.colorId,
        specialId: this.customHeroDraft.specialId,
        roleId: this.customHeroDraft.roleId,
      };
      this.currentCustomHero = nextCfg;
      this.customHeroDraft = { ...nextCfg };
      this.game.events.emit('customHero:save', nextCfg);
      this.refreshCodexCustomHeroPage();
      this.closeCustomHeroOverlay();
    });
    const saveTxt = this.add
      .text(-96, 254, '★ 儲存並編入出擊隊伍', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15.5px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const cancelBtn = this.add.rectangle(184, 254, 152, 44, PALETTE_HEX.SLATE_BLUE, 1);
    cancelBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(cancelBtn);
    cancelBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.closeCustomHeroOverlay();
    });
    const cancelTxt = this.add
      .text(184, 254, '取消關閉', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15.5px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.customHeroOverlay.add([
      bg,
      chrome,
      title,
      this.customHeroPreviewSprite,
      this.customHeroPreviewName,
      this.customHeroPreviewStats,
      nameLbl,
      colorLbl,
      ...colorItems,
      specLbl,
      ...specItems,
      roleLbl,
      ...roleItems,
      saveBtn,
      cancelBtn,
    ]);
    this.attachButtonBevel(saveBtn, saveTxt, this.customHeroOverlay, PALETTE_HEX.GOLD_BRIGHT);
    this.attachButtonBevel(cancelBtn, cancelTxt, this.customHeroOverlay, PALETTE_HEX.SILVER_MIST);
    this.customHeroOverlay.add([saveTxt, cancelTxt]);
    this.refreshCustomHeroDraftUI();
  }

  private openCustomHeroOverlay(): void {
    if (this.currentCustomHero) {
      this.customHeroDraft = { ...this.currentCustomHero };
    }
    this.achievementsOverlay?.setVisible(false);
    this.codexOverlay?.setVisible(false);
    this.tutorialOverlay?.setVisible(false);
    this.customHeroOverlay.setVisible(true);
    this.registry.set('pointerOverUI', true);
    this.refreshCustomHeroDraftUI();
    this.mountCustomHeroInput();
  }

  private closeCustomHeroOverlay(): void {
    this.customHeroOverlay.setVisible(false);
    this.destroyCustomHeroInput();
    this.registry.set('pointerOverUI', false);
  }

  private refreshCustomHeroDraftUI(): void {
    const color = getCustomHeroColor(this.customHeroDraft.colorId);
    const special = getCustomHeroSpecial(this.customHeroDraft.specialId);
    const role = getCustomHeroRole(this.customHeroDraft.roleId);
    const displayName = (this.customHeroInputEl?.value.trim() || this.customHeroDraft.name || '蒼穹原創俠').slice(0, 12);

    if (this.customHeroPreviewSprite) {
      this.customHeroPreviewSprite.setTint(color.hex);
    }
    if (this.customHeroPreviewName) {
      this.customHeroPreviewName.setText(displayName);
      this.customHeroPreviewName.setColor(color.css);
    }
    if (this.customHeroPreviewStats) {
      this.customHeroPreviewStats.setText(
        `定位：${role.label}\n` +
          `HP ${role.maxHp} ｜ 攻 ${role.atk}\n` +
          `防 ${role.def} ｜ 必殺 ${role.special}\n` +
          `配色：${color.label}\n` +
          `必殺：【${special.name}】`
      );
    }

    this.customHeroColorRects.forEach((rect, id) => {
      const selected = id === this.customHeroDraft.colorId;
      rect.setFillStyle(selected ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE, 1);
      rect.setStrokeStyle(selected ? 2 : 1, selected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.VOID_BLACK, 1);
    });

    this.customHeroSpecialRects.forEach((rect, id) => {
      const selected = id === this.customHeroDraft.specialId;
      rect.setFillStyle(selected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.customHeroSpecialTexts
        .get(id)
        ?.setColor(selected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    this.customHeroRoleRects.forEach((rect, id) => {
      const selected = id === this.customHeroDraft.roleId;
      rect.setFillStyle(selected ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.SLATE_BLUE, 1);
      this.customHeroRoleTexts
        .get(id)
        ?.setColor(selected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });
  }

  private mountCustomHeroInput(): void {
    this.destroyCustomHeroInput();
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 12;
    input.value = this.customHeroDraft.name;
    input.placeholder = '輸入英雄代號（最多12字）';
    input.style.position = 'fixed';
    input.style.zIndex = '9999';
    input.style.background = '#0d0e15';
    input.style.color = '#f2c14e';
    input.style.border = '2px solid #38b6d9';
    input.style.borderRadius = '2px';
    input.style.padding = '2px 8px';
    input.style.fontFamily = UI_FONT_FAMILY;
    input.style.fontSize = '16px';
    input.style.fontWeight = 'bold';
    input.style.outline = 'none';
    input.style.boxSizing = 'border-box';

    input.addEventListener('input', () => {
      this.customHeroDraft.name = input.value.slice(0, 12);
      this.refreshCustomHeroDraftUI();
    });
    input.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key === 'Escape') {
        this.closeCustomHeroOverlay();
      }
    });

    document.body.appendChild(input);
    this.customHeroInputEl = input;
    this.input.keyboard?.disableGlobalCapture();
    this.positionCustomHeroInput();
    input.focus();
  }

  private positionCustomHeroInput(): void {
    if (!this.customHeroInputEl || !this.customHeroOverlay.visible) return;
    const canvas = this.game.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / Math.max(1, this.scale.width);
    const scaleY = rect.height / Math.max(1, this.scale.height);
    const overlayScale = this.customHeroOverlay.scaleX || 1;
    const leftGame = this.scale.width / 2 - 118 * overlayScale;
    const topGame = this.scale.height / 2 - 182 * overlayScale;
    const widthGame = 480 * overlayScale;
    const heightGame = 38 * overlayScale;
    this.customHeroInputEl.style.left = `${Math.round(rect.left + leftGame * scaleX)}px`;
    this.customHeroInputEl.style.top = `${Math.round(rect.top + topGame * scaleY)}px`;
    this.customHeroInputEl.style.width = `${Math.round(widthGame * scaleX)}px`;
    this.customHeroInputEl.style.height = `${Math.round(heightGame * scaleY)}px`;
  }

  private destroyCustomHeroInput(): void {
    if (this.customHeroInputEl) {
      this.customHeroInputEl.blur();
      this.customHeroInputEl.remove();
      this.customHeroInputEl = null;
    }
    this.input.keyboard?.enableGlobalCapture();
  }

  // ============================================================================
  // Feature 2: 成就系統（Achievements）面板與解鎖通知 Toast
  // ============================================================================

  private createAchievementsOverlay(): void {
    this.achievementsOverlay = this.add.container(0, 0);
    this.achievementsOverlay.setDepth(10004);
    this.achievementsOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 2200, 1500, PALETTE_HEX.VOID_BLACK, 0.82);
    bg.setInteractive();
    this.bindUiHover(bg);

    const cardW = 880;
    const cardH = 650;
    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, -cardW / 2, -cardH / 2, cardW, cardH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.98,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.GOLD_BRIGHT,
    });

    this.achievementsHeaderText = this.add
      .text(-416, -296, `🏆 秘密基地成就系統（已解鎖 0 / ${ACHIEVEMENT_DEFS.length}）`, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '19px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    this.achievementsFilterContainer = this.add.container(0, 0);
    this.achievementsListContainer = this.add.container(0, 0);
    this.achievementsPageContainer = this.add.container(0, 0);

    const closeBtn = this.add.rectangle(0, 286, 210, 46, PALETTE_HEX.CYBER_CYAN, 1);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.achievementsOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const closeTxt = this.add
      .text(0, 286, '關閉成就面板', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.achievementsOverlay.add([
      bg,
      chrome,
      this.achievementsHeaderText,
      this.achievementsFilterContainer,
      this.achievementsListContainer,
      this.achievementsPageContainer,
      closeBtn,
    ]);
    this.attachButtonBevel(closeBtn, closeTxt, this.achievementsOverlay, PALETTE_HEX.GOLD_BRIGHT);
    this.achievementsOverlay.add(closeTxt);
    this.refreshAchievementsOverlay();
  }

  private openAchievementsOverlay(): void {
    this.closeCustomHeroOverlay();
    this.codexOverlay?.setVisible(false);
    this.tutorialOverlay?.setVisible(false);
    this.refreshAchievementsOverlay();
    this.achievementsOverlay.setVisible(true);
    this.registry.set('pointerOverUI', true);
  }

  private refreshAchievementsOverlay(): void {
    if (!this.achievementsListContainer) return;
    this.achievementsFilterContainer?.removeAll(true);
    this.achievementsListContainer.removeAll(true);
    this.achievementsPageContainer?.removeAll(true);

    let totalUnlocked = 0;
    for (const def of ACHIEVEMENT_DEFS) {
      if (this.currentAchievements.unlocked[def.id]) totalUnlocked += 1;
    }
    this.achievementsHeaderText.setText(
      `🏆 秘密基地成就系統（已解鎖 ${totalUnlocked} / ${ACHIEVEMENT_DEFS.length}）`
    );

    const categories: Array<{ id: 'all' | AchievementCategory; label: string }> = [
      { id: 'all', label: '全部' },
      { id: 'build', label: ACHIEVEMENT_CATEGORY_LABELS.build },
      { id: 'combat', label: ACHIEVEMENT_CATEGORY_LABELS.combat },
      { id: 'economy', label: ACHIEVEMENT_CATEGORY_LABELS.economy },
      { id: 'collection', label: ACHIEVEMENT_CATEGORY_LABELS.collection },
    ];
    const tabW = 158;
    const tabGap = 12;
    const startTabX = -420;
    categories.forEach((cat, idx) => {
      const items =
        cat.id === 'all'
          ? ACHIEVEMENT_DEFS
          : ACHIEVEMENT_DEFS.filter((d) => d.category === cat.id);
      const doneCnt = items.filter((d) => Boolean(this.currentAchievements.unlocked[d.id])).length;
      const isSelected = this.achievementCategoryFilter === cat.id;
      const bx = startTabX + idx * (tabW + tabGap) + tabW / 2;
      const by = -256;
      const btn = this.add.rectangle(
        bx,
        by,
        tabW,
        40,
        isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      btn.setStrokeStyle(1.5, isSelected ? PALETTE_HEX.PURE_WHITE : PALETTE_HEX.STEEL_GRAY, 0.9);
      btn.setInteractive({ useHandCursor: true });
      this.bindUiHover(btn);
      btn.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.achievementCategoryFilter = cat.id;
        this.achievementPage = 0;
        this.refreshAchievementsOverlay();
      });
      const txt = this.add
        .text(bx, by, `${cat.label} ${doneCnt}/${items.length}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          fontStyle: 'bold',
          color: isSelected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.achievementsFilterContainer.add([btn, txt]);
    });

    const filtered =
      this.achievementCategoryFilter === 'all'
        ? ACHIEVEMENT_DEFS
        : ACHIEVEMENT_DEFS.filter((d) => d.category === this.achievementCategoryFilter);
    const pageSize = 8;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (this.achievementPage >= totalPages) {
      this.achievementPage = totalPages - 1;
    }
    const pageItems = filtered.slice(
      this.achievementPage * pageSize,
      (this.achievementPage + 1) * pageSize
    );

    pageItems.forEach((def, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = -420 + col * 426;
      const y = -222 + row * 102;
      const isUnlocked = Boolean(this.currentAchievements.unlocked[def.id]);
      const rawProg = this.currentAchievements.progress[def.id] ?? 0;
      const clampedProg = Math.min(def.target, rawProg);
      const ratio = def.target > 0 ? clampedProg / def.target : 0;

      const cardG = this.add.graphics();
      this.drawMetalPanel(cardG, x, y, 414, 92, {
        baseColor: isUnlocked ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.VOID_BLACK,
        alpha: isUnlocked ? 0.94 : 0.85,
        accentBorder: isUnlocked ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.STEEL_GRAY,
      });
      // 進度條底槽與填色
      cardG.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      cardG.fillRect(x + 12, y + 70, 260, 10);
      if (ratio > 0) {
        cardG.fillStyle(isUnlocked ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.CYBER_CYAN, 1);
        cardG.fillRect(x + 12, y + 70, Math.round(260 * ratio), 10);
      }

      const badge = this.add
        .text(x + 402, y + 10, isUnlocked ? '✓ 已解鎖' : '🔒 未解鎖', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          fontStyle: 'bold',
          color: isUnlocked ? PALETTE.GOLD_BRIGHT : PALETTE.SILVER_MIST,
        })
        .setOrigin(1, 0);

      const catTag = ACHIEVEMENT_CATEGORY_LABELS[def.category];
      const titleTxt = this.add.text(
        x + 12,
        y + 9,
        `${isUnlocked ? '★' : '◇'} [${catTag}] ${def.title}`,
        {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15px',
          fontStyle: 'bold',
          color: isUnlocked ? PALETTE.GOLD_BRIGHT : PALETTE.PURE_WHITE,
        }
      );

      const descTxt = this.add.text(x + 12, y + 36, def.description, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: 390 },
      });

      const progStr = `${clampedProg.toLocaleString()}/${def.target.toLocaleString()}${def.unitLabel}`;
      const progTxt = this.add
        .text(x + 402, y + 65, progStr, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '13px',
          fontStyle: 'bold',
          color: isUnlocked ? PALETTE.EMERALD_GREEN : PALETTE.CYBER_CYAN,
        })
        .setOrigin(1, 0);

      this.achievementsListContainer.add([cardG, titleTxt, descTxt, badge, progTxt]);
    });

    if (totalPages > 1) {
      const py = 224;
      const canPrev = this.achievementPage > 0;
      const canNext = this.achievementPage < totalPages - 1;

      const prevBtn = this.add.rectangle(
        -150,
        py,
        142,
        42,
        canPrev ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.VOID_BLACK,
        canPrev ? 1 : 0.65
      );
      prevBtn.setStrokeStyle(1.5, canPrev ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.STEEL_GRAY, 0.9);
      if (canPrev) {
        prevBtn.setInteractive({ useHandCursor: true });
        this.bindUiHover(prevBtn);
        prevBtn.on('pointerdown', () => {
          audioSystem.playSfx('click');
          this.achievementPage = Math.max(0, this.achievementPage - 1);
          this.refreshAchievementsOverlay();
        });
      }
      const prevTxt = this.add
        .text(-150, py, '◀ 上一頁', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          fontStyle: 'bold',
          color: canPrev ? PALETTE.PURE_WHITE : PALETTE.STEEL_GRAY,
        })
        .setOrigin(0.5, 0.5);

      const pageTxt = this.add
        .text(0, py, `第 ${this.achievementPage + 1} / ${totalPages} 頁`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15px',
          fontStyle: 'bold',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(0.5, 0.5);

      const nextBtn = this.add.rectangle(
        150,
        py,
        142,
        42,
        canNext ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.VOID_BLACK,
        canNext ? 1 : 0.65
      );
      nextBtn.setStrokeStyle(1.5, canNext ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.STEEL_GRAY, 0.9);
      if (canNext) {
        nextBtn.setInteractive({ useHandCursor: true });
        this.bindUiHover(nextBtn);
        nextBtn.on('pointerdown', () => {
          audioSystem.playSfx('click');
          this.achievementPage = Math.min(totalPages - 1, this.achievementPage + 1);
          this.refreshAchievementsOverlay();
        });
      }
      const nextTxt = this.add
        .text(150, py, '下一頁 ▶', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          fontStyle: 'bold',
          color: canNext ? PALETTE.PURE_WHITE : PALETTE.STEEL_GRAY,
        })
        .setOrigin(0.5, 0.5);

      this.achievementsPageContainer.add([prevBtn, prevTxt, pageTxt, nextBtn, nextTxt]);
    }

    this.applyCrispToContainer(this.achievementsFilterContainer);
    this.applyCrispToContainer(this.achievementsListContainer);
    this.applyCrispToContainer(this.achievementsPageContainer);
  }

  private createLandscapePromptOverlay(): void {
    this.landscapePromptOverlay = this.add.container(0, 0);
    this.landscapePromptOverlay.setDepth(10085);
    this.landscapePromptOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 2200, 2200, PALETTE_HEX.VOID_BLACK, 0.86);
    bg.setInteractive();
    this.bindUiHover(bg);

    const cardW = 360;
    const cardH = 260;
    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, -cardW / 2, -cardH / 2, cardW, cardH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.98,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.CYBER_CYAN,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });

    const iconTxt = this.add
      .text(0, -78, '📱 ⟳ 橫屏體驗更佳', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '21px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0.5, 0.5);

    const bodyTxt = this.add
      .text(
        0,
        -12,
        '秘密基地地下視野較闊，建議將手機轉做橫向螢幕，\n拖動地圖同點選建築會更順手、按鈕更清晰！',
        {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          color: PALETTE.PURE_WHITE,
          align: 'center',
          lineSpacing: 6,
          wordWrap: { width: 320 },
        }
      )
      .setOrigin(0.5, 0.5);

    const dismissBtn = this.add.rectangle(0, 78, 228, 48, PALETTE_HEX.CYBER_CYAN, 1);
    dismissBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(dismissBtn);
    dismissBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.portraitPromptDismissed = true;
      this.landscapePromptOverlay.setVisible(false);
      this.registry.set('pointerOverUI', false);
    });
    const dismissTxt = this.add
      .text(0, 78, '繼續直向遊玩', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '16px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.landscapePromptOverlay.add([bg, chrome, iconTxt, bodyTxt, dismissBtn]);
    this.attachButtonBevel(dismissBtn, dismissTxt, this.landscapePromptOverlay, PALETTE_HEX.GOLD_BRIGHT);
    this.landscapePromptOverlay.add(dismissTxt);
  }

  private createAchievementToast(): void {
    this.achievementToast = this.add.container(0, 82);
    this.achievementToast.setDepth(10050);
    this.achievementToast.setVisible(false);

    const g = this.add.graphics();
    this.drawMetalPanel(g, -230, -34, 460, 68, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.96,
      rivets: true,
      accentBorder: PALETTE_HEX.GOLD_BRIGHT,
    });
    this.drawIndicatorLight(g, -210, 0, PALETTE_HEX.GOLD_BRIGHT, true);

    this.achievementToastTitle = this.add
      .text(-194, -13, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15.5px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    this.achievementToastDesc = this.add
      .text(-194, 13, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0, 0.5);

    this.achievementToast.add([g, this.achievementToastTitle, this.achievementToastDesc]);
  }

  private enqueueAchievementToast(title: string, description: string): void {
    this.topBannerQueue.push({ kind: 'achievement', title, description });
    this.drainTopBannerQueue();
  }

  private dismissActiveTopBanners(): void {
    if (this.waveWarningTimer) {
      this.waveWarningTimer.remove(false);
      this.waveWarningTimer = null;
    }
    this.waveWarningActiveLevel = null;
    if (this.waveWarningContainer) {
      this.tweens.killTweensOf(this.waveWarningContainer);
      this.waveWarningContainer.setVisible(false);
    }
    if (this.achievementToast) {
      this.tweens.killTweensOf(this.achievementToast);
      this.achievementToast.setVisible(false);
    }
    this.activeTopBanner = null;
  }

  private drainTopBannerQueue(): void {
    if (
      this.activeTopBanner !== null ||
      this.photoModeActive ||
      this.bossIntroOverlay?.isActive() ||
      this.chapterTransitionOverlay?.isActive() ||
      this.bankruptOverlay?.visible ||
      this.clearOverlay?.visible ||
      this.stingerContainer?.visible
    ) {
      return;
    }
    const next = this.topBannerQueue.shift();
    if (!next) return;
    if (next.kind === 'achievement') {
      this.showAchievementToastNow(next.title, next.description);
    } else {
      this.showWaveWarningBannerNow(next.payload);
    }
  }

  private showAchievementToastNow(title: string, description: string): void {
    this.activeTopBanner = 'achievement';
    this.achievementToastTitle.setText(`🏆 成就解鎖：${title}`);
    this.achievementToastDesc.setText(description);
    const toastBaseY = this.topBarHeight + 92;
    this.achievementToast.setVisible(true);
    this.achievementToast.setAlpha(0);
    this.achievementToast.setY(toastBaseY - 18);

    this.tweens.killTweensOf(this.achievementToast);
    this.tweens.add({
      targets: this.achievementToast,
      y: toastBaseY,
      alpha: 1,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.achievementToast,
          alpha: 0,
          y: toastBaseY - 14,
          delay: 2200,
          duration: 320,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            this.achievementToast.setVisible(false);
            if (this.activeTopBanner === 'achievement') {
              this.activeTopBanner = null;
            }
            this.drainTopBannerQueue();
          },
        });
      },
    });
  }

  // ============================================================================
  // Feature 3: 拍照模式（Photo Mode）介面隱藏與極簡拍攝工具列
  // ============================================================================

  private createPhotoModeBar(): void {
    this.photoModeBar = this.add.container(0, 0);
    this.photoModeBar.setDepth(10060);
    this.photoModeBar.setVisible(false);

    const hintBg = this.add.rectangle(0, -48, 560, 28, PALETTE_HEX.VOID_BLACK, 0.84);
    hintBg.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.8);
    const hintTxt = this.add
      .text(0, -48, '左鍵拖曳移鏡 ・ 滾輪縮放 ・ [Enter/空白鍵] 拍攝 PNG ・ [P/Esc] 返回', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        fontStyle: 'bold',
        color: PALETTE.SILVER_MIST,
      })
      .setOrigin(0.5, 0.5);

    const barG = this.add.graphics();
    this.drawMetalPanel(barG, -290, -28, 580, 56, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.94,
      rivets: true,
      accentBorder: PALETTE_HEX.ROYAL_PURPLE,
    });

    const modeLabel = this.add
      .text(-272, 0, '📷 拍照模式', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15.5px',
        fontStyle: 'bold',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    this.photoPanoramaBtnRect = this.add
      .rectangle(-72, 0, 146, 40, PALETTE_HEX.SLATE_BLUE, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.photoPanoramaBtnRect);
    this.photoPanoramaBtnRect.on('pointerdown', () => {
      this.game.events.emit('photo:togglePanorama');
    });
    this.photoPanoramaBtnText = this.add
      .text(-72, 0, '全景視角：關', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const snapRect = this.add
      .rectangle(88, 0, 146, 40, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(snapRect);
    snapRect.on('pointerdown', () => {
      this.triggerPhotoCapture();
    });
    const snapTxt = this.add
      .text(88, 0, '📸 拍攝 PNG', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const exitRect = this.add
      .rectangle(224, 0, 102, 40, PALETTE_HEX.CRIMSON_RED, 1)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(exitRect);
    exitRect.on('pointerdown', () => {
      this.game.events.emit('photo:exit');
    });
    const exitTxt = this.add
      .text(224, 0, '返回 [P]', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        fontStyle: 'bold',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.photoModeBar.add([
      hintBg,
      hintTxt,
      barG,
      modeLabel,
      this.photoPanoramaBtnRect,
      snapRect,
      exitRect,
    ]);
    this.attachButtonBevel(
      this.photoPanoramaBtnRect,
      this.photoPanoramaBtnText,
      this.photoModeBar,
      PALETTE_HEX.CYBER_CYAN
    );
    this.attachButtonBevel(snapRect, snapTxt, this.photoModeBar, PALETTE_HEX.EMERALD_GREEN);
    this.attachButtonBevel(exitRect, exitTxt, this.photoModeBar, PALETTE_HEX.GOLD_BRIGHT);
    this.photoModeBar.add([this.photoPanoramaBtnText, snapTxt, exitTxt]);
  }

  private applyPhotoModeState(active: boolean, panorama: boolean): void {
    if (active) {
      if (!this.photoModeActive) {
        this.closeCustomHeroOverlay();
        this.photoTooltip?.setVisible(false);
        this.savedHudVisibility.clear();
        for (const child of this.children.list) {
          if (child === this.photoModeBar) continue;
          const visChild = child as Phaser.GameObjects.GameObject & {
            visible?: boolean;
            setVisible?: (v: boolean) => unknown;
          };
          if (typeof visChild.visible === 'boolean' && typeof visChild.setVisible === 'function') {
            this.savedHudVisibility.set(child, visChild.visible);
            visChild.setVisible(false);
          }
        }
      }
      this.photoModeActive = true;
      this.weatherNewsOverlay?.setPhotoModeHidden(true);
      this.photoModeBar.setVisible(true);
      this.photoPanoramaBtnRect.setFillStyle(
        panorama ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.photoPanoramaBtnText.setText(panorama ? '全景視角：開' : '全景視角：關');
      this.photoPanoramaBtnText.setColor(panorama ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      this.registry.set('pointerOverUI', false);
      return;
    }

    if (this.photoModeActive) {
      this.photoModeActive = false;
      this.weatherNewsOverlay?.setPhotoModeHidden(false);
      this.photoModeBar.setVisible(false);
      this.savedHudVisibility.forEach((wasVisible, child) => {
        const visChild = child as Phaser.GameObjects.GameObject & {
          setVisible?: (v: boolean) => unknown;
        };
        if (typeof visChild.setVisible === 'function') {
          visChild.setVisible(wasVisible);
        }
      });
      this.savedHudVisibility.clear();
      this.registry.set('pointerOverUI', false);
      this.drainTopBannerQueue();
    }
  }

  private triggerPhotoCapture(): void {
    if (!this.photoModeActive) return;
    // 截圖前連同極簡拍照列一併隱藏，確保純淨無 UI 截圖
    this.photoModeBar.setVisible(false);
    this.game.events.emit('photo:capture');
  }

  private openSaveOverlay(mode: SaveOverlayMode): void {
    audioSystem.playSfx('click');
    this.saveOverlayMode = mode;
    this.refreshSaveOverlay();
    this.saveOverlay.setVisible(true);
  }

  private closeSaveOverlay(): void {
    this.saveOverlay.setVisible(false);
    this.registry.set('pointerOverUI', false);
  }

  private triggerAutosave(state: HudStatePayload): void {
    if (this.autosavePending || state.bankrupt) return;
    this.autosavePending = true;
    this.lastAutosaveGameHours = state.gameHours;
    setPendingSaveSlot('autosave');
    this.game.events.emit('save:local');
    this.autosavePending = false;
    if (this.saveOverlay && this.saveOverlay.visible) {
      this.refreshSaveOverlay();
    }
  }

  private createSaveOverlay(): void {
    this.saveOverlay = this.add.container(0, 0);
    this.saveOverlay.setDepth(10002);
    this.saveOverlay.setVisible(false);

    const bg = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.84);
    bg.setInteractive();
    this.bindUiHover(bg);

    const panelW = 820;
    const panelH = 580;
    const panelX = -panelW / 2;
    const panelY = -panelH / 2;

    const panelChrome = this.add.graphics();
    this.drawMetalPanel(panelChrome, panelX, panelY, panelW, panelH, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.98,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    this.drawRecessedWell(
      panelChrome,
      panelX + 16,
      panelY + 60,
      panelW - 32,
      36,
      PALETTE_HEX.VOID_BLACK,
      0.92,
      false
    );

    const title = this.add.text(panelX + 20, panelY + 32, '💾 秘密基地存檔管理（3 槽＋自動）', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '18px',
      color: PALETTE.GOLD_BRIGHT,
    });
    title.setOrigin(0, 0.5);

    this.saveOverlayModeSaveBtn = this.add.rectangle(
      panelX + 468,
      panelY + 32,
      96,
      36,
      PALETTE_HEX.GOLD_BRIGHT,
      1
    );
    this.saveOverlayModeSaveBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.saveOverlayModeSaveBtn);
    this.saveOverlayModeSaveTxt = this.add
      .text(panelX + 468, panelY + 32, '存檔模式', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.saveOverlayModeSaveBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.saveOverlayMode = 'save';
      this.refreshSaveOverlay();
    });

    this.saveOverlayModeLoadBtn = this.add.rectangle(
      panelX + 572,
      panelY + 32,
      96,
      36,
      PALETTE_HEX.SLATE_BLUE,
      1
    );
    this.saveOverlayModeLoadBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.saveOverlayModeLoadBtn);
    this.saveOverlayModeLoadTxt = this.add
      .text(panelX + 572, panelY + 32, '讀檔模式', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.saveOverlayModeLoadBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.saveOverlayMode = 'load';
      this.refreshSaveOverlay();
    });

    this.autosaveToggleBtn = this.add.rectangle(
      panelX + 712,
      panelY + 32,
      168,
      36,
      PALETTE_HEX.EMERALD_GREEN,
      1
    );
    this.autosaveToggleBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.autosaveToggleBtn);
    this.autosaveToggleTxt = this.add
      .text(panelX + 712, panelY + 32, '自動存檔：開', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    this.autosaveToggleBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.autosaveEnabled = !this.autosaveEnabled;
      setAutosaveEnabled(this.autosaveEnabled);
      this.refreshSaveOverlay(
        this.autosaveEnabled
          ? '已啟用自動存檔：新一日、擊退敵襲、過關或每 90 秒自動備份。'
          : '已暫停自動存檔，您仍可隨時手動儲存至任一存檔槽。'
      );
    });

    this.saveOverlayHintText = this.add.text(
      panelX + 26,
      panelY + 78,
      '每逢新一日、擊退敵襲、過關或每 90 秒自動備份；舊版單槽存檔已自動向下相容遷移。',
      {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13.5px',
        color: PALETTE.CYBER_CYAN,
      }
    );
    this.saveOverlayHintText.setOrigin(0, 0.5);

    this.saveOverlay.add([
      bg,
      panelChrome,
      title,
      this.saveOverlayHintText,
      this.saveOverlayModeSaveBtn,
    ]);
    this.attachButtonBevel(this.saveOverlayModeSaveBtn, this.saveOverlayModeSaveTxt, this.saveOverlay);
    this.saveOverlay.add([this.saveOverlayModeSaveTxt, this.saveOverlayModeLoadBtn]);
    this.attachButtonBevel(this.saveOverlayModeLoadBtn, this.saveOverlayModeLoadTxt, this.saveOverlay);
    this.saveOverlay.add([this.saveOverlayModeLoadTxt, this.autosaveToggleBtn]);
    this.attachButtonBevel(this.autosaveToggleBtn, this.autosaveToggleTxt, this.saveOverlay);
    this.saveOverlay.add(this.autosaveToggleTxt);

    this.saveSlotRows = [];
    const rowStartY = panelY + 106;
    const rowH = 94;
    const rowGap = 10;

    SAVE_SLOT_IDS.forEach((slotId, idx) => {
      const ry = rowStartY + idx * (rowH + rowGap);
      const isAuto = slotId === 'autosave';

      const cardBg = this.add.rectangle(
        panelX + 16,
        ry,
        panelW - 32,
        rowH,
        isAuto ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE,
        0.92
      );
      cardBg.setOrigin(0, 0);
      cardBg.setStrokeStyle(1, isAuto ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.STEEL_GRAY, 0.9);

      const badgeRect = this.add.rectangle(
        panelX + 26,
        ry + 12,
        104,
        30,
        isAuto ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.GOLD_BRIGHT,
        1
      );
      badgeRect.setOrigin(0, 0);

      const badgeText = this.add
        .text(panelX + 78, ry + 27, isAuto ? '自動存檔' : `存檔槽 ${idx}`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          color: PALETTE.VOID_BLACK,
        })
        .setOrigin(0.5, 0.5);

      const chapterText = this.add.text(panelX + 140, ry + 12, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      });

      const detailText = this.add.text(panelX + 140, ry + 38, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13.5px',
        color: PALETTE.SILVER_MIST,
      });

      const timeText = this.add.text(panelX + 26, ry + 64, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '13px',
        color: PALETTE.GOLD_BRIGHT,
      });

      const saveBtn = this.add.rectangle(
        panelX + 556,
        ry + 27,
        78,
        40,
        isAuto ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.GOLD_BRIGHT,
        1
      );
      saveBtn.setOrigin(0, 0);
      saveBtn.setInteractive({ useHandCursor: true });
      this.bindUiHover(saveBtn);
      const saveBtnText = this.add
        .text(panelX + 595, ry + 47, isAuto ? '備份' : '存檔', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          color: PALETTE.VOID_BLACK,
        })
        .setOrigin(0.5, 0.5);

      const loadBtn = this.add.rectangle(
        panelX + 640,
        ry + 27,
        78,
        40,
        PALETTE_HEX.EMERALD_GREEN,
        1
      );
      loadBtn.setOrigin(0, 0);
      loadBtn.setInteractive({ useHandCursor: true });
      this.bindUiHover(loadBtn);
      const loadBtnText = this.add
        .text(panelX + 679, ry + 47, '讀取', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14.5px',
          color: PALETTE.VOID_BLACK,
        })
        .setOrigin(0.5, 0.5);

      const delBtn = this.add.rectangle(
        panelX + 724,
        ry + 27,
        68,
        40,
        PALETTE_HEX.CRIMSON_RED,
        1
      );
      delBtn.setOrigin(0, 0);
      delBtn.setInteractive({ useHandCursor: true });
      this.bindUiHover(delBtn);
      const delBtnText = this.add
        .text(panelX + 758, ry + 47, '清除', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '14px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);

      const rowUi: SaveSlotRowUi = {
        slotId,
        cardBg,
        badgeRect,
        badgeText,
        chapterText,
        detailText,
        timeText,
        saveBtn,
        saveBtnText,
        loadBtn,
        loadBtnText,
        delBtn,
        delBtnText,
        hasData: false,
      };
      this.saveSlotRows.push(rowUi);

      saveBtn.on('pointerdown', () => {
        setPendingSaveSlot(slotId);
        this.game.events.emit('save:local');
        this.refreshSaveOverlay(`已成功寫入【${isAuto ? '自動存檔' : `存檔槽 ${idx}`}】！`);
      });

      loadBtn.on('pointerdown', () => {
        if (!rowUi.hasData) {
          audioSystem.playSfx('alert');
          this.refreshSaveOverlay('此存檔槽目前為空，無法讀取。');
          return;
        }
        this.suppressNextAutosave = true;
        setPendingLoadSlot(slotId);
        this.game.events.emit('save:loadLocal');
        this.closeSaveOverlay();
      });

      delBtn.on('pointerdown', () => {
        if (!rowUi.hasData) {
          audioSystem.playSfx('alert');
          return;
        }
        const res = deleteSaveSlot(slotId);
        audioSystem.playSfx('click');
        this.refreshSaveOverlay(res.message);
      });

      this.saveOverlay.add([
        cardBg,
        badgeRect,
        badgeText,
        chapterText,
        detailText,
        timeText,
        saveBtn,
      ]);
      this.attachButtonBevel(saveBtn, saveBtnText, this.saveOverlay);
      this.saveOverlay.add([saveBtnText, loadBtn]);
      this.attachButtonBevel(loadBtn, loadBtnText, this.saveOverlay);
      this.saveOverlay.add([loadBtnText, delBtn]);
      this.attachButtonBevel(delBtn, delBtnText, this.saveOverlay);
      this.saveOverlay.add(delBtnText);
    });

    // 底部功能列：匯出 JSON／匯入 JSON／關閉視窗
    const footerY = panelY + panelH - 54;
    const exportBtn = this.add.rectangle(panelX + 20, footerY, 168, 42, PALETTE_HEX.SLATE_BLUE, 1);
    exportBtn.setOrigin(0, 0);
    exportBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(exportBtn);
    const exportTxt = this.add
      .text(panelX + 104, footerY + 21, '匯出 JSON 檔', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    exportBtn.on('pointerdown', () => {
      this.game.events.emit('save:export');
      this.refreshSaveOverlay('已匯出目前進度為 JSON 存檔檔。');
    });

    const importBtn = this.add.rectangle(panelX + 198, footerY, 168, 42, PALETTE_HEX.SLATE_BLUE, 1);
    importBtn.setOrigin(0, 0);
    importBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(importBtn);
    const importTxt = this.add
      .text(panelX + 282, footerY + 21, '匯入 JSON 檔', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    importBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.suppressNextAutosave = true;
      this.game.events.emit('save:import');
      this.closeSaveOverlay();
    });

    const closeBtn = this.add.rectangle(panelX + panelW - 188, footerY, 168, 42, PALETTE_HEX.CYBER_CYAN, 1);
    closeBtn.setOrigin(0, 0);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    const closeTxt = this.add
      .text(panelX + panelW - 104, footerY + 21, '關閉視窗', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);
    closeBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.closeSaveOverlay();
    });

    this.saveOverlay.add(exportBtn);
    this.attachButtonBevel(exportBtn, exportTxt, this.saveOverlay, PALETTE_HEX.GOLD_BRIGHT);
    this.saveOverlay.add([exportTxt, importBtn]);
    this.attachButtonBevel(importBtn, importTxt, this.saveOverlay, PALETTE_HEX.CYBER_CYAN);
    this.saveOverlay.add([importTxt, closeBtn]);
    this.attachButtonBevel(closeBtn, closeTxt, this.saveOverlay);
    this.saveOverlay.add(closeTxt);
  }

  private refreshSaveOverlay(customHint?: string): void {
    const isSaveMode = this.saveOverlayMode === 'save';
    this.saveOverlayModeSaveBtn.setFillStyle(
      isSaveMode ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
      1
    );
    this.setCrispTextColor(
      this.saveOverlayModeSaveTxt,
      isSaveMode ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
    );
    this.saveOverlayModeLoadBtn.setFillStyle(
      !isSaveMode ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
      1
    );
    this.setCrispTextColor(
      this.saveOverlayModeLoadTxt,
      !isSaveMode ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
    );

    this.autosaveToggleBtn.setFillStyle(
      this.autosaveEnabled ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.ROCK_DARK,
      1
    );
    this.setCrispText(this.autosaveToggleTxt, this.autosaveEnabled ? '自動存檔：開' : '自動存檔：關');
    this.setCrispTextColor(
      this.autosaveToggleTxt,
      this.autosaveEnabled ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
    );

    if (customHint) {
      this.setCrispText(this.saveOverlayHintText, customHint);
    } else {
      this.setCrispText(
        this.saveOverlayHintText,
        isSaveMode
          ? '選擇任一存檔槽即可立即寫入目前進度；自動存檔會於新一日／勝仗／過關時自動備份。'
          : '選擇已有紀錄嘅存檔槽按「讀取」即可還原進度（舊版單槽存檔已自動遷移）。'
      );
    }

    const metas = listSaveSlots();
    metas.forEach((meta, idx) => {
      const row = this.saveSlotRows[idx];
      if (!row) return;
      row.hasData = !meta.empty;

      if (meta.empty) {
        this.setCrispText(row.chapterText, '— 尚無存檔紀錄 —');
        this.setCrispTextColor(row.chapterText, PALETTE.SILVER_MIST);
        this.setCrispText(
          row.detailText,
          meta.isAutosave
            ? '推進遊戲日數、擊退敵襲或按右側「備份」後會自動建立紀錄'
            : '點擊右側「存檔」即可保存目前秘密基地進度'
        );
        this.setCrispText(row.timeText, '存檔時間：—');
      } else {
        const migratedTag = meta.migratedFromV1 ? ' [舊檔遷移]' : '';
        const hourStr = String(meta.hour).padStart(2, '0');
        this.setCrispText(
          row.chapterText,
          `${meta.chapterTitle}（${meta.missionTitle}）${migratedTag}`
        );
        this.setCrispTextColor(row.chapterText, PALETTE.PURE_WHITE);
        this.setCrispText(
          row.detailText,
          `${meta.factionLabel}｜第 ${meta.day} 日 ${hourStr}:00｜資金 ${meta.funds.toLocaleString()} 萬｜房間 ${meta.roomCount}｜勝波 ${meta.wavesCleared}`
        );
        this.setCrispText(row.timeText, `存檔時間：${meta.savedAtDisplay}`);
      }

      row.saveBtn.setFillStyle(
        isSaveMode
          ? meta.isAutosave
            ? PALETTE_HEX.CYBER_CYAN
            : PALETTE_HEX.GOLD_BRIGHT
          : PALETTE_HEX.SLATE_BLUE,
        1
      );
      this.setCrispTextColor(row.saveBtnText, isSaveMode ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);

      if (meta.empty) {
        row.loadBtn.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.55);
        this.setCrispTextColor(row.loadBtnText, PALETTE.STEEL_GRAY);
        row.delBtn.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.45);
        this.setCrispTextColor(row.delBtnText, PALETTE.STEEL_GRAY);
      } else {
        row.loadBtn.setFillStyle(
          !isSaveMode ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
          1
        );
        this.setCrispTextColor(
          row.loadBtnText,
          !isSaveMode ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
        );
        row.delBtn.setFillStyle(PALETTE_HEX.CRIMSON_RED, 0.92);
        this.setCrispTextColor(row.delBtnText, PALETTE.PURE_WHITE);
      }
    });
  }

  private createBankruptOverlay(): void {
    this.bankruptOverlay = this.add.container(0, 0);
    this.bankruptOverlay.setDepth(10000);
    this.bankruptOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.8);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    const card = this.add.rectangle(0, 0, 620, 332, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setOrigin(0.5, 0.5);
    card.setStrokeStyle(3, PALETTE_HEX.CRIMSON_RED, 1);

    this.bankruptHeadingText = this.add.text(0, -120, '落敗結算 — GAME OVER', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '24px',
      color: PALETTE.CRIMSON_RED,
      letterSpacing: 0.8,
    });
    this.bankruptHeadingText.setOrigin(0.5, 0.5);

    this.bankruptReasonText = this.add.text(0, -48, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.PURE_WHITE,
      align: 'center',
      lineSpacing: 7,
      letterSpacing: 0.4,
      wordWrap: { width: 550 },
    });
    this.bankruptReasonText.setOrigin(0.5, 0.5);

    this.bankruptStatsText = this.add.text(0, 26, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.GOLD_BRIGHT,
      align: 'center',
      lineSpacing: 6,
      letterSpacing: 0.3,
      wordWrap: { width: 550 },
    });
    this.bankruptStatsText.setOrigin(0.5, 0.5);

    const restartBtn = this.add.rectangle(-124, 108, 224, 46, PALETTE_HEX.GOLD_BRIGHT, 1);
    restartBtn.setOrigin(0.5, 0.5);
    restartBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(restartBtn);
    restartBtn.on('pointerdown', () => {
      this.registry.set('pointerOverUI', false);
      this.game.events.emit('game:restart');
    });

    const restartText = this.add.text(-124, 108, '重新開始本關', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '17px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.5,
    });
    restartText.setOrigin(0.5, 0.5);

    const loadSaveBtn = this.add.rectangle(124, 108, 224, 46, PALETTE_HEX.CYBER_CYAN, 1);
    loadSaveBtn.setOrigin(0.5, 0.5);
    loadSaveBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(loadSaveBtn);
    loadSaveBtn.on('pointerdown', () => {
      this.openSaveOverlay('load');
    });

    const loadSaveText = this.add.text(124, 108, '📂 讀取存檔', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '17px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.5,
    });
    loadSaveText.setOrigin(0.5, 0.5);

    this.bankruptOverlay.add([
      backdrop,
      card,
      this.bankruptHeadingText,
      this.bankruptReasonText,
      this.bankruptStatsText,
      restartBtn,
      restartText,
      loadSaveBtn,
      loadSaveText,
    ]);
  }

  private createMissionClearOverlay(): void {
    this.clearOverlay = this.add.container(0, 0);
    this.clearOverlay.setDepth(10001);
    this.clearOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.8);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    const card = this.add.rectangle(0, 0, 640, 336, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setOrigin(0.5, 0.5);
    card.setStrokeStyle(3, PALETTE_HEX.GOLD_BRIGHT, 1);

    const heading = this.add.text(0, -126, '🏆 關卡過關！MISSION CLEAR', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '22px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.8,
    });
    heading.setOrigin(0.5, 0.5);

    this.clearDetailText = this.add.text(0, -54, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.PURE_WHITE,
      align: 'center',
      lineSpacing: 8,
      letterSpacing: 0.4,
      wordWrap: { width: 576 },
    });
    this.clearDetailText.setOrigin(0.5, 0.5);

    const clearDiffLabel = this.add
      .text(-286, 12, '下關難度：', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.4,
      })
      .setOrigin(0, 0.5);
    const clearDiffNodes: Phaser.GameObjects.GameObject[] = [clearDiffLabel];
    DIFFICULTY_ORDER.forEach((diffId, idx) => {
      const cfg = getDifficultyConfig(diffId);
      const bx = -114 + idx * 164;
      const r = this.add.rectangle(bx, 12, 152, 40, PALETTE_HEX.SLATE_BLUE, 1);
      r.setOrigin(0.5, 0.5);
      r.setStrokeStyle(1, PALETTE_HEX.SILVER_MIST, 0.85);
      r.setInteractive({ useHandCursor: true });
      this.bindUiHover(r);
      r.on('pointerdown', () => this.game.events.emit('difficulty:select', diffId));
      const t = this.add
        .text(bx, 12, cfg.label, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '15px',
          color: PALETTE.PURE_WHITE,
          letterSpacing: 0.4,
        })
        .setOrigin(0.5, 0.5);
      clearDiffNodes.push(r, t);
      this.difficultyButtons.push({ id: diffId, rect: r, text: t });
    });

    this.nextMissionBtn = this.add.rectangle(-144, 72, 268, 46, PALETTE_HEX.EMERALD_GREEN, 1);
    this.nextMissionBtn.setOrigin(0.5, 0.5);
    this.nextMissionBtn.setStrokeStyle(2, PALETTE_HEX.PURE_WHITE, 1);
    this.nextMissionBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.nextMissionBtn);
    this.nextMissionBtn.on('pointerdown', () => {
      this.registry.set('pointerOverUI', false);
      const targetMission =
        this.currentClearMissionId < MISSIONS.length ? this.currentClearMissionId + 1 : 1;
      this.game.events.emit('mission:select', targetMission);
    });

    this.nextMissionBtnText = this.add.text(-144, 72, '進入下一關', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.4,
    });
    this.nextMissionBtnText.setOrigin(0.5, 0.5);

    this.clearEndlessBtn = this.add.rectangle(144, 72, 268, 46, PALETTE_HEX.ROYAL_PURPLE, 1);
    this.clearEndlessBtn.setOrigin(0.5, 0.5);
    this.clearEndlessBtn.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.clearEndlessBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.clearEndlessBtn);
    this.clearEndlessBtn.on('pointerdown', () => {
      this.registry.set('pointerOverUI', false);
      this.game.events.emit('replay:startEndless');
    });

    this.clearEndlessBtnText = this.add.text(144, 72, '♾ 挑戰無盡模式', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '16px',
      color: PALETTE.PURE_WHITE,
      letterSpacing: 0.4,
    });
    this.clearEndlessBtnText.setOrigin(0.5, 0.5);

    this.replayEndingBtn = this.add.rectangle(0, 128, 280, 40, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.replayEndingBtn.setOrigin(0.5, 0.5);
    this.replayEndingBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    this.replayEndingBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.replayEndingBtn);
    this.replayEndingBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.playFinalEndingSequence(this.currentClearMissionId);
    });
    this.replayEndingBtn.setVisible(false);

    this.replayEndingBtnText = this.add.text(0, 128, '📖 重看終極結局與後記', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.VOID_BLACK,
      letterSpacing: 0.4,
    });
    this.replayEndingBtnText.setOrigin(0.5, 0.5);
    this.replayEndingBtnText.setVisible(false);

    this.clearOverlay.add([
      backdrop,
      card,
      heading,
      this.clearDetailText,
      ...clearDiffNodes,
      this.nextMissionBtn,
      this.nextMissionBtnText,
      this.clearEndlessBtn,
      this.clearEndlessBtnText,
      this.replayEndingBtn,
      this.replayEndingBtnText,
    ]);
  }

  private createReplayOverlay(): void {
    this.replayOverlay = this.add.container(0, 0);
    this.replayOverlay.setDepth(10004);
    this.replayOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.8);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    const card = this.add.rectangle(0, 0, 760, 560, PALETTE_HEX.DEEP_NAVY, 0.98);
    card.setOrigin(0.5, 0.5);
    card.setStrokeStyle(3, PALETTE_HEX.CYBER_CYAN, 1);

    const heading = this.add.text(-354, -248, '重玩與模式中心 // 地圖種子・每日挑戰・無盡模式', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '19px',
      color: PALETTE.GOLD_BRIGHT,
      letterSpacing: 0.5,
    });

    const closeBtn = this.add.rectangle(340, -240, 42, 38, PALETTE_HEX.CRIMSON_RED, 1);
    closeBtn.setOrigin(0.5, 0.5);
    closeBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => this.closeReplayOverlay());
    const closeTxt = this.add
      .text(340, -240, '✕', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '16px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.replayOverlay.add([backdrop, card, heading, closeBtn, closeTxt]);

    const tabs: Array<{ id: 'seed' | 'daily' | 'endless'; label: string }> = [
      { id: 'seed', label: '🗺 地圖種子' },
      { id: 'daily', label: '📅 每日挑戰' },
      { id: 'endless', label: '♾ 無盡模式' },
    ];
    tabs.forEach((t, idx) => {
      const tx = -238 + idx * 238;
      const rect = this.add.rectangle(tx, -194, 224, 40, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0.5, 0.5);
      rect.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.switchReplayTab(t.id);
      });
      const txt = this.add
        .text(tx, -194, t.label, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '15.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.replayTabRects.set(t.id, rect);
      this.replayTabTexts.set(t.id, txt);
      this.replayOverlay.add([rect, txt]);
    });

    // --- Tab 1: 地圖種子 ---
    const seedTab = this.add.container(0, 0);
    const seedBox = this.add.rectangle(0, -94, 708, 128, PALETTE_HEX.VOID_BLACK, 0.85);
    seedBox.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
    this.replaySeedCurrentText = this.add.text(-338, -146, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '15px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 8,
      wordWrap: { width: 472 },
    });

    const copyBtn = this.add.rectangle(254, -94, 174, 42, PALETTE_HEX.CYBER_CYAN, 1);
    copyBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    copyBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(copyBtn);
    copyBtn.on('pointerdown', () => this.copyCurrentSeedToClipboard());
    const copyTxt = this.add
      .text(254, -94, '📋 複製目前種子', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const inputLabel = this.add.text(-350, -10, '輸入或貼上地圖種子（相同種子必生成完全相同嘅地層、岩脈與寶箱）：', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14px',
      color: PALETTE.SILVER_MIST,
    });

    const inputFrame = this.add.rectangle(-96, 40, 512, 44, PALETTE_HEX.VOID_BLACK, 0.92);
    inputFrame.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);

    const startSeedBtn = this.add.rectangle(262, 40, 176, 44, PALETTE_HEX.EMERALD_GREEN, 1);
    startSeedBtn.setStrokeStyle(2, PALETTE_HEX.PURE_WHITE, 1);
    startSeedBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(startSeedBtn);
    startSeedBtn.on('pointerdown', () => {
      const code = (this.replaySeedInputEl?.value ?? this.replaySeedDraft).trim();
      if (!code) {
        this.setCrispText(this.replaySeedFeedbackText, '⚠ 請先輸入種子代碼，或按下方「隨機新種子開局」。');
        audioSystem.playSfx('alert');
        return;
      }
      this.closeReplayOverlay();
      this.game.events.emit('replay:startSeed', code);
    });
    const startSeedTxt = this.add
      .text(262, 40, '▶ 以此種子開新局', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const randSeedBtn = this.add.rectangle(-180, 118, 336, 46, PALETTE_HEX.GOLD_BRIGHT, 1);
    randSeedBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    randSeedBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(randSeedBtn);
    randSeedBtn.on('pointerdown', () => {
      this.closeReplayOverlay();
      this.game.events.emit('replay:startRandomSeed');
    });
    const randSeedTxt = this.add
      .text(-180, 118, '🎲 生成全新隨機種子並開局', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const backCampBtn = this.add.rectangle(180, 118, 336, 46, PALETTE_HEX.SLATE_BLUE, 1);
    backCampBtn.setStrokeStyle(1, PALETTE_HEX.SILVER_MIST, 1);
    backCampBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(backCampBtn);
    backCampBtn.on('pointerdown', () => {
      this.closeReplayOverlay();
      this.game.events.emit('replay:startCampaign', 1);
    });
    const backCampTxt = this.add
      .text(180, 118, '🏰 返回標準戰役模式（第 1 關）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.replaySeedFeedbackText = this.add
      .text(0, 182, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.GOLD_BRIGHT,
        align: 'center',
      })
      .setOrigin(0.5, 0.5);

    seedTab.add([
      seedBox,
      this.replaySeedCurrentText,
      copyBtn,
      copyTxt,
      inputLabel,
      inputFrame,
      startSeedBtn,
      startSeedTxt,
      randSeedBtn,
      randSeedTxt,
      backCampBtn,
      backCampTxt,
      this.replaySeedFeedbackText,
    ]);
    this.replayTabContainers.set('seed', seedTab);
    this.replayOverlay.add(seedTab);

    // --- Tab 2: 每日挑戰 ---
    const dailyTab = this.add.container(0, 0);
    const dailyBox = this.add.rectangle(0, -18, 708, 286, PALETTE_HEX.VOID_BLACK, 0.85);
    dailyBox.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9);

    this.replayDailyHeaderText = this.add.text(-336, -146, '', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '18px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.replayDailyBriefingText = this.add.text(-336, -110, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
      wordWrap: { width: 672 },
    });
    this.replayDailyModifiersText = this.add.text(-336, -20, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.CYBER_CYAN,
      lineSpacing: 7,
      wordWrap: { width: 672 },
    });
    this.replayDailyStatusText = this.add.text(-336, 74, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 6,
      wordWrap: { width: 672 },
    });

    const startDailyBtn = this.add.rectangle(0, 178, 360, 48, PALETTE_HEX.AMBER_ORANGE, 1);
    startDailyBtn.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 1);
    startDailyBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(startDailyBtn);
    startDailyBtn.on('pointerdown', () => {
      this.closeReplayOverlay();
      this.game.events.emit('replay:startDaily');
    });
    const startDailyTxt = this.add
      .text(0, 178, '🚀 立即出擊今日每日挑戰', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '16.5px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    dailyTab.add([
      dailyBox,
      this.replayDailyHeaderText,
      this.replayDailyBriefingText,
      this.replayDailyModifiersText,
      this.replayDailyStatusText,
      startDailyBtn,
      startDailyTxt,
    ]);
    this.replayTabContainers.set('daily', dailyTab);
    this.replayOverlay.add(dailyTab);

    // --- Tab 3: 無盡模式 ---
    const endlessTab = this.add.container(0, 0);
    const endlessInfoBox = this.add.rectangle(0, -104, 708, 108, PALETTE_HEX.VOID_BLACK, 0.85);
    endlessInfoBox.setStrokeStyle(1, PALETTE_HEX.ROYAL_PURPLE, 1);
    this.replayEndlessStatusText = this.add.text(-336, -148, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '14.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 7,
      wordWrap: { width: 672 },
    });

    const startEndlessBtn = this.add.rectangle(-180, -18, 336, 44, PALETTE_HEX.ROYAL_PURPLE, 1);
    startEndlessBtn.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 1);
    startEndlessBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(startEndlessBtn);
    startEndlessBtn.on('pointerdown', () => {
      this.closeReplayOverlay();
      this.game.events.emit('replay:startEndless');
    });
    const startEndlessTxt = this.add
      .text(-180, -18, '♾ 開啟全新無盡模式', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.replayEndlessFinishBtn = this.add.rectangle(180, -18, 336, 44, PALETTE_HEX.EMERALD_GREEN, 1);
    this.replayEndlessFinishBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    this.replayEndlessFinishBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.replayEndlessFinishBtn);
    this.replayEndlessFinishBtn.on('pointerdown', () => {
      if (this.latestReplayState?.gameMode !== 'endless') return;
      this.game.events.emit('replay:finishEndless');
    });
    this.replayEndlessFinishText = this.add
      .text(180, -18, '🏆 結算並登錄目前無盡分數', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    const lbBox = this.add.rectangle(0, 134, 708, 226, PALETTE_HEX.VOID_BLACK, 0.88);
    lbBox.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
    const lbTitle = this.add.text(-336, 30, '🏆 本地無盡排行榜（分數 ／ 波次 ／ 存活日數 ／ Boss ／ 種子）', {
      fontFamily: UI_FONT_FAMILY,
      fontStyle: UI_FONT_WEIGHT,
      fontSize: '15px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.replayEndlessLeaderboardText = this.add.text(-336, 60, '', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '13.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
      wordWrap: { width: 676 },
    });

    endlessTab.add([
      endlessInfoBox,
      this.replayEndlessStatusText,
      startEndlessBtn,
      startEndlessTxt,
      this.replayEndlessFinishBtn,
      this.replayEndlessFinishText,
      lbBox,
      lbTitle,
      this.replayEndlessLeaderboardText,
    ]);
    this.replayTabContainers.set('endless', endlessTab);
    this.replayOverlay.add(endlessTab);

    this.switchReplayTab('seed');
  }

  private openReplayOverlay(initialTab?: 'seed' | 'daily' | 'endless'): void {
    this.replayOverlay.setVisible(true);
    this.registry.set('pointerOverUI', true);
    this.setCrispText(this.replaySeedFeedbackText, '');
    this.switchReplayTab(initialTab ?? this.replayActiveTab);
    this.layoutResponsiveElements();
    this.refreshReplayOverlayUI();
  }

  private closeReplayOverlay(): void {
    this.replayOverlay.setVisible(false);
    this.destroyReplaySeedInput();
    this.registry.set('pointerOverUI', false);
  }

  private switchReplayTab(tab: 'seed' | 'daily' | 'endless'): void {
    this.replayActiveTab = tab;
    (['seed', 'daily', 'endless'] as const).forEach((id) => {
      const active = id === tab;
      this.replayTabContainers.get(id)?.setVisible(active);
      this.replayTabRects
        .get(id)
        ?.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.replayTabTexts
        .get(id)
        ?.setColor(active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });
    if (this.replayOverlay.visible && tab === 'seed') {
      this.mountReplaySeedInput();
    } else {
      this.destroyReplaySeedInput();
    }
    this.refreshReplayOverlayUI();
  }

  private copyCurrentSeedToClipboard(): void {
    const code = this.latestReplayState?.mapSeedCode ?? '';
    if (!code) return;
    audioSystem.playSfx('click');
    const showCopied = (): void => {
      this.setCrispText(this.replaySeedFeedbackText, `✅ 已複製地圖種子：${code}（貼上即可重玩完全相同地層！）`);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard
        .writeText(code)
        .then(showCopied)
        .catch(() => {
          this.setCrispText(this.replaySeedFeedbackText, `📋 種子代碼：${code}（請手動選取複製）`);
        });
    } else {
      this.setCrispText(this.replaySeedFeedbackText, `📋 種子代碼：${code}（請手動選取複製）`);
    }
  }

  private refreshReplayOverlayUI(): void {
    if (!this.replayOverlay) return;
    const rep = this.latestReplayState;
    const state = this.lastHudState;
    const modeLabel =
      rep?.gameMode === 'daily'
        ? '每日挑戰'
        : rep?.gameMode === 'endless'
          ? '無盡模式'
          : `戰役模式（第 ${state?.missionId ?? 1} 關）`;
    const seedCode = rep?.mapSeedCode ?? '--------';

    this.setCrispText(
      this.replaySeedCurrentText,
      `目前模式：${modeLabel}\n` +
        `目前地圖種子：${seedCode}\n` +
        `提示：地下軟土／硬土／岩脈與寶箱位置完全由種子決定，分享種子即可同朋友挑戰同一地底！`
    );

    const daily = rep?.dailyChallenge ?? getDailyChallengeForDate();
    this.setCrispText(
      this.replayDailyHeaderText,
      `📅 ${daily.dateKey} ｜ ${daily.title}（種子：${daily.seedCode}）`
    );
    this.setCrispText(this.replayDailyBriefingText, daily.briefing);
    const modLines = daily.modifiers
      .map((m) => `• [${m.tag}] ${m.name}：${m.description}`)
      .join('\n');
    this.setCrispText(this.replayDailyModifiersText, `今日詞綴與限制：\n${modLines}`);

    const rec = rep?.dailyTodayRecord;
    const todayLine = rec
      ? `✅ 今日已通關！評級【${rec.grade}】｜用時 ${rec.daysTaken} 日｜擊退 ${rec.wavesCleared} 波`
      : `⏳ 今日尚未通關（擊破敵方司令 或 守住 ${daily.targetWaves} 波即算完成）`;
    this.setCrispText(
      this.replayDailyStatusText,
      `${todayLine}\n累計完成每日挑戰：${rep?.dailyRecordsCount ?? 0} 次 ｜ 連勝紀錄：${rep?.dailyStreak ?? 0} 日`
    );

    const daysSurvived = state ? Math.floor(Math.floor(state.gameHours) / 24) + 1 : 1;
    const wavesCleared = state?.wavesCleared ?? 0;
    const inEndless = rep?.gameMode === 'endless';
    this.setCrispText(
      this.replayEndlessStatusText,
      inEndless
        ? `♾ 無盡模式進行中（種子 ${seedCode}）｜存活：Day ${daysSurvived} ｜ 已擊退：${wavesCleared} 波 ｜ Boss：${rep?.endlessBossesDefeated ?? 0}\n` +
            `目前分數：${(rep?.endlessScore ?? 0).toLocaleString()} 分 ｜ 下波預告：${rep?.endlessNextWaveTitle ?? '第 1 波'}`
        : `無盡模式規則：波次無限強化，每 2 波出現巨獸首領、每 5 波派出終極領主雙 Boss 壓境！\n` +
            `破產或手動結算時會自動登錄本地排行榜（記錄存活日數、擊退波次與總分）。`
    );
    this.replayEndlessFinishBtn.setFillStyle(
      inEndless ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.SLATE_BLUE,
      1
    );
    this.replayEndlessFinishText.setColor(inEndless ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST);

    const lb = rep?.endlessLeaderboard ?? [];
    if (lb.length === 0) {
      this.setCrispText(
        this.replayEndlessLeaderboardText,
        '暫無無盡模式紀錄——按上方「開啟全新無盡模式」展開首場無限生存戰！'
      );
    } else {
      const lines = lb.slice(0, 7).map((entry, idx) => {
        const rankStr = `#${idx + 1}`.padEnd(3, ' ');
        const scoreStr = `${entry.score.toLocaleString()}分`.padEnd(10, ' ');
        const waveStr = `${entry.wavesCleared}波`.padEnd(5, ' ');
        const dayStr = `${entry.daysSurvived}日`.padEnd(5, ' ');
        const bossStr = `Boss:${entry.bossesDefeated}`.padEnd(8, ' ');
        const facStr = entry.faction === 'evil' ? '惡' : '正';
        return `${rankStr} ${scoreStr} ${waveStr} ${dayStr} ${bossStr} [${facStr}] ${entry.seedCode}`;
      });
      this.setCrispText(this.replayEndlessLeaderboardText, lines.join('\n'));
    }
  }

  private mountReplaySeedInput(): void {
    this.destroyReplaySeedInput();
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 20;
    input.value = this.replaySeedDraft;
    input.placeholder = '輸入種子代碼（如 A7K9-M2X4）';
    input.style.position = 'fixed';
    input.style.zIndex = '9999';
    input.style.background = '#0d0e15';
    input.style.color = '#f2c14e';
    input.style.border = '2px solid #38b6d9';
    input.style.borderRadius = '2px';
    input.style.padding = '2px 8px';
    input.style.fontFamily = UI_FONT_FAMILY;
    input.style.fontSize = '16px';
    input.style.fontWeight = 'bold';
    input.style.outline = 'none';
    input.style.boxSizing = 'border-box';

    input.addEventListener('input', () => {
      this.replaySeedDraft = input.value.slice(0, 20);
    });
    input.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key === 'Escape') {
        this.closeReplayOverlay();
      } else if (ev.key === 'Enter') {
        const code = input.value.trim();
        if (code) {
          this.closeReplayOverlay();
          this.game.events.emit('replay:startSeed', code);
        }
      }
    });

    document.body.appendChild(input);
    this.replaySeedInputEl = input;
    this.input.keyboard?.disableGlobalCapture();
    this.positionReplaySeedInput();
  }

  private positionReplaySeedInput(): void {
    if (!this.replaySeedInputEl || !this.replayOverlay.visible || this.replayActiveTab !== 'seed') {
      return;
    }
    const canvas = this.game.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / Math.max(1, this.scale.width);
    const scaleY = rect.height / Math.max(1, this.scale.height);
    const overlayScale = this.replayOverlay.scaleX || 1;
    const leftGame = this.scale.width / 2 - 348 * overlayScale;
    const topGame = this.scale.height / 2 + 20 * overlayScale;
    const widthGame = 504 * overlayScale;
    const heightGame = 40 * overlayScale;
    this.replaySeedInputEl.style.left = `${Math.round(rect.left + leftGame * scaleX)}px`;
    this.replaySeedInputEl.style.top = `${Math.round(rect.top + topGame * scaleY)}px`;
    this.replaySeedInputEl.style.width = `${Math.round(widthGame * scaleX)}px`;
    this.replaySeedInputEl.style.height = `${Math.round(heightGame * scaleY)}px`;
  }

  private destroyReplaySeedInput(): void {
    if (this.replaySeedInputEl) {
      this.replaySeedInputEl.remove();
      this.replaySeedInputEl = null;
      this.input.keyboard?.enableGlobalCapture();
    }
  }

  private fitBottomLogText(): void {
    if (!this.logText || !this.tileInfoText) return;
    const raw = this.lastLogMessage;
    const tileW = this.tileInfoText.visible ? this.tileInfoText.displayWidth + 16 : 0;
    const maxW = Math.max(72, this.bottomLogWellW - 36 - tileW);
    this.fitTextToWidth(this.logText, raw, maxW);
  }

  private updateTopLcdTexts(): void {
    if (!this.lastHudState || !this.titleText || !this.statusText) return;
    const state = this.lastHudState;
    const totalHours = Math.floor(state.gameHours);
    const day = Math.floor(totalHours / 24) + 1;
    const hourStr = String(totalHours % 24).padStart(2, '0');
    const factionLabel =
      this.lang === 'en'
        ? state.faction === 'evil'
          ? 'EVIL'
          : 'JUSTICE'
        : state.faction === 'evil'
          ? '惡方'
          : '正義';
    const shortFaction =
      this.lang === 'en'
        ? state.faction === 'evil'
          ? 'EVL'
          : 'JST'
        : state.faction === 'evil'
          ? '惡'
          : '正';
    const coordStr = state.hoverTile
      ? `(${state.hoverTile.tx},${state.hoverTile.ty})`
      : `(${state.unitTile.tx},${state.unitTile.ty})`;
    const foodWarn = state.foodShortage ? '!' : '';
    const moraleWarn = state.morale.isStrike ? '!' : '';
    const dailyExpense = state.dailySalary + state.dailyMaintenance;
    const diffLabel = getDifficultyConfig(state.difficulty ?? this.currentDifficulty).label;
    const rep = state.replay;
    const modePrefix =
      rep?.gameMode === 'daily'
        ? '每日'
        : rep?.gameMode === 'endless'
          ? `無盡W${state.wavesCleared}`
          : `關${state.missionId}`;
    const seedTag = rep?.mapSeedCode ? ` │ 種:${rep.mapSeedCode}` : '';

    let titleStr: string;
    let statusStr: string;
    if (this.topLcdW >= 480) {
      titleStr = `[${factionLabel} ${modePrefix}・${diffLabel}] Day ${day} ${hourStr}:00 │ 房 ${state.roomCount}/${state.maxRooms}${seedTag} │ ${coordStr}`;
      statusStr = `糧 ${state.food}t${foodWarn} │ 資金 ${state.funds.toLocaleString()}萬 │ 士氣${state.morale.value}[${state.morale.shortTag}]${moraleWarn} │ 彈${state.ammo} 商${state.goods} │ 日收+${state.dailySurfaceIncome} 支-${dailyExpense}`;
    } else if (this.topLcdW >= 360) {
      titleStr = `[${factionLabel} ${modePrefix}・${diffLabel}] D${day} ${hourStr}:00 │ 房${state.roomCount}/${state.maxRooms} │ 寶${state.treasuresFound} │ ${coordStr}`;
      statusStr = `糧${state.food}t${foodWarn} │ 金${state.funds.toLocaleString()}萬 │ 士氣${state.morale.value}${moraleWarn} │ 商${state.goods} │ +${state.dailySurfaceIncome}/-${dailyExpense}`;
    } else {
      titleStr = `${shortFaction}${modePrefix}・${diffLabel} D${day} ${hourStr}:00 │ 房${state.roomCount}/${state.maxRooms}`;
      statusStr = `糧${state.food}t${foodWarn} │ 金${state.funds.toLocaleString()}萬 │ 士氣${state.morale.value}${moraleWarn} │ +${state.dailySurfaceIncome}/-${dailyExpense}`;
    }

    const maxLcdTextW = Math.max(96, this.topLcdW - 22);
    this.fitTextToWidth(this.titleText, titleStr, maxLcdTextW);
    this.fitTextToWidth(this.statusText, statusStr, maxLcdTextW);
  }

  private createSpyOverlay(): void {
    const w = 760;
    const h = 560;
    const x = -w / 2;
    const y = -h / 2;

    this.spyOverlay = this.add.container(0, 0);
    this.spyOverlay.setDepth(10004);
    this.spyOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 2200, 1500, PALETTE_HEX.VOID_BLACK, 0.72);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);
    backdrop.on('pointerdown', () => this.closeSpyOverlay());
    this.spyOverlay.add(backdrop);

    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, x, y, w, h, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.97,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.CYBER_CYAN,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    // 頂部狀態槽（左：訓練與冷卻｜右：我方反間諜防禦）
    this.drawRecessedWell(chrome, x + 16, y + 48, 438, 64, PALETTE_HEX.VOID_BLACK, 0.92, true);
    this.drawRecessedWell(chrome, x + 462, y + 48, 282, 64, PALETTE_HEX.VOID_BLACK, 0.92, true);
    // 底部雙欄報告槽（左：敵方情報｜右：任務與反間諜結果）
    this.drawRecessedWell(chrome, x + 16, y + 382, 358, 162, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.drawRecessedWell(chrome, x + 386, y + 382, 358, 162, PALETTE_HEX.VOID_BLACK, 0.94, true);
    this.spyOverlay.add(chrome);

    const headerTxt = this.add
      .text(x + 20, y + 24, '🕵️ 間諜情報局 // 潛入敵基地・情報・破壞・反間諜', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '16px',
        color: PALETTE.CYBER_CYAN,
        letterSpacing: 0.4,
      })
      .setOrigin(0, 0.5);
    this.spyOverlay.add(headerTxt);

    const closeBtn = this.add.rectangle(x + w - 92, y + 10, 76, 28, PALETTE_HEX.CRIMSON_RED, 1);
    closeBtn.setOrigin(0, 0);
    closeBtn.setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => {
      audioSystem.playSfx('click');
      this.closeSpyOverlay();
    });
    const closeTxt = this.add
      .text(x + w - 54, y + 24, '✕ 關閉', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);
    this.spyOverlay.add([closeBtn, closeTxt]);

    this.spyStatusText = this.add.text(x + 26, y + 56, '間諜訓練 Lv.1/5｜待命', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 5,
      wordWrap: { width: 294 },
    });
    this.spyOverlay.add(this.spyStatusText);

    this.spyTrainBtnRect = this.add.rectangle(x + 324, y + 58, 122, 44, PALETTE_HEX.ROYAL_PURPLE, 1);
    this.spyTrainBtnRect.setOrigin(0, 0);
    this.spyTrainBtnRect.setInteractive({ useHandCursor: true });
    this.bindUiHover(this.spyTrainBtnRect);
    this.spyTrainBtnRect.on('pointerdown', () => {
      this.game.events.emit('spy:train');
    });
    this.spyTrainBtnText = this.add
      .text(x + 385, y + 80, '升級訓練\n800萬', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '12px',
        color: PALETTE.GOLD_BRIGHT,
        align: 'center',
      })
      .setOrigin(0.5, 0.5);
    this.spyOverlay.add(this.spyTrainBtnRect);
    this.attachButtonBevel(this.spyTrainBtnRect, this.spyTrainBtnText, this.spyOverlay, PALETTE_HEX.GOLD_BRIGHT);
    this.spyOverlay.add(this.spyTrainBtnText);

    this.spyDefenseText = this.add.text(x + 472, y + 56, '🛡 我方反間諜攔截率：--', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '12.5px',
      color: PALETTE.EMERALD_GREEN,
      lineSpacing: 5,
      wordWrap: { width: 264 },
    });
    this.spyOverlay.add(this.spyDefenseText);

    // 資金投入檔位選擇列
    this.spyOverlay.add(
      this.add
        .text(x + 20, y + 130, '行動經費檔位（投入越多，成功率越高、被捕風險越低）：', {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '12.5px',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(0, 0.5)
    );

    this.spyFundingBtns = [];
    SPY_FUNDING_ORDER.forEach((tier, idx) => {
      const cfg = SPY_FUNDING_CONFIGS[tier];
      const bx = x + 16 + idx * 246;
      const by = y + 144;
      const rect = this.add.rectangle(bx, by, 236, 36, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.selectedSpyFunding = tier;
        this.renderSpyUI(this.lastHudState?.spy);
      });
      const text = this.add
        .text(bx + 118, by + 18, `${cfg.label}（${cfg.hint}）`, {
          fontFamily: UI_FONT_FAMILY,
          fontSize: '11.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5);
      this.spyOverlay.add([rect, text]);
      this.spyFundingBtns.push({ tier, rect, text });
    });

    // 四大間諜任務卡片（2×2 排列）
    this.spyMissionCards = [];
    SPY_MISSION_ORDER.forEach((missionType, idx) => {
      const def = SPY_MISSION_DEFS[missionType];
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = x + 16 + col * 368;
      const cy = y + 190 + row * 92;
      const accent =
        def.category === 'intel' ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.AMBER_ORANGE;
      const rect = this.add.rectangle(cx, cy, 356, 84, PALETTE_HEX.SLATE_BLUE, 0.96);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerdown', () => {
        this.game.events.emit('spy:dispatch', {
          missionType,
          fundingTier: this.selectedSpyFunding,
        });
      });

      const badge = def.category === 'intel' ? '🔍 情報' : '💣 破壞';
      const titleText = this.add.text(cx + 12, cy + 8, `[${badge}] ${def.name}`, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: def.category === 'intel' ? PALETTE.CYBER_CYAN : PALETTE.GOLD_BRIGHT,
      });
      const oddsText = this.add.text(cx + 12, cy + 30, '成功率 --%｜被捕 --%｜冷卻 --h', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12px',
        color: PALETTE.EMERALD_GREEN,
      });
      const descText = this.add.text(cx + 12, cy + 49, def.description, {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '11.5px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: 332 },
        lineSpacing: 2,
      });

      this.spyOverlay.add(rect);
      this.attachButtonBevel(rect, titleText, this.spyOverlay, accent);
      this.spyOverlay.add([titleText, oddsText, descText]);
      this.spyMissionCards.push({ missionType, rect, titleText, oddsText, descText });
    });

    // 左下：最新情報簡報
    this.spyOverlay.add(
      this.add.text(x + 26, y + 390, '📡 敵基地最新情報簡報', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13px',
        color: PALETTE.CYBER_CYAN,
      })
    );
    this.spyIntelText = this.add.text(x + 26, y + 412, '暫無有效情報，請派間諜潛入偵察。', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '11.5px',
      color: PALETTE.PURE_WHITE,
      wordWrap: { width: 338 },
      lineSpacing: 4,
    });
    this.spyOverlay.add(this.spyIntelText);

    // 右下：行動與反間諜結果報告
    this.spyOverlay.add(
      this.add.text(x + 396, y + 390, '📋 行動與反間諜結果報告', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13px',
        color: PALETTE.GOLD_BRIGHT,
      })
    );
    this.spyReportText = this.add.text(x + 396, y + 412, '尚未有間諜行動紀錄。', {
      fontFamily: UI_FONT_FAMILY,
      fontSize: '11.5px',
      color: PALETTE.SILVER_MIST,
      wordWrap: { width: 338 },
      lineSpacing: 4,
    });
    this.spyOverlay.add(this.spyReportText);
  }

  private openSpyOverlay(): void {
    if (!this.spyOverlay) return;
    this.spyOverlay.setVisible(true);
    this.renderSpyUI(this.lastHudState?.spy);
  }

  private closeSpyOverlay(): void {
    if (!this.spyOverlay) return;
    this.spyOverlay.setVisible(false);
    this.registry.set('pointerOverUI', false);
  }

  private renderSpyUI(spy?: SpyHudSnapshot): void {
    if (!spy) return;

    if (this.spyEntryBtnText && this.spyEntryBtnRect) {
      const cdTag = spy.cooldownHours > 0 ? `冷卻 ${spy.cooldownHours}h` : '可派諜';
      const intelTag = spy.activeIntel ? '｜有情報' : '';
      this.setCrispText(
        this.spyEntryBtnText,
        `🕵️ 間諜情報局｜Lv.${spy.trainingLevel}｜${cdTag}｜防諜 ${spy.defense.interceptPct}%${intelTag}`
      );
      this.spyEntryBtnRect.setFillStyle(
        spy.cooldownHours > 0 ? PALETTE_HEX.ROCK_DARK : PALETTE_HEX.DEEP_NAVY,
        1
      );
    }

    if (!this.spyOverlay || !this.spyOverlay.visible) return;

    const cdStr =
      spy.cooldownHours > 0 ? `冷卻尚餘 ${spy.cooldownHours}h` : '待命（隨時可派）';
    const delayStr =
      spy.waveDelayHours > 0 ? `｜敵波次延遲中 ${spy.waveDelayHours}h` : '';
    this.setCrispText(
      this.spyStatusText,
      `間諜訓練：Lv.${spy.trainingLevel}/${spy.maxTrainingLevel}｜狀態：${cdStr}${delayStr}\n` +
        `戰績：成功 ${spy.missionsCompleted}｜失敗 ${spy.missionsFailed}｜被捕 ${spy.capturedCount} 次`
    );

    if (spy.nextTrainingCost !== null) {
      this.spyTrainBtnRect.setFillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      this.setCrispText(
        this.spyTrainBtnText,
        `升級 Lv.${spy.trainingLevel + 1}\n${spy.nextTrainingCost.toLocaleString()}萬`
      );
    } else {
      this.spyTrainBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.85);
      this.setCrispText(this.spyTrainBtnText, '訓練已滿級\nLv.5 MAX');
    }

    const d = spy.defense;
    const interrTag = d.hasInterrogationRoom ? '・尋問室啟用' : '';
    this.setCrispText(
      this.spyDefenseText,
      `🛡 反間諜攔截率：${d.interceptPct}%${interrTag}\n` +
        `保安室 ${d.securityRoomCount} 間｜士兵 ${d.soldierCount} 名｜駐守英雄 ${d.securityHeroesCount} 名\n` +
        `已攔截敵諜 ${spy.enemySpiesIntercepted} 次｜遭滲透 ${spy.enemySpiesSucceeded} 次`
    );

    for (const fb of this.spyFundingBtns) {
      const selected = fb.tier === this.selectedSpyFunding;
      fb.rect.setFillStyle(
        selected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
        1
      );
      fb.text.setColor(selected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    }

    const oddsMap = spy.oddsByFunding[this.selectedSpyFunding];
    const onCd = spy.cooldownHours > 0;
    for (const card of this.spyMissionCards) {
      const odds = oddsMap[card.missionType];
      card.rect.setFillStyle(
        onCd ? PALETTE_HEX.ROCK_DARK : PALETTE_HEX.SLATE_BLUE,
        onCd ? 0.72 : 0.96
      );
      this.setCrispText(
        card.oddsText,
        `成功率 ${odds.successPct}%｜失敗被捕率 ${odds.captureRiskPct}%｜冷卻 ${odds.cooldownHours}h｜費 ${odds.cost}萬`
      );
      card.oddsText.setColor(
        odds.successPct >= 70
          ? PALETTE.EMERALD_GREEN
          : odds.successPct >= 50
            ? PALETTE.GOLD_BRIGHT
            : PALETTE.AMBER_ORANGE
      );
    }

    if (spy.activeIntel) {
      const intel = spy.activeIntel;
      const unitLines = intel.nextWaveUnits.slice(0, 3).join('\n  • ');
      this.setCrispText(
        this.spyIntelText,
        `有效餘 ${intel.remainingHours}h｜${intel.enemyDevSummary}\n` +
          `下波【${intel.nextWaveLabel}】：\n  • ${unitLines}\n` +
          `弱點：${intel.weakestFacilityHint}`
      );
    } else {
      this.setCrispText(
        this.spyIntelText,
        '暫無有效敵基地情報。\n可派遣間諜執行【偵察下波敵陣容】或【偵察敵設施弱點】取得即時情報並獲得戰術加成！'
      );
    }

    if (spy.history.length > 0) {
      const iconMap: Record<string, string> = {
        player_success: '✅',
        player_failed: '⚠',
        player_captured: '🚨',
        enemy_intercepted: '🛡',
        enemy_breached: '❗',
      };
      const lines = spy.history.slice(0, 3).map((r) => {
        const icon = iconMap[r.kind] ?? '•';
        const hh = String(r.hour).padStart(2, '0');
        return `${icon} [D${r.day} ${hh}:00] ${r.title}\n   ${r.summary}`;
      });
      this.setCrispText(this.spyReportText, lines.join('\n'));
    } else {
      this.setCrispText(
        this.spyReportText,
        '尚未有間諜行動紀錄。\n敵方亦會不定期派間諜滲透我方，多建【保安室】同聘用【士兵】可大幅提高攔截率！'
      );
    }
  }

  private createSuddenEventOverlay(): void {
    this.suddenEventOverlay = this.add.container(0, 0);
    this.suddenEventOverlay.setDepth(10050);
    this.suddenEventOverlay.setVisible(false);

    // 輕微半透明底幕，保持背景基地／戰鬥於 0.25x 降速下仍清晰可見
    const backdrop = this.add.rectangle(0, 0, 2200, 1500, PALETTE_HEX.VOID_BLACK, 0.38);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    this.suddenEventCardChrome = this.add.graphics();
    this.suddenEventPortrait = this.add.image(-260, -110, 'portrait-justice');
    this.applyOperatorPortrait(this.suddenEventPortrait, this.currentFaction, 80, 80);

    this.suddenEventHeaderText = this.add
      .text(-200, -148, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.CRIMSON_RED,
      })
      .setOrigin(0, 0.5);

    this.suddenEventBadgeText = this.add
      .text(308, -148, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13px',
        color: PALETTE.VOID_BLACK,
        backgroundColor: PALETTE.GOLD_BRIGHT,
        padding: { x: 8, y: 3 },
      })
      .setOrigin(1, 0.5);

    this.suddenEventTitleText = this.add
      .text(-200, -120, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '18px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    this.suddenEventDescText = this.add
      .text(-196, -96, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 500 },
        lineSpacing: 6,
      })
      .setOrigin(0, 0);

    this.suddenEventActionContainer = this.add.container(0, 0);

    this.suddenEventOverlay.add([
      backdrop,
      this.suddenEventCardChrome,
      this.suddenEventPortrait,
      this.suddenEventHeaderText,
      this.suddenEventBadgeText,
      this.suddenEventTitleText,
      this.suddenEventDescText,
      this.suddenEventActionContainer,
    ]);
  }

  private closeSuddenEventModal(): void {
    if (this.suddenEventOverlay) {
      this.suddenEventOverlay.setVisible(false);
    }
    this.registry.set('pointerOverUI', false);
  }

  private openSuddenEventModal(payload: SuddenEventModalPayload): void {
    const isCrisis = payload.severity === 'crisis';
    const isWarn = payload.severity === 'warning';

    const w = 660;
    const actionCount = Math.max(1, payload.actions.length);
    const h = 236 + actionCount * 68;
    const x = -w / 2;
    const y = -h / 2;

    this.suddenEventCardChrome.clear();
    this.drawMetalPanel(this.suddenEventCardChrome, x, y, w, h, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.97,
      rivets: true,
      hazardTop: true,
      hazardColor: isCrisis
        ? PALETTE_HEX.CRIMSON_RED
        : isWarn
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.CYBER_CYAN,
      accentBorder: isCrisis
        ? PALETTE_HEX.CRIMSON_RED
        : isWarn
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.CYBER_CYAN,
    });

    this.drawRecessedWell(
      this.suddenEventCardChrome,
      x + 16,
      y + 22,
      92,
      92,
      PALETTE_HEX.VOID_BLACK,
      0.95,
      true
    );
    this.drawIndicatorLight(
      this.suddenEventCardChrome,
      x + 124,
      y + 30,
      isCrisis ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.AMBER_ORANGE,
      true
    );
    this.drawRecessedWell(
      this.suddenEventCardChrome,
      x + 118,
      y + 72,
      w - 134,
      120,
      PALETTE_HEX.VOID_BLACK,
      0.92,
      true
    );

    this.suddenEventPortrait.setPosition(x + 62, y + 68);
    this.applyOperatorPortrait(this.suddenEventPortrait, this.currentFaction, 80, 80);

    this.suddenEventHeaderText.setPosition(x + 136, y + 30);
    this.setCrispText(this.suddenEventHeaderText, payload.header);
    this.suddenEventHeaderText.setColor(
      isCrisis ? PALETTE.CRIMSON_RED : isWarn ? PALETTE.AMBER_ORANGE : PALETTE.CYBER_CYAN
    );

    this.suddenEventBadgeText.setPosition(x + w - 18, y + 30);
    const badgeLabel = payload.badgeText ? `${payload.badgeText} · 0.25x` : '0.25x 降速中';
    this.setCrispText(this.suddenEventBadgeText, badgeLabel);

    this.suddenEventTitleText.setPosition(x + 120, y + 54);
    this.setCrispText(this.suddenEventTitleText, `【${payload.title}】`);

    this.suddenEventDescText.setPosition(x + 128, y + 80);
    this.setCrispText(this.suddenEventDescText, payload.description);

    this.suddenEventActionContainer.removeAll(true);
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const btnStartY = y + 206;

    payload.actions.forEach((act, idx) => {
      const by = btnStartY + idx * 64;
      const btnW = w - 32;
      const btnH = 56;
      const baseFill = act.primary
        ? isCrisis
          ? PALETTE_HEX.CRIMSON_RED
          : PALETTE_HEX.AMBER_ORANGE
        : PALETTE_HEX.SLATE_BLUE;
      const hoverFill = act.primary ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.DEEP_NAVY;

      const rect = this.add.rectangle(x + 16, by, btnW, btnH, baseFill, 0.96);
      rect.setOrigin(0, 0);
      rect.setStrokeStyle(1.5, act.primary ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.STEEL_GRAY, 0.9);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerover', () => rect.setFillStyle(hoverFill, 0.98));
      rect.on('pointerout', () => rect.setFillStyle(baseFill, 0.96));
      rect.on('pointerdown', () => {
        audioSystem.playSfx('click');
        this.game.events.emit('suddenEvent:action', {
          uid: payload.uid,
          actionId: act.id,
          actionPayload: act.payload,
        });
      });

      const labelTxt = this.add.text(x + 30, by + 8, act.label, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: act.primary ? PALETTE.PURE_WHITE : PALETTE.GOLD_BRIGHT,
      });
      labelTxt.setResolution(dpr);

      const hintTxt = this.add.text(x + 30, by + 31, act.hint ?? '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '12.5px',
        color: act.primary ? PALETTE.PURE_WHITE : PALETTE.SILVER_MIST,
      });
      hintTxt.setResolution(dpr);

      this.suddenEventActionContainer.add([rect, labelTxt, hintTxt]);
    });

    this.suddenEventOverlay.setVisible(true);
    this.suddenEventOverlay.setAlpha(1);
    this.layoutResponsiveElements();
  }

  private createEventChoiceOverlay(): void {
    this.eventOverlay = this.add.container(0, 0);
    this.eventOverlay.setDepth(10005);
    this.eventOverlay.setVisible(false);

    const backdrop = this.add.rectangle(0, 0, 2200, 1500, PALETTE_HEX.VOID_BLACK, 0.72);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    this.eventCardChrome = this.add.graphics();
    this.eventPortrait = this.add.image(-270, -120, 'portrait-justice');
    this.applyOperatorPortrait(this.eventPortrait, this.currentFaction, 80, 80);

    this.eventHeaderText = this.add
      .text(-210, -158, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '14.5px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);

    this.eventTitleText = this.add
      .text(-210, -130, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '18px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    this.eventDescText = this.add
      .text(-210, -104, '', {
        fontFamily: UI_FONT_FAMILY,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: 520 },
        lineSpacing: 6,
      })
      .setOrigin(0, 0);

    this.eventChoiceContainer = this.add.container(0, 0);

    this.eventOverlay.add([
      backdrop,
      this.eventCardChrome,
      this.eventPortrait,
      this.eventHeaderText,
      this.eventTitleText,
      this.eventDescText,
      this.eventChoiceContainer,
    ]);
  }

  private enqueueEventChoiceModal(payload: DynamicEventPromptPayload): void {
    const blocked =
      Boolean(this.eventOverlay?.visible) ||
      Boolean(this.deployOverlay?.visible) ||
      Boolean(this.bossIntroOverlay?.isActive()) ||
      Boolean(this.chapterTransitionOverlay?.isActive());
    if (blocked) {
      if (
        this.activeEventPrompt?.eventId !== payload.eventId &&
        !this.eventPromptQueue.some((p) => p.eventId === payload.eventId)
      ) {
        this.eventPromptQueue.push(payload);
      }
      return;
    }
    this.openEventChoiceModal(payload);
  }

  private drainNextEventOrCutscene(): void {
    if (!this.scene.isActive() || this.eventOverlay?.visible) return;
    if (this.eventPromptQueue.length > 0) {
      const next = this.eventPromptQueue.shift();
      if (next) {
        this.openEventChoiceModal(next);
        return;
      }
    }
    this.flushPendingCutsceneAfterIntro();
  }

  private resolveEventChoice(idx: number): void {
    const active = this.activeEventPrompt;
    if (!active) return;
    const choice = active.choices[idx] ?? active.choices[active.choices.length - 1];
    if (!choice) return;
    this.activeEventPrompt = null;
    this.eventOverlay.setVisible(false);
    this.registry.set('pointerOverUI', false);
    audioSystem.playSfx('click');
    this.game.events.emit('event:resolve', {
      eventId: active.eventId,
      choiceId: choice.id,
    });
    this.time.delayedCall(120, () => {
      this.drainNextEventOrCutscene();
    });
  }

  private openEventChoiceModal(payload: DynamicEventPromptPayload): void {
    this.portraitDialogueOverlay?.clear();
    this.activeEventPrompt = payload;
    const isCrisis = payload.severity === 'crisis';
    const isWarn = payload.severity === 'warning';
    const opName = this.currentFaction === 'evil' ? '通訊員・黑咲' : '通訊員・小嵐';

    const w = 680;
    const choiceCount = payload.choices.length;
    const h = 228 + choiceCount * 70;
    const x = -w / 2;
    const y = -h / 2;

    this.eventCardChrome.clear();
    this.drawMetalPanel(this.eventCardChrome, x, y, w, h, {
      baseColor: isCrisis ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE,
      alpha: 0.97,
      rivets: true,
      hazardTop: true,
      hazardColor: isCrisis
        ? PALETTE_HEX.CRIMSON_RED
        : isWarn
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: isCrisis
        ? PALETTE_HEX.CRIMSON_RED
        : isWarn
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.CYBER_CYAN,
    });

    // 左側通訊員立繪槽
    this.drawRecessedWell(
      this.eventCardChrome,
      x + 16,
      y + 20,
      96,
      96,
      PALETTE_HEX.DEEP_NAVY,
      0.95,
      true
    );
    this.drawIndicatorLight(
      this.eventCardChrome,
      x + 128,
      y + 28,
      isCrisis
        ? PALETTE_HEX.CRIMSON_RED
        : isWarn
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.EMERALD_GREEN,
      true
    );
    // 右側事件敘述 LCD 槽
    this.drawRecessedWell(
      this.eventCardChrome,
      x + 122,
      y + 68,
      w - 138,
      112,
      PALETTE_HEX.VOID_BLACK,
      0.92,
      true
    );

    this.eventPortrait.setPosition(x + 64, y + 68);
    this.applyOperatorPortrait(this.eventPortrait, this.currentFaction, 84, 84);

    this.eventHeaderText.setPosition(x + 138, y + 28);
    this.setCrispText(this.eventHeaderText, `${payload.header} // ${opName}`);
    this.eventHeaderText.setColor(
      isCrisis ? PALETTE.CRIMSON_RED : isWarn ? PALETTE.AMBER_ORANGE : PALETTE.CYBER_CYAN
    );

    this.eventTitleText.setPosition(x + 124, y + 52);
    this.setCrispText(this.eventTitleText, `【${payload.title}】`);

    this.eventDescText.setPosition(x + 132, y + 76);
    this.setCrispText(this.eventDescText, payload.description);

    this.eventChoiceContainer.removeAll(true);
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const choiceStartY = y + 194;

    payload.choices.forEach((choice, idx) => {
      const cy = choiceStartY + idx * 66;
      const btnW = w - 32;
      const btnH = 58;
      const rect = this.add.rectangle(x + 16, cy, btnW, btnH, PALETTE_HEX.SLATE_BLUE, 1);
      rect.setOrigin(0, 0);
      rect.setInteractive({ useHandCursor: true });
      this.bindUiHover(rect);
      rect.on('pointerover', () => {
        rect.setFillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      });
      rect.on('pointerout', () => {
        rect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      });
      rect.on('pointerdown', () => {
        this.resolveEventChoice(idx);
      });

      const labelTxt = this.add.text(x + 30, cy + 8, `${idx + 1}. ${choice.label}`, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.4,
      });
      labelTxt.setResolution(dpr);
      labelTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

      const hintTxt = this.add.text(x + 30, cy + 31, choice.hint, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13px',
        color: PALETTE.SILVER_MIST,
        letterSpacing: 0.3,
        wordWrap: { width: btnW - 28 },
      });
      hintTxt.setResolution(dpr);
      hintTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

      this.eventChoiceContainer.add(rect);
      this.attachButtonBevel(
        rect,
        labelTxt,
        this.eventChoiceContainer,
        idx === 0
          ? PALETTE_HEX.GOLD_BRIGHT
          : idx === 1
            ? PALETTE_HEX.CYBER_CYAN
            : PALETTE_HEX.AMBER_ORANGE
      );
      this.eventChoiceContainer.add([labelTxt, hintTxt]);
    });

    this.eventOverlay.setVisible(true);
    this.eventOverlay.setAlpha(0);
    this.tweens.killTweensOf(this.eventOverlay);
    this.tweens.add({
      targets: this.eventOverlay,
      alpha: 1,
      duration: 180,
      ease: 'Cubic.easeOut',
    });
  }

  // =========================================================================
  // 出戰編成選擇面板（敵襲觸發時彈出，勾選巨機／五合一載具組／R1・R2 英雄後出擊）
  // =========================================================================

  private createDeployOverlay(): void {
    this.deployOverlay = this.add.container(0, 0);
    // 置於通訊對話框（10025）之上，確保左下立繪框與底部對話框絕不遮擋編成面板與按鈕
    this.deployOverlay.setDepth(10040);
    this.deployOverlay.setVisible(false);

    const w = 840;
    const h = 640;
    const x = -w / 2;
    const y = -h / 2;

    const backdrop = this.add.rectangle(0, 0, 4000, 3000, PALETTE_HEX.VOID_BLACK, 0.8);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();
    this.bindUiHover(backdrop);

    const cardHit = this.add.rectangle(0, 0, w, h, PALETTE_HEX.DEEP_NAVY, 0.001);
    cardHit.setOrigin(0.5, 0.5);
    cardHit.setInteractive();
    this.bindUiHover(cardHit);

    const chrome = this.add.graphics();
    this.drawMetalPanel(chrome, x, y, w, h, {
      baseColor: PALETTE_HEX.DEEP_NAVY,
      alpha: 0.98,
      rivets: true,
      hazardTop: true,
      hazardColor: PALETTE_HEX.GOLD_BRIGHT,
      accentBorder: PALETTE_HEX.CYBER_CYAN,
    });
    this.drawIndicatorLight(chrome, x + 24, y + 30, PALETTE_HEX.CRIMSON_RED, true);
    // Section 1: 我方巨機凹槽
    this.drawRecessedWell(chrome, x + 16, y + 72, w - 32, 144, PALETTE_HEX.VOID_BLACK, 0.92, true);
    // Section 2: 五合一戰隊載具組凹槽
    this.drawRecessedWell(chrome, x + 16, y + 224, w - 32, 84, PALETTE_HEX.VOID_BLACK, 0.92, true);
    // Section 3: 英雄小隊凹槽
    this.drawRecessedWell(chrome, x + 16, y + 316, w - 32, 220, PALETTE_HEX.VOID_BLACK, 0.92, true);

    const heading = this.add
      .text(x + 38, y + 30, '⚔ 出戰編成選擇 // DEPLOYMENT ROSTER', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '19px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 0.6,
      })
      .setOrigin(0, 0.5);

    this.deployHeaderSubText = this.add
      .text(x + 38, y + 54, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);

    const closeBtn = this.add
      .rectangle(x + w - 98, y + 12, 82, 38, PALETTE_HEX.CRIMSON_RED, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(closeBtn);
    closeBtn.on('pointerdown', () => this.cancelDeployOverlay());
    const closeTxt = this.add
      .text(x + w - 57, y + 31, '✕ 取消', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const sec1Title = this.add
      .text(x + 28, y + 86, '■ 我方巨機（點擊勾選要出擊嘅巨機）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(0, 0.5);

    const sec2Title = this.add
      .text(x + 28, y + 232, '■ 五合一戰隊載具組 ＆ 支援戰機（選配出擊，預設唔出動）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);

    const sec3Title = this.add
      .text(x + 28, y + 324, '■ 英雄小隊（免費出擊）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.EMERALD_GREEN,
      })
      .setOrigin(0, 0.5);

    this.deployContentContainer = this.add.container(0, 0);

    this.deploySummaryText = this.add
      .text(0, y + 557, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '13.5px',
        color: PALETTE.GOLD_BRIGHT,
        align: 'center',
        wordWrap: { width: w - 44 },
        lineSpacing: 2,
      })
      .setOrigin(0.5, 0.5);

    // 底部 4 粒大掣：全選 / 全清 / 取消 / 確認出擊
    const btnY = y + 580;
    const btnH = 46;

    const selectAllBtn = this.add
      .rectangle(x + 20, btnY, 128, btnH, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(selectAllBtn);
    selectAllBtn.on('pointerdown', () => {
      const p = this.activeDeployPrompt;
      if (!p) return;
      this.deploySelectedGiants.clear();
      this.deploySelectedHeroes = new Set(p.heroes.slice(0, 8).map((hero) => hero.id));
      let remFunds = p.availableFunds;
      let remAmmo = p.availableAmmo;
      if (p.hangarReady) {
        for (const g of p.giants) {
          if (!g.locked && remFunds >= g.fundsCost && remAmmo >= g.ammoCost) {
            this.deploySelectedGiants.add(g.id);
            remFunds -= g.fundsCost;
            remAmmo -= g.ammoCost;
          }
        }
      }
      if (
        p.sentaiGroup.available &&
        !p.sentaiGroup.locked &&
        remFunds >= p.sentaiGroup.fundsCost &&
        remAmmo >= p.sentaiGroup.ammoCost
      ) {
        this.deployIncludeSentai = true;
        remFunds -= p.sentaiGroup.fundsCost;
        remAmmo -= p.sentaiGroup.ammoCost;
      } else {
        this.deployIncludeSentai = false;
      }
      if (
        p.supportJet.available &&
        !p.supportJet.locked &&
        remFunds >= p.supportJet.fundsCost &&
        remAmmo >= p.supportJet.ammoCost
      ) {
        this.deployIncludeSupportJet = true;
      } else {
        this.deployIncludeSupportJet = false;
      }
      audioSystem.playSfx('click');
      this.rebuildDeployOverlayContent();
    });
    const selectAllTxt = this.add
      .text(x + 84, btnY + btnH / 2, '☑ 全選', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    const clearAllBtn = this.add
      .rectangle(x + 158, btnY, 128, btnH, PALETTE_HEX.SLATE_BLUE, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(clearAllBtn);
    clearAllBtn.on('pointerdown', () => {
      if (!this.activeDeployPrompt) return;
      this.deploySelectedGiants.clear();
      this.deploySelectedHeroes.clear();
      this.deployIncludeSentai = false;
      this.deployIncludeSupportJet = false;
      audioSystem.playSfx('click');
      this.rebuildDeployOverlayContent();
    });
    const clearAllTxt = this.add
      .text(x + 222, btnY + btnH / 2, '☐ 全清', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.SILVER_MIST,
      })
      .setOrigin(0.5, 0.5);

    const cancelBtn = this.add
      .rectangle(x + w - 384, btnY, 156, btnH, PALETTE_HEX.ROCK_DARK, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(cancelBtn);
    cancelBtn.on('pointerdown', () => this.cancelDeployOverlay());
    const cancelTxt = this.add
      .text(x + w - 306, btnY + btnH / 2, '取消（保留敵襲）', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '14.5px',
        color: PALETTE.PURE_WHITE,
      })
      .setOrigin(0.5, 0.5);

    this.deployConfirmBtnRect = this.add
      .rectangle(x + w - 216, btnY, 196, btnH, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    this.bindUiHover(this.deployConfirmBtnRect);
    this.deployConfirmBtnRect.on('pointerdown', () => this.confirmDeployOverlay());
    this.deployConfirmBtnText = this.add
      .text(x + w - 118, btnY + btnH / 2, '⚔ 確認出擊 [Enter]', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '16px',
        color: PALETTE.VOID_BLACK,
      })
      .setOrigin(0.5, 0.5);

    this.deployOverlay.add([
      backdrop,
      cardHit,
      chrome,
      heading,
      this.deployHeaderSubText,
      closeBtn,
      sec1Title,
      sec2Title,
      sec3Title,
      this.deployContentContainer,
      this.deploySummaryText,
      selectAllBtn,
      clearAllBtn,
      cancelBtn,
      this.deployConfirmBtnRect,
    ]);
    this.attachButtonBevel(closeBtn, closeTxt, this.deployOverlay);
    this.attachButtonBevel(selectAllBtn, selectAllTxt, this.deployOverlay, PALETTE_HEX.CYBER_CYAN);
    this.attachButtonBevel(clearAllBtn, clearAllTxt, this.deployOverlay, PALETTE_HEX.STEEL_GRAY);
    this.attachButtonBevel(cancelBtn, cancelTxt, this.deployOverlay, PALETTE_HEX.CRIMSON_RED);
    this.attachButtonBevel(
      this.deployConfirmBtnRect,
      this.deployConfirmBtnText,
      this.deployOverlay,
      PALETTE_HEX.EMERALD_GREEN
    );
    this.deployOverlay.add([
      closeTxt,
      selectAllTxt,
      clearAllTxt,
      cancelTxt,
      this.deployConfirmBtnText,
    ]);
  }

  private openDeployOverlay(payload: DeployPromptPayload): void {
    // 打開編成面板前即時收起進行中嘅通訊對話框與立繪，避免與面板重疊遮擋
    this.portraitDialogueOverlay?.clear();
    this.activeDeployPrompt = payload;
    this.deploySelectedGiants = new Set(
      payload.initialSelection.giantIds.filter((id) => {
        const g = payload.giants.find((item) => item.id === id);
        return Boolean(g && !g.locked);
      })
    );
    this.deploySelectedHeroes = new Set(payload.initialSelection.heroIds);
    this.deployIncludeSentai =
      payload.sentaiGroup.available &&
      !payload.sentaiGroup.locked &&
      payload.initialSelection.includeSentaiGroup;
    this.deployIncludeSupportJet =
      payload.supportJet.available &&
      !payload.supportJet.locked &&
      Boolean(payload.initialSelection.includeSupportJet);

    const bossTag = payload.isMidBoss ? '【中 Boss 警戒】' : '';
    const hangarTag = payload.hangarReady ? '格納庫就緒' : '未建格納庫（巨機/載具鎖定）';
    this.setCrispText(
      this.deployHeaderSubText,
      `來襲：${bossTag}${payload.waveLabel}（${payload.enemyCount}體）｜${hangarTag}｜資金 ${payload.availableFunds.toLocaleString()}萬・彈藥 ${payload.availableAmmo}`
    );

    this.rebuildDeployOverlayContent();
    this.deployOverlay.setVisible(true);
    this.deployOverlay.setAlpha(0);
    this.registry.set('pointerOverUI', true);
    this.layoutResponsiveElements();
    this.tweens.killTweensOf(this.deployOverlay);
    this.tweens.add({
      targets: this.deployOverlay,
      alpha: 1,
      duration: 160,
      ease: 'Cubic.easeOut',
    });
  }

  private rebuildDeployOverlayContent(): void {
    const payload = this.activeDeployPrompt;
    if (!payload || !this.deployContentContainer) return;

    this.deployContentContainer.removeAll(true);
    const w = 840;
    const h = 640;
    const x = -w / 2;
    const y = -h / 2;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));

    const makeToggleCard = (
      cx: number,
      cy: number,
      cw: number,
      ch: number,
      checked: boolean,
      enabled: boolean,
      title: string,
      subtitle: string,
      accentHex: number,
      onToggle: () => void,
      options?: {
        titleColor?: string;
        subtitleColor?: string;
      }
    ): void => {
      const fillCol = !enabled
        ? PALETTE_HEX.DEEP_NAVY
        : checked
          ? PALETTE_HEX.SLATE_BLUE
          : PALETTE_HEX.DEEP_NAVY;
      const borderCol = !enabled
        ? PALETTE_HEX.STEEL_GRAY
        : checked
          ? accentHex
          : PALETTE_HEX.STEEL_GRAY;
      const rect = this.add
        .rectangle(cx, cy, cw, ch, fillCol, enabled ? 0.96 : 0.55)
        .setOrigin(0, 0)
        .setStrokeStyle(checked && enabled ? 2 : 1, borderCol, enabled ? 1 : 0.5);
      if (enabled) {
        rect.setInteractive({ useHandCursor: true });
        this.bindUiHover(rect);
        rect.on('pointerdown', () => {
          audioSystem.playSfx('click');
          onToggle();
        });
      }

      const checkTxt = this.add
        .text(cx + 12, cy + ch / 2, !enabled ? '—' : checked ? '☑' : '☐', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '18px',
          color: !enabled
            ? PALETTE.STEEL_GRAY
            : checked
              ? PALETTE.GOLD_BRIGHT
              : PALETTE.SILVER_MIST,
        })
        .setOrigin(0, 0.5)
        .setResolution(dpr);
      checkTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

      const titleTxt = this.add
        .text(cx + 38, cy + 7, title, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '14.5px',
          color:
            options?.titleColor ??
            (!enabled
              ? PALETTE.STEEL_GRAY
              : checked
                ? PALETTE.GOLD_BRIGHT
                : PALETTE.PURE_WHITE),
        })
        .setOrigin(0, 0)
        .setResolution(dpr);
      titleTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

      const subTxt = this.add
        .text(cx + 38, cy + ch - 19, subtitle, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '12.5px',
          color:
            options?.subtitleColor ??
            (!enabled ? PALETTE.STEEL_GRAY : PALETTE.SILVER_MIST),
        })
        .setOrigin(0, 0)
        .setResolution(dpr);
      subTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

      this.deployContentContainer.add([rect, checkTxt, titleTxt, subTxt]);
    };

    // 1. 我方巨機（2×2 網格，須格納庫運作中＋足夠出擊資源先可勾選；地獄難度顯示維修冷卻與即時維修按鈕）
    const cardW = 382;
    const giantH = 48;
    const selectedCost = this.computeSelectedDeployCost(payload);
    payload.giants.slice(0, 4).forEach((g, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const gx = x + 28 + col * (cardW + 18);
      const gy = y + 102 + row * 54;
      const checked = this.deploySelectedGiants.has(g.id);
      const inRepairCooldown =
        typeof g.repairCooldownHours === 'number' &&
        g.repairCooldownHours > 0 &&
        typeof g.repairCost === 'number';
      const extraFundsNeeded = checked ? 0 : Math.max(0, selectedCost.funds + g.fundsCost - payload.availableFunds);
      const extraAmmoNeeded = checked ? 0 : Math.max(0, selectedCost.ammo + g.ammoCost - payload.availableAmmo);
      const insufficientNow = !checked && (extraFundsNeeded > 0 || extraAmmoNeeded > 0);
      const enabled = !g.locked && !insufficientNow;
      let subtitle = g.subtitle;
      if (inRepairCooldown) {
        subtitle = `維修中・剩 ${Math.ceil(g.repairCooldownHours!)}h・費 ${g.repairCost}萬`;
      } else if (g.locked && g.lockReason) {
        subtitle = `🔒 ${g.lockReason}`;
      } else if (insufficientNow) {
        const parts: string[] = [];
        if (extraFundsNeeded > 0) parts.push(`資金差${extraFundsNeeded}萬`);
        if (extraAmmoNeeded > 0) parts.push(`彈藥差${extraAmmoNeeded}`);
        subtitle = `🔒 資源不足（${parts.join('・')}）`;
      } else {
        subtitle = `${g.subtitle}｜耗${g.fundsCost}萬・彈${g.ammoCost}`;
      }
      makeToggleCard(
        gx,
        gy,
        cardW,
        giantH,
        checked,
        enabled,
        inRepairCooldown ? `🔧 ${g.name}` : g.locked ? `🔒 ${g.name}` : g.name,
        subtitle,
        PALETTE_HEX.GOLD_BRIGHT,
        () => {
          if (this.deploySelectedGiants.has(g.id)) {
            this.deploySelectedGiants.delete(g.id);
          } else {
            this.deploySelectedGiants.add(g.id);
          }
          this.rebuildDeployOverlayContent();
        },
        inRepairCooldown
          ? { titleColor: PALETTE.AMBER_ORANGE, subtitleColor: PALETTE.GOLD_BRIGHT }
          : undefined
      );

      // 地獄難度維修冷卻中：右側顯示手動即時維修按鈕（點擊即時扣費修好，唔夠錢就等冷卻）
      if (inRepairCooldown) {
        const canRepair = Boolean(g.canInstantRepair);
        const repBtnW = 112;
        const repBtnH = 30;
        const repBtnX = gx + cardW - repBtnW - 6;
        const repBtnY = gy + 9;
        const repBtn = this.add
          .rectangle(
            repBtnX,
            repBtnY,
            repBtnW,
            repBtnH,
            canRepair ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.ROCK_DARK,
            canRepair ? 1 : 0.85
          )
          .setOrigin(0, 0)
          .setStrokeStyle(
            1,
            canRepair ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.STEEL_GRAY,
            0.95
          );
        if (canRepair) {
          repBtn.setInteractive({ useHandCursor: true });
          this.bindUiHover(repBtn);
          repBtn.on('pointerdown', () => {
            audioSystem.playSfx('click');
            this.game.events.emit('deploy:repairGiant', g.id);
          });
        }
        const repTxt = this.add
          .text(
            repBtnX + repBtnW / 2,
            repBtnY + repBtnH / 2,
            canRepair ? `即時修 ${g.repairCost}萬` : '資金不足等冷卻',
            {
              fontFamily: UI_FONT_FAMILY,
              fontStyle: UI_FONT_WEIGHT,
              fontSize: '11.5px',
              color: canRepair ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST,
            }
          )
          .setOrigin(0.5, 0.5)
          .setResolution(dpr);
        repTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
        this.deployContentContainer.add([repBtn, repTxt]);
      }
    });

    // 2. 五合一戰隊載具組（左）＋ 支援戰機（右，可選預設唔勾）
    const sg = payload.sentaiGroup;
    const sentaiExtraFunds = this.deployIncludeSentai
      ? 0
      : Math.max(0, selectedCost.funds + sg.fundsCost - payload.availableFunds);
    const sentaiExtraAmmo = this.deployIncludeSentai
      ? 0
      : Math.max(0, selectedCost.ammo + sg.ammoCost - payload.availableAmmo);
    const sentaiInsufficient = !this.deployIncludeSentai && (sentaiExtraFunds > 0 || sentaiExtraAmmo > 0);
    const sentaiEnabled = sg.available && !sg.locked && !sentaiInsufficient;
    const sentaiTitle = sg.locked
      ? `🔒 ${sg.teamName}（五機載具組）`
      : sg.available
        ? `${sg.teamName}（${sg.memberCount}/5 機就緒）`
        : `${sg.teamName}（無可用成員）`;
    let sentaiSub: string;
    if (sg.locked && sg.lockReason) {
      sentaiSub = `🔒 ${sg.lockReason}`;
    } else if (!sg.available) {
      sentaiSub = '請確保戰隊成員處於健康狀態並編入小隊';
    } else if (sentaiInsufficient) {
      const parts: string[] = [];
      if (sentaiExtraFunds > 0) parts.push(`資金差${sentaiExtraFunds}萬`);
      if (sentaiExtraAmmo > 0) parts.push(`彈藥差${sentaiExtraAmmo}`);
      sentaiSub = `🔒 資源不足（${parts.join('・')}）`;
    } else {
      sentaiSub = `合體【${sg.mechName}】｜耗${sg.fundsCost}萬・彈${sg.ammoCost}`;
    }
    makeToggleCard(
      x + 28,
      y + 246,
      cardW,
      50,
      this.deployIncludeSentai,
      sentaiEnabled,
      sentaiTitle,
      sentaiSub,
      PALETTE_HEX.CYBER_CYAN,
      () => {
        this.deployIncludeSentai = !this.deployIncludeSentai;
        this.rebuildDeployOverlayContent();
      }
    );

    const jet = payload.supportJet;
    const jetExtraFunds = this.deployIncludeSupportJet
      ? 0
      : Math.max(0, selectedCost.funds + jet.fundsCost - payload.availableFunds);
    const jetExtraAmmo = this.deployIncludeSupportJet
      ? 0
      : Math.max(0, selectedCost.ammo + jet.ammoCost - payload.availableAmmo);
    const jetInsufficient = !this.deployIncludeSupportJet && (jetExtraFunds > 0 || jetExtraAmmo > 0);
    const jetEnabled = jet.available && !jet.locked && !jetInsufficient;
    let jetSub: string;
    if (jet.locked && jet.lockReason) {
      jetSub = `🔒 ${jet.lockReason}`;
    } else if (jetInsufficient) {
      const parts: string[] = [];
      if (jetExtraFunds > 0) parts.push(`資金差${jetExtraFunds}萬`);
      if (jetExtraAmmo > 0) parts.push(`彈藥差${jetExtraAmmo}`);
      jetSub = `🔒 資源不足（${parts.join('・')}）`;
    } else {
      jetSub = `高空飛彈掠襲（可選）｜耗${jet.fundsCost}萬・彈${jet.ammoCost}`;
    }
    makeToggleCard(
      x + 28 + cardW + 18,
      y + 246,
      cardW,
      50,
      this.deployIncludeSupportJet,
      jetEnabled,
      jet.locked ? '🔒 支援戰機' : '支援戰機（可選）',
      jetSub,
      PALETTE_HEX.AMBER_ORANGE,
      () => {
        this.deployIncludeSupportJet = !this.deployIncludeSupportJet;
        this.rebuildDeployOverlayContent();
      }
    );

    // 3. 英雄小隊（R1 / R2 英雄，最多 8 名 2×4 網格；顯示血量%、重傷提示與保健室回復狀態）
    if (payload.medicalRecoverySummary) {
      const hasMed = payload.medicalRecoverySummary.includes('保健室') && !payload.medicalRecoverySummary.includes('無運作中');
      const medTxt = this.add
        .text(x + w - 28, y + 324, payload.medicalRecoverySummary, {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '11.5px',
          color: hasMed ? PALETTE.EMERALD_GREEN : PALETTE.AMBER_ORANGE,
        })
        .setOrigin(1, 0.5)
        .setResolution(dpr);
      medTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.deployContentContainer.add(medTxt);
    }
    const visibleHeroes = payload.heroes.slice(0, 8);
    if (visibleHeroes.length === 0) {
      const emptyTxt = this.add
        .text(0, y + 430, '目前小隊中無額外 R1 / R2 英雄（可勾選巨機、戰隊或支援戰機出擊）', {
          fontFamily: UI_FONT_FAMILY,
          fontStyle: UI_FONT_WEIGHT,
          fontSize: '14px',
          color: PALETTE.SILVER_MIST,
        })
        .setOrigin(0.5, 0.5)
        .setResolution(dpr);
      emptyTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.deployContentContainer.add(emptyTxt);
    } else {
      visibleHeroes.forEach((hero, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const hx = x + 28 + col * (cardW + 18);
        const hy = y + 336 + row * 41;
        const checked = this.deploySelectedHeroes.has(hero.id);
        const isCritical = Boolean(hero.isCriticallyInjured);
        const isInjured = typeof hero.hpPct === 'number' && hero.hpPct < 100;
        const heroTitle = isCritical ? `⚠ ${hero.name} [重傷]` : hero.name;
        makeToggleCard(
          hx,
          hy,
          cardW,
          38,
          checked,
          true,
          heroTitle,
          hero.subtitle,
          isCritical ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN,
          () => {
            if (this.deploySelectedHeroes.has(hero.id)) {
              this.deploySelectedHeroes.delete(hero.id);
            } else {
              this.deploySelectedHeroes.add(hero.id);
            }
            this.rebuildDeployOverlayContent();
          },
          isCritical
            ? {
                titleColor: PALETTE.CRIMSON_RED,
                subtitleColor: PALETTE.AMBER_ORANGE,
              }
            : isInjured
              ? {
                  subtitleColor: PALETTE.GOLD_BRIGHT,
                }
              : undefined
        );
      });
    }

    // 3.5 未出戰英雄狀態／去向列（顯示基地內未勾選或駐守／療傷／受訓／戰隊組待機英雄）
    const undeployedEntries: string[] = [];
    for (const hero of payload.heroes) {
      if (!this.deploySelectedHeroes.has(hero.id)) {
        const where = hero.isCriticallyInjured ? '重傷留守基地休養' : '留守基地待命';
        undeployedEntries.push(`${hero.name}(${where})`);
      }
    }
    if (payload.undeployedHeroes) {
      for (const uh of payload.undeployedHeroes) {
        undeployedEntries.push(`${uh.name}(${uh.status})`);
      }
    }
    const undeployedLine =
      undeployedEntries.length > 0
        ? `未出戰英雄去向：${undeployedEntries.slice(0, 4).join('、')}${undeployedEntries.length > 4 ? ` 等${undeployedEntries.length}名` : ''}`
        : '未出戰英雄去向：全體在役英雄已編入本次出擊名單';
    const undeployedTxt = this.add
      .text(x + 28, y + 516, undeployedLine, {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '12px',
        color: PALETTE.SILVER_MIST,
        wordWrap: { width: w - 56 },
        lineSpacing: 2,
      })
      .setOrigin(0, 0.5)
      .setResolution(dpr);
    undeployedTxt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.deployContentContainer.add(undeployedTxt);

    this.refreshDeploySummary();
  }

  private computeSelectedDeployCost(payload: DeployPromptPayload): { funds: number; ammo: number } {
    let funds = 0;
    let ammo = 0;
    for (const g of payload.giants) {
      if (this.deploySelectedGiants.has(g.id)) {
        funds += g.fundsCost;
        ammo += g.ammoCost;
      }
    }
    if (this.deployIncludeSentai && payload.sentaiGroup.available && !payload.sentaiGroup.locked) {
      funds += payload.sentaiGroup.fundsCost;
      ammo += payload.sentaiGroup.ammoCost;
    }
    if (this.deployIncludeSupportJet && payload.supportJet.available && !payload.supportJet.locked) {
      funds += payload.supportJet.fundsCost;
      ammo += payload.supportJet.ammoCost;
    }
    return { funds, ammo };
  }

  private refreshDeploySummary(): void {
    const payload = this.activeDeployPrompt;
    const giantCount = this.deploySelectedGiants.size;
    const heroCount = this.deploySelectedHeroes.size;
    const sentaiCount = this.deployIncludeSentai
      ? Math.max(1, payload?.sentaiGroup.memberCount ?? 5)
      : 0;
    const jetCount = this.deployIncludeSupportJet ? 1 : 0;
    const totalUnits = giantCount + heroCount + sentaiCount + jetCount;
    const cost = payload ? this.computeSelectedDeployCost(payload) : { funds: 0, ammo: 0 };
    const fundsDeficit = payload ? Math.max(0, cost.funds - payload.availableFunds) : 0;
    const ammoDeficit = payload ? Math.max(0, cost.ammo - payload.availableAmmo) : 0;
    const canAfford = fundsDeficit === 0 && ammoDeficit === 0;

    if (totalUnits <= 0) {
      this.setCrispText(this.deploySummaryText, '⚠ 請至少勾選 1 項出戰單位先可以確認出擊！');
      this.setCrispTextColor(this.deploySummaryText, PALETTE.CRIMSON_RED);
      this.deployConfirmBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.8);
      this.setCrispTextColor(this.deployConfirmBtnText, PALETTE.STEEL_GRAY);
    } else if (!canAfford) {
      const parts: string[] = [];
      if (fundsDeficit > 0) parts.push(`資金差 ${fundsDeficit}萬`);
      if (ammoDeficit > 0) parts.push(`彈藥差 ${ammoDeficit}`);
      this.setCrispText(
        this.deploySummaryText,
        `⚠ 出擊資源不足（${parts.join('・')}）！請取消部分重裝單位或改派英雄出擊`
      );
      this.setCrispTextColor(this.deploySummaryText, PALETTE.CRIMSON_RED);
      this.deployConfirmBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.8);
      this.setCrispTextColor(this.deployConfirmBtnText, PALETTE.STEEL_GRAY);
    } else {
      const sentaiLabel = this.deployIncludeSentai ? `是(${sentaiCount}機)` : '否';
      const jetLabel = this.deployIncludeSupportJet ? '出動' : '待機';
      const costTag =
        cost.funds > 0 || cost.ammo > 0
          ? `｜消耗：${cost.funds}萬・彈藥${cost.ammo}`
          : '｜免費出擊';
      this.setCrispText(
        this.deploySummaryText,
        `巨機 ${giantCount}｜戰隊 ${sentaiLabel}｜戰機 ${jetLabel}｜英雄 ${heroCount}${costTag}`
      );
      this.setCrispTextColor(this.deploySummaryText, PALETTE.GOLD_BRIGHT);
      this.deployConfirmBtnRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      this.setCrispTextColor(this.deployConfirmBtnText, PALETTE.VOID_BLACK);
    }
  }

  private confirmDeployOverlay(): void {
    const payload = this.activeDeployPrompt;
    if (!payload) return;
    const giantIds = payload.giants
      .filter((g) => !g.locked && this.deploySelectedGiants.has(g.id))
      .map((g) => g.id);
    const heroIds = payload.heroes
      .map((h) => h.id)
      .filter((id) => this.deploySelectedHeroes.has(id));
    const includeSentaiGroup =
      payload.sentaiGroup.available && !payload.sentaiGroup.locked && this.deployIncludeSentai;
    const includeSupportJet =
      payload.supportJet.available && !payload.supportJet.locked && this.deployIncludeSupportJet;

    const cost = this.computeSelectedDeployCost(payload);
    const canAfford =
      cost.funds <= payload.availableFunds && cost.ammo <= payload.availableAmmo;

    if (
      (giantIds.length === 0 && heroIds.length === 0 && !includeSentaiGroup && !includeSupportJet) ||
      !canAfford
    ) {
      audioSystem.playSfx('alert');
      this.refreshDeploySummary();
      return;
    }

    const selection: DeploySelection = {
      giantIds,
      heroIds,
      includeSentaiGroup,
      includeSupportJet,
    };
    this.activeDeployPrompt = null;
    this.deployOverlay.setVisible(false);
    this.registry.set('pointerOverUI', false);
    audioSystem.playSfx('click');
    this.game.events.emit('deploy:confirm', selection);
    this.flushPendingCutsceneAfterIntro();
  }

  private cancelDeployOverlay(): void {
    this.activeDeployPrompt = null;
    this.deployOverlay.setVisible(false);
    this.registry.set('pointerOverUI', false);
    audioSystem.playSfx('click');
    this.game.events.emit('deploy:cancel');
    this.flushPendingCutsceneAfterIntro();
  }

  private syncDifficultyButtons(activeId: DifficultyId): void {
    this.currentDifficulty = activeId;
    for (const btn of this.difficultyButtons) {
      const isActive = btn.id === activeId;
      const activeFill =
        btn.id === 'hell'
          ? PALETTE_HEX.CRIMSON_RED
          : btn.id === 'easy'
            ? PALETTE_HEX.EMERALD_GREEN
            : PALETTE_HEX.GOLD_BRIGHT;
      btn.rect.setFillStyle(isActive ? activeFill : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(
        btn.text,
        isActive
          ? btn.id === 'hell'
            ? PALETTE.PURE_WHITE
            : PALETTE.VOID_BLACK
          : PALETTE.PURE_WHITE
      );
    }
  }

  private layoutResponsiveElements(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w / 2;
    const cy = h / 2;
    const isTouch = this.isTouchDevice();
    const isShort = h < 460;
    const isNarrow = w < 880;
    const isCompact = w < 1024 || h < 540 || isTouch;

    this.compactMode = isCompact;
    this.narrowMode = isNarrow;
    if (!isNarrow) {
      this.moreMenuOpen = false;
    }

    // 頂欄強制 1:1 自然字形比例（scaleX === scaleY === 1），窄視窗改以 reflow 與精簡標籤適配
    const tier: TopBarTier = w >= 1360 ? 'wide' : w >= 1280 ? 'medium' : 'narrow';
    this.topBarTier = tier;

    const utilLabel = (
      u: (typeof this.topUtilBtns)[number],
      mode: 'wide' | 'medium' | 'narrow' | 'panel'
    ): string | undefined => {
      if (u.id === 'font') {
        return mode === 'narrow'
          ? UI_FONT_LABEL_SHORT[this.fontPreset]
          : UI_FONT_LABEL[this.fontPreset];
      }
      if (u.id === 'sfx' || u.id === 'bgm' || u.id === 'heroTech') return undefined;
      if (mode === 'panel' || mode === 'wide') return u.wideLabel;
      return mode === 'medium' ? u.medLabel : u.narrowLabel;
    };
    const setUtilVisible = (visible: boolean): void => {
      this.topUtilBtns.forEach((u) => {
        u.rect.setVisible(visible);
        u.text.setVisible(visible);
        u.bevel.setVisible(visible);
      });
    };

    // 1. 頂部工業金屬狀態欄（雙排大字寬裕排版：第一排 LCD＋速度，第二排 6 分頁＋功能掣，1920 寬螢幕清晰唔擠迫）
    const useTwoRowTop = w < 2200;
    if (!useTwoRowTop) {
      this.topRow1Height = TOP_BAR_H;
      this.topBarHeight = TOP_BAR_H;
      this.topLcdX = 56;
      this.portraitImg?.setVisible(true).setPosition(28, Math.round(TOP_BAR_H / 2));
      this.titleText?.setPosition(66, Math.round(TOP_BAR_H / 2) - 14);
      this.statusText?.setPosition(66, Math.round(TOP_BAR_H / 2) + 14);

      const tabW = 64;
      const tabGap = 4;
      const utilGap = 4;
      let rx = 0;
      this.topDrawerTabsMeta.forEach((t) => {
        const rect = this.topDrawerBtnRects.get(t.id);
        const txt = this.topDrawerBtnTexts.get(t.id);
        if (rect && txt) {
          this.repositionButton(rect, txt, rx, 8, tabW, 40, t.label);
        }
        rx += tabW + tabGap;
      });

      rx += 6;
      setUtilVisible(true);
      this.topUtilBtns.forEach((u) => {
        const bw = u.wideW;
        this.repositionButton(u.rect, u.text, rx, 8, bw, 40, utilLabel(u, 'wide'));
        rx += bw + utilGap;
      });
      const rightTotalW = Math.max(0, rx - utilGap);
      const rightX = Math.max(280, w - rightTotalW - 8);
      this.topBarRightGroup?.setScale(1, 1).setPosition(rightX, 0);
      this.moreBtnContainer?.setVisible(false);
      this.topUtilGroup?.setVisible(false);
      this.topUtilHitRect?.setVisible(false);

      const speedBtnW = 38;
      const speedGap = 4;
      const skipW = 60;
      const speedTotalW =
        SPEED_BUTTONS.length * speedBtnW + SPEED_BUTTONS.length * speedGap + skipW;
      this.topLcdW = Math.max(120, rightX - 10 - speedTotalW - 18 - 56);
      this.topLedX = 56 + this.topLcdW + 6;

      let sx = this.topLedX + 16;
      SPEED_BUTTONS.forEach((sp) => {
        const rect = this.speedRects.get(sp.mode);
        const txt = this.speedTexts.get(sp.mode);
        if (rect && txt) {
          this.repositionButton(rect, txt, sx, 8, speedBtnW, 40);
        }
        sx += speedBtnW + speedGap;
      });
      if (this.skipDayRect && this.skipDayText) {
        this.repositionButton(this.skipDayRect, this.skipDayText, sx, 8, skipW, 40);
      }
      this.topSpeedEndX = sx + skipW;
    } else {
      const row1H = isShort ? 54 : isTouch ? 64 : TOP_BAR_H;
      const row2H = isShort ? 44 : isTouch ? 52 : 50;
      const topBtnH = isShort ? 38 : isTouch ? 44 : 40;
      this.topRow1Height = row1H;
      this.topBarHeight = row1H + row2H;

      const showPortrait = w >= 460;
      this.portraitImg?.setVisible(showPortrait);
      if (showPortrait && this.portraitImg) {
        this.portraitImg.setPosition(28, Math.round(row1H / 2));
      }

      const speedBtnW = w < 480 ? 34 : 38;
      const speedGap = 4;
      const skipW = w < 480 ? 52 : 60;
      const speedTotalW =
        SPEED_BUTTONS.length * speedBtnW + SPEED_BUTTONS.length * speedGap + skipW;
      const speedX = w - speedTotalW - 8;
      const speedY = Math.round((row1H - topBtnH) / 2);
      let sx = speedX;
      SPEED_BUTTONS.forEach((sp) => {
        const rect = this.speedRects.get(sp.mode);
        const txt = this.speedTexts.get(sp.mode);
        if (rect && txt) {
          this.repositionButton(rect, txt, sx, speedY, speedBtnW, topBtnH);
        }
        sx += speedBtnW + speedGap;
      });
      if (this.skipDayRect && this.skipDayText) {
        this.repositionButton(this.skipDayRect, this.skipDayText, sx, speedY, skipW, topBtnH);
      }
      this.topSpeedEndX = w - 8;

      const showLeds = w >= 560;
      this.topLedX = showLeds ? speedX - 18 : -1;
      this.topLcdX = showPortrait ? 56 : 6;
      this.topLcdW = Math.max(
        80,
        (showLeds ? this.topLedX - 6 : speedX - 8) - this.topLcdX
      );
      this.titleText?.setPosition(this.topLcdX + 12, Math.round(row1H / 2) - 14);
      this.statusText?.setPosition(this.topLcdX + 12, Math.round(row1H / 2) + 14);

      this.topBarRightGroup?.setScale(1, 1).setPosition(0, 0);
      const row2Y = row1H + Math.round((row2H - topBtnH) / 2);

      if (isNarrow) {
        const moreW = 64;
        const gap = 4;
        const tabW = Math.max(
          42,
          Math.min(72, Math.floor((w - 16 - moreW - gap * 6) / 6))
        );
        const totalW = tabW * 6 + gap * 6 + moreW;
        const startX = Math.max(8, Math.round((w - totalW) / 2));
        this.topDrawerTabsMeta.forEach((t, idx) => {
          const rect = this.topDrawerBtnRects.get(t.id);
          const txt = this.topDrawerBtnTexts.get(t.id);
          if (rect && txt) {
            this.repositionButton(
              rect,
              txt,
              startX + idx * (tabW + gap),
              row2Y,
              tabW,
              topBtnH,
              tabW < 52 ? t.shortLabel : t.label
            );
          }
        });
        this.moreBtnContainer?.setVisible(true).setPosition(startX + 6 * (tabW + gap), row2Y);
        this.moreBtnRect?.setSize(moreW, topBtnH);
        if (this.moreBtnRect?.input?.hitArea instanceof Phaser.Geom.Rectangle) {
          this.moreBtnRect.input.hitArea.setSize(moreW, topBtnH);
        }
        this.moreBtnText?.setPosition(moreW / 2, topBtnH / 2);
        this.moreBtnRect?.setFillStyle(
          this.moreMenuOpen ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.DEEP_NAVY,
          1
        );
        if (this.moreBtnText) {
          this.setCrispTextColor(
            this.moreBtnText,
            this.moreMenuOpen ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
          );
        }

        if (this.moreMenuOpen) {
          const cols = 4;
          const panelGap = 6;
          const pad = 8;
          const panelW = Math.min(w - 12, 440);
          const btnW = Math.floor((panelW - pad * 2 - panelGap * (cols - 1)) / cols);
          const btnH = 44;
          const panelRows = Math.ceil(this.topUtilBtns.length / cols);
          const panelH = pad * 2 + btnH * panelRows + panelGap * (panelRows - 1);
          const panelX = Math.round((w - panelW) / 2);
          const panelY = this.topBarHeight + 4;

          this.topUtilGroup?.setVisible(true).setScale(1, 1).setPosition(panelX, panelY);
          this.topUtilHitRect?.setVisible(true).setSize(panelW, panelH);
          if (this.topUtilHitRect?.input?.hitArea instanceof Phaser.Geom.Rectangle) {
            this.topUtilHitRect.input.hitArea.setSize(panelW, panelH);
          }
          this.topUtilBg?.clear();
          if (this.topUtilBg) {
            this.drawMetalPanel(this.topUtilBg, 0, 0, panelW, panelH, {
              baseColor: PALETTE_HEX.DEEP_NAVY,
              alpha: 0.97,
              rivets: true,
              accentBorder: PALETTE_HEX.CYBER_CYAN,
            });
          }
          setUtilVisible(true);
          this.topUtilBtns.forEach((u, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            this.repositionButton(
              u.rect,
              u.text,
              panelX + pad + col * (btnW + panelGap),
              panelY + pad + row * (btnH + panelGap),
              btnW,
              btnH,
              utilLabel(u, 'panel')
            );
          });
        } else {
          setUtilVisible(false);
          this.topUtilGroup?.setVisible(false);
          this.topUtilHitRect?.setVisible(false);
        }
      } else {
        this.moreBtnContainer?.setVisible(false);
        this.topUtilGroup?.setVisible(false);
        this.topUtilHitRect?.setVisible(false);
        setUtilVisible(true);

        const isWideRow2 = w >= 1420;
        const tabW = isWideRow2 ? 66 : 54;
        const gap = isWideRow2 ? 4 : 3;
        const utilTotalW = this.topUtilBtns.reduce(
          (sum, u) => sum + (isWideRow2 ? u.wideW : u.medW) + gap,
          0
        );
        const totalW = tabW * 6 + gap * 5 + 12 + utilTotalW - gap;
        let rx = Math.max(8, Math.round((w - totalW) / 2));
        this.topDrawerTabsMeta.forEach((t) => {
          const rect = this.topDrawerBtnRects.get(t.id);
          const txt = this.topDrawerBtnTexts.get(t.id);
          if (rect && txt) {
            this.repositionButton(rect, txt, rx, row2Y, tabW, 40, t.label);
          }
          rx += tabW + gap;
        });
        rx += 12 - gap;
        this.topUtilBtns.forEach((u) => {
          const bw = isWideRow2 ? u.wideW : u.medW;
          this.repositionButton(
            u.rect,
            u.text,
            rx,
            row2Y,
            bw,
            40,
            utilLabel(u, isWideRow2 ? 'wide' : 'medium')
          );
          rx += bw + gap;
        });
      }
    }

    if (this.topBarBg) {
      this.topBarBg.setSize(w, this.topBarHeight);
      if (this.topBarBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
        this.topBarBg.input.hitArea.setSize(w, this.topBarHeight);
      }
    }
    if (this.topBarLeftGroup) {
      this.topBarLeftGroup.setScale(1, 1);
      this.topBarLeftGroup.setPosition(0, 0);
    }
    this.redrawTopBarChrome(w);
    this.updateTopLeds(
      this.lastTopLedColors[0],
      this.lastTopLedColors[1],
      this.lastTopLedColors[2]
    );
    this.updateTopLcdTexts();

    // 2. 底部工具列＋訊息欄（桌機單排；觸控／小螢幕加大按鈕，小螢幕 2×4 拇指網格）
    const useTouchDock = w < 1024 || (isTouch && w < 1480);
    const useTwoRowTools = w < 640;
    if (!useTouchDock) {
      this.bottomDockHeight = BOTTOM_DOCK_H;
      this.bottomLogWellY = 6;
      this.bottomLogWellH = BOTTOM_DOCK_H - 12;
      const compactBottom = w < 1160;
      const toolGap = compactBottom ? 4 : 6;
      let tx = 12;
      BASE_TOOLS.forEach((btn) => {
        const rect = this.toolRects.get(btn.tool);
        const txt = this.toolTexts.get(btn.tool);
        const bw = compactBottom ? 56 : btn.label.length <= 4 ? 76 : 96;
        if (rect && txt) {
          this.repositionButton(
            rect,
            txt,
            tx,
            6,
            bw,
            42,
            compactBottom ? btn.shortLabel : btn.label
          );
        }
        tx += bw + toolGap;
      });
      this.bottomLogWellX = tx + 4;
      this.bottomLogWellW = Math.max(0, w - this.bottomLogWellX - 10);
      this.logText?.setPosition(
        this.bottomLogWellX + 24,
        this.bottomLogWellY + this.bottomLogWellH / 2
      );
      this.tileInfoText
        ?.setVisible(true)
        .setPosition(w - 20, this.bottomLogWellY + this.bottomLogWellH / 2);
    } else if (useTwoRowTools) {
      const logH = 22;
      const btnH = isShort ? 40 : isTouch ? 46 : 42;
      const gap = 5;
      const padX = 6;
      this.bottomDockHeight = 4 + logH + 5 + btnH * 2 + gap + 6;
      this.bottomLogWellX = padX;
      this.bottomLogWellY = 4;
      this.bottomLogWellW = Math.max(0, w - padX * 2);
      this.bottomLogWellH = logH;

      const cols = 4;
      const btnW = Math.floor((w - padX * 2 - gap * (cols - 1)) / cols);
      const gridY = 4 + logH + 5;
      BASE_TOOLS.forEach((btn, idx) => {
        const rect = this.toolRects.get(btn.tool);
        const txt = this.toolTexts.get(btn.tool);
        if (!rect || !txt) return;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        this.repositionButton(
          rect,
          txt,
          padX + col * (btnW + gap),
          gridY + row * (btnH + gap),
          btnW,
          btnH,
          btn.touchLabel
        );
      });
      this.logText?.setPosition(this.bottomLogWellX + 24, this.bottomLogWellY + logH / 2);
      this.tileInfoText?.setVisible(false);
    } else {
      const logH = isShort ? 20 : 22;
      const btnH = isShort ? 40 : isTouch ? 46 : 44;
      const gap = 6;
      const padX = 8;
      this.bottomDockHeight = 4 + logH + 5 + btnH + 6;
      this.bottomLogWellX = padX;
      this.bottomLogWellY = 4;
      this.bottomLogWellW = Math.max(0, w - padX * 2);
      this.bottomLogWellH = logH;

      const count = BASE_TOOLS.length;
      const btnW = Math.floor((w - padX * 2 - gap * (count - 1)) / count);
      const rowY = 4 + logH + 5;
      BASE_TOOLS.forEach((btn, idx) => {
        const rect = this.toolRects.get(btn.tool);
        const txt = this.toolTexts.get(btn.tool);
        if (!rect || !txt) return;
        this.repositionButton(
          rect,
          txt,
          padX + idx * (btnW + gap),
          rowY,
          btnW,
          btnH,
          isTouch ? btn.touchLabel : btn.label
        );
      });
      this.logText?.setPosition(this.bottomLogWellX + 24, this.bottomLogWellY + logH / 2);
      this.tileInfoText
        ?.setVisible(w >= 760)
        .setPosition(w - 14, this.bottomLogWellY + logH / 2);
    }
    if (this.combatComboBar) {
      const comboScale = Math.min(UI_OVERLAY_SCALE[this.fontPreset], Math.max(0.76, (w - 24) / 880));
      this.combatComboBar.setScale(comboScale);
      this.combatComboBar.setPosition(12, this.topBarHeight + 8);
    }
    if (this.comboCutinOverlay) {
      const cutinScale = Math.min(UI_OVERLAY_SCALE[this.fontPreset], Math.max(0.72, (w - 24) / 640));
      this.comboCutinOverlay.setScale(cutinScale);
      this.comboCutinOverlay.setPosition(cx, Math.max(160, Math.round(h * 0.27)));
    }

    if (this.bottomDockBg && this.bottomToolGroup) {
      const dockY = h - this.bottomDockHeight;
      this.bottomDockBg.setPosition(0, dockY);
      this.bottomDockBg.setSize(w, this.bottomDockHeight);
      if (this.bottomDockBg.input?.hitArea instanceof Phaser.Geom.Rectangle) {
        this.bottomDockBg.input.hitArea.setSize(w, this.bottomDockHeight);
      }
      this.bottomToolGroup.setScale(1, 1);
      this.bottomToolGroup.setPosition(0, dockY);
      this.redrawBottomDockChrome(w, h);
      this.updateBottomLed(this.lastBottomLedColor);
      this.fitBottomLogText();
      this.weatherNewsOverlay?.layout(w, h, this.bottomDockHeight);
    }

    // 3. 右側抽屜面板：依可用寬高縮放（440×780 大字可捲動抽屜，小螢幕置中）
    if (this.rightPanel) {
      const availH = Math.max(200, h - this.topBarHeight - this.bottomDockHeight - 12);
      const availW = Math.max(180, w - 12);
      const drawerScale = Math.min(
        UI_PANEL_SCALE[this.fontPreset],
        availH / DRAWER_H,
        availW / DRAWER_W
      );
      this.rightPanel.setScale(drawerScale, drawerScale);
      const panelX =
        w < 480
          ? Math.max(6, Math.round((w - DRAWER_W * drawerScale) / 2))
          : Math.max(6, w - Math.round(DRAWER_W * drawerScale) - 10);
      this.rightPanel.setPosition(panelX, this.topBarHeight + 6);
      this.updateDrawerMask();
      this.applyActiveDrawerScroll();
    }
    if (this.onboardingPanel) {
      const obScale = Math.min(UI_PANEL_SCALE[this.fontPreset], (w - 20) / 330);
      this.onboardingPanel.setScale(obScale, obScale);
      this.onboardingPanel.setPosition(10, this.topBarHeight + 66);
    }
    if (this.invasionAlarmBanner) {
      const alarmScale = Math.min(UI_OVERLAY_SCALE[this.fontPreset], Math.max(0.58, (w - 24) / 780));
      this.invasionAlarmBanner.setScale(alarmScale, alarmScale);
      this.invasionAlarmBanner.setPosition(cx, this.topBarHeight + Math.round(38 * alarmScale) + 6);
    }
    if (this.portraitDialogueOverlay) {
      this.portraitDialogueOverlay.resize(w, h, this.bottomDockHeight, UI_OVERLAY_SCALE[this.fontPreset]);
    }
    this.syncDialogueDrawerAvoidance();
    const overlayTargetScale = UI_OVERLAY_SCALE[this.fontPreset];
    if (this.tutorialOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 760, (h - 28) / 520);
      this.tutorialOverlay.setScale(s, s);
      this.tutorialOverlay.setPosition(cx, cy);
    }
    if (this.codexOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 980, (h - 28) / 680);
      this.codexOverlay.setScale(s, s);
      this.codexOverlay.setPosition(cx, cy);
    }
    if (this.settingsOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 720, (h - 28) / 680);
      this.settingsOverlay.setScale(s, s);
      this.settingsOverlay.setPosition(cx, cy);
    }
    if (this.heroTechTreeOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 1200, (h - 28) / 720);
      this.heroTechTreeOverlay.setScale(s, s);
      this.heroTechTreeOverlay.setPosition(cx, cy);
      this.updateHeroTechTreeMask();
    }
    if (this.saveOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 820, (h - 28) / 580);
      this.saveOverlay.setScale(s, s);
      this.saveOverlay.setPosition(cx, cy);
    }
    if (this.bankruptOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 620, (h - 28) / 332);
      this.bankruptOverlay.setScale(s, s);
      this.bankruptOverlay.setPosition(cx, cy);
    }
    if (this.clearOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 640, (h - 28) / 336);
      this.clearOverlay.setScale(s, s);
      this.clearOverlay.setPosition(cx, cy);
    }
    if (this.eventOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 680, (h - 28) / 440);
      this.eventOverlay.setScale(s, s);
      this.eventOverlay.setPosition(cx, cy);
    }
    if (this.suddenEventOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 660, (h - 28) / 420);
      this.suddenEventOverlay.setScale(s, s);
      this.suddenEventOverlay.setPosition(cx, cy);
    }
    if (this.spyOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 760, (h - 28) / 560);
      this.spyOverlay.setScale(s, s);
      this.spyOverlay.setPosition(cx, cy);
    }
    if (this.deployOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 840, (h - 28) / 640);
      this.deployOverlay.setScale(s, s);
      this.deployOverlay.setPosition(cx, cy);
    }
    if (this.customHeroOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 780, (h - 28) / 580);
      this.customHeroOverlay.setScale(s, s);
      this.customHeroOverlay.setPosition(cx, cy);
      this.positionCustomHeroInput();
    }
    if (this.replayOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 760, (h - 28) / 560);
      this.replayOverlay.setScale(s, s);
      this.replayOverlay.setPosition(cx, cy);
      this.positionReplaySeedInput();
    }
    if (this.achievementsOverlay) {
      const s = Math.min(overlayTargetScale, (w - 28) / 880, (h - 28) / 650);
      this.achievementsOverlay.setScale(s, s);
      this.achievementsOverlay.setPosition(cx, cy);
    }
    if (this.chapterTransitionOverlay) {
      this.chapterTransitionOverlay.resize(w, h);
    }
    if (this.bossIntroOverlay) {
      this.bossIntroOverlay.resize(w, h);
    }
    if (this.waveWarningContainer) {
      const s = Math.min(1, Math.max(0.7, (w - 24) / 720));
      this.waveWarningContainer.setScale(s, s);
      this.waveWarningContainer.setPosition(cx, this.topBarHeight + 96);
    }
    if (this.stingerContainer) {
      const stingerLayout = this.getStingerLayout(w, h);
      this.stingerFlash?.setSize(w + 80, h + 80);
      this.stingerFlash?.setPosition(0, cy - stingerLayout.y);
      this.stingerContainer.setPosition(cx, stingerLayout.y);
      this.stingerBanner?.setScale(stingerLayout.scale, stingerLayout.scale);
    }
    if (this.achievementToast) {
      const toastScale = Math.min(UI_OVERLAY_SCALE[this.fontPreset], (w - 20) / 460);
      this.achievementToast.setScale(toastScale, toastScale);
      this.achievementToast.setPosition(cx, this.topBarHeight + 92);
    }
    if (this.landscapePromptOverlay) {
      const shouldShowPortraitPrompt =
        isTouch && h > w && w < 720 && !this.portraitPromptDismissed;
      this.landscapePromptOverlay.setVisible(shouldShowPortraitPrompt);
      if (shouldShowPortraitPrompt) {
        const s = Math.min(1, (w - 24) / 360, (h - 24) / 260);
        this.landscapePromptOverlay.setScale(s, s);
        this.landscapePromptOverlay.setPosition(cx, cy);
      }
    }
    this.registry.set('uiTopBarH', this.topBarHeight);
    this.registry.set('uiBottomDockH', this.bottomDockHeight);
    if (this.photoModeBar) {
      this.photoModeBar.setPosition(cx, h - 38);
    }
    if (this.photoTooltip) {
      this.photoTooltip.setPosition(
        Math.min(w - 165, Math.max(165, w - 320)),
        this.topBarHeight + 4
      );
    }
    if (this.letterboxTop && this.letterboxBottom && this.specialBanner) {
      const barH = Math.min(64, Math.max(46, Math.round(h * 0.085)));
      this.letterboxTop.setSize(w, barH);
      this.letterboxBottom.setSize(w, barH);
      if (this.specialActive) {
        this.letterboxTop.setPosition(0, 0);
        this.letterboxBottom.setPosition(0, h - barH);
        this.specialBanner.setPosition(cx, barH + 36);
      } else {
        this.letterboxTop.setPosition(0, -barH);
        this.letterboxBottom.setPosition(0, h);
      }
    }
  }

  private renderCounterattackReadinessUI(state: HudStatePayload): void {
    const cr = state.counterattackReadiness;
    if (!cr || !this.readinessHeaderText || !this.readinessBarGfx) return;

    const isEndless = state.replay?.gameMode === 'endless';
    this.raidBtnReady = cr.raid.ready && !state.bankrupt;
    this.assaultBtnReady = cr.assault.ready && !state.bankrupt && !isEndless;

    // 突襲敵基按鈕啟用／停用狀態
    if (this.raidBtnReady) {
      this.raidBtnRect.setFillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      this.raidBtnRect.setAlpha(1);
      if (!this.raidBtnRect.input || !this.raidBtnRect.input.enabled) {
        this.raidBtnRect.setInteractive({ useHandCursor: true });
      }
      this.setCrispText(this.raidBtnText, '⚔ 突襲敵基（毀設施）');
      this.setCrispTextColor(this.raidBtnText, PALETTE.PURE_WHITE);
    } else {
      this.raidBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.72);
      this.raidBtnRect.setAlpha(0.75);
      if (this.raidBtnRect.input && this.raidBtnRect.input.enabled) {
        this.raidBtnRect.disableInteractive();
      }
      this.setCrispText(this.raidBtnText, `🔒 突襲敵基 (${cr.raid.readinessPct}%)`);
      this.setCrispTextColor(this.raidBtnText, PALETTE.SILVER_MIST);
    }

    // 總攻斬首按鈕啟用／停用狀態
    if (isEndless) {
      this.assaultBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.72);
      this.assaultBtnRect.setAlpha(0.7);
      if (this.assaultBtnRect.input && this.assaultBtnRect.input.enabled) {
        this.assaultBtnRect.disableInteractive();
      }
      this.setCrispText(this.assaultBtnText, '♾ 無盡模式無斬首');
      this.setCrispTextColor(this.assaultBtnText, PALETTE.SILVER_MIST);
    } else if (this.assaultBtnReady) {
      this.assaultBtnRect.setFillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      this.assaultBtnRect.setAlpha(1);
      if (!this.assaultBtnRect.input || !this.assaultBtnRect.input.enabled) {
        this.assaultBtnRect.setInteractive({ useHandCursor: true });
      }
      this.setCrispText(this.assaultBtnText, '[L] 總攻斬首（過關）');
      this.setCrispTextColor(this.assaultBtnText, PALETTE.PURE_WHITE);
    } else {
      this.assaultBtnRect.setFillStyle(PALETTE_HEX.ROCK_DARK, 0.72);
      this.assaultBtnRect.setAlpha(0.75);
      if (this.assaultBtnRect.input && this.assaultBtnRect.input.enabled) {
        this.assaultBtnRect.disableInteractive();
      }
      this.setCrispText(this.assaultBtnText, `🔒 總攻斬首 (${cr.assault.readinessPct}%)`);
      this.setCrispTextColor(this.assaultBtnText, PALETTE.SILVER_MIST);
    }

    // 模式切換標籤高亮
    const viewAssault = this.readinessViewMode === 'assault';
    this.readinessModeRaidBtn.setFillStyle(
      viewAssault ? PALETTE_HEX.SLATE_BLUE : PALETTE_HEX.GOLD_BRIGHT,
      1
    );
    this.setCrispTextColor(
      this.readinessModeRaidTxt,
      viewAssault ? PALETTE.SILVER_MIST : PALETTE.VOID_BLACK
    );
    this.readinessModeAssaultBtn.setFillStyle(
      viewAssault ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE,
      1
    );
    this.setCrispTextColor(
      this.readinessModeAssaultTxt,
      viewAssault ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST
    );

    const report = viewAssault ? cr.assault : cr.raid;
    const headerColor = report.ready
      ? PALETTE.EMERALD_GREEN
      : report.readinessPct >= 60
        ? PALETTE.GOLD_BRIGHT
        : PALETTE.AMBER_ORANGE;
    this.setCrispText(
      this.readinessHeaderText,
      `${report.modeLabel}就緒：${report.readinessPct}%（${report.metCount}/${report.totalCount}）`
    );
    this.setCrispTextColor(this.readinessHeaderText, headerColor);

    // 繪製純程式向量就緒度進度條（16 色色板）
    const barX = 20;
    const barY = 588;
    const barW = 396;
    const barH = 12;
    const fillW = Math.round((barW * Phaser.Math.Clamp(report.readinessPct, 0, 100)) / 100);
    const fillColor = report.ready
      ? PALETTE_HEX.EMERALD_GREEN
      : report.readinessPct >= 60
        ? PALETTE_HEX.GOLD_BRIGHT
        : report.readinessPct >= 30
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.CRIMSON_RED;

    this.readinessBarGfx.clear();
    this.readinessBarGfx.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    this.readinessBarGfx.fillRect(barX, barY, barW, barH);
    if (fillW > 0) {
      this.readinessBarGfx.fillStyle(fillColor, 1);
      this.readinessBarGfx.fillRect(barX + 1, barY + 1, Math.max(2, fillW - 2), barH - 2);
    }
    this.readinessBarGfx.lineStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
    this.readinessBarGfx.strokeRect(barX, barY, barW, barH);
    for (let i = 1; i <= 3; i += 1) {
      const tickX = barX + Math.round((barW * i) / 4);
      this.readinessBarGfx.lineBetween(tickX, barY + 1, tickX, barY + barH - 1);
    }

    // 逐項達標／未達標清單
    const lines = report.items.map((it) => {
      const icon = it.met ? '✅' : '❌';
      return it.met
        ? `${icon} ${it.label}：${it.currentText}（達標）`
        : `${icon} ${it.label}：${it.currentText}／需${it.requiredText}（${it.shortfallText}）`;
    });
    this.setCrispText(this.readinessChecklistText, lines.join('\n'));

    // 補強建議（缺邊樣、點樣補：休整／維修／補給／等收入）
    if (report.ready) {
      this.setCrispText(
        this.readinessHintText,
        `✅ ${report.modeLabel}四項全達標！可隨時點擊下方按鈕出擊反攻。`
      );
      this.setCrispTextColor(this.readinessHintText, PALETTE.EMERALD_GREEN);
    } else {
      this.setCrispText(
        this.readinessHintText,
        `💡 補強建議：${report.primaryRecoveryHint}`
      );
      this.setCrispTextColor(this.readinessHintText, PALETTE.GOLD_BRIGHT);
    }
  }

  private renderDrawerState(state: HudStatePayload): void {
    this.renderManageTechTreeUI(state);
    this.renderEquipmentUI(state);
    this.renderManageUI(state);
    // 地上／研究／格納庫／戰略摘要由 renderState（HEAD 版，含商品經濟／科技樹／士氣／難度）統一更新；
    // 此處只處理 combo 專屬：配對技／合體狀態列與抽屜內巨機換裝控制。
    const ps = state.personnel;
    const ch = state.comboHud;
    const readyPairCount = ch ? ch.pairCombos.filter((p) => p.ready).length : 0;
    const onFieldPairs = ch ? ch.pairCombos.filter((p) => p.onField) : [];
    const sentaiTag = ch
      ? ch.sentai.fusing
        ? '五機對接中!'
        : ch.sentai.active
          ? `五機合體中(${ch.sentai.remainingSec}s)`
          : ch.sentai.ready
            ? '五機載具合體[C]!'
            : `載具${ch.sentai.membersAlive}/5`
      : '';
    this.setTextIfChanged(
      this.comboTransformText,
      `組合技：${ps.activeComboName ?? '無'}｜${sentaiTag}\n` +
        `配對技[Y]：${readyPairCount > 0 ? `${readyPairCount}組就緒!` : onFieldPairs.length > 0 ? `${onFieldPairs[0]!.name} ${onFieldPairs[0]!.energyPct}%` : '待出擊'}｜變身／再改造：已進化 ${ps.transformedCount}（可進化 ${ps.canTransformCount}）`
    );

    if (ch) {
      for (let i = 0; i < GIANT_MECH_LOADOUTS.length; i += 1) {
        const lo = GIANT_MECH_LOADOUTS[i]!;
        const isSelected = ch.mechLoadout.activeId === lo.id;
        const dr = this.drawerLoadoutRects.get(lo.id);
        const dt = this.drawerLoadoutTexts.get(lo.id);
        if (dr && dt) {
          dr.setFillStyle(isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
          dt.setColor(isSelected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
        }
      }
      if (this.drawerLoadoutStatusText) {
        const curDef =
          GIANT_MECH_LOADOUTS.find((l) => l.id === ch.mechLoadout.activeId) ??
          GIANT_MECH_LOADOUTS[0]!;
        const cdNote =
          ch.mechLoadout.switchCooldownSec > 0
            ? `｜冷卻 ${ch.mechLoadout.switchCooldownSec}s`
            : '';
        const giantMod = getEquippedItem(state.equipment, 'giant');
        const modNote = giantMod ? `｜模組：${giantMod.icon}${giantMod.shortName}` : '';
        this.setTextIfChanged(
          this.drawerLoadoutStatusText,
          `目前形態：${curDef.name}${cdNote}${modNote}\n${curDef.description}`
        );
      }
    }

    this.evilOpsGroup.setVisible(state.faction === 'evil');
    if (this.activeTab === 'strategy') {
      this.applyActiveDrawerScroll();
    }
    if (this.activeTab === 'build' && this.buildSubTab === 'defense' && state.defenseSummary) {
      this.renderDefenseTabUI(state.defenseSummary);
    }
  }

  private renderState(state: HudStatePayload): void {
    this.lastHudState = state;
    this.lastHudPayload = state;
    const totalHours = Math.floor(state.gameHours);
    const day = Math.floor(totalHours / 24) + 1;
    this.lastHudState = state;

    const clearedMissionId = state.missionClearScore ? state.missionClearScore.missionId : null;
    if (!this.autosaveInitialized || this.suppressNextAutosave) {
      this.autosaveInitialized = true;
      this.suppressNextAutosave = false;
      this.lastAutosaveMissionId = state.missionId;
      this.lastAutosaveDay = day;
      this.lastAutosaveWaves = state.wavesCleared;
      this.lastAutosaveClearMissionId = clearedMissionId;
      this.lastAutosaveGameHours = state.gameHours;
    } else if (this.autosaveEnabled && !this.autosavePending && !state.bankrupt) {
      const dayAdvanced = state.missionId === this.lastAutosaveMissionId && day > this.lastAutosaveDay;
      const waveAdvanced = state.wavesCleared > this.lastAutosaveWaves;
      const missionChanged = state.missionId !== this.lastAutosaveMissionId;
      const newlyCleared =
        clearedMissionId !== null && clearedMissionId !== this.lastAutosaveClearMissionId;

      if (dayAdvanced || waveAdvanced || missionChanged || newlyCleared) {
        this.lastAutosaveMissionId = state.missionId;
        this.lastAutosaveDay = day;
        this.lastAutosaveWaves = state.wavesCleared;
        this.lastAutosaveClearMissionId = clearedMissionId;
        this.lastAutosaveGameHours = state.gameHours;
        const snapshotState = state;
        this.time.delayedCall(0, () => {
          if (!this.scene.isActive()) return;
          this.triggerAutosave(snapshotState);
        });
      }
    }

    const factionChanged = this.currentFaction !== state.faction;
    this.currentFaction = state.faction;
    this.portraitDialogueOverlay?.setFaction(state.faction);
    if (!this.portraitInitialized || factionChanged) {
      this.portraitInitialized = true;
      this.applyOperatorPortrait(this.portraitImg, state.faction, 38, 40);
      if (this.enemyIntelPortrait) {
        this.applyOperatorPortrait(
          this.enemyIntelPortrait,
          state.faction === 'evil' ? 'justice' : 'evil',
          48,
          50
        );
      }
      if (factionChanged) {
        this.redrawTopBarChrome(this.scale.width);
      }
    }

    // 僅在狀態燈變色時重繪工業控制台 LED（零無謂 Graphics 重繪）
    const powerLed = !state.powerSummary.hasPowerSource
      ? PALETTE_HEX.CRIMSON_RED
      : state.powerSummary.unpoweredRooms > 0
        ? PALETTE_HEX.AMBER_ORANGE
        : PALETTE_HEX.EMERALD_GREEN;
    const econLed =
      state.bankrupt || state.morale.isStrike
        ? PALETTE_HEX.CRIMSON_RED
        : state.foodShortage || state.funds < 300 || state.morale.value < 55
          ? PALETTE_HEX.AMBER_ORANGE
          : PALETTE_HEX.EMERALD_GREEN;
    const speedLed =
      state.speedMode === 'PAUSED'
        ? PALETTE_HEX.AMBER_ORANGE
        : state.speedMode === 'FAST'
          ? PALETTE_HEX.GOLD_BRIGHT
          : PALETTE_HEX.CYBER_CYAN;
    if (
      powerLed !== this.lastPowerLed ||
      econLed !== this.lastEconLed ||
      speedLed !== this.lastSpeedLed
    ) {
      this.lastPowerLed = powerLed;
      this.lastEconLed = econLed;
      this.lastSpeedLed = speedLed;
      this.updateTopLeds(powerLed, econLed, speedLed);
    }

    const logIsWarn = /⚠|破產|不足|停電|受創|失敗|全毀/.test(state.lastMessage);
    const bottomLed = logIsWarn ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN;
    if (bottomLed !== this.lastBottomLed) {
      this.lastBottomLed = bottomLed;
      this.updateBottomLed(bottomLed);
    }

    const difficultyId: DifficultyId = state.difficulty ?? this.currentDifficulty;
    this.syncDifficultyButtons(difficultyId);
    const diffCfg = getDifficultyConfig(difficultyId);
    if (state.pendingEventActive === false && this.eventOverlay?.visible) {
      this.activeEventPrompt = null;
      this.eventPromptQueue = [];
      this.eventOverlay.setVisible(false);
    }

    this.updateTopLcdTexts();
    this.setCrispText(this.cashflowText, '');
    if (state.weatherCitizenNews) {
      this.weatherNewsOverlay?.render(state.weatherCitizenNews);
    }

    if (this.lastSpeedMode !== state.speedMode) {
      this.lastSpeedMode = state.speedMode;
      for (let i = 0; i < SPEED_BUTTONS.length; i += 1) {
        const mode = SPEED_BUTTONS[i]!.mode;
        const rect = this.speedRects.get(mode);
        const txt = this.speedTexts.get(mode);
        if (!rect || !txt) continue;
        const active = state.speedMode === mode;
        rect.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
        this.setCrispTextColor(txt, active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      }
    }

    if (this.lastActiveTool !== state.tool) {
      this.lastActiveTool = state.tool;
      for (let i = 0; i < ALL_TOOLS.length; i += 1) {
        const tool = ALL_TOOLS[i]!.tool;
        const rect = this.toolRects.get(tool);
        const txt = this.toolTexts.get(tool);
        if (!rect || !txt) continue;
        const isActive = state.tool === tool;
        rect.setFillStyle(isActive ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.SLATE_BLUE, 1);
        this.setCrispTextColor(txt, isActive ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
      }
    }


    const surfHint =
      state.surfaceCount === 0 && state.farmCount === 0
        ? '（點下方設施→地面揀位建造）'
        : '';
    this.setCrispText(
      this.surfaceSummaryText,
      `地上偽裝：${state.surfaceCount}/${state.maxSurface}（農田 ${state.farmCount}）${surfHint}｜日收益 +${state.dailySurfaceIncome} 萬\n` +
        `商品庫存：${state.goodsEconomy.goodsStock}/${state.goodsEconomy.goodsCapacity}｜需求 ${state.goodsEconomy.demandPct}%｜砲台 ${state.turretCount}/${state.maxTurrets}`
    );

    const rq = state.researchQueue[0];
    const pq = state.productionQueue[0];
    this.setCrispText(
      this.researchSummaryText,
      `研究點：${state.techTree.researchPoints} RP (+${state.techTree.rpPerHour}/h)｜博士研究力：${state.personnel.doctorCapacity} 單位（Lv99 需 8 博士）｜士氣效率 ${Math.round(state.morale.efficiencyMult * 100)}%\n` +
        `輔助動力室：${state.auxPowerCount} 間（研-${state.auxPowerCount * 4}h／產-${state.auxPowerCount * 2}h）\n` +
        `研究隊列：${rq ? `${rq.name} ${rq.remainingHours.toFixed(1)}h${rq.paused ? '[停電]' : ''}` : '空閒'}（專項 ${state.researchCompletedCount}／科技樹 ${state.techTree.unlockedIds.length}/12）\n` +
        `生產隊列：${pq ? `${pq.name} ${pq.remainingHours.toFixed(1)}h${pq.paused ? '[停電]' : ''}` : '空閒'}`
    );

    this.setCrispText(
      this.giantsSummaryText,
      `格納庫：${state.hangarCount} 座｜巨大兵器存活：${state.giantAliveCount} 架\n` +
        `編入出擊：${state.giantDeployedCount}/${state.maxDeployedGiants} 架（自動參戰）`
    );

    const ps = state.personnel;
    const es = state.enemySummary;
    const repModeTag =
      state.replay?.gameMode === 'daily'
        ? `每日挑戰（${state.replay.dailyChallenge.dateKey}）`
        : state.replay?.gameMode === 'endless'
          ? `無盡模式（分數 ${state.replay.endlessScore.toLocaleString()}）`
          : state.missionTitle;
    const repSeedStr = state.replay?.mapSeedCode ? `｜種子：${state.replay.mapSeedCode}` : '';
    const chapterBossProfile = getChapterBossProfile(state.missionId);
    const bossWeakStr = formatBossWeaknesses(chapterBossProfile.weaknesses);
    this.setCrispText(
      this.strategySummaryText,
      `戰線：${repModeTag}（${diffCfg.label}${repSeedStr}）\n` +
        `司令：${es.commanderName} (Lv${es.commanderLevel})｜弱點：${bossWeakStr}\n` +
        `中Boss：${es.activeMidBossLabel} (${es.defeatedMidBosses}/${es.totalMidBosses})\n` +
        `人員：${ps.totalActive}｜小隊：${ps.heroesInSquad}/8｜最高反逆：${ps.maxRebellion}%`
    );

    this.setCrispText(
      this.comboTransformText,
      `組合技：${ps.activeComboName ?? '無'}\n` +
        `變身／再改造：已進化 ${ps.transformedCount}（可進化 ${ps.canTransformCount}）`
    );

    this.renderCounterattackReadinessUI(state);
    this.renderSpyUI(state.spy);
    this.evilOpsGroup.setVisible(state.faction === 'evil');

    if (this.drawerOpen) {
      this.renderDrawerState(state);
    }

    const ch = state.comboHud;
    this.portraitDialogueOverlay?.setBattleMode(Boolean(ch?.inLiveBattle));
    if (ch) {
      // 地面即時戰專屬合體／組合技／換裝控制列
      this.combatComboBar.setVisible(ch.inLiveBattle);
      if (ch.inLiveBattle) {
        for (let i = 0; i < GIANT_MECH_LOADOUTS.length; i += 1) {
          const lo = GIANT_MECH_LOADOUTS[i]!;
          const isSelected = ch.mechLoadout.activeId === lo.id;
          const cr = this.combatLoadoutRects.get(lo.id);
          const ct = this.combatLoadoutTexts.get(lo.id);
          if (cr && ct) {
            cr.setFillStyle(isSelected ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
            ct.setColor(isSelected ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
            this.setTextIfChanged(
              ct,
              ch.mechLoadout.switchCooldownSec > 0 && !isSelected
                ? `${lo.shortLabel}(${ch.mechLoadout.switchCooldownSec})`
                : lo.shortLabel
            );
          }
        }

        const s = ch.sentai;
        if (s.fusing) {
          this.sentaiBtnRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
          this.sentaiBtnText.setColor(PALETTE.VOID_BLACK);
          this.setTextIfChanged(this.sentaiBtnText, '⚙ 五機對接合體中…');
        } else if (s.active) {
          if (s.finisherReady) {
            this.sentaiBtnRect.setFillStyle(PALETTE_HEX.CRIMSON_RED, 1);
            this.sentaiBtnText.setColor(PALETTE.GOLD_BRIGHT);
            this.setTextIfChanged(this.sentaiBtnText, `⚡[C]合體必殺！(${s.remainingSec}s)`);
          } else {
            this.sentaiBtnRect.setFillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
            this.sentaiBtnText.setColor(PALETTE.VOID_BLACK);
            this.setTextIfChanged(
              this.sentaiBtnText,
              `合體中 ${s.remainingSec}s｜必殺${s.finisherCooldownSec}s`
            );
          }
        } else if (s.ready) {
          this.sentaiBtnRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
          this.sentaiBtnText.setColor(PALETTE.VOID_BLACK);
          this.setTextIfChanged(this.sentaiBtnText, '★[C] 五機載具合體！');
        } else if (s.cooldownSec > 0) {
          this.sentaiBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
          this.sentaiBtnText.setColor(PALETTE.SILVER_MIST);
          this.setTextIfChanged(this.sentaiBtnText, `[C] 合體冷卻 ${s.cooldownSec}s`);
        } else {
          this.sentaiBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
          this.sentaiBtnText.setColor(PALETTE.SILVER_MIST);
          this.setTextIfChanged(
            this.sentaiBtnText,
            `[C] 戰隊載具 (${s.membersAlive}/${s.membersRequired})`
          );
        }

        let readyPair: (typeof ch.pairCombos)[number] | undefined;
        let firstFieldPair: (typeof ch.pairCombos)[number] | undefined;
        for (let i = 0; i < ch.pairCombos.length; i += 1) {
          const p = ch.pairCombos[i]!;
          if (p.onField && !firstFieldPair) firstFieldPair = p;
          if (p.ready && !readyPair) readyPair = p;
        }
        const topFieldPair = readyPair ?? firstFieldPair;
        this.activeReadyPairId = readyPair?.id;
        if (readyPair) {
          this.pairComboBtnRect.setFillStyle(PALETTE_HEX.CYBER_CYAN, 1);
          this.pairComboBtnText.setColor(PALETTE.VOID_BLACK);
          this.setTextIfChanged(this.pairComboBtnText, `🔥[Y] ${readyPair.name}！`);
        } else if (topFieldPair) {
          this.pairComboBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
          this.pairComboBtnText.setColor(PALETTE.PURE_WHITE);
          this.setTextIfChanged(
            this.pairComboBtnText,
            topFieldPair.cooldownSec > 0
              ? `[Y] ${topFieldPair.name} 冷卻${topFieldPair.cooldownSec}s`
              : `[Y] ${topFieldPair.name} ${topFieldPair.energyPct}%`
          );
        } else {
          this.pairComboBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
          this.pairComboBtnText.setColor(PALETTE.SILVER_MIST);
          this.setTextIfChanged(this.pairComboBtnText, '[Y] 尚無配對英雄在場');
        }
      }
    }

    // 批28：更新敵人攻防節奏態勢 HUD 徽章
    if (this.enemyStanceBadge && state.enemyStance) {
      const es = state.enemyStance;
      this.enemyStanceBadge.setVisible(!state.photoMode);
      if (es.stance === 'counterattack') {
        this.enemyStanceBg.setStrokeStyle(2, PALETTE_HEX.CRIMSON_RED, 0.95);
        this.enemyStanceText.setColor(PALETTE.GOLD_BRIGHT);
        const cdTxt = es.cooldownSec > 0 ? `冷卻 ${es.cooldownSec}s` : '蓄勢待發';
        this.setTextIfChanged(
          this.enemyStanceText,
          `⚔ 敵態勢：反擊波｜${cdTxt} (壓制${es.playerOffenseScore})`
        );
      } else {
        this.enemyStanceBg.setStrokeStyle(2, PALETTE_HEX.CYBER_CYAN, 0.95);
        this.enemyStanceText.setColor(PALETTE.CYBER_CYAN);
        const cdTxt = es.cooldownSec > 0 ? `增援 ${es.cooldownSec}s` : '增援就緒';
        this.setTextIfChanged(
          this.enemyStanceText,
          `🛡 敵態勢：防守增援｜${cdTxt} (不出反擊波)`
        );
      }
    }

    // 批28：更新在場英雄頭像技能冷卻遮罩／秒數列＋雙英雄連攜按鈕
    if (this.heroSkillStrip) {
      const ch = state.comboHud;
      const heroes = ch?.deployedHeroes ?? [];
      const showStrip = Boolean(ch?.inLiveBattle && heroes.length > 0 && !state.photoMode);
      this.heroSkillStrip.setVisible(showStrip);
      if (showStrip) {
        const fallbackPortrait =
          state.faction === 'evil' ? 'portrait-evil' : 'portrait-justice';
        for (let i = 0; i < this.heroSkillSlots.length; i += 1) {
          const slot = this.heroSkillSlots[i]!;
          const h = heroes[i];
          if (!h) {
            slot.container.setVisible(false);
            slot.heroId = '';
            continue;
          }
          slot.container.setVisible(true);
          slot.heroId = h.id;

          const pKey = `portrait-${h.id}`;
          const texKey = this.textures.exists(pKey) ? pKey : fallbackPortrait;
          if (slot.portrait.texture.key !== texKey) {
            slot.portrait.setTexture(texKey).setDisplaySize(38, 38);
          }

          const cdRatio =
            h.skillMaxCooldownMs > 0
              ? Math.max(0, Math.min(1, h.skillCooldownMs / h.skillMaxCooldownMs))
              : 0;
          if (cdRatio > 0) {
            slot.cooldownMask.setVisible(true);
            slot.cooldownMask.setDisplaySize(38, Math.max(2, Math.round(38 * cdRatio)));
            const secTxt =
              h.skillCooldownMs >= 1000
                ? `${Math.ceil(h.skillCooldownMs / 1000)}s`
                : `${(h.skillCooldownMs / 1000).toFixed(1)}s`;
            slot.cooldownText.setColor(PALETTE.AMBER_ORANGE);
            this.setTextIfChanged(slot.cooldownText, secTxt);
            slot.bg.setStrokeStyle(1.5, PALETTE_HEX.STEEL_GRAY, 0.85);
          } else {
            slot.cooldownMask.setVisible(false);
            slot.cooldownText.setColor(PALETTE.GOLD_BRIGHT);
            this.setTextIfChanged(slot.cooldownText, '⚡就緒');
            slot.bg.setStrokeStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.95);
          }

          const shortName = (h.name.split('・')[0] ?? h.name).slice(0, 5);
          this.setTextIfChanged(slot.nameText, shortName);
          const hpRatio = h.maxHp > 0 ? Math.max(0, Math.min(1, h.hp / h.maxHp)) : 0;
          slot.hpBarFill.setDisplaySize(Math.max(1, Math.round(78 * hpRatio)), 4);
          slot.hpBarFill.setFillStyle(
            hpRatio <= 0.35 ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.EMERALD_GREEN,
            1
          );
        }

        const dc = ch?.dualCombo;
        if (dc) {
          if (dc.ready) {
            this.dualComboCardRect.setFillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.95);
            this.dualComboCardText.setColor(PALETTE.VOID_BLACK);
            this.setTextIfChanged(
              this.dualComboCardText,
              `🔥 雙雄連攜就緒！\n${dc.pairNames ?? '點此發動'}`
            );
          } else if (dc.heroesOnField >= 2 && dc.cooldownSec > 0) {
            this.dualComboCardRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 0.92);
            this.dualComboCardText.setColor(PALETTE.AMBER_ORANGE);
            this.setTextIfChanged(
              this.dualComboCardText,
              `🔥 雙雄連攜\n冷卻 ${dc.cooldownSec}s`
            );
          } else {
            this.dualComboCardRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 0.85);
            this.dualComboCardText.setColor(PALETTE.SILVER_MIST);
            this.setTextIfChanged(
              this.dualComboCardText,
              `🔥 雙雄連攜\n在場 ${dc.heroesOnField}/2`
            );
          }
        }
      }
    }

    if (state.hoverTile) {
      const h = state.hoverTile;
      let detailLine: string;
      if (h.trapName) {
        const ch = h.trapCharges ?? 0;
        const maxCh = h.trapMaxCharges ?? 1;
        const lv = h.trapLevel ?? 1;
        const actionHint =
          ch < maxCh
            ? `[R]補裝${h.trapRearmCost ?? 0}萬`
            : h.trapUpgradeCost !== null && h.trapUpgradeCost !== undefined
              ? `再點升級${h.trapUpgradeCost}萬`
              : '已滿級';
        detailLine = `${h.trapName} Lv.${lv} [${ch}/${maxCh}次] ${actionHint}`;
      } else if (h.roomName) {
        detailLine = `${h.roomName} ${h.roomStatus}`;
      } else {
        detailLine = STRUCTURE_LABELS[h.structure];
      }
      this.setCrispText(
        this.tileInfoText,
        `(${h.tx},${h.ty}) ${GEOLOGY_LABELS[h.geology]} │ ${detailLine}`
      );
    } else {
      this.setCrispText(
        this.tileInfoText,
        this.isTouchDevice()
          ? '單指點挖建 │ 拖曳移鏡 │ 雙指縮放'
          : '[Space]暫停 │ [Enter]對話 │ WASD/右鍵移鏡 │ 滾輪縮放'
      );
    }

    this.lastLogMessage = state.lastMessage;
    this.fitBottomLogText();

    this.bankruptOverlay.setVisible(state.bankrupt);
    if (state.bankrupt) {
      this.dismissActiveTopBanners();
      const isCommandFallen = Boolean(state.bankruptReason?.includes('司令室'));
      this.setCrispText(
        this.bankruptHeadingText,
        isCommandFallen ? '基地淪陷 — 落敗結算' : '破產失敗 — 落敗結算'
      );
      this.setCrispText(
        this.bankruptReasonText,
        state.bankruptReason ?? '資金耗盡，秘密基地破產！'
      );
      const survivedDays = Math.floor(Math.floor(state.gameHours) / 24) + 1;
      this.setCrispText(
        this.bankruptStatsText,
        `第 ${state.missionId} 關（${state.missionTitle}）｜存活：${survivedDays} 日｜擊退波次：${state.wavesCleared} 波\n` +
          `剩餘資金：${Math.floor(state.funds).toLocaleString()} 萬｜剩餘彈藥：${state.ammo} 發｜房間數：${state.roomCount}\n` +
          `請選擇「重新開始本關」或「讀取存檔」繼續作戰。`
      );
      if (!this.lastStingerBankrupt) {
        this.lastStingerBankrupt = true;
        this.playStingerSequence({
          kind: 'defeat',
          title: isCommandFallen
            ? '✖ COMMAND FALLEN // 司令室淪陷 ✖'
            : 'BASE BANKRUPT // 基地破產',
          subtitle: state.bankruptReason ?? '資金耗盡，秘密基地被迫撤收',
        });
      }
    } else {
      this.lastStingerBankrupt = false;
    }

    const score = state.missionClearScore;
    this.clearOverlay.setVisible(score !== null);
    if (score) {
      this.dismissActiveTopBanners();
      this.currentClearMissionId = score.missionId;
      if (this.lastStingerClearMissionId !== score.missionId) {
        this.lastStingerClearMissionId = score.missionId;
        this.playStingerSequence({
          kind: 'victory',
          title: `MISSION CLEAR // 評級 ${score.grade}`,
          subtitle: `${score.missionTitle} 完全制霸！`,
        });
      }
      const hasNext = score.missionId < MISSIONS.length;
      this.setCrispText(
        this.clearDetailText,
        `${score.missionTitle} — 通關評級：【${score.grade}】\n` +
          `用時：${score.daysTaken} 日｜剩餘資金：${score.fundsRemaining.toLocaleString()} 萬｜陣亡：${score.casualties} 人`
      );
      this.setCrispText(
        this.nextMissionBtnText,
        hasNext
          ? `進入第 ${score.missionId + 1} 關 >>`
          : `🎉 全 ${MISSIONS.length} 章制霸！（重玩第 1 關）`
      );
      this.replayEndingBtn.setVisible(!hasNext);
      this.replayEndingBtnText.setVisible(!hasNext);
    } else {
      this.lastStingerClearMissionId = null;
    }

    this.syncCampaignStoryTriggers(state);
    this.renderOnboardingHud(state.onboarding);
    this.renderInvasionAlarmBanner(state.invasionAlarm);
    if (state.defenseSummary) {
      const def = state.defenseSummary;
      const hasDepleted = def.depletedTrapCount > 0;
      this.setCrispText(
        this.buildSubDefenseTxt,
        hasDepleted ? `🛡 陷阱(耗盡${def.depletedTrapCount}!)` : '🛡 陷阱／巡邏'
      );
      if (this.drawerOpen && this.activeTab === 'build' && this.buildSubTab === 'defense') {
        this.renderDefenseTabUI(def);
      }
    }
    if (state.customHero !== undefined) {
      this.currentCustomHero = state.customHero;
      if (this.codexOverlay?.visible && this.codexCustomHeroPage?.visible) {
        this.refreshCodexCustomHeroPage();
      }
    }
    if (state.achievements !== undefined) {
      this.currentAchievements = state.achievements;
      if (this.achievementsOverlay?.visible) {
        this.refreshAchievementsOverlay();
      }
    }

    if (state.replay !== undefined) {
      this.latestReplayState = state.replay;
      if (this.replayOverlay?.visible) {
        this.refreshReplayOverlayUI();
      }
    }

    if (state.heroTechTree) {
      this.lastHeroTechTreeState = state.heroTechTree;
      if (this.heroTechBtnText && this.heroTechBtnRect) {
        const pts = state.heroTechTree.playerPoints;
        this.setCrispText(this.heroTechBtnText, pts > 0 ? `天賦(${pts})` : '天賦');
        this.heroTechBtnRect.setFillStyle(
          pts > 0 ? PALETTE_HEX.ROYAL_PURPLE : PALETTE_HEX.DEEP_NAVY,
          1
        );
        this.setCrispTextColor(
          this.heroTechBtnText,
          pts > 0 ? PALETTE.GOLD_BRIGHT : PALETTE.PURE_WHITE
        );
      }
      if (this.heroTechTreeOverlay && this.heroTechTreeOverlay.visible) {
        this.renderHeroTechTreeOverlay();
      }
    }

    void this.activeTab;
    void this.compactMode;
  }

  // =========================================================================
  // 系統設定選單（主音量／音樂／音效滑桿＋粒子密度／特效開關，即時生效並寫入 localStorage）
  // =========================================================================

  private loadSettingsFromStorage(): GameSettings {
    try {
      const raw = window.localStorage.getItem(GAME_SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_GAME_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      const clampVol = (val: unknown, fallback: number): number =>
        typeof val === 'number' && Number.isFinite(val)
          ? Math.max(0, Math.min(1, val))
          : fallback;
      const quality: GraphicsQualityLevel =
        parsed.particleQuality === 'high' ||
        parsed.particleQuality === 'medium' ||
        parsed.particleQuality === 'low'
          ? parsed.particleQuality
          : DEFAULT_GAME_SETTINGS.particleQuality;
      return {
        masterVolume: clampVol(parsed.masterVolume, DEFAULT_GAME_SETTINGS.masterVolume),
        musicVolume: clampVol(parsed.musicVolume, DEFAULT_GAME_SETTINGS.musicVolume),
        sfxVolume: clampVol(parsed.sfxVolume, DEFAULT_GAME_SETTINGS.sfxVolume),
        particleQuality: quality,
        effectsEnabled:
          typeof parsed.effectsEnabled === 'boolean'
            ? parsed.effectsEnabled
            : DEFAULT_GAME_SETTINGS.effectsEnabled,
      };
    } catch {
      return { ...DEFAULT_GAME_SETTINGS };
    }
  }

  private persistSettingsToStorage(): void {
    try {
      window.localStorage.setItem(GAME_SETTINGS_STORAGE_KEY, JSON.stringify(this.gameSettings));
    } catch {
      // ignore storage errors
    }
  }

  private applyGameSettingsLive(persist = true): void {
    audioSystem.setMasterVolume(this.gameSettings.masterVolume);
    audioSystem.setMusicVolume(this.gameSettings.musicVolume);
    audioSystem.setSfxVolume(this.gameSettings.sfxVolume);
    const snapshot: GameSettings = { ...this.gameSettings };
    this.registry.set('gameSettings', snapshot);
    this.game.events.emit('settings:apply', snapshot);
    if (persist) {
      this.persistSettingsToStorage();
    }
  }

  private syncSettingsOverlayUi(): void {
    const trackX = -720 / 2 + 216;
    const trackW = 310;
    const vals: Record<'master' | 'music' | 'sfx', number> = {
      master: this.gameSettings.masterVolume,
      music: this.gameSettings.musicVolume,
      sfx: this.gameSettings.sfxVolume,
    };
    (['master', 'music', 'sfx'] as const).forEach((key) => {
      const v = vals[key];
      const fill = this.settingsSliderFills[key];
      const thumb = this.settingsSliderThumbs[key];
      const txt = this.settingsSliderTexts[key];
      if (fill) {
        fill.setSize(Math.max(0, Math.round((trackW - 2) * v)), 10);
      }
      if (thumb) {
        thumb.setX(trackX + Math.round(trackW * v));
      }
      if (txt) {
        this.setCrispText(txt, `${Math.round(v * 100)}%`);
      }
    });

    if (this.settingsMuteBtnRect && this.settingsMuteBtnText) {
      const enabled = audioSystem.enabled;
      this.settingsMuteBtnRect.setFillStyle(
        enabled ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.CRIMSON_RED,
        1
      );
      this.setCrispText(
        this.settingsMuteBtnText,
        enabled ? '聲音輸出：開啟' : '聲音輸出：已靜音'
      );
      this.setCrispTextColor(
        this.settingsMuteBtnText,
        enabled ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE
      );
    }

    this.settingsQualityBtns.forEach((btn, id) => {
      const active = this.gameSettings.particleQuality === id;
      btn.rect.setFillStyle(active ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.SLATE_BLUE, 1);
      this.setCrispTextColor(btn.text, active ? PALETTE.VOID_BLACK : PALETTE.PURE_WHITE);
    });

    if (this.settingsEffectsBtnRect && this.settingsEffectsBtnText) {
      const on = this.gameSettings.effectsEnabled;
      this.settingsEffectsBtnRect.setFillStyle(
        on ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.ROCK_DARK,
        1
      );
      this.setCrispText(
        this.settingsEffectsBtnText,
        on ? '視覺特效：開啟（紅光／微動）' : '視覺特效：關閉（節能模式）'
      );
      this.setCrispTextColor(
        this.settingsEffectsBtnText,
        on ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST
      );
    }

    if (this.settingsShakeBtnRect && this.settingsShakeBtnText) {
      const shakeOn = isScreenShakeEnabled();
      this.settingsShakeBtnRect.setFillStyle(
        shakeOn ? PALETTE_HEX.AMBER_ORANGE : PALETTE_HEX.ROCK_DARK,
        1
      );
      this.setCrispText(
        this.settingsShakeBtnText,
        shakeOn ? '畫面震動：開啟' : '畫面震動：關閉（防頭暈）'
      );
      this.setCrispTextColor(
        this.settingsShakeBtnText,
        shakeOn ? PALETTE.VOID_BLACK : PALETTE.SILVER_MIST
      );
    }
  }

  // =========================================================================
  // 過場演出：章節黑幕標題卡 / 敵襲警示橫幅 / 勝利敗北 Stinger
  // =========================================================================

  private createChapterTransitionOverlay(): void {
    this.chapterTransitionOverlay = new ChapterTransitionOverlay(this, 10080);
  }

  private playChapterTransition(payload: ChapterTransitionPayload): void {
    if (!this.chapterTransitionOverlay) return;
    const mission = getMissionById(payload.missionId);
    const subtitle = payload.subtitle ?? mission.story.chapterSubtitle ?? `目標任務：${payload.missionTitle}`;
    const briefingText = payload.briefingText ?? mission.briefing;
    this.portraitDialogueOverlay?.clear();
    this.chapterTransitionOverlay.play(
      {
        missionId: payload.missionId,
        chapterTitle: payload.chapterTitle,
        missionTitle: payload.missionTitle,
        faction: payload.faction,
        subtitle,
        briefingText,
      },
      () => {
        if (this.scene.isActive()) {
          this.flushPendingCutsceneAfterIntro();
        }
      }
    );
  }

  private createWaveWarningBanner(): void {
    this.waveWarningContainer = this.add.container(this.scale.width / 2, this.topBarHeight + 76);
    this.waveWarningContainer.setDepth(9935);
    this.waveWarningContainer.setVisible(false);

    this.waveWarningBg = this.add.graphics();
    this.waveWarningHeader = this.add
      .text(0, -18, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '15px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 1.6,
      })
      .setOrigin(0.5, 0.5);
    this.waveWarningTitle = this.add
      .text(0, 12, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '22px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.8,
      })
      .setOrigin(0.5, 0.5);

    this.waveWarningContainer.add([
      this.waveWarningBg,
      this.waveWarningHeader,
      this.waveWarningTitle,
    ]);
  }

  private playWaveWarningBanner(payload: WaveWarningPayload): void {
    if (!this.waveWarningContainer) return;
    // 防止 WARNING 三層疊：Boss 全屏登場或章節黑幕進行中不疊加頂部警告條
    if (this.bossIntroOverlay?.isActive() || this.chapterTransitionOverlay?.isActive()) {
      return;
    }
    // 若緊急紅警正在顯示，忽略較低優先級普通警告避免反覆重疊覆寫
    if (
      this.activeTopBanner === 'waveWarning' &&
      this.waveWarningActiveLevel === 'critical' &&
      payload.level !== 'critical'
    ) {
      return;
    }
    // 統一排入頂部橫幅佇列，避免同成就解鎖橫幅互相遮擋
    if (payload.level === 'critical') {
      this.topBannerQueue.unshift({ kind: 'waveWarning', payload });
    } else {
      this.topBannerQueue.push({ kind: 'waveWarning', payload });
    }
    this.drainTopBannerQueue();
  }

  private showWaveWarningBannerNow(payload: WaveWarningPayload): void {
    if (!this.waveWarningContainer) return;
    if (this.waveWarningTimer) {
      this.waveWarningTimer.remove(false);
      this.waveWarningTimer = null;
    }
    this.tweens.killTweensOf(this.waveWarningContainer);
    this.activeTopBanner = 'waveWarning';
    this.waveWarningActiveLevel = payload.level;
    // 顯示波次／Boss 警示橫幅時暫時收起地下侵入橫幅，避免兩條紅警疊羅漢
    if (this.invasionAlarmBanner?.visible) {
      this.invasionAlarmBanner.setVisible(false);
    }

    const isCritical = payload.level === 'critical';
    const primary = isCritical ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.AMBER_ORANGE;
    const secondary = isCritical ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.GOLD_BRIGHT;
    const bw = 680;
    const bh = 74;

    const g = this.waveWarningBg;
    g.clear();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    g.fillRect(-bw / 2, -bh / 2, bw, bh);
    g.fillStyle(isCritical ? 0x3b0a14 : 0x2b1d0a, 0.85);
    g.fillRect(-bw / 2 + 6, -bh / 2 + 8, bw - 12, bh - 16);
    this.drawHazardStrip(g, -bw / 2, -bh / 2, bw, 7, primary);
    this.drawHazardStrip(g, -bw / 2, bh / 2 - 7, bw, 7, primary);
    g.fillStyle(secondary, 0.95);
    g.fillRect(-bw / 2 + 10, -bh / 2 + 12, 5, bh - 24);
    g.fillRect(bw / 2 - 15, -bh / 2 + 12, 5, bh - 24);
    g.lineStyle(2, primary, 0.95);
    g.strokeRect(-bw / 2 + 1, -bh / 2 + 1, bw - 2, bh - 2);

    this.setCrispText(
      this.waveWarningHeader,
      isCritical
        ? '🚨 CRITICAL INVASION // 基地緊急入侵紅警'
        : '⚠ WARNING // 敵軍部隊來襲警報'
    );
    this.setCrispTextColor(
      this.waveWarningHeader,
      isCritical ? PALETTE.CRIMSON_RED : PALETTE.GOLD_BRIGHT
    );
    const mainLine = payload.subtitle ? `${payload.title} — ${payload.subtitle}` : payload.title;
    this.setCrispText(this.waveWarningTitle, mainLine);

    audioSystem.playAlarm(payload.level);

    const baseScale = Math.min(1, Math.max(0.7, (this.scale.width - 24) / 720));
    this.waveWarningContainer
      .setPosition(this.scale.width / 2, this.topBarHeight + 96)
      .setVisible(true)
      .setAlpha(0)
      .setScale(baseScale, baseScale * 0.08);

    this.tweens.add({
      targets: this.waveWarningContainer,
      scaleY: baseScale,
      alpha: 1,
      duration: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (!this.scene.isActive() || !this.waveWarningContainer.visible) return;
        this.tweens.add({
          targets: this.waveWarningContainer,
          alpha: 0.72,
          duration: 180,
          yoyo: true,
          repeat: isCritical ? 3 : 2,
          ease: 'Sine.easeInOut',
        });
      },
    });

    this.waveWarningTimer = this.time.delayedCall(isCritical ? 2100 : 1750, () => {
      this.waveWarningTimer = null;
      if (!this.scene.isActive() || !this.waveWarningContainer.visible) return;
      this.tweens.killTweensOf(this.waveWarningContainer);
      this.tweens.add({
        targets: this.waveWarningContainer,
        scaleY: baseScale * 0.05,
        alpha: 0,
        duration: 240,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.waveWarningContainer.setVisible(false);
          this.waveWarningActiveLevel = null;
          if (this.activeTopBanner === 'waveWarning') {
            this.activeTopBanner = null;
          }
          this.drainTopBannerQueue();
        },
      });
    });
  }

  private createStingerOverlay(): void {
    this.stingerContainer = this.add.container(this.scale.width / 2, this.scale.height / 2);
    this.stingerContainer.setDepth(10055);
    this.stingerContainer.setVisible(false);

    this.stingerFlash = this.add
      .rectangle(0, 0, this.scale.width + 80, this.scale.height + 80, PALETTE_HEX.GOLD_BRIGHT, 0)
      .setOrigin(0.5, 0.5);

    this.stingerBanner = this.add.container(0, 0);
    this.stingerBg = this.add.graphics();
    this.stingerTitle = this.add
      .text(0, -16, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '28px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 1.4,
      })
      .setOrigin(0.5, 0.5);
    this.stingerSubtitle = this.add
      .text(0, 24, '', {
        fontFamily: UI_FONT_FAMILY,
        fontStyle: UI_FONT_WEIGHT,
        fontSize: '16px',
        color: PALETTE.PURE_WHITE,
        letterSpacing: 0.6,
      })
      .setOrigin(0.5, 0.5);

    this.stingerBanner.add([this.stingerBg, this.stingerTitle, this.stingerSubtitle]);
    this.stingerContainer.add([this.stingerFlash, this.stingerBanner]);
  }

  private getStingerLayout(w: number, h: number): { y: number; scale: number } {
    const baseScale = Math.min(1, (w - 28) / 640);
    const cy = h / 2;
    const settlementVisible = Boolean(this.bankruptOverlay?.visible || this.clearOverlay?.visible);
    if (!settlementVisible) {
      return { y: cy, scale: baseScale };
    }
    // 結算面板顯示中：將 stinger 移到頂欄與結算卡之間嘅空帶，避免壓住結算面板文字
    const overlayScale = Math.min(
      UI_OVERLAY_SCALE[this.fontPreset],
      (w - 28) / 640,
      (h - 28) / 336
    );
    const cardTopY = cy - Math.round(168 * overlayScale);
    const bandTop = this.topBarHeight + 4;
    const bandH = Math.max(48, cardTopY - bandTop - 6);
    const fitScale = Math.min(baseScale, Math.max(0.45, bandH / 118));
    const y = Math.round(bandTop + bandH / 2);
    return { y, scale: fitScale };
  }

  private playStingerSequence(payload: StingerPayload): void {
    if (!this.stingerContainer) return;
    this.dismissActiveTopBanners();
    if (this.stingerTimer) {
      this.stingerTimer.remove(false);
      this.stingerTimer = null;
    }
    this.tweens.killTweensOf(this.stingerContainer);
    this.tweens.killTweensOf(this.stingerFlash);
    this.tweens.killTweensOf(this.stingerBanner);

    const isVictory = payload.kind === 'victory';
    const bw = 600;
    const bh = 112;
    const g = this.stingerBg;
    g.clear();
    this.drawMetalPanel(g, -bw / 2, -bh / 2, bw, bh, {
      baseColor: isVictory ? PALETTE_HEX.DEEP_NAVY : 0x260910,
      alpha: 0.96,
      rivets: true,
      hazardTop: true,
      hazardColor: isVictory ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CRIMSON_RED,
      accentBorder: isVictory ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.CRIMSON_RED,
    });
    this.drawHazardStrip(
      g,
      -bw / 2 + 4,
      bh / 2 - 8,
      bw - 8,
      4,
      isVictory ? PALETTE_HEX.CYBER_CYAN : PALETTE_HEX.AMBER_ORANGE
    );

    this.setCrispText(
      this.stingerTitle,
      payload.title ??
        (isVictory ? '★ VICTORY // 作戰勝利 ★' : '✖ DEFEAT // 作戰敗北 ✖')
    );
    this.setCrispTextColor(
      this.stingerTitle,
      isVictory ? PALETTE.GOLD_BRIGHT : PALETTE.CRIMSON_RED
    );
    this.setCrispText(
      this.stingerSubtitle,
      payload.subtitle ??
        (isVictory ? '秘密基地防線完勝，士氣大振！' : '防線受創撤退，請重整部隊再戰！')
    );

    audioSystem.playStinger(payload.kind);

    const stingerLayout = this.getStingerLayout(this.scale.width, this.scale.height);
    const baseScale = stingerLayout.scale;
    this.stingerContainer
      .setPosition(this.scale.width / 2, stingerLayout.y)
      .setVisible(true)
      .setAlpha(1);
    this.stingerFlash
      .setPosition(0, this.scale.height / 2 - stingerLayout.y)
      .setFillStyle(isVictory ? PALETTE_HEX.GOLD_BRIGHT : PALETTE_HEX.CRIMSON_RED, 0.32)
      .setAlpha(0.32);
    this.stingerBanner.setScale(baseScale * 1.18, baseScale * 1.18).setAlpha(0);

    this.tweens.add({
      targets: this.stingerFlash,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
    });
    this.tweens.add({
      targets: this.stingerBanner,
      scaleX: baseScale,
      scaleY: baseScale,
      alpha: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });

    this.stingerTimer = this.time.delayedCall(1250, () => {
      this.stingerTimer = null;
      if (!this.scene.isActive() || !this.stingerContainer.visible) return;
      this.tweens.add({
        targets: this.stingerContainer,
        alpha: 0,
        duration: 340,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.stingerContainer.setVisible(false);
          this.drainTopBannerQueue();
        },
      });
    });
  }
}
