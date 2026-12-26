import {
  SURFACE_FACILITIES,
  SurfaceFacilityId,
  TURRET_DEFS,
  TurretId,
} from '../data/rooms';

/**
 * 地上偽裝設施（上限 10）與防禦砲台（上限 10）管理系統（設計文件 §5.2、§6.1、§6.2 — T8）
 */

export const MAX_SURFACE_FACILITIES = 10;
export const MAX_TURRETS = 10;

export type SurfaceZoneId = 'left' | 'center' | 'right';

export function getSurfaceSlotZone(slot: number): SurfaceZoneId {
  if (slot <= 2) return 'left';
  if (slot <= 5) return 'center';
  return 'right';
}

export function getSurfaceFacilityAllowedZone(type: SurfaceFacilityId): SurfaceZoneId {
  if (type === 'farm') return 'left';
  if (type === 'dept_store' || type === 'broadcast') return 'center';
  return 'right';
}

export function getSurfaceZoneLabel(zone: SurfaceZoneId): string {
  if (zone === 'left') return '左區（農田區）';
  if (zone === 'center') return '中區（百貨／放送局）';
  return '右區（溫泉／醫院／旅館）';
}

export function isSurfaceFacilityAllowedInSlot(
  type: SurfaceFacilityId,
  slot: number
): boolean {
  if (slot < 0 || slot >= MAX_SURFACE_FACILITIES) return false;
  return getSurfaceSlotZone(slot) === getSurfaceFacilityAllowedZone(type);
}

export interface SurfaceFacilityInstance {
  id: number;
  type: SurfaceFacilityId;
  /** 地上偽裝設施槽位索引（0..MAX_SURFACE_FACILITIES-1，additive optional 兼容舊存檔） */
  slot?: number;
}

export interface TurretInstance {
  id: number;
  type: TurretId;
}

export class FacilitySystem {
  public surface: SurfaceFacilityInstance[] = [];
  public turrets: TurretInstance[] = [];
  private nextId = 1;

  public buildSurface(
    type: SurfaceFacilityId,
    missionId: number,
    currentFunds: number,
    slot?: number
  ): { ok: boolean; message: string; fundsDelta?: number; instance?: SurfaceFacilityInstance } {
    const def = SURFACE_FACILITIES[type];
    if (missionId < def.minMission) {
      return {
        ok: false,
        message: `【${def.name}】需於第 ${def.minMission} 關起先會解鎖！`,
      };
    }
    if (this.surface.length >= MAX_SURFACE_FACILITIES) {
      return {
        ok: false,
        message: `地上偽裝設施已達上限（${MAX_SURFACE_FACILITIES} 座）。`,
      };
    }
    if (slot !== undefined) {
      if (!isSurfaceFacilityAllowedInSlot(type, slot)) {
        const allowedLabel = getSurfaceZoneLabel(getSurfaceFacilityAllowedZone(type));
        const slotLabel = getSurfaceZoneLabel(getSurfaceSlotZone(slot));
        return {
          ok: false,
          message: `🚫 【${def.name}】只可建於${allowedLabel}，此格屬${slotLabel}！`,
        };
      }
      if (this.surface.some((s) => s.slot === slot)) {
        return {
          ok: false,
          message: '該地面空位已有建築，請選擇其他空位。',
        };
      }
    }
    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：建造【${def.name}】需要 ${def.cost.toLocaleString()} 萬元。`,
      };
    }

    const inst: SurfaceFacilityInstance = {
      id: this.nextId,
      type,
      ...(slot !== undefined ? { slot } : {}),
    };
    this.surface.push(inst);
    this.nextId += 1;
    return {
      ok: true,
      message: `已於地上建造【${def.name}】（-${def.cost.toLocaleString()} 萬，地上 ${this.surface.length}/${MAX_SURFACE_FACILITIES}）。`,
      fundsDelta: -def.cost,
      instance: inst,
    };
  }

  public demolishSurfaceById(id: number): { ok: boolean; message: string } {
    const idx = this.surface.findIndex((s) => s.id === id);
    if (idx < 0) {
      return { ok: false, message: '找不到指定嘅地上偽裝設施。' };
    }
    const [removed] = this.surface.splice(idx, 1);
    if (!removed) {
      return { ok: false, message: '找不到指定嘅地上偽裝設施。' };
    }
    return {
      ok: true,
      message: `已拆除地上設施【${SURFACE_FACILITIES[removed.type].name}】。`,
    };
  }

  public demolishLastSurface(): { ok: boolean; message: string } {
    const removed = this.surface.pop();
    if (!removed) {
      return { ok: false, message: '目前沒有地上偽裝設施可以拆除。' };
    }
    return {
      ok: true,
      message: `已拆除地上設施【${SURFACE_FACILITIES[removed.type].name}】。`,
    };
  }

  public buildTurret(
    type: TurretId,
    currentFunds: number
  ): { ok: boolean; message: string; fundsDelta?: number } {
    const def = TURRET_DEFS[type];
    if (this.turrets.length >= MAX_TURRETS) {
      return {
        ok: false,
        message: `砲台已達上限（${MAX_TURRETS} 座）。`,
      };
    }
    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：建造【${def.name}】需要 ${def.cost.toLocaleString()} 萬元。`,
      };
    }

    this.turrets.push({ id: this.nextId, type });
    this.nextId += 1;
    return {
      ok: true,
      message: `已部署【${def.name}】（-${def.cost.toLocaleString()} 萬，砲台 ${this.turrets.length}/${MAX_TURRETS}）。`,
      fundsDelta: -def.cost,
    };
  }

  public demolishLastTurret(): { ok: boolean; message: string } {
    const removed = this.turrets.pop();
    if (!removed) {
      return { ok: false, message: '目前沒有砲台可以拆除。' };
    }
    return {
      ok: true,
      message: `已拆除砲台【${TURRET_DEFS[removed.type].name}】。`,
    };
  }

  /**
   * 計算地上設施每日總收益（含放送局＋百貨店廣告連動 +50% 銷量）
   */
  public calculateDailySurfaceIncome(): { income: number; hasBroadcastBoost: boolean } {
    const hasBroadcast = this.surface.some((s) => s.type === 'broadcast');
    let income = 0;
    for (const s of this.surface) {
      let base = SURFACE_FACILITIES[s.type].dailyIncome;
      if (s.type === 'dept_store' && hasBroadcast) {
        base = Math.round(base * 1.5);
      }
      income += base;
    }
    return { income, hasBroadcastBoost: hasBroadcast };
  }

  public getTotalTurretPower(): number {
    return this.turrets.reduce(
      (sum, t) => sum + TURRET_DEFS[t.type].powerRating,
      0
    );
  }
}
