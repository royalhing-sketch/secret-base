import { BALANCE_CONFIG } from '../data/balance';
import { PHASE1_FOOD_RECIPES, GoodsDefinition } from '../data/goods';
import { ALL_ROOMS, getRoomLevelSpec } from '../data/rooms';
import type { RoomInstance } from './roomSystem';

/**
 * 經濟系統（設計文件 §4、§6.1、§14 Phase 1）
 * 涵蓋：資金／糧食／彈藥／商品上限、農田每 5 日補糧、工場生產 2 種食糧、
 * 定期薪金與設施保養費扣除、糧食短缺反逆度懲罰、以及資金 < 0 破產失敗。
 */

export const ECONOMY_LIMITS = {
  MAX_FUNDS: 99_999_999,
  MAX_FOOD: 9_999,
  MAX_AMMO: 999,
  MAX_GOODS: 999,
  MAX_FARMS: 10, // 設計文件 §5.2：地上偽裝上限 10
  FARM_COST: 1000, // 設計文件 §6.1：農田成本 1,000 萬元
  FARM_BUILD_HOURS: 12, // 設計文件 §6.1：農田建造 12h
  FARM_SUPPLY_FOOD: 500, // 設計文件 §6.1：每塊每次供 500t
  FARM_SUPPLY_INTERVAL_DAYS: 5, // 設計文件 §4、§10：每 5 日補給一次
  FOOD_PER_STAFF_PER_DAY: BALANCE_CONFIG.economy.foodPerStaffPerDay, // 每人每日耗糧 (t)（批13 平衡：10→5）
  BASE_STAFF_COUNT: 5, // Phase 1 起手團隊（司令 1＋博士 2＋作業員 2）
  BASE_DAILY_SALARY: BALANCE_CONFIG.economy.baseDailySalaryFallback, // 博士＋作業員定期薪金參考值（實際與人員系統同步）
} as const;

export interface FarmQueueItem {
  id: number;
  remainingHours: number;
  totalHours: number;
  /** 地上農田所屬槽位索引（0..9，additive optional 兼容舊存檔） */
  slot?: number;
}

export interface EconomyState {
  funds: number;
  food: number;
  ammo: number;
  goods: number;
  staffCount: number;
  dailySalary: number;
  dailyMaintenance: number;
  dailyFoodConsumption: number;
  farmCount: number;
  /** 已完工農田各自對應嘅地上槽位索引（additive optional 兼容舊存檔） */
  farmSlots?: number[];
  farmQueue: FarmQueueItem[];
  activeFoodRecipeId: string | null;
  factoryFoodProgressHours: number;
  foodShortage: boolean;
  loyaltyPenalty: number;
  bankrupt: boolean;
  bankruptReason: string | null;
  lastDayProcessed: number;
  unpaidSalaryDays?: number;
}

export interface EconomyAdvanceEfficiency {
  factoryEff?: number;
  granaryEff?: number;
  hasGranary?: boolean;
}

export interface EconomyTickResult {
  daySettled: boolean;
  bankruptTriggered: boolean;
  salaryArrears: boolean;
  unpaidAmount: number;
  events: string[];
}

export class EconomySystem {
  public state: EconomyState;
  private nextFarmId = 1;

  constructor(startingFunds = 10000, startingFood = 500) {
    this.state = {
      funds: startingFunds,
      food: startingFood,
      ammo: 0,
      goods: 0,
      staffCount: ECONOMY_LIMITS.BASE_STAFF_COUNT,
      dailySalary: ECONOMY_LIMITS.BASE_DAILY_SALARY,
      dailyMaintenance: 0,
      dailyFoodConsumption:
        ECONOMY_LIMITS.BASE_STAFF_COUNT * ECONOMY_LIMITS.FOOD_PER_STAFF_PER_DAY,
      farmCount: 0,
      farmQueue: [],
      activeFoodRecipeId: PHASE1_FOOD_RECIPES[0]?.id ?? null,
      factoryFoodProgressHours: 0,
      foodShortage: false,
      loyaltyPenalty: 0,
      bankrupt: false,
      bankruptReason: null,
      lastDayProcessed: 1,
      unpaidSalaryDays: 0,
    };
  }

  public addFunds(delta: number): void {
    if (!Number.isFinite(delta)) return;
    const base = Number.isFinite(this.state.funds) ? this.state.funds : 0;
    this.state.funds = Math.min(
      ECONOMY_LIMITS.MAX_FUNDS,
      Math.round(base + delta)
    );
  }

