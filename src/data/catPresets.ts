import type { CatLook } from './cat'
const L = (breed: CatLook['breed'], pattern: CatLook['pattern'], color1: string, color2: string, tuft = false): CatLook => ({
  breed,
  pattern,
  color1,
  color2,
  eye: '#3a2723',
  tuft,
})

export const CAT_PRESETS: [string, CatLook][] = [
  ['茶茶', L('mix', 'tabby', '#b47a4e', '#8a5634', true)],
  ['橘虎斑', L('mix', 'tabby', '#eda65e', '#d27f3c')],
  ['奶油', L('mix', 'solid', '#f2e7d3', '#f2e7d3')],
  ['黑灰', L('mix', 'solid', '#57504f', '#57504f')],
  ['三花', L('mix', 'calico', '#eda65e', '#5e4c45')],
  ['藍灰', L('mix', 'solid', '#9ba4b6', '#9ba4b6')],
  ['賓士', L('mix', 'tuxedo', '#3f3a3a', '#3f3a3a')],
  ['乳牛', L('mix', 'calico', '#3f3a3a', '#3f3a3a')],
  ['灰虎斑', L('mix', 'tabby', '#bdbcbd', '#7f7e83')],
  ['玳瑁', L('mix', 'tortie', '#4a3f3c', '#c9773c')],
  ['重點色長毛', L('longhair', 'pointed', '#f2e7d3', '#6b4a3a')],
  ['藍白長毛', L('longhair', 'tuxedo', '#8f98ab', '#8f98ab')],
]
