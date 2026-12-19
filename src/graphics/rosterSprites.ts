import Phaser from 'phaser';
import { PALETTE_HEX } from '../config';

/**
 * R1 角色專屬 16-bit 像素精靈、行走／攻擊／死亡各 4 格動畫與 32x32 頭像生成器
 * 嚴格使用 config.ts 嘅 PALETTE_HEX 16 色色板。
 */

interface CharacterVisualSpec {
  id: string;
  primary: number;
  secondary: number;
  accent: number;
  visorOrFace: number;
  weaponColor: number;
  bulky?: boolean;
  style:
    | 'wolverine'
    | 'iron_man'
    | 'spider_man'
    | 'hulk'
    | 'captain_america'
    | 'thanos'
    | 'green_goblin'
    | 'doctor_doom'
    | 'magneto'
    | 'loki'
    | 'thunder_god'
    | 'mystic_mage'
    | 'panther_shadow'
    | 'star_valkyrie'
    | 'scarlet_witch'
    | 'mech_overlord'
    | 'red_skull'
    | 'black_symbiote'
    | 'crimson_symbiote'
    | 'crime_kingpin';
}

/**
 * R1 原創正派英雄精靈表鍵名與影格索引（public/assets/sprites/roster-r1-heroes-sheet.png, 960x192, 5x 192x192 面向右）
 */
export const R1_HEROES_SHEET_KEY = 'roster-r1-heroes-sheet';

export const R1_HERO_SHEET_FRAME: Readonly<Record<string, number>> = {
  hero_h01: 0, // 鋼爪浪人・狼牙（indigo ronin twin energy blades）
  hero_h02: 1, // 赤金裝甲・曜（bronze steampunk armor）
  hero_h03: 2, // 蛛影遊俠・結（violet hooded acrobat）
  hero_h04: 3, // 翠嶽巨人・巖（moss stone golem giant）
  hero_h05: 4, // 星盾隊長・盾（teal lancer captain sun shield）
};

const LEGACY_R1_HERO_FRAME: Readonly<Record<string, number>> = {
  hero_wolverine: 0,
  hero_iron_man: 1,
  hero_spider_man: 2,
  hero_hulk: 3,
  hero_captain_america: 4,
};

export function getR1HeroSheetFrame(unitId: string): number | undefined {
  return R1_HERO_SHEET_FRAME[unitId] ?? LEGACY_R1_HERO_FRAME[unitId];
}

/**
 * R1 原創邪派反派精靈表鍵名與影格索引（public/assets/sprites/roster-r1-villains-sheet.png, 960x192, 5x 192x192 面向左）
 */
export const R1_VILLAINS_SHEET_KEY = 'roster-r1-villains-sheet';

export const R1_VILLAIN_SHEET_FRAME: Readonly<Record<string, number>> = {
  villain_v01: 0, // 紫曜暴君・滅（violet crystal star-relic tyrant）
  villain_v02: 1, // 滑翔妖人・笑（emerald bat-wing glider pilot）
  villain_v03: 2, // 鐵面暴君・維（iron-masked sorcerer monarch）
  villain_v04: 3, // 磁力霸主・磁（crimson-cape storm master）
  villain_v05: 4, // 詭計之神・詐（green-gold illusion trickster）
};

const LEGACY_R1_VILLAIN_FRAME: Readonly<Record<string, number>> = {
  villain_thanos: 0,
  villain_green_goblin: 1,
  villain_doctor_doom: 2,
  villain_magneto: 3,
  villain_loki: 4,
};

export function getR1VillainSheetFrame(unitId: string): number | undefined {
  return R1_VILLAIN_SHEET_FRAME[unitId] ?? LEGACY_R1_VILLAIN_FRAME[unitId];
}

const R2_HERO_IDS: ReadonlySet<string> = new Set([
  'hero_h06',
  'hero_h07',
  'hero_h08',
  'hero_h09',
  'hero_h10',
]);

const R2_VILLAIN_IDS: ReadonlySet<string> = new Set([
  'villain_v06',
  'villain_v07',
  'villain_v08',
  'villain_v09',
  'villain_v10',
]);

export function isR2HeroId(unitId: string): boolean {
  return R2_HERO_IDS.has(unitId);
}

