import { BALANCE_CONFIG } from '../data/balance';
import type { RoomId } from '../data/rooms';
import type { AmbientStaffRole } from '../graphics/rosterSprites';
import type { RoomInstance } from './roomSystem';

/**
 * 人員聘用經濟系統（取代免費滿編）：
 * - 六種職種：文職／醫護／工程師／廚師／清潔／士兵
 * - 開局基本人手：文職 2、工程師 2、士兵 2（共 6 人）
 * - 人手上限：基礎 8 + 已完工地下設施數 × 4 + 科技加成（封頂 72）
 * - 設施效率公式：0.25 + 0.75 × 加權配比（最低保留 25%，滿編 100%）
 */

export const MAX_HIRED_STAFF_CAP = 72;
export const BASE_STAFF_CAP = 8;
export const STAFF_CAP_PER_ROOM = 4;
export const MIN_FACILITY_EFFICIENCY = 0.25;

export type HiringRoleId =
  | 'clerk'
  | 'medic'
  | 'engineer'
  | 'cook'
  | 'janitor'
  | 'soldier';

export const HIRING_ROLE_ORDER: readonly HiringRoleId[] = [
  'clerk',
  'engineer',
  'soldier',
  'medic',
  'cook',
  'janitor',
];

export interface HiringRoleDef {
  id: HiringRoleId;
  name: string;
  hireCost: number; // 一次性聘用費（萬元）
  dailySalary: number; // 每日薪金（萬元）
  purpose: string;
  visualRoles: readonly AmbientStaffRole[];
  preferredRooms: readonly RoomId[];
}

export const HIRING_ROLE_DEFS: Readonly<Record<HiringRoleId, HiringRoleDef>> = {
  clerk: {
    id: 'clerk',
    name: '文職',
    hireCost: 300,
    dailySalary: BALANCE_CONFIG.hiringDailySalary.clerk,
    purpose: '司令室／研究室／倉庫／尋問室行政支援',
    visualRoles: ['clerk_woman', 'clerk_man'],
    preferredRooms: ['command', 'research', 'warehouse', 'interrogation', 'rest'],
  },
  medic: {
    id: 'medic',
    name: '醫護',
    hireCost: 600,
    dailySalary: BALANCE_CONFIG.hiringDailySalary.medic,
    purpose: '保健室／保養所傷員治療與健康維護',
    visualRoles: ['medic'],
    preferredRooms: ['medical', 'rest'],
  },
  engineer: {
    id: 'engineer',
    name: '工程師',
    hireCost: 500,
    dailySalary: BALANCE_CONFIG.hiringDailySalary.engineer,
    purpose: '動力／工場／研究／輔動／格納庫運作',
    visualRoles: ['engineer', 'staff-worker'],
    preferredRooms: ['power', 'factory', 'research', 'aux_power', 'hangar'],
  },
  cook: {
    id: 'cook',
    name: '廚師',
    hireCost: 350,
    dailySalary: BALANCE_CONFIG.hiringDailySalary.cook,
    purpose: '食糧庫／保養所膳食供應與儲糧管理',
    visualRoles: ['cook'],
    preferredRooms: ['granary', 'rest'],
  },
  janitor: {
    id: 'janitor',
    name: '清潔',
    hireCost: 250,
    dailySalary: BALANCE_CONFIG.hiringDailySalary.janitor,
    purpose: '動力／工場／倉庫／保養／保健環境維護',
    visualRoles: ['janitor'],
    preferredRooms: ['warehouse', 'rest', 'power', 'factory', 'medical', 'hangar'],
  },
  soldier: {
    id: 'soldier',
    name: '士兵',
    hireCost: 550,
    dailySalary: BALANCE_CONFIG.hiringDailySalary.soldier,
    purpose: '保安室／尋問室巡邏戒備與迎擊入侵',
    visualRoles: ['soldier_man', 'soldier_woman'],
    preferredRooms: ['security', 'interrogation'],
  },
};

/** 開局基本人手（共 6 人：文職 2、工程師 2、士兵 2） */
export const INITIAL_HIRED_STAFF: Readonly<Record<HiringRoleId, number>> = {
  clerk: 2,
  medic: 0,
  engineer: 2,
  cook: 0,
  janitor: 0,
  soldier: 2,
};

