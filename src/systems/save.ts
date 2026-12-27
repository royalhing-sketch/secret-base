import type { SecurityPatrolRoute } from '../data/defense';
import type { FactionId } from '../data/goods';
import { getMissionById } from '../data/missions';
import type { EconomyState } from './economy';
import type { EnemyAIState } from './enemyAI';
import type { SurfaceFacilityInstance, TurretInstance } from './facilitySystem';
import type { GiantWeaponInstance } from './giantWeaponSystem';
import type { MapTile } from './mapSystem';
import type { PersonnelInstance } from './personnelSystem';
import type { ProductionTask } from './production';
import type { ResearchTask } from './research';
import type { ReplaySaveState } from './replayMode';
import type { RoomInstance, TrapInstance } from './roomSystem';
import type { BondSaveState } from './bondSystem';
import type { SpySaveState } from './spySystem';
import type { StaffHiringSaveState } from './staffHiring';
import type { WeatherCitizenNewsSaveState } from './weatherCitizenNews';
import type { LifeSaveState } from './lifeSystem';

/**
 * 存讀檔系統（多槽位本地存檔＋自動存檔＋SaveDataV1 向下相容遷移＋JSON 匯出／匯入）
 */
export const SAVE_STORAGE_KEY = 'secret-base-save-v1';
export const SAVE_SLOT_STORAGE_PREFIX = 'secret-base-save-slot-';
export const AUTOSAVE_ENABLED_STORAGE_KEY = 'secret-base-autosave-enabled';

export const SAVE_SLOT_IDS = ['autosave', 'slot1', 'slot2', 'slot3'] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

export const MANUAL_SAVE_SLOT_IDS = ['slot1', 'slot2', 'slot3'] as const;
export type ManualSaveSlotId = (typeof MANUAL_SAVE_SLOT_IDS)[number];

export interface SaveDataV1 {
  version: 1;
  savedAt: string;
  gameHours: number;
  wavesCleared: number;
  faction?: FactionId;
  missionId?: number;
  chapterTitle?: string;
  missionTitle?: string;
  slotId?: SaveSlotId;
  migratedFromV1?: boolean;
  map: {
    tiles: MapTile[][];
    hasSpecialDevice: boolean;
    elevatorCount: number;
    treasuresFound: number;
  };
  rooms: RoomInstance[];
  traps?: TrapInstance[];
  patrolRoutes?: SecurityPatrolRoute[];
  surface?: SurfaceFacilityInstance[];
  turrets?: TurretInstance[];
  giantWeapons?: GiantWeaponInstance[];
  research?: { queue: ResearchTask[]; completedIds: string[] };
  production?: { queue: ProductionTask[] };
  enemyAI?: EnemyAIState;
  economy: EconomyState;
  personnel: PersonnelInstance[];
  staffHiring?: StaffHiringSaveState;
  bonds?: BondSaveState;
  life?: LifeSaveState;
  replay?: ReplaySaveState;
  weatherCitizenNews?: WeatherCitizenNewsSaveState;
  spy?: SpySaveState;
}

export interface SaveSlotMeta {
  slotId: SaveSlotId;
  label: string;
  isAutosave: boolean;
  empty: boolean;
  savedAt: string | null;
  savedAtDisplay: string;
  missionId: number;
  missionTitle: string;
  chapterTitle: string;
  faction: FactionId;
  factionLabel: string;
  day: number;
  hour: number;
  funds: number;
  roomCount: number;
  wavesCleared: number;
  migratedFromV1: boolean;
}

const SLOT_LABELS: Record<SaveSlotId, string> = {
  autosave: '自動存檔',
  slot1: '存檔槽 1',
  slot2: '存檔槽 2',
  slot3: '存檔槽 3',
};

let activeSaveSlot: ManualSaveSlotId = 'slot1';
let pendingSaveSlot: SaveSlotId | null = null;
let pendingLoadSlot: SaveSlotId | null = null;

function getSlotStorageKey(slotId: SaveSlotId): string {
  return `${SAVE_SLOT_STORAGE_PREFIX}${slotId}`;
}

export function getSlotLabel(slotId: SaveSlotId): string {
  return SLOT_LABELS[slotId];
}

export function getActiveSaveSlot(): ManualSaveSlotId {
  return activeSaveSlot;
}

export function setActiveSaveSlot(slotId: ManualSaveSlotId): void {
  activeSaveSlot = slotId;
}

