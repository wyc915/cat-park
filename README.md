# 茶茶的貓咪小鎮

網頁版 3D 貓咪小鎮：捏一隻貓、在小鎮散步、進店互動、打工賺錢、佈置自己的家。電腦與手機皆可玩。

## 執行

```bash
npm install      # 需要 Node.js 20.19 以上
npm run dev      # 開發伺服器 http://localhost:5173（同網段手機可用區網 IP 連線）
npm run build    # 型別檢查 + 正式建置到 dist/
npm test         # 遊戲邏輯測試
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
  cat/        程式化貓模型（品種 × 花色）與配件
  data/       品種、物品、家具、居民、建築、打工、賽道等設定
  scenes/     common 小鎮共用、interiors 店家、home 家（含佈置）、raceway 賽車島與比賽
  store/      遊戲存檔狀態（game）與介面狀態（ui）
  systems/    時間／日夜、天氣、輸入、音樂、打工、賽車等邏輯（含測試）
  ui/         HUD、對話框、商店、打工、佈置面板
  dev/        開發用的美術工具，不會進正式版
```

開發模式下，主控台可用 `__cat.useUi.getState().setHourOverride(18)` 預覽傍晚等時段（設定選單也有）。

## 打工

十間店都是同一種櫃檯玩法：照客人泡泡裡的樣子做，做對會自動送出，每班 10 位客人。

- 共用的流程與畫面外框在 `src/ui/JobStage.tsx`；冰淇淋店是 `IceCreamJob.tsx`，其他九家共用 `CounterJob.tsx`
- 九家店的材料、價格與規則在 `src/data/counterJobs.ts`，邏輯在 `src/systems/counterJob.ts`，圖片在 `public/jobs/`

## 星空圖

晚上到星空天文台看望遠鏡，每天會隨機看到一張十二貓星座的星空圖：同一天怎麼看都是同一張，隔天才會換，看過的收在背包的「🌌 星空圖」分頁。

- 星座資料在 `src/data/zodiac.ts`，抽選邏輯在 `src/systems/stargaze.ts`，畫面在 `src/ui/StarChart.tsx`
- 剪紙繪本風的底圖在 `src/dev/zodiac/paper.ts`（零件在 `flat.ts`）；開發時開 `?clay`，在主控台用 `await zodiacPaper('leo')` 重新輸出，存成 `public/zodiac/leo.webp`
- 星星座標與連線取自 [d3-celestial](https://github.com/ofrohn/d3-celestial)（BSD-3-Clause），見 `public/licenses/constellations.txt`

## 賽車島

小鎮北邊大道最西邊（照相館旁）的貓耳拱門通往賽車島，在報名櫃台選「居民大賽」（8 台、3 圈）或「單圈計時」，再選賽道（「鈴喵海岸賽道」、「蒙地貓羅賽道」或「斯帕喵森林賽道」），就會進到獨立的比賽空間：只有賽道、看台和沙灘，四周是海。居民大賽跑完回到賽車島的頒獎台頒獎。

- 居民大賽每條賽道、每種難度第一次拿第 1 名各送一個獎，共 12 個：簡單是獎牌（放進背包，可以戴在脖子上），普通、困難、專家是三座同造型、顏色由淺到深的獎盃（送到家裡的收納）；選賽道的畫面看得到收集進度。資料在 `src/data/trophies.ts`，造型在 `src/scenes/common/trophyParts.ts`
- 賽車島上有等候廣場（報名櫃台、頒獎台）、小樂園和沙灘；長椅、躺椅、海釣、搖樹、抓蟲和小鎮一樣能玩
- 最佳單圈和影子車每條賽道各存一份；新增賽道時在 `src/data/tracks.ts` 加一筆，報名選單會自動多一張卡片
- 等候廣場西邊有小樂園：搭摩天輪（🐟20，轉一圈約 40 秒、鏡頭跟著升高，晚上輪框會亮燈）、旋轉木馬（🐟10，貓、魚、甜甜圈坐騎，轉三圈，走動就下來）、樂園點心車（彩虹棉花糖、爆米花、可樂）、套圈圈（🐟15 三個圈，套中小家具或點心，沒中有棒棒糖參加獎）、冠軍賽車拍照板（臉從洞裡探出來，直接進拍照模式）；等候區西門有花圃步道走過來，晚上燈串會亮
- 小鎮與賽車島左下角有小地圖（🗺️ 或 M 鍵開關），顯示建築、道路、設施和自己的位置；比賽時右上角另有賽道小地圖，顯示每台車的位置
- 電腦：油門自動，A／D 或 ←／→ 轉彎，S／↓／空白鍵煞車，邊轉彎邊煞車會甩尾
- 手機：左下搖桿轉彎、右下煞車鈕
- 賽道形狀改編自 [TUMFTM racetrack-database](https://github.com/TUMFTM/racetrack-database)（LGPL-3.0），出處、修改內容與改編後的控制點見 `public/licenses/race-track.txt`
- 蒙地貓羅賽道改編自 F1 摩納哥賽道：爬坡到賭場、髮夾彎、沿海隧道、泳池彎，四周是港灣小鎮與遊艇；形狀改編自 [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits)（MIT），出處與控制點見 `public/licenses/monaco-track.txt`
- 邏輯在 `src/systems/`（`raceTrack` 賽道、`kart` 手感、`lapTimer` 計圈、`raceField` 居民對手、`raceGhost` 影子車、`raceway` 流程），畫面在 `src/scenes/raceway/`（`RacewayScene` 賽車島、`CircuitScene` 比賽空間）；`npm test` 會跑這些邏輯的測試
