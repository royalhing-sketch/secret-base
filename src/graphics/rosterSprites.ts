import Phaser from 'phaser';
import { PALETTE_HEX } from '../config';
import {
  generateR2ProceduralSprites,
  getR2HeroSheetFrame,
  getR2VillainSheetFrame,
  R2_HERO_SHEET_FRAME,
  R2_HEROES_SHEET_KEY,
  R2_VILLAIN_SHEET_FRAME,
  R2_VILLAINS_SHEET_KEY,
} from './r2ProceduralSprites';

export {
  generateR2ProceduralSprites,
  getR2HeroSheetFrame,
  getR2VillainSheetFrame,
  R2_HERO_SHEET_FRAME,
  R2_HEROES_SHEET_KEY,
  R2_VILLAIN_SHEET_FRAME,
  R2_VILLAINS_SHEET_KEY,
};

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
 * hero_h01（鋼爪浪人）6×6 動作精靈表（public/assets/sprites/hero-h01-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H01_ACTION_SHEET_KEY = 'hero-h01-action-sheet';

export const HERO_H01_ANIMS = {
  walk: 'hero-h01-walk',
  attackPunch: 'hero-h01-attack-punch',
  attackClaw: 'hero-h01-attack-claw',
  block: 'hero-h01-block',
  hurt: 'hero-h01-hurt',
  special: 'hero-h01-special',
} as const;

/**
 * hero_h02（赤金裝甲）6×6 動作精靈表（public/assets/sprites/hero-h02-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H02_ACTION_SHEET_KEY = 'hero-h02-action-sheet';

export const HERO_H02_ANIMS = {
  walk: 'hero-h02-walk',
  attackPunch: 'hero-h02-attack-punch',
  attackClaw: 'hero-h02-attack-claw',
  block: 'hero-h02-block',
  hurt: 'hero-h02-hurt',
  special: 'hero-h02-special',
} as const;

/**
 * hero_h03（蛛影遊俠）6×6 動作精靈表（public/assets/sprites/hero-h03-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H03_ACTION_SHEET_KEY = 'hero-h03-action-sheet';

export const HERO_H03_ANIMS = {
  walk: 'hero-h03-walk',
  attackPunch: 'hero-h03-attack-punch',
  attackClaw: 'hero-h03-attack-claw',
  block: 'hero-h03-block',
  hurt: 'hero-h03-hurt',
  special: 'hero-h03-special',
} as const;

/**
 * hero_h04（翠嶽巨人）6×6 動作精靈表（public/assets/sprites/hero-h04-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H04_ACTION_SHEET_KEY = 'hero-h04-action-sheet';

export const HERO_H04_ANIMS = {
  walk: 'hero-h04-walk',
  attackPunch: 'hero-h04-attack-punch',
  attackClaw: 'hero-h04-attack-claw',
  block: 'hero-h04-block',
  hurt: 'hero-h04-hurt',
  special: 'hero-h04-special',
} as const;

/**
 * hero_h05（星盾隊長）6×6 動作精靈表（public/assets/sprites/hero-h05-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H05_ACTION_SHEET_KEY = 'hero-h05-action-sheet';

export const HERO_H05_ANIMS = {
  walk: 'hero-h05-walk',
  attackPunch: 'hero-h05-attack-punch',
  attackClaw: 'hero-h05-attack-claw',
  block: 'hero-h05-block',
  hurt: 'hero-h05-hurt',
  special: 'hero-h05-special',
} as const;

/**
 * hero_h06（雷霆戰神）6×6 動作精靈表（public/assets/sprites/hero-h06-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H06_ACTION_SHEET_KEY = 'hero-h06-action-sheet';

export const HERO_H06_ANIMS = {
  walk: 'hero-h06-walk',
  attackPunch: 'hero-h06-attack-punch',
  attackClaw: 'hero-h06-attack-claw',
  block: 'hero-h06-block',
  hurt: 'hero-h06-hurt',
  special: 'hero-h06-special',
} as const;

/**
 * hero_h07（秘術法師）6×6 動作精靈表（public/assets/sprites/hero-h07-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H07_ACTION_SHEET_KEY = 'hero-h07-action-sheet';

export const HERO_H07_ANIMS = {
  walk: 'hero-h07-walk',
  attackPunch: 'hero-h07-attack-punch',
  attackClaw: 'hero-h07-attack-claw',
  block: 'hero-h07-block',
  hurt: 'hero-h07-hurt',
  special: 'hero-h07-special',
} as const;

/**
 * hero_h08（黑豹戰士）6×6 動作精靈表（public/assets/sprites/hero-h08-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H08_ACTION_SHEET_KEY = 'hero-h08-action-sheet';

export const HERO_H08_ANIMS = {
  walk: 'hero-h08-walk',
  attackPunch: 'hero-h08-attack-punch',
  attackClaw: 'hero-h08-attack-claw',
  block: 'hero-h08-block',
  hurt: 'hero-h08-hurt',
  special: 'hero-h08-special',
} as const;

/**
 * hero_h09（星輝戰姬）6×6 動作精靈表（public/assets/sprites/hero-h09-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H09_ACTION_SHEET_KEY = 'hero-h09-action-sheet';

export const HERO_H09_ANIMS = {
  walk: 'hero-h09-walk',
  attackPunch: 'hero-h09-attack-punch',
  attackClaw: 'hero-h09-attack-claw',
  block: 'hero-h09-block',
  hurt: 'hero-h09-hurt',
  special: 'hero-h09-special',
} as const;

/**
 * hero_h10（緋紅魔女）6×6 動作精靈表（public/assets/sprites/hero-h10-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const HERO_H10_ACTION_SHEET_KEY = 'hero-h10-action-sheet';

export const HERO_H10_ANIMS = {
  walk: 'hero-h10-walk',
  attackPunch: 'hero-h10-attack-punch',
  attackClaw: 'hero-h10-attack-claw',
  block: 'hero-h10-block',
  hurt: 'hero-h10-hurt',
  special: 'hero-h10-special',
} as const;

/**
 * villain_v01（紫曜暴君）6×6 動作精靈表（public/assets/sprites/villain-v01-action-sheet.png, 1152x1152, 192x192 面向左）
 */