export function isR2VillainId(unitId: string): boolean {
  return R2_VILLAIN_IDS.has(unitId);
}

export function isExpandedHeroId(unitId: string): boolean {
  return getR1HeroSheetFrame(unitId) !== undefined || isR2HeroId(unitId);
}

export function isExpandedVillainId(unitId: string): boolean {
  return getR1VillainSheetFrame(unitId) !== undefined || isR2VillainId(unitId);
}

/**
 * 巨大機器人精靈表鍵名與影格索引（public/assets/sprites/giant-robots-sheet.png, 1024x256, 4x 256x256 面向右）
 */
export const GIANT_ROBOTS_SHEET_KEY = 'giant-robots-sheet';

export const GIANT_ROBOT_SHEET_FRAME: Readonly<Record<string, number>> = {
  giant_g01: 0, // 黑鋼超級機・霸（black-red super robot）
  giant_g02: 1, // 三體合體機・翔（red-white-yellow combining robot）
  giant_g03: 2, // 五色戰隊合體機・王（five-color sentai combining robot）
  giant_g04: 3, // 銀紅巨人・光（silver-red giant hero）
};

export function getGiantRobotSheetFrame(unitId: string): number | undefined {
  return GIANT_ROBOT_SHEET_FRAME[unitId];
}

/**
 * 巨大怪獸 Boss 精靈表鍵名與影格索引（public/assets/sprites/giant-monsters-sheet.png, 1024x256, 4x 256x256 面向左）
 */
export const GIANT_MONSTERS_SHEET_KEY = 'giant-monsters-sheet';

export const GIANT_MONSTER_SHEET_FRAME: Readonly<Record<string, number>> = {
  monster_m01: 0, // 鉗手星人・鉗（pincer alien）
  monster_m02: 1, // 火山恐龍獸・熔（volcano dinosaur）
  monster_m03: 2, // 機械怪獸・械（mechanical monster）
  monster_m04: 3, // 深海甲殼獸・淵（deep-sea crustacean beast）
};

export function getGiantMonsterSheetFrame(unitId: string): number | undefined {
  return GIANT_MONSTER_SHEET_FRAME[unitId];
}

/**
 * LIVELY BASE：基地多樣化人員精靈表（public/assets/sprites/staff-variety-sheet.png, 1024x128, 8x 128x128）
 * 0 clerk woman tablet, 1 clerk man documents, 2 medic nurse, 3 engineer wrench,
 * 4 cook tray, 5 janitor mop, 6 soldier rifle, 7 soldier woman rifle
 */
export const STAFF_VARIETY_SHEET_KEY = 'staff-variety-sheet';

export type StaffVarietyRole =
  | 'clerk_woman'
  | 'clerk_man'
  | 'medic'
  | 'engineer'
  | 'cook'
  | 'janitor'
  | 'soldier_man'
  | 'soldier_woman';

export type LegacyStaffRoleKey = 'staff-worker' | 'staff-scientist' | 'staff-guard';

export type AmbientStaffRole = LegacyStaffRoleKey | StaffVarietyRole;

export const STAFF_VARIETY_FRAME: Readonly<Record<StaffVarietyRole, number>> = {
  clerk_woman: 0,
  clerk_man: 1,
  medic: 2,
  engineer: 3,
  cook: 4,
  janitor: 5,
  soldier_man: 6,
  soldier_woman: 7,
};

export const STAFF_VARIETY_FALLBACK_KEY: Readonly<Record<StaffVarietyRole, LegacyStaffRoleKey>> = {
  clerk_woman: 'staff-scientist',
  clerk_man: 'staff-scientist',
  medic: 'staff-scientist',
  engineer: 'staff-worker',
  cook: 'staff-worker',
  janitor: 'staff-worker',
  soldier_man: 'staff-guard',
  soldier_woman: 'staff-guard',
};

export function isStaffVarietyRole(role: AmbientStaffRole): role is StaffVarietyRole {
  return role in STAFF_VARIETY_FRAME;
}

export function getStaffFallbackLegacyRole(role: AmbientStaffRole): LegacyStaffRoleKey {
  if (isStaffVarietyRole(role)) {
    return STAFF_VARIETY_FALLBACK_KEY[role];
  }
  return role;
}

