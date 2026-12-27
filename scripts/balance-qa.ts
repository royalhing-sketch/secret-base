/**
 * 《秘密基地》批13 平衡模擬與 QA 驗證腳本（可直接重跑）
 * 直接引入 src/data 與 src/systems 真實邏輯，驗證：
 * 1. 開局 30 日正義／惡方經濟唔會無故破產、唔會未收成先斷糧、亦唔會零經營自動無限錢
 * 2. 敵方基地開發度與波次強度喺 30 日內及第 1–5 關平順遞增（唔再第 9 日衝頂）
 * 3. 巨機換裝／自訂英雄／五機合體冇單一單位碾壓失衡
 * 4. 出擊成本與地獄巨機冷卻曲線合理
 */

import { BALANCE_CONFIG } from '../src/data/balance';
import type { FactionId } from '../src/data/goods';
import { computeDailyDemand, PRICING_POLICIES } from '../src/data/management';
import { getMissionById } from '../src/data/missions';
import { ALL_ROOMS, RoomId, SURFACE_FACILITIES } from '../src/data/rooms';
import {
  CUSTOM_HERO_ROLE_PRESETS,
  GIANT_MECH_LOADOUTS,
  R2_HERO_UNITS,
  SENTAI_FUSION_CONFIG,
} from '../src/data/units';
import { EconomySystem } from '../src/systems/economy';
import { EnemyAISystem } from '../src/systems/enemyAI';
import { FacilitySystem } from '../src/systems/facilitySystem';
import { PersonnelSystem } from '../src/systems/personnelSystem';
import type { RoomInstance } from '../src/systems/roomSystem';
import {
  calculateFacilityEfficiencies,
  HiringRoleId,
  StaffHiringSystem,
} from '../src/systems/staffHiring';

interface SimScenarioResult {
  name: string;
  faction: FactionId;
  bankrupt: boolean;
  bankruptDay: number | null;
  unpaidDays: number;
  foodShortageDays: number;
  day1Expense: number;
  day1FoodUse: number;
  minFunds: number;
  day30Funds: number;
  day30Food: number;
}

