import type { FactionId } from '../data/goods';
import type { PersonnelInstance } from './personnelSystem';
import { HIRING_ROLE_DEFS, HIRING_ROLE_ORDER, type HiringRoleId } from './staffHiring';

/**
 * 批21 四合一生活系統（訓練 / 基地吉祥物 / 招募池 / 地面溫泉強化）
 * 全部支援 SaveDataV1 向下兼容（life 欄位為 optional + 預設值）。
 */

// ==================== 1. 訓練系統（Training） ====================

export type TrainingCourseId = 'combat' | 'special' | 'conditioning';

export interface TrainingCourseDef {
  id: TrainingCourseId;
  name: string;
  shortLabel: string;
  cost: number; // 萬元
  durationHours: number;
  fatigueGain: number;
  heroAtk: number;
  heroDef: number;
  heroMaxHp: number;
  heroSpecial: number;
  heroHeal: number;
  staffRpBonus: number;
  staffRebellionDelta: number;
  description: string;
}

export const TRAINING_COURSES: Readonly<Record<TrainingCourseId, TrainingCourseDef>> = {
  combat: {
    id: 'combat',
    name: '實戰特訓',
    shortLabel: '實戰',
    cost: 400,
    durationHours: 6,
    fatigueGain: 25,
    heroAtk: 6,
    heroDef: 4,
    heroMaxHp: 12,
    heroSpecial: 0,
    heroHeal: 0,
    staffRpBonus: 25,
    staffRebellionDelta: 0,
    description: '攻防全面提升（英雄 攻+6/防+4/血+12；博士/人員 研究點+25），疲勞 +25。',
  },
  special: {
    id: 'special',
    name: '必殺精修',
    shortLabel: '必殺',
    cost: 600,
    durationHours: 8,
    fatigueGain: 35,
    heroAtk: 4,
    heroDef: 0,
    heroMaxHp: 0,
    heroSpecial: 10,
    heroHeal: 0,
    staffRpBonus: 40,
    staffRebellionDelta: 2,
    description: '高強度特訓（英雄 必殺+10/攻+4；博士/人員 研究點+40），疲勞 +35。',
  },
  conditioning: {
    id: 'conditioning',
    name: '體能調息',
    shortLabel: '調息',
    cost: 200,
    durationHours: 4,
    fatigueGain: 12,
    heroAtk: 0,
    heroDef: 5,
    heroMaxHp: 18,
    heroSpecial: 0,
    heroHeal: 25,
    staffRpBonus: 12,
    staffRebellionDelta: -5,
    description: '低負荷強化體質（英雄 血上限+18/防+5/回血+25；人員 反逆-5%），疲勞 +12。',
  },
};

export const TRAINING_COURSE_ORDER: readonly TrainingCourseId[] = [
  'combat',
  'special',
  'conditioning',
];

export const MAX_TRAINING_SLOTS = 2;
export const TRAINING_FATIGUE_LIMIT = 80;

export interface TrainingTask {
  id: number;
  unitId: string;
  unitName: string;
  courseId: TrainingCourseId;
  remainingHours: number;
  totalHours: number;
}

// ==================== 2. 基地吉祥物（Mascot） ====================

export interface MascotState {
  name: string;
  mood: number; // 0-100
  interactCooldownHours: number;
  totalPets: number;
}

export const MASCOT_INTERACT_COOLDOWN_HOURS = 4;
export const MASCOT_PET_MORALE_BONUS = 4;
export const MASCOT_PET_FATIGUE_RELIEF = 6;

const MASCOT_QUOTES_JUSTICE: readonly string[] = [
  '汪！大家今日都辛苦晒！',
  '基地必勝！士氣 UP UP！',
  '摸多兩下我就幫手巡邏呀汪！',
  '浸完溫泉再出動最醒神！',
  '司令好野！全體充滿幹勁！',
];

const MASCOT_QUOTES_EVIL: readonly string[] = [
  '喵哈哈！今日都係征服世界嘅好日子！',
  '摸夠未呀？好啦，幫手提振吓士氣喵～',
  '暗影基地最威水！全員唔准偷懶！',
  '有溫泉浸又有糧食，反逆度歸零喵！',
  '哼，睇喺司令份上畀個面你啦喵！',
];

// ==================== 3. 招募池（Recruitment Pool） ====================

export type RecruitRarity = 'N' | 'R' | 'SR' | 'SSR';
export type RecruitKind = 'hero' | 'doctor' | 'staff';

export interface RecruitRarityMeta {
  id: RecruitRarity;
  label: string;
  colorCss: string;
  weight: number;
  statMult: number;
  costMult: number;
}

