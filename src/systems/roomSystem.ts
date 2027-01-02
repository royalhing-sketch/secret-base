import {
  ALL_ROOMS,
  clampRoomLevel,
  clampTrapLevel,
  getRoomLevelSpec,
  getRoomUpgradeCost,
  getTrapDamage,
  getTrapMaxCharges,
  getTrapRearmCost,
  getTrapTriggerChance,
  getTrapUpgradeCost,
  MAX_ROOM_LEVEL,
  MAX_TRAP_LEVEL,
  RoomDefinition,
  RoomId,
  TRAP_DEFS,
  TrapId,
} from '../data/rooms';
import { MapSystem } from './mapSystem';
import { evaluateTrapCombo, type TrapComboId } from './trapCombo';

export const MAX_UNDERGROUND_ROOMS = 60; // 設計文件 §5.2
export const MAX_TRAPS = 20; // 設計文件 §5.2：陷阱合計 20

export type RoomStatus = 'constructing' | 'operational' | 'unpowered' | 'faulty';

export interface RoomInstance {
  id: number;
  type: RoomId;
  tx: number;
  ty: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  remainingBuildHours: number;
  totalBuildHours: number;
  powered: boolean;
  status: RoomStatus;
  workActive: boolean;
  /** 批28：設施升級等級（1–3，additive optional 兼容舊存檔） */
  level?: 1 | 2 | 3;
}

export interface TrapInstance {
  id: number;
  type: TrapId;
  tx: number;
  ty: number;
  /** 陷阱等級（1–3，舊存檔預設 1） */
  level?: number;
  /** 剩餘可用次數（0 代表已耗盡／受損待補裝） */
  charges?: number;
  /** 最大可用次數 */
  maxCharges?: number;
  /** 執行期冷卻（毫秒，不需存檔） */
  cooldownMs?: number;
}

export interface TrapTriggerResult {
  triggered: boolean;
  kind: 'damage' | 'capture' | 'instakill' | 'miss';
  damage: number;
  depleted: boolean;
  remainingCharges: number;
  maxCharges: number;
  level: number;
  /** 批22：相鄰陷阱組合加成結果（additive optional） */
  comboIds?: readonly TrapComboId[];
  comboLabel?: string;
  splashDamage?: number;
  splashRadiusPx?: number;
}

export interface RoomActionResult {
  ok: boolean;
  message: string;
  fundsDelta?: number;
  affectedRoom?: RoomInstance;
  affectedTrap?: TrapInstance;
}

export interface PowerNetworkSummary {
  hasPowerSource: boolean;
  poweredRooms: number;
  unpoweredRooms: number;
  researchPaused: boolean;
  productionPaused: boolean;
}

export class RoomSystem {
  public readonly rooms: RoomInstance[] = [];
  public readonly traps: TrapInstance[] = [];
  private nextRoomId = 1;
  private nextTrapId = 1;

  public getRoomAt(tx: number, ty: number): RoomInstance | null {
    for (const room of this.rooms) {
      if (
        tx >= room.tx &&
        tx < room.tx + room.width &&
        ty >= room.ty &&
        ty < room.ty + room.height
      ) {
        return room;
      }
    }
    return null;
  }

  public getRoomById(roomId: number): RoomInstance | null {
    for (let i = 0; i < this.rooms.length; i += 1) {
      const r = this.rooms[i]!;
      if (r.id === roomId) return r;
    }
    return null;
  }

  public normalizeRoom(room: RoomInstance): RoomInstance {
    const lv = clampRoomLevel(room.level);
    room.level = lv;
    const spec = getRoomLevelSpec(room.type, lv);
    const expectedMaxHp = Math.round(100 * spec.maxHpMult);
    if (room.maxHp < expectedMaxHp) {
      room.maxHp = expectedMaxHp;
    }
    room.hp = Math.max(0, Math.min(room.maxHp, room.hp));
    return room;
  }

  public getTrapAt(tx: number, ty: number): TrapInstance | null {
    for (let i = 0; i < this.traps.length; i += 1) {
      const t = this.traps[i]!;
      if (t.tx === tx && t.ty === ty) return t;
    }
    return null;
  }

