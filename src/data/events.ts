/**
 * 事件池數據表（依設計文件 §10）
 */

export interface GameEventDefinition {
  id: string;
  title: string;
  description: string;
}

export const EVENT_POOL: GameEventDefinition[] = [];