export const RECRUIT_RARITIES: Readonly<Record<RecruitRarity, RecruitRarityMeta>> = {
  N: { id: 'N', label: '普通', colorCss: '#cfd8dc', weight: 50, statMult: 1.0, costMult: 1.0 },
  R: { id: 'R', label: '精良', colorCss: '#00d9ff', weight: 32, statMult: 1.25, costMult: 1.45 },
  SR: { id: 'SR', label: '稀有', colorCss: '#c084fc', weight: 14, statMult: 1.55, costMult: 2.1 },
  SSR: { id: 'SSR', label: '傳說', colorCss: '#ffd700', weight: 4, statMult: 1.95, costMult: 3.1 },
};

export const RECRUIT_POOL_SIZE = 3;
export const RECRUIT_REFRESH_INTERVAL_HOURS = 24;
export const RECRUIT_MANUAL_REFRESH_COST = 300;

export interface RecruitCandidate {
  id: string;
  name: string;
  kind: RecruitKind;
  rarity: RecruitRarity;
  hireCost: number;
  hired: boolean;
  summary: string;
  // Hero fields
  level?: number;
  maxHp?: number;
  atk?: number;
  def?: number;
  special?: number;
  element?: PersonnelInstance['element'];
  // Doctor fields
  doctorWeight?: number;
  // Staff fields
  staffRole?: HiringRoleId;
  staffBonusRp?: number;
}

const HERO_PREFIXES_JUSTICE = ['蒼穹', '烈焰', '銀翼', '雷鳴', '疾風', '星輝', '鐵壁', '曙光'];
const HERO_SUFFIXES_JUSTICE = ['遊俠', '騎士', '戰士', '先鋒', '守衛', '劍豪', '特工', '突擊手'];
const HERO_PREFIXES_EVIL = ['暗影', '冥炎', '毒牙', '血月', '鐵爪', '狂雷', '黑霧', '煉獄'];
const HERO_SUFFIXES_EVIL = ['怪人', '刺客', '戰鬼', '改造人', '魔將', '獵手', '破軍', '先遣'];
const DOCTOR_SURNAMES = ['陳', '林', '張', '黃', '周', '梁', '何', '許', '鄧', '吳'];
const DOCTOR_TITLES = ['助教', '研究員', '博士', '首席教授'];

// ==================== 4. 地面溫泉強化（Hot Spring Enhancement） ====================

export const MAX_ONSEN_ENHANCE_LEVEL = 5;

export const ONSEN_UPGRADE_COSTS: readonly number[] = [
  1200, // Lv0 -> Lv1（開鑿秘密露天溫泉／啟用強化）
  2000, // Lv1 -> Lv2
  3200, // Lv2 -> Lv3
  4800, // Lv3 -> Lv4
  6800, // Lv4 -> Lv5
];

export interface OnsenEffects {
  effectiveLevel: number;
  enhanceLevel: number;
  surfaceOnsenCount: number;
  dailyIncomeBonus: number;
  hourlyHeroHeal: number;
  hourlyFatigueRelief: number;
  dailyRebellionRelief: number;
  dailyMoraleBonus: number;
  dailyCitizenSupportBonus: number;
  nextUpgradeCost: number | null;
}

// ==================== 存檔與 HUD 介面 ====================

export interface LifeSaveState {
  trainingQueue: TrainingTask[];
  unitFatigue: Record<string, number>;
  nextTrainingId: number;
  mascot: MascotState;
  recruitPool: RecruitCandidate[];
  recruitRefreshInHours: number;
  nextRecruitSeq: number;
  onsenEnhanceLevel: number;
}

export interface LifeHudUnitOption {
  id: string;
  name: string;
  category: PersonnelInstance['category'];
  level: number;
  atk: number;
  def: number;
  hp: number;
  maxHp: number;
  special: number;
  fatigue: number;
  isTraining: boolean;
}

export interface LifeHudSnapshot {
  // 1. 訓練
  trainingQueue: TrainingTask[];
  maxTrainingSlots: number;
  overworkedCount: number;
  units: LifeHudUnitOption[];
  // 2. 吉祥物
  mascot: MascotState & {
    passiveMoraleBonus: number;
    canInteract: boolean;
  };
  // 3. 招募池
  recruitPool: RecruitCandidate[];
  recruitRefreshInHours: number;
  recruitRefreshCost: number;
  // 4. 溫泉強化
  onsen: OnsenEffects;
}

