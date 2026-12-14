import type { Season } from './weather'

/** 各季節的戶外配色 */
export const SEASON_LOOK: Record<Season, { grass: string; park: string; trees: string[]; bush: string; leaf: string; flowers: boolean; blossom?: string }> = {
  spring: { grass: '#a6d97c', park: '#90cc6c', trees: ['#62b852', '#84c95a', '#f29bb6'], bush: '#72bf58', leaf: '#f7c6d4', flowers: true, blossom: '#f4b8c8' },
  summer: { grass: '#98d06c', park: '#80c45c', trees: ['#4fa848', '#5fb54e', '#7cc25a'], bush: '#5fae4c', leaf: '#7cc46a', flowers: true },
  autumn: { grass: '#c9cf7c', park: '#b8c26c', trees: ['#ee9a36', '#e05a34', '#f0c23a'], bush: '#cfa246', leaf: '#e8903f', flowers: false },
  winter: { grass: '#dcebe3', park: '#cfe3d8', trees: ['#4f9a78', '#66ad86', '#e8f1ee'], bush: '#5fa07e', leaf: '#cfe0d6', flowers: false },
}
