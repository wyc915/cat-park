# 賽道獨立成比賽空間 實作計畫

> 執行方式：本 session 直接實作（使用者說「開始做」）。依專案規則，commit／push 前先問使用者，所以各 task 不個別 commit。

**Goal：** 把海風賽道從賽車島移到新的 `circuit` 場景；報名時加一頁選賽道；比完回島上頒獎；賽車島縮小，樂園搬到廣場旁邊。

**Spec：** docs/superpowers/specs/2026-12-21-race-circuit-split-design.md

**Tech：** React 19 + R3F + zustand + vitest。檢查指令：
- `npx tsc --noEmit`
- `npx vitest run`
- `npx vite build --outDir <scratchpad>/dist --emptyOutDir`（cwd 要在 F:\Claude_3DPark）

## Global Constraints
- 粉彩霧面黏土風，招牌只放圖示。
- 測試一律加 `?mute`。
- 舊存檔的 `stats.raceBest`、影子車、`raceWins`、地上的東西不能遺失。
- 不 commit／push，除非使用者同意。

## Review Focus
1. 從 circuit 回島：RacewayScene 卸載時不可以把剛開始的比賽 reset 掉；circuit 卸載時也不可以清掉頒獎結果。
2. 「再比一場」是在島上按的，要用同一條賽道再進 circuit。
3. 單圈計時的紀錄要讀寫目前賽道的那一份；HUD 的「最佳」也一樣。
4. 島縮小後，舊存檔落在海裡的掉落物要移到廣場上。
5. 島上的搖樹 id 跟著植物重新產生，不可以撞到其他 id。

---

### Task 1：賽道清單與每條賽道的紀錄
- 新增 `src/data/tracks.ts`：
  - `TrackDef { id, name, ctrl, laps, credit? }`
  - `TRACKS`：目前只有 seabreeze／海風賽道，`ctrl = RACE_CTRL`
  - `trackDef(id)`
- `src/systems/raceTrack.ts`：
  - `trackOf(id)` 依 id 建好幾何資料並快取。
  - `export let TRACK`（live binding）配上 `setTrack(id)`，預設是 seabreeze。
- 記錄：
  - `stats.raceBests?: Record<string, number>`
  - 新增 `bestOf(stats, id)`：讀 `raceBests[id]`；id 是 seabreeze 時退回舊的 `raceBest`。
  - 寫入時寫進 `raceBests`。
- `raceGhost.ts`：`loadGhost(id, best)`、`saveGhost(id, best, path)`。key 是 `cat-town-race-ghost:<id>`，seabreeze 也讀舊的 key。
- 測試 `src/data/tracks.test.ts`：
  - 每條賽道都建得起來，而且剛好有一個交叉點。
  - `bestOf({raceBest:1234}, 'seabreeze') === 1234`
  - `bestOf({raceBests:{seabreeze:999}, raceBest:1234}, 'seabreeze') === 999`

### Task 2：比賽流程進出 circuit
- `SceneKey` 加上 `'circuit'`。App 以 lazy 方式載入 `CircuitScene`。RaceHud 在 raceway 和 circuit 都顯示。
- `raceway.ts`：
  - 狀態多一個 `track: string`。
  - `startTrial(id)`／`startRace(id)` 先 `setTrack`、準備好車子，再 `goTo('circuit', …)`。
  - 衝線後 ending 結束 → `goTo('raceway', 頒獎台前)`，並設好 `result`。
  - `leaveRace` → 在 circuit 時 `goTo('raceway', 櫃台前)`；在島上（頒獎畫面）時直接 spawn 到櫃台前。
- 卸載時：
  - RacewayScene 不再呼叫 `resetRace`。
  - CircuitScene 卸載時，如果還在開車就 `resetRace`。
- 把在 import 時就算好的常數改成跟著賽道算：KartDriver 的 `N`、TrackMesh 的幾何、RaceHud 的 LINE／START，以及小地圖範圍改用賽道的 bbox。

### Task 3：CircuitScene
- `src/data/circuit.ts`：`circuitShoreDist(track)(x, z)`：
  - 離中線 `WALL + SAND` 以內，或者被賽道圍住（winding number ≠ 0），算陸地。
  - 輸出和 `raceShoreDist` 一樣的離岸距離：負的在岸上、正的在海裡。
  - `circuitGroundY` 同理。
- 測試：
  - 中線上的點 < 0。
  - 兩個圈內側的點 < 0。
  - bbox 外 30 單位的點 > 0。
  - 看台中心 < 0。
- 場景內容：
  - `Shore`（沙灘、海、浪花）
  - TrackMesh、起跑拱門、看台和 Crowd
  - 椰子樹：內側沙灘與外圈沙灘，避開路面
  - 浮標
  - KartDriver
  - 沒有 Player；點地面不會移動
- 頒獎台不放進來。

### Task 4：報名選單兩頁
- `RaceMenu`：
  - state `mode: null | 'race' | 'trial'`。
  - 第二頁是賽道卡片：SVG 縮圖、名字、圈數或「不限圈數」、這條賽道的最佳單圈。
  - 有返回按鈕。點卡片就 `start*(id)`。
- RaceHud 的「再比一場」改用 `startRace(useRace.track)`；「最佳」改用 `bestOf`。
- 測試：手動截圖檢查兩頁。

### Task 5：縮小賽車島
- `RACE_ISLAND` 加圓心 `cx, cz`，`raceShoreDist` 改以圓心為基準。東岸維持在 x≈96，棧橋和回小鎮的位置不變。
- 樂園整組平移到廣場西邊。WHEEL、FUN_PLAZA、CAROUSEL、CART、RINGTOSS、PHOTO_BOARD 改成「舊座標 + FUN_SHIFT」。花圃步道改成從柵欄口到樂園的短路。
- RacewayScene 移除：TrackMesh、看台、Crowd、拱門、賽道相關碰撞和走路高度（racewayWalk 的賽道部分）。
- 依新海岸重新佈置：植物、椰子樹、躺椅、石頭、海釣點、浮標。
- 小地圖：拿掉賽道和看台，範圍改成新的島。
- 存檔 migrate：`ground` 裡 `scene === 'raceway'` 而且不在新陸地上的東西，移到廣場。
- 測試：
  - 廣場、頒獎台、樂園中心、棧橋口都 `raceShoreDist < -1`。
  - migrate 把舊座標的東西移進陸地。

### Task 6：全面檢查
- tsc、vitest、build。
- 截圖檢查：
  - 選單兩頁
  - circuit 倒數與比賽中
  - 單圈計時破紀錄
  - 居民大賽跑完回島頒獎
  - 離開回到櫃台
  - 新島全景、樂園設施都還能互動（摩天輪、木馬、套圈圈、拍照板、點心車）