/** 全部 12 種地下設施每間嘅職種人手需求表 */
export const ROOM_STAFF_REQUIREMENTS: Readonly<
  Record<RoomId, Partial<Readonly<Record<HiringRoleId, number>>>>
> = {
  command: { clerk: 2 },
  power: { engineer: 2, janitor: 1 },
  research: { engineer: 2, clerk: 1 },
  factory: { engineer: 2, janitor: 1 },
  warehouse: { clerk: 1, janitor: 1 },
  security: { soldier: 3 },
  rest: { cook: 1, janitor: 1, medic: 1 },
  medical: { medic: 2, janitor: 1 },
  granary: { cook: 2 },
  interrogation: { soldier: 1, clerk: 1 },
  aux_power: { engineer: 2 },
  hangar: { engineer: 2, janitor: 1 },
};

export interface StaffHiringSaveState {
  counts: Record<HiringRoleId, number>;
  unpaidSalaryDays?: number;
}

export interface FacilityEfficiencySummary {
  power: number;
  powerGridFactor: number;
  research: number;
  factory: number;
  warehouse: number;
  security: number;
  rest: number;
  medical: number;
  granary: number;
  interrogation: number;
  auxPower: number;
  hangar: number;
  command: number;
}

export interface StaffHiringHudRoleItem {
  id: HiringRoleId;
  name: string;
  count: number;
  demand: number;
  hireCost: number;
  dailySalary: number;
  purpose: string;
  canHire: boolean;
  disableReason: string | null;
}

export interface StaffHiringHudSnapshot {
  totalHired: number;
  staffCap: number;
  completedRoomCount: number;
  techCapBonus: number;
  dailyHiringSalary: number;
  unpaidSalaryDays: number;
  roles: StaffHiringHudRoleItem[];
  efficiency: FacilityEfficiencySummary;
  shortageSummary: string;
}

export function createInitialHiredCounts(): Record<HiringRoleId, number> {
  return {
    clerk: INITIAL_HIRED_STAFF.clerk,
    medic: INITIAL_HIRED_STAFF.medic,
    engineer: INITIAL_HIRED_STAFF.engineer,
    cook: INITIAL_HIRED_STAFF.cook,
    janitor: INITIAL_HIRED_STAFF.janitor,
    soldier: INITIAL_HIRED_STAFF.soldier,
  };
}

export function getTotalHiredStaff(counts: Readonly<Record<HiringRoleId, number>>): number {
  let sum = 0;
  for (const role of HIRING_ROLE_ORDER) {
    sum += counts[role] ?? 0;
  }
  return sum;
}

export function calculateStaffCap(
  rooms: readonly RoomInstance[],
  techCapBonus = 0
): { cap: number; completedRoomCount: number; safeTechBonus: number } {
  let completedRoomCount = 0;
  for (let i = 0; i < rooms.length; i += 1) {
    if (rooms[i]!.status !== 'constructing') {
      completedRoomCount += 1;
    }
  }
  const safeTechBonus =
    Number.isFinite(techCapBonus) && techCapBonus > 0 ? Math.floor(techCapBonus) : 0;
  const raw = BASE_STAFF_CAP + completedRoomCount * STAFF_CAP_PER_ROOM + safeTechBonus;
  return {
    cap: Math.max(BASE_STAFF_CAP, Math.min(MAX_HIRED_STAFF_CAP, raw)),
    completedRoomCount,
    safeTechBonus,
  };
}

export function calculateDailyHiringSalary(
  counts: Readonly<Record<HiringRoleId, number>>
): number {
  let total = 0;
  for (const role of HIRING_ROLE_ORDER) {
    total += (counts[role] ?? 0) * HIRING_ROLE_DEFS[role].dailySalary;
  }
  return total;
}

export function calculateRoleDemands(
  rooms: readonly RoomInstance[]
): Record<HiringRoleId, number> {
  const demand: Record<HiringRoleId, number> = {
    clerk: 0,
    medic: 0,
    engineer: 0,
    cook: 0,
    janitor: 0,
    soldier: 0,
  };
  for (let i = 0; i < rooms.length; i += 1) {
    const room = rooms[i]!;
    if (room.status === 'constructing') continue;
    const req = ROOM_STAFF_REQUIREMENTS[room.type];
    for (const role of HIRING_ROLE_ORDER) {
      const need = req[role];
      if (need && need > 0) {
        demand[role] += need;
      }
    }
  }
  return demand;
}