export const VILLAIN_V01_ACTION_SHEET_KEY = 'villain-v01-action-sheet';

export const VILLAIN_V01_ANIMS = {
  walk: 'villain-v01-walk',
  attackPunch: 'villain-v01-attack-punch',
  attackClaw: 'villain-v01-attack-claw',
  block: 'villain-v01-block',
  hurt: 'villain-v01-hurt',
  special: 'villain-v01-special',
} as const;

/**
 * villain_v02（滑翔妖人）6×6 動作精靈表（public/assets/sprites/villain-v02-action-sheet.png, 1152x1152, 192x192 面向右，飛行懸浮基線 y=172）
 */
export const VILLAIN_V02_ACTION_SHEET_KEY = 'villain-v02-action-sheet';

export const VILLAIN_V02_ANIMS = {
  walk: 'villain-v02-walk',
  attackPunch: 'villain-v02-attack-punch',
  attackClaw: 'villain-v02-attack-claw',
  block: 'villain-v02-block',
  hurt: 'villain-v02-hurt',
  special: 'villain-v02-special',
} as const;

/**
 * villain_v03（鐵面暴君）6×6 動作精靈表（public/assets/sprites/villain-v03-action-sheet.png, 1152x1152, 192x192 面向左）
 */
export const VILLAIN_V03_ACTION_SHEET_KEY = 'villain-v03-action-sheet';

export const VILLAIN_V03_ANIMS = {
  walk: 'villain-v03-walk',
  attackPunch: 'villain-v03-attack-punch',
  attackClaw: 'villain-v03-attack-claw',
  block: 'villain-v03-block',
  hurt: 'villain-v03-hurt',
  special: 'villain-v03-special',
} as const;

/**
 * villain_v04（磁力霸主）6×6 動作精靈表（public/assets/sprites/villain-v04-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V04_ACTION_SHEET_KEY = 'villain-v04-action-sheet';

export const VILLAIN_V04_ANIMS = {
  walk: 'villain-v04-walk',
  attackPunch: 'villain-v04-attack-punch',
  attackClaw: 'villain-v04-attack-claw',
  block: 'villain-v04-block',
  hurt: 'villain-v04-hurt',
  special: 'villain-v04-special',
} as const;

/**
 * villain_v05（詭計之神）6×6 動作精靈表（public/assets/sprites/villain-v05-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V05_ACTION_SHEET_KEY = 'villain-v05-action-sheet';

export const VILLAIN_V05_ANIMS = {
  walk: 'villain-v05-walk',
  attackPunch: 'villain-v05-attack-punch',
  attackClaw: 'villain-v05-attack-claw',
  block: 'villain-v05-block',
  hurt: 'villain-v05-hurt',
  special: 'villain-v05-special',
} as const;

/**
 * villain_v06（機械主宰）6×6 動作精靈表（public/assets/sprites/villain-v06-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V06_ACTION_SHEET_KEY = 'villain-v06-action-sheet';

export const VILLAIN_V06_ANIMS = {
  walk: 'villain-v06-walk',
  attackPunch: 'villain-v06-attack-punch',
  attackClaw: 'villain-v06-attack-claw',
  block: 'villain-v06-block',
  hurt: 'villain-v06-hurt',
  special: 'villain-v06-special',
} as const;

/**
 * villain_v07（赤骷統領）6×6 動作精靈表（public/assets/sprites/villain-v07-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V07_ACTION_SHEET_KEY = 'villain-v07-action-sheet';

export const VILLAIN_V07_ANIMS = {
  walk: 'villain-v07-walk',
  attackPunch: 'villain-v07-attack-punch',
  attackClaw: 'villain-v07-attack-claw',
  block: 'villain-v07-block',
  hurt: 'villain-v07-hurt',
  special: 'villain-v07-special',
} as const;

/**
 * villain_v08（深海墨色流體裝甲武者）6×6 動作精靈表（public/assets/sprites/villain-v08-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V08_ACTION_SHEET_KEY = 'villain-v08-action-sheet';

export const VILLAIN_V08_ANIMS = {
  walk: 'villain-v08-walk',
  attackPunch: 'villain-v08-attack-punch',
  attackClaw: 'villain-v08-attack-claw',
  block: 'villain-v08-block',
  hurt: 'villain-v08-hurt',
  special: 'villain-v08-special',
} as const;

/**
 * villain_v09（赤銅血晶狂戰士）6×6 動作精靈表（public/assets/sprites/villain-v09-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V09_ACTION_SHEET_KEY = 'villain-v09-action-sheet';

export const VILLAIN_V09_ANIMS = {
  walk: 'villain-v09-walk',
  attackPunch: 'villain-v09-attack-punch',
  attackClaw: 'villain-v09-attack-claw',
  block: 'villain-v09-block',
  hurt: 'villain-v09-hurt',
  special: 'villain-v09-special',
} as const;

/**
 * villain_v10 6×6 動作精靈表（public/assets/sprites/villain-v10-action-sheet.png, 1152x1152, 192x192 面向右）
 */
export const VILLAIN_V10_ACTION_SHEET_KEY = 'villain-v10-action-sheet';

export const VILLAIN_V10_ANIMS = {
  walk: 'villain-v10-walk',
  attackPunch: 'villain-v10-attack-punch',
  attackClaw: 'villain-v10-attack-claw',
  block: 'villain-v10-block',
  hurt: 'villain-v10-hurt',
  special: 'villain-v10-special',
} as const;