export function setPendingSaveSlot(slotId: SaveSlotId | null): void {
  pendingSaveSlot = slotId;
}

export function setPendingLoadSlot(slotId: SaveSlotId | null): void {
  pendingLoadSlot = slotId;
}

export function isAutosaveEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(AUTOSAVE_ENABLED_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function setAutosaveEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(AUTOSAVE_ENABLED_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // 忽略瀏覽器儲存限制
  }
}

export function formatSaveTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '未知時間';
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const ss = String(dt.getSeconds()).padStart(2, '0');
  return `${y}/${mo}/${d} ${hh}:${mm}:${ss}`;
}

function formatSaveTimeShort(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '剛才';
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const ss = String(dt.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function isValidSaveDataV1(value: unknown): value is SaveDataV1 {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SaveDataV1>;
  return (
    candidate.version === 1 &&
    typeof candidate.savedAt === 'string' &&
    typeof candidate.gameHours === 'number' &&
    Boolean(candidate.map) &&
    Array.isArray(candidate.map?.tiles) &&
    Array.isArray(candidate.rooms) &&
    Boolean(candidate.economy) &&
    Array.isArray(candidate.personnel)
  );
}

function enrichSaveData(
  data: SaveDataV1,
  slotId?: SaveSlotId,
  migratedFromV1?: boolean
): SaveDataV1 {
  const missionId = typeof data.missionId === 'number' ? data.missionId : 1;
  const mission = getMissionById(missionId);
  return {
    ...data,
    version: 1,
    missionId,
    faction: data.faction ?? 'justice',
    missionTitle: data.missionTitle ?? mission.title,
    chapterTitle: data.chapterTitle ?? mission.story.chapterTitle,
    slotId: slotId ?? data.slotId,
    migratedFromV1: migratedFromV1 ?? data.migratedFromV1,
  };
}

function readRawSlot(key: string): SaveDataV1 | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isValidSaveDataV1(parsed)) {
      return enrichSaveData(parsed);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * 向下相容遷移：偵測舊版單槽 SaveDataV1（secret-base-save-v1），自動轉移至首個空置手動存檔槽（優先存檔槽 1）
 */
export function migrateLegacySaveIfNeeded(): boolean {
  try {
    const legacy = readRawSlot(SAVE_STORAGE_KEY);
    if (!legacy) return false;

    const targetSlot = MANUAL_SAVE_SLOT_IDS.find(
      (id) => window.localStorage.getItem(getSlotStorageKey(id)) === null
    );
    if (!targetSlot) return false;

    const migrated = enrichSaveData(legacy, targetSlot, true);
    window.localStorage.setItem(getSlotStorageKey(targetSlot), JSON.stringify(migrated));
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

function loadSlotInternal(slotId: SaveSlotId): SaveDataV1 | null {
  return readRawSlot(getSlotStorageKey(slotId));
}

export function getSaveSlotMeta(slotId: SaveSlotId): SaveSlotMeta {
  migrateLegacySaveIfNeeded();
  const data = loadSlotInternal(slotId);
  const label = getSlotLabel(slotId);
  const isAutosave = slotId === 'autosave';

  if (!data) {
    return {
      slotId,
      label,
      isAutosave,
      empty: true,
      savedAt: null,
      savedAtDisplay: '—',
      missionId: 1,
      missionTitle: '',
      chapterTitle: '',
      faction: 'justice',
      factionLabel: '正義方',
      day: 1,
      hour: 0,
      funds: 0,
      roomCount: 0,
      wavesCleared: 0,
      migratedFromV1: false,
    };
  }

  const missionId = data.missionId ?? 1;
  const mission = getMissionById(missionId);
  const faction: FactionId = data.faction ?? 'justice';
  const totalHours = Math.max(0, Math.floor(data.gameHours));

  return {
    slotId,
    label,
    isAutosave,
    empty: false,
    savedAt: data.savedAt,
    savedAtDisplay: formatSaveTimestamp(data.savedAt),
    missionId,
    missionTitle: data.missionTitle ?? mission.title,
    chapterTitle: data.chapterTitle ?? mission.story.chapterTitle,
    faction,
    factionLabel: faction === 'evil' ? '惡方' : '正義方',
    day: Math.floor(totalHours / 24) + 1,
    hour: totalHours % 24,
    funds: data.economy.funds ?? 0,
    roomCount: data.rooms.length,
    wavesCleared: data.wavesCleared ?? 0,
    migratedFromV1: Boolean(data.migratedFromV1),
  };
}

export function listSaveSlots(): SaveSlotMeta[] {
  migrateLegacySaveIfNeeded();
  return SAVE_SLOT_IDS.map((slotId) => getSaveSlotMeta(slotId));
}

export function hasSavedGame(slotId?: SaveSlotId): boolean {
  migrateLegacySaveIfNeeded();
  try {
    if (slotId) {
      return loadSlotInternal(slotId) !== null;
    }
    for (const id of SAVE_SLOT_IDS) {
      if (loadSlotInternal(id) !== null) return true;
    }
    return readRawSlot(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveToLocalStorage(
  data: SaveDataV1,
  slotId?: SaveSlotId
): { ok: boolean; message: string; slotId: SaveSlotId } {
  const targetSlot: SaveSlotId = slotId ?? pendingSaveSlot ?? activeSaveSlot;
  pendingSaveSlot = null;

  try {
    const enriched = enrichSaveData(data, targetSlot, false);
    window.localStorage.setItem(getSlotStorageKey(targetSlot), JSON.stringify(enriched));
    if (targetSlot !== 'autosave') {
      activeSaveSlot = targetSlot;
    }
    const day = Math.floor(Math.max(0, Math.floor(enriched.gameHours)) / 24) + 1;
    const chapter = enriched.chapterTitle ?? getMissionById(enriched.missionId ?? 1).story.chapterTitle;
    const timeText = formatSaveTimeShort(enriched.savedAt);
    const message =
      targetSlot === 'autosave'
        ? `已自動存檔（${chapter}・Day ${day}，${timeText}）。`
        : `已存檔至【${getSlotLabel(targetSlot)}】（${chapter}・Day ${day}，${timeText}）。`;
    return { ok: true, message, slotId: targetSlot };
  } catch {
    return {
      ok: false,
      message: '存檔失敗：瀏覽器本地儲存空間不可用或已滿。',
      slotId: targetSlot,
    };
  }
}

export function loadFromLocalStorage(slotId?: SaveSlotId): SaveDataV1 | null {
  migrateLegacySaveIfNeeded();
  const requestedSlot = slotId ?? pendingLoadSlot;
  pendingLoadSlot = null;

  if (requestedSlot) {
    if (requestedSlot !== 'autosave') {
      activeSaveSlot = requestedSlot;
    }
    return loadSlotInternal(requestedSlot);
  }

  // 無指定槽位時：優先讀取目前作用中槽位，否則挑選最新存檔，最後回退至舊版單槽鍵值
  const activeData = loadSlotInternal(activeSaveSlot);
  if (activeData) return activeData;

  let latest: SaveDataV1 | null = null;
  let latestTs = -Infinity;
  for (const id of SAVE_SLOT_IDS) {
    const candidate = loadSlotInternal(id);
    if (!candidate) continue;
    const ts = Date.parse(candidate.savedAt);
    const score = Number.isNaN(ts) ? 0 : ts;
    if (score >= latestTs) {
      latestTs = score;
      latest = candidate;
    }
  }
  if (latest) return latest;

  return readRawSlot(SAVE_STORAGE_KEY);
}

export function deleteSaveSlot(slotId: SaveSlotId): { ok: boolean; message: string } {
  try {
    window.localStorage.removeItem(getSlotStorageKey(slotId));
    return { ok: true, message: `已清除【${getSlotLabel(slotId)}】存檔紀錄。` };
  } catch {
    return { ok: false, message: '清除存檔失敗：瀏覽器本地儲存不可用。' };
  }
}

export function exportSaveFile(data: SaveDataV1): { ok: boolean; message: string } {
  try {
    const enriched = enrichSaveData(data);
    const blob = new Blob([JSON.stringify(enriched, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `secret-base-m${enriched.missionId ?? 1}-save.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return { ok: true, message: `已匯出存檔檔案 ${a.download}！` };
  } catch {
    return { ok: false, message: '匯出存檔檔案失敗。' };
  }
}

export function pickAndImportSaveFile(
  onLoaded: (data: SaveDataV1 | null, errorMsg?: string) => void
): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) {
      onLoaded(null, '已取消匯入存檔。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (isValidSaveDataV1(parsed)) {
          onLoaded(enrichSaveData(parsed));
        } else {
          onLoaded(null, '存檔格式無效（需要 SaveDataV1 JSON 格式）。');
        }
      } catch {
        onLoaded(null, '讀取存檔檔案失敗：JSON 格式錯誤。');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}