export interface LifeAdvanceResult {
  completedTrainings: Array<{
    task: TrainingTask;
    rpGained: number;
    message: string;
  }>;
  poolRefreshed: boolean;
  onsenHealedHp: number;
}

export class LifeSystem {
  public trainingQueue: TrainingTask[] = [];
  public unitFatigue: Record<string, number> = {};
  public nextTrainingId = 1;

  public mascot: MascotState;
  public recruitPool: RecruitCandidate[] = [];
  public recruitRefreshInHours = RECRUIT_REFRESH_INTERVAL_HOURS;
  public nextRecruitSeq = 1;

  public onsenEnhanceLevel = 0;

  private onsenHealFrac = new Map<string, number>();

  constructor(faction: FactionId = 'justice', rng: () => number = Math.random) {
    this.mascot = this.createDefaultMascot(faction);
    this.rollRecruitPool(faction, rng);
  }

  private createDefaultMascot(faction: FactionId): MascotState {
    return {
      name: faction === 'evil' ? '暗影喵' : '阿柴隊長',
      mood: 75,
      interactCooldownHours: 0,
      totalPets: 0,
    };
  }

  public reset(faction: FactionId, rng: () => number = Math.random): void {
    this.trainingQueue = [];
    this.unitFatigue = {};
    this.nextTrainingId = 1;
    this.mascot = this.createDefaultMascot(faction);
    this.recruitRefreshInHours = RECRUIT_REFRESH_INTERVAL_HOURS;
    this.nextRecruitSeq = 1;
    this.onsenEnhanceLevel = 0;
    this.onsenHealFrac.clear();
    this.rollRecruitPool(faction, rng);
  }

  // ==================== 疲勞與訓練 ====================

  public getFatigue(unitId: string): number {
    const v = this.unitFatigue[unitId];
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0;
  }

  public adjustAllFatigue(delta: number): void {
    for (const key of Object.keys(this.unitFatigue)) {
      const next = Math.max(0, Math.min(100, (this.unitFatigue[key] ?? 0) + delta));
      if (next <= 0) {
        delete this.unitFatigue[key];
      } else {
        this.unitFatigue[key] = Math.round(next * 10) / 10;
      }
    }
  }

  public getOverworkedCount(roster: readonly PersonnelInstance[]): number {
    let count = 0;
    for (const u of roster) {
      if (!u.active) continue;
      if (this.getFatigue(u.id) >= 50) count += 1;
    }
    return count;
  }

  public getTrainingFatigueMoralePenalty(roster: readonly PersonnelInstance[]): number {
    const overworked = this.getOverworkedCount(roster);
    return -Math.min(6, overworked);
  }

  public startTraining(
    unitId: string,
    courseId: TrainingCourseId,
    roster: readonly PersonnelInstance[],
    currentFunds: number,
    bankrupt: boolean
  ): { ok: boolean; cost: number; message: string } {
    if (bankrupt) {
      return { ok: false, cost: 0, message: '基地已破產，無法安排訓練課程。' };
    }
    if (this.trainingQueue.length >= MAX_TRAINING_SLOTS) {
      return {
        ok: false,
        cost: 0,
        message: `訓練場已滿（上限 ${MAX_TRAINING_SLOTS} 人同時訓練），請待現有課程完成。`,
      };
    }
    const unit = roster.find((u) => u.id === unitId && u.active);
    if (!unit) {
      return { ok: false, cost: 0, message: '找不到指定嘅在役英雄或員工。' };
    }
    if (this.trainingQueue.some((t) => t.unitId === unitId)) {
      return { ok: false, cost: 0, message: `【${unit.name}】已經喺訓練場上緊堂！` };
    }
    const fatigue = this.getFatigue(unitId);
    if (fatigue >= TRAINING_FATIGUE_LIMIT) {
      return {
        ok: false,
        cost: 0,
        message: `【${unit.name}】疲勞度高達 ${Math.round(fatigue)}%（過勞），請先休整或浸溫泉回復！`,
      };
    }
    const course = TRAINING_COURSES[courseId];
    if (!course) {
      return { ok: false, cost: 0, message: '無效嘅訓練課程。' };
    }
    if (currentFunds < course.cost) {
      return {
        ok: false,
        cost: 0,
        message: `資金不足：【${course.name}】需要 ${course.cost.toLocaleString()} 萬元。`,
      };
    }

    const task: TrainingTask = {
      id: this.nextTrainingId,
      unitId: unit.id,
      unitName: unit.name,
      courseId: course.id,
      remainingHours: course.durationHours,
      totalHours: course.durationHours,
    };
    this.nextTrainingId += 1;
    this.trainingQueue.push(task);

    return {
      ok: true,
      cost: course.cost,
      message: `🏋 【${unit.name}】開始【${course.name}】（-${course.cost}萬，需時 ${course.durationHours}h，完課疲勞 +${course.fatigueGain}）。`,
    };
  }