export interface ResolvedStaffSpriteVisual {
  textureKey: string;
  frame: number;
  isVarietySheet: boolean;
  legacyRole: LegacyStaffRoleKey;
  useLegacyAiSheet: boolean;
}

/**
 * 解析基地人員貼圖：優先使用 staff-variety-sheet，缺少時自動 fallback 至既有 staff-*-sheet 或程式像素精靈。
 */
export function resolveStaffSpriteVisual(
  textures: Phaser.Textures.TextureManager,
  role: AmbientStaffRole
): ResolvedStaffSpriteVisual {
  const legacyRole = getStaffFallbackLegacyRole(role);
  if (isStaffVarietyRole(role) && textures.exists(STAFF_VARIETY_SHEET_KEY)) {
    return {
      textureKey: STAFF_VARIETY_SHEET_KEY,
      frame: STAFF_VARIETY_FRAME[role],
      isVarietySheet: true,
      legacyRole,
      useLegacyAiSheet: false,
    };
  }
  const legacySheetKey = `${legacyRole}-sheet`;
  if (textures.exists(legacySheetKey)) {
    return {
      textureKey: legacySheetKey,
      frame: 0,
      isVarietySheet: false,
      legacyRole,
      useLegacyAiSheet: true,
    };
  }
  return {
    textureKey: `${legacyRole}-0`,
    frame: 0,
    isVarietySheet: false,
    legacyRole,
    useLegacyAiSheet: false,
  };
}

const R1_VISUAL_SPECS: CharacterVisualSpec[] = [
  {
    id: 'hero_h01',
    primary: PALETTE_HEX.DEEP_NAVY,
    secondary: PALETTE_HEX.SLATE_BLUE,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'wolverine',
  },
  {
    id: 'hero_h02',
    primary: PALETTE_HEX.AMBER_ORANGE,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'iron_man',
  },
  {
    id: 'hero_h03',
    primary: PALETTE_HEX.ROYAL_PURPLE,
    secondary: PALETTE_HEX.DEEP_NAVY,
    accent: PALETTE_HEX.SILVER_MIST,
    visorOrFace: PALETTE_HEX.PURE_WHITE,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    style: 'spider_man',
  },
  {
    id: 'hero_h04',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.ROCK_DARK,
    accent: PALETTE_HEX.EARTH_LIGHT,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.EARTH_LIGHT,
    bulky: true,
    style: 'hulk',
  },
  {
    id: 'hero_h05',
    primary: PALETTE_HEX.CYBER_CYAN,
    secondary: PALETTE_HEX.SLATE_BLUE,
    accent: PALETTE_HEX.GOLD_BRIGHT,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    style: 'captain_america',
  },
  {
    id: 'hero_wolverine',
    primary: PALETTE_HEX.GOLD_BRIGHT,
    secondary: PALETTE_HEX.DEEP_NAVY,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    style: 'wolverine',
  },
  {
    id: 'hero_iron_man',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'iron_man',
  },
  {
    id: 'hero_spider_man',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.SLATE_BLUE,
    accent: PALETTE_HEX.PURE_WHITE,
    visorOrFace: PALETTE_HEX.PURE_WHITE,
    weaponColor: PALETTE_HEX.PURE_WHITE,
    style: 'spider_man',
  },
  {
    id: 'hero_hulk',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.VOID_BLACK,
    visorOrFace: PALETTE_HEX.EMERALD_GREEN,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    bulky: true,
    style: 'hulk',
  },
  {
    id: 'hero_captain_america',
    primary: PALETTE_HEX.SLATE_BLUE,
    secondary: PALETTE_HEX.CRIMSON_RED,
    accent: PALETTE_HEX.PURE_WHITE,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CRIMSON_RED,
    style: 'captain_america',
  },
  {
    id: 'villain_v01',
    primary: PALETTE_HEX.ROYAL_PURPLE,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.DEEP_NAVY,
    visorOrFace: PALETTE_HEX.ROYAL_PURPLE,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    bulky: true,
    style: 'thanos',
  },
  {
    id: 'villain_v02',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.AMBER_ORANGE,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.AMBER_ORANGE,
    style: 'green_goblin',
  },
  {
    id: 'villain_v03',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.SILVER_MIST,
    accent: PALETTE_HEX.STEEL_GRAY,
    visorOrFace: PALETTE_HEX.SILVER_MIST,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'doctor_doom',
  },
  {
    id: 'villain_v04',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.SILVER_MIST,
    visorOrFace: PALETTE_HEX.DEEP_NAVY,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    style: 'magneto',
  },
  {
    id: 'villain_v05',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.DEEP_NAVY,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'loki',
  },
  {
    id: 'villain_thanos',
    primary: PALETTE_HEX.ROYAL_PURPLE,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.DEEP_NAVY,
    visorOrFace: PALETTE_HEX.ROYAL_PURPLE,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    bulky: true,
    style: 'thanos',
  },
  {
    id: 'villain_green_goblin',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.AMBER_ORANGE,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.AMBER_ORANGE,
    style: 'green_goblin',
  },
  {
    id: 'villain_doctor_doom',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.SILVER_MIST,
    accent: PALETTE_HEX.STEEL_GRAY,
    visorOrFace: PALETTE_HEX.SILVER_MIST,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'doctor_doom',
  },
  {
    id: 'villain_magneto',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.SILVER_MIST,
    visorOrFace: PALETTE_HEX.DEEP_NAVY,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    style: 'magneto',
  },
  {
    id: 'villain_loki',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.DEEP_NAVY,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'loki',
  },
];