export const VILLAIN_V11_ACTION_SHEET_KEY = 'villain-v11-action-sheet';
export const VILLAIN_V11_ANIMS = { walk: 'villain-v11-walk', attackPunch: 'villain-v11-attack-punch', attackClaw: 'villain-v11-attack-claw', block: 'villain-v11-block', hurt: 'villain-v11-hurt', special: 'villain-v11-special' } as const;
export const VILLAIN_V12_ACTION_SHEET_KEY = 'villain-v12-action-sheet';
export const VILLAIN_V12_ANIMS = { walk: 'villain-v12-walk', attackPunch: 'villain-v12-attack-punch', attackClaw: 'villain-v12-attack-claw', block: 'villain-v12-block', hurt: 'villain-v12-hurt', special: 'villain-v12-special' } as const;

export interface HeroActionAnimSpec {
  readonly sheetKey: string;
  readonly facesLeft?: boolean;
  readonly anims: {
    readonly walk: string;
    readonly attackPunch: string;
    readonly attackClaw: string;
    readonly block: string;
    readonly hurt: string;
    readonly special: string;
  };
}

export const HERO_ACTION_ANIM_SPECS: Readonly<Record<string, HeroActionAnimSpec>> = {
  hero_h01: { sheetKey: HERO_H01_ACTION_SHEET_KEY, anims: HERO_H01_ANIMS },
  hero_wolverine: { sheetKey: HERO_H01_ACTION_SHEET_KEY, anims: HERO_H01_ANIMS },
  hero_h02: { sheetKey: HERO_H02_ACTION_SHEET_KEY, anims: HERO_H02_ANIMS },
  hero_iron_man: { sheetKey: HERO_H02_ACTION_SHEET_KEY, anims: HERO_H02_ANIMS },
  hero_h03: { sheetKey: HERO_H03_ACTION_SHEET_KEY, anims: HERO_H03_ANIMS },
  hero_spider_man: { sheetKey: HERO_H03_ACTION_SHEET_KEY, anims: HERO_H03_ANIMS },
  hero_h04: { sheetKey: HERO_H04_ACTION_SHEET_KEY, anims: HERO_H04_ANIMS },
  hero_hulk: { sheetKey: HERO_H04_ACTION_SHEET_KEY, anims: HERO_H04_ANIMS },
  hero_h05: { sheetKey: HERO_H05_ACTION_SHEET_KEY, anims: HERO_H05_ANIMS },
  hero_captain_america: { sheetKey: HERO_H05_ACTION_SHEET_KEY, anims: HERO_H05_ANIMS },
  hero_h06: { sheetKey: HERO_H06_ACTION_SHEET_KEY, anims: HERO_H06_ANIMS },
  hero_h07: { sheetKey: HERO_H07_ACTION_SHEET_KEY, anims: HERO_H07_ANIMS },
  hero_h08: { sheetKey: HERO_H08_ACTION_SHEET_KEY, anims: HERO_H08_ANIMS },
  hero_h09: { sheetKey: HERO_H09_ACTION_SHEET_KEY, anims: HERO_H09_ANIMS },
  hero_h10: { sheetKey: HERO_H10_ACTION_SHEET_KEY, anims: HERO_H10_ANIMS },
  villain_v01: { sheetKey: VILLAIN_V01_ACTION_SHEET_KEY, facesLeft: true, anims: VILLAIN_V01_ANIMS },
  villain_thanos: { sheetKey: VILLAIN_V01_ACTION_SHEET_KEY, facesLeft: true, anims: VILLAIN_V01_ANIMS },
  villain_v02: { sheetKey: VILLAIN_V02_ACTION_SHEET_KEY, anims: VILLAIN_V02_ANIMS },
  villain_green_goblin: { sheetKey: VILLAIN_V02_ACTION_SHEET_KEY, anims: VILLAIN_V02_ANIMS },
  villain_v03: { sheetKey: VILLAIN_V03_ACTION_SHEET_KEY, facesLeft: true, anims: VILLAIN_V03_ANIMS },
  villain_doctor_doom: { sheetKey: VILLAIN_V03_ACTION_SHEET_KEY, facesLeft: true, anims: VILLAIN_V03_ANIMS },
  villain_v04: { sheetKey: VILLAIN_V04_ACTION_SHEET_KEY, anims: VILLAIN_V04_ANIMS },
  villain_magneto: { sheetKey: VILLAIN_V04_ACTION_SHEET_KEY, anims: VILLAIN_V04_ANIMS },
  villain_v05: { sheetKey: VILLAIN_V05_ACTION_SHEET_KEY, anims: VILLAIN_V05_ANIMS },
  villain_loki: { sheetKey: VILLAIN_V05_ACTION_SHEET_KEY, anims: VILLAIN_V05_ANIMS },
  villain_v06: { sheetKey: VILLAIN_V06_ACTION_SHEET_KEY, anims: VILLAIN_V06_ANIMS },
  villain_v07: { sheetKey: VILLAIN_V07_ACTION_SHEET_KEY, anims: VILLAIN_V07_ANIMS },
  villain_v08: { sheetKey: VILLAIN_V08_ACTION_SHEET_KEY, anims: VILLAIN_V08_ANIMS },
  villain_v09: { sheetKey: VILLAIN_V09_ACTION_SHEET_KEY, anims: VILLAIN_V09_ANIMS },
  villain_v10: { sheetKey: VILLAIN_V10_ACTION_SHEET_KEY, anims: VILLAIN_V10_ANIMS },
  villain_v11: { sheetKey: VILLAIN_V11_ACTION_SHEET_KEY, anims: VILLAIN_V11_ANIMS },
  villain_v12: { sheetKey: VILLAIN_V12_ACTION_SHEET_KEY, anims: VILLAIN_V12_ANIMS },
};

