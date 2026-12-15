# 《秘密基地》（Secret Base）專案進度總結與多 AI 開發框架（Handoff Guide）

> **最後更新**：2026-12-15（對應 local `main` 最新 commit `9e75960` 之後）  
> **用途**：供專案負責人與協作 AI（如 Amuse AI / VM 環境開發助手）快速對齊現況、美術規範、技術架構與後續開發路線圖。

---

## 一、專案定位與最終願景
- **遊戲名稱**：《秘密基地》（*Secret Base*）
- **核心目標**：打造 PS1 經典遊戲《Azito 3》的**全繁體中文 2D 剖面精神續作**（網頁版可即時遊玩），保留原版「地底挖土建基地＋地面偽裝與防禦＋特攝超人／巨型機械人攻防」的核心樂趣，並加入玩家自選的現代／跨界角色（如金剛狼）。
- **三大長期願景**：
  1. **全繁體中文故事脈絡**：分章節戰役、戰前簡報、審訊情報事件與角色中文圖鑑，解決當年全日文難以投入的遺憾。
  2. **精緻統一 2D 像素視覺（Route-A）**：將原版 20 年前混合 2D/3D 的玩法神髓，統一重繪為現代獨立遊戲質素的 **16-bit 工業像素剖面風格**。
  3. **終極版「雙基地反攻系統」**：不單是被動守塔，玩家可派超人／巨機／戰機主動反攻敵方秘密基地；同時背景由敵方 AI 模擬建設與研發，雙方鬥快發育、偵察與互攻。

---

## 二、技術架構與專案位置
- **GitHub Repo**：`https://github.com/royalhing-sketch/secret-base.git`
- **線上遊玩（GitHub Pages）**：`https://royalhing-sketch.github.io/secret-base/`
- **本地路徑**：`C:\Users\User\OneDrive\文件\GitHub\secret-base`
- **技術棧**：
  - **引擎**：Phaser 3 + TypeScript（嚴格模式：`noUncheckedIndexedAccess`、`noUnusedLocals`）
  - **建置工具**：Vite 6（指令：`npm run build` = `tsc --noEmit && vite build`）
  - **音效**：WebAudio 程式合成 SFX / BGM（`src/systems/audioSystem.ts`）
- **核心檔案索引**：
  - `src/config.ts`：16 色主色板與地圖常數（現為 `MAP_WIDTH: 36`、`MAP_HEIGHT: 24`、`CROSS_TILE: 72×72`、`SURFACE_STRIP_HEIGHT: 340`）
  - `src/systems/mapSystem.ts`：自然波浪沉積地層生成（每次開局隨機種子＋中深層岩脈）、入口豎井 `(17..18, 0)` 連通 `B1–B2`
  - `src/scenes/BaseScene.ts`：主剖面世界、地面偽裝/砲台視覺、基地人員巡邏、金剛狼 4 動作系統、三層即時戰鬥（天空戰機＋地面砲台/英雄/巨機＋機庫垂直發射井）
  - `src/scenes/UIScene.ts`：全螢幕 Azito HUD（頂欄＋底欄＋右側可收折抽屜）、HiDPI `LINEAR` 清晰繁中字體＋`字:細 / 字:中 / 字:大` 切換
  - `src/data/`：房間、地面設施、砲台、單位、巨大兵器資料表
  - `docs/ART-STYLE-BIBLE.md`：**Route-A 美術聖經（必讀）**
  - `docs/COMBAT-MECHA-BLUEPRINT.md`：戰鬥與機庫設計藍圖＋所有原版參考連結

---

## 三、現階段已完成進度（✅）與待補強項目（⏳）

### ✅ 已完成
1. **核心基地系統**：挖土（軟土/硬土/岩石/剛石）、通路/樓梯/電梯、12 種地下設施、電力/資金/糧食/彈藥/研發/生產循環、Save Format v1 存檔、5 關架構與破產/通關判定。
2. **地圖與 UI 體驗升級**：
   - 地圖擴闊至 **36×24**，天空空域增高至 **340px**。
   - 地底改為**每次開局隨機自然沉積地層＋有機岩脈**，消除舊版噪點感。
   - 修正 `pixelArt: true` 導致中文字體發矇問題（UI 文字套用 `LINEAR` 濾鏡＋HiDPI 2–3×），並加入 **`字:細 / 字:中 / 字:大`** 持久化切換。
3. **已完成嘅 Route-A AI 像素美術資產**：
   - 地下 **12/12 間設施房**（`public/assets/rooms/room-*.png`）
   - **3 套 4 幀人員動畫表**：工人、科學家、警衛（`public/assets/sprites/staff-*-sheet.png`）
   - **地面 5 種偽裝建築＋裝甲入口＋5 種防禦砲台**（`public/assets/surface/*.png`，112×112 去背）
   - **4 種地質磚**（`public/assets/tiles/*.png`）
   - **金剛狼 4 動作精靈表**（待機/奔跑/攻擊/防禦，`public/assets/sprites/sprite-wolverine-sheet.png`）
4. **三層即時戰鬥原型（按 `[K]` 可即時實測）**：
   - 敵軍由右側推進，砲台自動開火；英雄由基地入口出擊（已修復戰鬥分身 bug）；格納庫垂直發射井彈射巨型機械人；天空戰機自動空中支援。

