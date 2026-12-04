import { ALL_ROOMS, RoomDefinition, RoomId, TRAP_DEFS, TrapId } from '../data/rooms';
import { MapSystem } from './mapSystem';

export const MAX_UNDERGROUND_ROOMS = 60; // 設計文件 §5.2
export const MAX_TRAPS = 20; // 設計文件 §5.2：陷阱合計 20

export type RoomStatus = 'constructing' | 'operational' | 'unpowered';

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
}

export interface TrapInstance {
  id: number;
  type: TrapId;
  tx: number;
  ty: number;
}

export interface RoomActionResult {
  ok: boolean;
  message: string;
  fundsDelta?: number;
  affectedRoom?: RoomInstance;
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

  public getTrapAt(tx: number, ty: number): TrapInstance | null {
    return this.traps.find((t) => t.tx === tx && t.ty === ty) ?? null;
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

    this.traps.push({ id: this.nextTrapId, type, tx, ty });
    this.nextTrapId += 1;

    return {
      ok: true,
      message: `已於 (${tx}, ${ty}) 放置【${def.name}】（-${def.cost.toLocaleString()} 萬，${this.traps.length}/${MAX_TRAPS}）。`,
      fundsDelta: -def.cost,
    };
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

  public damageRoomAt(tx: number, ty: number, amount = 50): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (!room) {
      return { ok: false, message: '該格無房間可以測試受損。' };
    }
    if (room.status === 'constructing') {
      return { ok: false, message: '建造中嘅房間暫不進行受損測試。' };
    }
    room.hp = Math.max(10, room.hp - amount);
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
        room.status !== 'constructing'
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