/**
 * R2 最終擴充角色程式繪製 16-bit 像素精靈與頭像 fallback（hero_h06–h10、villain_v06–v10）
 */
const R2_VISUAL_SPECS: CharacterVisualSpec[] = [
  {
    id: 'hero_h06',
    primary: PALETTE_HEX.SLATE_BLUE,
    secondary: PALETTE_HEX.CRIMSON_RED,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'thunder_god',
  },
  {
    id: 'hero_h07',
    primary: PALETTE_HEX.DEEP_NAVY,
    secondary: PALETTE_HEX.CRIMSON_RED,
    accent: PALETTE_HEX.GOLD_BRIGHT,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    style: 'mystic_mage',
  },
  {
    id: 'hero_h08',
    primary: PALETTE_HEX.DEEP_NAVY,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.SILVER_MIST,
    visorOrFace: PALETTE_HEX.PURE_WHITE,
    weaponColor: PALETTE_HEX.ROYAL_PURPLE,
    style: 'panther_shadow',
  },
  {
    id: 'hero_h09',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.SLATE_BLUE,
    accent: PALETTE_HEX.GOLD_BRIGHT,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    style: 'star_valkyrie',
  },
  {
    id: 'hero_h10',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.AMBER_ORANGE,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CRIMSON_RED,
    style: 'scarlet_witch',
  },
  {
    id: 'villain_v06',
    primary: PALETTE_HEX.STEEL_GRAY,
    secondary: PALETTE_HEX.SILVER_MIST,
    accent: PALETTE_HEX.CRIMSON_RED,
    visorOrFace: PALETTE_HEX.CRIMSON_RED,
    weaponColor: PALETTE_HEX.CRIMSON_RED,
    bulky: true,
    style: 'mech_overlord',
  },
  {
    id: 'villain_v07',
    primary: PALETTE_HEX.DEEP_NAVY,
    secondary: PALETTE_HEX.CRIMSON_RED,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.CRIMSON_RED,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'red_skull',
  },
  {
    id: 'villain_v08',
    primary: PALETTE_HEX.VOID_BLACK,
    secondary: PALETTE_HEX.DEEP_NAVY,
    accent: PALETTE_HEX.PURE_WHITE,
    visorOrFace: PALETTE_HEX.PURE_WHITE,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    bulky: true,
    style: 'black_symbiote',
  },
  {
    id: 'villain_v09',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.VOID_BLACK,
    accent: PALETTE_HEX.AMBER_ORANGE,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.CRIMSON_RED,
    style: 'crimson_symbiote',
  },
  {
    id: 'villain_v10',
    primary: PALETTE_HEX.PURE_WHITE,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.GOLD_BRIGHT,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    bulky: true,
    style: 'crime_kingpin',
  },
];

