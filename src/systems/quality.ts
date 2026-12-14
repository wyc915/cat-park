import { useGame } from '../store/game'

export type QualitySetting = 'auto' | 'high' | 'mid' | 'low'
export type QualityTier = 'high' | 'mid' | 'low'

export interface QualityProfile {
  tier: QualityTier
  dpr: [number, number]
  shadows: boolean
  shadowMap: number
  catShadows: boolean // 貓咪本身投影（關掉時改用地上的圓形陰影）
  snow: number
}

const PROFILES: Record<QualityTier, QualityProfile> = {
  high: { tier: 'high', dpr: [1, 2], shadows: true, shadowMap: 2048, catShadows: true, snow: 900 },
  mid: { tier: 'mid', dpr: [1, 1.5], shadows: true, shadowMap: 1024, catShadows: false, snow: 500 },
  low: { tier: 'low', dpr: [0.75, 1], shadows: false, shadowMap: 512, catShadows: false, snow: 250 },
}

/** 自動判斷：手機或記憶體小的裝置用中畫質，很舊的裝置用低畫質 */
export function autoTier(): QualityTier {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const coarse = matchMedia('(pointer: coarse)').matches
  const cores = nav.hardwareConcurrency ?? 4
  const mem = nav.deviceMemory ?? 8
  if (cores <= 2 || mem <= 2) return 'low'
  if (coarse || cores <= 4 || mem <= 4) return 'mid'
  return 'high'
}

export function resolveQuality(q: QualitySetting | undefined): QualityProfile {
  return PROFILES[!q || q === 'auto' ? autoTier() : q]
}

export function useQuality() {
  const q = useGame((s) => s.settings.quality)
  return resolveQuality(q)
}

export const QUALITY_LABEL: Record<QualitySetting, string> = { auto: '自動', high: '高', mid: '中', low: '省電' }
