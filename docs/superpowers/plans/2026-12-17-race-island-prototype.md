# 賽車島原型（第一階段）實作計畫

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 從照相館旁的北邊大道走進入口拱門 → 進入獨立的賽車島場景 → 在報名櫃台開卡丁車跑「單圈計時」，紀錄最佳單圈。

**Architecture:** 純邏輯（賽道樣條、最近點、交叉橋高度、計圈）放在 `src/systems/raceTrack.ts`、`src/systems/lapTimer.ts`，用 vitest 測。場景 `raceway` 跟其他室內場景一樣 lazy 載入；走路用既有 `Player`，開車時換成新的 `KartDriver`（自己管鏡頭）。小鎮端只加拱門觸發區、圍籬缺口、往海上延伸的裝飾橋和遠方島影。

**Tech Stack:** Vite、React 19、TypeScript、R3F、drei、three 0.187、zustand；新增 devDependency `vitest`（只測純邏輯）。

**Spec:** `docs/superpowers/specs/2026-12-17-race-island-design.md`（賽道：`race-track-v3.json`、`race-track-v3.png`）

## Global Constraints

- 測試開遊戲一律加 `?mute`；不改存檔裡的音量；不操作正式站；測完關分頁。
- 不經使用者同意不 commit、不 push（push master 會自動上線）；`docs/art-review/` 永不提交。
- 粉彩霧面黏土風：材質用 `clay()` / `tm()`；3D 招牌只用圖示、不放文字。
- 戶外場景用 `<SceneLighting far />`（NeutralToneMapping）。
- 程式註解、介面文字用繁體中文。
- 遊戲內不出現「鈴鹿」字樣或標誌。
- 路寬 5（`halfWidth = 2.5`）、護欄在中線兩側 3.4、交叉橋路面高 2.4。
- 一圈長度目標 ≈ 485 單位；卡丁車極速 15、加速 9、煞車 18、出界（草地）速度上限 7。

## 與設計文件不同的原型簡化（我的決定，第二階段再補）

- 小鎮的跨海棧橋只當裝飾，不能走；入口拱門放在北邊大道盡頭（x ≈ -27.6），一走進去就換場景。這樣不用改小鎮的可走範圍和碰撞。
- 報名櫃台移到橋頭旁（不在西南空地），原型只開放賽道外側的小廣場走路，避免走路時穿過賽道和交叉橋。
- 甩尾先不做；電腦用 ↓／S 煞車（空白鍵已經是「互動」）。

## Review Focus

1. **交叉橋判錯層**：卡丁車開在橋上時，最近點搜尋不能跳到橋下那段（反之亦然）→ 只在上一幀索引附近搜尋。測試：`nearestIndex` 在交叉點給橋上的 hint 時回傳橋上的索引。
2. **倒車壓線不算圈**：往回開越過起跑線、或抄近路跳過檢查點，都不能算一圈。測試：`lapTimer` 的倒退與跳點案例。
3. **開車時按空白鍵 / E**：既有鍵盤會觸發互動（`triggerInteract`），開車中要忽略，避免又打開櫃台。
4. **離開場景時狀態殘留**：在單圈計時中按返回、或從橋頭回小鎮，`useRace` 要重置，下次進來不能還在開車或沿用舊計時。
5. **手機版面**：開車時的煞車鈕、HUD、離開鈕在直向 375×812 與橫向 812×375 都不能壓到搖桿、鏡頭線條或彼此。

---

### Task 1: 賽道幾何（純邏輯＋測試）

**Files:**
- Modify: `package.json`（devDependency `vitest`、script `"test": "vitest run"`）
- Create: `src/data/raceway.ts`
- Create: `src/systems/raceTrack.ts`
- Test: `src/systems/raceTrack.test.ts`