  public getTrapById(trapId: number): TrapInstance | null {
    for (let i = 0; i < this.traps.length; i += 1) {
      const t = this.traps[i]!;
      if (t.id === trapId) return t;
    }
    return null;
  }

  public normalizeTrap(trap: TrapInstance): TrapInstance {
    const level = clampTrapLevel(trap.level);
    const maxCharges = getTrapMaxCharges(trap.type, level);
    const rawCharges =
      typeof trap.charges === 'number' && !Number.isNaN(trap.charges)
        ? Math.floor(trap.charges)
        : maxCharges;
    trap.level = level;
    trap.maxCharges = maxCharges;
    trap.charges = Math.max(0, Math.min(maxCharges, rawCharges));
    trap.cooldownMs =
      typeof trap.cooldownMs === 'number' && !Number.isNaN(trap.cooldownMs)
        ? Math.max(0, trap.cooldownMs)
        : 0;
    return trap;
  }

  public hydrateFromSave(rooms: RoomInstance[], traps: TrapInstance[]): void {
    this.rooms.splice(0, this.rooms.length, ...rooms);
    this.traps.splice(0, this.traps.length, ...traps);
    let maxRoomId = 0;
    for (let i = 0; i < this.rooms.length; i += 1) {
      const r = this.normalizeRoom(this.rooms[i]!);
      if (r.status === 'faulty') {
        r.status = 'operational';
      }
      if (r.id > maxRoomId) maxRoomId = r.id;
    }
    this.nextRoomId = maxRoomId + 1;

    let maxTrapId = 0;
    for (let i = 0; i < this.traps.length; i += 1) {
      const t = this.normalizeTrap(this.traps[i]!);
      t.cooldownMs = 0;
      if (t.id > maxTrapId) maxTrapId = t.id;
    }
    this.nextTrapId = maxTrapId + 1;
  }

  public getRepairCost(type: RoomId): number {
    return Math.floor(ALL_ROOMS[type].cost / 2);
  }

  public getBuildQueue(): RoomInstance[] {
    return this.rooms.filter((r) => r.status === 'constructing');
  }

  public getAuxPowerCount(): number {
    return this.rooms.filter(
      (r) => r.type === 'aux_power' && r.status !== 'constructing'
    ).length;
  }

