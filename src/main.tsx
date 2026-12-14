import { useWorld } from './store/world'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { useGame } from './store/game'
import { useUi } from './store/ui'
import { input } from './systems/input'

// 開發模式下的除錯入口（主控台可用 __cat 操作狀態）
if (import.meta.env.DEV) Object.assign(window, { __cat: { useGame, useUi, useWorld, input } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// 正式版才註冊 Service Worker（開發時避免快取干擾熱更新）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}))
}