  // ==================== 吉祥物互動 ====================

  public getMascotPassiveMoraleBonus(): number {
    return this.mascot.mood >= 80 ? 5 : 3;
  }

  public interactWithMascot(
    faction: FactionId,
    rng: () => number = Math.random
  ): {
    ok: boolean;
    moraleDelta: number;
    quote: string;
    message: string;
  } {
    const quotes = faction === 'evil' ? MASCOT_QUOTES_EVIL : MASCOT_QUOTES_JUSTICE;
    const quote = quotes[Math.floor(rng() * quotes.length)] ?? quotes[0]!;

    if (this.mascot.interactCooldownHours > 0) {
      const rem = Math.ceil(this.mascot.interactCooldownHours);
      return {
        ok: false,
        moraleDelta: 0,
        quote,
        message: `🐾 【${this.mascot.name}】：「${quote}」（士氣互動冷卻中，尚餘 ${rem}h）`,
      };
    }

    this.mascot.mood = Math.min(100, this.mascot.mood + 15);
    this.mascot.interactCooldownHours = MASCOT_INTERACT_COOLDOWN_HOURS;
    this.mascot.totalPets += 1;
    this.adjustAllFatigue(-MASCOT_PET_FATIGUE_RELIEF);

    return {
      ok: true,
      moraleDelta: MASCOT_PET_MORALE_BONUS,
      quote,
      message: `🐾 摸咗【${this.mascot.name}】一吓：「${quote}」全體士氣 +${MASCOT_PET_MORALE_BONUS}、疲勞 -${MASCOT_PET_FATIGUE_RELIEF}！`,
    };
  }

  // ==================== 招募池 ====================

  private pickRarity(rng: () => number): RecruitRarity {
    const roll = rng() * 100;
    let acc = 0;
    const order: RecruitRarity[] = ['SSR', 'SR', 'R', 'N'];
    for (const r of order) {
      acc += RECRUIT_RARITIES[r].weight;
      if (roll < acc) return r;
    }
    return 'N';
  }

  public rollRecruitPool(faction: FactionId, rng: () => number = Math.random): void {
    const candidates: RecruitCandidate[] = [];
    const elements: PersonnelInstance['element'][] = ['fire', 'wind', 'water', 'earth', 'light', 'dark'];

    for (let i = 0; i < RECRUIT_POOL_SIZE; i += 1) {
      const rarity = this.pickRarity(rng);
      const meta = RECRUIT_RARITIES[rarity];
      // Slot 0 確保至少有 1 位英雄候選；其餘混合英雄／博士／職員
      const kindRoll = i === 0 ? 0.2 : rng();
      const seq = this.nextRecruitSeq;
      this.nextRecruitSeq += 1;

      if (kindRoll < 0.52) {
        const prefixes = faction === 'evil' ? HERO_PREFIXES_EVIL : HERO_PREFIXES_JUSTICE;
        const suffixes = faction === 'evil' ? HERO_SUFFIXES_EVIL : HERO_SUFFIXES_JUSTICE;
        const p = prefixes[Math.floor(rng() * prefixes.length)] ?? prefixes[0]!;
        const s = suffixes[Math.floor(rng() * suffixes.length)] ?? suffixes[0]!;
        const elem = elements[Math.floor(rng() * elements.length)] ?? 'none';
        const level = Math.round((8 + rng() * 8) * meta.statMult);
        const maxHp = Math.round((130 + rng() * 35) * meta.statMult);
        const atk = Math.round((30 + rng() * 12) * meta.statMult);
        const def = Math.round((20 + rng() * 10) * meta.statMult);
        const special = Math.round((45 + rng() * 15) * meta.statMult);
        const hireCost = Math.round((900 + rng() * 300) * meta.costMult / 50) * 50;

        candidates.push({
          id: `rec_hero_${seq}`,
          name: `${p}${s}`,
          kind: 'hero',
          rarity,
          hireCost,
          hired: false,
          level,
          maxHp,
          atk,
          def,
          special,
          element: elem,
          summary: `戰鬥員 Lv${level}｜血${maxHp} 攻${atk} 防${def} 必${special}`,
        });
      } else if (kindRoll < 0.78) {
        const role =
          HIRING_ROLE_ORDER[Math.floor(rng() * HIRING_ROLE_ORDER.length)] ?? 'engineer';
        const roleDef = HIRING_ROLE_DEFS[role];
        const bonusRp =
          rarity === 'SSR' ? 90 : rarity === 'SR' ? 55 : rarity === 'R' ? 30 : 15;
        const hireCost = Math.round((roleDef.hireCost * meta.costMult) / 50) * 50;
        const surname = DOCTOR_SURNAMES[Math.floor(rng() * DOCTOR_SURNAMES.length)] ?? '陳';

        candidates.push({
          id: `rec_staff_${seq}`,
          name: `${surname}師傅（${roleDef.name}）`,
          kind: 'staff',
          rarity,
          hireCost,
          hired: false,
          staffRole: role,
          staffBonusRp: bonusRp,
          summary: `精英${roleDef.name} +1｜入職贈研究點 +${bonusRp}`,
        });
      } else {
        const surname = DOCTOR_SURNAMES[Math.floor(rng() * DOCTOR_SURNAMES.length)] ?? '林';
        const titleIdx =
          rarity === 'SSR' ? 3 : rarity === 'SR' ? 2 : rarity === 'R' ? 1 : 0;
        const weight = rarity === 'SSR' ? 3 : rarity === 'SR' ? 3 : rarity === 'R' ? 2 : 1;
        const hireCost = Math.round((1200 * meta.costMult) / 50) * 50;

        candidates.push({
          id: `rec_doc_${seq}`,
          name: `${surname}${DOCTOR_TITLES[titleIdx] ?? '博士'}`,
          kind: 'doctor',
          rarity,
          hireCost,
          hired: false,
          doctorWeight: weight,
          summary: `研究博士｜研究力 +${weight}（加速全線研發）`,
        });
      }
    }

    this.recruitPool = candidates;
    this.recruitRefreshInHours = RECRUIT_REFRESH_INTERVAL_HOURS;
  }