export function generateR1RosterSprites(scene: Phaser.Scene): void {
  const allSpecs = [...R1_VISUAL_SPECS, ...R2_VISUAL_SPECS];
  for (const spec of allSpecs) {
    generateWalkFrames(scene, spec);
    generateAttackFrames(scene, spec);
    generateDeathFrames(scene, spec);
    generatePortrait(scene, spec);

    if (!scene.anims.exists(`${spec.id}-walk`)) {
      scene.anims.create({
        key: `${spec.id}-walk`,
        frames: [0, 1, 2, 3].map((f) => ({ key: `sprite-${spec.id}-walk-${f}` })),
        frameRate: 6,
        repeat: -1,
      });
    }
    if (!scene.anims.exists(`${spec.id}-attack`)) {
      scene.anims.create({
        key: `${spec.id}-attack`,
        frames: [0, 1, 2, 3].map((f) => ({ key: `sprite-${spec.id}-attack-${f}` })),
        frameRate: 8,
        repeat: 0,
      });
    }
    if (!scene.anims.exists(`${spec.id}-death`)) {
      scene.anims.create({
        key: `${spec.id}-death`,
        frames: [0, 1, 2, 3].map((f) => ({ key: `sprite-${spec.id}-death-${f}` })),
        frameRate: 6,
        repeat: 0,
      });
    }
  }
}