export function getHeroActionAnimSpec(unitId: string): HeroActionAnimSpec | undefined {
  return HERO_ACTION_ANIM_SPECS[unitId];
}

/**
 * R1 原創正派英雄精靈表鍵名與影格索引（public/assets/sprites/roster-r1-heroes-sheet.png, 960x192, 5x 192x192 面向右）
 */
export const R1_HEROES_SHEET_KEY = 'roster-r1-heroes-sheet';
export const R1_HEROES_CLEAN_SHEET_KEY = 'roster-r1-heroes-clean-sheet';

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
export const R1_VILLAINS_CLEAN_SHEET_KEY = 'roster-r1-villains-clean-sheet';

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
  'villain_v11',
  'villain_v12',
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
export const GIANT_MONSTERS_CLEAN_SHEET_KEY = 'giant-monsters-clean-sheet';

export const GIANT_MONSTER_SHEET_FRAME: Readonly<Record<string, number>> = {
  monster_m01: 0, // 鉗手星人・鉗（pincer alien）
  monster_m02: 1, // 火山恐龍獸・熔（volcano dinosaur）
  monster_m03: 2, // 機械怪獸・械（mechanical monster）
  monster_m04: 3, // 深海甲殼獸・淵（deep-sea crustacean beast）
  // 批26 已升級獨立 6 態 action/walk 表；此處僅留缺圖時 legacy fallback 與面向左判斷
  monster_m05: 1, // 震地結晶獸・晶（優先用 monster-m05-action-sheet / walk-sheet）
  monster_m06: 3, // 噬核母巢獸・巢（優先用 monster-m06-action-sheet / walk-sheet）
  monster_m07: 3, // 裂淵獸・淵（優先用 monster-m07-action-sheet / walk-sheet）
};

export interface GiantMonsterVariantVisual {
  readonly baseMonsterId: string;
  readonly tint: number;
  readonly auraColor: number;
  readonly scaleMult: number;
  readonly isFallbackVariant: true;
  readonly fallbackNote: string;
}

// 批26：monster_m05／monster_m06 已具備獨立 6 態 action/walk 精靈表，停用著色／縮放 fallback 變體
export const GIANT_MONSTER_VARIANT_VISUALS: Readonly<Record<string, GiantMonsterVariantVisual>> = {};

export function getGiantMonsterVariantVisual(unitId: string): GiantMonsterVariantVisual | undefined {
  return GIANT_MONSTER_VARIANT_VISUALS[unitId];
}

export function getGiantMonsterSheetFrame(unitId: string): number | undefined {
  return GIANT_MONSTER_SHEET_FRAME[unitId];
}

/**
 * 巨大機器人／巨大怪獸專屬 6 格步行精靈表（1536x256, 6x 256x256，腳貼底）
 * - 巨機（giant_g01 / giant_g02 / giant_g03 / giant_g04）面向右（defaultFacesLeft: false）
 * - 巨獸（monster_m01 / monster_m02 / monster_m03 / monster_m04）面向左（defaultFacesLeft: true）
 */
export interface GiantWalkAnimSpec {
  readonly sheetKey: string;
  readonly animKey: string;
  readonly defaultFacesLeft: boolean;
}

export const GIANT_WALK_ANIM_SPECS: Readonly<Record<string, GiantWalkAnimSpec>> = {
  giant_g01: {
    sheetKey: 'giant-g01-walk-sheet',
    animKey: 'giant-g01-walk',
    defaultFacesLeft: false,
  },
  giant_g02: {
    sheetKey: 'giant-g02-walk-sheet',
    animKey: 'giant-g02-walk',
    defaultFacesLeft: false,
  },
  giant_g03: {
    sheetKey: 'giant-g03-walk-sheet',
    animKey: 'giant-g03-walk',
    defaultFacesLeft: false,
  },
  giant_g04: {
    sheetKey: 'giant-g04-walk-sheet',
    animKey: 'giant-g04-walk',
    defaultFacesLeft: false,
  },
  monster_m01: {
    sheetKey: 'monster-m01-walk-sheet',
    animKey: 'monster-m01-walk',
    defaultFacesLeft: true,
  },
  monster_m02: {
    sheetKey: 'monster-m02-walk-sheet',
    animKey: 'monster-m02-walk',
    defaultFacesLeft: true,
  },
  monster_m03: {
    sheetKey: 'monster-m03-walk-sheet',
    animKey: 'monster-m03-walk',
    defaultFacesLeft: true,
  },
  monster_m04: {
    sheetKey: 'monster-m04-walk-sheet',
    animKey: 'monster-m04-walk',
    defaultFacesLeft: true,
  },
  monster_m05: {
    sheetKey: 'monster-m05-walk-sheet',
    animKey: 'monster-m05-walk',
    defaultFacesLeft: true,
  },
  monster_m06: {
    sheetKey: 'monster-m06-walk-sheet',
    animKey: 'monster-m06-walk',
    defaultFacesLeft: true,
  },
  monster_m07: { sheetKey: 'monster-m07-walk-sheet', animKey: 'monster-m07-walk', defaultFacesLeft: false },
};

export function getGiantWalkAnimSpec(unitId: string): GiantWalkAnimSpec | undefined {
  const direct = GIANT_WALK_ANIM_SPECS[unitId];
  if (direct) return direct;
  const variant = GIANT_MONSTER_VARIANT_VISUALS[unitId];
  return variant ? GIANT_WALK_ANIM_SPECS[variant.baseMonsterId] : undefined;
}

/**
 * 巨大機器人／巨大怪獸專屬 6 格戰鬥動作精靈表（1536x256, 6x 256x256）
 * 影格約定：0 idle / 1 attack1 / 2 attack2 / 3 block / 4 hurt / 5 special
 */
