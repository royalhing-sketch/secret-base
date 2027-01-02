import { getRoomLevelSpec } from '../data/rooms';
import type { RoomInstance } from './roomSystem';

/**
 * 研究隊列系統（設計文件 §5.3、§7.2、§15 T7）：
 * - 商品／食糧／彈藥固定需 2 博士單位；99 級終極項目需 8 博士單位（教授=3、助手=1）。
 * - 每間「輔助動力室」減少研究時間 4h（可疊加，最少 1h）。
 * - 研究室斷動力時研究即刻暫停。
 */

export interface ResearchProjectDef {
  id: string;
  name: string;
  targetLevel: number;
  requiredDoctors: number;
  cost: number;
  baseHours: number;
  rewardSummary: string;
  unlockUnitId?: string;
  minMission?: number;
}

export const RESEARCH_CATALOG: ResearchProjectDef[] = [
  {
    id: 'res_ammo_mg',
    name: '機關砲彈藥量產',
    targetLevel: 10,
    requiredDoctors: 2,
    cost: 500,
    baseHours: 12,
    rewardSummary: '解鎖工場量產機關砲彈，全隊攻擊 +3',
  },
  {
    id: 'res_merch_1',
    name: '特攝原創商品線',
    targetLevel: 15,
    requiredDoctors: 2,
    cost: 800,
    baseHours: 16,
    rewardSummary: '百貨店日收入提升，解鎖商品生產',
  },
  {
    id: 'res_giant_armor',
    name: '重裝機甲破甲核心',
    targetLevel: 45,
    requiredDoctors: 4,
    cost: 2500,
    baseHours: 24,
    rewardSummary: '全隊攻擊 +6、防禦 +4',
  },
  {
    id: 'res_apex_99',
    name: 'Lv99 終極英雄／怪人計劃',
    targetLevel: 99,
    requiredDoctors: 8, // 設計文件 §5.3、§7.2、§15 T7 驗收硬指標：99 級項目要 8 博士
    cost: 5000,
    baseHours: 48,
    rewardSummary: '終極強化：全體英雄／怪人攻防必殺大幅提升',
  },
  // R1 角色研發項目（100% 原創名稱，保留舊 ID 與 unlockUnitId 兼容存檔與招募映射）
  {
    id: 'res_r1_iron_man',
    name: '動力裝甲研發（赤金裝甲・曜）',
    targetLevel: 12,
    requiredDoctors: 2,
    cost: 600,
    baseHours: 8,
    rewardSummary: '招募英雄【赤金裝甲・曜】（必殺：荷電粒子砲）',
    unlockUnitId: 'hero_iron_man',
    minMission: 1,
  },
  {
    id: 'res_r1_captain_america',
    name: '超級士兵血清（星盾隊長・盾）',
    targetLevel: 12,
    requiredDoctors: 2,
    cost: 600,
    baseHours: 8,
    rewardSummary: '招募英雄【星盾隊長・盾】（必殺：星盾・迴旋）',
    unlockUnitId: 'hero_captain_america',
    minMission: 1,
  },
  {
    id: 'res_r1_doctor_doom',
    name: '暗鐵秘術研發（鐵面暴君・維）',
    targetLevel: 30,
    requiredDoctors: 3,
    cost: 1200,
    baseHours: 12,
    rewardSummary: '招募反派【鐵面暴君・維】（必殺：鐵面・魔能）',
    unlockUnitId: 'villain_doctor_doom',
    minMission: 3,
  },
];

export interface ResearchTask {
  id: string;
  projectId: string;
  name: string;
  remainingHours: number;
  totalHours: number;
  paused: boolean;
}

export class ResearchSystem {
  public queue: ResearchTask[] = [];
  public completedIds: string[] = [];

  /**
   * 計算每間輔助動力室減時 4h 後嘅實際研究時數（最少 1h）
   */
  public getEffectiveHours(baseHours: number, rooms: RoomInstance[]): number {
    let savedHours = 0;
    for (let i = 0; i < rooms.length; i += 1) {
      const r = rooms[i]!;
      if (r.type === 'aux_power' && r.status !== 'constructing') {
        savedHours += getRoomLevelSpec('aux_power', r.level).primaryValue;
      }
    }
    return Math.max(1, baseHours - savedHours);
  }

  public startResearch(
    projectId: string,
    doctorCapacity: number,
    rooms: RoomInstance[],
    currentFunds: number
  ): { ok: boolean; message: string; fundsDelta?: number } {
    const def = RESEARCH_CATALOG.find((p) => p.id === projectId);
    if (!def) {
      return { ok: false, message: '找不到該研究項目。' };
    }
    if (this.completedIds.includes(def.id)) {
      return { ok: false, message: `【${def.name}】已經研發完成。` };
    }
    if (this.queue.some((q) => q.projectId === def.id)) {
      return { ok: false, message: `【${def.name}】已經喺研究隊列之中。` };
    }

    const poweredResearch = rooms.some(
      (r) => r.type === 'research' && r.status === 'operational'
    );
    if (!poweredResearch) {
      return { ok: false, message: '需要至少一間已通電運作中嘅【研究室】！' };
    }

    if (doctorCapacity < def.requiredDoctors) {
      return {
        ok: false,
        message: `博士人數不足：【${def.name}】（Lv${def.targetLevel}）需要 ${def.requiredDoctors} 名博士單位（目前僅 ${doctorCapacity}，教授=3、助手=1）。`,
      };
    }

    if (currentFunds < def.cost) {
      return {
        ok: false,
        message: `資金不足：研發【${def.name}】需要 ${def.cost} 萬元。`,
      };
    }

    const effectiveHours = this.getEffectiveHours(def.baseHours, rooms);
    const auxSaved = def.baseHours - effectiveHours;
    this.queue.push({
      id: `rq_${Date.now()}_${def.id}`,
      projectId: def.id,
      name: def.name,
      remainingHours: effectiveHours,
      totalHours: effectiveHours,
      paused: false,
    });

    const auxNote = auxSaved > 0 ? `（輔助動力室減時 -${auxSaved}h）` : '';
    return {
      ok: true,
      message: `開始研發【${def.name}】（-${def.cost} 萬，需時 ${effectiveHours}h${auxNote}）。`,
      fundsDelta: -def.cost,
    };
  }

  public advance(
    deltaGameHours: number,
    rooms: RoomInstance[]
  ): ResearchProjectDef[] {
    const poweredResearch = rooms.some(
      (r) => r.type === 'research' && r.status === 'operational'
    );

    const finished: ResearchProjectDef[] = [];
    if (this.queue.length === 0) return finished;

    const head = this.queue[0];
    if (!head) return finished;

    head.paused = !poweredResearch;
    if (head.paused || deltaGameHours <= 0) {
      return finished;
    }

    head.remainingHours = Math.max(0, head.remainingHours - deltaGameHours);
    if (head.remainingHours <= 0) {
      this.queue.shift();
      this.completedIds.push(head.projectId);
      const def = RESEARCH_CATALOG.find((p) => p.id === head.projectId);
      if (def) finished.push(def);
    }

    return finished;
  }
}