function drawSpriteBase(
  g: Phaser.GameObjects.Graphics,
  spec: CharacterVisualSpec,
  offsetX: number,
  offsetY: number,
  stepPhase: number
): void {
  const bw = spec.bulky ? 10 : 8;
  const bx = Math.floor((16 - bw) / 2) + offsetX;
  const by = 2 + offsetY;

  // 外框輪廓
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
  g.fillRect(bx - 1, by, bw + 2, 11);

  // 頭部
  g.fillStyle(spec.primary, 1);
  g.fillRect(bx, by + 1, bw, 4);

  // 軀幹
  g.fillStyle(spec.primary, 1);
  g.fillRect(bx, by + 5, bw, 5);
  g.fillStyle(spec.secondary, 1);
  g.fillRect(bx + 1, by + 6, bw - 2, 3);

  // 角色專屬細節
  switch (spec.style) {
    case 'wolverine':
      // 尖耳頭罩＋藍色條紋＋鋼爪
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(bx, by, 2, 2);
      g.fillRect(bx + bw - 2, by, 2, 2);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 1, by + 2, 2, 1);
      g.fillRect(bx + bw - 3, by + 2, 2, 1);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx + bw, by + 6, 2, 1);
      g.fillRect(bx + bw, by + 8, 2, 1);
      break;
    case 'iron_man':
      // 金色面罩＋青色反應爐
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 1, by + 1, bw - 2, 3);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + 2, by + 2, 1, 1);
      g.fillRect(bx + bw - 3, by + 2, 1, 1);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 3, by + 6, 2, 2);
      break;
    case 'spider_man':
      // 白色大眼＋胸口蛛網藍側
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 1, by + 2, 2, 2);
      g.fillRect(bx + bw - 3, by + 2, 2, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + 2, by + 5, bw - 4, 4);
      break;
    case 'hulk':
      // 黑髮＋綠色肌肉＋紫色破褲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(bx, by + 1, bw, 2);
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(bx - 1, by + 5, bw + 2, 4);
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(bx, by + 9, bw, 2);
      break;
    case 'captain_america':
      // 胸口白星＋紅白圓盾
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 3, by + 6, 2, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + bw - 1, by + 5, 3, 5);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + bw, by + 6, 1, 3);
      break;
    case 'thanos':
      // 金盔＋無限手套
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx, by + 1, bw, 2);
      g.fillRect(bx, by + 5, bw, 2);
      g.fillRect(bx + bw - 1, by + 7, 3, 3);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + bw, by + 8, 1, 1);
      break;
    case 'green_goblin':
      // 紫帽＋橙色南瓜炸彈
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(bx - 1, by, bw, 2);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 2, by + 2, 1, 1);
      g.fillRect(bx + bw - 3, by + 2, 1, 1);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(bx + bw, by + 6, 2, 2);
      break;
    case 'doctor_doom':
      // 綠帽兜＋銀鐵面罩
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(bx - 1, by, bw + 2, 2);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx + 1, by + 2, bw - 2, 3);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(bx + 2, by + 3, 1, 1);
      g.fillRect(bx + bw - 3, by + 3, 1, 1);
      break;
    case 'magneto':
      // 紅頭盔＋紫甲紅披風
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx - 1, by + 5, 2, 6);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 2, by + 3, 1, 1);
      g.fillRect(bx + bw - 3, by + 3, 1, 1);
      break;
    case 'loki':
      // 金色雙角頭盔＋權杖
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx, by - 1, 2, 3);
      g.fillRect(bx + bw - 2, by - 1, 2, 3);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + bw, by + 4, 2, 2);
      break;
    case 'thunder_god':
      // 銀翼頭盔＋紅披風＋雷霆戰鎚
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx - 1, by, 2, 2);
      g.fillRect(bx + bw - 1, by, 2, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx - 1, by + 5, 2, 5);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + bw, by + 5, 3, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 2, by + 2, bw - 4, 1);
      break;
    case 'mystic_mage':
      // 緋紅斗篷領＋金色秘術法陣
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx - 1, by + 4, 2, 6);
      g.fillRect(bx + bw - 1, by + 4, 2, 5);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 3, by + 6, 2, 2);
      g.fillRect(bx + bw, by + 6, 2, 2);
      g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
      g.fillRect(bx + 1, by + 2, bw - 2, 2);
      break;
    case 'panther_shadow':
      // 尖耳黑豹面罩＋紫能振金紋＋利爪
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(bx, by, 2, 2);
      g.fillRect(bx + bw - 2, by, 2, 2);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 1, by + 2, 2, 1);
      g.fillRect(bx + bw - 3, by + 2, 2, 1);
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(bx + 1, by + 6, bw - 2, 1);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx + bw, by + 7, 2, 1);
      break;
    case 'star_valkyrie':
      // 金色頭冠＋胸口星徽＋能量光輝
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 1, by, bw - 2, 2);
      g.fillRect(bx + 3, by + 6, 2, 2);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 2, by + 2, 1, 1);
      g.fillRect(bx + bw - 3, by + 2, 1, 1);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + bw, by + 5, 2, 3);
      break;
    case 'scarlet_witch':
      // 緋紅頭冠＋混沌能量球
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx, by, 2, 2);
      g.fillRect(bx + bw - 2, by, 2, 2);
      g.fillRect(bx + 2, by + 1, bw - 4, 1);
      g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
      g.fillRect(bx + 1, by + 2, bw - 2, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + bw, by + 5, 2, 2);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(bx + bw, by + 6, 1, 1);
      break;
    case 'mech_overlord':
      // 銀鋼裝甲＋紅光目鏡＋胸核
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx, by + 1, bw, 3);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + 1, by + 2, bw - 2, 1);
      g.fillRect(bx + 4, by + 6, 2, 2);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(bx + bw, by + 6, 2, 2);
      break;
    case 'red_skull':
      // 赤紅骷髏頭＋深藍軍裝＋青光魔方
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + 1, by + 1, bw - 2, 4);
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(bx + 2, by + 2, 1, 1);
      g.fillRect(bx + bw - 3, by + 2, 1, 1);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + bw, by + 6, 2, 2);
      break;
    case 'black_symbiote':
      // 壯碩黑液軀體＋銳利白眼＋白色胸紋
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 1, by + 2, 3, 2);
      g.fillRect(bx + bw - 4, by + 2, 3, 2);
      g.fillRect(bx + 3, by + 6, bw - 6, 2);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(bx - 1, by + 5, 1, 4);
      break;
    case 'crimson_symbiote':
      // 血紅黑紋共生體＋金眼＋紅刃觸手
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(bx + 1, by + 5, 2, 4);
      g.fillRect(bx + bw - 3, by + 6, 2, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 1, by + 2, 2, 1);
      g.fillRect(bx + bw - 3, by + 2, 2, 1);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + bw, by + 5, 3, 2);
      break;
    case 'crime_kingpin':
      // 壯碩白西裝＋紫領巾＋金杖
      g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
      g.fillRect(bx + 1, by + 1, bw - 2, 4);
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(bx + 4, by + 5, 2, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + bw, by + 5, 2, 5);
      break;
  }

  // 雙腳步幅
  g.fillStyle(spec.secondary, 1);
  if (stepPhase === 1) {
    g.fillRect(bx, by + 10, 3, 3);
    g.fillRect(bx + bw - 3, by + 11, 3, 2);
  } else if (stepPhase === 3) {
    g.fillRect(bx, by + 11, 3, 2);
    g.fillRect(bx + bw - 3, by + 10, 3, 3);
  } else {
    g.fillRect(bx, by + 10, 3, 2);
    g.fillRect(bx + bw - 3, by + 10, 3, 2);
  }
}

