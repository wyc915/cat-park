import { QUESTS } from '../data/progress'
import { useGame } from '../store/game'

/** 有可以領的任務獎勵嗎（HUD 顯示紅點） */
export function useQuestBadge() {
  return useGame((s) => QUESTS.some((q) => s.quests[q.id] !== 'claimed' && q.check(s)))
}