**Interfaces:**
- Produces（`src/data/raceway.ts`）：
  - `RACE_CTRL: [number, number][]`：控制點（x, z），以島中心為原點。
  - `RACE_ISLAND = { hx: 92, hz: 50 }`：島半寬、半深（圓角矩形）。
  - `RACE_ARRIVE: [number, number, number] = [88, 17, -Math.PI / 2]`
  - `RACE_EXIT = { x: 91.5, z: 17, w: 1, d: 3 }`
  - `RACE_KIOSK = { x: 85, z: 10 }`
  - `RACE_WALK = { minX: 82, maxX: 92, minZ: 2, maxZ: 26 }`（原型只開放賽道外側的小廣場走路）
  - `TOWN_ARCH = { x: -27.6, z: -10 }`、`TOWN_RETURN: [number, number, number] = [-25.8, -10, Math.PI / 2]`
- Produces（`src/systems/raceTrack.ts`）：
  - `interface TrackSample { x: number; z: number; y: number; s: number; tx: number; tz: number }`（`tx, tz` 為單位切線）
  - `interface Track { pts: TrackSample[]; length: number; halfWidth: number; crossing: { x: number; z: number; sUnder: number; sOver: number } }`
  - `buildTrack(ctrl: [number, number][], opt?: { step?: number; halfWidth?: number; bridgeH?: number; plateau?: number; ramp?: number }): Track`（預設 step 0.5、halfWidth 2.5、bridgeH 2.4、plateau 6、ramp 22）
  - `nearestIndex(t: Track, x: number, z: number, hint: number, window?: number): number`（預設 window 60；`hint < 0` 時全域搜尋）
  - `lateral(t: Track, i: number, x: number, z: number): number`（帶正負號的橫向距離，右側為正）
  - `TRACK: Track`（用 `RACE_CTRL` 建好的單例）

- [ ] **Step 1：產生控制點。** 從 `docs/superpowers/specs/race-track-v3.json` 每 5 點取 1 點，平移到中心（bbox 中心 = (-44.68, 12.655)），四捨五入到 0.5，寫成 `RACE_CTRL`（約 78 點，index 0 為起點附近）。在 S 彎、湯匙彎、髮夾彎確認轉折還在（每段至少 3 個控制點）。用一行 `python -c` 產生即可，不進版控腳本。
- [ ] **Step 2：安裝 vitest，寫失敗的測試。**

```ts
import { describe, expect, it } from 'vitest'
import { TRACK, buildTrack, nearestIndex, lateral } from './raceTrack'
import { RACE_CTRL } from '../data/raceway'

describe('raceTrack', () => {
  it('一圈長度約 485', () => {
    expect(TRACK.length).toBeGreaterThan(440)
    expect(TRACK.length).toBeLessThan(530)
  })
  it('恰好一個交叉點，橋上那次在後半圈', () => {
    const c = TRACK.crossing
    expect(c.sOver).toBeGreaterThan(TRACK.length / 2)
    expect(c.sUnder).toBeLessThan(TRACK.length / 2)
  })
  it('交叉點：橋上高 2.4、橋下高 0', () => {
    const iU = nearestIndex(TRACK, TRACK.crossing.x, TRACK.crossing.z, Math.round(TRACK.crossing.sUnder / 0.5))
    const iO = nearestIndex(TRACK, TRACK.crossing.x, TRACK.crossing.z, Math.round(TRACK.crossing.sOver / 0.5))
    expect(TRACK.pts[iU].y).toBe(0)
    expect(TRACK.pts[iO].y).toBeCloseTo(2.4)
  })
  it('hint 在橋上時不會跳到橋下', () => {
    const hint = Math.round(TRACK.crossing.sOver / 0.5)
    const i = nearestIndex(TRACK, TRACK.crossing.x, TRACK.crossing.z, hint)
    expect(Math.abs(TRACK.pts[i].s - TRACK.crossing.sOver)).toBeLessThan(3)
  })
  it('不同路段中線至少相距 7（交叉點附近除外）', () => {
    const P = TRACK.pts.filter((_, k) => k % 4 === 0)
    const far = (p: { x: number; z: number }) => Math.hypot(p.x - TRACK.crossing.x, p.z - TRACK.crossing.z) > 8
    let min = Infinity
    for (const a of P) for (const b of P) {
      const ds = Math.abs(a.s - b.s)
      if (Math.min(ds, TRACK.length - ds) > 30 && far(a) && far(b)) min = Math.min(min, Math.hypot(a.x - b.x, a.z - b.z))
    }
    expect(min).toBeGreaterThanOrEqual(7)
  })
  it('lateral 右側為正', () => {
    const p = TRACK.pts[100]
    expect(lateral(TRACK, 100, p.x - p.tz * 2, p.z + p.tx * 2)).toBeCloseTo(2)
  })
  it('起點在 index 0 附近、路面高度為 0', () => expect(TRACK.pts[0].y).toBe(0))
  it('buildTrack 可重建', () => expect(buildTrack(RACE_CTRL).length).toBeCloseTo(TRACK.length))
})
```

  （`lateral` 的方向：以 `x` 往東、`z` 往南（畫面往下）為準，右側 = `(-tz, tx)`；若實作發現方向相反，改測試前先確認 KartDriver 會用到的那一邊。）