  public manualRefreshPool(
    faction: FactionId,
    currentFunds: number,
    bankrupt: boolean,
    rng: () => number = Math.random
  ): { ok: boolean; cost: number; message: string } {
    if (bankrupt) {
      return { ok: false, cost: 0, message: '基地已破產，無法刷新招募池。' };
    }
    if (currentFunds < RECRUIT_MANUAL_REFRESH_COST) {
      return {
        ok: false,
        cost: 0,
        message: `資金不足：手動刷新招募池需要 ${RECRUIT_MANUAL_REFRESH_COST} 萬元。`,
      };
    }
    this.rollRecruitPool(faction, rng);
    return {
      ok: true,
      cost: RECRUIT_MANUAL_REFRESH_COST,
      message: `📋 招募池已手動刷新（-${RECRUIT_MANUAL_REFRESH_COST} 萬），出現 3 位新候選人才！`,
    };
  }

  // ==================== 地面溫泉強化 ====================

  public getOnsenEffects(
    surfaceOnsenCount: number,
    surfaceOnsenLevel = 1
  ): OnsenEffects {
    const safeCount = Math.max(0, Math.floor(surfaceOnsenCount));
    const surfaceLv = safeCount > 0 ? Math.max(1, Math.min(MAX_ONSEN_ENHANCE_LEVEL, Math.floor(surfaceOnsenLevel))) : 0;
    const effectiveLevel = Math.max(this.onsenEnhanceLevel, surfaceLv);

    if (effectiveLevel <= 0) {
      return {
        effectiveLevel: 0,
        enhanceLevel: this.onsenEnhanceLevel,
        surfaceOnsenCount: safeCount,
        dailyIncomeBonus: 0,
        hourlyHeroHeal: 0,
        hourlyFatigueRelief: 0,
        dailyRebellionRelief: 0,
        dailyMoraleBonus: 0,
        dailyCitizenSupportBonus: 0,
        nextUpgradeCost: ONSEN_UPGRADE_COSTS[0] ?? 1200,
      };
    }

    // 若地上同時建有正式溫泉設施，觀光收入額外 +50% 協同加成
    const tourismMult = safeCount > 0 ? 1.5 : 1.0;
    const dailyIncomeBonus = Math.round(effectiveLevel * 600 * tourismMult);
    const hourlyHeroHeal = Math.round(effectiveLevel * 1.2 * 10) / 10;
    const hourlyFatigueRelief = Math.round(effectiveLevel * 2.5 * 10) / 10;
    const dailyRebellionRelief = effectiveLevel * 2;
    const dailyMoraleBonus = effectiveLevel * 2;
    const dailyCitizenSupportBonus = effectiveLevel * 2;

    const nextUpgradeCost =
      this.onsenEnhanceLevel >= MAX_ONSEN_ENHANCE_LEVEL
        ? null
        : (ONSEN_UPGRADE_COSTS[this.onsenEnhanceLevel] ?? null);

    return {
      effectiveLevel,
      enhanceLevel: this.onsenEnhanceLevel,
      surfaceOnsenCount: safeCount,
      dailyIncomeBonus,
      hourlyHeroHeal,
      hourlyFatigueRelief,
      dailyRebellionRelief,
      dailyMoraleBonus,
      dailyCitizenSupportBonus,
      nextUpgradeCost,
    };
  }

