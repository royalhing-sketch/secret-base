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

export interface SurfaceFacilityInstance {
  id: number;
  type: SurfaceFacilityId;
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
    currentFunds: number
  ): { ok: boolean; message: string; fundsDelta?: number } {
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
    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：建造【${def.name}】需要 ${def.cost.toLocaleString()} 萬元。`,
      };
    }

    this.surface.push({ id: this.nextId, type });
    this.nextId += 1;
    return {
      ok: true,
      message: `已於地上建造【${def.name}】（-${def.cost.toLocaleString()} 萬，地上 ${this.surface.length}/${MAX_SURFACE_FACILITIES}）。`,
      fundsDelta: -def.cost,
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
