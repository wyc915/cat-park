// 坐下來曬太陽：長椅、躺椅共用（小鎮與賽車島），每半小時回一次體力
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { sfx } from './audio'
import { emote } from './playerAction'
import { periodOf } from './time'

const cooldown = { t: 0 }

export function sunbathe(dayText: string, nightText: string) {
  const ui = useUi.getState()
  sfx('place')
  if (periodOf(ui.hour) === 'night') return emote('player', '🌙'), ui.showToast(nightText)
  if (Date.now() - cooldown.t < 30 * 60_000) return ui.showToast('剛剛才曬過，暖洋洋的～（移動就會站起來）')
  cooldown.t = Date.now()
  useGame.getState().restoreEnergy(8)
  useGame.getState().bump('sunbathe')
  emote('player', '☀️')
  ui.showToast(dayText)
}