function makeRoom(id: number, type: RoomId): RoomInstance {
  const def = ALL_ROOMS[type];
  return {
    id,
    type,
    tx: id * 2,
    ty: 2,
    width: def.width,
    height: def.height,
    hp: 100,
    maxHp: 100,
    remainingBuildHours: 0,
    totalBuildHours: def.buildHours,
    powered: true,
    status: 'operational',
    workActive: true,
  };
}

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function simulate30Days(options: {
  name: string;
  faction: FactionId;
  buildStarterEconomy: boolean;
  expandMidGame: boolean;
  waveIntervalDays: number | null;
}): SimScenarioResult {
  const mission = getMissionById(1);
  const econ = new EconomySystem(mission.startingFunds, mission.startingFood);
  const personnel = new PersonnelSystem(options.faction);
  const hiring = new StaffHiringSystem();
  const facilities = new FacilitySystem();
  const rng = createSeededRng(20261226);

  const rooms: RoomInstance[] = [
    makeRoom(1, 'command'),
    makeRoom(2, 'power'),
    makeRoom(3, 'research'),
    makeRoom(4, 'factory'),
    makeRoom(5, 'warehouse'),
    makeRoom(6, 'security'),
  ];

  // 扣除初期 4 間額外基礎房間造價（command/power 視為開局核心，其餘 4 間由初始資金建造）
  const starterRoomCost =
    ALL_ROOMS.research.cost +
    ALL_ROOMS.factory.cost +
    ALL_ROOMS.warehouse.cost +
    ALL_ROOMS.security.cost;
  econ.spendFunds(starterRoomCost);

  if (options.buildStarterEconomy) {
    const dRes = facilities.buildSurface('dept_store', 1, econ.state.funds, 3);
    if (dRes.ok && dRes.fundsDelta) econ.addFunds(dRes.fundsDelta);
    const hRes = facilities.buildSurface('hotel', 1, econ.state.funds, 6);
    if (hRes.ok && hRes.fundsDelta) econ.addFunds(hRes.fundsDelta);
    econ.buildFarm(0);
  }

  const syncStaff = (): void => {
    econ.state.staffCount = personnel.getActiveRoster().length + hiring.getTotalHired();
    econ.state.dailySalary = personnel.getDailyPayroll() + hiring.getDailySalary();
  };
  syncStaff();
  econ.state.dailyMaintenance = econ.calculateDailyMaintenance(rooms);
  const day1Expense = econ.state.dailySalary + econ.state.dailyMaintenance;
  const day1FoodUse = econ.state.staffCount * BALANCE_CONFIG.economy.foodPerStaffPerDay;

  let totalHours = 0;
  let unpaidDays = 0;
  let foodShortageDays = 0;
  let bankruptDay: number | null = null;
  let minFunds = econ.state.funds;
  let publicSupport = 60;
  const policy = PRICING_POLICIES.standard;

  for (let day = 1; day <= 30; day += 1) {
    // 積極擴張情境：Day 6 建格納庫＋加建百貨店／農田＋補聘 4 名人手
    if (options.expandMidGame && day === 6) {
      if (econ.spendFunds(ALL_ROOMS.hangar.cost)) {
        rooms.push(makeRoom(7, 'hangar'));
      }
      const d2 = facilities.buildSurface('dept_store', 1, econ.state.funds, 4);
      if (d2.ok && d2.fundsDelta) econ.addFunds(d2.fundsDelta);
      econ.buildFarm(1);
      const hires: HiringRoleId[] = ['engineer', 'janitor', 'soldier', 'medic'];
      for (const role of hires) {
        const res = hiring.hire(role, rooms, econ.state.funds, econ.state.bankrupt, 0);
        if (res.ok) econ.spendFunds(res.cost);
      }
      syncStaff();
    }

    // 模擬固定週期迎擊敵襲（扣除出擊成本、獲得普通難度波次賞金）
    if (options.waveIntervalDays && day % options.waveIntervalDays === 0 && !econ.state.bankrupt) {
      if (options.expandMidGame && day >= 8) {
        econ.spendFunds(
          BALANCE_CONFIG.sortieCost.giantFunds + BALANCE_CONFIG.sortieCost.supportJetFunds
        );
      }
      econ.addFunds(2000);
    }

    // 推進 24 小時（每 6 小時一格）
    for (let step = 0; step < 4; step += 1) {
      totalHours += 6;
      const eff = calculateFacilityEfficiencies(hiring.counts, rooms).efficiency;
      const tick = econ.advance(6, totalHours, rooms, {
        factoryEff: eff.factory * eff.powerGridFactor,
        granaryEff: eff.granary,
        hasGranary: rooms.some((r) => r.type === 'granary'),
      });
      if (tick.daySettled) {
        // 模擬與 BaseScene 一致嘅每日商品補貨＋地上經濟結算
        const dailyGoods = Math.max(
          1,
          Math.round(4 * eff.factory * eff.powerGridFactor + 2 * eff.warehouse)
        );
        econ.state.goods = Math.min(200, econ.state.goods + dailyGoods);

        const hasBroadcast = facilities.surface.some((s) => s.type === 'broadcast');
        const demand = computeDailyDemand(day, rng(), hasBroadcast, publicSupport, 0);
        let rawBase = 0;
        let retailUnits = 0;
        for (const s of facilities.surface) {
          rawBase += SURFACE_FACILITIES[s.type].dailyIncome;
          if (s.type === 'dept_store') retailUnits += 8;
          else if (s.type === 'hotel') retailUnits += 7;
        }
        if (econ.state.farmCount > 0 && econ.state.food > 300) {
          rawBase += econ.state.farmCount * 120;
          retailUnits += econ.state.farmCount * 2;
        }
        const goodsToSell = Math.min(
          econ.state.goods,
          Math.max(0, Math.round(retailUnits * demand.demandIndex * policy.volumeMult))
        );
        econ.state.goods -= goodsToSell;
        const goodsSales = Math.round(goodsToSell * 48 * policy.priceMult * demand.demandIndex);
        const stockFactor = retailUnits > 0 && econ.state.goods <= 0 ? 0.65 : 1.0;
        const demandPriceFactor =
          (0.85 + demand.demandIndex * 0.15) * (0.8 + policy.priceMult * 0.2);
        const commandFactor = 0.8 + 0.2 * eff.command;
        const surfaceBase = Math.round(rawBase * stockFactor * demandPriceFactor * commandFactor);
        if (!econ.state.bankrupt) {
          econ.addFunds(surfaceBase + goodsSales);
        }
        publicSupport = Math.min(100, publicSupport + policy.supportDailyDelta);

        if (tick.salaryArrears) unpaidDays += 1;
        if (econ.state.foodShortage) foodShortageDays += 1;
        if (tick.bankruptTriggered && bankruptDay === null) bankruptDay = day;
      }
      if (econ.state.funds < minFunds) minFunds = econ.state.funds;
    }
  }

  return {
    name: options.name,
    faction: options.faction,
    bankrupt: econ.state.bankrupt,
    bankruptDay,
    unpaidDays,
    foodShortageDays,
    day1Expense,
    day1FoodUse,
    minFunds,
    day30Funds: econ.state.funds,
    day30Food: econ.state.food,
  };
}

