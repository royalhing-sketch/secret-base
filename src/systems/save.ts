/**
 * 存讀檔系統（localStorage 即時存檔）— 預留 Phase 1 實作
 */
export const SAVE_STORAGE_KEY = 'secret-base-save-v1';

export function hasSavedGame(): boolean {
  try {
    return window.localStorage.getItem(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