export function calculateRoleCoverages(
  counts: Readonly<Record<HiringRoleId, number>>,
  demands: Readonly<Record<HiringRoleId, number>>
): Record<HiringRoleId, number> {
  const cov: Record<HiringRoleId, number> = {
    clerk: 1,
    medic: 1,
    engineer: 1,
    cook: 1,
    janitor: 1,
    soldier: 1,
  };
  for (const role of HIRING_ROLE_ORDER) {
    const req = demands[role] ?? 0;
    if (req <= 0) {
      cov[role] = 1;
    } else {
      const have = Math.max(0, counts[role] ?? 0);
      cov[role] = Math.min(1, have / req);
    }
  }
  return cov;
}

/**
 * 計算單一設施類型嘅運作效率（0.25–1.0）：
 * efficiency = 0.25 + 0.75 * (Σ req[r] * coverage[r] / Σ req[r])
 */
export function calculateRoomTypeEfficiency(
  roomType: RoomId,
  coverages: Readonly<Record<HiringRoleId, number>>
): number {
  const req = ROOM_STAFF_REQUIREMENTS[roomType];
  let weighted = 0;
  let totalWeight = 0;
  for (const role of HIRING_ROLE_ORDER) {
    const w = req[role] ?? 0;
    if (w > 0) {
      weighted += w * (coverages[role] ?? 0);
      totalWeight += w;
    }
  }
  if (totalWeight <= 0) return 1;
  const ratio = Math.max(0, Math.min(1, weighted / totalWeight));
  return Math.round((MIN_FACILITY_EFFICIENCY + (1 - MIN_FACILITY_EFFICIENCY) * ratio) * 1000) / 1000;
}

export function calculateFacilityEfficiencies(
  counts: Readonly<Record<HiringRoleId, number>>,
  rooms: readonly RoomInstance[]
): {
  demands: Record<HiringRoleId, number>;
  efficiency: FacilityEfficiencySummary;
} {
  const demands = calculateRoleDemands(rooms);
  const coverages = calculateRoleCoverages(counts, demands);

  const hasPowerRoom = rooms.some(
    (r) => r.type === 'power' && r.status !== 'constructing'
  );
  const power = calculateRoomTypeEfficiency('power', coverages);
  const powerGridFactor = hasPowerRoom ? 0.5 + 0.5 * power : 1;

  return {
    demands,
    efficiency: {
      power,
      powerGridFactor: Math.round(powerGridFactor * 1000) / 1000,
      research: calculateRoomTypeEfficiency('research', coverages),
      factory: calculateRoomTypeEfficiency('factory', coverages),
      warehouse: calculateRoomTypeEfficiency('warehouse', coverages),
      security: calculateRoomTypeEfficiency('security', coverages),
      rest: calculateRoomTypeEfficiency('rest', coverages),
      medical: calculateRoomTypeEfficiency('medical', coverages),
      granary: calculateRoomTypeEfficiency('granary', coverages),
      interrogation: calculateRoomTypeEfficiency('interrogation', coverages),
      auxPower: calculateRoomTypeEfficiency('aux_power', coverages),
      hangar: calculateRoomTypeEfficiency('hangar', coverages),
      command: calculateRoomTypeEfficiency('command', coverages),
    },
  };
}

/**
 * 舊存檔向下相容：若無 staffHiring 欄位，按現有已完工設施推測合理人手（保底開局 6 人、唔過上限）
 */
