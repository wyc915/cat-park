import type { Season } from './weather'

/** 各季節的戶外配色 */
export const SEASON_LOOK: Record<Season, { grass: string; park: string; trees: string[]; bush: string; leaf: string; flowers: boolean; blossom?: string }> = {
  spring: { grass: '#acd886', park: '#98cc7a', trees: ['#7cc46a', '#92cf72', '#f4b8c8'], bush: '#8fcb72', leaf: '#f7c6d4', flowers: true, blossom: '#f4b8c8' },
  summer: { grass: '#9fd07a', park: '#88c46a', trees: ['#5faf58', '#6fbb5e', '#86c46a'], bush: '#74b862', leaf: '#7cc46a', flowers: true },
  autumn: { grass: '#c8cd86', park: '#b8c27a', trees: ['#e8a04a', '#d9663f', '#e8c24a'], bush: '#c9a85a', leaf: '#e8903f', flowers: false },
  winter: { grass: '#dfe9e4', park: '#d3e2da', trees: ['#8fb5a0', '#a3c2b0', '#c9dcd2'], bush: '#a9c4b4', leaf: '#cfe0d6', flowers: false },
}
