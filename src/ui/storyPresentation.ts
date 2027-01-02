import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import type { FactionId } from '../data/goods';
import {
  getGiantActionAnimSpec,
  getGiantMonsterSheetFrame,
  getGiantRobotSheetFrame,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  getR2HeroSheetFrame,
  getR2VillainSheetFrame,
  GIANT_ROBOTS_SHEET_KEY,
  R2_HEROES_SHEET_KEY,
  R2_VILLAINS_SHEET_KEY,
  resolveGiantMonstersSheetKey,
  resolveR1HeroesSheetKey,
  resolveR1VillainsSheetKey,
} from '../graphics/rosterSprites';
import { audioSystem } from '../systems/audioSystem';
import { isScreenShakeEnabled } from '../systems/screenShake';

const STORY_FONT_FAMILY =
  '"Noto Sans TC", "PingFang TC", "PingFang HK", "Microsoft JhengHei", "Heiti TC", "Noto Sans CJK TC", sans-serif';
const STORY_FONT_WEIGHT = '700';

const CN_CHAPTER_DIGITS: readonly string[] = [
  '',
  '一',
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
  '十',
];

export function formatChapterLabel(missionId: number): string {
  const cn = CN_CHAPTER_DIGITS[missionId];
  return cn ? `第${cn}章` : `第 ${missionId} 章`;
}

// ============================================================================
// 共用型別定義（全部與既有 cutscene:show / transition:chapter 事件向後相容）
// ============================================================================

export interface ChapterTransitionData {
  missionId: number;
  chapterTitle: string;
  missionTitle: string;
  faction: FactionId;
  subtitle?: string;
  briefingText?: string;
}

export interface DialogueShowPayloadObject {
  lines: string[];
  header?: string;
  durationMs?: number;
  speakerSide?: 'ally' | 'enemy';
  unitId?: string;
}

export type DialogueShowPayload = string | DialogueShowPayloadObject;

export interface BossIntroPayload {
  bossId: string;
  bossName: string;
  bossTitle?: string;
  introLine: string;
  weaknessSummary?: string;
  weakPartName?: string;
  signatureSkillSummary?: string;
  portraitTint?: number;
  accentColor?: number;
  isGiantMonster?: boolean;
}

export type PortraitSpec =
  | {
      kind: 'texture';
      key: string;
      frame?: string | number;
      flipX: boolean;
      accentHex: number;
      label: string;
    }
  | {
      kind: 'silhouette';
      label: string;
      roleTag: string;
      accentHex: number;
      isBoss: boolean;
    };

// ============================================================================
// 角色名稱／ID → 現有資產立繪或程式剪影 Fallback 解析器（絕不破圖）
// ============================================================================