  public spendFunds(cost: number): boolean {
    if (!Number.isFinite(cost) || cost < 0) return false;
    if (this.state.bankrupt || this.state.funds < cost) {
      return false;
    }
    this.state.funds = Math.max(0, Math.round(this.state.funds - cost));
    return true;
  }

  public calculateDailyMaintenance(rooms: RoomInstance[]): number {
    let total = 0;
    for (const room of rooms) {
      if (room.status === 'constructing') {
        continue;
      }
      const def = ALL_ROOMS[room.type];
      const roomUpkeep = Math.floor(def.cost * BALANCE_CONFIG.economy.roomMaintenanceRate);
      total += Math.max(
        BALANCE_CONFIG.economy.roomMaintenanceMin,
        Math.min(BALANCE_CONFIG.economy.roomMaintenanceMax, roomUpkeep)
      );
    }
    total += this.state.farmCount * BALANCE_CONFIG.economy.farmDailyMaintenance;
    return total;
  }

  public buildFarm(slot?: number): { ok: boolean; message: string } {
    if (this.state.bankrupt) {
      return { ok: false, message: '基地已破產，無法再建造設施。' };
    }
    const totalFarms = this.state.farmCount + this.state.farmQueue.length;
    if (totalFarms >= ECONOMY_LIMITS.MAX_FARMS) {
      return {
        ok: false,
        message: `地上偽裝設施（農田）已達上限 ${ECONOMY_LIMITS.MAX_FARMS} 塊。`,
      };
    }
    if (this.state.funds < ECONOMY_LIMITS.FARM_COST) {
      return {
        ok: false,
        message: `資金不足：建造農田需要 ${ECONOMY_LIMITS.FARM_COST} 萬元。`,
      };
    }

    this.state.funds -= ECONOMY_LIMITS.FARM_COST;
    const item: FarmQueueItem = {
      id: this.nextFarmId,
      remainingHours: ECONOMY_LIMITS.FARM_BUILD_HOURS,
      totalHours: ECONOMY_LIMITS.FARM_BUILD_HOURS,
      ...(slot !== undefined ? { slot } : {}),
    };
    this.state.farmQueue.push(item);
    this.nextFarmId += 1;

    return {
      ok: true,
      message: `開始於地上建造【農田】（-${ECONOMY_LIMITS.FARM_COST} 萬元，需時 ${ECONOMY_LIMITS.FARM_BUILD_HOURS}h，每 5 日供糧 500t）。`,
    };
  }

  public demolishFarmAtSlot(slot: number): { ok: boolean; message: string } {
    // 優先拆除該槽位嘅建造中農田
    const qIdx = this.state.farmQueue.findIndex((q) => q.slot === slot);
    if (qIdx >= 0) {
      this.state.farmQueue.splice(qIdx, 1);
      return { ok: true, message: '已拆除施工中嘅地上【農田】。' };
    }
    // 再檢查已完工農田槽位清單
    if (Array.isArray(this.state.farmSlots)) {
      const fIdx = this.state.farmSlots.indexOf(slot);
      if (fIdx >= 0) {
        this.state.farmSlots.splice(fIdx, 1);
        this.state.farmCount = Math.max(0, this.state.farmCount - 1);
        return { ok: true, message: '已拆除指定地上【農田】。' };
      }
    }
    // 兼容舊存檔（未記錄 farmSlots 時安全減去一塊）
    if (this.state.farmCount > 0) {
      this.state.farmCount -= 1;
      return { ok: true, message: '已拆除地上【農田】。' };
    }
    if (this.state.farmQueue.length > 0) {
      this.state.farmQueue.pop();
      return { ok: true, message: '已拆除施工中嘅地上【農田】。' };
    }
    return { ok: false, message: '該位置沒有農田可以拆除。' };
  }

  public cycleFoodRecipe(): { recipe: GoodsDefinition | null; message: string } {
    const ids: Array<string | null> = [
      ...PHASE1_FOOD_RECIPES.map((r) => r.id),
      null,
    ];
    const currentIdx = ids.indexOf(this.state.activeFoodRecipeId);
    const nextId = ids[(currentIdx + 1) % ids.length] ?? null;
    this.state.activeFoodRecipeId = nextId;
    this.state.factoryFoodProgressHours = 0;

    if (!nextId) {
      return { recipe: null, message: '工場食糧生產已暫停。' };
    }
    const recipe = PHASE1_FOOD_RECIPES.find((r) => r.id === nextId) ?? null;
    return {
      recipe,
      message: recipe
        ? `工場切換生產：【${recipe.name}】（成本 ${recipe.productionCost} 萬／${recipe.productionHours}h）。`
        : '工場食糧生產已暫停。',
    };
  }

