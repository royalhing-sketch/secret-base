# 《秘密基地》角色與巨大兵器動畫硬規則（Animation Rules）

> **強制生效（2026-12-26）**：適用於所有正派與邪派的新增巨大機械人／巨大怪獸／英雄／超人／反派單位。

## 1. 新單位准入硬規則（全套動作門檻）
1. **必須連全套動作精靈表先可正式加入**：
   - 以後任何新加入嘅 **巨大機械人／巨大怪獸／超人／英雄／反派（正邪雙方一律適用）**，必須同時具備完整 6 態動作幀先可合入主流程：
     - `idle`（待機）
     - `walk`（行走／行進循環）
     - `attack`（進攻／出招）
     - `block`（防守／格擋）
     - `hurt`（受擊）
     - `special`（必殺／大招）
2. **禁止單圖紙版移動**：
   - 嚴禁以單一靜態 PNG 或大尺寸卡通程式圖當作正式完成資產並直接平移滑行。
   - **禁止宣稱未齊幀角色「已有全套動作」**；所有未齊 6 態動作嘅單位只能標記為 **fallback（臨時替代）** 並列入下方待補清單。

## 2. 雙足與載具移動規範
1. **雙足英雄／反派（`biped`）嚴格貼地**：
   - 所有地面雙足單位移動時 `offsetY` 恆為 `0`，**嚴禁垂直 bob、彈跳或「upup 向前」式上下跳動**。
   - 飛行英雄可維持固定懸浮高度，但同樣 **嚴禁上下跳動**（`offsetY = 0`、`scaleMultY = 1`）。
   - 有動作精靈表（`hasWalkFrames = true`）時必須播放 `walk` 幀，並關閉重複嘅程式化步行變形。
   - 未齊 `walk` 幀嘅 fallback 單位，僅可使用 **水平步伐脈衝（`offsetX`）＋前傾（`angleDeg`）＋`scaleX` 交替** 模擬步伐，嚴禁垂直 `offsetY` 或垂直 `scaleY` 彈跳。
2. **五合一戰隊載具視覺重量**：
   - 顯示尺寸須依實際 PNG 內容 bbox 比例統一視覺重量並保持原圖長寬比（不壓扁），標籤高度與地面陰影比例同步跟隨。

## 3. 現有角色動作幀盤點與待補清單（Fallback Backlog）

### 已具備 6×6 動作精靈表（正式動作）
- `hero_h01`（鋼爪浪人・狼牙）— `hero-h01-action-sheet.png`
- `hero_h02`（赤金裝甲・曜）— `hero-h02-action-sheet.png`
- `hero_h03`（蛛影遊俠・結）— `hero-h03-action-sheet.png`（面向右，齊全套 6 態動作；已升級為 6 幀雙腳真交替步行循環：Contact R → Passing R → Reach L → Contact L → Passing L → Reach R，腳底基線統一對齊 `y=189`、`offsetY=0`）
- `hero_h04`（翠嶽巨人・巖）— `hero-h04-action-sheet.png`
- `hero_h05`（星盾隊長・盾）— `hero-h05-action-sheet.png`（面向右，齊全套 6 態動作；已升級為 6 幀雙腳真交替步行循環：Contact R → Passing R → Reach L → Contact L → Passing L → Reach R，腳底基線統一對齊 `y=189`、`offsetY=0`；生圖服務 503/429，以高解厚塗肢體分層重組 walk 行，其餘 5 態 30 幀 hash 原封不動）
- `hero_h06`（雷霆戰神・霆）— `hero-h06-action-sheet.png`（面向右，真步行 4 幀 pingpong＋鎚攻＋閃電攻＋擋格＋受傷＋必殺）
- `hero_h08`（黑豹戰士・影）— `hero-h08-action-sheet.png`（面向右，齊全套 6 態動作；已升級為 6 幀雙腳真交替步行循環：Contact R → Passing R → Reach L → Contact L → Passing L → Reach R，腳底基線統一對齊 `y=189`、`offsetY=0`；以高解厚塗肢體分層重組 walk 行，其餘 5 態 30 幀 hash 原封不動）
- `hero_h10`（緋紅魔女・緋）— `hero-h10-action-sheet.png`（面向右，齊全套 6 態動作；已升級為 6 幀雙腳真交替步行循環：Contact R → Passing R → Reach L → Contact L → Passing L → Reach R，腳底基線統一對齊 `y=189`、`offsetY=0`；以高解厚塗肢體分層重組 walk 行，其餘 5 態 30 幀 hash 原封不動）
- `villain_v01`（紫曜暴君・滅）— `villain-v01-action-sheet.png`（面向左，齊全套 6 態動作；已升級為 6 幀雙腳真交替步行循環，腳底基線統一對齊 `y=189`、`offsetY=0`；以高解厚塗肢體分層重組 walk 行，其餘 5 態 30 幀 hash 原封不動）
- `villain_v02`（滑翔妖人・笑）— `villain-v02-action-sheet.png`（1152×1152，6×6 192×192 面向右，飛行單位；walk 行 6 幀飛行推進姿態交替，全 36 幀懸浮基線統一對齊 `y=172`、`offsetY=0`；以 4× 超採樣厚塗分層重組繪製，保留 `roster-r1-villains-sheet` fallback）
- `villain_v03`（鐵面暴君・維）— `villain-v03-action-sheet.png`（面向左，齊全套 6 態動作；已升級為 6 幀雙腳真交替步行循環，腳底基線統一對齊 `y=189`、`offsetY=0`；以高解厚塗肢體分層重組 walk 行，其餘 5 態 30 幀 hash 原封不動）
- `villain_v08`（深海墨色流體裝甲武者，原創造型）— `villain-v08-action-sheet.png`（1152×1152，6×6 192×192 面向右，齊全套 6 態動作；walk 行 6 幀雙腳真交替步行循環，全 36 幀腳底基線統一對齊 `y=189`、`offsetY=0`；以 4× 超採樣厚塗分層重組繪製，保留 `r2-villains-sheet` fallback）
- `villain_v09`（赤銅血晶狂戰士，原創造型）— `villain-v09-action-sheet.png`（1152×1152，6×6 192×192 面向右，齊全套 6 態動作；walk 行 6 幀雙腳真交替步行循環，全 36 幀腳底基線統一對齊 `y=189`、`offsetY=0`；以 4× 超採樣厚塗分層重組繪製，保留 `r2-villains-sheet` fallback）

