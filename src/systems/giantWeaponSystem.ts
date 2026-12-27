import type { FactionId } from '../data/goods';
import { GIANT_WEAPONS, GiantWeaponClass, GiantWeaponDef } from '../data/giantWeapons';
import type { Combatant } from './combat';
import type { RoomInstance, RoomSystem } from './roomSystem';
import type { MapSystem } from './mapSystem';

/**
 * 巨大兵器與格納庫系統（設計文件 §5.3、§7.2、§8 — T11）
 * 驗收：出擊（上限 4 架）、飛行、格納庫回血、被鑽地彈擊中格納庫即全毀＋兵器全死。
 */

export const MAX_DEPLOYED_GIANTS = 4; // 設計文件 §8：大型兵器出擊上限 4 架

export interface GiantWeaponInstance {
  instanceId: string;
  defId: string;
  name: string;
  weaponClass: GiantWeaponClass;
  flying: boolean;
  hasStagger: boolean;
  element: GiantWeaponDef['element'];
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  hangarRoomId: number | null;
  deployed: boolean;
  alive: boolean;
}

export class GiantWeaponSystem {
  public units: GiantWeaponInstance[] = [];
  private seq = 1;

  public getAvailableCatalog(faction: FactionId): GiantWeaponDef[] {
    return GIANT_WEAPONS.filter(
      (g) => g.faction === 'both' || g.faction === faction
    );
  }

  public getAliveUnits(): GiantWeaponInstance[] {
    return this.units.filter((u) => u.alive);
  }

  public getDeployedCombatants(): Combatant[] {
    return this.units
      .filter((u) => u.alive && u.deployed && u.hp > 0)
      .slice(0, MAX_DEPLOYED_GIANTS)
      .map((u) => ({
        id: u.instanceId,
        name: `${u.name} [${u.flying ? '飛行/巨' : '巨大'}]`,
        side: 'player',
        size: 'giant',
        flying: u.flying,
        element: u.element,
        hp: u.hp,
        maxHp: u.maxHp,
        atk: u.atk,
        def: u.def,
        special: u.special,
        staggerRemaining: 0,
        canTriggerGiantHit: true,
      }));
  }

  /**
   * 建造／整備巨大兵器並收納至已完工嘅格納庫（或保安室）
   */
  public acquireWeapon(
    defId: string,
    rooms: RoomInstance[],
    currentFunds: number
  ): { ok: boolean; message: string; fundsDelta?: number } {
    const def = GIANT_WEAPONS.find((g) => g.id === defId);
    if (!def) return { ok: false, message: '找不到該巨大兵器設計圖。' };

    const occupiedHangarIds = new Set<number>(
      this.units
        .filter((u): u is GiantWeaponInstance & { hangarRoomId: number } =>
          u.alive && u.hangarRoomId !== null
        )
        .map((u) => u.hangarRoomId)
    );
    const hangar =
      rooms.find(
        (r) =>
          r.type === 'hangar' &&
          r.status === 'operational' &&
          r.hp > 0 &&
          !occupiedHangarIds.has(r.id)
      ) ??
      rooms.find(
        (r) =>
          r.type === 'hangar' &&
          r.status !== 'constructing' &&
          !occupiedHangarIds.has(r.id)
      ) ??
      rooms.find((r) => r.type === 'hangar' && r.status !== 'constructing');
    if (def.requiresHangar && !hangar) {
      return {
        ok: false,
        message: `【${def.name}】需要先建造並完工一間【格納庫】先可以收納同出擊！`,
      };
    }

    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：整備【${def.name}】需要 ${def.cost.toLocaleString()} 萬元。`,
      };
    }

    const activeDeployed = this.getAliveUnits().filter((u) => u.deployed).length;
    const inst: GiantWeaponInstance = {
      instanceId: `gw_${this.seq}`,
      defId: def.id,
      name: def.name,
      weaponClass: def.weaponClass,
      flying: def.flying,
      hasStagger: def.hasStagger,
      element: def.element,
      hp: def.maxHp,
      maxHp: def.maxHp,
      atk: def.atk,
      def: def.def,
      special: def.special,
      hangarRoomId: hangar ? hangar.id : null,
      deployed: activeDeployed < MAX_DEPLOYED_GIANTS,
      alive: true,
    };
    this.seq += 1;
    this.units.push(inst);

    return {
      ok: true,
      message: `🤖 已整備巨大兵器【${def.name}】（-${def.cost.toLocaleString()} 萬${hangar ? `，收納於格納庫 #${hangar.id}` : ''}，${inst.deployed ? '已編入出擊' : '待命中'}）！`,
      fundsDelta: -def.cost,
    };
  }

  /**
   * 每日格納庫回血（通電格納庫每日依工程師／清潔效率回血，滿編 +60 HP）
   */
  public onNewDay(rooms: RoomInstance[], hangarEff = 1): string | null {
    const poweredHangars = new Set(
      rooms
        .filter((r) => r.type === 'hangar' && r.status === 'operational')
        .map((r) => r.id)
    );
    const healHp = Math.max(15, Math.round(60 * Math.max(0.25, Math.min(1, hangarEff))));
    let healed = 0;
    for (const u of this.units) {
      if (!u.alive || u.hp >= u.maxHp) continue;
      if (u.hangarRoomId !== null && poweredHangars.has(u.hangarRoomId)) {
        u.hp = Math.min(u.maxHp, u.hp + healHp);
        healed += 1;
      }
    }
    return healed > 0 ? `格納庫整備回血：${healed} 架巨大兵器回復 +${healHp} HP。` : null;
  }

  /**
   * 同步戰後巨大兵器剩餘 HP
   */
  public applyBattleResults(
    survivors: Array<{ id: string; hp: number; survived: boolean }>
  ): void {
    for (const s of survivors) {
      const unit = this.units.find((u) => u.instanceId === s.id);
      if (!unit) continue;
      if (!s.survived) {
        unit.hp = 1; // 戰場大破退回格納庫維修
      } else {
        unit.hp = Math.min(unit.maxHp, s.hp);
      }
    }
  }

  /**
   * 鑽地彈命中格納庫（設計文件 §5.3、§6.2、§15 T11 驗收硬指標）：
   * 格納庫即刻全毀，收納於該格納庫內嘅所有巨大兵器全數陣亡！
   */
  public strikeHangarWithDrillBomb(
    roomSystem: RoomSystem,
    mapSystem: MapSystem
  ): { ok: boolean; message: string; destroyedCount: number } {
    const hangar = roomSystem.rooms.find((r) => r.type === 'hangar');
    if (!hangar) {
      return {
        ok: false,
        message: '基地目前沒有格納庫，鑽地彈未命中任何格納庫。',
        destroyedCount: 0,
      };
    }

    const hangarId = hangar.id;
    let killed = 0;
    for (const u of this.units) {
      if (u.alive && u.hangarRoomId === hangarId) {
        u.alive = false;
        u.hp = 0;
        u.deployed = false;
        killed += 1;
      }
    }

    roomSystem.demolishAt(hangar.tx, hangar.ty, mapSystem);
    return {
      ok: true,
      message: `💥 敵方鑽地彈擊中【格納庫 #${hangarId}】！格納庫全毀，庫內 ${killed} 架巨大兵器全數陣亡！`,
      destroyedCount: killed,
    };
  }
}
