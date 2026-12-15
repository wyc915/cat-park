import type { Season } from './weather'

/** 各季節的戶外配色 */
export const SEASON_LOOK: Record<Season, { grass: string; park: string; trees: string[]; bush: string; leaf: string; flowers: boolean; blossom?: string }> = {
  spring: { grass: '#a6d97c', park: '#a9d45a', trees: ['#a8da3c', '#b8e546', '#f29bb6'], bush: '#93cc3e', leaf: '#f7c6d4', flowers: true, blossom: '#f4b8c8' },
  summer: { grass: '#bfdd92', park: '#a9d45a', trees: ['#a6d938', '#b3e03c', '#c0e84e'], bush: '#90ca3b', leaf: '#7cc46a', flowers: true },
  autumn: { grass: '#c9cf7c', park: '#b8c26c', trees: ['#ee9a36', '#e05a34', '#f0c23a'], bush: '#cfa246', leaf: '#e8903f', flowers: false },
  winter: { grass: '#dcebe3', park: '#cfe3d8', trees: ['#a9c84d', '#bcd960', '#e8f1ee'], bush: '#a0be48', leaf: '#cfe0d6', flowers: false },
}