export interface GiantActionAnimSpec {
  readonly sheetKey: string;
  readonly idleFrame: number;
  readonly attack1AnimKey: string;
  readonly attack2AnimKey: string;
  readonly attackAxeAnimKey: string;
  readonly attackPunchAnimKey: string;
  readonly blockAnimKey: string;
  readonly hurtAnimKey: string;
  readonly specialAnimKey: string;
}

export const GIANT_ACTION_ANIM_SPECS: Readonly<Record<string, GiantActionAnimSpec>> = {
  giant_g01: {
    sheetKey: 'giant-g01-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'giant-g01-attack1',
    attack2AnimKey: 'giant-g01-attack2',
    attackAxeAnimKey: 'giant-g01-attack1',
    attackPunchAnimKey: 'giant-g01-attack2',
    blockAnimKey: 'giant-g01-block',
    hurtAnimKey: 'giant-g01-hurt',
    specialAnimKey: 'giant-g01-special',
  },
  giant_g02: {
    sheetKey: 'giant-g02-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'giant-g02-attack1',
    attack2AnimKey: 'giant-g02-attack2',
    attackAxeAnimKey: 'giant-g02-attack1',
    attackPunchAnimKey: 'giant-g02-attack2',
    blockAnimKey: 'giant-g02-block',
    hurtAnimKey: 'giant-g02-hurt',
    specialAnimKey: 'giant-g02-special',
  },
  giant_g03: {
    sheetKey: 'giant-g03-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'giant-g03-attack1',
    attack2AnimKey: 'giant-g03-attack2',
    attackAxeAnimKey: 'giant-g03-attack1',
    attackPunchAnimKey: 'giant-g03-attack2',
    blockAnimKey: 'giant-g03-block',
    hurtAnimKey: 'giant-g03-hurt',
    specialAnimKey: 'giant-g03-special',
  },
  giant_g04: {
    sheetKey: 'giant-g04-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'giant-g04-attack-axe',
    attack2AnimKey: 'giant-g04-attack-punch',
    attackAxeAnimKey: 'giant-g04-attack-axe',
    attackPunchAnimKey: 'giant-g04-attack-punch',
    blockAnimKey: 'giant-g04-block',
    hurtAnimKey: 'giant-g04-hurt',
    specialAnimKey: 'giant-g04-special',
  },
  monster_m01: {
    sheetKey: 'monster-m01-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'monster-m01-attack1',
    attack2AnimKey: 'monster-m01-attack2',
    attackAxeAnimKey: 'monster-m01-attack1',
    attackPunchAnimKey: 'monster-m01-attack2',
    blockAnimKey: 'monster-m01-block',
    hurtAnimKey: 'monster-m01-hurt',
    specialAnimKey: 'monster-m01-special',
  },
  monster_m02: {
    sheetKey: 'monster-m02-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'monster-m02-attack1',
    attack2AnimKey: 'monster-m02-attack2',
    attackAxeAnimKey: 'monster-m02-attack1',
    attackPunchAnimKey: 'monster-m02-attack2',
    blockAnimKey: 'monster-m02-block',
    hurtAnimKey: 'monster-m02-hurt',
    specialAnimKey: 'monster-m02-special',
  },
  monster_m03: {
    sheetKey: 'monster-m03-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'monster-m03-attack1',
    attack2AnimKey: 'monster-m03-attack2',
    attackAxeAnimKey: 'monster-m03-attack1',
    attackPunchAnimKey: 'monster-m03-attack2',
    blockAnimKey: 'monster-m03-block',
    hurtAnimKey: 'monster-m03-hurt',
    specialAnimKey: 'monster-m03-special',
  },
  monster_m04: {
    sheetKey: 'monster-m04-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'monster-m04-attack1',
    attack2AnimKey: 'monster-m04-attack2',
    attackAxeAnimKey: 'monster-m04-attack1',
    attackPunchAnimKey: 'monster-m04-attack2',
    blockAnimKey: 'monster-m04-block',
    hurtAnimKey: 'monster-m04-hurt',
    specialAnimKey: 'monster-m04-special',
  },
  monster_m05: {
    sheetKey: 'monster-m05-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'monster-m05-attack1',
    attack2AnimKey: 'monster-m05-attack2',
    attackAxeAnimKey: 'monster-m05-attack1',
    attackPunchAnimKey: 'monster-m05-attack2',
    blockAnimKey: 'monster-m05-block',
    hurtAnimKey: 'monster-m05-hurt',
    specialAnimKey: 'monster-m05-special',
  },
  monster_m06: {
    sheetKey: 'monster-m06-action-sheet',
    idleFrame: 0,
    attack1AnimKey: 'monster-m06-attack1',
    attack2AnimKey: 'monster-m06-attack2',
    attackAxeAnimKey: 'monster-m06-attack1',
    attackPunchAnimKey: 'monster-m06-attack2',
    blockAnimKey: 'monster-m06-block',
    hurtAnimKey: 'monster-m06-hurt',
    specialAnimKey: 'monster-m06-special',
  },
  monster_m07: { sheetKey: 'monster-m07-action-sheet', idleFrame: 0, attack1AnimKey: 'monster-m07-attack1', attack2AnimKey: 'monster-m07-attack2', attackAxeAnimKey: 'monster-m07-attack1', attackPunchAnimKey: 'monster-m07-attack2', blockAnimKey: 'monster-m07-block', hurtAnimKey: 'monster-m07-hurt', specialAnimKey: 'monster-m07-special' },
};

export function getGiantActionAnimSpec(unitId: string): GiantActionAnimSpec | undefined {
  const direct = GIANT_ACTION_ANIM_SPECS[unitId];
  if (direct) return direct;
  const variant = GIANT_MONSTER_VARIANT_VISUALS[unitId];
  return variant ? GIANT_ACTION_ANIM_SPECS[variant.baseMonsterId] : undefined;
}

