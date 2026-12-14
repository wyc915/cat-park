import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from './audio'
import { doorSpawn } from '../data/buildings'
import { MAILBOX, TUT_TREE } from '../data/townMap'
import { playerPos } from '../scenes/common/Player'

/** 搬來第一天：老爺帶著逛小鎮的新手引導 */
export interface TutStep {
  goal: string // HUD 上的目標
  say: string // 老爺交代這一步時說的話
  target?: [number, number] // 戶外箭頭指的位置
  done: () => boolean
}
const g = () => useGame.getState()
const ui = () => useUi.getState()

export const TUTORIAL: TutStep[] = [
  {
    goal: '打開家門口的信箱，看看歡迎信',
    say: '歡迎搬來貓咪小鎮！我是鎮長老爺。你家門口的信箱裡有封信，先去看看吧。走到信箱旁邊按互動（E 鍵或右下角按鈕）就能打開。',
    target: [MAILBOX.x, MAILBOX.z],
    done: () => g().mail.some((m) => m.title === '歡迎信' && m.read),
  },
  {
    goal: '去喵喵便利商店逛逛',
    say: '小鎮的生活需要魚乾幣。便利商店 24 小時都開，吃的、工具都買得到，也可以把東西賣給阿肥。去逛逛吧！',
    target: doorSpawn('store').slice(0, 2) as [number, number],
    done: () => ui().scene === 'store',
  },
  {
    goal: '走到樹旁邊，搖一搖樹',
    say: '小鎮裡到處是寶物。搖一搖樹會掉下樹枝或水果，敲石頭會有礦石，這些都是手作的材料喔。',
    target: TUT_TREE,
    done: () => g().gather.used.some((u) => u.startsWith('tree-')),
  },
  {
    goal: '到鎮公所找老爺報到',
    say: '做得好！最後來鎮公所找我報到吧，在運河對岸，過橋就到了。（晚上鎮公所沒開的話，走到門口就可以了）我準備了一份見面禮給你。',
    target: doorSpawn('townhall').slice(0, 2) as [number, number],
    // 晚上鎮公所沒開，走到門口也算
    done: () => ui().scene === 'townhall' || (ui().scene === 'world' && Math.hypot(playerPos.x - doorSpawn('townhall')[0], playerPos.z - doorSpawn('townhall')[1]) < 2),
  },
]

/** 每秒檢查一次：完成就進到下一步 */
export function tickTutorial() {
  const s = g().tutorial
  if (s < 0 || s >= TUTORIAL.length || !g().profile) return
  if (ui().modal || ui().fading) return
  if (!g().tutorialSeen) {
    g().setTutorial(s, true)
    return ui().setModal({ kind: 'dialog', npcId: 'laoye', text: TUTORIAL[s].say })
  }
  if (!TUTORIAL[s].done()) return
  const next = s + 1
  sfx('sparkle')
  if (next >= TUTORIAL.length) {
    g().setTutorial(-1, true)
    g().addMoney(300)
    g().addItem('rod')
    g().addItem('net')
    return ui().setModal({ kind: 'dialog', npcId: 'laoye', text: '歡迎正式成為貓咪小鎮的一員！這是見面禮：🐟300 魚乾幣、一支釣竿和一支捕蟲網。之後有空就來佈告欄看看委託吧。' })
  }
  g().setTutorial(next, false)
}
