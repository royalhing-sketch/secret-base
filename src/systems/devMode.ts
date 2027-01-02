/**
 * Developer mode（批26修正單，2027-01-02 用戶指示）：
 * - 只經 URL 參數 ?dev=1 開啟，正常玩家流程完全唔受影響（唔加 UI 入口、唔改存檔格式）。
 * - 開啟後：資金／糧食／彈藥／商品填滿上限（等同無限，建造扣費後自動回填）、
 *   掛載 window.__SECRET_BASE_DEV__ 供 QA 無限生成單位／即時起房，
 *   同時啟用既有 ?qa=1 hook（spawnQaUnit 等）方便 testing。
 * - 唔帶參數開 game 就係正常模式，資金照舊。
 */
export function isDevModeEnabled(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('dev') === '1';
  } catch {
    return false;
  }
}

export interface DevModeHook {
  state: () => Record<string, unknown>;
  /** 回填所有資源到上限（無限資金） */
  refill: () => Record<string, unknown>;
  /** 無限生成單位／怪獸（id 同 qa spawnQaUnit 一致，如 m05/m06/h03） */
  spawnUnit: (id: string, side: 'player' | 'enemy') => Record<string, unknown>;
  /** 免費即時起房（自動挖掘目標格＋跳過建造時間），回傳結果 */
  buildRoomFree: (roomId: string, tx: number, ty: number) => Record<string, unknown>;
  /** 批27：即時觸發突發事件測試（invasion_warning / resource_crisis / facility_fault / hero_injured） */
  triggerEvent: (type: string) => Record<string, unknown>;
  /** 批27：關閉目前突發事件彈窗（可選，方便自動化測試） */
  dismissEvent?: () => Record<string, unknown>;
  /** 批28：強制切換敵人攻防態勢（counterattack / defensive） */
  forceEnemyStance: (state: 'counterattack' | 'defensive') => Record<string, unknown>;
  /** 批28：即時觸發雙英雄在場連攜技（跳過冷卻方便測試演出與傷害） */
  triggerCombo: () => Record<string, unknown>;
  /** 批28：免費升級指定房間（可傳房間實例 id 或房間類型如 'factory'） */
  upgradeRoomFree: (roomId: number | string) => Record<string, unknown>;
}

declare global {
  interface Window {
    __SECRET_BASE_DEV__?: DevModeHook;
  }
}