  public getActiveFoodRecipe(): GoodsDefinition | null {
    if (!this.state.activeFoodRecipeId) {
      return null;
    }
    return (
      PHASE1_FOOD_RECIPES.find((r) => r.id === this.state.activeFoodRecipeId) ??
      null
    );
  }

  /**
   * 推進經濟時間（建造農田、工場生產食糧、每日薪金／保養／耗糧結算、每 5 日農田補糧、破產判定）
   */
  public advance(
    deltaGameHours: number,
    totalGameHours: number,
    rooms: RoomInstance[],
    efficiency?: EconomyAdvanceEfficiency
  ): EconomyTickResult {
    const events: string[] = [];
    const factoryEff = Math.max(0.25, Math.min(1.5, efficiency?.factoryEff ?? 1));
    const granaryEff = Math.max(0.25, Math.min(1.5, efficiency?.granaryEff ?? 1));
    const hasGranary = efficiency?.hasGranary ?? false;
    let bestGranaryHarvestPct = 25;
    let bestGranarySavePct = 15;
    let factorySpeedWeightedSum = 0;
    let bestFactoryOutputMult = 1;
    for (let i = 0; i < rooms.length; i += 1) {
      const r = rooms[i]!;
      if (r.status !== 'operational') continue;
      if (r.type === 'granary') {
        const gSpec = getRoomLevelSpec('granary', r.level);
        if (gSpec.primaryValue > bestGranaryHarvestPct) bestGranaryHarvestPct = gSpec.primaryValue;
        if (gSpec.secondaryValue > bestGranarySavePct) bestGranarySavePct = gSpec.secondaryValue;
      } else if (r.type === 'factory') {
        const fSpec = getRoomLevelSpec('factory', r.level);
        factorySpeedWeightedSum += fSpec.primaryValue / 100;
        const outM = fSpec.secondaryValue / 100;
        if (outM > bestFactoryOutputMult) bestFactoryOutputMult = outM;
      }
    }
    const foodSaveMult = hasGranary
      ? 1 - (bestGranarySavePct / 100) * Math.min(1, granaryEff)
      : 1;

    this.state.dailyMaintenance = this.calculateDailyMaintenance(rooms);
    this.state.dailyFoodConsumption = Math.max(
      1,
      Math.round(
        this.state.staffCount * ECONOMY_LIMITS.FOOD_PER_STAFF_PER_DAY * foodSaveMult
      )
    );

    if (this.state.bankrupt || deltaGameHours <= 0) {
      return {
        daySettled: false,
        bankruptTriggered: false,
        salaryArrears: false,
        unpaidAmount: 0,
        events,
      };
    }

    // 1. 推進農田建造隊列
    if (this.state.farmQueue.length > 0) {
      const remaining: FarmQueueItem[] = [];
      for (const item of this.state.farmQueue) {
        item.remainingHours = Math.max(0, item.remainingHours - deltaGameHours);
        if (item.remainingHours <= 0) {
          this.state.farmCount += 1;
          if (item.slot !== undefined) {
            if (!Array.isArray(this.state.farmSlots)) {
              this.state.farmSlots = [];
            }
            this.state.farmSlots.push(item.slot);
          }
          events.push(
            `地上【農田】完工！目前 ${this.state.farmCount} 塊（每 5 日供糧 ${this.state.farmCount * ECONOMY_LIMITS.FARM_SUPPLY_FOOD}t）。`
          );
        } else {
          remaining.push(item);
        }
      }
      this.state.farmQueue = remaining;
      this.state.dailyMaintenance = this.calculateDailyMaintenance(rooms);
    }

    // 2. 工場生產食糧（必須有至少 1 間已通電運作中嘅工場，按升級等級提升產速與單批產量）
    const recipe = this.getActiveFoodRecipe();
    if (factorySpeedWeightedSum > 0 && recipe) {
      this.state.factoryFoodProgressHours += deltaGameHours * factorySpeedWeightedSum * factoryEff;
      const batchFoodOutput = Math.max(
        recipe.batchOutput,
        Math.round(recipe.batchOutput * bestFactoryOutputMult)
      );
      while (this.state.factoryFoodProgressHours >= recipe.productionHours) {
        if (this.state.funds >= recipe.productionCost) {
          this.state.factoryFoodProgressHours -= recipe.productionHours;
          this.state.funds -= recipe.productionCost;
          this.state.food = Math.min(
            ECONOMY_LIMITS.MAX_FOOD,
            this.state.food + batchFoodOutput
          );
          events.push(
            `工場完成生產【${recipe.name}】：糧食 +${batchFoodOutput}t（-${recipe.productionCost} 萬）。`
          );
        } else {
          this.state.factoryFoodProgressHours = recipe.productionHours;
          break;
        }
      }
    }

    // 3. 跨日結算（每 24 遊戲小時）
    const currentDay = Math.floor(totalGameHours / 24) + 1;
    let daySettled = false;
    let bankruptTriggered = false;
    let salaryArrears = false;
    let unpaidAmount = 0;

    while (this.state.lastDayProcessed < currentDay && !this.state.bankrupt) {
      this.state.lastDayProcessed += 1;
      daySettled = true;
      const day = this.state.lastDayProcessed;

      // 每 5 日農田補糧（Day 5, 10, 15...；有食糧庫時按廚師效率額外提升儲糧收成）
      if (
        day % ECONOMY_LIMITS.FARM_SUPPLY_INTERVAL_DAYS === 0 &&
        this.state.farmCount > 0
      ) {
        const harvestMult = hasGranary
          ? 1 + (bestGranaryHarvestPct / 100) * Math.min(1, granaryEff)
          : 1;
        const gain = Math.round(
          this.state.farmCount * ECONOMY_LIMITS.FARM_SUPPLY_FOOD * harvestMult
        );
        this.state.food = Math.min(ECONOMY_LIMITS.MAX_FOOD, this.state.food + gain);
        events.push(`Day ${day} 農田收成：糧食 +${gain}t！`);
      }

      // 扣除每日耗糧
      this.state.food = Math.max(
        0,
        this.state.food - this.state.dailyFoodConsumption
      );
      if (this.state.food <= 0) {
        this.state.foodShortage = true;
        this.state.loyaltyPenalty = Math.min(100, this.state.loyaltyPenalty + 5);
        events.push(
          `⚠ Day ${day} 糧食短缺！全體人員反逆度上升（累計懲罰 +${this.state.loyaltyPenalty}）。`
        );
      } else {
        this.state.foodShortage = false;
      }

      // 扣除每日薪金＋設施保養費（資金不足時夾緊至 0，觸發欠薪懲罰而非無限負資金）
      const expense = this.state.dailySalary + this.state.dailyMaintenance;
      if (this.state.funds >= expense) {
        this.state.funds = Math.max(0, Math.round(this.state.funds - expense));
        this.state.unpaidSalaryDays = 0;
        events.push(
          `Day ${day} 財務結算：薪金 -${this.state.dailySalary} 萬、保養 -${this.state.dailyMaintenance} 萬（餘額 ${this.state.funds.toLocaleString()} 萬）。`
        );
      } else {
        const shortfall = Math.max(1, Math.round(expense - Math.max(0, this.state.funds)));
        this.state.funds = 0;
        this.state.unpaidSalaryDays = (this.state.unpaidSalaryDays ?? 0) + 1;
        salaryArrears = true;
        unpaidAmount += shortfall;
        events.push(
          `⚠ Day ${day} 資金不足欠薪！欠款 ${shortfall.toLocaleString()} 萬（連續欠薪第 ${this.state.unpaidSalaryDays} 日，士氣大跌並觸發人員離職）。`
        );

        // 連續 3 日無力支付薪金與保養費方宣告破產
        if (this.state.unpaidSalaryDays >= 3) {
          this.state.bankrupt = true;
          bankruptTriggered = true;
          this.state.bankruptReason = `Day ${day} 連續 3 日無力支付薪金與設施保養費（當日欠款 ${shortfall.toLocaleString()} 萬元），基地宣告破產！`;
          events.push(`💀 破產失敗：${this.state.bankruptReason}`);
        }
      }
    }

    return { daySettled, bankruptTriggered, salaryArrears, unpaidAmount, events };
  }
}