const SPEAKER_UNIT_MAP: ReadonlyArray<{
  pattern: RegExp;
  unitId: string;
  side?: 'ally' | 'enemy';
  accentHex?: number;
}> = [
  // R1 正派英雄
  { pattern: /狼牙|鋼爪浪人/, unitId: 'hero_h01', side: 'ally', accentHex: PALETTE_HEX.CYBER_CYAN },
  { pattern: /赤金裝甲|・曜(?![戰])/, unitId: 'hero_h02', side: 'ally', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  { pattern: /蛛影遊俠|・結/, unitId: 'hero_h03', side: 'ally', accentHex: PALETTE_HEX.ROYAL_PURPLE },
  { pattern: /翠嶽巨人|・巖/, unitId: 'hero_h04', side: 'ally', accentHex: PALETTE_HEX.EMERALD_GREEN },
  { pattern: /星盾隊長|・盾/, unitId: 'hero_h05', side: 'ally', accentHex: PALETTE_HEX.CYBER_CYAN },
  // R2 正派英雄
  { pattern: /雷霆戰神|・霆/, unitId: 'hero_h06', side: 'ally', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  { pattern: /秘術法師|・幻/, unitId: 'hero_h07', side: 'ally', accentHex: PALETTE_HEX.AMBER_ORANGE },
  { pattern: /黑豹戰士|・影/, unitId: 'hero_h08', side: 'ally', accentHex: PALETTE_HEX.ROYAL_PURPLE },
  { pattern: /星輝戰姬/, unitId: 'hero_h09', side: 'ally', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  { pattern: /緋紅魔女|・緋/, unitId: 'hero_h10', side: 'ally', accentHex: PALETTE_HEX.CRIMSON_RED },
  // R1 邪派反派
  { pattern: /紫曜暴君|・滅/, unitId: 'villain_v01', accentHex: PALETTE_HEX.ROYAL_PURPLE },
  { pattern: /滑翔妖人|・笑/, unitId: 'villain_v02', accentHex: PALETTE_HEX.EMERALD_GREEN },
  { pattern: /鐵面暴君|・維/, unitId: 'villain_v03', accentHex: PALETTE_HEX.STEEL_GRAY },
  { pattern: /磁力霸主|・磁/, unitId: 'villain_v04', accentHex: PALETTE_HEX.CRIMSON_RED },
  { pattern: /詭計之神|・詐/, unitId: 'villain_v05', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  // R2 邪派反派
  { pattern: /機械主宰/, unitId: 'villain_v06', accentHex: PALETTE_HEX.CRIMSON_RED },
  { pattern: /赤骷統領|・骷/, unitId: 'villain_v07', accentHex: PALETTE_HEX.CRIMSON_RED },
  { pattern: /黑液共生體|・液/, unitId: 'villain_v08', accentHex: PALETTE_HEX.ROYAL_PURPLE },
  { pattern: /血紅共生體|・屠/, unitId: 'villain_v09', accentHex: PALETTE_HEX.CRIMSON_RED },
  { pattern: /黑幫帝王|・金/, unitId: 'villain_v10', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  // 巨大機器人與機師
  { pattern: /黑鋼超級機|鐵雄|泰坦壹號|阿豪/, unitId: 'giant_g01', side: 'ally', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  { pattern: /三體合體機|凌空|星穹戰艦|凱琳/, unitId: 'giant_g02', side: 'ally', accentHex: PALETTE_HEX.CYBER_CYAN },
  { pattern: /五色戰隊|五色護衛|合體機・王|全體巨大機師/, unitId: 'giant_g03', side: 'ally', accentHex: PALETTE_HEX.GOLD_BRIGHT },
  { pattern: /銀紅巨人|明光|光耀巨神|真光/, unitId: 'giant_g04', side: 'ally', accentHex: PALETTE_HEX.CRIMSON_RED },
  // 巨大怪獸 Boss
  { pattern: /鉗手星人|牙獸/, unitId: 'monster_m01', side: 'enemy', accentHex: PALETTE_HEX.CRIMSON_RED },
  { pattern: /火山恐龍獸/, unitId: 'monster_m02', side: 'enemy', accentHex: PALETTE_HEX.AMBER_ORANGE },
  { pattern: /機械怪獸/, unitId: 'monster_m03', side: 'enemy', accentHex: PALETTE_HEX.CYBER_CYAN },
  { pattern: /深海甲殼獸/, unitId: 'monster_m04', side: 'enemy', accentHex: PALETTE_HEX.ROYAL_PURPLE },
  { pattern: /震地結晶獸|・晶/, unitId: 'monster_m05', side: 'enemy', accentHex: PALETTE_HEX.CYBER_CYAN },
  { pattern: /噬核母巢獸|・巢/, unitId: 'monster_m06', side: 'enemy', accentHex: PALETTE_HEX.ROYAL_PURPLE },
];

const ENEMY_SPEAKER_RE =
  /暗影司令|黑曜|鐵牙|影月|赤潮司令|煉獄|赤骸|夜梟|雷穹司令|蒼雷|轟鳴|冰牙|裂岩|霸王司令|鐵幕|機將・煌|統領・蝕|戰神・獄|終焉大帝|零式|四天王|星門督軍|虛空|裂星|白蝕|沉淵|軌道元帥|蒼穹滅|紅蓮|銀壁|紫電|鏡影|暗黑星核神|永夜|赤蝕|蒼凍|金雷|代行者|鉗手星人|火山恐龍獸|機械怪獸|深海甲殼獸|震地結晶獸|噬核母巢獸|牙獸|暴君|妖人|詭計|霸主|共生體|赤骷|機械主宰|黑幫帝王/;

export function isEnemySpeakerName(speaker: string, playerFaction: FactionId): boolean {
  if (!speaker) return false;
  if (playerFaction === 'evil') {
    if (/通訊員・黑咲|總統・血曜|紫曜暴君|磁力霸主/.test(speaker)) return false;
  }
  return ENEMY_SPEAKER_RE.test(speaker);
}

export function resolvePortraitSpec(
  textures: Phaser.Textures.TextureManager,
  speakerName: string,
  side: 'ally' | 'enemy',
  playerFaction: FactionId,
  hintUnitId?: string
): PortraitSpec {
  const cleanName = speakerName.trim() || (side === 'enemy' ? '敵方目標' : '秘密基地通訊');

  // 1. 通訊員立繪優先（小嵐 / 黑咲）
  if (/小嵐/.test(cleanName)) {
    if (textures.exists('portrait-operator-justice')) {
      const tex = textures.get('portrait-operator-justice');
      return {
        kind: 'texture',
        key: 'portrait-operator-justice',
        frame: tex.has('clean') ? 'clean' : undefined,
        flipX: side === 'enemy',
        accentHex: PALETTE_HEX.CYBER_CYAN,
        label: cleanName,
      };
    }
    if (textures.exists('portrait-justice')) {
      return {
        kind: 'texture',
        key: 'portrait-justice',
        flipX: side === 'enemy',
        accentHex: PALETTE_HEX.CYBER_CYAN,
        label: cleanName,
      };
    }
  }
  if (/黑咲/.test(cleanName)) {
    if (textures.exists('portrait-operator-evil')) {
      return {
        kind: 'texture',
        key: 'portrait-operator-evil',
        flipX: side === 'enemy',
        accentHex: PALETTE_HEX.ROYAL_PURPLE,
        label: cleanName,
      };
    }
    if (textures.exists('portrait-evil')) {
      return {
        kind: 'texture',
        key: 'portrait-evil',
        flipX: side === 'enemy',
        accentHex: PALETTE_HEX.ROYAL_PURPLE,
        label: cleanName,
      };
    }
  }

  // 2. 依 speakerName 或 hintUnitId 匹配 R1 / R2 / 巨大機 / 巨大怪獸資產
  let matchedUnitId = hintUnitId;
  let matchedAccent = side === 'enemy' ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.CYBER_CYAN;
  for (let i = 0; i < SPEAKER_UNIT_MAP.length; i += 1) {
    const entry = SPEAKER_UNIT_MAP[i]!;
    if (entry.pattern.test(cleanName)) {
      matchedUnitId = entry.unitId;
      if (entry.accentHex !== undefined) matchedAccent = entry.accentHex;
      break;
    }
  }

  if (matchedUnitId) {
    const r2HeroFrame = getR2HeroSheetFrame(matchedUnitId);
    const r2VillainFrame = getR2VillainSheetFrame(matchedUnitId);
    if (r2HeroFrame !== undefined || r2VillainFrame !== undefined) {
      const portraitKey = `portrait-${matchedUnitId}`;
      if (textures.exists(portraitKey)) {
        return {
          kind: 'texture',
          key: portraitKey,
          flipX: false,
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      if (r2HeroFrame !== undefined && textures.exists(R2_HEROES_SHEET_KEY)) {
        return {
          kind: 'texture',
          key: R2_HEROES_SHEET_KEY,
          frame: r2HeroFrame,
          flipX: side === 'enemy',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      if (r2VillainFrame !== undefined && textures.exists(R2_VILLAINS_SHEET_KEY)) {
        return {
          kind: 'texture',
          key: R2_VILLAINS_SHEET_KEY,
          frame: r2VillainFrame,
          flipX: side === 'ally',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
    }

    const r1HeroFrame = getR1HeroSheetFrame(matchedUnitId);
    if (r1HeroFrame !== undefined) {
      const key = resolveR1HeroesSheetKey(textures);
      if (textures.exists(key)) {
        return {
          kind: 'texture',
          key,
          frame: r1HeroFrame,
          flipX: side === 'enemy',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      if (textures.exists(`portrait-${matchedUnitId}`)) {
        return {
          kind: 'texture',
          key: `portrait-${matchedUnitId}`,
          flipX: side === 'enemy',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
    }

    const r1VillainFrame = getR1VillainSheetFrame(matchedUnitId);
    if (r1VillainFrame !== undefined) {
      const key = resolveR1VillainsSheetKey(textures);
      if (textures.exists(key)) {
        return {
          kind: 'texture',
          key,
          frame: r1VillainFrame,
          flipX: side === 'ally',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      if (textures.exists(`portrait-${matchedUnitId}`)) {
        return {
          kind: 'texture',
          key: `portrait-${matchedUnitId}`,
          flipX: side === 'ally',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
    }

    const giantRobotFrame = getGiantRobotSheetFrame(matchedUnitId);
    if (giantRobotFrame !== undefined) {
      if (textures.exists(GIANT_ROBOTS_SHEET_KEY)) {
        return {
          kind: 'texture',
          key: GIANT_ROBOTS_SHEET_KEY,
          frame: giantRobotFrame,
          flipX: side === 'enemy',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      if (textures.exists('hero-mech-sheet')) {
        return {
          kind: 'texture',
          key: 'hero-mech-sheet',
          frame: 0,
          flipX: side === 'enemy',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
    }

    const giantMonsterFrame = getGiantMonsterSheetFrame(matchedUnitId);
    if (giantMonsterFrame !== undefined) {
      const mActionSpec = getGiantActionAnimSpec(matchedUnitId);
      if (mActionSpec && textures.exists(mActionSpec.sheetKey)) {
        return {
          kind: 'texture',
          key: mActionSpec.sheetKey,
          frame: mActionSpec.idleFrame,
          flipX: side === 'ally',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      const key = resolveGiantMonstersSheetKey(textures);
      if (textures.exists(key)) {
        return {
          kind: 'texture',
          key,
          frame: giantMonsterFrame,
          flipX: side === 'ally',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
      if (textures.exists('enemy-mech-sheet')) {
        return {
          kind: 'texture',
          key: 'enemy-mech-sheet',
          frame: 0,
          flipX: side === 'ally',
          accentHex: matchedAccent,
          label: cleanName,
        };
      }
    }
  }

  // 3. 博士與作業員使用基地人員精靈表
  if (/林教授|陳助手|教授/.test(cleanName)) {
    if (textures.exists('staff-scientist-sheet')) {
      return {
        kind: 'texture',
        key: 'staff-scientist-sheet',
        frame: 0,
        flipX: side === 'enemy',
        accentHex: PALETTE_HEX.CYBER_CYAN,
        label: cleanName,
      };
    }
  }
  if (/作業員|阿強|阿輝/.test(cleanName)) {
    if (textures.exists('staff-worker-sheet')) {
      return {
        kind: 'texture',
        key: 'staff-worker-sheet',
        frame: 0,
        flipX: side === 'enemy',
        accentHex: PALETTE_HEX.AMBER_ORANGE,
        label: cleanName,
      };
    }
  }

  // 4. 沒有獨立立繪／精靈嘅角色（司令・雷歐、初陣五色英雄、各章節敵方司令與中Boss 等）→ 程式色塊剪影＋名字 Fallback
  const isBoss =
    side === 'enemy' ||
    /司令|大帝|督軍|元帥|星核神|天王|中Boss/.test(cleanName);
  const roleTag = /司令|大帝|督軍|元帥|星核神|總統/.test(cleanName)
    ? side === 'enemy'
      ? 'ENEMY BOSS'
      : 'COMMANDER'
    : /騎士|拳師|遊俠|衛士|鐵衛/.test(cleanName)
      ? 'HERO UNIT'
      : /結局|後記/.test(cleanName)
        ? 'ARCHIVE'
        : side === 'enemy'
          ? 'HOSTILE'
          : playerFaction === 'evil'
            ? 'EVIL HQ'
            : 'BASE HQ';
  const fallbackAccent =
    side === 'enemy'
      ? /永夜|虛空|黑曜|蝕/.test(cleanName)
        ? PALETTE_HEX.ROYAL_PURPLE
        : PALETTE_HEX.CRIMSON_RED
      : /雷歐|零|烈/.test(cleanName)
        ? PALETTE_HEX.GOLD_BRIGHT
        : PALETTE_HEX.CYBER_CYAN;

  return {
    kind: 'silhouette',
    label: cleanName,
    roleTag,
    accentHex: fallbackAccent,
    isBoss,
  };
}

// ============================================================================
// 共用工業金屬繪製工具（沿用 UIScene 既有沉穩色調與鉚釘／警示條風格）
// ============================================================================

function drawStoryMetalPanel(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  baseColor: number,
  accentBorder: number,
  hazardColor: number,
  alpha = 0.96
): void {
  g.fillStyle(baseColor, alpha);
  g.fillRect(x, y, w, h);

  // 頂部金屬受光帶
  g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.16);
  g.fillRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(2, Math.floor(h * 0.3)));

  // 斜面高光（上／左）
  g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.8);
  g.fillRect(x + 1, y + 1, Math.max(0, w - 2), 1);
  g.fillRect(x + 1, y + 1, 1, Math.max(0, h - 2));

  // 斜面暗部（下／右）
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
  g.fillRect(x + 1, y + h - 2, Math.max(0, w - 2), 1);
  g.fillRect(x + w - 2, y + 1, 1, Math.max(0, h - 2));

  g.lineStyle(1, PALETTE_HEX.VOID_BLACK, 1);
  g.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));
  g.lineStyle(1.5, accentBorder, 0.9);
  g.strokeRect(x + 2.5, y + 2.5, Math.max(0, w - 5), Math.max(0, h - 5));

  // 頂部工業警示條
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
  g.fillRect(x + 4, y + 4, Math.max(0, w - 8), 5);
  g.fillStyle(hazardColor, 0.92);
  for (let sx = 0; sx < w - 8; sx += 14) {
    const segW = Math.min(7, w - 8 - sx);
    if (segW > 0) g.fillRect(x + 4 + sx, y + 4, segW, 5);
  }

  // 四角鉚釘
  const rivets: readonly [number, number][] = [
    [x + 8, y + 14],
    [x + w - 10, y + 14],
    [x + 8, y + h - 10],
    [x + w - 10, y + h - 10],
  ];
  for (let i = 0; i < rivets.length; i += 1) {
    const pt = rivets[i]!;
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
    g.fillRect(pt[0], pt[1], 4, 4);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.fillRect(pt[0], pt[1], 3, 3);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.95);
    g.fillRect(pt[0], pt[1], 1, 1);
  }
}

function drawStoryRecessedWell(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.94);
  g.fillRect(x, y, w, h);
  g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.22);
  for (let sy = y + 4; sy < y + h - 3; sy += 4) {
    g.fillRect(x + 2, sy, w - 4, 1);
  }
  g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.78);
  g.fillRect(x + 1, y + h - 1, w - 1, 1);
  g.fillRect(x + w - 1, y + 1, 1, h - 1);
}

/**
 * 程式繪製角色色塊剪影（缺圖或未製作專屬立繪角色嘅保證 Fallback，唔會破圖）
 */
function drawProceduralSilhouette(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  w: number,
  h: number,
  accentHex: number,
  isBoss: boolean
): void {
  g.clear();
  const halfW = w * 0.5;
  const halfH = h * 0.5;

  // 深色漸層質感背板
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.96);
  g.fillRect(cx - halfW, cy - halfH, w, h);
  g.fillStyle(accentHex, 0.16);
  g.fillRect(cx - halfW + 4, cy - halfH + 4, w - 8, h - 8);

  // 背景斜向裝飾線
  g.lineStyle(1, accentHex, 0.26);
  g.lineBetween(cx - halfW + 8, cy + halfH - 22, cx + halfW - 8, cy - halfH + 14);
  g.lineBetween(cx - halfW + 8, cy + halfH - 6, cx + halfW - 8, cy - halfH + 30);

  // 人物剪影輪廓（頭盔／肩甲／胸甲）
  const silColor = isBoss ? 0x160c1d : PALETTE_HEX.DEEP_NAVY;
  g.fillStyle(silColor, 1);
  // 肩部與胸甲梯形
  const shoulderW = isBoss ? w * 0.42 : w * 0.34;
  const waistW = isBoss ? w * 0.28 : w * 0.24;
  g.fillPoints(
    [
      new Phaser.Geom.Point(cx - shoulderW, cy + halfH - 20),
      new Phaser.Geom.Point(cx - waistW, cy + 4),
      new Phaser.Geom.Point(cx + waistW, cy + 4),
      new Phaser.Geom.Point(cx + shoulderW, cy + halfH - 20),
    ],
    true
  );
  // 頭部與角飾
  const headR = isBoss ? w * 0.17 : w * 0.15;
  const headY = cy - h * 0.13;
  g.fillCircle(cx, headY, headR);

  // 邊緣輪廓光（Rim Light）
  g.lineStyle(2, accentHex, 0.92);
  g.strokeCircle(cx, headY, headR);
  if (isBoss) {
    // Boss 雙角／肩刺剪影
    g.fillStyle(accentHex, 0.9);
    g.fillTriangle(cx - headR * 0.7, headY - headR * 0.5, cx - headR * 1.45, headY - headR * 1.35, cx - headR * 0.2, headY - headR * 0.95);
    g.fillTriangle(cx + headR * 0.7, headY - headR * 0.5, cx + headR * 1.45, headY - headR * 1.35, cx + headR * 0.2, headY - headR * 0.95);
  } else {
    // 英雄護目鏡／天線飾條
    g.fillStyle(accentHex, 0.9);
    g.fillTriangle(cx - headR * 0.2, headY - headR, cx, headY - headR * 1.55, cx + headR * 0.2, headY - headR);
  }

  // 發光雙眼／護目鏡高光
  g.fillStyle(isBoss ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT, 1);
  if (isBoss) {
    g.fillTriangle(cx - headR * 0.62, headY - 2, cx - headR * 0.14, headY + 2, cx - headR * 0.55, headY + 5);
    g.fillTriangle(cx + headR * 0.62, headY - 2, cx + headR * 0.14, headY + 2, cx + headR * 0.55, headY + 5);
  } else {
    g.fillRect(cx - headR * 0.58, headY - 2, headR * 1.16, 5);
  }

  // 底部名字牌底條
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.88);
  g.fillRect(cx - halfW + 3, cy + halfH - 22, w - 6, 19);
  g.fillStyle(accentHex, 0.9);
  g.fillRect(cx - halfW + 3, cy + halfH - 23, w - 6, 2);
}

function configureCrispText(txt: Phaser.GameObjects.Text): Phaser.GameObjects.Text {
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  txt.setResolution(dpr);
  txt.setShadow(0, 1, PALETTE.VOID_BLACK, 2, false, true);
  txt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return txt;
}

// ============================================================================
// 1. 章節過場演出（黑幕淡入淡出＋第X章標題卡＋氛圍副題＋打字機簡報＋點擊／按鍵跳過）
// ============================================================================

const CHAPTER_CARD_W = 640;
const CHAPTER_CARD_H = 278;

export class ChapterTransitionOverlay {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly veil: Phaser.GameObjects.Rectangle;
  private readonly card: Phaser.GameObjects.Container;
  private readonly chrome: Phaser.GameObjects.Graphics;
  private readonly headerText: Phaser.GameObjects.Text;
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly subtitleText: Phaser.GameObjects.Text;
  private readonly briefingText: Phaser.GameObjects.Text;
  private readonly hintText: Phaser.GameObjects.Text;

  private active = false;
  private closing = false;
  private fullBriefing = '';
  private charIndex = 0;
  private charAccumMs = 0;
  private readonly msPerChar = 14;
  private typingDone = false;
  private holdElapsedMs = 0;
  private readonly holdAfterTypeMs = 1900;
  private onCompleteCb: (() => void) | null = null;

  constructor(scene: Phaser.Scene, depth = 10080) {
    this.scene = scene;
    const sw = scene.scale.width;
    const sh = scene.scale.height;

    this.container = scene.add.container(sw * 0.5, sh * 0.5).setDepth(depth).setVisible(false);

    this.veil = scene.add
      .rectangle(0, 0, sw + 120, sh + 120, PALETTE_HEX.VOID_BLACK, 0.94)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.veil.on('pointerdown', () => {
      this.skipOrAdvance();
    });

    this.card = scene.add.container(0, 0);
    this.chrome = scene.add.graphics();

    this.headerText = configureCrispText(
      scene.add
        .text(0, -104, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '15px',
          color: PALETTE.CYBER_CYAN,
          letterSpacing: 1.5,
        })
        .setOrigin(0.5, 0.5)
    );

    this.titleText = configureCrispText(
      scene.add
        .text(0, -64, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '28px',
          color: PALETTE.GOLD_BRIGHT,
          letterSpacing: 1.4,
        })
        .setOrigin(0.5, 0.5)
    );

    this.subtitleText = configureCrispText(
      scene.add
        .text(0, -24, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '15px',
          color: PALETTE.SILVER_MIST,
          letterSpacing: 0.6,
          align: 'center',
          wordWrap: { width: CHAPTER_CARD_W - 64 },
        })
        .setOrigin(0.5, 0.5)
    );

    this.briefingText = configureCrispText(
      scene.add
        .text(-CHAPTER_CARD_W * 0.5 + 34, 10, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '15px',
          color: PALETTE.PURE_WHITE,
          lineSpacing: 6,
          letterSpacing: 0.4,
          wordWrap: { width: CHAPTER_CARD_W - 68 },
        })
        .setOrigin(0, 0)
    );

    this.hintText = configureCrispText(
      scene.add
        .text(0, CHAPTER_CARD_H * 0.5 - 22, '[ 點擊畫面 或 按 Enter 推進・Esc 跳過 ]', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '12.5px',
          color: PALETTE.SILVER_MIST,
          letterSpacing: 0.6,
        })
        .setOrigin(0.5, 0.5)
    );

    this.card.add([
      this.chrome,
      this.headerText,
      this.titleText,
      this.subtitleText,
      this.briefingText,
      this.hintText,
    ]);
    this.container.add([this.veil, this.card]);
    this.resize(sw, sh);
  }

  public isActive(): boolean {
    return this.active;
  }

  public resize(sw: number, sh: number): void {
    this.container.setPosition(sw * 0.5, sh * 0.5);
    this.veil.setSize(sw + 120, sh + 120);
    const s = Math.min(1, (sw - 28) / (CHAPTER_CARD_W + 24), (sh - 28) / (CHAPTER_CARD_H + 24));
    this.card.setScale(s, s);
  }

  public play(payload: ChapterTransitionData, onComplete?: () => void): void {
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.card);

    this.active = true;
    this.closing = false;
    this.onCompleteCb = onComplete ?? null;

    const isEvil = payload.faction === 'evil';
    const accent = isEvil ? PALETTE_HEX.ROYAL_PURPLE : PALETTE_HEX.CYBER_CYAN;
    const hazard = isEvil ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT;

    this.chrome.clear();
    drawStoryMetalPanel(
      this.chrome,
      -CHAPTER_CARD_W * 0.5,
      -CHAPTER_CARD_H * 0.5,
      CHAPTER_CARD_W,
      CHAPTER_CARD_H,
      PALETTE_HEX.DEEP_NAVY,
      accent,
      hazard,
      0.98
    );
    // 標題與副題分隔金屬線
    this.chrome.fillStyle(accent, 0.55);
    this.chrome.fillRect(-CHAPTER_CARD_W * 0.5 + 24, -42, CHAPTER_CARD_W - 48, 1);
    // 簡報打字機 LCD 內凹槽
    drawStoryRecessedWell(
      this.chrome,
      -CHAPTER_CARD_W * 0.5 + 24,
      0,
      CHAPTER_CARD_W - 48,
      96
    );
    // 底部細警示條
    this.chrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
    this.chrome.fillRect(-CHAPTER_CARD_W * 0.5 + 4, CHAPTER_CARD_H * 0.5 - 8, CHAPTER_CARD_W - 8, 4);
    this.chrome.fillStyle(accent, 0.85);
    for (let sx = 0; sx < CHAPTER_CARD_W - 8; sx += 14) {
      const segW = Math.min(7, CHAPTER_CARD_W - 8 - sx);
      if (segW > 0) {
        this.chrome.fillRect(-CHAPTER_CARD_W * 0.5 + 4 + sx, CHAPTER_CARD_H * 0.5 - 8, segW, 4);
      }
    }

    const chLabel = formatChapterLabel(payload.missionId);
    const chNum = String(payload.missionId).padStart(2, '0');
    const factionTag = isEvil ? '惡方秘密基地作戰' : '正義秘密基地出擊';
    this.headerText
      .setText(`${chLabel} // CHAPTER ${chNum}・${factionTag}`)
      .setColor(isEvil ? PALETTE.AMBER_ORANGE : PALETTE.CYBER_CYAN);
    this.titleText.setText(payload.chapterTitle);
    this.subtitleText.setText(
      payload.subtitle ?? `目標任務：${payload.missionTitle}`
    );

    const rawBrief = (payload.briefingText ?? payload.missionTitle).trim();
    this.fullBriefing = rawBrief ? `■ 作戰簡報：${rawBrief}` : '';
    this.charIndex = 0;
    this.charAccumMs = 0;
    this.typingDone = this.fullBriefing.length === 0;
    this.holdElapsedMs = 0;
    this.briefingText.setText('');
    this.hintText.setText('[ 點擊畫面 或 按 Enter 加速・Esc 跳過 ]');

    audioSystem.playSfx('transition');

    this.container.setVisible(true).setAlpha(0);
    this.card.setPosition(0, -16).setAlpha(0);
    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      duration: 240,
      ease: 'Cubic.easeOut',
    });
    this.scene.tweens.add({
      targets: this.card,
      y: 0,
      alpha: 1,
      duration: 280,
      ease: 'Cubic.easeOut',
    });
  }

  public update(delta: number): void {
    if (!this.active || this.closing) return;

    if (!this.typingDone) {
      this.charAccumMs += delta;
      if (this.charAccumMs >= this.msPerChar) {
        const step = Math.floor(this.charAccumMs / this.msPerChar);
        this.charAccumMs -= step * this.msPerChar;
        this.charIndex = Math.min(this.fullBriefing.length, this.charIndex + step);
        this.briefingText.setText(this.fullBriefing.slice(0, this.charIndex));
        if (this.charIndex >= this.fullBriefing.length) {
          this.typingDone = true;
          this.holdElapsedMs = 0;
          this.hintText.setText('[ 點擊畫面 或 按 Enter 進入戰場 ]');
        }
      }
      return;
    }

    this.holdElapsedMs += delta;
    if (this.holdElapsedMs >= this.holdAfterTypeMs) {
      this.beginFadeOut();
    }
  }

  public skipOrAdvance(): void {
    if (!this.active) return;
    if (!this.typingDone && !this.closing) {
      this.typingDone = true;
      this.charIndex = this.fullBriefing.length;
      this.briefingText.setText(this.fullBriefing);
      this.holdElapsedMs = 0;
      this.hintText.setText('[ 再點一次 或 按 Enter 進入戰場 ]');
      audioSystem.playSfx('click');
      return;
    }
    this.skipImmediate();
  }

  public skipImmediate(): void {
    if (!this.active) return;
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.card);
    this.active = false;
    this.closing = false;
    this.container.setVisible(false);
    const cb = this.onCompleteCb;
    this.onCompleteCb = null;
    if (cb) cb();
  }

  private beginFadeOut(): void {
    if (this.closing || !this.active) return;
    this.closing = true;
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.card);
    this.scene.tweens.add({
      targets: this.card,
      y: 14,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeIn',
    });
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      duration: 300,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.active = false;
        this.closing = false;
        this.container.setVisible(false);
        const cb = this.onCompleteCb;
        this.onCompleteCb = null;
        if (cb) cb();
      },
    });
  }

  public destroy(): void {
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.card);
    this.onCompleteCb = null;
    this.active = false;
    this.container.destroy();
  }
}

// ============================================================================
// 2. 角色立繪對話演出（左右立繪滑入＋說話者高亮放大／非說話者壓暗＋名字牌＋打字機＋推進／跳過）
// ============================================================================

const DIALOGUE_BOX_W = 740;
const DIALOGUE_BOX_H = 148;
const PORTRAIT_SLOT_W = 128;
const PORTRAIT_SLOT_H = 128;
const LEFT_PORTRAIT_REST_X = -DIALOGUE_BOX_W * 0.5 + 82;
const RIGHT_PORTRAIT_REST_X = DIALOGUE_BOX_W * 0.5 - 82;
const PORTRAIT_REST_Y = -DIALOGUE_BOX_H * 0.5 - PORTRAIT_SLOT_H * 0.5 + 10;

interface PortraitSlotView {
  container: Phaser.GameObjects.Container;
  frameGfx: Phaser.GameObjects.Graphics;
  image: Phaser.GameObjects.Image;
  silGfx: Phaser.GameObjects.Graphics;
  silRoleText: Phaser.GameObjects.Text;
  silNameText: Phaser.GameObjects.Text;
  currentSpeakerKey: string;
  shown: boolean;
}

interface QueuedDialogueLine {
  rawText: string;
  speakerName: string;
  bodyText: string;
  side: 'ally' | 'enemy';
  header: string;
  durationMs: number;
  unitId?: string;
}

export class PortraitDialogueOverlay {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly boxChrome: Phaser.GameObjects.Graphics;
  private readonly nameplateBg: Phaser.GameObjects.Graphics;
  private readonly nameplateText: Phaser.GameObjects.Text;
  private readonly headerText: Phaser.GameObjects.Text;
  private readonly bodyText: Phaser.GameObjects.Text;
  private readonly nextHintText: Phaser.GameObjects.Text;
  private readonly skipBtnRect: Phaser.GameObjects.Rectangle;
  private readonly skipBtnText: Phaser.GameObjects.Text;

  private readonly leftSlot: PortraitSlotView;
  private readonly rightSlot: PortraitSlotView;

  private playerFaction: FactionId = 'justice';
  private queue: QueuedDialogueLine[] = [];
  private active = false;
  private fullBody = '';
  private charIndex = 0;
  private charAccumMs = 0;
  private readonly msPerChar = 10;
  private typingDone = false;
  private autoAdvanceRemainMs = 0;
  private currentLineDurationMs = 2400;
  private pulseClockMs = 0;
  private baseY = 0;
  private battleMode = false;
  private lastResizeSw = 1280;
  private lastResizeSh = 720;
  private lastBottomDockH = 54;
  private lastUiOverlayScale = 1;
  private rightReservedPx = 0;
  private readonly baseDepth: number;

  constructor(scene: Phaser.Scene, depth = 10025) {
    this.scene = scene;
    this.baseDepth = depth;
    this.container = scene.add.container(scene.scale.width * 0.5, scene.scale.height - 130);
    this.container.setDepth(depth).setVisible(false);

    this.leftSlot = this.createPortraitSlot(LEFT_PORTRAIT_REST_X, PORTRAIT_REST_Y);
    this.rightSlot = this.createPortraitSlot(RIGHT_PORTRAIT_REST_X, PORTRAIT_REST_Y);

    const hitArea = scene.add
      .rectangle(0, 0, DIALOGUE_BOX_W, DIALOGUE_BOX_H, PALETTE_HEX.VOID_BLACK, 0.001)
      .setInteractive({ useHandCursor: true });
    hitArea.on('pointerover', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) scene.registry.set('pointerOverUI', true);
    });
    hitArea.on('pointerout', (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) scene.registry.set('pointerOverUI', false);
    });
    hitArea.on('pointerdown', () => {
      this.advanceOrComplete();
    });

    this.boxChrome = scene.add.graphics();
    this.nameplateBg = scene.add.graphics();

    this.nameplateText = configureCrispText(
      scene.add
        .text(-DIALOGUE_BOX_W * 0.5 + 24, -DIALOGUE_BOX_H * 0.5 + 24, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '15px',
          color: PALETTE.VOID_BLACK,
          letterSpacing: 0.5,
        })
        .setOrigin(0, 0.5)
    );

    this.headerText = configureCrispText(
      scene.add
        .text(-DIALOGUE_BOX_W * 0.5 + 226, -DIALOGUE_BOX_H * 0.5 + 24, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '13px',
          color: PALETTE.CYBER_CYAN,
          letterSpacing: 0.4,
        })
        .setOrigin(0, 0.5)
    );

    this.skipBtnRect = scene.add
      .rectangle(DIALOGUE_BOX_W * 0.5 - 64, -DIALOGUE_BOX_H * 0.5 + 24, 102, 26, PALETTE_HEX.SLATE_BLUE, 1)
      .setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9)
      .setInteractive({ useHandCursor: true });
    this.skipBtnRect.on('pointerover', () => {
      this.skipBtnRect.setFillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      scene.registry.set('pointerOverUI', true);
    });
    this.skipBtnRect.on('pointerout', () => {
      this.skipBtnRect.setFillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      scene.registry.set('pointerOverUI', false);
    });
    this.skipBtnRect.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.skipAll();
    });

    this.skipBtnText = configureCrispText(
      scene.add
        .text(DIALOGUE_BOX_W * 0.5 - 64, -DIALOGUE_BOX_H * 0.5 + 24, '跳過全部 >>', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '12.5px',
          color: PALETTE.PURE_WHITE,
        })
        .setOrigin(0.5, 0.5)
    );

    this.bodyText = configureCrispText(
      scene.add
        .text(-DIALOGUE_BOX_W * 0.5 + 24, -DIALOGUE_BOX_H * 0.5 + 50, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '16.5px',
          color: PALETTE.PURE_WHITE,
          wordWrap: { width: DIALOGUE_BOX_W - 48 },
          lineSpacing: 7,
          letterSpacing: 0.45,
        })
        .setOrigin(0, 0)
    );

    this.nextHintText = configureCrispText(
      scene.add
        .text(DIALOGUE_BOX_W * 0.5 - 18, DIALOGUE_BOX_H * 0.5 - 15, '▼ 點擊 / Enter 推進', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '12px',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(1, 0.5)
        .setVisible(false)
    );

    this.container.add([
      this.leftSlot.container,
      this.rightSlot.container,
      hitArea,
      this.boxChrome,
      this.nameplateBg,
      this.nameplateText,
      this.headerText,
      this.skipBtnRect,
      this.skipBtnText,
      this.bodyText,
      this.nextHintText,
    ]);
  }

  private createPortraitSlot(x: number, y: number): PortraitSlotView {
    const c = this.scene.add.container(x, y).setVisible(false);
    const frameGfx = this.scene.add.graphics();
    const image = this.scene.add.image(0, 0, 'portrait-justice').setVisible(false);
    const silGfx = this.scene.add.graphics().setVisible(false);
    const silRoleText = configureCrispText(
      this.scene.add
        .text(0, -PORTRAIT_SLOT_H * 0.5 + 12, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '10px',
          color: PALETTE.SILVER_MIST,
          letterSpacing: 0.8,
        })
        .setOrigin(0.5, 0.5)
        .setVisible(false)
    );
    const silNameText = configureCrispText(
      this.scene.add
        .text(0, PORTRAIT_SLOT_H * 0.5 - 12, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '11.5px',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(0.5, 0.5)
        .setVisible(false)
    );
    c.add([frameGfx, image, silGfx, silRoleText, silNameText]);
    return {
      container: c,
      frameGfx,
      image,
      silGfx,
      silRoleText,
      silNameText,
      currentSpeakerKey: '',
      shown: false,
    };
  }

  public setFaction(faction: FactionId): void {
    this.playerFaction = faction;
  }

  public setBattleMode(inBattle: boolean): void {
    if (this.battleMode === inBattle) return;
    this.battleMode = inBattle;
    this.applyResponsiveTransform();
    if (this.active) {
      if (inBattle) {
        this.leftSlot.container.setVisible(false);
        this.rightSlot.container.setVisible(false);
        this.container.setAlpha(0.88);
        if (this.typingDone && this.autoAdvanceRemainMs > 1200) {
          this.autoAdvanceRemainMs = 1200;
        }
      } else {
        this.container.setAlpha(1);
        if (this.leftSlot.shown) this.leftSlot.container.setVisible(true);
        if (this.rightSlot.shown) this.rightSlot.container.setVisible(true);
      }
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public setRightReservedPx(px: number): void {
    const next = Math.max(0, Math.round(px));
    if (this.rightReservedPx === next) return;
    this.rightReservedPx = next;
    this.applyResponsiveTransform();
  }

  public setDepth(depth?: number): void {
    this.container.setDepth(depth ?? this.baseDepth);
  }

  public resize(sw: number, sh: number, bottomDockH: number, uiOverlayScale: number): void {
    this.lastResizeSw = sw;
    this.lastResizeSh = sh;
    this.lastBottomDockH = bottomDockH;
    this.lastUiOverlayScale = uiOverlayScale;
    this.applyResponsiveTransform();
  }

  private applyResponsiveTransform(): void {
    const sw = this.lastResizeSw;
    const sh = this.lastResizeSh;
    const bottomDockH = this.lastBottomDockH;
    const uiOverlayScale = this.lastUiOverlayScale;
    const availW = Math.max(240, sw - 28 - this.rightReservedPx);
    const baseScale = Math.min(uiOverlayScale, Math.max(0.55, availW / DIALOGUE_BOX_W));
    const scale = this.battleMode ? Math.min(baseScale, 0.72) : baseScale;
    this.container.setScale(scale, scale);
    this.baseY = sh - bottomDockH - Math.round((DIALOGUE_BOX_H * 0.5 + 6) * scale);
    const centerX = this.rightReservedPx > 0 ? Math.round(14 + availW * 0.5) : sw * 0.5;
    this.container.setPosition(centerX, this.baseY);
  }

  public enqueue(payload: DialogueShowPayload): void {
    const defaultOp = this.playerFaction === 'evil' ? '通訊員・黑咲' : '通訊員・小嵐';
    let lines: string[];
    let customHeader: string | undefined;
    let durationMs = 3000;
    let forcedSide: 'ally' | 'enemy' | undefined;
    let hintUnitId: string | undefined;

    if (typeof payload === 'string') {
      const trimmed = payload.trim();
      if (!trimmed) return;
      lines = [trimmed];
      durationMs = 2600;
    } else {
      lines = payload.lines.filter((l) => l.trim().length > 0);
      if (lines.length === 0) return;
      customHeader = payload.header;
      durationMs = payload.durationMs ?? 3000;
      forcedSide = payload.speakerSide;
      hintUnitId = payload.unitId;
    }

    this.queue = [];
    const total = lines.length;
    for (let i = 0; i < total; i += 1) {
      const raw = lines[i]!;
      const m = /^【([^】]+)】(.*)$/.exec(raw);
      const speakerName = m?.[1]?.trim() || defaultOp;
      const bodyText = m?.[2]?.trim() || raw;
      const side: 'ally' | 'enemy' =
        forcedSide !== undefined
          ? forcedSide
          : isEnemySpeakerName(speakerName, this.playerFaction)
            ? 'enemy'
            : 'ally';
      const header = customHeader
        ? total > 1
          ? `${customHeader} (${i + 1}/${total})`
          : customHeader
        : side === 'enemy'
          ? '▲ ENEMY INTERCEPT // 敵方通訊'
          : '■ HQ COMMS // 秘密基地通訊';
      this.queue.push({
        rawText: raw,
        speakerName,
        bodyText,
        side,
        header,
        durationMs,
        unitId: hintUnitId,
      });
    }

    // 新對話段重置左右立繪狀態
    this.resetPortraitSlots();
    this.active = true;
    this.playNextLine();
  }

  public advanceOrComplete(): void {
    if (!this.active) return;
    if (!this.typingDone) {
      this.typingDone = true;
      this.charIndex = this.fullBody.length;
      this.bodyText.setText(this.fullBody);
      this.autoAdvanceRemainMs = this.currentLineDurationMs;
      this.nextHintText.setVisible(true);
      audioSystem.playSfx('click');
      return;
    }
    audioSystem.playSfx('click');
    if (this.queue.length > 0) {
      this.playNextLine();
    } else {
      this.closeOverlay();
    }
  }

  public skipAll(): void {
    if (!this.active) return;
    audioSystem.playSfx('click');
    this.closeOverlay();
  }

  public clear(): void {
    this.closeOverlay();
  }

  public update(delta: number): void {
    if (!this.active) return;

    if (!this.typingDone) {
      this.charAccumMs += delta;
      if (this.charAccumMs >= this.msPerChar) {
        const step = Math.floor(this.charAccumMs / this.msPerChar);
        this.charAccumMs -= step * this.msPerChar;
        this.charIndex = Math.min(this.fullBody.length, this.charIndex + step);
        this.bodyText.setText(this.fullBody.slice(0, this.charIndex));
        if (this.charIndex >= this.fullBody.length) {
          this.typingDone = true;
          this.autoAdvanceRemainMs = this.currentLineDurationMs;
          this.nextHintText.setVisible(true);
        }
      }
      return;
    }

    this.pulseClockMs += delta;
    this.nextHintText.setAlpha(0.55 + 0.45 * Math.sin(this.pulseClockMs * 0.008));

    this.autoAdvanceRemainMs -= delta;
    if (this.autoAdvanceRemainMs <= 0) {
      if (this.queue.length > 0) {
        this.playNextLine();
      } else {
        this.closeOverlay();
      }
    }
  }

  private resetPortraitSlots(): void {
    this.leftSlot.shown = false;
    this.leftSlot.currentSpeakerKey = '';
    this.leftSlot.container.setVisible(false);
    this.rightSlot.shown = false;
    this.rightSlot.currentSpeakerKey = '';
    this.rightSlot.container.setVisible(false);
  }

  private playNextLine(): void {
    const line = this.queue.shift();
    if (!line) {
      this.closeOverlay();
      return;
    }

    const isEnemy = line.side === 'enemy';
    const isCrisis =
      isEnemy || /⚠|緊急|💥|直擊|撤退|警報|入侵/.test(line.rawText);

    // 繪製底部工業金屬對話框
    this.boxChrome.clear();
    drawStoryMetalPanel(
      this.boxChrome,
      -DIALOGUE_BOX_W * 0.5,
      -DIALOGUE_BOX_H * 0.5,
      DIALOGUE_BOX_W,
      DIALOGUE_BOX_H,
      isCrisis ? PALETTE_HEX.DEEP_NAVY : PALETTE_HEX.SLATE_BLUE,
      isEnemy ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.CYBER_CYAN,
      isCrisis ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT,
      0.95
    );
    drawStoryRecessedWell(
      this.boxChrome,
      -DIALOGUE_BOX_W * 0.5 + 14,
      -DIALOGUE_BOX_H * 0.5 + 42,
      DIALOGUE_BOX_W - 28,
      DIALOGUE_BOX_H - 54
    );

    // 名字牌（依說話陣營著色）
    const plateCol = isEnemy ? PALETTE_HEX.CRIMSON_RED : PALETTE_HEX.GOLD_BRIGHT;
    this.nameplateBg.clear();
    this.nameplateBg.fillStyle(plateCol, 1);
    this.nameplateBg.fillRect(-DIALOGUE_BOX_W * 0.5 + 14, -DIALOGUE_BOX_H * 0.5 + 12, 198, 24);
    this.nameplateBg.lineStyle(1, PALETTE_HEX.VOID_BLACK, 1);
    this.nameplateBg.strokeRect(-DIALOGUE_BOX_W * 0.5 + 14.5, -DIALOGUE_BOX_H * 0.5 + 12.5, 197, 23);

    this.nameplateText
      .setText(line.speakerName.slice(0, 14))
      .setColor(isEnemy ? PALETTE.PURE_WHITE : PALETTE.VOID_BLACK);
    this.headerText
      .setText(line.header)
      .setColor(isEnemy ? PALETTE.CRIMSON_RED : PALETTE.CYBER_CYAN);

    // 解析並更新左（我方）／右（敵方）立繪
    const activeSlot = isEnemy ? this.rightSlot : this.leftSlot;
    const inactiveSlot = isEnemy ? this.leftSlot : this.rightSlot;
    const restX = isEnemy ? RIGHT_PORTRAIT_REST_X : LEFT_PORTRAIT_REST_X;
    const slideFromX = isEnemy ? restX + 84 : restX - 84;

    const spec = resolvePortraitSpec(
      this.scene.textures,
      line.speakerName,
      line.side,
      this.playerFaction,
      line.unitId
    );
    const speakerChanged = !activeSlot.shown || activeSlot.currentSpeakerKey !== line.speakerName;
    this.applyPortraitToSlot(activeSlot, spec, true);
    activeSlot.currentSpeakerKey = line.speakerName;
    activeSlot.shown = true;

    this.scene.tweens.killTweensOf(activeSlot.container);
    if (this.battleMode) {
      // 戰鬥中自動收起大型立繪並縮小對話框，避免遮擋下半戰場畫面
      this.leftSlot.container.setVisible(false);
      this.rightSlot.container.setVisible(false);
    } else {
      activeSlot.container.setVisible(true);
      if (speakerChanged) {
        activeSlot.container.setPosition(slideFromX, PORTRAIT_REST_Y).setAlpha(0.2).setScale(0.96);
        this.scene.tweens.add({
          targets: activeSlot.container,
          x: restX,
          alpha: 1,
          scaleX: 1.06,
          scaleY: 1.06,
          duration: 180,
          ease: 'Back.easeOut',
        });
      } else {
        this.scene.tweens.add({
          targets: activeSlot.container,
          x: restX,
          alpha: 1,
          scaleX: 1.06,
          scaleY: 1.06,
          duration: 130,
          ease: 'Cubic.easeOut',
        });
      }

      // 非說話者壓暗縮小（保持喺場上形成左右對峙感）
      if (inactiveSlot.shown) {
        this.scene.tweens.killTweensOf(inactiveSlot.container);
        this.dimSlot(inactiveSlot);
        this.scene.tweens.add({
          targets: inactiveSlot.container,
          alpha: 0.62,
          scaleX: 0.92,
          scaleY: 0.92,
          duration: 140,
          ease: 'Cubic.easeOut',
        });
      }
    }

    // 啟動打字機（戰鬥中自動縮短停留時間加快收起）
    this.fullBody = line.bodyText;
    this.charIndex = 0;
    this.charAccumMs = 0;
    this.typingDone = this.fullBody.length === 0;
    const effectiveDuration = this.battleMode
      ? Math.min(line.durationMs, 1350)
      : Math.min(line.durationMs, 2600);
    this.currentLineDurationMs = effectiveDuration;
    this.autoAdvanceRemainMs = effectiveDuration;
    this.pulseClockMs = 0;
    this.bodyText.setText('');
    this.bodyText.setColor(isEnemy || isCrisis ? PALETTE.GOLD_BRIGHT : PALETTE.PURE_WHITE);
    this.nextHintText.setVisible(false);
    this.nextHintText.setText(this.queue.length > 0 ? '▼ 點擊 / Enter 推進下一句' : '▼ 點擊 / Enter 關閉');

    const wasHidden = !this.container.visible;
    this.container.setVisible(true);
    const targetAlpha = this.battleMode ? 0.88 : 1;
    if (wasHidden) {
      this.scene.tweens.killTweensOf(this.container);
      this.container.setAlpha(0).setY(this.baseY + 14);
      this.scene.tweens.add({
        targets: this.container,
        alpha: targetAlpha,
        y: this.baseY,
        duration: 150,
        ease: 'Cubic.easeOut',
      });
    } else {
      this.container.setAlpha(targetAlpha);
    }
  }

  private applyPortraitToSlot(slot: PortraitSlotView, spec: PortraitSpec, highlighted: boolean): void {
    const hw = PORTRAIT_SLOT_W * 0.5;
    const hh = PORTRAIT_SLOT_H * 0.5;
    slot.frameGfx.clear();
    slot.frameGfx.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.95);
    slot.frameGfx.fillRect(-hw, -hh, PORTRAIT_SLOT_W, PORTRAIT_SLOT_H);
    slot.frameGfx.lineStyle(2, highlighted ? spec.accentHex : PALETTE_HEX.STEEL_GRAY, highlighted ? 1 : 0.7);
    slot.frameGfx.strokeRect(-hw + 1, -hh + 1, PORTRAIT_SLOT_W - 2, PORTRAIT_SLOT_H - 2);

    if (spec.kind === 'texture') {
      slot.silGfx.setVisible(false);
      slot.silRoleText.setVisible(false);
      slot.silNameText.setVisible(false);
      if (spec.frame !== undefined) {
        slot.image.setTexture(spec.key, spec.frame);
      } else {
        slot.image.setTexture(spec.key);
      }
      slot.image.setFlipX(spec.flipX);
      const maxDim = PORTRAIT_SLOT_W - 12;
      const srcW = Math.max(1, slot.image.width);
      const srcH = Math.max(1, slot.image.height);
      const fit = Math.min(maxDim / srcW, maxDim / srcH);
      slot.image.setDisplaySize(Math.round(srcW * fit), Math.round(srcH * fit));
      slot.image.clearTint();
      slot.image.setVisible(true);
    } else {
      slot.image.setVisible(false);
      drawProceduralSilhouette(
        slot.silGfx,
        0,
        0,
        PORTRAIT_SLOT_W - 4,
        PORTRAIT_SLOT_H - 4,
        spec.accentHex,
        spec.isBoss
      );
      slot.silGfx.setVisible(true);
      slot.silRoleText.setText(spec.roleTag).setVisible(true);
      slot.silNameText.setText(spec.label.slice(0, 9)).setVisible(true);
    }
  }

  private dimSlot(slot: PortraitSlotView): void {
    if (slot.image.visible) {
      slot.image.setTint(0x6b7488);
    }
  }

  private closeOverlay(): void {
    this.queue = [];
    this.active = false;
    this.typingDone = true;
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.leftSlot.container);
    this.scene.tweens.killTweensOf(this.rightSlot.container);
    this.container.setVisible(false);
    this.resetPortraitSlots();
    this.scene.registry.set('pointerOverUI', false);
  }

  public destroy(): void {
    this.closeOverlay();
    this.container.destroy();
  }
}

