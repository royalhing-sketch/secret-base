# 秘密基地（Secret Base）

《**秘密基地**》係《Azito 3》（PS1，2000 年）嘅精神致敬作（桌面網頁版）。玩家扮演地下秘密基地指揮官，負責挖地、起房、賺錢、研發、養兵、守衛基地並攻陷敵方基地。所有角色、名稱、美術與音效均為原創。

## 技術棧

- **引擎**：Phaser 3
- **語言**：TypeScript（`strict: true`）
- **構建**：Vite
- **畫風**：16-bit 像素風（固定 16 色色板）
- **視角**：24×24 等角（Isometric）偽 3D

## 點樣 Run

```bash
npm install
npm run dev
```

啟動後喺桌面瀏覽器打開終端機顯示嘅網址（預設 `http://localhost:5173`）：
- **左鍵點擊格仔**：移動 16×16 測試單位到該格
- **右鍵／中鍵拖曳 或 WASD／方向鍵**：平移鏡頭
- **滑鼠滾輪**：縮放畫面

其他指令：
```bash
npm run typecheck   # TypeScript 嚴格型別檢查
npm run build       # 生產版本編譯
```

## 目錄結構

```text
secret-base/
  src/
    main.ts                 # Phaser 啟動與場景註冊
    config.ts               # 16 色色板、地圖常數、等角座標換算
    data/                   # 數據驅動表（單位、房間、商品、關卡、事件）
      units.ts
      rooms.ts
      goods.ts
      missions.ts
      events.ts
    systems/                # 遊戲邏輯系統（經濟、研究、生產、戰鬥、反逆度、AI、存檔）
      economy.ts
      research.ts
      production.ts
      combat.ts
      loyalty.ts
      enemyAI.ts
      save.ts
    scenes/                 # Phaser 場景
      BootScene.ts          # 程式化生成 16-bit 基礎素材
      BaseScene.ts          # 24x24 等角基地視圖
      BattleScene.ts        # 戰鬥場景（預留）
      UIScene.ts            # 16-bit HUD 覆蓋層
  assets/                   # 原創美術與音效資源目錄
    tiles/
    sprites/
    portraits/
    sfx/
  docs/                     # 設計文件、任務書與驗收報告
```

## 16-bit 固定 16 色色板（`src/config.ts`）

所有 sprite、tile 同 UI 嚴格限定使用以下 16 色：

| # | 名稱 | Hex | 用途 |
|---|---|---|---|
| 01 | `VOID_BLACK` | `#0d0e15` | 背景、深陰影、描邊 |
| 02 | `DEEP_NAVY` | `#1b2236` | UI 底色、暗鋼鐵、深層陰影 |
| 03 | `SLATE_BLUE` | `#31415c` | 基地鋼構、牆壁、剛石底色 |
| 04 | `STEEL_GRAY` | `#62738c` | 金屬亮面、UI 邊框、岩石 |
| 05 | `SILVER_MIST` | `#aebbc9` | 淺金屬、次要文字、格線 |
| 06 | `PURE_WHITE` | `#f0f4f8` | 主要文字、高光 |
| 07 | `EARTH_DARK` | `#3b251e` | 硬土、深層泥土 |
| 08 | `EARTH_MID` | `#6b4432` | 軟土、普通泥土 |
| 09 | `EARTH_LIGHT` | `#a67451` | 已挖掘空間地面、泥土亮面 |
| 10 | `ROCK_DARK` | `#4a424d` | 岩石（不可建造） |
| 11 | `GOLD_BRIGHT` | `#f2c14e` | 寶箱、資金、電力高亮 |
| 12 | `AMBER_ORANGE` | `#d96b27` | 建造中、警告、能源 |
| 13 | `CRIMSON_RED` | `#c9363d` | 英雄紅、敵襲、危險 |
| 14 | `EMERALD_GREEN` | `#3ea85b` | 可建造、供電正常、糧食、HP |
| 15 | `CYBER_CYAN` | `#38b6d9` | 選取格、研發、玩家單位 |
| 16 | `ROYAL_PURPLE` | `#7c4dff` | 特殊裝置、電梯、中Boss |