/**
 * 巨機 idle 影格（action sheet frame 0，256x256）實測不透明內容 bbox。
 * 格納庫停泊顯示按內容 bbox 正規化，唔好用成格 frame 尺寸縮放——
 * 否則 g03（內容高 206）會比 g04（244）矮一截、四部機比例唔一致。
 * 2026-12-27 以 PIL alpha bbox 實測；換圖後要重測。
 */
export interface SpriteContentBbox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

export const GIANT_IDLE_CONTENT_BBOX: Readonly<Record<string, SpriteContentBbox>> = {
  giant_g01: { x: 73, y: 26, width: 109, height: 229, frameWidth: 256, frameHeight: 256 },
  giant_g02: { x: 66, y: 19, width: 123, height: 237, frameWidth: 256, frameHeight: 256 },
  giant_g03: { x: 82, y: 50, width: 92, height: 206, frameWidth: 256, frameHeight: 256 },
  giant_g04: { x: 39, y: 12, width: 178, height: 244, frameWidth: 256, frameHeight: 256 },
};

export function getGiantIdleContentBbox(unitId: string): SpriteContentBbox | undefined {
  return GIANT_IDLE_CONTENT_BBOX[unitId];
}

/**
 * 透過 column alpha 投影搵出相鄰角色之間最疏嘅切位，並將跨原格線被切半嘅角色殘片無縫拼返、
 * 過濾細微雜點、等比貼合單格尺寸、水平置中且腳貼底重構為乾淨 spritesheet。
 * 若 Canvas／像素讀取不可用則安全略過，呼叫端透過 resolve*SheetKey 自動 fallback 至原 sheet。
 */