function generateWalkFrames(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  for (let frame = 0; frame < 4; frame += 1) {
    const bob = frame % 2 === 0 ? 0 : 1;
    const g = scene.add.graphics();
    drawSpriteBase(g, spec, 0, bob, frame);
    g.generateTexture(`sprite-${spec.id}-walk-${frame}`, 16, 16);
    if (frame === 0) {
      g.generateTexture(`sprite-${spec.id}`, 16, 16);
    }
    g.destroy();
  }
}

function generateAttackFrames(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  for (let frame = 0; frame < 4; frame += 1) {
    const g = scene.add.graphics();
    const lunge = frame === 1 || frame === 2 ? 1 : 0;
    drawSpriteBase(g, spec, lunge, 0, frame);

    // 攻擊特效（第 1–2 格斬擊／能量波／護盾飛擊）
    if (frame === 1) {
      g.fillStyle(spec.weaponColor, 1);
      g.fillRect(11, 5, 4, 4);
    } else if (frame === 2) {
      g.fillStyle(spec.weaponColor, 1);
      g.fillRect(11, 3, 5, 8);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(12, 5, 3, 4);
    } else if (frame === 3) {
      g.fillStyle(spec.accent, 0.8);
      g.fillRect(13, 6, 2, 2);
    }

    g.generateTexture(`sprite-${spec.id}-attack-${frame}`, 16, 16);
    g.destroy();
  }
}

function generateDeathFrames(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  for (let frame = 0; frame < 4; frame += 1) {
    const g = scene.add.graphics();
    if (frame === 0) {
      // 受擊閃紅
      drawSpriteBase(g, spec, -1, 0, 0);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.45);
      g.fillRect(2, 2, 12, 12);
    } else if (frame === 1) {
      // 跪倒
      drawSpriteBase(g, spec, -1, 2, 0);
    } else if (frame === 2) {
      // 倒地
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(2, 10, 12, 5);
      g.fillStyle(spec.primary, 1);
      g.fillRect(3, 11, 10, 3);
      g.fillStyle(spec.secondary, 1);
      g.fillRect(7, 11, 5, 3);
    } else {
      // 昏厥淡影＋星號
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(2, 11, 12, 4);
      g.fillStyle(spec.primary, 0.6);
      g.fillRect(3, 12, 10, 2);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(5, 9, 2, 1);
      g.fillRect(9, 8, 2, 1);
    }
    g.generateTexture(`sprite-${spec.id}-death-${frame}`, 16, 16);
    g.destroy();
  }
}

