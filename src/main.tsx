import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { useGame } from './store/game'
import { useUi } from './store/ui'
import { input } from './systems/input'

// 開發模式下的除錯入口（主控台可用 __cat 操作狀態）
if (import.meta.env.DEV) Object.assign(window, { __cat: { useGame, useUi, input } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
