import { triggerInteract } from '../store/ui'

/** 每幀讀取的輸入狀態（可變物件，不觸發 React 重繪） */
export const input = {
  keys: new Set<string>(),
  joy: { x: 0, y: 0 }, // 虛擬搖桿 -1~1
  target: null as null | { x: number; z: number }, // 點擊移動目標
  run: false, // 點擊移動時，目標夠遠就一路跑過去
}

export function moveVector() {
  let x = input.joy.x
  let z = input.joy.y
  const k = input.keys
  if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1
  if (k.has('KeyD') || k.has('ArrowRight')) x += 1
  if (k.has('KeyW') || k.has('ArrowUp')) z -= 1
  if (k.has('KeyS') || k.has('ArrowDown')) z += 1
  const len = Math.hypot(x, z)
  if (len > 1) {
    x /= len
    z /= len
  }
  return { x, z, len: Math.min(1, len) }
}

let installed = false
export function installKeyboard() {
  if (installed) return
  installed = true
  window.addEventListener('keydown', (e) => {
    const el = e.target as HTMLElement | null
    if (el?.tagName === 'INPUT') return
    // 放棄比賽的詢問和成績表：讓 Enter／空白鍵照常按按鈕
    if (el?.tagName === 'BUTTON' && el.closest('.race-quit, .race-result')) return
    input.keys.add(e.code)
    if (e.code.startsWith('Arrow') || e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') input.target = null
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault()
      triggerInteract()
    }
  })
  window.addEventListener('keyup', (e) => input.keys.delete(e.code))
  window.addEventListener('blur', () => input.keys.clear())
}
