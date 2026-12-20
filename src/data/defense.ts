import type { RoomId } from './rooms';

/**
 * 保安巡邏路線配置與地下侵入警報型別（侵入戰防禦深化）
 */

export type PatrolRoutePresetId =
  | 'local_floor'
  | 'upper_floors'
  | 'deep_patrol'
  | 'command_guard'
  | 'custom';

export interface PatrolRoutePresetDef {
  id: PatrolRoutePresetId;
  label: string;
  shortLabel: string;
  description: string;
  targetRoomTypes: readonly RoomId[];
}

export const PATROL_ROUTE_PRESETS: Readonly<Record<PatrolRoutePresetId, PatrolRoutePresetDef>> = {
  local_floor: {
    id: 'local_floor',
    label: '本層駐守',
    shortLabel: '本層',
    description: '於保安室所在樓層來回巡邏，第一時間攔截同層敵軍。',
    targetRoomTypes: ['security'],
  },
  upper_floors: {
    id: 'upper_floors',
    label: '入口防線 (B1–B2)',
    shortLabel: 'B1-B2',
    description: '沿 B1 至 B2 走廊與樓梯／電梯巡防，封鎖地表入口。',
    targetRoomTypes: ['command', 'security', 'power'],
  },
  deep_patrol: {
    id: 'deep_patrol',
    label: '跨層巡邏 (B1–B4)',
    shortLabel: 'B1-B4',
    description: '跨越多層地下設施巡邏，保護研究、工場與深層區。',
    targetRoomTypes: ['command', 'power', 'research', 'factory', 'security'],
  },
  command_guard: {
    id: 'command_guard',
    label: '核心護衛',
    shortLabel: '護衛',
    description: '於司令室、動力室與保安室之間往返巡弋，嚴防斬首突襲。',
    targetRoomTypes: ['command', 'power', 'security'],
  },
  custom: {
    id: 'custom',
    label: '自訂樓層',
    shortLabel: '自訂',
    description: '依玩家指定樓層清單跨層巡邏並主動攔截入侵者。',
    targetRoomTypes: ['command', 'security'],
  },
};

export const PATROL_PRESET_CYCLE_ORDER: readonly PatrolRoutePresetId[] = [
  'upper_floors',
  'local_floor',
  'deep_patrol',
  'command_guard',
];

export interface SecurityPatrolRoute {
  roomId: number;
  preset: PatrolRoutePresetId;
  floors: number[];
  targetRoomTypes: RoomId[];
}

export function sanitizePatrolRoute(
  raw: Partial<SecurityPatrolRoute> | null | undefined,
  fallbackRoomId: number,
  fallbackFloor: number
): SecurityPatrolRoute {
  const roomId = typeof raw?.roomId === 'number' ? raw.roomId : fallbackRoomId;
  const preset: PatrolRoutePresetId =
    raw?.preset && raw.preset in PATROL_ROUTE_PRESETS ? raw.preset : 'upper_floors';
  const rawFloors = Array.isArray(raw?.floors)
    ? raw.floors.filter((f): f is number => typeof f === 'number' && Number.isInteger(f) && f >= 1 && f <= 20)
    : [];
  const uniqueFloors = Array.from(new Set(rawFloors)).sort((a, b) => a - b);
  const floors = uniqueFloors.length > 0 ? uniqueFloors : [Math.max(1, fallbackFloor)];
  const targetRoomTypes = Array.isArray(raw?.targetRoomTypes)
    ? (raw.targetRoomTypes.filter((t): t is RoomId => typeof t === 'string') as RoomId[])
    : [...PATROL_ROUTE_PRESETS[preset].targetRoomTypes];

  return {
    roomId,
    preset,
    floors,
    targetRoomTypes,
  };
}

export function formatPatrolFloorsLabel(floors: readonly number[]): string {
  if (floors.length === 0) return 'B1';
  if (floors.length === 1) return `B${floors[0]}`;
  return floors.map((f) => `B${f}`).join('・');
}
