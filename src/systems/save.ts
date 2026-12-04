import type { FactionId } from '../data/goods';
import type { EconomyState } from './economy';
import type { EnemyAIState } from './enemyAI';
import type { SurfaceFacilityInstance, TurretInstance } from './facilitySystem';
import type { GiantWeaponInstance } from './giantWeaponSystem';
import type { MapTile } from './mapSystem';
import type { PersonnelInstance } from './personnelSystem';
import type { ProductionTask } from './production';
import type { ResearchTask } from './research';
import type { RoomInstance, TrapInstance } from './roomSystem';

/**
 * 存讀檔系統（localStorage 即時存檔＋JSON Save File 匯出／匯入，涵蓋 T0–T13 完整狀態）
 */
export const SAVE_STORAGE_KEY = 'secret-base-save-v1';

export interface SaveDataV1 {
  version: 1;
  savedAt: string;
  gameHours: number;
  wavesCleared: number;
  faction?: FactionId;
  missionId?: number;
  map: {
    tiles: MapTile[][];
    hasSpecialDevice: boolean;
    elevatorCount: number;
    treasuresFound: number;
  };
  rooms: RoomInstance[];
  traps?: TrapInstance[];
  surface?: SurfaceFacilityInstance[];
  turrets?: TurretInstance[];
  giantWeapons?: GiantWeaponInstance[];
  research?: { queue: ResearchTask[]; completedIds: string[] };
  production?: { queue: ProductionTask[] };
  enemyAI?: EnemyAIState;
  economy: EconomyState;
  personnel: PersonnelInstance[];
}

export function hasSavedGame(): boolean {
  try {
    return window.localStorage.getItem(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveToLocalStorage(data: SaveDataV1): { ok: boolean; message: string } {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    return {
      ok: true,
      message: `已即時存檔至瀏覽器（${new Date(data.savedAt).toLocaleTimeString()}）。`,
    };
  } catch {
    return { ok: false, message: '存檔失敗：瀏覽器 localStorage 不可用。' };
  }
}

export function loadFromLocalStorage(): SaveDataV1 | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveDataV1;
    if (parsed && parsed.version === 1) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function exportSaveFile(data: SaveDataV1): { ok: boolean; message: string } {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'secret-base-save.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return { ok: true, message: '已匯出存檔檔案 secret-base-save.json！' };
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
        const parsed = JSON.parse(String(reader.result)) as SaveDataV1;
        if (parsed && parsed.version === 1) {
          onLoaded(parsed);
        } else {
          onLoaded(null, '存檔格式無效（需要 version 1 JSON）。');
        }
      } catch {
        onLoaded(null, '讀取存檔檔案失敗：JSON 格式錯誤。');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}
