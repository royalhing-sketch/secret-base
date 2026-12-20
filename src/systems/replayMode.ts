import type { DifficultyId } from '../data/events';
import type { FactionId } from '../data/goods';
import { createSeededRng } from './mapSystem';

/**
 * 重玩價值系統（REPLAY VALUE）：
 * 1. 隨機地圖種子（可顯示、複製、輸入重玩完全相同地下地質與資源分佈）
 * 2. 每日挑戰（日期固定種子＋詞綴修飾＋繁體中文簡報＋localStorage 完成紀錄）
 * 3. 無盡模式（無限波次強化＋升級 Boss＋本地排行榜紀錄）
 */

export type GameModeId = 'campaign' | 'daily' | 'endless';

export type DailyModifierId =
  | 'iron_vanguard'
  | 'tight_budget'
  | 'no_turrets'
  | 'no_aux_power'
  | 'blitz_assault'
  | 'abundant_grant';

export interface DailyModifierDef {
  id: DailyModifierId;
  name: string;
  tag: string;
  description: string;
  enemyHpMult?: number;
  enemyAtkMult?: number;
  enemySpeedMult?: number;
  enemyFireCooldownMult?: number;
  breachDelayMult?: number;
  startingFundsMult?: number;
  startingFoodDelta?: number;
  rewardMult?: number;
  forbidTurrets?: boolean;
  forbidAuxPower?: boolean;
}

export interface DailyChallengeConfig {
  dateKey: string;
  seedCode: string;
  seedNumeric: number;
  missionId: number;
  title: string;
  briefing: string;
  targetWaves: number;
  modifiers: DailyModifierDef[];
  enemyHpMult: number;
  enemyAtkMult: number;
  enemySpeedMult: number;
  enemyFireCooldownMult: number;
  breachDelayMult: number;
  startingFundsMult: number;
  startingFoodDelta: number;
  rewardMult: number;
  forbidTurrets: boolean;
  forbidAuxPower: boolean;
}

export interface DailyCompletionRecord {
  dateKey: string;
  seedCode: string;
  title: string;
  completedAt: string;
  daysTaken: number;
  wavesCleared: number;
  fundsRemaining: number;
  grade: 'S' | 'A' | 'B' | 'C';
  faction: FactionId;
}

export interface EndlessWaveScaling {
  waveNumber: number;
  hpMult: number;
  atkMult: number;
  speedMult: number;
  fireCooldownMult: number;
  extraTroopers: number;
  extraVillains: number;
  bossCount: number;
  isBossWave: boolean;
  isMilestoneBossWave: boolean;
  bossTitle: string;
  rewardFunds: number;
}

export interface EndlessLeaderboardEntry {
  id: string;
  date: string;
  score: number;
  wavesCleared: number;
  daysSurvived: number;
  bossesDefeated: number;
  seedCode: string;
  faction: FactionId;
  difficulty: DifficultyId;
}

export interface ReplaySaveState {
  gameMode: GameModeId;
  mapSeedCode: string;
  mapSeedNumeric: number;
  dailyDateKey?: string;
  dailyCompleted?: boolean;
  endlessScore?: number;
  endlessBossesDefeated?: number;
  endlessRunRecorded?: boolean;
}

export interface ReplayHudState {
  gameMode: GameModeId;
  mapSeedCode: string;
  dailyChallenge: DailyChallengeConfig;
  dailyCompletedToday: boolean;
  dailyTodayRecord: DailyCompletionRecord | null;
  dailyRecordsCount: number;
  dailyStreak: number;
  endlessScore: number;
  endlessBossesDefeated: number;
  endlessNextWaveTitle: string;
  endlessLeaderboard: EndlessLeaderboardEntry[];
  endlessLastRank: number | null;
}

const DAILY_RECORDS_STORAGE_KEY = 'secret_base_daily_records_v1';
const ENDLESS_LEADERBOARD_STORAGE_KEY = 'secret_base_endless_leaderboard_v1';
const MAX_ENDLESS_LEADERBOARD = 10;

