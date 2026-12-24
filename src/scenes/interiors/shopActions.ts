// 店裡共用的互動：打開面板、店員說一段話、付錢把體力補滿
import { MAX_ENERGY, useGame } from '../../store/game'
import { useUi } from '../../store/ui'
import { sfx } from '../../systems/audio'

export const open = (m: Parameters<ReturnType<typeof useUi.getState>['setModal']>[0]) => () => useUi.getState().setModal(m)
export const say = (title: string, text: string) => useUi.getState().setModal({ kind: 'message', title, text })
export function healFull(price: number, title: string, done: string, full: string) {
  return () => {
    const g = useGame.getState()
    if (g.energy >= MAX_ENERGY) return say(title, full)
    if (!g.spend(price)) return say(title, `需要 ${price} 小魚乾，錢好像不太夠……`)
    g.restoreEnergy(MAX_ENERGY)
    sfx('pay')
    sfx('sparkle')
    say(title, done)
  }
}