### 已具備全套 6 態動作精靈表（巨大怪獸，1536×256 面向左）
- `monster_m01`～`monster_m04` — `monster-m01..m04-action-sheet.png` ＋ `monster-m01..m04-walk-sheet.png`
- `monster_m05`（震地結晶獸・晶）— `monster-m05-action-sheet.png`（0 idle / 1 attack1 / 2 attack2 / 3 block / 4 hurt / 5 special，1536×256 RGBA 透明底，面向左，全幀腳底貼齊 `y=256`）＋ `monster-m05-walk-sheet.png`（6 幀步行循環，1536×256 RGBA 透明底，全幀腳底貼齊 `y=256`；已停用 m02 著色／縮放 fallback 變體）
- `monster_m06`（噬核母巢獸・巢）— `monster-m06-action-sheet.png`（0 idle / 1 attack1 / 2 attack2 / 3 block / 4 hurt / 5 special，1536×256 RGBA 透明底，面向左，全幀腳底貼齊 `y=256`）＋ `monster-m06-walk-sheet.png`（6 幀步行循環，1536×256 RGBA 透明底，全幀腳底貼齊 `y=256`；已停用 m04 著色／縮放 fallback 變體）

### 已接線特效精靈表
- 爆炸大火球 — `fx-explosion-big-sheet.png`（1152×192，6 幀 192×192，`fx-explosion-big-anim`，已接線至 `big=true` 主爆路徑；細爆與缺圖 fallback 保留 `fx-explosion-sheet.png`）

### 待補全套 6 態動作精靈表（目前僅為 Fallback，不可宣稱已有全套動作）
- **R1 英雄**：已全數具備 6×6 動作精靈表（`hero_h03`、`hero_h05` 均已升級為 6 幀雙腳真交替步行循環）
- **R2 英雄（待補／確認）**：
  - `hero_h07`（秘術法師・幻）
  - `hero_h09`（星輝戰姬・耀）
- **R1 反派（單格靜態表 fallback／待確認）**：
  - `villain_v04`（磁力霸主・磁）
  - `villain_v05`（詭計之神・詐）
- **R2 反派（程式化 canvas fallback／待確認）**：
  - `villain_v06`、`villain_v07`、`villain_v10`（`villain_v08`、`villain_v09` 已補齊全套 6×6 動作精靈表並移入已具備清單）
- **巨型怪獸**：`monster_m01`～`monster_m06` 已全數具備獨立 6 態 action/walk 精靈表並移入上方已具備清單。
