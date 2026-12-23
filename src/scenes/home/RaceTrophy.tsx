import { LEVELS } from '../../data/raceLevels'
import type { Prize } from '../../data/trophies'
import { trophyParts } from '../common/trophyParts'

/** 居民大賽的冠軍獎盃（獎牌只在展示頁用到，附緞帶） */
export function RaceTrophy({ prize }: { prize: Prize }) {
  const kind = prize.kind === 'medal' ? 'medalShow' : LEVELS.findIndex((l) => l.id === prize.level) - 1
  return <>{trophyParts(prize.track, kind).map(([geo, mat], i) => <mesh key={i} geometry={geo} material={mat} castShadow receiveShadow />)}</>
}
