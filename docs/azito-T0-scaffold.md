# 任務 T0：《秘密基地》開工 — Scaffold（＋5 小時窗口實驗）

> 任務編號：azito-T0
> 日期：2026-12-04
> 來由：Muse（總管）交畀 Antigravity（實作）
> 語言：繁體中文、香港用語

## 項目簡介

做一隻桌面網頁遊戲《**秘密基地**》，係《Azito 3》（PS1，2000 年）嘅**精神致敬作**：玩家做一個地下秘密基地嘅指揮官，挖地、起房、賺錢、研發、養兵，守住自己基地，同時攻陷敵方基地、殺死敵方司令過關。

**版權紅線（硬規則）**：全部角色、名、美術、音樂都要**原創**。原作收錄 43 套特攝作品嘅授權角色（幪面超人、超級戰隊等），**一個都唔可以用**；原作嘅原創角色名都唔可以直接抄。機制（挖地起房、研發、養兵、攻守）係通用玩法，可以參考；數值表以設計文件為準。

## 參考文件（同一個 tasks/ folder 入面）

- `azito-design-doc-2026-12-04.md` — 遊戲設計文件 v1.0（406 行）。**開工前先讀晒佢**，特別係第 13 節（技術方案＋專案結構）同第 14 節（分階段）。
- 設計文件話明：桌面網頁版優先、Phaser 3＋TypeScript（strict）＋Vite、等角偽 3D、數據驅動、16-bit 像素風。

## 今次任務：T0 Scaffold（必須做）

1. 喺 Windows 機嘅 Documents folder 開新 project，目錄名 `secret-base`（如果已有同名 folder，改用 `secret-base-2`，並喺完成報告講明）。
2. 用 Vite＋Phaser 3＋TypeScript（strict）起 project；目錄結構照設計文件第 13.2 節（`src/main.ts`、`src/config.ts`、`src/data/`、`src/systems/`、`src/scenes/`、`assets/`、`docs/`）。
3. 定好 **16-bit 像素風 16 色色板**，寫入 `src/config.ts`，之後所有 sprite／tile 唔出呢個色板。
4. 做一個 **24x24 等角空白地圖**（BootScene＋BaseScene），畫面見到格仔地圖，一個測試單位（16x16 像素方塊都得）可以用滑鼠點擊移動。
5. `npm run dev` 開到，瀏覽器見到地圖＋單位識郁，**console 無 error**。
6. 寫 `README.md`：點樣 run（`npm install`、`npm run dev`）、目錄講解、色板。
7. `git init`＋第一次 commit。

## GitHub（盡量做，唔得就報告）

- 嘗試喺 GitHub 開一個 **private repo `secret-base`**，將 project push 上去，description：「《秘密基地》— Azito 3 精神續作（桌面網頁版，Phaser 3 + TypeScript）」。
- 如果你部機 push 唔到（例如未登入／無 gh CLI），**唔好死撐**，喺完成報告寫明 local path，等 Muse 嗰邊處理 GitHub。

## 5 小時窗口實驗（做完 T0 之後）

呢個係一個 **5 小時 quota 窗口**嘅實驗：做得幾多得幾多，唔好為咗趕而跳過驗證。

- 做完 T0 並驗證通過後，如果 quota 仲有，**按順序**繼續：
  - **T1**：地圖＋挖地系統（設計文件 §5.1 地質四種：軟土／硬土／岩石／剛石＋寶箱＋電梯／通路／樓梯）。驗收：滑鼠挖地出到空間，硬土要特殊裝置先起得，寶箱隨機出。
  - **T2**：房間系統（設計文件 §5.3，限 6 種房：司令室、動力室、研究室、工場、倉庫、保安室＋建造隊列＋修理／削除＋動力斷開停運）。驗收：起房扣錢扣時；斷動力即停研究／生產；修理費係建造費一半。
- **唔好做 T3 之後嘅嘢**，等新任務。
- 每完成一個任務，喺完成報告入面獨立一節寫明做咗咩＋點驗證。

## 交貨（results/ folder）

將完成報告 upload 去 Drive `results/`，檔名 `azito-T0-completion-note.md`，內容包括：

1. 做咗咩（T0／T1／T2 各自做到邊）
2. 點驗證（local path、點 run、開咩 URL、撳邊啲掣、見到咩）
3. GitHub repo link（如果 push 到）或 local path（如果 push 唔到）
4. 遇到咩問題、咩未做、下一窗口建議做咩
5. 如實報告：做到邊就寫到邊，唔好報大數

## 規矩

- 唔好改設計文件嘅範圍；數字以設計文件為準，唔好自己估。
- 唔好用授權角色名、唔好用網上搵返嚟嘅特攝圖片。
- 唔好喺任務檔／完成報告入面放密碼、API key、任何憑證。
- 有問題寫入完成報告，唔好自己估、唔好自己改範圍。
- 每次完成一個任務先 commit 一次，唔好一次過堆晒先 commit。
