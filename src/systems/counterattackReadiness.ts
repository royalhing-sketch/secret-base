import type { DifficultyId } from '../data/events';
import { getMissionById } from '../data/missions';
import { ALL_ROOMS, RoomId } from '../data/rooms';
import type { EnemyBaseAssaultMode } from '../scenes/EnemyBaseScene';
import type { GiantWeaponInstance } from './giantWeaponSystem';
import type { PersonnelInstance } from './personnelSystem';
import type { RoomInstance } from './roomSystem';

/**
 * 反攻資源門檻與就緒度評估系統
 * 四大門檻：
 * 1. 資金（作戰軍費儲備）
 * 2. 彈藥（軍備彈藥儲備）
 * 3. 部隊狀態（英雄／巨機存活與平均 HP%）
 * 4. 設施完好度（司令室必須建成，且關鍵設施如司令室／格納庫／動力室／保安室／工場受損程度達標）
 */

export type ReadinessItemId = 'funds' | 'ammo' | 'forces' | 'facilities';

export interface CounterattackReadinessItem {
  id: ReadinessItemId;
  label: string;
  met: boolean;
  progressRatio: number; // 0..1
  currentText: string;
  requiredText: string;
  shortfallText: string;
  recoveryHint: string;
}

export interface CounterattackReadinessReport {
  mode: EnemyBaseAssaultMode;
  modeLabel: string;
  ready: boolean;
  readinessPct: number; // 0..100（未全部達標時上限 99）
  metCount: number;
  totalCount: number;
  items: CounterattackReadinessItem[];
  missingLabels: string[];
  primaryRecoveryHint: string;
  summaryLine: string;
}

export interface CounterattackReadinessHudState {
  raid: CounterattackReadinessReport;
  assault: CounterattackReadinessReport;
}

export interface CounterattackReadinessInput {
  missionId: number;
  difficulty: DifficultyId;
  funds: number;
  ammo: number;
  squad: PersonnelInstance[];
  allActiveHeroes: PersonnelInstance[];
  aliveGiants: GiantWeaponInstance[];
  rooms: RoomInstance[];
}

const KEY_FACILITY_TYPES: ReadonlySet<RoomId> = new Set<RoomId>([
  'command',
  'power',
  'hangar',
  'security',
  'factory',
]);

const CRITICAL_FACILITY_TYPES: ReadonlySet<RoomId> = new Set<RoomId>([
  'command',
  'hangar',
]);

interface DifficultyScaleSpec {
  resourceMult: number;
  hpPctOffset: number;
  integrityPctOffset: number;
  minHeroesRaid: number;
  minHeroesAssault: number;
}