export function inferLegacyHiredStaff(
  rooms: readonly RoomInstance[],
  techCapBonus = 0
): Record<HiringRoleId, number> {
  const { cap } = calculateStaffCap(rooms, techCapBonus);
  const base = createInitialHiredCounts();
  const demands = calculateRoleDemands(rooms);
  const result: Record<HiringRoleId, number> = { ...base };

  for (const role of HIRING_ROLE_ORDER) {
    result[role] = Math.max(base[role], demands[role]);
  }

  let total = getTotalHiredStaff(result);
  while (total > cap) {
    // 優先縮減超出初始值嘅高人數職種
    let maxRole: HiringRoleId | null = null;
    let maxExcess = 0;
    for (const role of HIRING_ROLE_ORDER) {
      const excess = result[role] - base[role];
      if (excess > maxExcess) {
        maxExcess = excess;
        maxRole = role;
      }
    }
    if (!maxRole) {
      // 連保底都超（極端情況）就由最多人數扣減
      for (const role of HIRING_ROLE_ORDER) {
        if (result[role] > 0 && (!maxRole || result[role] > result[maxRole])) {
          maxRole = role;
        }
      }
    }
    if (!maxRole) break;
    result[maxRole] -= 1;
    total -= 1;
  }

  return result;
}

/**
 * 讀檔清洗：防 NaN／負數／非數字／總數超 72
 */
export function sanitizeStaffHiringSave(
  raw: StaffHiringSaveState | undefined,
  rooms: readonly RoomInstance[],
  techCapBonus = 0
): { counts: Record<HiringRoleId, number>; unpaidSalaryDays: number } {
  if (!raw || !raw.counts || typeof raw.counts !== 'object') {
    return {
      counts: inferLegacyHiredStaff(rooms, techCapBonus),
      unpaidSalaryDays: 0,
    };
  }

  const counts: Record<HiringRoleId, number> = {
    clerk: 0,
    medic: 0,
    engineer: 0,
    cook: 0,
    janitor: 0,
    soldier: 0,
  };

  for (const role of HIRING_ROLE_ORDER) {
    const val = raw.counts[role];
    if (typeof val === 'number' && Number.isFinite(val)) {
      counts[role] = Math.max(0, Math.min(MAX_HIRED_STAFF_CAP, Math.floor(val)));
    } else {
      counts[role] = 0;
    }
  }

  let total = getTotalHiredStaff(counts);
  while (total > MAX_HIRED_STAFF_CAP) {
    let largest: HiringRoleId = 'clerk';
    for (const role of HIRING_ROLE_ORDER) {
      if (counts[role] > counts[largest]) {
        largest = role;
      }
    }
    if (counts[largest] <= 0) break;
    counts[largest] -= 1;
    total -= 1;
  }

  const unpaidSalaryDays =
    typeof raw.unpaidSalaryDays === 'number' && Number.isFinite(raw.unpaidSalaryDays)
      ? Math.max(0, Math.min(10, Math.floor(raw.unpaidSalaryDays)))
      : 0;

  return { counts, unpaidSalaryDays };
}

export function buildShortageSummary(
  counts: Readonly<Record<HiringRoleId, number>>,
  demands: Readonly<Record<HiringRoleId, number>>
): string {
  const missing: string[] = [];
  for (const role of HIRING_ROLE_ORDER) {
    const gap = (demands[role] ?? 0) - (counts[role] ?? 0);
    if (gap > 0) {
      missing.push(`${HIRING_ROLE_DEFS[role].name}缺${gap}`);
    }
  }
  if (missing.length === 0) {
    return '✓ 已建設施人手充足（全效運作 100%）';
  }
  return `⚠ 人手不足：${missing.join('、')}（效率按比例下降）`;
}

export class StaffHiringSystem {
  public counts: Record<HiringRoleId, number>;
  public unpaidSalaryDays = 0;

  constructor() {
    this.counts = createInitialHiredCounts();
  }

  public reset(): void {
    this.counts = createInitialHiredCounts();
    this.unpaidSalaryDays = 0;
  }

  public getTotalHired(): number {
    return getTotalHiredStaff(this.counts);
  }

  public getDailySalary(): number {
    return calculateDailyHiringSalary(this.counts);
  }

  public getStaffCap(rooms: readonly RoomInstance[], techCapBonus = 0): number {
    return calculateStaffCap(rooms, techCapBonus).cap;
  }

