/**
 * 全畫面震動（Camera Shake）設定閘門
 * 預設關閉（false），避免玩家觀看時頭暈；可於系統設定選單手動開啟。
 * 注意：單位本身受擊微震（proceduralAnim）屬於單位動畫，不受此閘門影響。
 */

export const SCREEN_SHAKE_STORAGE_KEY = 'secret_base_shake_enabled';

let fallbackShakeEnabled = false;

export function isScreenShakeEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(SCREEN_SHAKE_STORAGE_KEY);
    if (raw === null) return false;
    return raw === 'true' || raw === '1';
  } catch {
    return fallbackShakeEnabled;
  }
}

export function setScreenShakeEnabled(enabled: boolean): void {
  fallbackShakeEnabled = enabled;
  try {
    window.localStorage.setItem(SCREEN_SHAKE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // 忽略瀏覽器儲存限制
  }
}
