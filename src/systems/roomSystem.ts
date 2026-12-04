import { PHASE1_ROOMS, Phase1RoomId, RoomDefinition } from '../data/rooms';
import { MapSystem } from './mapSystem';

export const MAX_UNDERGROUND_ROOMS = 60; // 設計文件 §5.2

export type RoomStatus = 'constructing' | 'operational' | 'unpowered';

export interface RoomInstance {
  id: number;
  type: Phase1RoomId;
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
  /** 模擬研究／生產運作狀態：供電中為 true，斷動力即刻暫停為 false */
  workActive: boolean;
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
  private nextRoomId = 1;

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

  public getRepairCost(type: Phase1RoomId): number {
    // 設計文件 §5.2：修理費＝建造費一半
    return Math.floor(PHASE1_ROOMS[type].cost / 2);
  }

  public getBuildQueue(): RoomInstance[] {
    return this.rooms.filter((r) => r.status === 'constructing');
  }

  /**
   * 建造 6 種基礎房間之一（設計文件 §5.3）
   */
  public buildRoom(
    type: Phase1RoomId,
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

    const def: RoomDefinition = PHASE1_ROOMS[type];
    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：建造${def.name}需要 ${def.cost} 萬元。`,
      };
    }

    // 檢查所有佔用格必須為已挖掘、無樓梯／電梯、無其他房間
    for (let dx = 0; dx < def.width; dx += 1) {
      for (let dy = 0; dy < def.height; dy += 1) {
        const cx = tx + dx;
        const cy = ty + dy;
        const tile = map.getTile(cx, cy);
        if (!tile || tile.geology !== 'excavated') {
          return {
            ok: false,
            message: `${def.name}（1x${def.width}）需要連續 ${def.width} 格已挖掘空間。`,
          };
        }
        // 設計文件 §5.4：通路上面可以直接起其他建築；樓梯／電梯上面唔可以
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
      message: `開始建造【${def.name}】於 (${tx}, ${ty})（-${def.cost} 萬元，${timeNote}）。`,
      fundsDelta: -def.cost,
      affectedRoom: room,
    };
  }

  /**
   * 推進建造隊列倒數（以遊戲小時為單位）
   * 回傳今次完成建造嘅房間清單
   */
  public advanceBuildQueue(deltaGameHours: number, map: MapSystem): RoomInstance[] {
    if (deltaGameHours <= 0) {
      return [];
    }

    const completed: RoomInstance[] = [];
    for (const room of this.rooms) {
      if (room.status !== 'constructing') {
        continue;
      }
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

  /**
   * 測試用受損功能（方便 T2 階段驗證修理費用為建造費一半）
   */
  public damageRoomAt(tx: number, ty: number, amount = 50): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (!room) {
      return { ok: false, message: '該格無房間可以測試受損。' };
    }
    if (room.status === 'constructing') {
      return { ok: false, message: '建造中嘅房間暫不進行受損測試。' };
    }
    room.hp = Math.max(10, room.hp - amount);
    const def = PHASE1_ROOMS[room.type];
    const repairCost = this.getRepairCost(room.type);
    return {
      ok: true,
      message: `【${def.name}】受損（HP ${room.hp}/${room.maxHp}），修理費為建造費一半（${repairCost} 萬元）。`,
      affectedRoom: room,
    };
  }

  /**
   * 修理房間（設計文件 §5.2：修理費＝建造費一半）
   */
  public repairRoomAt(tx: number, ty: number, currentFunds: number): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (!room) {
      return { ok: false, message: '請點擊受損房間進行修理。' };
    }
    const def = PHASE1_ROOMS[room.type];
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
        message: `資金不足：修理【${def.name}】需要 ${repairCost} 萬元（建造費一半）。`,
      };
    }

    room.hp = room.maxHp;
    return {
      ok: true,
      message: `已修理【${def.name}】至滿血（-${repairCost} 萬元，為建造費 ${def.cost} 萬之一半）。`,
      fundsDelta: -repairCost,
      affectedRoom: room,
    };
  }

  /**
   * 削除房間（或通路結構），並即時重算全基地動力連通
   */
  public demolishAt(tx: number, ty: number, map: MapSystem): RoomActionResult {
    const room = this.getRoomAt(tx, ty);
    if (room) {
      const idx = this.rooms.indexOf(room);
      if (idx >= 0) {
        this.rooms.splice(idx, 1);
      }
      const def = PHASE1_ROOMS[room.type];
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

    // 若無房間但有通路／樓梯，允許拆除（方便測試切斷動力橋接）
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

    return { ok: false, message: '該格沒有可削除嘅房間或結構。' };
  }

  /**
   * 全基地動力連通檢查（設計文件 §5.3、§5.5）：
   * 由所有已完工嘅「動力室」出發做四向 BFS，經過相鄰已完工房間或通路／樓梯／電梯傳導動力。
   * 凡 requiresPower === true 且未能連通動力室嘅房間，一律停運（unpowered），研究／生產即刻暫停。
   */
  public recomputePower(map: MapSystem): PowerNetworkSummary {
    const poweredCoords = new Set<string>();
    const queue: Array<{ tx: number; ty: number }> = [];

    const keyOf = (tx: number, ty: number): string => `${tx},${ty}`;

    const isConductive = (tx: number, ty: number): boolean => {
      const room = this.getRoomAt(tx, ty);
      if (room && room.status !== 'constructing') {
        return true;
      }
      const tile = map.getTile(tx, ty);
      return tile !== null && tile.structure !== 'none';
    };

    let hasPowerSource = false;
    for (const room of this.rooms) {
      if (room.type === 'power' && room.status !== 'constructing') {
        hasPowerSource = true;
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
      if (!curr) {
        break;
      }
      for (const d of dirs) {
        const nx = curr.tx + d.dx;
        const ny = curr.ty + d.dy;
        const nk = keyOf(nx, ny);
        if (poweredCoords.has(nk)) {
          continue;
        }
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

      const def = PHASE1_ROOMS[room.type];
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
        room.powered = room.type === 'power' ? true : connected;
        room.status = 'operational';
        room.workActive = room.powered;
        if (room.powered) {
          poweredRooms += 1;
        }
      } else if (connected) {
        room.powered = true;
        room.status = 'operational';
        room.workActive = room.type === 'research' || room.type === 'factory';
        poweredRooms += 1;
      } else {
        room.powered = false;
        room.status = 'unpowered';
        room.workActive = false;
        unpoweredRooms += 1;
        if (room.type === 'research') {
          researchPaused = true;
        }
        if (room.type === 'factory') {
          productionPaused = true;
        }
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