  public upgradeOnsenEnhance(
    currentFunds: number,
    bankrupt: boolean
  ): { ok: boolean; cost: number; newLevel: number; message: string } {
    if (bankrupt) {
      return {
        ok: false,
        cost: 0,
        newLevel: this.onsenEnhanceLevel,
        message: '基地已破產，無法升級溫泉設施。',
      };
    }
    if (this.onsenEnhanceLevel >= MAX_ONSEN_ENHANCE_LEVEL) {
      return {
        ok: false,
        cost: 0,
        newLevel: this.onsenEnhanceLevel,
        message: `♨ 地面溫泉設施強化已達最高 Lv${MAX_ONSEN_ENHANCE_LEVEL}！`,
      };
    }
    const cost = ONSEN_UPGRADE_COSTS[this.onsenEnhanceLevel] ?? 2000;
    if (currentFunds < cost) {
      return {
        ok: false,
        cost: 0,
        newLevel: this.onsenEnhanceLevel,
        message: `資金不足：升級溫泉強化至 Lv${this.onsenEnhanceLevel + 1} 需要 ${cost.toLocaleString()} 萬元。`,
      };
    }

    this.onsenEnhanceLevel += 1;
    const label =
      this.onsenEnhanceLevel === 1
        ? '開鑿地面秘密露天溫泉 Lv1'
        : `地面溫泉設施強化升級至 Lv${this.onsenEnhanceLevel}`;
    return {
      ok: true,
      cost,
      newLevel: this.onsenEnhanceLevel,
      message: `♨ ${label}（-${cost.toLocaleString()} 萬）！收入、員工回復／士氣與市民好感全面提升！`,
    };
  }

  // ==================== 時間推進 ====================