const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const DAILY_PRIMARY_MODIFIERS: readonly DailyModifierDef[] = [
  {
    id: 'iron_vanguard',
    name: '鐵甲先鋒',
    tag: '敵強',
    description: '敵軍血量 ×1.35、攻擊 ×1.20；擊退獎勵 ×1.35',
    enemyHpMult: 1.35,
    enemyAtkMult: 1.2,
    rewardMult: 1.35,
  },
  {
    id: 'tight_budget',
    name: '緊縮財政',
    tag: '少資',
    description: '初始資金 ×0.65；每波擊退獎金 ×1.40',
    startingFundsMult: 0.65,
    rewardMult: 1.4,
  },
  {
    id: 'blitz_assault',
    name: '閃電強攻',
    tag: '急襲',
    description: '敵軍移速與開火加速 ×1.20、破口提早 ×0.80；獎勵 ×1.30',
    enemySpeedMult: 1.2,
    enemyFireCooldownMult: 0.84,
    breachDelayMult: 0.8,
    rewardMult: 1.3,
  },
  {
    id: 'abundant_grant',
    name: '秘密軍費',
    tag: '高壓',
    description: '初始資金 ×1.35、糧食 +200t；但敵軍血量 ×1.45、攻擊 ×1.25',
    startingFundsMult: 1.35,
    startingFoodDelta: 200,
    enemyHpMult: 1.45,
    enemyAtkMult: 1.25,
  },
];

const DAILY_RESTRICTION_MODIFIERS: readonly DailyModifierDef[] = [
  {
    id: 'no_turrets',
    name: '禁用砲台',
    tag: '限制',
    description: '禁止建造地面防禦砲台，純靠英雄小隊與巨大兵器迎擊',
    forbidTurrets: true,
    rewardMult: 1.2,
  },
  {
    id: 'no_aux_power',
    name: '禁輔動力',
    tag: '限制',
    description: '禁止建造輔助動力室，考驗基礎電力與研發排程',
    forbidAuxPower: true,
    rewardMult: 1.15,
  },
];

const DAILY_OPERATION_NAMES: readonly string[] = [
  '地底鐵壁行動',
  '赤紅警報攔截戰',
  '深層脈衝死守',
  '黎明破曉反攻',
  '星核前哨特訓',
  '維港地下防衛線',
  '暗影突圍演習',
  '鋼鐵地脈保衛戰',
];

const ENDLESS_BOSS_TITLES: readonly string[] = [
  '深淵突擊巨獸',
  '熔岩霸王獸',
  '雷穹重裝魔像',
  '暗黑星核毀滅者',
  '終焉帝國超巨神',
];

export function generateRandomSeedCode(): string {
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    if (i === 4) out += '-';
    const idx = Math.floor(Math.random() * SEED_ALPHABET.length);
    out += SEED_ALPHABET[idx] ?? 'X';
  }
  return out;
}

export function normalizeSeedCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  return cleaned.slice(0, 20);
}

/**
 * 確定性 FNV-1a 32-bit 雜湊：確保任何字串種子都會映射到穩定非零數值種子
 */