// ============================================================================
// 3. Boss 登場演出（全屏紅黑斜紋 WARNING＋震屏＋稱號大字＋立繪／剪影壓場＋登場台詞＋可跳過）
// ============================================================================

const BOSS_STRIPE_STEP = 48;
const BOSS_STRIPE_SPAN = 2600;
const BOSS_BANNER_H = 44;

export class BossIntroOverlay {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly veil: Phaser.GameObjects.Rectangle;
  private readonly topBannerGroup: Phaser.GameObjects.Container;
  private readonly topStripesGfx: Phaser.GameObjects.Graphics;
  private readonly topWarnText: Phaser.GameObjects.Text;
  private readonly botBannerGroup: Phaser.GameObjects.Container;
  private readonly botStripesGfx: Phaser.GameObjects.Graphics;
  private readonly botWarnText: Phaser.GameObjects.Text;

  private readonly stageCard: Phaser.GameObjects.Container;
  private readonly stageChrome: Phaser.GameObjects.Graphics;
  private readonly portraitGroup: Phaser.GameObjects.Container;
  private readonly portraitImage: Phaser.GameObjects.Image;
  private readonly portraitSilGfx: Phaser.GameObjects.Graphics;
  private readonly portraitSilRole: Phaser.GameObjects.Text;
  private readonly portraitSilName: Phaser.GameObjects.Text;
  private readonly bossTitleText: Phaser.GameObjects.Text;
  private readonly bossNameText: Phaser.GameObjects.Text;
  private readonly weaknessText: Phaser.GameObjects.Text;
  private readonly dialogueText: Phaser.GameObjects.Text;
  private readonly skipBtnRect: Phaser.GameObjects.Rectangle;
  private readonly skipBtnText: Phaser.GameObjects.Text;
  private readonly hintText: Phaser.GameObjects.Text;

