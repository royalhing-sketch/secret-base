# 《秘密基地》5 小時窗口完成報告 — T0／T1／T2

> 任務編號：azito-T0（含 T1、T2 延伸實驗）
> 日期：2026-12-04
> 執行環境：遠端 Linux VM（`/home/antigravity/secret-base`）
> 停手位置：已完成 **T0、T1、T2** 並各自獨立 commit 及驗收；嚴格遵守任務書規矩，**未觸碰 T3 或之後內容**。

---

## 1. 做咗咩（如實進度）

### T0：Scaffold（已完成並驗收 ✅｜Commit `aa713f1`）
- 建立專案目錄 `/home/antigravity/secret-base`（註：執行環境為遠端 Linux VM，並非本機 Windows `Documents`）。
- 使用 **Vite 6 + Phaser 3 (`3.88.2`) + TypeScript (`strict: true`)**，完整按設計文件 §13.2 建立 `src/main.ts`、`src/config.ts`、`src/data/`、`src/systems/`、`src/scenes/`、`assets/`、`docs/`。
- 於 `src/config.ts` 定死 **16-bit 16 色色板（`PALETTE` / `PALETTE_HEX`）** 與等角座標換算（`tileToWorld` / `worldToTile`），所有圖塊、單位與 HUD 嚴格限定使用此 16 色。
- 完成 24×24 等角地圖、16×16 測試單位點擊移動、Y-sort、移鏡縮放、`README.md` 與 `git init`。

### T1：地圖＋挖地系統（已完成並驗收 ✅｜Commit `0cf43ae`）
- 新增 `src/systems/mapSystem.ts`：
  - **四種地質**（設計文件 §5.1）：軟土（一開始可挖）、硬土（需特殊裝置先可挖）、岩石（任何情況不可挖）、剛石（地圖最外圈邊界，游標無法選取）。
  - **Seeded RNG**：採用 Mulberry32 固定種子（第一關 `20261204`），確保地圖地質與隨機寶箱可重現。
  - **隨機寶箱**：挖掘泥土有機會開出「特殊掘削裝置（解鎖硬土）」、資金（+500／+1,000 萬）、原創英雄情報或原創巨大兵器藍圖（零授權 IP）。
  - **通路／樓梯／普通電梯**（設計文件 §5.4、§5.2）：通路 1×1（0 萬，上面可起房）、樓梯 1×1（10 萬，上面不可起房）、普通電梯 `(3+n)x1`（100 萬，可上下伸縮延伸，上限 8 座）。
- 更新 `BootScene.ts`、`BaseScene.ts`、`UIScene.ts`，支援鍵盤 `1`–`5` 與滑鼠工具切換、寶箱彈出動畫與底部訊息欄。

### T2：房間系統（已完成並驗收 ✅｜Commit `81bbb45`）
- 新增 `src/systems/roomSystem.ts`（嚴格依設計文件 §5.2、§5.3、§5.5 數值）：
  - **限 6 種 Phase 1 基礎房間**（地下房間上限 60 間）：
    - 司令室 `1×3`（100 萬／2h）
    - 動力室 `1×2`（100 萬／0h 即時完工）
    - 研究室 `1×2`（500 萬／6h，需動力）
    - 工場 `1×2`（500 萬／6h，需動力）
    - 倉庫 `1×2`（200 萬／2h，需動力）
    - 保安室 `1×2`（1,000 萬／8h，需動力）
  - **建造隊列與三檔速度（慢／中／快）**：起房即時扣錢並進入建造隊列，按遊戲小時倒數完工（動力室 0h 即時完成）。
  - **動力連通與斷開停運**：由已完工嘅動力室出發作四向 BFS 傳導（經相鄰已完工房間或通路／樓梯／電梯）；一旦動力室被削除或橋接被切斷，依賴動力嘅研究室／工場即刻轉為「停運（無動力）」，研究與生產狀態立即暫停。
  - **修理與削除**：修理費嚴格為建造費一半（例：研究室 500 萬 → 修理費 250 萬）；附設 `[T] 模擬受損` 工具以便 T2 階段即場驗證修理；`[X] 削除` 可移除房間或結構並即時重算供電。

---

## 2. 點驗證

