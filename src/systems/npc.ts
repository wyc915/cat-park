import { NPCS, pickLine } from '../data/npcs'
import { askText, isBirthday, openRequest } from './residents'
import { useGame } from '../store/game'
import { useUi } from '../store/ui'
import { periodOf } from './time'
import { emote } from './playerAction'
import type { NpcDef } from '../data/npcs'

export function openNpcDialog(npcId: string, note?: string) {
  const npc = NPCS[npcId]
  const g = useGame.getState()
  const ui = useUi.getState()
  const met = (g.stats[`met:${npcId}`] ?? 0) > 0 || (g.friendship[npcId] ?? 0) > 0
  const first = g.talkTo(npcId)
  if (!met) useGame.getState().bump(`met:${npcId}`)
  const name = g.profile?.name ?? ''
  let text = met ? pickLine(npc, periodOf(ui.hour), useGame.getState().friendship[npcId] ?? 0, name, note) : npc.hello
  const req = met ? openRequest(npcId) : null
  if (req && !g.stats[`asked:${req.key}`]) {
    text = askText(npc, req.item, name)
    useGame.getState().bump(`asked:${req.key}`)
  } else if (isBirthday(npcId)) {
    text = `今天是我的生日喔！${name}，謝謝你來看我～🎂`
  }
  ui.setModal({ kind: 'dialog', npcId, text })
  const f = useGame.getState().friendship[npcId] ?? 0
  const pool = f >= 60 && Math.random() < 0.5 ? ['♥'] : !met ? ['！'] : EMOTES[npc.personality]
  emote(npcId, pool[Math.floor(Math.random() * pool.length)])
  if (first) ui.showToast(`和${npc.name}聊天，好感度提升了 ♥`)
}

const EMOTES: Record<NpcDef['personality'], string[]> = {
  peppy: ['♪', '✨', '！'],
  gentle: ['♥', '🌸', '♪'],
  lazy: ['💤', '🍙', '♪'],
  smart: ['💡', '…', '！'],
  cool: ['♪', '😎', '…'],
}
const BASE: Record<NpcDef['personality'], number> = { peppy: 1.35, gentle: 1.12, smart: 0.98, cool: 0.86, lazy: 0.74 }

/** 每位居民固定的說話音高（個性 + 名字微調） */
export function voicePitch(npc: NpcDef) {
  let h = 0
  for (const c of npc.id) h = (h * 31 + c.charCodeAt(0)) % 997
  return BASE[npc.personality] * (0.92 + (h % 17) / 100)
}