export function hashSeedString(seedCode: string): number {
  const normalized = normalizeSeedCode(seedCode) || 'SECRETBASE';
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash === 0 ? 0x9e3779b9 : hash >>> 0;
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeForDate(dateKey: string = getTodayDateKey()): DailyChallengeConfig {
  const compactDate = dateKey.replace(/-/g, '');
  const seedCode = `DAILY-${compactDate}`;
  const seedNumeric = hashSeedString(seedCode);
  const rng = createSeededRng(seedNumeric);

  const missionId = 1 + Math.floor(rng() * 4);
  const opName =
    DAILY_OPERATION_NAMES[Math.floor(rng() * DAILY_OPERATION_NAMES.length)] ?? '地底鐵壁行動';
  const primaryMod =
    DAILY_PRIMARY_MODIFIERS[Math.floor(rng() * DAILY_PRIMARY_MODIFIERS.length)] ??
    DAILY_PRIMARY_MODIFIERS[0]!;
  const restrictionMod =
    DAILY_RESTRICTION_MODIFIERS[Math.floor(rng() * DAILY_RESTRICTION_MODIFIERS.length)] ??
    DAILY_RESTRICTION_MODIFIERS[0]!;

  const modifiers: DailyModifierDef[] = [primaryMod, restrictionMod];
  const targetWaves = 4;

  let enemyHpMult = 1;
  let enemyAtkMult = 1;
  let enemySpeedMult = 1;
  let enemyFireCooldownMult = 1;
  let breachDelayMult = 1;
  let startingFundsMult = 1;
  let startingFoodDelta = 0;
  let rewardMult = 1;
  let forbidTurrets = false;
  let forbidAuxPower = false;

  for (const mod of modifiers) {
    if (mod.enemyHpMult !== undefined) enemyHpMult *= mod.enemyHpMult;
    if (mod.enemyAtkMult !== undefined) enemyAtkMult *= mod.enemyAtkMult;
    if (mod.enemySpeedMult !== undefined) enemySpeedMult *= mod.enemySpeedMult;
    if (mod.enemyFireCooldownMult !== undefined) enemyFireCooldownMult *= mod.enemyFireCooldownMult;
    if (mod.breachDelayMult !== undefined) breachDelayMult *= mod.breachDelayMult;
    if (mod.startingFundsMult !== undefined) startingFundsMult *= mod.startingFundsMult;
    if (mod.startingFoodDelta !== undefined) startingFoodDelta += mod.startingFoodDelta;
    if (mod.rewardMult !== undefined) rewardMult *= mod.rewardMult;
    if (mod.forbidTurrets) forbidTurrets = true;
    if (mod.forbidAuxPower) forbidAuxPower = true;
  }

  const modSummary = modifiers.map((m) => `【${m.name}】${m.description}`).join('；');
  const briefing =
    `日期 ${dateKey} 特別指令：以第 ${missionId} 關戰區與固定地質種子展開防衛！` +
    `完成條件：擊破敵方司令 或 連續守住 ${targetWaves} 波敵襲。` +
    `今日詞綴：${modSummary}。`;

  return {
    dateKey,
    seedCode,
    seedNumeric,
    missionId,
    title: `每日挑戰：${opName}`,
    briefing,
    targetWaves,
    modifiers,
    enemyHpMult: Number(enemyHpMult.toFixed(2)),
    enemyAtkMult: Number(enemyAtkMult.toFixed(2)),
    enemySpeedMult: Number(enemySpeedMult.toFixed(2)),
    enemyFireCooldownMult: Number(enemyFireCooldownMult.toFixed(2)),
    breachDelayMult: Number(breachDelayMult.toFixed(2)),
    startingFundsMult: Number(startingFundsMult.toFixed(2)),
    startingFoodDelta,
    rewardMult: Number(rewardMult.toFixed(2)),
    forbidTurrets,
    forbidAuxPower,
  };
}

export function loadDailyRecords(): Record<string, DailyCompletionRecord> {
  try {
    const raw = window.localStorage.getItem(DAILY_RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, DailyCompletionRecord> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const r = v as Partial<DailyCompletionRecord>;
      if (typeof r.dateKey === 'string' && typeof r.seedCode === 'string') {
        out[k] = {
          dateKey: r.dateKey,
          seedCode: r.seedCode,
          title: typeof r.title === 'string' ? r.title : '每日挑戰',
          completedAt: typeof r.completedAt === 'string' ? r.completedAt : '',
          daysTaken: typeof r.daysTaken === 'number' ? r.daysTaken : 1,
          wavesCleared: typeof r.wavesCleared === 'number' ? r.wavesCleared : 0,
          fundsRemaining: typeof r.fundsRemaining === 'number' ? r.fundsRemaining : 0,
          grade: r.grade === 'S' || r.grade === 'A' || r.grade === 'B' || r.grade === 'C' ? r.grade : 'B',
          faction: r.faction === 'evil' ? 'evil' : 'justice',
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveDailyCompletion(
  record: DailyCompletionRecord
): Record<string, DailyCompletionRecord> {
  const records = loadDailyRecords();
  const existing = records[record.dateKey];
  const gradeRank: Record<'S' | 'A' | 'B' | 'C', number> = { S: 4, A: 3, B: 2, C: 1 };
  if (
    !existing ||
    gradeRank[record.grade] > gradeRank[existing.grade] ||
    (gradeRank[record.grade] === gradeRank[existing.grade] &&
      record.daysTaken < existing.daysTaken)
  ) {
    records[record.dateKey] = record;
  }
  try {
    window.localStorage.setItem(DAILY_RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // 忽略儲存空間限制
  }
  return records;
}

export function getDailyStreakCount(
  records: Record<string, DailyCompletionRecord>,
  todayKey: string = getTodayDateKey()
): number {
  let streak = 0;
  const parts = todayKey.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  const cursor = new Date(parts[0]!, parts[1]! - 1, parts[2]!);
  // 若今日未完成，從昨日起算連勝
  if (!records[todayKey]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 365; i += 1) {
    const key = getTodayDateKey(cursor);
    if (!records[key]) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getEndlessWaveScaling(waveNumber: number): EndlessWaveScaling {
  const w = Math.max(1, Math.floor(waveNumber));
  const hpMult = Number(
    (1 + (w - 1) * 0.24 + Math.pow(Math.max(0, w - 4), 1.25) * 0.08).toFixed(2)
  );
  const atkMult = Number(
    (1 + (w - 1) * 0.15 + Math.max(0, w - 5) * 0.04).toFixed(2)
  );
  const speedMult = Number(Math.min(1.45, 1 + (w - 1) * 0.035).toFixed(2));
  const fireCooldownMult = Number(Math.max(0.62, 1 - (w - 1) * 0.03).toFixed(2));
  const extraTroopers = Math.min(4, Math.floor(w / 2));
  const extraVillains = Math.min(3, Math.floor((w + 1) / 3));
  const isMilestoneBossWave = w % 5 === 0;
  const isBossWave = w % 2 === 0 || isMilestoneBossWave;
  const bossCount = isMilestoneBossWave ? (w >= 10 ? 2 : 1) + 1 : isBossWave ? 1 : 0;
  const tier = Math.floor((w - 1) / 5) + 1;
  const baseTitle =
    ENDLESS_BOSS_TITLES[(Math.floor(w / 2) + tier - 1) % ENDLESS_BOSS_TITLES.length] ??
    '深淵突擊巨獸';
  const bossTitle = isMilestoneBossWave
    ? `【終極領主】${baseTitle} MK-${tier}（第 ${w} 波）`
    : isBossWave
      ? `【巨獸首領】${baseTitle} Lv.${tier}（第 ${w} 波）`
      : `無盡強襲第 ${w} 波`;
  const rewardFunds = Math.round(2200 + w * 480 + (isMilestoneBossWave ? 2000 : 0));

  return {
    waveNumber: w,
    hpMult,
    atkMult,
    speedMult,
    fireCooldownMult,
    extraTroopers,
    extraVillains,
    bossCount,
    isBossWave,
    isMilestoneBossWave,
    bossTitle,
    rewardFunds,
  };
}

export function computeEndlessScore(
  wavesCleared: number,
  daysSurvived: number,
  bossesDefeated: number,
  funds: number
): number {
  const safeWaves = Math.max(0, Math.floor(wavesCleared));
  const safeDays = Math.max(1, Math.floor(daysSurvived));
  const safeBosses = Math.max(0, Math.floor(bossesDefeated));
  const safeFunds = Math.max(0, Math.floor(funds));
  return safeWaves * 1000 + safeDays * 150 + safeBosses * 600 + Math.floor(safeFunds / 50);
}

export function loadEndlessLeaderboard(): EndlessLeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(ENDLESS_LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list: EndlessLeaderboardEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Partial<EndlessLeaderboardEntry>;
      if (typeof e.score !== 'number' || typeof e.wavesCleared !== 'number') continue;
      list.push({
        id: typeof e.id === 'string' ? e.id : `el_${list.length}`,
        date: typeof e.date === 'string' ? e.date : '',
        score: Math.max(0, Math.floor(e.score)),
        wavesCleared: Math.max(0, Math.floor(e.wavesCleared)),
        daysSurvived: Math.max(1, Math.floor(e.daysSurvived ?? 1)),
        bossesDefeated: Math.max(0, Math.floor(e.bossesDefeated ?? 0)),
        seedCode: typeof e.seedCode === 'string' ? e.seedCode : 'UNKNOWN',
        faction: e.faction === 'evil' ? 'evil' : 'justice',
        difficulty:
          e.difficulty === 'easy' || e.difficulty === 'hell' ? e.difficulty : 'normal',
      });
    }
    list.sort(
      (a, b) =>
        b.score - a.score ||
        b.wavesCleared - a.wavesCleared ||
        b.daysSurvived - a.daysSurvived
    );
    return list.slice(0, MAX_ENDLESS_LEADERBOARD);
  } catch {
    return [];
  }
}

export function recordEndlessRun(
  entry: Omit<EndlessLeaderboardEntry, 'id' | 'date'>
): { leaderboard: EndlessLeaderboardEntry[]; rank: number; isNewBest: boolean } {
  const existing = loadEndlessLeaderboard();
  const prevBest = existing[0]?.score ?? -1;
  const fullEntry: EndlessLeaderboardEntry = {
    ...entry,
    id: `el_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    date: getTodayDateKey(),
  };
  const merged = [...existing, fullEntry].sort(
    (a, b) =>
      b.score - a.score ||
      b.wavesCleared - a.wavesCleared ||
      b.daysSurvived - a.daysSurvived
  );
  const trimmed = merged.slice(0, MAX_ENDLESS_LEADERBOARD);
  const idx = trimmed.findIndex((e) => e.id === fullEntry.id);
  try {
    window.localStorage.setItem(ENDLESS_LEADERBOARD_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // 忽略儲存空間限制
  }
  return {
    leaderboard: trimmed,
    rank: idx >= 0 ? idx + 1 : 0,
    isNewBest: fullEntry.score > prevBest,
  };
}