- **Local Path**：`/home/antigravity/secret-base`
- **執行指令**：
  ```bash
  npm install
  npm run build   # tsc --noEmit && vite build（T0、T1、T2 三輪全部 exit code 0）
  npm run dev -- --host 127.0.0.1 --port 5173
  ```
- **瀏覽器實測（URL：`http://localhost:5173`，Console Error 全程 = `0`）**：
  - **T0 驗證**：載入 24×24 等角地圖＋16×16 測試單位於 `(12, 12)`，左鍵點擊 `(11, 17)` 後單位平滑移動，HUD 座標同步更新。
  - **T1 驗證**：
    1. 未持有特殊裝置時點擊硬土 `(14, 12)` → 顯示「硬土地質：需要先喺寶箱搵到『特殊裝置』先可以挖掘！」，無法挖掘。
    2. 點擊軟土 `(10, 12)` → 挖出空間並開出寶箱【特殊掘削裝置（解鎖硬土）】，HUD 更新為「已持有（可挖硬土）」、「寶箱：1」。
    3. 再點擊硬土 `(14, 12)` → 成功挖開並開出寶箱【埋藏金塊（+1,000 萬元）】，資金由 10,000 萬升至 11,000 萬。
    4. 切換 `[3] 通路`、`[4] 樓梯`、`[5] 電梯` 依次建造，資金正確扣除至 10,890 萬，電梯計數 `1/8`。
  - **T2 驗證**：
    1. 切換速度至 `快`，按 `[E]` 於 `(11, 11)` 建動力室 → 即時完工（0h），資金 `10,000 → 9,900 萬`，顯示 `⚡ 供電正常（1 間運作中）`。
    2. 按 `[F]` 於 `(11, 12)` 建研究室 → 資金 `9,900 → 9,400 萬`，建造隊列顯示 `研究室（剩 X.Xh / 6h）`；等待 ~6.5 秒完工，右側顯示 `研究狀態：運作 1 | 停運 0`。
    3. 按 `[T]` 點擊研究室模擬受損至 `HP 50/100`，再按 `[R]` 修理 → 資金 `9,400 → 9,150 萬`（準確扣 250 萬＝建造費 500 萬一半），血量回復 `100/100`。
    4. 按 `[X]` 削除動力室 `(11, 11)` → 研究室地圖即刻顯示紅色 `研究[停電]` 標記，右側即時更新為 `⚠ 動力警告：1 間停運中`、`研究狀態：運作 0 | 停運 1`。

---

## 3. GitHub 與檔案位置

- **Local Git Repo**：`/home/antigravity/secret-base`（`main` 分支，每個任務獨立 commit）：
  - `aa713f1` — `feat(T0): init secret-base scaffold with 16-color palette and 24x24 iso grid`
  - `71527ec` — `docs(T0): add T0 completion note`
  - `0cf43ae` — `feat(T1): implement geology map, digging, treasures, hard-soil unlock, and corridors/stairs/elevators`
  - `81bbb45` — `feat(T2): implement 6 Phase 1 rooms, build queue, power connectivity pause, repair at half cost, and demolish`
- **GitHub Private Repo `secret-base`**：**未能自動建立及 push**。
  - 原因：呼叫 `create_github_repository` 時回報本對話尚未加入任何 Antigravity Project（`this conversation is not in a project; ask the user to create a project first so the repository can be attached to the project's resources`）。
  - 處理方式：依任務書指示唔死撐，保留完整本地 Git 歷史；待用戶於 Antigravity 建立 Project 並綁定 repo（或手動開 repo）即可直接 push。

---

## 4. 遇到嘅問題、未做事項與下一窗口建議

1. **Google Drive 未連接**：無法自動上傳本報告至 Drive `results/azito-T0-completion-note.md`，已寫入專案 `docs/azito-T0-completion-note.md` 及 `/home/antigravity/azito-T0-completion-note.md`。
2. **未做項目**：T3（經濟系統：糧食／薪金／保養／破產）及之後所有任務均未開始（依任務書「唔好做 T3 之後嘅嘢」停手）。
3. **下一窗口建議**：
   - 先將專案放入 Antigravity Project 並建立／push 到 private GitHub repo `secret-base`。
   - 接著按設計文件 §15 順序進入 **T3（經濟系統：資金／糧食／薪金／保養／破產失敗）**。