export function ensureCleanGridSpriteSheet(
  textures: Phaser.Textures.TextureManager,
  srcKey: string,
  cleanKey: string,
  cellCount: number
): boolean {
  if (textures.exists(cleanKey)) return true;
  if (!textures.exists(srcKey)) return false;
  if (typeof document === 'undefined' || cellCount < 2) return false;

  try {
    const srcTex = textures.get(srcKey);
    const srcImg = srcTex.getSourceImage() as HTMLImageElement | HTMLCanvasElement | null;
    if (!srcImg) return false;

    const imgW =
      srcImg instanceof HTMLImageElement ? srcImg.naturalWidth || srcImg.width : srcImg.width;
    const imgH =
      srcImg instanceof HTMLImageElement ? srcImg.naturalHeight || srcImg.height : srcImg.height;
    const cellW = Math.floor(imgW / cellCount);
    const cellH = imgH;
    if (cellW < 32 || cellH < 32) return false;

    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = imgW;
    probeCanvas.height = imgH;
    const probeCtx = probeCanvas.getContext('2d');
    if (!probeCtx) return false;
    probeCtx.clearRect(0, 0, imgW, imgH);
    probeCtx.drawImage(srcImg, 0, 0);
    const imgData = probeCtx.getImageData(0, 0, imgW, imgH).data;

    // 1. 計算每欄 alpha > 16 嘅不透明像素數（column alpha 投影）
    const colCount = new Uint16Array(imgW);
    for (let x = 0; x < imgW; x += 1) {
      let opaque = 0;
      for (let y = 0; y < imgH; y += 1) {
        if ((imgData[(y * imgW + x) * 4 + 3] ?? 0) > 16) {
          opaque += 1;
        }
      }
      colCount[x] = opaque;
    }

    // 2. 以滑動平均視窗平滑投影，區分真正嘅角色間空隙與原格線誤切產生嘅狹窄縫隙
    const winR = Math.max(4, Math.min(10, Math.floor(cellW * 0.045)));
    const smoothDensity = new Float32Array(imgW);
    for (let x = 0; x < imgW; x += 1) {
      const lo = Math.max(0, x - winR);
      const hi = Math.min(imgW - 1, x + winR);
      let sum = 0;
      for (let j = lo; j <= hi; j += 1) {
        sum += colCount[j] ?? 0;
      }
      smoothDensity[x] = sum / (hi - lo + 1);
    }

    // 3. 搵出 cellCount - 1 個最疏切位 cuts[1..cellCount-1]
    const cuts: number[] = new Array<number>(cellCount + 1);
    cuts[0] = 0;
    cuts[cellCount] = imgW;

    for (let k = 1; k < cellCount; k += 1) {
      const nominal = k * cellW;
      const prevCut = cuts[k - 1] ?? 0;
      const searchMin = Math.max(
        prevCut + Math.floor(cellW * 0.45),
        nominal - Math.floor(cellW * 0.42)
      );
      const searchMax = Math.min(
        imgW - Math.floor(cellW * 0.45) * (cellCount - k),
        nominal + Math.floor(cellW * 0.42)
      );
      if (searchMin >= searchMax) {
        cuts[k] = nominal;
        continue;
      }

      let minScore = Number.POSITIVE_INFINITY;
      for (let x = searchMin; x <= searchMax; x += 1) {
        const score = (smoothDensity[x] ?? 0) * 4 + (colCount[x] ?? 0);
        if (score < minScore) {
          minScore = score;
        }
      }

      // 喺最低密度谷底中揀最闊連續谷段嘅中點，避免貼近任一角色邊緣
      const valleyTol = minScore + 0.5;
      let bestCenter = nominal;
      let bestWidth = -1;
      let bestDistToNominal = Number.POSITIVE_INFINITY;
      let runStart = -1;
      for (let x = searchMin; x <= searchMax + 1; x += 1) {
        const inValley =
          x <= searchMax && (smoothDensity[x] ?? 0) * 4 + (colCount[x] ?? 0) <= valleyTol;
        if (inValley && runStart < 0) {
          runStart = x;
        } else if (!inValley && runStart >= 0) {
          const runEnd = x - 1;
          const runWidth = runEnd - runStart + 1;
          const center = Math.floor((runStart + runEnd) / 2);
          const dist = Math.abs(center - nominal);
          if (
            runWidth > bestWidth ||
            (runWidth === bestWidth && dist < bestDistToNominal)
          ) {
            bestWidth = runWidth;
            bestCenter = center;
            bestDistToNominal = dist;
          }
          runStart = -1;
        }
      }
      cuts[k] = bestCenter;
    }

    const cleanTex = textures.createCanvas(cleanKey, cellCount * cellW, cellH);
    if (!cleanTex) return false;
    const destCtx = cleanTex.getContext();
    destCtx.imageSmoothingEnabled = false;
    destCtx.clearRect(0, 0, cellCount * cellW, cellH);

    interface HorizontalSpan {
      start: number;
      end: number;
      opaquePixels: number;
    }

    const crossesNominalBoundary = (gapStart: number, gapEnd: number): boolean => {
      for (let m = 1; m < cellCount; m += 1) {
        const boundary = m * cellW;
        if (boundary >= gapStart - 14 && boundary <= gapEnd + 14) {
          return true;
        }
      }
      return false;
    };

    for (let i = 0; i < cellCount; i += 1) {
      const sliceStart = cuts[i] ?? i * cellW;
      const sliceEnd = cuts[i + 1] ?? (i + 1) * cellW;

      // 收集本角色區段內全部水平不透明片段
      const rawSpans: HorizontalSpan[] = [];
      let inSpan = false;
      let spanStart = sliceStart;
      let spanPixels = 0;
      for (let x = sliceStart; x < sliceEnd; x += 1) {
        const cnt = colCount[x] ?? 0;
        if (cnt > 0) {
          if (!inSpan) {
            inSpan = true;
            spanStart = x;
            spanPixels = cnt;
          } else {
            spanPixels += cnt;
          }
        } else if (inSpan) {
          rawSpans.push({ start: spanStart, end: x - 1, opaquePixels: spanPixels });
          inSpan = false;
          spanPixels = 0;
        }
      }
      if (inSpan) {
        rawSpans.push({ start: spanStart, end: sliceEnd - 1, opaquePixels: spanPixels });
      }

      // 合併 <= 3px 嘅細小自然間隙
      const merged: HorizontalSpan[] = [];
      for (const sp of rawSpans) {
        const prev = merged[merged.length - 1];
        if (prev && sp.start - prev.end <= 4) {
          prev.end = sp.end;
          prev.opaquePixels += sp.opaquePixels;
        } else {
          merged.push({ start: sp.start, end: sp.end, opaquePixels: sp.opaquePixels });
        }
      }

      // 過濾離群極細雜點（< 16 像素且非唯一片段）
      const filtered =
        merged.length > 1 ? merged.filter((sp) => sp.opaquePixels >= 16) : merged;
      const spans = filtered.length > 0 ? filtered : merged;

      if (spans.length === 0) {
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
        cleanTex.add(i, 0, i * cellW, 0, cellW, cellH);
        continue;
      }

      // 決定相鄰片段是否跨原格線被切開：若是則緊密拼接（消除切縫），否則保留原相對間距
      const stitchedParts: Array<{ srcX: number; srcW: number; gapBefore: number }> = [];
      let totalContentW = 0;
      for (let si = 0; si < spans.length; si += 1) {
        const cur = spans[si]!;
        const w = cur.end - cur.start + 1;
        let gapBefore = 0;
        if (si > 0) {
          const prev = spans[si - 1]!;
          const rawGap = cur.start - prev.end - 1;
          gapBefore = crossesNominalBoundary(prev.end, cur.start) ? 0 : rawGap;
        }
        stitchedParts.push({ srcX: cur.start, srcW: w, gapBefore });
        totalContentW += gapBefore + w;
      }

      // 掃描所有保留片段嘅垂直 tight bounding box
      let minY = cellH - 1;
      let maxY = 0;
      for (const sp of spans) {
        for (let x = sp.start; x <= sp.end; x += 1) {
          for (let y = 0; y < minY; y += 1) {
            if ((imgData[(y * imgW + x) * 4 + 3] ?? 0) > 16) {
              minY = y;
              break;
            }
          }
          for (let y = cellH - 1; y > maxY; y -= 1) {
            if ((imgData[(y * imgW + x) * 4 + 3] ?? 0) > 16) {
              maxY = y;
              break;
            }
          }
        }
      }
      if (maxY < minY) {
        minY = 0;
        maxY = cellH - 1;
      }

      const contentH = maxY - minY + 1;
      const padX = 2;
      const padTop = 2;
      const scale = Math.min(
        1,
        (cellW - padX * 2) / Math.max(1, totalContentW),
        (cellH - padTop) / Math.max(1, contentH)
      );
      const drawTotalW = Math.max(1, Math.round(totalContentW * scale));
      const drawH = Math.max(1, Math.round(contentH * scale));
      const destY = cellH - drawH;
      let curX = i * cellW + Math.floor((cellW - drawTotalW) / 2);

      for (const part of stitchedParts) {
        curX += Math.round(part.gapBefore * scale);
        const partDrawW = Math.max(1, Math.round(part.srcW * scale));
        destCtx.drawImage(
          probeCanvas,
          part.srcX,
          minY,
          part.srcW,
          contentH,
          curX,
          destY,
          partDrawW,
          drawH
        );
        curX += partDrawW;
      }

      cleanTex.add(i, 0, i * cellW, 0, cellW, cellH);
    }

    cleanTex.refresh();
    cleanTex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    return true;
  } catch {
    return false;
  }
}

/**
 * 統一重構存在跨格切幀問題嘅角色／怪獸精靈表：
 * - roster-r1-villains-sheet（5x 192x192）
 * - roster-r1-heroes-sheet（5x 192x192，修復翠嶽巨人跨格殘片與雜點）
 * - giant-monsters-sheet（4x 256x256，修復怪獸吻部／巨鉗跨格切縫）
 * （giant-robots-sheet 4 格完整無跨格問題，保持原樣不改動）
 */