  /**
   * 建造全部 12 種地下房間之一（設計文件 §5.3）
   */
  public buildRoom(
    type: RoomId,
    tx: number,
    ty: number,
    map: MapSystem,
    currentFunds: number
  ): RoomActionResult {
    if (this.rooms.length >= MAX_UNDERGROUND_ROOMS) {
      return {
        ok: false,
        message: `地下房間已達上限（${MAX_UNDERGROUND_ROOMS} 間）。`,
      };
    }

    const def: RoomDefinition = ALL_ROOMS[type];
    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：建造${def.name}需要 ${def.cost.toLocaleString()} 萬元。`,
      };
    }

    for (let dx = 0; dx < def.width; dx += 1) {
      for (let dy = 0; dy < def.height; dy += 1) {
        const cx = tx + dx;
        const cy = ty + dy;
        const tile = map.getTile(cx, cy);
        if (!tile || tile.geology !== 'excavated') {
          return {
            ok: false,
            message: `${def.name}（${def.height}x${def.width}）需要對應已挖掘空間。`,
          };
        }
        if (tile.structure === 'stairs' || tile.structure === 'elevator') {
          return {
            ok: false,
            message: '樓梯或電梯上面唔可以起房間（通路可以）。',
          };
        }
        if (this.getRoomAt(cx, cy) !== null) {
          return {
            ok: false,
            message: '該位置已經有其他房間。',
          };
        }
      }
    }

    const instant = def.buildHours <= 0;
    const room: RoomInstance = {
      id: this.nextRoomId,
      type,
      tx,
      ty,
      width: def.width,
      height: def.height,
      hp: 100,
      maxHp: 100,
      remainingBuildHours: def.buildHours,
      totalBuildHours: def.buildHours,
      powered: false,
      status: instant ? 'operational' : 'constructing',
      workActive: false,
      level: 1,
    };
    this.nextRoomId += 1;
    this.rooms.push(room);

    this.recomputePower(map);

    const timeNote = instant ? '即時完工（0h）' : `建造需時 ${def.buildHours}h`;
    return {
      ok: true,
      message: `開始建造【${def.name}】於 (${tx}, ${ty})（-${def.cost.toLocaleString()} 萬元，${timeNote}）。`,
      fundsDelta: -def.cost,
      affectedRoom: room,
    };
  }

  /**
   * 放置陷阱（設計文件 §5.4：傷害／捕獲／即死，上限合計 20）
   */
  public buildTrap(
    type: TrapId,
    tx: number,
    ty: number,
    map: MapSystem,
    currentFunds: number
  ): RoomActionResult {
    if (this.traps.length >= MAX_TRAPS) {
      return { ok: false, message: `陷阱數量已達上限（${MAX_TRAPS} 個）。` };
    }
    const def = TRAP_DEFS[type];
    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：放置${def.name}需要 ${def.cost.toLocaleString()} 萬元。`,
      };
    }
    const tile = map.getTile(tx, ty);
    if (!tile || tile.geology !== 'excavated') {
      return { ok: false, message: '陷阱必須放置喺已挖掘空間。' };
    }
    if (this.getRoomAt(tx, ty) !== null || this.getTrapAt(tx, ty) !== null) {
      return { ok: false, message: '該格已有房間或陷阱。' };
    }

    const maxCharges = getTrapMaxCharges(type, 1);
    const trap: TrapInstance = {
      id: this.nextTrapId,
      type,
      tx,
      ty,
      level: 1,
      charges: maxCharges,
      maxCharges,
      cooldownMs: 0,
    };
    this.traps.push(trap);
    this.nextTrapId += 1;

    return {
      ok: true,
      message: `已於 (${tx}, ${ty}) 放置【${def.name} Lv.1】（次數 ${maxCharges}/${maxCharges}，-${def.cost.toLocaleString()} 萬，${this.traps.length}/${MAX_TRAPS}）。`,
      fundsDelta: -def.cost,
      affectedTrap: trap,
    };
  }

  /**
   * 入侵者踩中陷阱：消耗 1 次次數、進入冷卻並回傳傷害／捕獲／即死結果
   */
  public triggerTrap(trap: TrapInstance, rng: () => number): TrapTriggerResult {
    this.normalizeTrap(trap);
    const level = trap.level ?? 1;
    const maxCharges = trap.maxCharges ?? getTrapMaxCharges(trap.type, level);
    const charges = trap.charges ?? 0;

    if (charges <= 0 || (trap.cooldownMs ?? 0) > 0) {
      return {
        triggered: false,
        kind: 'miss',
        damage: 0,
        depleted: charges <= 0,
        remainingCharges: charges,
        maxCharges,
        level,
      };
    }

    const def = TRAP_DEFS[trap.type];
    const remaining = Math.max(0, charges - 1);
    trap.charges = remaining;
    trap.cooldownMs = def.cooldownMs;

    const combo = evaluateTrapCombo(trap, this.traps);
    const dmg = Math.round(getTrapDamage(trap.type, level) * combo.damageMult);
    const baseChance = getTrapTriggerChance(trap.type, level);
    const splashDamage =
      combo.chainSplashDamageRatio > 0
        ? Math.max(10, Math.round(dmg * combo.chainSplashDamageRatio))
        : 0;
    const comboMeta = combo.active
      ? {
          comboIds: combo.combos,
          comboLabel: combo.label,
          splashDamage,
          splashRadiusPx: combo.chainSplashRadiusPx,
        }
      : {};

    if (trap.type === 'damage_trap') {
      return {
        triggered: true,
        kind: 'damage',
        damage: dmg,
        depleted: remaining === 0,
        remainingCharges: remaining,
        maxCharges,
        level,
        ...comboMeta,
      };
    }

    if (trap.type === 'capture_trap') {
      const chance = Math.min(0.98, baseChance + combo.captureChanceBonus);
      const captured = rng() < chance;
      return {
        triggered: true,
        kind: captured ? 'capture' : 'miss',
        damage: captured ? 0 : dmg,
        depleted: remaining === 0,
        remainingCharges: remaining,
        maxCharges,
        level,
        ...comboMeta,
      };
    }

    const chance = Math.min(0.98, baseChance + combo.instakillChanceBonus);
    const killed = rng() < chance;
    return {
      triggered: true,
      kind: killed ? 'instakill' : 'damage',
      damage: dmg,
      depleted: remaining === 0,
      remainingCharges: remaining,
      maxCharges,
      level,
      ...comboMeta,
    };
  }

  public rearmTrap(trap: TrapInstance, currentFunds: number): RoomActionResult {
    this.normalizeTrap(trap);
    const def = TRAP_DEFS[trap.type];
    const level = trap.level ?? 1;
    const maxCharges = trap.maxCharges ?? getTrapMaxCharges(trap.type, level);
    const charges = trap.charges ?? maxCharges;
    if (charges >= maxCharges) {
      return {
        ok: false,
        message: `【${def.name} Lv.${level}】目前次數已滿（${charges}/${maxCharges}），無需補裝。`,
      };
    }

    const cost = getTrapRearmCost(trap.type, level);
    if (currentFunds < cost) {
      return {
        ok: false,
        message: `資金不足：補裝【${def.name} Lv.${level}】需要 ${cost.toLocaleString()} 萬元。`,
      };
    }

    trap.charges = maxCharges;
    trap.cooldownMs = 0;
    return {
      ok: true,
      message: `已修復補裝【${def.name} Lv.${level}】(${trap.tx}, ${trap.ty}) 至 ${maxCharges}/${maxCharges} 次（-${cost.toLocaleString()} 萬）。`,
      fundsDelta: -cost,
      affectedTrap: trap,
    };
  }

  public rearmTrapAt(tx: number, ty: number, currentFunds: number): RoomActionResult {
    const trap = this.getTrapAt(tx, ty);
    if (!trap) {
      return { ok: false, message: '該格沒有陷阱。' };
    }
    return this.rearmTrap(trap, currentFunds);
  }

  public rearmTrapById(trapId: number, currentFunds: number): RoomActionResult {
    const trap = this.getTrapById(trapId);
    if (!trap) {
      return { ok: false, message: '找不到指定陷阱。' };
    }
    return this.rearmTrap(trap, currentFunds);
  }

  public rearmAllTraps(currentFunds: number): RoomActionResult {
    let totalCost = 0;
    let count = 0;
    for (let i = 0; i < this.traps.length; i += 1) {
      const t = this.normalizeTrap(this.traps[i]!);
      if ((t.charges ?? 0) < (t.maxCharges ?? 1)) {
        totalCost += getTrapRearmCost(t.type, t.level ?? 1);
        count += 1;
      }
    }
    if (count === 0) {
      return { ok: false, message: '所有陷阱均已滿裝填，無需補裝。' };
    }
    if (currentFunds < totalCost) {
      return {
        ok: false,
        message: `資金不足：一鍵補裝 ${count} 座陷阱需要 ${totalCost.toLocaleString()} 萬元。`,
      };
    }

    for (let i = 0; i < this.traps.length; i += 1) {
      const t = this.traps[i]!;
      if ((t.charges ?? 0) < (t.maxCharges ?? 1)) {
        t.charges = t.maxCharges ?? getTrapMaxCharges(t.type, t.level ?? 1);
        t.cooldownMs = 0;
      }
    }

    return {
      ok: true,
      message: `已一鍵修復並補裝全部 ${count} 座陷阱（-${totalCost.toLocaleString()} 萬元）！`,
      fundsDelta: -totalCost,
    };
  }

  public upgradeTrap(trap: TrapInstance, currentFunds: number): RoomActionResult {
    this.normalizeTrap(trap);
    const def = TRAP_DEFS[trap.type];
    const level = trap.level ?? 1;
    const cost = getTrapUpgradeCost(trap.type, level);
    if (cost === null || level >= MAX_TRAP_LEVEL) {
      return {
        ok: false,
        message: `【${def.name}】已達最高等級 Lv.${MAX_TRAP_LEVEL}！`,
      };
    }
    if (currentFunds < cost) {
      return {
        ok: false,
        message: `資金不足：升級【${def.name}】至 Lv.${level + 1} 需要 ${cost.toLocaleString()} 萬元。`,
      };
    }

    const nextLevel = level + 1;
    const nextMaxCharges = getTrapMaxCharges(trap.type, nextLevel);
    trap.level = nextLevel;
    trap.maxCharges = nextMaxCharges;
    trap.charges = nextMaxCharges;
    trap.cooldownMs = 0;

    return {
      ok: true,
      message: `【${def.name}】升級至 Lv.${nextLevel}！威力提升且次數擴充至 ${nextMaxCharges}/${nextMaxCharges}（-${cost.toLocaleString()} 萬）。`,
      fundsDelta: -cost,
      affectedTrap: trap,
    };
  }

  public upgradeTrapAt(tx: number, ty: number, currentFunds: number): RoomActionResult {
    const trap = this.getTrapAt(tx, ty);
    if (!trap) {
      return { ok: false, message: '該格沒有可升級的陷阱。' };
    }
    return this.upgradeTrap(trap, currentFunds);
  }

  public upgradeTrapById(trapId: number, currentFunds: number): RoomActionResult {
    const trap = this.getTrapById(trapId);
    if (!trap) {
      return { ok: false, message: '找不到指定陷阱。' };
    }
    return this.upgradeTrap(trap, currentFunds);
  }

  /**
   * 批28：升級地下設施（Lv.1 → Lv.2 → Lv.3），需工程師在場與升級資金；升級後即時提升耐久與對應產出／容量效果
   */
  public upgradeRoom(
    room: RoomInstance,
    currentFunds: number,
    hasEngineerPresent: boolean,
    free = false
  ): RoomActionResult {
    this.normalizeRoom(room);
    const def = ALL_ROOMS[room.type];
    const currentLv = clampRoomLevel(room.level);
    if (room.status === 'constructing') {
      return {
        ok: false,
        message: `【${def.name}】仍在建造中，完工後才可升級。`,
      };
    }
    if (currentLv >= MAX_ROOM_LEVEL) {
      return {
        ok: false,
        message: `【${def.name}】已達最高等級 Lv.${MAX_ROOM_LEVEL}！`,
      };
    }
    const cost = getRoomUpgradeCost(room.type, currentLv);
    if (cost === null) {
      return {
        ok: false,
        message: `【${def.name}】已達最高等級 Lv.${MAX_ROOM_LEVEL}！`,
      };
    }
    if (!free && !hasEngineerPresent) {
      return {
        ok: false,
        message: `升級【${def.name}】需要至少 1 名【工程師】在場！請先到「管理→聘用」聘用工程師。`,
      };
    }
    if (!free && currentFunds < cost) {
      return {
        ok: false,
        message: `資金不足：升級【${def.name}】至 Lv.${currentLv + 1} 需要 ${cost.toLocaleString()} 萬元。`,
      };
    }

    const nextLv = (currentLv + 1) as 2 | 3;
    const prevSpec = getRoomLevelSpec(room.type, currentLv);
    const nextSpec = getRoomLevelSpec(room.type, nextLv);
    const prevMaxHp = room.maxHp;
    const nextMaxHp = Math.round(100 * nextSpec.maxHpMult);

    room.level = nextLv;
    room.maxHp = nextMaxHp;
    room.hp = Math.min(nextMaxHp, room.hp + Math.max(0, nextMaxHp - prevMaxHp));

    const costNote = free ? '免費測試升級' : `-${cost.toLocaleString()} 萬元`;
    return {
      ok: true,
      message: `⬆ 【${def.name}】升級至 Lv.${nextLv}！（${prevSpec.primaryLabel} ${prevSpec.primaryValue}${prevSpec.primaryUnit} → ${nextSpec.primaryValue}${nextSpec.primaryUnit}，${costNote}）`,
      fundsDelta: free ? 0 : -cost,
      affectedRoom: room,
    };
  }

  public upgradeRoomById(
    roomId: number,
    currentFunds: number,
    hasEngineerPresent: boolean,
    free = false
  ): RoomActionResult {
    const room = this.getRoomById(roomId);
    if (!room) {
      return { ok: false, message: `找不到房間 #${roomId}。` };
    }
    return this.upgradeRoom(room, currentFunds, hasEngineerPresent, free);
  }

  public advanceBuildQueue(deltaGameHours: number, map: MapSystem): RoomInstance[] {
    if (deltaGameHours <= 0) return [];

    const completed: RoomInstance[] = [];
    for (const room of this.rooms) {
      if (room.status !== 'constructing') continue;
      room.remainingBuildHours = Math.max(0, room.remainingBuildHours - deltaGameHours);
      if (room.remainingBuildHours <= 0) {
        room.status = 'operational';
        completed.push(room);
      }
    }

    if (completed.length > 0) {
      this.recomputePower(map);
    }
    return completed;
  }

  public damageRoomAt(tx: number, ty: number, amount = 50, allowZero = false): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (!room) {
      return { ok: false, message: '該格無房間可以測試受損。' };
    }
    if (room.status === 'constructing') {
      return { ok: false, message: '建造中嘅房間暫不進行受損測試。' };
    }
    room.hp = Math.max(allowZero ? 0 : 10, room.hp - amount);
    const def = ALL_ROOMS[room.type];
    const repairCost = this.getRepairCost(room.type);
    return {
      ok: true,
      message: `【${def.name}】受損（HP ${room.hp}/${room.maxHp}），修理費為建造費一半（${repairCost.toLocaleString()} 萬元）。`,
      affectedRoom: room,
    };
  }

  public repairRoomAt(tx: number, ty: number, currentFunds: number): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (!room) {
      return { ok: false, message: '請點擊受損房間進行修理。' };
    }
    const def = ALL_ROOMS[room.type];
    if (room.status === 'constructing') {
      return { ok: false, message: `【${def.name}】仍在建造中，無需修理。` };
    }
    if (room.hp >= room.maxHp) {
      return { ok: false, message: `【${def.name}】目前完好無損（HP ${room.hp}/${room.maxHp}）。` };
    }

    const repairCost = this.getRepairCost(room.type);
    if (currentFunds < repairCost) {
      return {
        ok: false,
        message: `資金不足：修理【${def.name}】需要 ${repairCost.toLocaleString()} 萬元（建造費一半）。`,
      };
    }

    room.hp = room.maxHp;
    return {
      ok: true,
      message: `已修理【${def.name}】至滿血（-${repairCost.toLocaleString()} 萬元，為建造費一半）。`,
      fundsDelta: -repairCost,
      affectedRoom: room,
    };
  }

  public demolishAt(tx: number, ty: number, map: MapSystem): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (room) {
      const idx = this.rooms.indexOf(room);
      if (idx >= 0) this.rooms.splice(idx, 1);
      const def = ALL_ROOMS[room.type];
      const summary = this.recomputePower(map);
      const pauseNote =
        summary.unpoweredRooms > 0
          ? ` 警告：${summary.unpoweredRooms} 間設施因斷開動力已停運！`
          : '';
      return {
        ok: true,
        message: `已削除【${def.name}】(${room.tx}, ${room.ty})。${pauseNote}`,
        affectedRoom: room,
      };
    }

    const trap = this.getTrapAt(tx, ty);
    if (trap) {
      const idx = this.traps.indexOf(trap);
      if (idx >= 0) this.traps.splice(idx, 1);
      return {
        ok: true,
        message: `已拆除陷阱【${TRAP_DEFS[trap.type].name}】(${tx}, ${ty})。`,
      };
    }

    const tile = map.getTile(tx, ty);
    if (tile && tile.structure !== 'none') {
      const prev = tile.structure;
      tile.structure = 'none';
      tile.elevatorGroupId = null;
      const summary = this.recomputePower(map);
      const pauseNote =
        summary.unpoweredRooms > 0
          ? ` 警告：${summary.unpoweredRooms} 間設施因斷開動力已停運！`
          : '';
      return {
        ok: true,
        message: `已拆除 (${tx}, ${ty}) 嘅結構（${prev}）。${pauseNote}`,
      };
    }

    return { ok: false, message: '該格沒有可削除嘅房間、陷阱或結構。' };
  }

  public setRoomFaulty(roomId: number, map: MapSystem): RoomInstance | null {
    const room = this.rooms.find((r) => r.id === roomId) ?? null;
    if (!room || room.status === 'constructing') return null;
    room.status = 'faulty';
    room.workActive = false;
    this.recomputePower(map);
    return room;
  }

  public clearRoomFault(roomId: number, map: MapSystem): RoomInstance | null {
    const room = this.rooms.find((r) => r.id === roomId) ?? null;
    if (!room) return null;
    if (room.status === 'faulty') {
      room.status = 'operational';
    }
    this.recomputePower(map);
    return room;
  }

  public recomputePower(map: MapSystem): PowerNetworkSummary {
    const poweredCoords = new Set<string>();
    const queue: Array<{ tx: number; ty: number }> = [];
    const keyOf = (tx: number, ty: number): string => `${tx},${ty}`;

    const isConductive = (tx: number, ty: number): boolean => {
      const room = this.getRoomAt(tx, ty);
      if (room && room.status !== 'constructing') return true;
      const tile = map.getTile(tx, ty);
      return tile !== null && tile.structure !== 'none';
    };

    let hasPowerSource = false;
    for (const room of this.rooms) {
      if (
        (room.type === 'power' || room.type === 'aux_power') &&
        room.status !== 'constructing' &&
        room.status !== 'faulty'
      ) {
        if (room.type === 'power') hasPowerSource = true;
        for (let dx = 0; dx < room.width; dx += 1) {
          for (let dy = 0; dy < room.height; dy += 1) {
            const cx = room.tx + dx;
            const cy = room.ty + dy;
            const k = keyOf(cx, cy);
            if (!poweredCoords.has(k)) {
              poweredCoords.add(k);
              queue.push({ tx: cx, ty: cy });
            }
          }
        }
      }
    }

    const dirs = [
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
    ];

    while (queue.length > 0) {
      const curr = queue.shift();
      if (!curr) break;
      for (const d of dirs) {
        const nx = curr.tx + d.dx;
        const ny = curr.ty + d.dy;
        const nk = keyOf(nx, ny);
        if (poweredCoords.has(nk)) continue;
        if (isConductive(nx, ny)) {
          poweredCoords.add(nk);
          queue.push({ tx: nx, ty: ny });
        }
      }
    }

    let poweredRooms = 0;
    let unpoweredRooms = 0;
    let researchPaused = false;
    let productionPaused = false;

    for (const room of this.rooms) {
      if (room.status === 'constructing') {
        room.powered = false;
        room.workActive = false;
        continue;
      }
      if (room.status === 'faulty') {
        room.workActive = false;
        if (room.type === 'research') researchPaused = true;
        if (room.type === 'factory') productionPaused = true;
        continue;
      }

      const def = ALL_ROOMS[room.type];
      let connected = false;
      for (let dx = 0; dx < room.width; dx += 1) {
        for (let dy = 0; dy < room.height; dy += 1) {
          if (poweredCoords.has(keyOf(room.tx + dx, room.ty + dy))) {
            connected = true;
            break;
          }
        }
      }

      if (!def.requiresPower) {
        room.powered =
          room.type === 'power' || room.type === 'aux_power' ? true : connected;
        room.status = 'operational';
        room.workActive = room.powered;
        if (room.powered) poweredRooms += 1;
      } else if (connected && hasPowerSource) {
        room.powered = true;
        room.status = 'operational';
        room.workActive = room.type === 'research' || room.type === 'factory';
        poweredRooms += 1;
      } else {
        room.powered = false;
        room.status = 'unpowered';
        room.workActive = false;
        unpoweredRooms += 1;
        if (room.type === 'research') researchPaused = true;
        if (room.type === 'factory') productionPaused = true;
      }
    }

    return {
      hasPowerSource,
      poweredRooms,
      unpoweredRooms,
      researchPaused,
      productionPaused,
    };
  }
}
