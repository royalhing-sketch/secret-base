import { AMMO_RECIPES, GOODS_CATALOG, GoodsDefinition } from '../data/goods';
import type { RoomInstance } from './roomSystem';

/**
 * 工場生產隊列系統（設計文件 §5.3、§6.3、§15 T7）：
 * - 每間「輔助動力室」減少生產時間 2h（可疊加，最少 1h）。
 * - 工場斷動力時生產即刻暫停。
 */

export interface ProductionTask {
  id: string;
  goodsId: string;
  name: string;
  category: GoodsDefinition['category'];
  batchOutput: number;
  remainingHours: number;
  totalHours: number;
  paused: boolean;
}

export class ProductionSystem {
  public queue: ProductionTask[] = [];

  public getEffectiveHours(baseHours: number, rooms: RoomInstance[]): number {
    const auxCount = rooms.filter(
      (r) => r.type === 'aux_power' && r.status !== 'constructing'
    ).length;
    return Math.max(1, baseHours - auxCount * 2);
  }

  public enqueueItem(
    goodsId: string,
    rooms: RoomInstance[],
    currentFunds: number
  ): { ok: boolean; message: string; fundsDelta?: number } {
    const def = GOODS_CATALOG.find((g) => g.id === goodsId) ?? AMMO_RECIPES[0];
    if (!def) {
      return { ok: false, message: '找不到該生產配方。' };
    }
    const poweredFactory = rooms.some(
      (r) => r.type === 'factory' && r.status === 'operational'
    );
    if (!poweredFactory) {
      return { ok: false, message: '需要至少一間已通電運作中嘅【工場】先可以排程生產！' };
    }
    if (currentFunds < def.productionCost) {
      return {
        ok: false,
        message: `資金不足：生產【${def.name}】需要 ${def.productionCost} 萬元。`,
      };
    }

    const effectiveHours = this.getEffectiveHours(def.productionHours, rooms);
    const saved = def.productionHours - effectiveHours;
    this.queue.push({
      id: `pq_${Date.now()}_${def.id}`,
      goodsId: def.id,
      name: def.name,
      category: def.category,
      batchOutput: def.batchOutput,
      remainingHours: effectiveHours,
      totalHours: effectiveHours,
      paused: false,
    });

    const auxNote = saved > 0 ? `（輔助動力室減時 -${saved}h）` : '';
    return {
      ok: true,
      message: `工場排程生產【${def.name}】（-${def.productionCost} 萬，需時 ${effectiveHours}h${auxNote}）。`,
      fundsDelta: -def.productionCost,
    };
  }

  public advance(deltaGameHours: number, rooms: RoomInstance[]): ProductionTask[] {
    const poweredFactory = rooms.some(
      (r) => r.type === 'factory' && r.status === 'operational'
    );

    const completed: ProductionTask[] = [];
    if (this.queue.length === 0) return completed;

    const head = this.queue[0];
    if (!head) return completed;

    head.paused = !poweredFactory;
    if (head.paused || deltaGameHours <= 0) {
      return completed;
    }

    head.remainingHours = Math.max(0, head.remainingHours - deltaGameHours);
    if (head.remainingHours <= 0) {
      this.queue.shift();
      completed.push(head);
    }

    return completed;
  }
}