export function ensureCleanRosterSheets(textures: Phaser.Textures.TextureManager): void {
  ensureCleanGridSpriteSheet(textures, R1_VILLAINS_SHEET_KEY, R1_VILLAINS_CLEAN_SHEET_KEY, 5);
  ensureCleanGridSpriteSheet(textures, R1_HEROES_SHEET_KEY, R1_HEROES_CLEAN_SHEET_KEY, 5);
  ensureCleanGridSpriteSheet(textures, GIANT_MONSTERS_SHEET_KEY, GIANT_MONSTERS_CLEAN_SHEET_KEY, 4);
}

export function resolveR1VillainsSheetKey(textures: Phaser.Textures.TextureManager): string {
  return textures.exists(R1_VILLAINS_CLEAN_SHEET_KEY)
    ? R1_VILLAINS_CLEAN_SHEET_KEY
    : R1_VILLAINS_SHEET_KEY;
}

export function resolveR1HeroesSheetKey(textures: Phaser.Textures.TextureManager): string {
  return textures.exists(R1_HEROES_CLEAN_SHEET_KEY)
    ? R1_HEROES_CLEAN_SHEET_KEY
    : R1_HEROES_SHEET_KEY;
}

export function resolveGiantMonstersSheetKey(textures: Phaser.Textures.TextureManager): string {
  return textures.exists(GIANT_MONSTERS_CLEAN_SHEET_KEY)
    ? GIANT_MONSTERS_CLEAN_SHEET_KEY
    : GIANT_MONSTERS_SHEET_KEY;
}

/**
 * LIVELY BASE：基地多樣化人員精靈表（public/assets/sprites/staff-variety-sheet.png, 768x1024, 6欄x8行, 128x128 面向右）
 * 行 0 clerk woman, 1 clerk man, 2 medic, 3 engineer, 4 cook, 5 janitor, 6 soldier man, 7 soldier woman；每行 6 幀步行
 */
export const STAFF_VARIETY_SHEET_KEY = 'staff-variety-sheet';
export const STAFF_VARIETY_COLS = 6;
export const STAFF_ENGINEER_SHEET_KEY = 'staff-engineer-sheet';
export const STAFF_ENGINEER_WALK_ANIM_KEY = 'staff-engineer-walk';
export const STAFF_ENGINEER_WORK_ANIM_KEY = 'staff-engineer-work';
export const STAFF_ENGINEER_IDLE_ANIM_KEY = 'staff-engineer-idle';
export const STAFF_ENGINEER_IDLE_FRAME = 6;
export const STAFF_ROLE_IDLE_FRAME = 6;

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

export function getStaffRoleSheetKey(role: StaffVarietyRole): string {
  return `staff-${role}-sheet`;
}

export function isStaffRoleSheetKey(key: string): boolean {
  return /^staff-(clerk_woman|clerk_man|medic|engineer|cook|janitor|soldier_man|soldier_woman)-sheet$/.test(key);
}

function hasStaffRoleSheet(role: StaffVarietyRole, textures?: Phaser.Textures.TextureManager): boolean {
  return !textures || textures.exists(getStaffRoleSheetKey(role));
}

export function getStaffVarietyWalkAnimKey(
  role: StaffVarietyRole,
  textures?: Phaser.Textures.TextureManager
): string {
  if (hasStaffRoleSheet(role, textures)) {
    return `staff-${role}-walk`;
  }
  return `staff-variety-${role}-walk`;
}

export function getStaffVarietyWorkAnimKey(
  role: StaffVarietyRole,
  textures?: Phaser.Textures.TextureManager
): string | null {
  if (hasStaffRoleSheet(role, textures)) {
    return `staff-${role}-work`;
  }
  return null;
}

export function getStaffVarietyIdleAnimKey(
  role: StaffVarietyRole,
  textures?: Phaser.Textures.TextureManager
): string | null {
  if (hasStaffRoleSheet(role, textures)) {
    return `staff-${role}-idle`;
  }
  return null;
}

export function isStaffVarietyAnimatedSheet(textures: Phaser.Textures.TextureManager): boolean {
  if (!textures.exists(STAFF_VARIETY_SHEET_KEY)) return false;
  return textures.get(STAFF_VARIETY_SHEET_KEY).frameTotal > 48;
}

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
 * 解析基地人員貼圖：優先使用 staff-variety-sheet（支援新版 6x8 步行表與舊版單行 fallback），
 * 缺少時自動 fallback 至既有 staff-*-sheet 或程式像素精靈。
 */
export function resolveStaffSpriteVisual(
  textures: Phaser.Textures.TextureManager,
  role: AmbientStaffRole
): ResolvedStaffSpriteVisual {
  const legacyRole = getStaffFallbackLegacyRole(role);
  if (isStaffVarietyRole(role) && textures.exists(getStaffRoleSheetKey(role))) {
    return {
      textureKey: getStaffRoleSheetKey(role),
      frame: STAFF_ROLE_IDLE_FRAME,
      isVarietySheet: true,
      legacyRole,
      useLegacyAiSheet: false,
    };
  }
  if (isStaffVarietyRole(role) && textures.exists(STAFF_VARIETY_SHEET_KEY)) {
    const row = STAFF_VARIETY_FRAME[role];
    const animated = isStaffVarietyAnimatedSheet(textures);
    return {
      textureKey: STAFF_VARIETY_SHEET_KEY,
      frame: animated ? row * STAFF_VARIETY_COLS : row,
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
 * R1 角色 fallback 16-bit 像素精靈與頭像生成器（R2 角色改由 r2ProceduralSprites.ts 生成半寫實程式精靈）
 */
export function generateR1RosterSprites(scene: Phaser.Scene): void {
  for (const spec of R1_VISUAL_SPECS) {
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
