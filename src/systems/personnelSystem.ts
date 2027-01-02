import { BALANCE_CONFIG } from '../data/balance';
import type { FactionId } from '../data/goods';
import { getRoomLevelSpec } from '../data/rooms';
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

export interface HeroMedicalStatus {
  operationalMedicalRooms: number;
  medicalEfficiency: number;
  hpPerHour: number;
  injuredCount: number;
  criticalCount: number;
  summaryText: string;
}

export class PersonnelSystem {
  public faction: FactionId = 'justice';
  public roster: PersonnelInstance[] = [];
  private recruitedDocSeq = 1;
  private heroHealFrac = new Map<string, number>();

  constructor(faction: FactionId = 'justice') {
    this.resetForFaction(faction);
  }

  public resetForFaction(faction: FactionId): void {
    this.faction = faction;
    this.heroHealFrac.clear();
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
        total += Math.floor(u.hireCost * BALANCE_CONFIG.economy.personnelPayrollRatio);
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

    const secCap = getRoomLevelSpec('security', secRoom.level).primaryValue;
    const heroes = this.roster.filter((u) => u.active && u.category === 'hero');
    let assigned = 0;
    for (const h of heroes) {
      if (assigned >= secCap) break;
      h.assignedRoomId = secRoom.id;
      h.inSquad = true;
      assigned += 1;
    }

    return {
      ok: true,
      message: `已將 ${assigned} 名戰鬥員派駐至【保安室 #${secRoom.id} Lv.${secRoom.level ?? 1}】（上限 ${secCap} 人，通電時自動回血）。`,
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

  /**
   * 計算英雄保健室治療狀態（所有難度適用）：
   * - 有運作中保健室（medical）：回復速度 ＝ 2.5 × 保健室數 × 醫護人手效率（最低 0.8 HP/h）
   * - 冇運作中保健室：極慢自然回復（0.25 HP/h，約 +6 HP/日）
   */
  public getHeroMedicalStatus(rooms: RoomInstance[], medicalEff = 1): HeroMedicalStatus {
    const operationalMedical = rooms.filter(
      (r) => r.type === 'medical' && r.status === 'operational'
    );
    const operationalMedicalRooms = operationalMedical.length;
    const clampedEff = Math.max(0.1, Math.min(1.5, Number.isFinite(medicalEff) ? medicalEff : 1));
    let baseHpPerHourSum = 0;
    for (let i = 0; i < operationalMedical.length; i += 1) {
      baseHpPerHourSum += getRoomLevelSpec('medical', operationalMedical[i]!.level).primaryValue;
    }
    const hpPerHour =
      operationalMedicalRooms > 0
        ? Math.round(Math.max(0.8, baseHpPerHourSum * clampedEff) * 10) / 10
        : 0.25;
    const heroes = this.roster.filter((u) => u.active && u.category === 'hero');
    const injuredCount = heroes.filter((h) => h.hp < h.maxHp).length;
    const criticalCount = heroes.filter(
      (h) => h.maxHp > 0 && h.hp / h.maxHp <= 0.35
    ).length;
    const summaryText =
      operationalMedicalRooms > 0
        ? `🏥 保健室 ${operationalMedicalRooms}間（效率${Math.round(clampedEff * 100)}%・+${hpPerHour}HP/h）`
        : '⚠ 無運作中保健室：回復極慢(+0.25/h)，建議建保健室';
    return {
      operationalMedicalRooms,
      medicalEfficiency: Math.round(clampedEff * 1000) / 1000,
      hpPerHour,
      injuredCount,
      criticalCount,
      summaryText,
    };
  }

  /**
   * 隨遊戲時間連續回復受傷英雄體力（於 BaseScene.advanceSimulation 呼叫）
   */
  public advanceMedicalRecovery(
    deltaGameHours: number,
    rooms: RoomInstance[],
    medicalEff = 1
  ): { healedHeroes: number; totalHpRestored: number } {
    if (deltaGameHours <= 0) return { healedHeroes: 0, totalHpRestored: 0 };
    const status = this.getHeroMedicalStatus(rooms, medicalEff);
    let healedHeroes = 0;
    let totalHpRestored = 0;
    for (const u of this.roster) {
      if (!u.active || u.category !== 'hero' || u.hp >= u.maxHp) {
        this.heroHealFrac.delete(u.id);
        continue;
      }
      const acc = (this.heroHealFrac.get(u.id) ?? 0) + deltaGameHours * status.hpPerHour;
      const whole = Math.floor(acc);
      if (whole >= 1) {
        const before = u.hp;
        u.hp = Math.min(u.maxHp, u.hp + whole);
        const gained = u.hp - before;
        if (gained > 0) {
          healedHeroes += 1;
          totalHpRestored += gained;
        }
        this.heroHealFrac.set(u.id, u.hp >= u.maxHp ? 0 : acc - whole);
      } else {
        this.heroHealFrac.set(u.id, acc);
      }
    }
    return { healedHeroes, totalHpRestored };
  }

  public onNewDay(
    foodShortage: boolean,
    rooms: RoomInstance[],
    efficiency?: { medicalEff?: number; securityEff?: number; restEff?: number }
  ): string[] {
    const logs: string[] = [];
    const operationalRest = rooms.filter(
      (r) => r.type === 'rest' && r.status === 'operational'
    );
    const hasRestRoom = operationalRest.length > 0;
    const operationalMedical = rooms.filter(
      (r) => r.type === 'medical' && r.status === 'operational'
    );
    const operationalMedicalRooms = operationalMedical.length;
    const restEff = Math.max(0.25, Math.min(1, efficiency?.restEff ?? 1));
    const medicalEff = Math.max(0.1, Math.min(1.5, efficiency?.medicalEff ?? 1));
    let dailyMedicalRaw = 0;
    for (let i = 0; i < operationalMedical.length; i += 1) {
      dailyMedicalRaw += getRoomLevelSpec('medical', operationalMedical[i]!.level).secondaryValue;
    }
    const dailyMedicalBonus =
      operationalMedicalRooms > 0
        ? Math.max(8, Math.round(dailyMedicalRaw * medicalEff))
        : 0;
    let bestRestBase = 5;
    for (let i = 0; i < operationalRest.length; i += 1) {
      const v = getRoomLevelSpec('rest', operationalRest[i]!.level).primaryValue;
      if (v > bestRestBase) bestRestBase = v;
    }
    const restDelta = Math.max(1, Math.round(bestRestBase * restEff));

    let healedCount = 0;
    let stillInjuredCount = 0;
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

      if (u.category === 'hero' && u.hp < u.maxHp) {
        if (dailyMedicalBonus > 0) {
          u.hp = Math.min(u.maxHp, u.hp + dailyMedicalBonus);
          healedCount += 1;
        }
        if (u.hp < u.maxHp) {
          stillInjuredCount += 1;
        }
      }
    }

    if (healedCount > 0) {
      const lowMedHint =
        medicalEff < 0.6 ? '（聘用更多醫護可進一步加速治療）' : '';
      logs.push(
        `🏥 保健室日結治療（${operationalMedicalRooms}間・效率 ${Math.round(medicalEff * 100)}%）：${healedCount} 名英雄額外回復 +${dailyMedicalBonus} HP${lowMedHint}。`
      );
    } else if (stillInjuredCount > 0 && operationalMedicalRooms === 0) {
      logs.push(
        `⚠ 未有運作中保健室：${stillInjuredCount} 名受傷英雄回復極慢，請建造通電【保健室】並聘用醫護！`
      );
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
        const g = BALANCE_CONFIG.heroVictoryGrowth;
        unit.level = Math.min(99, unit.level + g.level);
        unit.maxHp = Math.min(999, unit.maxHp + g.maxHp);
        unit.hp = Math.min(unit.maxHp, unit.hp + g.postBattleHeal);
        unit.atk = Math.min(999, unit.atk + g.atk);
        unit.def = Math.min(999, unit.def + g.def);
        unit.special = Math.min(999, unit.special + g.special);
      }
    }
  }

  public getSummary(rooms: RoomInstance[]): PersonnelSummary {
    const active = this.getActiveRoster();
    const heroes = active.filter((u) => u.category === 'hero');
    const secRooms = rooms.filter((r) => r.type === 'security');
    const secIds = new Set(secRooms.map((r) => r.id));
    let totalSecCap = 0;
    for (let i = 0; i < secRooms.length; i += 1) {
      totalSecCap += getRoomLevelSpec('security', secRooms[i]!.level).primaryValue;
    }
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
      maxSecurityCap: Math.max(MAX_ROOM_STAFF, totalSecCap),
      maxRebellion,
      injuredHeroes: heroes.filter((h) => h.hp < h.maxHp).length,
      dailyPayroll: this.getDailyPayroll(),
      activeComboName: combo ? `${combo.name}（${combo.specialName}）` : null,
      transformedCount,
      canTransformCount,
    };
  }
}