  private active = false;
  private closing = false;
  private stripeScrollPx = 0;
  private pulseClockMs = 0;
  private fullLine = '';
  private charIndex = 0;
  private charAccumMs = 0;
  private readonly msPerChar = 14;
  private typingDone = false;
  private holdElapsedMs = 0;
  private readonly holdAfterTypeMs = 1700;
  private onCompleteCb: (() => void) | null = null;

  constructor(scene: Phaser.Scene, depth = 10075) {
    this.scene = scene;
    const sw = scene.scale.width;
    const sh = scene.scale.height;

    this.container = scene.add.container(sw * 0.5, sh * 0.5).setDepth(depth).setVisible(false);

    this.veil = scene.add
      .rectangle(0, 0, sw + 160, sh + 160, 0x14040a, 0.86)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.veil.on('pointerdown', () => {
      this.skipOrAdvance();
    });

    // 頂部與底部紅黑斜紋 WARNING 橫幅（預繪一次，update 只位移 x，零配置！）
    this.topBannerGroup = scene.add.container(0, -sh * 0.5 + 54);
    this.topStripesGfx = this.buildHazardStripesGraphics();
    this.topWarnText = configureCrispText(
      scene.add
        .text(0, 0, '⚠ WARNING // BOSS APPROACHING // 強敵登場 ⚠', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '20px',
          color: PALETTE.GOLD_BRIGHT,
          backgroundColor: 'rgba(13, 14, 21, 0.88)',
          padding: { x: 18, y: 4 },
          letterSpacing: 2,
        })
        .setOrigin(0.5, 0.5)
    );
    this.topBannerGroup.add([this.topStripesGfx, this.topWarnText]);

