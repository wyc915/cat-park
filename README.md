# 茶茶的貓咪小鎮（MVP v0.1）

網頁版 3D 貓咪小鎮：捏一隻貓、在小鎮散步、進店互動、打工賺錢、佈置自己的家。電腦與手機皆可玩。

## 執行

```bash
npm install
npm run dev      # 開發伺服器 http://localhost:5173（同網段手機可用區網 IP 連線）
npm run build    # 型別檢查 + 正式建置到 dist/
```

## 操作

- 電腦：WASD／方向鍵移動、點地面走過去、E／空白鍵互動
- 手機：左下搖桿移動、右下按鈕互動

## 技術

Vite + React + TypeScript、React Three Fiber（Three.js）、Zustand、IndexedDB 存檔（idb-keyval）。
所有模型目前都是程式產生（`src/cat/buildCat.ts`、`src/scenes/**`），之後可換成 Blender 製作的 glTF。

## 結構

```
src/
  cat/        程式化貓模型（品種 × 花色）
  data/       品種、物品、家具、居民、建築設定
  scenes/     小鎮、咖啡廳、便利商店、家（含佈置）
  store/      遊戲存檔狀態（game）與介面狀態（ui）
  systems/    時間／日夜、輸入、居民對話
  ui/         HUD、對話框、商店、咖啡師小遊戲、佈置面板
```

開發模式下，主控台可用 `__cat.useUi.getState().setHourOverride(18)` 預覽傍晚等時段（設定選單也有）。
