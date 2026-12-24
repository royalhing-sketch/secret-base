import type { FactionId } from '../data/goods';
import {
  findExpandedUnitById,
  getRosterByFaction,
  SQUAD_COMBOS,
  SquadComboDef,
  TransformationSpec,
  UnitCategory,
  UnitDefinition,
} from '../data/units';
import { computeDailyLoyaltyDelta, PersonalityTier } from './loyalty';
import type { RoomInstance } from './roomSystem';

export const MAX_ROOM_STAFF = 8; // 設計文件 §5.3、§15：房間配置上限 8 人
export const MAX_SQUAD_SIZE = 8; // 設計文件 §8：小隊最多 8 人（頭 4 人先行）

export interface PersonnelInstance {
  id: string;
  name: string;
  category: UnitCategory;
  size: 'small' | 'giant';
  flying: boolean;
  element: UnitDefinition['element'];
  speed: UnitDefinition['speed'];
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  hireCost: number;
  personality: PersonalityTier;
  doctorWeight: number;
  rebellion: number;
  assignedRoomId: number | null;
  inSquad: boolean;
  active: boolean;
  transformed: boolean;
  transformation?: TransformationSpec;
}

export interface PersonnelSummary {
  faction: FactionId;
  totalActive: number;
  heroesActive: number;
  heroesInSquad: number;
  doctorCapacity: number;
  securityAssigned: number;
  maxSecurityCap: number;
  maxRebellion: number;
  injuredHeroes: number;
  dailyPayroll: number;
  activeComboName: string | null;
  transformedCount: number;
  canTransformCount: number;
}

export class PersonnelSystem {
  public faction: FactionId = 'justice';
  public roster: PersonnelInstance[] = [];
  private recruitedDocSeq = 1;

  constructor(faction: FactionId = 'justice') {
    this.resetForFaction(faction);
  }

  public resetForFaction(faction: FactionId): void {
    this.faction = faction;
    const baseUnits = getRosterByFaction(faction);
    this.roster = baseUnits.map((u) => ({
      id: u.id,
      name: u.name,
      category: u.category,
      size: u.size,
      flying: u.flying,
      element: u.element,
      speed: u.speed,
      level: u.level,
      hp: u.maxHp,
      maxHp: u.maxHp,
      atk: u.atk,
      def: u.def,
      special: u.special,
      hireCost: u.hireCost,
      personality: u.personality,
      doctorWeight: u.doctorWeight ?? (u.category === 'doctor' ? 1 : 0),
      rebellion: u.category === 'doctor' || u.category === 'worker' ? 12 : 0,
      assignedRoomId: null,
      inSquad: u.category === 'hero',
      active: true,
      transformed: false,
      transformation: u.transformation,
    }));
  }

  public getActiveRoster(): PersonnelInstance[] {
    return this.roster.filter((u) => u.active);
  }

  public getSquadMembers(): PersonnelInstance[] {
    return this.roster
      .filter((u) => u.active && u.category === 'hero' && u.inSquad && u.hp > 0)
      .slice(0, MAX_SQUAD_SIZE);
  }

  /**
   * 博士總研究力（教授 = 3、助手 = 1，設計文件 §7.2）
   */
  public getDoctorCapacity(): number {
    let sum = 0;
    for (const u of this.roster) {
      if (u.active && u.category === 'doctor') {
        sum += u.doctorWeight;
      }
    }
    return sum;
  }

  public recruitProfessor(label = '特聘原創教授'): PersonnelInstance {
    const id = `doc_rec_${this.recruitedDocSeq}`;
    this.recruitedDocSeq += 1;
    const prof: PersonnelInstance = {
      id,
      name: `${label}#${this.recruitedDocSeq - 1}`,
      category: 'doctor',
      size: 'small',
      flying: false,
      element: 'none',
      speed: 'slow',
      level: 25,
      hp: 60,
      maxHp: 60,
      atk: 5,
      def: 5,
      special: 0,
      hireCost: this.faction === 'evil' ? 6000 : 4000,
      personality: this.faction === 'evil' ? 'bad' : 'good',
      doctorWeight: 3,
      rebellion: 10,
      assignedRoomId: null,
      inSquad: false,
      active: true,
      transformed: false,
    };
    this.roster.push(prof);
    return prof;
  }

