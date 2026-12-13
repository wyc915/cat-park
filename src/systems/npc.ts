import { NPCS, pickLine } from '../data/npcs'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { periodOf } from './time'

export function openNpcDialog(npcId: string) {
  const npc = NPCS[npcId]
  const g = useGame.getState()
  const ui = useUi.getState()
  const first = g.talkTo(npcId)
  const text = pickLine(npc, periodOf(ui.hour), useGame.getState().friendship[npcId] ?? 0, g.profile?.name ?? '')
  ui.setModal({ kind: 'dialog', npcId, text })
  if (first) ui.showToast(`和${npc.name}聊天，好感度提升了 ♥`)
}