- [ ] **Step 3：** 執行 `npm test`，預期 FAIL（找不到模組）。
- [ ] **Step 4：實作。** 封閉 Catmull-Rom（centripetal）→ 以 `step` 等弧長重取樣；交叉點用線段兩兩相交找（只能有 1 個）；`y`：`s` 落在 `sOver ± plateau/2` 為 `bridgeH`，兩側 `ramp` 內用 smoothstep 斜坡，其餘 0。`nearestIndex` 在 `hint ± window` 內（環狀）找最近點。
- [ ] **Step 5：** `npm test` 全過、`npm run typecheck` 無錯。

### Task 2: 計圈（純邏輯＋測試）

**Files:**
- Create: `src/systems/lapTimer.ts`
- Test: `src/systems/lapTimer.test.ts`

**Interfaces:**
- Produces：
  - `interface LapState { length: number; next: number; t0: number | null; lastS: number; laps: number[] }`（`next` 為下一個要過的檢查點序號 0..3，3 = 終點線）
  - `createLap(length: number): LapState`
  - `startLap(st: LapState, s: number, now: number): void`（GO 的那一刻）
  - `updateLap(st: LapState, s: number, now: number): number | null`（完成一圈時回傳該圈毫秒數，否則 null）
- 檢查點在 `length × 0.25 / 0.5 / 0.75`；終點線在 `s = 0`。往前越過檢查點才算；從 `s > 0.9L` 跳到 `s < 0.1L`（往前過線）且三個檢查點都過了才完成一圈，然後從頭再算。往後越線（`< 0.1L` → `> 0.9L`）把 `next` 歸零。

- [ ] **Step 1：失敗的測試。**
  - `跑完一圈回傳圈時`：s 以 1 為步長從 5 走到 L 再到 5，`now` 每步 +80 → 回傳一次，值 ≈ 步數 × 80。
  - `兩圈回傳兩次、laps 長度 2`。
  - `跳過 0.5 檢查點（s 直接從 0.4L 跳到 0.6L）不算圈`。
  - `倒車越過起跑線不算圈`：從 5 往回走到 L-5，再往前走一整圈 → 只在真正跑完那圈時回傳。
  - `startLap 前不計時`：未 start 時 `updateLap` 永遠回傳 null。
- [ ] **Step 2：** `npm test` → FAIL。
- [ ] **Step 3：** 實作上述規則。
- [ ] **Step 4：** `npm test` 全過。

### Task 3: 小鎮入口與場景切換

**Files:**
- Modify: `src/data/npcs.ts`（`SceneKey` 加 `'raceway'`）
- Modify: `src/App.tsx`（`SCENES` 加 lazy 的 `RacewayScene`）
- Create: `src/scenes/raceway/RacewayScene.tsx`（先放最小版：`SceneLighting far`、海、平地、`Player`）
- Modify: `src/scenes/common/Island.tsx`（西側圍籬在 `z ∈ [-11.8, -8.2]` 斷開；`RoadEnds` 跳過西邊 z = -10 那組路障；新增 `RaceGate`：貓耳拱門＋方格旗，與往西延伸到 x ≈ -70 的木棧橋與橋墩；新增 `RaceIslandFar`：x ≈ -100、z ≈ -10 的低面數島影＋小摩天輪）
- Modify: `src/scenes/WorldScene.tsx`（`triggers` 加 `{ id: 'raceway', ...TOWN_ARCH, w: 0.8, d: 2.6, onEnter: () => goTo('raceway', RACE_ARRIVE) }`）