  /**
   * 招募擴充角色（R1 等批次）：避免重複加入，依數據表初始化人員實例
   */
  public recruitExpandedUnit(unitId: string): {
    ok: boolean;
    unit?: PersonnelInstance;
    message: string;
  } {
    const def = findExpandedUnitById(unitId);
    if (!def) {
      return { ok: false, message: `找不到角色定義：${unitId}` };
    }
    const existing = this.roster.find((u) => u.id === def.id);
    if (existing) {
      return { ok: false, unit: existing, message: `【${def.name}】已經喺基地名單內。` };
    }
    const inst: PersonnelInstance = {
      id: def.id,
      name: def.name,
      category: def.category,
      size: def.size,
      flying: def.flying,
      element: def.element,
      speed: def.speed,
      level: def.level,
      hp: def.maxHp,
      maxHp: def.maxHp,
      atk: def.atk,
      def: def.def,
      special: def.special,
      hireCost: def.hireCost,
      personality: def.personality,
      doctorWeight: def.doctorWeight ?? 0,
      rebellion: 0,
      assignedRoomId: null,
      inSquad: def.category === 'hero',
      active: true,
      transformed: false,
      transformation: def.transformation,
    };
    this.roster.push(inst);
    return {
      ok: true,
      unit: inst,
      message: `新戰力加入：【${def.name}】（必殺：${def.specialName ?? '無'}）已編入基地部隊！`,
    };
  }

  /**
   * 偵測當前小隊最高級嘅部隊組合技（設計文件 §7.4：2人組／3人組／5人組）
   */
  public getActiveCombo(): SquadComboDef | null {
    const squadIds = new Set(this.getSquadMembers().map((u) => u.id));
    const factionCombos = SQUAD_COMBOS.filter((c) => c.faction === this.faction).sort(
      (a, b) => b.memberIds.length - a.memberIds.length
    );

    for (const combo of factionCombos) {
      if (combo.memberIds.every((id) => squadIds.has(id))) {
        return combo;
      }
    }
    return null;
  }

  /**
   * 觸發符合條件嘅英雄「變身」或怪人「再改造」（設計文件 §7.3 — T10）
   */
  public triggerTransformations(): { ok: boolean; message: string; count: number } {
    let count = 0;
    const names: string[] = [];

    for (const u of this.roster) {
      if (!u.active || u.transformed || !u.transformation) continue;
      if (u.level >= u.transformation.minLevel) {
        const tf = u.transformation;
        u.transformed = true;
        u.name = tf.evolvedName;
        u.maxHp = Math.min(999, u.maxHp + tf.hpBonus);
        u.hp = u.maxHp;
        u.atk = Math.min(999, u.atk + tf.atkBonus);
        u.def = Math.min(999, u.def + tf.defBonus);
        u.special = Math.min(999, u.special + tf.specialBonus);
        count += 1;
        names.push(u.name);
      }
    }

    if (count === 0) {
      return {
        ok: false,
        message: '目前沒有尚未進化而達到條件嘅英雄／怪人。',
        count: 0,
      };
    }

    const actionWord = this.faction === 'evil' ? '再改造' : '變身進化';
    return {
      ok: true,
      message: `✨ ${actionWord}成功！【${names.join('、')}】全數值大幅強化並回滿血！`,
      count,
    };
  }

  public applyResearchBuff(atkBonus: number, defBonus: number, specialBonus = 0): void {
    for (const u of this.roster) {
      if (!u.active || u.category !== 'hero') continue;
      u.atk = Math.min(999, u.atk + atkBonus);
      u.def = Math.min(999, u.def + defBonus);
      u.special = Math.min(999, u.special + specialBonus);
    }
  }

  public adjustAllRebellion(delta: number): void {
    for (const u of this.roster) {
      if (!u.active) continue;
      if (u.category === 'doctor' || u.category === 'worker') {
        u.rebellion = Math.max(0, Math.min(100, u.rebellion + delta));
      }
    }
  }

  public getDailyPayroll(): number {
    let total = 0;
    for (const u of this.roster) {
      if (!u.active) continue;
      if (u.category === 'doctor' || u.category === 'worker') {
        total += Math.floor(u.hireCost / 10);
      }
    }
    return total;
  }

  public assignHeroesToSecurity(rooms: RoomInstance[]): { ok: boolean; message: string } {
    const secRoom = rooms.find(
      (r) => r.type === 'security' && r.status !== 'constructing'
    );
    if (!secRoom) {
      return { ok: false, message: '請先建造並完工一間【保安室】先可以派駐戰鬥員！' };
    }

    const heroes = this.roster.filter((u) => u.active && u.category === 'hero');
    let assigned = 0;
    for (const h of heroes) {
      if (assigned >= MAX_ROOM_STAFF) break;
      h.assignedRoomId = secRoom.id;
      h.inSquad = true;
      assigned += 1;
    }

    return {
      ok: true,
      message: `已將 ${assigned} 名戰鬥員派駐至【保安室 #${secRoom.id}】（上限 ${MAX_ROOM_STAFF} 人，通電時自動回血）。`,
    };
  }

  public onFactoryProductionCompleted(): string[] {
    const logs: string[] = [];
    for (const u of this.roster) {
      if (!u.active || u.category !== 'worker') continue;
      u.rebellion = Math.min(100, u.rebellion + 3);
      if (u.rebellion >= 100) {
        u.active = false;
        logs.push(`⚠ 【${u.name}】反逆度達 100%，叛逃脫離基地！`);
      }
    }
    return logs;
  }

