import { useWorld } from './store/world'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { useGame } from './store/game'
import { useUi } from './store/ui'
import { input } from './systems/input'
import { playerPos } from './scenes/common/Player'

// 開發模式下的除錯入口（主控台可用 __cat 操作狀態）
if (import.meta.env.DEV) Object.assign(window, { __cat: { useGame, useUi, useWorld, input, playerPos } })

const root = createRoot(document.getElementById('root')!)
const devQ = new URLSearchParams(location.search)
if (import.meta.env.DEV && devQ.has('catlab')) {
  // 開發用的貓咪造型展示頁
  import('./dev/CatLab').then(({ CatLab }) => root.render(<CatLab />))
} else if (import.meta.env.DEV && devQ.has('streetlab')) {
  import('./dev/StreetLab').then(({StreetLab})=>root.render(<StreetLab/>))
} else if (import.meta.env.DEV && devQ.has('droplab')) {
  // 開發用的掉落物展示頁
  import('./dev/DropLab').then(({ DropLab }) => root.render(<DropLab />))
} else if (import.meta.env.DEV && devQ.has('furnlab')) {
  // 開發用的家具與穿戴展示頁
  import('./dev/FurnLab').then(({ FurnLab }) => root.render(<FurnLab />))
} else if (import.meta.env.DEV && devQ.has('trophylab')) {
  // 開發用的賽車獎盃展示頁
  import('./dev/TrophyLab').then(({ TrophyLab }) => root.render(<TrophyLab />))
} else if (import.meta.env.DEV && devQ.has('buildlab')) {
  // 開發用的建築展示頁
  import('./dev/BuildLab').then(({ BuildLab }) => root.render(<BuildLab />))
} else if (import.meta.env.DEV && devQ.has('jobart')) {
  // 開發用：把各店打工的背景和零件算成圖（主控台 window.jobArt('cafe')）
  import('./dev/clay/jobArt').then(({ jobArt }) => Object.assign(window, { jobArt }))
} else if (import.meta.env.DEV && devQ.has('clay')) {
  // 開發用：把商品算成黏土圖（菜單上的圖片）
  import('./dev/clay/lab').then(({ ClayLab }) => root.render(<ClayLab />))
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// 正式版才註冊 Service Worker（開發時避免快取干擾熱更新）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}))
}