**Interfaces:**
- Consumes：Task 1 的 `RACE_ARRIVE`、`TOWN_ARCH`、`TOWN_RETURN`、`RACE_EXIT`、`RACE_WALK`。
- Produces：`RacewayScene`（`export function RacewayScene(): JSX.Element`）；從賽車島回小鎮 = `goTo('world', TOWN_RETURN)`。

- [ ] **Step 1：** 依上面改動。拱門、棧橋、島影放進 `IslandProps`（會被 Merged 合併）。
- [ ] **Step 2：** `npm run typecheck` 無錯。
- [ ] **Step 3：驗證（headless，`?mute`）。**
  - `at(-24, -10)` 截圖：看得到拱門、棧橋往海上延伸、遠方島影；北邊大道盡頭沒有路障，圍籬有缺口。
  - 走進拱門（`input.target = { x: -27.9, z: -10 }`）→ 等淡出結束 → `useUi.getState().scene === 'raceway'`。
  - 在賽車島走到 `RACE_EXIT` → 回到小鎮、位置 ≈ `TOWN_RETURN`，而且不會立刻又被送回賽車島。

### Task 4: 賽車島場景外觀

**Files:**
- Modify: `src/scenes/raceway/RacewayScene.tsx`
- Create: `src/scenes/raceway/TrackMesh.tsx`

**Interfaces:**
- Consumes：`TRACK`、`RACE_ISLAND`、`RACE_KIOSK`、`RACE_EXIT`、`RACE_WALK`。
- Produces：`TrackMesh`（無 props，畫出賽道）。

- [ ] **Step 1：** 島：圓角矩形草地＋沙灘＋海（沿用小鎮的海材質寫法）。
- [ ] **Step 2：** `TrackMesh`：用 `TRACK.pts` 做帶狀路面（含 y），紅白路緣、白色中線虛線、起跑方格線在 s ≈ 0；甜甜圈輪胎牆用 InstancedMesh 每 2 單位一個、放在橫向 ±3.4、粉彩色輪替；交叉橋：橋上路段兩側加矮牆，橋下兩側（離橋下路中線 > 3.6）放橋墩。
- [ ] **Step 3：** 看台（主直線外側、面向賽道）、報名櫃台（在 `RACE_KIOSK`，圖示招牌 🏁）、摩天輪（約 (17, 34)）、橋頭與往小鎮的棧橋（在 `RACE_EXIT` 外側）。
- [ ] **Step 4：** `Player` 的 `bounds = RACE_WALK`；`triggers` 加 `RACE_EXIT` → `goTo('world', TOWN_RETURN)`；`interactables` 加櫃台（label「🏁 單圈計時」，Task 5 接上動作）。
- [ ] **Step 5：驗證：** `typecheck` 無錯；headless 截 4 張：到達點、俯瞰全島（暫時拉高鏡頭）、交叉橋近景、看台與櫃台。無 console error。

### Task 5: 卡丁車與駕駛

**Files:**
- Create: `src/systems/raceway.ts`
- Create: `src/scenes/raceway/Kart.tsx`
- Create: `src/scenes/raceway/KartDriver.tsx`
- Modify: `src/scenes/raceway/RacewayScene.tsx`
- Modify: `src/store/ui.ts`（`triggerInteract`：`useRace.getState().driving` 時直接 return）