const failures: string[] = [];
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    failures.push(msg);
    console.error(`❌ FAIL: ${msg}`);
  } else {
    console.log(`✅ PASS: ${msg}`);
  }
}

console.log('=== 《秘密基地》批13 平衡模擬 QA 報告 ===\n');

// 1. 30 日經濟模擬
const scenarios: SimScenarioResult[] = [
  simulate30Days({
    name: '正義方・穩健開局（1百貨+1旅館+1農田，每4日1波）',
    faction: 'justice',
    buildStarterEconomy: true,
    expandMidGame: false,
    waveIntervalDays: 4,
  }),
  simulate30Days({
    name: '惡方・穩健開局（1百貨+1旅館+1農田，每4日1波）',
    faction: 'evil',
    buildStarterEconomy: true,
    expandMidGame: false,
    waveIntervalDays: 4,
  }),
  simulate30Days({
    name: '正義方・積極擴張（Day6格納庫+請4人+出巨機戰機）',
    faction: 'justice',
    buildStarterEconomy: true,
    expandMidGame: true,
    waveIntervalDays: 4,
  }),
  simulate30Days({
    name: '壓力測試・零地上收入唔打波（驗證唔會憑空無限資金）',
    faction: 'justice',
    buildStarterEconomy: false,
    expandMidGame: false,
    waveIntervalDays: null,
  }),
];

for (const r of scenarios) {
  console.log(
    `[經濟] ${r.name}\n` +
      `  Day1 日支出=${r.day1Expense}萬 / 日耗糧=${r.day1FoodUse}t | ` +
      `最低資金=${r.minFunds}萬 | Day30 資金=${r.day30Funds}萬 / 糧食=${r.day30Food}t | ` +
      `欠薪日=${r.unpaidDays} | 斷糧日=${r.foodShortageDays} | 破產=${r.bankrupt ? `Day ${r.bankruptDay}` : '否'}`
  );
}

const [jBasic, eBasic, jExpand, stressIdle] = scenarios;
assert(!jBasic!.bankrupt && jBasic!.unpaidDays === 0, '正義方穩健開局 30 日零破產、零欠薪');
assert(jBasic!.foodShortageDays === 0, '正義方穩健開局 30 日零斷糧');
assert(
  jBasic!.day30Funds >= 8000 && jBasic!.day30Funds <= 80000,
  `正義方穩健開局 Day30 資金落於健康區間（實測 ${jBasic!.day30Funds} 萬，預期 8,000–80,000 萬）`
);
assert(!eBasic!.bankrupt && eBasic!.unpaidDays === 0, '惡方穩健開局 30 日零破產、零欠薪');
assert(eBasic!.foodShortageDays === 0, '惡方穩健開局 30 日零斷糧');
assert(!jExpand!.bankrupt && jExpand!.unpaidDays === 0, '正義方積極擴張＋出擊巨機 30 日零破產、零欠薪');
assert(
  stressIdle!.bankrupt && (stressIdle!.bankruptDay ?? 0) >= 12,
  `零經營壓力測試於 Day ${stressIdle!.bankruptDay} 破產（有 ≥12 日反應緩衝，同時唔會零經營無限錢）`
);

// 2. 敵基地 30 日開發曲線與波次強度遞增
console.log('\n--- 敵波次與基地開發 30 日曲線 ---');
const aiM1 = new EnemyAISystem(1);
const checkpoints: Array<{ day: number; devLv: number; devPts: number; hpMult: number; atkMult: number }> = [];
for (let day = 1; day <= 30; day += 1) {
  if (day > 1) aiM1.advanceDevelopment(24);
  const sum = aiM1.getMirrorSummary();
  const sc = aiM1.getWaveScalingProfile();
  if ([1, 5, 10, 15, 20, 25, 30].includes(day)) {
    checkpoints.push({
      day,
      devLv: sum.devLevel,
      devPts: sum.devPercent,
      hpMult: sc.hpMultiplier,
      atkMult: sc.atkMultiplier,
    });
    console.log(
      `  Mission 1 Day ${String(day).padStart(2, ' ')}: Dev Lv.${sum.devLevel} (${sum.devPercent}%) | HP×${sc.hpMultiplier} ATK×${sc.atkMultiplier}`
    );
  }
}