### ⏳ 目前畫面仍「偏 Raw」的主因（下一階段最優先）
以下 5 類元素目前仍由程式繪製簡易色塊，令整體風格未完全統一：
1. **天空與遠景山城背景**（現為純色條＋方塊雲＋簡易三角山坡）
2. **地面空地樹林／街景裝飾**（現為簡易色塊樹）
3. **敵方怪獸、反派幹部與敵方步兵**（現為簡易程式精靈）
4. **我方巨型機械人**（需要 4 幀待機/出擊/攻擊像素圖）
5. **天空戰機與飛行敵軍**（需要橫向像素機體與尾焰）

---

## 四、所有協作 AI 必須遵守的硬性規則
1. **嚴守 Route-A 統一畫風**（詳見 `docs/ART-STYLE-BIBLE.md`）：
   - 純 2D 正視剖面（不可混入等角 2.5D 或 3D 渲染圖）。
   - 16-bit 粗線條工業像素風、深色外框、去背透明底（PNG），遊戲內貼圖統一 `NEAREST` 縮放。
   - **絕對禁止**直接將原版 PS1/3DS 遊戲截圖硬貼進遊戲。
2. **版權與生圖安全規範**：
   - 參考原版《Azito 3》超人、機械人、怪獸時，先提取其「配色、輪廓、武裝」等**純視覺特徵描述**，再生成原創致敬像素圖；避免在生圖 Prompt 直接寫受版權保護的角色原名。
3. **工程品質防線**：
   - 任何程式碼改動後必須執行 `npm run build`（確保 TypeScript 嚴格檢查與 Vite 打包 **0 錯誤**）。
   - 不可破壞現有 `Save Format v1` 存檔相容性與核心事件（`hud:update`、`mission:next` 等）。
   - 如涉及多人／多 AI 並行修改，**必須分開 branch 或先約定各自負責的資料夾**（例如美術素材 vs 系統程式碼），避免直接覆蓋對方 commit。

---

## 五、接下來開發框架（5 階段路線圖）

| 階段 | 主題 | 核心交付項目 | 優先度 |
| :--- | :--- | :--- | :---: |
| **Stage 1** | **畫面徹底去 Raw 化（統一 Route-A 美術）** | 替換天空＋遠景山城背景、地面樹林街景、敵方步兵/怪獸（3–5 款）、我方巨型機械人（2–3 款）、天空戰機（2 款）為統一 16-bit 像素圖與 Sprite Sheet | ⭐⭐⭐ 最高 |
| **Stage 2** | **原版資料梳理＋心水角色/機械人圖鑑** | 讀取 `docs/COMBAT-MECHA-BLUEPRINT.md` 內的參考網址與影片，配合玩家挑選的 5–8 位正派＋5–8 位反派，建立繁體中文圖鑑、研發解鎖樹與單位屬性表 | ⭐⭐⭐ 高 |
| **Stage 3** | **全繁體中文戰役故事脈絡** | 建立 5–6 章劇情主線：每關戰前簡報（博士/指揮官對話框）、審訊室情報突發事件、英雄加入劇情、通關劇情結算 | ⭐⭐ 中高 |
| **Stage 4** | **地底防線與陷阱實戰深化** | 當敵軍突破地面裝甲入口後，實際沿電梯／樓梯侵入 B1–B5 走廊，觸發傷害／捕獲／即死陷阱，保安室警衛與基地英雄實時攔截，俘虜送入尋問室 | ⭐⭐ 中 |
| **Stage 5** | **終極版：主動反攻＋敵方 AI 基地競賽** | (A) 出擊編隊介面，派英雄/巨機/戰機攻打敵方剖面基地；(B) 背景敵方 AI 同步挖地建房與研發，支援偵察敵軍進度、搶先突襲或總攻決戰 | ⭐ 長期終極目標 |

---

## 六、雙 AI 協作分工建議（Antigravity × Amuse AI）
為了效率最高、最少衝突，建議採用 **「資產／企劃」與「核心引擎整合」分離** 的分工：
- **建議交給 Amuse AI（或 VM 端）主攻**：
  - 批量生成與後製 **Stage 1 像素素材**（嚴格依 `docs/ART-STYLE-BIBLE.md` 規格產出透明底 PNG / 4 幀橫排 Sprite Sheet，放入 `public/assets/` 對應資料夾）。
  - 整理原版參考網站（`threec2002` `azito03`/`05`/`06`、`atwiki`、YouTube `whI8zCHeLY4`）的**繁體中文角色／機械人／關卡資料 JSON 草稿**與**戰役劇本草稿**（寫入 `docs/` 或 `src/data/` 獨立新檔）。
- **建議交給 Antigravity 主攻**：
  - 核心引擎整合（`BaseScene.ts`、`UIScene.ts`、戰鬥/地底侵入/雙基地 AI 系統開發）。
  - 接入新美術資產與動畫表、調整畫面比例與特效、`tsc` / `vite build` 整合驗證與瀏覽器實機測試。
- **交接協議**：
  - 雙方都透過 Git（`main` 或各自 feature branch）同步，每次交接附上簡短 changelog（改了哪些檔案、新增哪些 asset key 與尺寸），即可無縫銜接。

---

## 七、原版參考資料清單（已收錄）
- `https://threec2002.neocities.org/article/game_toy/azito3/azito_index`
- `https://threec2002.neocities.org/article/game_toy/azito3/azito03`
- `https://threec2002.neocities.org/article/game_toy/azito3/azito05`
- `https://threec2002.neocities.org/article/game_toy/azito3/azito06`
- `https://w.atwiki.jp/azitopsps/pages/1.html`
- `https://forum.gamer.com.tw/G2.php?bsn=60539&sn=566`
- YouTube 戰鬥／玩法參考：`https://www.youtube.com/watch?v=t1sHWF2OZro`、`https://www.youtube.com/watch?v=whI8zCHeLY4`