**Interfaces:**
- Consumes：`TRACK`、`nearestIndex`、`lateral`（Task 1）；`createLap`、`startLap`、`updateLap`（Task 2）；`input`、`moveVector`（`src/systems/input.ts`）。
- Produces（`src/systems/raceway.ts`）：
  - `useRace = create<{ driving: boolean; countdown: number; lapStart: number | null; current: number; last: number | null; best: number | null; brake: boolean }>()`
  - `startTrial(): void`（driving = true、倒數 3 秒）
  - `stopTrial(): void`（重置，`useUi.setState({ spawn: [RACE_KIOSK.x, RACE_KIOSK.z + 2, 0] })`）
  - `kart = { s: 0, i: 0, x: 0, z: 0, yaw: 0, speed: 0 }`（可變物件，給 HUD／小地圖讀）
  - 最佳單圈存在 `useGame` 的 `stats.raceBest`（百分之一秒，跟 `trackBest` 一樣）
- `Kart`：`({ color }: { color: string }) => JSX.Element`，麻糬卡丁車外型＋玩家貓（用既有 CatModel、戴安全帽可先省略）。

- [ ] **Step 1：** `Kart` 外型：圓胖車身、四顆圓輪、開放座艙、車頭號碼牌（圖示，不放字）；玩家車粉色。
- [ ] **Step 2：** `KartDriver` 每幀：自動油門（`input.keys` 有 ↓/S 或 `useRace.brake` → 煞車／低速時倒車）；轉向 = `moveVector().x`，轉向速率隨速度降低；`i = nearestIndex(TRACK, x, z, i)`；`|lateral| > 2.5` → 速度上限 7；`|lateral| > 3.4` → 推回 3.4、速度 × 0.6；`y = TRACK.pts[i].y`，車身俯仰跟著斜坡；倒數結束前不能動。
- [ ] **Step 3：** 鏡頭：在車後 7、高 4，看向車前 6，平滑跟隨；不受 zoom 條影響。
- [ ] **Step 4：** 場景：`driving` 時不渲染 `Player`、改渲染 `KartDriver`；放在起點 s ≈ 6、面向切線。櫃台互動 → `startTrial()`。卸載場景時 `stopTrial()`。
- [ ] **Step 5：驗證（headless）：**
  - 進場、走到櫃台、互動 → `driving === true`，3 秒後車能前進。
  - DEV 下 `window.__race = { useRace, kart }`；以腳本每幀把 `input.joy.x` 設成朝下一個取樣點的轉向，跑完一圈 → `useRace.getState().last` 有值、`stats.raceBest` 寫入。
  - 開車中按空白鍵不會打開櫃台。
  - 交叉橋：開在橋上時 `kart` 的 y ≈ 2.4，橋下 y = 0；截圖確認車沒穿過橋面。

### Task 6: 單圈計時 HUD 與手機操作

**Files:**
- Create: `src/ui/RaceHud.tsx`
- Modify: `src/App.tsx`（`scene === 'raceway'` 時渲染 `<RaceHud />`）
- Modify: `src/ui/Hud.tsx`（開車時隱藏一般的互動提示；搖桿照常顯示）
- Modify: `src/styles.css`

**Interfaces:**
- Consumes：`useRace`、`kart`、`stopTrial`、`TRACK`。
- Produces：`RaceHud`（無 props）。

- [ ] **Step 1：** 倒數 3、2、1、GO 大字；右上卡片：本圈時間、上一圈、最佳（及與最佳的差，綠快紅慢）；「離開」按鈕 → `stopTrial()`。
- [ ] **Step 2：** 左上小地圖：SVG 畫 `TRACK.pts` 每 8 點一個的折線＋玩家點。
- [ ] **Step 3：** 觸控時右下「煞車」圓鈕（按住 = `useRace.brake = true`）；電腦顯示一次提示「←→ 轉向、↓ 煞車」。
- [ ] **Step 4：驗證：** headless 截圖：電腦 1280×720；手機直向 375×812、橫向 812×375（touch 模式）。檢查小地圖、計時卡、離開鈕、煞車鈕、搖桿、鏡頭線條互不重疊；破紀錄時最佳時間更新。

### Task 7: 整體驗收

- [ ] `npm test`、`npm run build` 全過。
- [ ] 完整流程截圖給使用者：小鎮拱門 → 賽車島 → 開一圈 → 破紀錄 → 離開 → 走回小鎮。
- [ ] 確認沒有 console error；關掉測試分頁。
- [ ] **不 commit**，等使用者看過截圖再問要不要提交與上線。