function generatePortrait(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  const g = scene.add.graphics();
  // 32x32 統一風格頭像框（與 BootScene 陣營立繪一致）
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
  g.fillRect(0, 0, 32, 32);
  g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
  g.fillRect(1, 1, 30, 30);
  g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
  g.fillRect(2, 2, 28, 12);

  // 肩部與胸甲
  g.fillStyle(spec.primary, 1);
  g.fillRect(5, 22, 22, 9);
  g.fillStyle(spec.secondary, 1);
  g.fillRect(11, 23, 10, 8);
  g.fillStyle(spec.accent, 1);
  g.fillRect(14, 25, 4, 4);

  // 頭部輪廓
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
  g.fillRect(8, 5, 16, 17);
  g.fillStyle(spec.primary, 1);
  g.fillRect(9, 6, 14, 15);

  // 角色特徵裝飾
  if (spec.style === 'wolverine') {
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(7, 3, 4, 8);
    g.fillRect(21, 3, 4, 8);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(11, 16, 10, 4);
  } else if (spec.style === 'iron_man') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(10, 8, 12, 12);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(11, 12, 4, 2);
    g.fillRect(17, 12, 4, 2);
    g.fillRect(14, 25, 4, 4);
  } else if (spec.style === 'spider_man') {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(10, 11, 5, 5);
    g.fillRect(17, 11, 5, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 3);
    g.fillRect(18, 12, 3, 3);
  } else if (spec.style === 'hulk') {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 5, 16, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillRect(12, 17, 8, 2);
  } else if (spec.style === 'captain_america') {
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(14, 7, 4, 3);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(11, 15, 10, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
  } else if (spec.style === 'thanos') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(8, 5, 16, 5);
    g.fillRect(15, 10, 2, 4);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
  } else if (spec.style === 'green_goblin') {
    g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
    g.fillRect(7, 4, 18, 5);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(11, 11, 4, 3);
    g.fillRect(17, 11, 4, 3);
    g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
    g.fillRect(12, 16, 8, 3);
  } else if (spec.style === 'doctor_doom') {
    g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
    g.fillRect(7, 4, 18, 18);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(10, 8, 12, 12);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillRect(12, 17, 8, 2);
  } else if (spec.style === 'magneto') {
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(8, 5, 16, 15);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(11, 11, 10, 7);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(12, 13, 3, 2);
    g.fillRect(17, 13, 3, 2);
  } else if (spec.style === 'loki') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(8, 1, 3, 7);
    g.fillRect(21, 1, 3, 7);
    g.fillRect(9, 6, 14, 4);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(10, 10, 12, 10);
    g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
    g.fillRect(12, 13, 2, 2);
    g.fillRect(18, 13, 2, 2);
  } else if (spec.style === 'thunder_god') {
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(6, 4, 3, 7);
    g.fillRect(23, 4, 3, 7);
    g.fillRect(9, 5, 14, 5);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(10, 10, 12, 10);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(12, 13, 2, 2);
    g.fillRect(18, 13, 2, 2);
  } else if (spec.style === 'mystic_mage') {
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(6, 17, 4, 8);
    g.fillRect(22, 17, 4, 8);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(9, 5, 14, 5);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(9, 8, 2, 3);
    g.fillRect(21, 8, 2, 3);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(10, 10, 12, 10);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(14, 24, 4, 4);
  } else if (spec.style === 'panther_shadow') {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 3, 3, 5);
    g.fillRect(21, 3, 3, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
    g.fillRect(10, 17, 12, 2);
  } else if (spec.style === 'star_valkyrie') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(9, 4, 14, 5);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(10, 10, 12, 10);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(12, 13, 2, 2);
    g.fillRect(18, 13, 2, 2);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(14, 24, 4, 4);
  } else if (spec.style === 'scarlet_witch') {
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(8, 3, 3, 6);
    g.fillRect(21, 3, 3, 6);
    g.fillRect(10, 6, 12, 3);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(10, 10, 12, 10);
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(12, 13, 2, 2);
    g.fillRect(18, 13, 2, 2);
  } else if (spec.style === 'mech_overlord') {
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(9, 6, 14, 14);
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(10, 11, 12, 3);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(12, 16, 8, 3);
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(14, 25, 4, 4);
  } else if (spec.style === 'red_skull') {
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(9, 6, 14, 15);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(11, 11, 3, 3);
    g.fillRect(18, 11, 3, 3);
    g.fillRect(15, 14, 2, 2);
    g.fillRect(12, 18, 8, 2);
  } else if (spec.style === 'black_symbiote') {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 5, 16, 17);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(10, 10, 5, 4);
    g.fillRect(17, 10, 5, 4);
    g.fillRect(11, 17, 10, 2);
  } else if (spec.style === 'crimson_symbiote') {
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(8, 5, 16, 17);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(10, 7, 2, 12);
    g.fillRect(20, 7, 2, 12);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(11, 11, 4, 3);
    g.fillRect(17, 11, 4, 3);
  } else if (spec.style === 'crime_kingpin') {
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(9, 6, 14, 15);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(12, 12, 2, 2);
    g.fillRect(18, 12, 2, 2);
    g.fillRect(13, 17, 6, 2);
    g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
    g.fillRect(14, 23, 4, 6);
  }

  g.generateTexture(`portrait-${spec.id}`, 32, 32);
  g.destroy();
}
