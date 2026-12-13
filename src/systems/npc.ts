import { NPCS, pickLine } from '../data/npcs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { periodOf } from './time'
import { sfx } from './audio'

export function openNpcDialog(npcId: string, note?: string) {
  const npc = NPCS[npcId]
  const g = useGame.getState()
  const ui = useUi.getState()
  const met = (g.stats[`met:${npcId}`] ?? 0) > 0
  const first = g.talkTo(npcId)
  if (!met) useGame.getState().bump(`met:${npcId}`)
  const text = met ? pickLine(npc, periodOf(ui.hour), useGame.getState().friendship[npcId] ?? 0, g.profile?.name ?? '', note) : npc.hello
  ui.setModal({ kind: 'dialog', npcId, text })
  sfx('meow')
  if (first) ui.showToast(`和${npc.name}聊天，好感度提升了 ♥`)
}