  public restAndBoostMorale(): { ok: boolean; message: string } {
    let affected = 0;
    for (const u of this.roster) {
      if (!u.active) continue;
      if (u.category === 'doctor' || u.category === 'worker') {
        const before = u.rebellion;
        u.rebellion = Math.max(0, u.rebellion - 10);
        if (u.rebellion < before) affected += 1;
      }
    }
    return {
      ok: true,
      message:
        affected > 0
          ? `已安排後勤人員休整，${affected} 名博士／作業員反逆度降低 -10%！`
          : '全部後勤人員反逆度已經係 0%，士氣良好。',
    };
  }

  public onNewDay(
    foodShortage: boolean,
    rooms: RoomInstance[],
    efficiency?: { medicalEff?: number; securityEff?: number; restEff?: number }
  ): string[] {
    const logs: string[] = [];
    const poweredSecurityIds = new Set(
      rooms
        .filter((r) => (r.type === 'security' || r.type === 'medical') && r.status === 'operational')
        .map((r) => r.id)
    );
    const hasRestRoom = rooms.some(
      (r) => r.type === 'rest' && r.status === 'operational'
    );
    const hasMedicalRoom = rooms.some(
      (r) => r.type === 'medical' && r.status === 'operational'
    );
    const restEff = Math.max(0.25, Math.min(1, efficiency?.restEff ?? 1));
    const medicalEff = Math.max(0.25, Math.min(1, efficiency?.medicalEff ?? 1));
    const securityEff = Math.max(0.25, Math.min(1, efficiency?.securityEff ?? 1));
    const healEff = hasMedicalRoom ? medicalEff : securityEff;
    const healAmount = Math.max(10, Math.round(45 * healEff));
    const restDelta = Math.max(1, Math.round(5 * restEff));

    let healedCount = 0;
    for (const u of this.roster) {
      if (!u.active) continue;

      if (u.category === 'doctor' || u.category === 'worker') {
        let delta = computeDailyLoyaltyDelta(u.personality, foodShortage);
        if (hasRestRoom && !foodShortage) delta -= restDelta;
        u.rebellion = Math.max(0, Math.min(100, u.rebellion + delta));
        if (u.rebellion >= 100) {
          u.active = false;
          logs.push(`⚠ 【${u.name}】因反逆度達 100% 叛逃脫離基地！`);
          continue;
        }
      }

      if (
        u.category === 'hero' &&
        u.hp < u.maxHp &&
        ((u.assignedRoomId !== null && poweredSecurityIds.has(u.assignedRoomId)) ||
          hasMedicalRoom)
      ) {
        u.hp = Math.min(u.maxHp, u.hp + healAmount);
        healedCount += 1;
      }
    }

    if (healedCount > 0) {
      logs.push(`基地醫療／保安室運作：${healedCount} 名戰鬥員回復體力（+${healAmount} HP）。`);
    }

    return logs;
  }

  public applyBattleResults(
    results: Array<{ id: string; hp: number; survived: boolean }>,
    victory: boolean
  ): void {
    for (const res of results) {
      const unit = this.roster.find((u) => u.id === res.id);
      if (!unit) continue;
      unit.hp = Math.max(1, Math.min(unit.maxHp, res.hp));
      if (victory && res.survived && unit.level < 99) {
        unit.level += 2;
        unit.maxHp = Math.min(999, unit.maxHp + 16);
        unit.hp = Math.min(unit.maxHp, unit.hp + 20);
        unit.atk = Math.min(999, unit.atk + 8);
        unit.def = Math.min(999, unit.def + 5);
        unit.special = Math.min(999, unit.special + 10);
      }
    }
  }

  public getSummary(rooms: RoomInstance[]): PersonnelSummary {
    const active = this.getActiveRoster();
    const heroes = active.filter((u) => u.category === 'hero');
    const secIds = new Set(
      rooms.filter((r) => r.type === 'security').map((r) => r.id)
    );
    const securityAssigned = heroes.filter(
      (h) => h.assignedRoomId !== null && secIds.has(h.assignedRoomId)
    ).length;

    let maxRebellion = 0;
    for (const u of active) {
      if (u.rebellion > maxRebellion) maxRebellion = u.rebellion;
    }

    const combo = this.getActiveCombo();
    const transformedCount = heroes.filter((h) => h.transformed).length;
    const canTransformCount = heroes.filter(
      (h) => !h.transformed && h.transformation && h.level >= h.transformation.minLevel
    ).length;

    return {
      faction: this.faction,
      totalActive: active.length,
      heroesActive: heroes.length,
      heroesInSquad: this.getSquadMembers().length,
      doctorCapacity: this.getDoctorCapacity(),
      securityAssigned,
      maxSecurityCap: Math.max(1, secIds.size) * MAX_ROOM_STAFF,
      maxRebellion,
      injuredHeroes: heroes.filter((h) => h.hp < h.maxHp).length,
      dailyPayroll: this.getDailyPayroll(),
      activeComboName: combo ? `${combo.name}（${combo.specialName}）` : null,
      transformedCount,
      canTransformCount,
    };
  }
}