const DIFFICULTY_SCALE: Readonly<Record<DifficultyId, DifficultyScaleSpec>> = {
  easy: {
    resourceMult: 0.8,
    hpPctOffset: -5,
    integrityPctOffset: -5,
    minHeroesRaid: 2,
    minHeroesAssault: 2,
  },
  normal: {
    resourceMult: 1.0,
    hpPctOffset: 0,
    integrityPctOffset: 0,
    minHeroesRaid: 2,
    minHeroesAssault: 3,
  },
  hell: {
    resourceMult: 1.2,
    hpPctOffset: 8,
    integrityPctOffset: 5,
    minHeroesRaid: 3,
    minHeroesAssault: 3,
  },
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function roundToHundred(value: number): number {
  return Math.max(100, Math.round(value / 100) * 100);
}

/**
 * 評估單一反攻模式（突襲敵基 counterattack 或 總攻斬首 commander_assault）的四項資源門檻與就緒度。
 */
export function evaluateCounterattackReadiness(
  mode: EnemyBaseAssaultMode,
  input: CounterattackReadinessInput
): CounterattackReadinessReport {
  const mission = getMissionById(input.missionId);
  const diffScale = DIFFICULTY_SCALE[input.difficulty] ?? DIFFICULTY_SCALE.normal;
  const isAssault = mode === 'commander_assault';
  const modeLabel = isAssault ? '總攻斬首' : '突襲敵基';
  const chapterIndex = Math.max(0, mission.id - 1);

  // 1. 資金門檻（隨章節經濟規模與難度縮放）
  const fundsRatioBase = isAssault ? 0.4 : 0.25;
  const reqFunds = roundToHundred(
    mission.startingFunds * fundsRatioBase * diffScale.resourceMult
  );
  const curFunds = Math.max(0, Math.floor(input.funds));
  const fundsMet = curFunds >= reqFunds;
  const fundsGap = Math.max(0, reqFunds - curFunds);
  const fundsItem: CounterattackReadinessItem = {
    id: 'funds',
    label: '作戰資金',
    met: fundsMet,
    progressRatio: clamp01(curFunds / reqFunds),
    currentText: `${curFunds.toLocaleString()}萬`,
    requiredText: `${reqFunds.toLocaleString()}萬`,
    shortfallText: fundsMet ? '達標' : `差 ${fundsGap.toLocaleString()}萬`,
    recoveryHint: '下一步：到右上「地上」建百貨店／旅館賺日收，或按 [K] 迎擊敵襲賺作戰資金',
  };

  // 2. 彈藥門檻（配合工場機關砲彈 +30發／批 產能，隨章節與難度線性縮放）
  const baseAmmo = isAssault ? 25 + chapterIndex * 7 : 15 + chapterIndex * 5;
  const reqAmmo = Math.max(10, Math.min(120, Math.round(baseAmmo * diffScale.resourceMult)));
  const curAmmo = Math.max(0, Math.floor(input.ammo));
  const ammoMet = curAmmo >= reqAmmo;
  const ammoGap = Math.max(0, reqAmmo - curAmmo);
  const hasAnyFactory = input.rooms.some((r) => r.type === 'factory');
  const hasOperationalFactory = input.rooms.some(
    (r) => r.type === 'factory' && r.status === 'operational'
  );
  const ammoRecoveryHint = !hasAnyFactory
    ? '下一步：開右上「建造」在動力室旁起【工場】→ 完工後入「研產→專項生產」產彈'
    : !hasOperationalFactory
      ? '下一步：確保【工場】鄰接動力室通電並完工（可按 +1日）→ 再入「研產→專項生產」產彈'
      : '下一步：開右上「研產→專項生產」排程製造【機關砲彈】或【鐳射電池】補彈';
  const ammoItem: CounterattackReadinessItem = {
    id: 'ammo',
    label: '彈藥補給',
    met: ammoMet,
    progressRatio: clamp01(curAmmo / reqAmmo),
    currentText: `${curAmmo}發`,
    requiredText: `${reqAmmo}發`,
    shortfallText: ammoMet ? '達標' : `差 ${ammoGap}發`,
    recoveryHint: ammoRecoveryHint,
  };

  // 3. 部隊狀態（英雄存活數＋平均 HP%，以及已編巨機存活／HP%）
  const aliveSquadHeroes = input.squad.filter((u) => u.hp > 0);
  const totalHeroes = Math.max(1, input.allActiveHeroes.length);
  const rawMinHeroes = isAssault ? diffScale.minHeroesAssault : diffScale.minHeroesRaid;
  const reqHeroes = Math.max(1, Math.min(totalHeroes, rawMinHeroes));
  const reqForceHpPct = Math.max(
    45,
    Math.min(90, (isAssault ? 75 : 60) + diffScale.hpPctOffset)
  );

  let heroHpSum = 0;
  let heroMaxHpSum = 0;
  for (let i = 0; i < aliveSquadHeroes.length; i += 1) {
    const h = aliveSquadHeroes[i]!;
    heroHpSum += Math.max(0, h.hp);
    heroMaxHpSum += Math.max(1, h.maxHp);
  }
  const heroAvgHpPct =
    heroMaxHpSum > 0 ? Math.round((heroHpSum / heroMaxHpSum) * 100) : 0;

  const deployedGiants = input.aliveGiants.filter((g) => g.deployed && g.hp > 0);
  let giantHpSum = 0;
  let giantMaxHpSum = 0;
  for (let i = 0; i < deployedGiants.length; i += 1) {
    const g = deployedGiants[i]!;
    giantHpSum += Math.max(0, g.hp);
    giantMaxHpSum += Math.max(1, g.maxHp);
  }
  const hasGiants = deployedGiants.length > 0;
  const giantAvgHpPct =
    giantMaxHpSum > 0 ? Math.round((giantHpSum / giantMaxHpSum) * 100) : 100;

  const heroesCountMet = aliveSquadHeroes.length >= reqHeroes;
  const heroHpMet = aliveSquadHeroes.length > 0 && heroAvgHpPct >= reqForceHpPct;
  const giantHpMet = !hasGiants || giantAvgHpPct >= reqForceHpPct;
  const forcesMet = heroesCountMet && heroHpMet && giantHpMet;

  const countRatio = clamp01(aliveSquadHeroes.length / reqHeroes);
  const heroHpRatio = clamp01(heroAvgHpPct / reqForceHpPct);
  const giantHpRatio = hasGiants ? clamp01(giantAvgHpPct / reqForceHpPct) : 1;
  const rawForceProgress = hasGiants
    ? (countRatio + heroHpRatio + giantHpRatio) / 3
    : (countRatio + heroHpRatio) / 2;
  const forceProgress = forcesMet ? 1 : Math.min(0.99, rawForceProgress);

  const forceShortfalls: string[] = [];
  if (!heroesCountMet) {
    forceShortfalls.push(`可戰英雄不足(${aliveSquadHeroes.length}/${reqHeroes})`);
  }
  if (!heroHpMet) {
    forceShortfalls.push(`英雄血量 ${heroAvgHpPct}%<${reqForceHpPct}%`);
  }
  if (!giantHpMet) {
    forceShortfalls.push(`巨機血量 ${giantAvgHpPct}%<${reqForceHpPct}%`);
  }

  const forcesCurrentText = hasGiants
    ? `英雄${aliveSquadHeroes.length}人(${heroAvgHpPct}%)／巨機${deployedGiants.length}架(${giantAvgHpPct}%)`
    : `英雄${aliveSquadHeroes.length}人(${heroAvgHpPct}%)`;

  const forcesItem: CounterattackReadinessItem = {
    id: 'forces',
    label: '部隊狀態',
    met: forcesMet,
    progressRatio: forceProgress,
    currentText: forcesCurrentText,
    requiredText: `≥${reqHeroes}人且均血≥${reqForceHpPct}%`,
    shortfallText: forcesMet ? '達標' : forceShortfalls.join('、'),
    recoveryHint: hasGiants && !giantHpMet
      ? '下一步：巨機留置通電【格納庫】每日回血，英雄去「戰略」按 [M] 休整或起【保健室】療傷'
      : '下一步：去「戰略」按 [M] 休整回血，或到「建造」起【保健室】加速英雄療傷',
  };

  // 4. 設施完好度（必須建成司令室，且關鍵設施如司令室／格納庫／動力室／保安室／工場完好度達標）
  const reqIntegrityPct = Math.max(
    60,
    Math.min(95, (isAssault ? 85 : 75) + diffScale.integrityPctOffset)
  );
  const completedRooms = input.rooms.filter((r) => r.status !== 'constructing');
  const commandRooms = completedRooms.filter((r) => r.type === 'command');
  const hasCommandRoom = commandRooms.length > 0;
  const keyRooms = completedRooms.filter((r) => KEY_FACILITY_TYPES.has(r.type));

  let keyHpSum = 0;
  let keyMaxHpSum = 0;
  let worstCriticalPct = 100;
  let worstCriticalName: string | null = null;
  let damagedKeyCount = 0;

  for (let i = 0; i < keyRooms.length; i += 1) {
    const rm = keyRooms[i]!;
    const maxHp = Math.max(1, rm.maxHp);
    const hp = Math.max(0, rm.hp);
    const pct = Math.round((hp / maxHp) * 100);
    keyHpSum += hp;
    keyMaxHpSum += maxHp;
    if (pct < reqIntegrityPct) {
      damagedKeyCount += 1;
    }
    if (CRITICAL_FACILITY_TYPES.has(rm.type) && pct < worstCriticalPct) {
      worstCriticalPct = pct;
      worstCriticalName = ALL_ROOMS[rm.type].name;
    }
  }

  const keyAvgPct = keyMaxHpSum > 0 ? Math.round((keyHpSum / keyMaxHpSum) * 100) : 0;
  const effectiveIntegrityPct = hasCommandRoom
    ? Math.min(keyAvgPct, worstCriticalPct)
    : 0;
  const facilitiesMet =
    hasCommandRoom &&
    keyAvgPct >= reqIntegrityPct &&
    worstCriticalPct >= reqIntegrityPct;

  let facilityShortfall = '達標';
  let facilityHint = '關鍵設施完好，無需維修';
  if (!hasCommandRoom) {
    facilityShortfall = '尚未建成司令室';
    facilityHint = '下一步：開右上「建造」興建【司令室】作反攻指揮中樞並等完工';
  } else if (worstCriticalPct < reqIntegrityPct && worstCriticalName) {
    facilityShortfall = `${worstCriticalName}受損(${worstCriticalPct}%)`;
    facilityHint = `下一步：揀底欄 [R]修 點擊受損【${worstCriticalName}】及關鍵設施修復`;
  } else if (keyAvgPct < reqIntegrityPct) {
    facilityShortfall = `${damagedKeyCount}間關鍵設施受損(均${keyAvgPct}%)`;
    facilityHint = '下一步：揀底欄 [R]修 點擊受損關鍵設施（司令室／格納庫／動力室等）修復';
  }

  const facilitiesItem: CounterattackReadinessItem = {
    id: 'facilities',
    label: '設施完好',
    met: facilitiesMet,
    progressRatio: facilitiesMet
      ? 1
      : hasCommandRoom
        ? Math.min(0.99, clamp01(effectiveIntegrityPct / reqIntegrityPct))
        : 0,
    currentText: hasCommandRoom ? `${effectiveIntegrityPct}%` : '缺司令室',
    requiredText: `司令室＋完好≥${reqIntegrityPct}%`,
    shortfallText: facilityShortfall,
    recoveryHint: facilityHint,
  };

  const items: CounterattackReadinessItem[] = [
    fundsItem,
    ammoItem,
    forcesItem,
    facilitiesItem,
  ];
  const metCount = items.filter((it) => it.met).length;
  const totalCount = items.length;
  const ready = metCount === totalCount;
  const rawPct = Math.round(
    (items.reduce((acc, it) => acc + it.progressRatio, 0) / totalCount) * 100
  );
  const readinessPct = ready ? 100 : Math.min(99, rawPct);

  const unmetItems = items.filter((it) => !it.met);
  const missingLabels = unmetItems.map((it) => it.label);
  const primaryRecoveryHint =
    unmetItems[0]?.recoveryHint ?? '四項戰備全數達標，可立即發動反攻！';

  const summaryLine = ready
    ? `✅ ${modeLabel}已就緒（100%），四項資源門檻全數達標！`
    : `⛔ ${modeLabel}未就緒（${readinessPct}%）：尚缺 ${missingLabels.join('、')}。${primaryRecoveryHint}。`;

  return {
    mode,
    modeLabel,
    ready,
    readinessPct,
    metCount,
    totalCount,
    items,
    missingLabels,
    primaryRecoveryHint,
    summaryLine,
  };
}

/**
 * 同時評估突襲敵基與總攻斬首兩項反攻入口的就緒度快照（供 HUD 與策略介面使用）。
 */
export function evaluateAllCounterattackReadiness(
  input: CounterattackReadinessInput
): CounterattackReadinessHudState {
  return {
    raid: evaluateCounterattackReadiness('counterattack', input),
    assault: evaluateCounterattackReadiness('commander_assault', input),
  };
}