  public advance(
    deltaGameHours: number,
    faction: FactionId,
    roster: PersonnelInstance[],
    surfaceOnsenCount: number,
    surfaceOnsenLevel: number,
    rng: () => number = Math.random
  ): LifeAdvanceResult {
    const completedTrainings: LifeAdvanceResult['completedTrainings'] = [];
    let poolRefreshed = false;
    let onsenHealedHp = 0;

    if (deltaGameHours <= 0) {
      return { completedTrainings, poolRefreshed, onsenHealedHp };
    }

    const onsenFx = this.getOnsenEffects(surfaceOnsenCount, surfaceOnsenLevel);

    // 1. 推進訓練進度
    const trainingUnitIds = new Set<string>();
    const remainingTasks: TrainingTask[] = [];
    for (const task of this.trainingQueue) {
      task.remainingHours = Math.max(0, task.remainingHours - deltaGameHours);
      if (task.remainingHours <= 0) {
        const course = TRAINING_COURSES[task.courseId];
        const unit = roster.find((u) => u.id === task.unitId && u.active);
        let rpGained = 0;
        let msg = `🏋 【${task.unitName}】完成【${course.name}】！`;
        if (unit) {
          const prevFatigue = this.getFatigue(unit.id);
          this.unitFatigue[unit.id] = Math.min(100, Math.round(prevFatigue + course.fatigueGain));
          if (unit.category === 'hero') {
            unit.atk = Math.min(999, unit.atk + course.heroAtk);
            unit.def = Math.min(999, unit.def + course.heroDef);
            unit.maxHp = Math.min(999, unit.maxHp + course.heroMaxHp);
            unit.special = Math.min(999, unit.special + course.heroSpecial);
            unit.hp = Math.min(unit.maxHp, unit.hp + course.heroMaxHp + course.heroHeal);
            const parts: string[] = [];
            if (course.heroAtk > 0) parts.push(`攻+${course.heroAtk}`);
            if (course.heroDef > 0) parts.push(`防+${course.heroDef}`);
            if (course.heroMaxHp > 0) parts.push(`血+${course.heroMaxHp}`);
            if (course.heroSpecial > 0) parts.push(`必殺+${course.heroSpecial}`);
            msg = `🏋 【${unit.name}】完成【${course.name}】：${parts.join('／')}（疲勞 ${Math.round(this.unitFatigue[unit.id]!)}%）！`;
          } else {
            unit.maxHp = Math.min(999, unit.maxHp + 12);
            unit.hp = Math.min(unit.maxHp, unit.hp + 12);
            if (course.staffRebellionDelta !== 0) {
              unit.rebellion = Math.max(0, Math.min(100, unit.rebellion + course.staffRebellionDelta));
            }
            rpGained = course.staffRpBonus;
            msg = `🏋 【${unit.name}】完成【${course.name}】：研究點 +${rpGained}（疲勞 ${Math.round(this.unitFatigue[unit.id]!)}%）！`;
          }
        }
        completedTrainings.push({ task, rpGained, message: msg });
      } else {
        trainingUnitIds.add(task.unitId);
        remainingTasks.push(task);
      }
    }
    this.trainingQueue = remainingTasks;

    // 2. 非訓練中單位疲勞自然回復（受溫泉加成）
    const fatigueReliefRate = 3 + onsenFx.hourlyFatigueRelief;
    for (const key of Object.keys(this.unitFatigue)) {
      if (trainingUnitIds.has(key)) continue;
      const cur = this.unitFatigue[key] ?? 0;
      const next = Math.max(0, cur - deltaGameHours * fatigueReliefRate);
      if (next <= 0.1) {
        delete this.unitFatigue[key];
      } else {
        this.unitFatigue[key] = Math.round(next * 10) / 10;
      }
    }

    // 3. 溫泉每小時英雄回血
    if (onsenFx.hourlyHeroHeal > 0) {
      for (const u of roster) {
        if (!u.active || u.category !== 'hero' || u.hp >= u.maxHp) {
          this.onsenHealFrac.delete(u.id);
          continue;
        }
        const acc = (this.onsenHealFrac.get(u.id) ?? 0) + deltaGameHours * onsenFx.hourlyHeroHeal;
        const whole = Math.floor(acc);
        if (whole >= 1) {
          const before = u.hp;
          u.hp = Math.min(u.maxHp, u.hp + whole);
          onsenHealedHp += u.hp - before;
          this.onsenHealFrac.set(u.id, u.hp >= u.maxHp ? 0 : acc - whole);
        } else {
          this.onsenHealFrac.set(u.id, acc);
        }
      }
    }

    // 4. 吉祥物冷卻與心情緩慢回落至基準 70
    if (this.mascot.interactCooldownHours > 0) {
      this.mascot.interactCooldownHours = Math.max(
        0,
        this.mascot.interactCooldownHours - deltaGameHours
      );
    }
    if (this.mascot.mood > 70) {
      this.mascot.mood = Math.max(70, this.mascot.mood - deltaGameHours * 0.6);
    }

    // 5. 招募池定時刷新
    this.recruitRefreshInHours -= deltaGameHours;
    if (this.recruitRefreshInHours <= 0) {
      this.rollRecruitPool(faction, rng);
      poolRefreshed = true;
    }

    return { completedTrainings, poolRefreshed, onsenHealedHp };
  }

  // ==================== 存檔與讀檔（向下兼容） ====================

  public toSaveState(): LifeSaveState {
    return {
      trainingQueue: this.trainingQueue.map((t) => ({ ...t })),
      unitFatigue: { ...this.unitFatigue },
      nextTrainingId: this.nextTrainingId,
      mascot: { ...this.mascot },
      recruitPool: this.recruitPool.map((c) => ({ ...c })),
      recruitRefreshInHours: Math.round(this.recruitRefreshInHours * 100) / 100,
      nextRecruitSeq: this.nextRecruitSeq,
      onsenEnhanceLevel: this.onsenEnhanceLevel,
    };
  }

  public hydrateFromSave(
    raw: LifeSaveState | undefined,
    faction: FactionId,
    rng: () => number = Math.random
  ): void {
    this.onsenHealFrac.clear();
    if (!raw || typeof raw !== 'object') {
      this.reset(faction, rng);
      return;
    }

    this.trainingQueue = Array.isArray(raw.trainingQueue)
      ? raw.trainingQueue
          .filter(
            (t): t is TrainingTask =>
              Boolean(t) &&
              typeof t.unitId === 'string' &&
              typeof t.courseId === 'string' &&
              Boolean(TRAINING_COURSES[t.courseId as TrainingCourseId]) &&
              typeof t.remainingHours === 'number' &&
              Number.isFinite(t.remainingHours) &&
              t.remainingHours > 0
          )
          .slice(0, MAX_TRAINING_SLOTS)
          .map((t) => ({ ...t }))
      : [];

    this.unitFatigue = {};
    if (raw.unitFatigue && typeof raw.unitFatigue === 'object') {
      for (const [k, v] of Object.entries(raw.unitFatigue)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          this.unitFatigue[k] = Math.min(100, Math.round(v * 10) / 10);
        }
      }
    }