    this.botBannerGroup = scene.add.container(0, sh * 0.5 - 54);
    this.botStripesGfx = this.buildHazardStripesGraphics();
    this.botWarnText = configureCrispText(
      scene.add
        .text(0, 0, '🚨 DANGER // HIGH ENERGY SIGNATURE DETECTED 🚨', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '16px',
          color: PALETTE.CRIMSON_RED,
          backgroundColor: 'rgba(13, 14, 21, 0.88)',
          padding: { x: 16, y: 3 },
          letterSpacing: 1.6,
        })
        .setOrigin(0.5, 0.5)
    );
    this.botBannerGroup.add([this.botStripesGfx, this.botWarnText]);

    // 中央 Boss 壓場舞台卡（760×310）
    this.stageCard = scene.add.container(0, 0);
    this.stageChrome = scene.add.graphics();

    // 左側大型 Boss 立繪／剪影區（208×208）
    this.portraitGroup = scene.add.container(-250, -14);
    this.portraitImage = scene.add.image(0, 0, 'portrait-evil').setVisible(false);
    this.portraitSilGfx = scene.add.graphics().setVisible(false);
    this.portraitSilRole = configureCrispText(
      scene.add
        .text(0, -86, 'BOSS', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '12px',
          color: PALETTE.CRIMSON_RED,
          letterSpacing: 1.5,
        })
        .setOrigin(0.5, 0.5)
        .setVisible(false)
    );
    this.portraitSilName = configureCrispText(
      scene.add
        .text(0, 88, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '14px',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(0.5, 0.5)
        .setVisible(false)
    );
    this.portraitGroup.add([
      this.portraitImage,
      this.portraitSilGfx,
      this.portraitSilRole,
      this.portraitSilName,
    ]);

    // 右側 Boss 稱號、大字名稱、弱點情報與登場台詞框
    this.bossTitleText = configureCrispText(
      scene.add
        .text(-122, -108, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '16px',
          color: PALETTE.CRIMSON_RED,
          letterSpacing: 1.4,
        })
        .setOrigin(0, 0.5)
    );

    this.bossNameText = configureCrispText(
      scene.add
        .text(-122, -62, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '34px',
          color: PALETTE.GOLD_BRIGHT,
          letterSpacing: 1.6,
        })
        .setOrigin(0, 0.5)
    );

    this.weaknessText = configureCrispText(
      scene.add
        .text(-122, -20, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '14px',
          color: PALETTE.CYBER_CYAN,
          letterSpacing: 0.5,
        })
        .setOrigin(0, 0.5)
    );

    this.dialogueText = configureCrispText(
      scene.add
        .text(-110, 14, '', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '16.5px',
          color: PALETTE.PURE_WHITE,
          lineSpacing: 7,
          letterSpacing: 0.4,
          wordWrap: { width: 458 },
        })
        .setOrigin(0, 0)
    );

    this.skipBtnRect = scene.add
      .rectangle(306, -124, 118, 30, PALETTE_HEX.CRIMSON_RED, 1)
      .setStrokeStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 1)
      .setInteractive({ useHandCursor: true });
    this.skipBtnRect.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.skipImmediate();
    });
    this.skipBtnText = configureCrispText(
      scene.add
        .text(306, -124, '跳過演出 >>', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '13px',
          color: PALETTE.GOLD_BRIGHT,
        })
        .setOrigin(0.5, 0.5)
    );

    this.hintText = configureCrispText(
      scene.add
        .text(118, 128, '[ 點擊畫面 或 按 Enter 開戰・Esc 跳過 ]', {
          fontFamily: STORY_FONT_FAMILY,
          fontStyle: STORY_FONT_WEIGHT,
          fontSize: '12.5px',
          color: PALETTE.SILVER_MIST,
        })
        .setOrigin(0.5, 0.5)
    );

    this.stageCard.add([
      this.stageChrome,
      this.portraitGroup,
      this.bossTitleText,
      this.bossNameText,
      this.weaknessText,
      this.dialogueText,
      this.skipBtnRect,
      this.skipBtnText,
      this.hintText,
    ]);

    this.container.add([
      this.veil,
      this.topBannerGroup,
      this.botBannerGroup,
      this.stageCard,
    ]);

    this.resize(sw, sh);
  }

  private buildHazardStripesGraphics(): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics();
    const halfSpan = BOSS_STRIPE_SPAN * 0.5;
    const halfH = BOSS_BANNER_H * 0.5;

    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.96);
    g.fillRect(-halfSpan, -halfH, BOSS_STRIPE_SPAN, BOSS_BANNER_H);

    // 紅黑斜紋平行四邊形
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.95);
    const skew = 22;
    const stripeW = 24;
    for (let x = -halfSpan - BOSS_STRIPE_STEP; x < halfSpan + BOSS_STRIPE_STEP; x += BOSS_STRIPE_STEP) {
      g.fillPoints(
        [
          new Phaser.Geom.Point(x, -halfH),
          new Phaser.Geom.Point(x + stripeW, -halfH),
          new Phaser.Geom.Point(x + stripeW - skew, halfH),
          new Phaser.Geom.Point(x - skew, halfH),
        ],
        true
      );
    }

    // 上下金屬紅線框
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.95);
    g.fillRect(-halfSpan, -halfH, BOSS_STRIPE_SPAN, 3);
    g.fillRect(-halfSpan, halfH - 3, BOSS_STRIPE_SPAN, 3);
    return g;
  }

  public isActive(): boolean {
    return this.active;
  }

  public resize(sw: number, sh: number): void {
    this.container.setPosition(sw * 0.5, sh * 0.5);
    this.veil.setSize(sw + 160, sh + 160);
    const bannerOffset = Math.max(150, sh * 0.5 - 52);
    this.topBannerGroup.setY(-bannerOffset);
    this.botBannerGroup.setY(bannerOffset);
    const s = Math.min(1, (sw - 28) / 780, (sh - 140) / 320);
    this.stageCard.setScale(s, s);
  }

  public play(payload: BossIntroPayload, onComplete?: () => void): void {
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.stageCard);
    this.scene.tweens.killTweensOf(this.portraitGroup);
    this.scene.tweens.killTweensOf(this.bossNameText);

    this.active = true;
    this.closing = false;
    this.onCompleteCb = onComplete ?? null;
    this.stripeScrollPx = 0;
    this.pulseClockMs = 0;

    const accent = payload.accentColor ?? PALETTE_HEX.CRIMSON_RED;
    const cardW = 760;
    const cardH = 304;

    this.stageChrome.clear();
    drawStoryMetalPanel(
      this.stageChrome,
      -cardW * 0.5,
      -cardH * 0.5,
      cardW,
      cardH,
      0x180a16,
      accent,
      PALETTE_HEX.CRIMSON_RED,
      0.97
    );
    // 左側立繪壓場框
    drawStoryRecessedWell(this.stageChrome, -cardW * 0.5 + 22, -120, 216, 216);
    this.stageChrome.lineStyle(2, accent, 0.95);
    this.stageChrome.strokeRect(-cardW * 0.5 + 22, -120, 216, 216);
    // 右側台詞 LCD 槽
    drawStoryRecessedWell(this.stageChrome, -122, 4, 480, 108);

    const spec = resolvePortraitSpec(
      this.scene.textures,
      payload.bossName,
      'enemy',
      'justice',
      payload.bossId
    );
    if (spec.kind === 'texture') {
      this.portraitSilGfx.setVisible(false);
      this.portraitSilRole.setVisible(false);
      this.portraitSilName.setVisible(false);
      if (spec.frame !== undefined) {
        this.portraitImage.setTexture(spec.key, spec.frame);
      } else {
        this.portraitImage.setTexture(spec.key);
      }
      this.portraitImage.setFlipX(spec.flipX);
      if (payload.portraitTint !== undefined) {
        this.portraitImage.setTint(payload.portraitTint);
      } else {
        this.portraitImage.clearTint();
      }
      const maxDim = 200;
      const srcW = Math.max(1, this.portraitImage.width);
      const srcH = Math.max(1, this.portraitImage.height);
      const fit = Math.min(maxDim / srcW, maxDim / srcH);
      this.portraitImage.setDisplaySize(Math.round(srcW * fit), Math.round(srcH * fit));
      this.portraitImage.setVisible(true);
    } else {
      this.portraitImage.setVisible(false);
      drawProceduralSilhouette(this.portraitSilGfx, 0, 0, 208, 208, accent, true);
      this.portraitSilGfx.setVisible(true);
      this.portraitSilRole.setText(payload.isGiantMonster ? 'GIANT BOSS' : 'ENEMY COMMANDER').setVisible(true);
      this.portraitSilName.setText(payload.bossName.slice(0, 12)).setVisible(true);
    }

    this.bossTitleText.setText(
      `▲ ${payload.bossTitle ?? (payload.isGiantMonster ? '超大型威脅目標' : '敵方最高指揮官')}`
    );
    this.bossNameText.setText(payload.bossName);
    const partHint = payload.weakPartName ? `（部位：${payload.weakPartName}）` : '';
    const skillHint = payload.signatureSkillSummary ? `｜特技：${payload.signatureSkillSummary}` : '';
    this.weaknessText.setText(
      payload.weaknessSummary
        ? `🔍 弱點：${payload.weaknessSummary}${partHint}${skillHint}`
        : '⚠ 高威脅目標接近中 — 全體部隊立即戒備！'
    );

    const cleanedLine = payload.introLine.replace(/^【[^】]+】/, '').trim();
    this.fullLine = cleanedLine || '準備迎擊強敵！';
    this.charIndex = 0;
    this.charAccumMs = 0;
    this.typingDone = false;
    this.holdElapsedMs = 0;
    this.dialogueText.setText('');
    this.hintText.setText('[ 點擊畫面 或 按 Enter 推進・Esc 跳過 ]');

    // 警報音效＋震屏
    audioSystem.playAlarm('critical');
    if (isScreenShakeEnabled() && this.scene.cameras?.main) {
      this.scene.cameras.main.shake(380, 0.0085);
    }

    this.container.setVisible(true).setAlpha(0);
    this.stageCard.setAlpha(0);
    this.portraitGroup.setPosition(-330, -14).setScale(1.22);
    this.bossNameText.setAlpha(0).setX(-82);

    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      duration: 180,
      ease: 'Cubic.easeOut',
    });
    this.scene.tweens.add({
      targets: this.stageCard,
      alpha: 1,
      duration: 220,
      ease: 'Cubic.easeOut',
    });
    this.scene.tweens.add({
      targets: this.portraitGroup,
      x: -250,
      scaleX: 1,
      scaleY: 1,
      duration: 280,
      ease: 'Back.easeOut',
    });
    this.scene.tweens.add({
      targets: this.bossNameText,
      x: -122,
      alpha: 1,
      duration: 260,
      delay: 80,
      ease: 'Cubic.easeOut',
    });
  }

  public update(delta: number): void {
    if (!this.active) return;

    // 紅黑斜紋 WARNING 橫幅持續滾動（零配置）
    this.stripeScrollPx = (this.stripeScrollPx + delta * 0.11) % BOSS_STRIPE_STEP;
    this.topStripesGfx.x = -this.stripeScrollPx;
    this.botStripesGfx.x = this.stripeScrollPx - BOSS_STRIPE_STEP;

    this.pulseClockMs += delta;
    const warnAlpha = 0.72 + 0.28 * Math.sin(this.pulseClockMs * 0.012);
    this.topWarnText.setAlpha(warnAlpha);
    this.botWarnText.setAlpha(warnAlpha);

    if (this.closing) return;

    if (!this.typingDone) {
      this.charAccumMs += delta;
      if (this.charAccumMs >= this.msPerChar) {
        const step = Math.floor(this.charAccumMs / this.msPerChar);
        this.charAccumMs -= step * this.msPerChar;
        this.charIndex = Math.min(this.fullLine.length, this.charIndex + step);
        this.dialogueText.setText(this.fullLine.slice(0, this.charIndex));
        if (this.charIndex >= this.fullLine.length) {
          this.typingDone = true;
          this.holdElapsedMs = 0;
          this.hintText.setText('[ 點擊畫面 或 按 Enter 正式開戰！ ]');
        }
      }
      return;
    }

    this.holdElapsedMs += delta;
    if (this.holdElapsedMs >= this.holdAfterTypeMs) {
      this.beginFadeOut();
    }
  }

  public skipOrAdvance(): void {
    if (!this.active) return;
    if (!this.typingDone && !this.closing) {
      this.typingDone = true;
      this.charIndex = this.fullLine.length;
      this.dialogueText.setText(this.fullLine);
      this.holdElapsedMs = 0;
      this.hintText.setText('[ 再點一次 或 按 Enter 正式開戰！ ]');
      audioSystem.playSfx('click');
      return;
    }
    this.skipImmediate();
  }

  public skipImmediate(): void {
    if (!this.active) return;
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.stageCard);
    this.scene.tweens.killTweensOf(this.portraitGroup);
    this.scene.tweens.killTweensOf(this.bossNameText);
    this.active = false;
    this.closing = false;
    this.container.setVisible(false);
    const cb = this.onCompleteCb;
    this.onCompleteCb = null;
    if (cb) cb();
  }

  private beginFadeOut(): void {
    if (this.closing || !this.active) return;
    this.closing = true;
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      duration: 260,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.active = false;
        this.closing = false;
        this.container.setVisible(false);
        const cb = this.onCompleteCb;
        this.onCompleteCb = null;
        if (cb) cb();
      },
    });
  }

  public destroy(): void {
    this.scene.tweens.killTweensOf(this.container);
    this.scene.tweens.killTweensOf(this.stageCard);
    this.scene.tweens.killTweensOf(this.portraitGroup);
    this.scene.tweens.killTweensOf(this.bossNameText);
    this.onCompleteCb = null;
    this.active = false;
    this.container.destroy();
  }
}