const cpDay1 = checkpoints.find((c) => c.day === 1)!;
const cpDay10 = checkpoints.find((c) => c.day === 10)!;
const cpDay30 = checkpoints.find((c) => c.day === 30)!;
assert(cpDay1.devLv === 1, `Mission 1 Day 1 敵開發度為 Lv.1（實測 Lv.${cpDay1.devLv}）`);
assert(cpDay10.devLv < 5, `Mission 1 Day 10 未提前衝爆 Lv.5（實測 Lv.${cpDay10.devLv}，修復舊版 Day9 衝頂）`);
assert(cpDay30.devLv >= 4, `Mission 1 Day 30 敵威脅遞增至 Lv.4+（實測 Lv.${cpDay30.devLv}）`);

let monotonic = true;
for (let i = 1; i < checkpoints.length; i += 1) {
  if (
    checkpoints[i]!.hpMult < checkpoints[i - 1]!.hpMult ||
    checkpoints[i]!.atkMult < checkpoints[i - 1]!.atkMult
  ) {
    monotonic = false;
  }
}
assert(monotonic, 'Mission 1 第 1→30 日波次 HP/ATK 倍率單調遞增');

// 跨關卡（Mission 1→5）首波總戰力遞增驗證
const missionWavePower: number[] = [];
for (let mId = 1; mId <= 5; mId += 1) {
  const ai = new EnemyAISystem(mId);
  const w = ai.buildNextIncomingWave(0, { wavesCleared: 1, day: 5 });
  const totalPower = w.enemies.reduce((sum, e) => sum + e.maxHp + e.atk * 3, 0);
  missionWavePower.push(totalPower);
  console.log(`  Mission ${mId} 標準波次總戰力指數=${totalPower}（敵數 ${w.enemies.length}）`);
}
let missionMonotonic = true;
for (let i = 1; i < missionWavePower.length; i += 1) {
  if (missionWavePower[i]! <= missionWavePower[i - 1]!) missionMonotonic = false;
}
assert(missionMonotonic, 'Mission 1→5 跨關卡波次戰力嚴格遞增');

// 3. 單位碾壓檢查
console.log('\n--- 單位與巨機換裝平衡檢查 ---');
const loadoutDps = Object.fromEntries(
  GIANT_MECH_LOADOUTS.map((l) => [
    l.id,
    Number((l.atkMultiplier / (l.fireCooldownMs / 1000)).toFixed(3)),
  ])
);
console.log('  巨機三態 DPS 指數:', loadoutDps);
assert(
  loadoutDps.melee_heavy! > loadoutDps.flight_highspeed! &&
    loadoutDps.ranged_artillery! >= loadoutDps.melee_heavy! * 0.8,
  `巨機換裝無單態碾壓（近戰 ${loadoutDps.melee_heavy} > 飛行 ${loadoutDps.flight_highspeed}，遠程 ${loadoutDps.ranged_artillery} 達近戰 80%+）`
);

const maxR2Atk = Math.max(...R2_HERO_UNITS.map((u) => u.atk));
const customAtkPreset = CUSTOM_HERO_ROLE_PRESETS.find((p) => p.id === 'atk')!;
assert(
  customAtkPreset.atk <= maxR2Atk,
  `自訂攻擊型英雄攻(${customAtkPreset.atk})唔超過 R2 英雄上限(${maxR2Atk})`
);

const maxSentaiFinishers = Math.floor(
  SENTAI_FUSION_CONFIG.justice.durationMs / SENTAI_FUSION_CONFIG.justice.finisherCooldownMs
);
assert(
  maxSentaiFinishers <= 2,
  `五機合體單次最多發動 ${maxSentaiFinishers} 次全屏必殺（上限 ≤2）`
);

// 4. 出擊成本與地獄巨機冷卻檢查
const maxHellHours =
  BALANCE_CONFIG.giantCooldown.hellBaseHours + BALANCE_CONFIG.giantCooldown.hellDamageHoursSpan;
const maxHellCost =
  BALANCE_CONFIG.giantCooldown.hellBaseRepairCost +
  BALANCE_CONFIG.giantCooldown.hellDamageRepairCostSpan;
assert(
  maxHellHours <= 24 && maxHellCost <= 1000,
  `地獄巨機大破冷卻封頂合理（${maxHellHours}h / ${maxHellCost} 萬）`
);
assert(
  BALANCE_CONFIG.sortieCost.giantFunds + BALANCE_CONFIG.sortieCost.supportJetFunds < 2000,
  `巨機＋戰機合計出擊費（${BALANCE_CONFIG.sortieCost.giantFunds + BALANCE_CONFIG.sortieCost.supportJetFunds} 萬）低於普通波次獎金（2,000 萬）`
);

console.log(`\n結果：${failures.length === 0 ? '全部通過 ✅' : `失敗 ${failures.length} 項 ❌`}`);
if (failures.length > 0) {
  process.exit(1);
}