    this.nextTrainingId =
      typeof raw.nextTrainingId === 'number' && Number.isFinite(raw.nextTrainingId)
        ? Math.max(1, Math.floor(raw.nextTrainingId))
        : 1;

    const defMascot = this.createDefaultMascot(faction);
    this.mascot = {
      name:
        typeof raw.mascot?.name === 'string' && raw.mascot.name.trim().length > 0
          ? raw.mascot.name
          : defMascot.name,
      mood:
        typeof raw.mascot?.mood === 'number' && Number.isFinite(raw.mascot.mood)
          ? Math.max(0, Math.min(100, raw.mascot.mood))
          : defMascot.mood,
      interactCooldownHours:
        typeof raw.mascot?.interactCooldownHours === 'number' &&
        Number.isFinite(raw.mascot.interactCooldownHours)
          ? Math.max(0, Math.min(24, raw.mascot.interactCooldownHours))
          : 0,
      totalPets:
        typeof raw.mascot?.totalPets === 'number' && Number.isFinite(raw.mascot.totalPets)
          ? Math.max(0, Math.floor(raw.mascot.totalPets))
          : 0,
    };

    if (Array.isArray(raw.recruitPool) && raw.recruitPool.length > 0) {
      this.recruitPool = raw.recruitPool.slice(0, RECRUIT_POOL_SIZE).map((c) => ({ ...c }));
    } else {
      this.rollRecruitPool(faction, rng);
    }

    this.recruitRefreshInHours =
      typeof raw.recruitRefreshInHours === 'number' &&
      Number.isFinite(raw.recruitRefreshInHours)
        ? Math.max(0.5, Math.min(RECRUIT_REFRESH_INTERVAL_HOURS, raw.recruitRefreshInHours))
        : RECRUIT_REFRESH_INTERVAL_HOURS;

    this.nextRecruitSeq =
      typeof raw.nextRecruitSeq === 'number' && Number.isFinite(raw.nextRecruitSeq)
        ? Math.max(1, Math.floor(raw.nextRecruitSeq))
        : 1;

    this.onsenEnhanceLevel =
      typeof raw.onsenEnhanceLevel === 'number' && Number.isFinite(raw.onsenEnhanceLevel)
        ? Math.max(0, Math.min(MAX_ONSEN_ENHANCE_LEVEL, Math.floor(raw.onsenEnhanceLevel)))
        : 0;
  }

  public getHudSnapshot(
    roster: readonly PersonnelInstance[],
    surfaceOnsenCount: number,
    surfaceOnsenLevel: number
  ): LifeHudSnapshot {
    const trainingSet = new Set(this.trainingQueue.map((t) => t.unitId));
    const units: LifeHudUnitOption[] = roster
      .filter((u) => u.active)
      .map((u) => ({
        id: u.id,
        name: u.name,
        category: u.category,
        level: u.level,
        atk: u.atk,
        def: u.def,
        hp: u.hp,
        maxHp: u.maxHp,
        special: u.special,
        fatigue: Math.round(this.getFatigue(u.id)),
        isTraining: trainingSet.has(u.id),
      }));

    return {
      trainingQueue: this.trainingQueue.map((t) => ({ ...t })),
      maxTrainingSlots: MAX_TRAINING_SLOTS,
      overworkedCount: this.getOverworkedCount(roster),
      units,
      mascot: {
        ...this.mascot,
        mood: Math.round(this.mascot.mood),
        interactCooldownHours: Math.round(this.mascot.interactCooldownHours * 10) / 10,
        passiveMoraleBonus: this.getMascotPassiveMoraleBonus(),
        canInteract: this.mascot.interactCooldownHours <= 0,
      },
      recruitPool: this.recruitPool.map((c) => ({ ...c })),
      recruitRefreshInHours: Math.max(0, Math.ceil(this.recruitRefreshInHours)),
      recruitRefreshCost: RECRUIT_MANUAL_REFRESH_COST,
      onsen: this.getOnsenEffects(surfaceOnsenCount, surfaceOnsenLevel),
    };
  }
}