  public hire(
    role: HiringRoleId,
    rooms: readonly RoomInstance[],
    currentFunds: number,
    bankrupt: boolean,
    techCapBonus = 0
  ): { ok: boolean; message: string; cost: number } {
    const def = HIRING_ROLE_DEFS[role];
    if (bankrupt) {
      return { ok: false, message: '基地已破產，無法聘用新人員。', cost: 0 };
    }
    const { cap } = calculateStaffCap(rooms, techCapBonus);
    const total = this.getTotalHired();
    if (total >= cap) {
      return {
        ok: false,
        message: `人手已達上限（${total}/${cap}）！請建造更多地下設施（每間 +${STAFF_CAP_PER_ROOM} 名額）或解鎖科技擴充。`,
        cost: 0,
      };
    }
    if (currentFunds < def.hireCost) {
      return {
        ok: false,
        message: `資金不足：聘用【${def.name}】需要 ${def.hireCost.toLocaleString()} 萬元（目前 ${Math.floor(currentFunds).toLocaleString()} 萬）。`,
        cost: 0,
      };
    }

    this.counts[role] += 1;
    return {
      ok: true,
      message: `已聘用 1 名【${def.name}】（聘用費 -${def.hireCost.toLocaleString()} 萬，日薪 ${def.dailySalary} 萬｜總人手 ${this.getTotalHired()}/${cap}）。`,
      cost: def.hireCost,
    };
  }

  /**
   * 欠薪離職處理：隨機或依最高日薪比例令 1 名已聘人員離職（至少保留 1 人避免完全空城）
   */
  public resignOneDueToArrears(rng: () => number): HiringRoleId | null {
    const total = this.getTotalHired();
    if (total <= 1) return null;

    const candidates: HiringRoleId[] = [];
    for (const role of HIRING_ROLE_ORDER) {
      if (this.counts[role] > 0) {
        candidates.push(role);
      }
    }
    if (candidates.length === 0) return null;

    // 優先從人數 > 1 或高薪職種挑選離職者
    const multiCandidates = candidates.filter((r) => this.counts[r] > 1);
    const pool = multiCandidates.length > 0 ? multiCandidates : candidates;
    const picked = pool[Math.floor(rng() * pool.length)] ?? pool[0]!;
    this.counts[picked] = Math.max(0, this.counts[picked] - 1);
    return picked;
  }

  public hydrateFromSave(
    raw: StaffHiringSaveState | undefined,
    rooms: readonly RoomInstance[],
    techCapBonus = 0
  ): void {
    const clean = sanitizeStaffHiringSave(raw, rooms, techCapBonus);
    this.counts = clean.counts;
    this.unpaidSalaryDays = clean.unpaidSalaryDays;
  }

  public toSaveState(): StaffHiringSaveState {
    return {
      counts: { ...this.counts },
      unpaidSalaryDays: this.unpaidSalaryDays,
    };
  }

  public getHudSnapshot(
    rooms: readonly RoomInstance[],
    currentFunds: number,
    bankrupt: boolean,
    techCapBonus = 0
  ): StaffHiringHudSnapshot {
    const { cap, completedRoomCount, safeTechBonus } = calculateStaffCap(rooms, techCapBonus);
    const totalHired = this.getTotalHired();
    const { demands, efficiency } = calculateFacilityEfficiencies(this.counts, rooms);
    const fullCap = totalHired >= cap;

    const roles: StaffHiringHudRoleItem[] = HIRING_ROLE_ORDER.map((roleId) => {
      const def = HIRING_ROLE_DEFS[roleId];
      let disableReason: string | null = null;
      if (bankrupt) {
        disableReason = '已破產';
      } else if (fullCap) {
        disableReason = '名額已滿';
      } else if (currentFunds < def.hireCost) {
        disableReason = '資金不足';
      }
      return {
        id: roleId,
        name: def.name,
        count: this.counts[roleId],
        demand: demands[roleId],
        hireCost: def.hireCost,
        dailySalary: def.dailySalary,
        purpose: def.purpose,
        canHire: disableReason === null,
        disableReason,
      };
    });

    return {
      totalHired,
      staffCap: cap,
      completedRoomCount,
      techCapBonus: safeTechBonus,
      dailyHiringSalary: this.getDailySalary(),
      unpaidSalaryDays: this.unpaidSalaryDays,
      roles,
      efficiency,
      shortageSummary: buildShortageSummary(this.counts, demands),
    };
  }
}
