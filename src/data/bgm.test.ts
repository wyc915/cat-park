import { describe, expect, it } from 'vitest'
import { BGMS, bgmOf } from './bgm'

const files = Object.keys(import.meta.glob('../../public/music/*.{ogg,mp3}'))

describe('常駐音樂', () => {
  it('原曲加 5 首新的；代號不重複，每首都有 ogg 和 mp3', () => {
    expect(BGMS).toHaveLength(6)
    expect(new Set(BGMS.map((b) => b.id)).size).toBe(6)
    for (const b of BGMS) for (const ext of ['ogg', 'mp3']) expect(files).toContain(`../../public/music/${b.file}.${ext}`)
  })
  it('舊存檔沒選過，或選到不存在的歌，就放原曲', () => {
    expect(bgmOf(undefined).id).toBe('town')
    expect(bgmOf('nope').id).toBe('town')
    expect(bgmOf('catmint').id).toBe('catmint')
  })
})
