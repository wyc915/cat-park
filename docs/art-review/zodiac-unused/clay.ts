// A 組「黏土公仔」：比例自然、左右對稱的星座貓，坐在小底座上；星座連線畫在後面的夜空
import type { ZodiacId } from '../../data/zodiac'
import { bow, cat, claw, fish, flower, fluke, taper } from '../clay/zodiac'
import { Clay, heart, shade, type V3 } from '../clay/kit'

const GOLD = '#f6c860'
const both = (f: (x: 1 | -1) => void) => { f(-1); f(1) }
const cloud = (c: Clay, col = '#e9e4fb', y = -3.95) => {
  for (const [x, r, z] of [[-2.9, 0.62, 0.3], [-2, 0.86, 0.4], [-0.9, 0.98, 0.8], [0.3, 1.02, 0.9], [1.4, 0.95, 0.7], [2.3, 0.8, 0.4], [3.05, 0.55, 0.3], [-1.5, 0.8, -1.4], [0, 0.9, -1.5], [1.6, 0.8, -1.4]]) c.ball(r, col, [x, y + r * 0.25, z], { s: [1.1, 0.85, 1] })
}
const island = (c: Clay, top: string, side: string) => {
  c.lathe([[0, -1.1], [1.1, -1.05], [2.3, -0.6], [3.1, -0.1], [3.05, 0.1], [0, 0.12]], side, [0, -3.35, 0], { s: [1, 1, 0.62] })
  c.lathe([[0, 0], [2.9, 0], [3.2, 0.12], [3.12, 0.3], [2.6, 0.36], [0, 0.38]], top, [0, -3.4, 0], { s: [1, 1, 0.62] })
}
const tuft = (c: Clay, p: V3, s: number, col = '#7dbb72') => { for (const a of [-0.5, 0, 0.5]) c.ball(1, col, [p[0] + a * 0.4 * s, p[1] + (0.3 - Math.abs(a) * 0.2) * s, p[2]], { s: [0.1 * s, 0.36 * s, 0.08 * s], r: [0, 0, -a * 0.8] }) }
const collar = (d: Clay, col: string) => d.tube(Array.from({ length: 13 }, (_, i): V3 => { const t = (i / 12 - 0.5) * 2.5; return [Math.sin(t) * 0.37, -0.16 + 0.06 * Math.abs(Math.sin(t)), Math.cos(t) * 0.45] }), 0.024, col)
const bell = (d: Clay, p: V3, r = 0.06) => { d.ball(r, GOLD, p, { gloss: 0.8 }); d.box(r * 1.3, r * 0.16, r * 0.2, '#8a5a24', [p[0], p[1] - r * 0.3, p[2] + r * 0.95], { rad: 0.004 }) }
const blush = (d: Clay, col = '#f7a99c') => both((x) => d.ball(1, col, [x * 0.225, -0.012, 0.395], { s: [0.042, 0.024, 0.012], r: [0, x * 0.55, 0], wob: 0 }))
/** 一對翅膀，長在背後兩側 */
const wing = (d: Clay, x: number, s: number, cols: [string, string]) => {
  for (let i = 0; i < 6; i++) { const a = 0.95 - i * 0.3, L = (0.44 - i * 0.045) * s; d.ball(1, cols[i % 2], [x * (0.33 + Math.cos(a) * L * 0.6), 0.03 + Math.sin(a) * L * 0.75, -0.12 + i * 0.012], { s: [L * 0.56, 0.062 * s, 0.04], r: [0, 0, x * a] }) }
  d.ball(0.075 * s, cols[0], [x * 0.36, 0.02, -0.06], { s: [1, 1, 0.7] })
}
const wheat = (c: Clay, p: V3, s: number, r: number) => c.at({ p, s, r: [0, 0, r] }, (d) => {
  d.tube([[0, -1.2, 0], [0.04, -0.4, 0], [0, 0.2, 0]], 0.045, '#c9a04a')
  for (let i = 0; i < 6; i++) both((x) => d.ball(1, i % 2 ? '#f6cf6c' : '#eebc50', [x * 0.12, i * 0.17, 0.02], { s: [0.09, 0.17, 0.09], r: [0, 0, -x * 0.5], gloss: 0.3 }))
  d.ball(1, '#f6cf6c', [0, 1.08, 0], { s: [0.08, 0.18, 0.08], gloss: 0.3 })
})
/** 捲捲羊角：從頭側往外繞一圈 */
const ramHorn = (d: Clay, x: number) => {
  const pts: V3[] = Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = 2.25 - t * 6.3, R = 0.165 * (1 - t * 0.72); return [x * (0.4 + Math.cos(a) * R), 0.135 + Math.sin(a) * R, 0.12 + t * 0.13] })
  taper(d, pts, 0.068, 0.022, (t) => (Math.floor(t * 17) % 2 ? '#d99a5b' : '#eab77c'), { ridge: 0.08, n: 64 })
}

export const CLAY_CATS: Record<ZodiacId, (c: Clay) => void> = {
  ari(c) {
    island(c, '#9fd08c', '#c79a78')
    const d = cat(c, { color1: '#fbeadb', color2: '#fbeadb' }, [0, -1.2, 0], 6, 0.12)
    blush(d)
    both((x) => ramHorn(d, x))
    // 頭頂一團羊毛，背後也是
    for (const [x, y, z, r] of [[0, 0.385, 0.1, 0.1], [-0.095, 0.36, 0.12, 0.085], [0.095, 0.36, 0.12, 0.085], [0, 0.33, 0.24, 0.085], [-0.08, 0.31, 0.225, 0.07], [0.08, 0.31, 0.225, 0.07], [0, 0.37, -0.03, 0.11]]) d.ball(r, '#fffaf2', [x, y, z], { wob: 0.004 })
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; d.ball(0.095, '#fffaf2', [Math.cos(a) * 0.4, 0.0 + Math.sin(a) * 0.3, -0.1 - (i % 2) * 0.12], { wob: 0.004 }) }
    for (const [x, col] of [[-2.45, '#f6a5b6'], [2.4, '#ffd874'], [-1.7, '#ffffff']] as [number, string][]) flower(c, [x, -2.75, 1.7], 0.85, col)
    tuft(c, [1.75, -3, 1.8], 1); tuft(c, [-2.05, -3.05, 1.8], 0.8)
  },
  tau(c) {
    island(c, '#a9d489', '#b98d6c')
    const d = cat(c, { pattern: 'calico', color1: '#8d5f49', color2: '#8d5f49' }, [0, -1.2, 0], 6, -0.18, { tail: true })
    blush(d)
    // 短短的牛角，長在兩耳內側
    both((x) => taper(d, [[x * 0.1, 0.33, 0.1], [x * 0.15, 0.42, 0.1], [x * 0.14, 0.5, 0.11], [x * 0.095, 0.545, 0.12]], 0.05, 0.016, (t) => (t > 0.72 ? '#b98465' : '#fff0d2'), { gloss: 0.3, n: 30 }))
    for (let i = 0; i < 5; i++) flower(d, [(i - 2) * 0.085, 0.335 - Math.abs(i - 2) * 0.018, 0.225 - Math.abs(i - 2) * 0.015], 0.15, ['#ffd874', '#f6a5b6', '#fffaf0', '#f6a5b6', '#ffd874'][i])
    collar(d, '#e2685f'); bell(d, [0, -0.2, 0.47], 0.068)
    for (const [x, col] of [[-2.5, '#fffaf0'], [2.5, '#f6a5b6']] as [number, string][]) flower(c, [x, -2.75, 1.7], 0.85, col)
    for (const x of [-1.9, 2, -2.75]) tuft(c, [x, -3.05, 1.85], 1)
  },
  gem(c) {
    cloud(c)
    const pair: [number, string, string, string][] = [[-1, '#bcd4fa', '#5f8be0', '#8fb3f0'], [1, '#fcd0db', '#e56f91', '#f4a3b9']]
    for (const [x, fur, dark, mid] of pair) {
      // 兩條尾巴在背後合成一顆愛心
      taper(c, [[x * 1.0, -1.6, -2.2], [x * 2.0, -0.3, -2.2], [x * 1.85, 1.15, -2.2], [x * 0.85, 1.55, -2.2], [x * 0.14, 0.75, -2.2]], 0.36, 0.3, (t) => (Math.floor(t * 11) % 2 ? mid : fur), { n: 70 })
      const d = cat(c, { color1: fur, color2: fur }, [x * 1.62, -1.72, 0], 4.3, -x * 0.28, { tilt: x * 0.07 })
      blush(d); collar(d, dark); bow(d, [0, -0.17, 0.47], 0.26, dark)
      both((e) => { taper(d, [[e * 0.07, 0.35, 0.1], [e * 0.1, 0.47, 0.1], [e * 0.13, 0.53, 0.1]], 0.014, 0.012, dark, { n: 16 }); d.star(0.065, 0.05, GOLD, [e * 0.135, 0.57, 0.08], { up: true, gloss: 0.5 }) })
    }
    c.star(0.62, 0.36, GOLD, [0, -2.55, 2.3], { up: true, gloss: 0.5 })
  },
  cnc(c) {
    island(c, '#fbe3b4', '#e8bd86')
    const col = '#f27d68'
    const d = cat(c, { color1: '#fdebdc', color2: '#fdebdc' }, [0, -1.2, 0], 6, 0)
    blush(d)
    d.at({ p: [0, 0.245, 0.03], r: [0.14, 0, 0] }, (e) => {
      e.ball(1, col, [0, 0, 0], { s: [0.34, 0.165, 0.33], gloss: 0.25 })
      for (const [x, z] of [[0, 0.24], [-0.17, 0.17], [0.17, 0.17]]) e.ball(0.03, '#ffd3bf', [x, 0.115 - Math.abs(x) * 0.14, z], { s: [1, 0.6, 1] })
      both((x) => { e.cap(0.022, 0.07, col, [x * 0.1, 0.2, 0.08]); e.ball(0.045, '#fffaf0', [x * 0.1, 0.265, 0.08], { gloss: 0.5 }); e.ball(0.022, '#3a2420', [x * 0.1, 0.268, 0.115], { gloss: 0.8, wob: 0 }) })
    })
    both((x) => {
      taper(c, [[x * 1.9, -1.8, 0.3], [x * 2.7, -1.6, 0.6], [x * 2.95, -0.8, 0.8]], 0.26, 0.26, col, { n: 22, ridge: 0.06 })
      claw(c, [x * 2.95, -0.35, 0.8], 0.95, col, -x * 0.12)
      for (const k of [0, 1]) taper(c, [[x * 1.9, -2.2 - k * 0.3, 0], [x * 2.7, -2.2 - k * 0.35, 0.2], [x * (2.95 - k * 0.2), -2.95, 0.3]], 0.15, 0.08, col, { n: 18 })
    })
    c.star(0.42, 0.22, '#ffb26b', [-2.0, -2.95, 2], { up: true, r: [-0.7, 0, 0.3] })
    c.at({ p: [2.0, -2.85, 1.9], s: 0.42 }, (e) => { for (let i = -2; i <= 2; i++) e.ball(1, i % 2 ? '#ffd9e4' : '#f9b3c8', [i * 0.28, 0.15 - Math.abs(i) * 0.12, 0], { s: [0.2, 0.72, 0.3], r: [0, 0, -i * 0.35] }) })
    for (const [x, y, r] of [[-3.7, 0.8, 0.16], [3.75, 1.0, 0.2], [3.4, 1.6, 0.11]]) c.ball(r, '#cfeefc', [x, y, 0], { gloss: 0.9 })
  },
  leo(c) {
    island(c, '#f2cf86', '#cf9a63')
    const fur = '#f8cb78', mane = '#e08a4c'
    taper(c, [[1.8, -2.6, -1.8], [3.1, -2.5, -1.6], [3.95, -1.7, -1.4], [3.95, -0.7, -1.3]], 0.26, 0.22, fur, { n: 40 })
    c.at({ p: [3.95, -0.35, -1.3] }, (e) => { for (let i = 0; i < 6; i++) e.ball(0.24, i % 2 ? mane : shade(mane, 0.14), [Math.cos(i * 1.05) * 0.2, Math.sin(i * 1.05) * 0.24, 0]); e.ball(0.26, shade(mane, 0.1), [0, 0.4, 0]) })
    const d = cat(c, { color1: fur, color2: fur }, [0, -1.35, 0], 5.5, 0)
    blush(d, '#f09a6a')
    // 兩圈蓬蓬的鬃毛，耳朵露在外面
    for (const [n, R, r, z, k] of [[18, 0.47, 0.1, -0.12, 0], [18, 0.425, 0.085, 0.0, 0.17]]) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k
      d.ball(1, i % 2 ? shade(mane, k * 0.9) : shade(mane, 0.12 + k * 0.7), [Math.cos(a) * R * 1.06, 0.02 + Math.sin(a) * R * 0.96, z], { s: [r * 1.35, r, r], r: [0, 0, a], wob: 0.006 })
    }
    d.at({ p: [0, 0.365, 0.12], r: [0.05, 0, 0] }, (e) => {
      e.puck(0.115, 0.07, GOLD, [0, 0, 0], { gloss: 0.7, rad: 0.014 })
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52; e.ball(1, GOLD, [Math.cos(a) * 0.095, 0.095, Math.sin(a) * 0.095], { s: [0.026, 0.055, 0.026], gloss: 0.7 }); e.ball(0.02, '#f0728a', [Math.cos(a) * 0.095, 0.155, Math.sin(a) * 0.095], { gloss: 0.8 }) }
      e.ball(0.026, '#f0728a', [0, 0.035, 0.115], { gloss: 0.8 })
    })
  },
  vir(c) {
    cloud(c, '#f1ecfd')
    const d = cat(c, { color1: '#fffaf3', color2: '#fffaf3' }, [0, -1.2, 0], 5.9, 0)
    blush(d, '#f8b6b6')
    both((x) => wing(d, x, 1.12, ['#ffffff', '#e3dcfb']))
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.02 + (i / 8) * 0.96); flower(d, [Math.cos(a) * 0.2, 0.345 - 0.03 * Math.abs(Math.cos(a)), 0.1 + Math.sin(a) * 0.13], 0.15, i % 2 ? '#f7a9bf' : '#ffe9a8') }
    both((x) => d.leaf([x * 0.15, 0.36, 0.2], x > 0 ? 0.3 : 2.8, '#86bf7d', 0.24, 0.3, false))
    // 胸前抱一把麥穗
    for (const [x, r] of [[-0.55, 0.42], [0.55, -0.42], [0, 0]]) wheat(c, [x * 0.9, -2.55, 2.95 - Math.abs(x) * 0.2], 0.72, r)
    bow(c, [0, -3.0, 3.2], 1.1, '#b7a4ec')
  },
  lib(c) {
    cloud(c)
    const d = cat(c, { color1: '#d9cff5', color2: '#d9cff5' }, [0, -1.45, 0], 5.3, 0)
    blush(d, '#f0a5c0')
    // 天秤頂在頭上，兩邊一樣高
    c.lathe([[0, 0], [0.62, 0], [0.6, 0.14], [0.2, 0.24], [0.11, 0.4], [0.11, 1.0], [0, 1.02]], GOLD, [0, 0.42, 0.4], { gloss: 0.7, smooth: false })
    taper(c, [[-2.75, 1.05, 0.4], [-1.5, 1.42, 0.4], [0, 1.32, 0.4], [1.5, 1.42, 0.4], [2.75, 1.05, 0.4]], 0.12, 0.12, GOLD, { gloss: 0.7, n: 90 })
    c.slab(heart(0.34), 0.26, '#f28aa4', [0, 1.72, 0.3], { up: true, gloss: 0.4 })
    both((x) => {
      const X = x * 2.75
      c.ball(0.19, '#ffdf8f', [X, 1.05, 0.4], { gloss: 0.7 })
      for (const k of [-1, 1]) c.tube([[X, 1, 0.4], [X + k * 0.86, -0.85, 0.5]], 0.032, '#ffe3a1', { gloss: 0.5 })
      c.lathe([[0, 0], [0.45, 0.03], [0.82, 0.24], [0.96, 0.5], [0.9, 0.54], [0.76, 0.34], [0, 0.2]], GOLD, [X, -1.35, 0.5], { gloss: 0.6, s: [1, 1, 0.7] })
    })
    fish(c, [-2.75, -0.7, 0.6], 0.98, '#f7a58e', 0.12)
    c.at({ p: [2.75, -0.62, 0.6], s: 0.52 }, (e) => { e.ball(1, '#8fc9e8', [0, 0, 0]); for (let i = 0; i < 5; i++) e.ring(0.98, 0.075, i % 2 ? '#a9dbf4' : '#74b4d8', [0, 0, 0], { r: [i * 0.6, i * 0.7, 0] }) })
  },
  sco(c) {
    island(c, '#dcb7e6', '#9c76b8')
    const col = '#a77fd8', lite = shade(col, 0.2)
    // 尾巴從背後繞到頭頂上方，尖端是一顆小愛心
    const tail: V3[] = [[1.3, -2.3, -1.7], [2.9, -1.9, -1.7], [3.35, -0.5, -1.6], [2.75, 0.9, -1.4], [1.5, 1.5, -1.1]]
    for (let i = 0; i < 11; i++) { const t = i / 10, j = t * 4, a = Math.min(3, Math.floor(j)), f = j - a, q = (k: number) => tail[Math.max(0, Math.min(4, k))]
      const cr = (n: 0 | 1 | 2) => { const [p0, p1, p2, p3] = [q(a - 1)[n], q(a)[n], q(a + 1)[n], q(a + 2)[n]]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3) }
      c.ball(0.52 - t * 0.17, i % 2 ? lite : col, [cr(0), cr(1), cr(2)], { gloss: 0.25 }) }
    c.slab(heart(0.52), 0.42, '#f2738f', [0.85, 1.62, -1.1], { up: true, gloss: 0.5, r: [0, 0, 1.35] })
    const d = cat(c, { color1: '#eadcfa', color2: '#eadcfa' }, [-0.2, -1.2, 0], 5.8, -0.06)
    blush(d, '#f2a0c0')
    d.at({ p: [0, 0.255, 0.0], r: [0.1, 0, 0] }, (e) => { e.ball(1, col, [0, 0, 0], { s: [0.32, 0.15, 0.32], gloss: 0.25 }); for (const k of [0, 1]) e.ball(1, lite, [0, 0.13 - k * 0.012, -0.06 + k * 0.17], { s: [0.17 - k * 0.02, 0.035, 0.055] }) })
    d.ball(0.034, '#f2546e', [0, 0.215, 0.405], { gloss: 0.9, wob: 0 })
    both((x) => { taper(c, [[-0.2 + x * 1.85, -2.1, 0.8], [-0.2 + x * 2.5, -2.2, 1.2], [-0.2 + x * 2.65, -1.75, 1.4]], 0.22, 0.2, col, { n: 18, ridge: 0.06 }); claw(c, [-0.2 + x * 2.65, -1.4, 1.4], 0.7, col, x * 0.14) })
  },
  sgr(c) {
    island(c, '#8fc79a', '#a9805f')
    const d = cat(c, { pattern: 'tabby', color1: '#eeae70', color2: '#cd8246' }, [-0.55, -1.2, 0], 5.8, 0.3, { tail: true })
    blush(d, '#f09a7a')
    // 斜戴的小獵帽
    d.at({ p: [-0.02, 0.35, 0.06], r: [0.06, 0, 0.1] }, (e) => {
      e.ball(1, '#4f9f86', [0, -0.012, 0], { s: [0.225, 0.03, 0.225] })
      e.lathe([[0, 0], [0.155, 0], [0.145, 0.07], [0.085, 0.16], [0, 0.19]], '#66b59b')
      e.ring(0.152, 0.02, GOLD, [0, 0.022, 0], { r: [Math.PI / 2, 0, 0] })
      for (let i = 0; i < 5; i++) e.ball(1, i % 2 ? '#ffd3cf' : '#f59b9b', [0.13 + i * 0.028, 0.08 + i * 0.045, 0.06], { s: [0.05, 0.034, 0.014], r: [0, 0, 0.95] })
    })
    collar(d, '#4f9f86'); d.star(0.06, 0.035, GOLD, [0, -0.19, 0.48], { up: true, gloss: 0.6 })
    // 弓和箭
    c.at({ p: [2.35, -1.35, 2.2], r: [0, 0, 0.32] }, (e) => {
      taper(e, [[-0.55, 1.75, 0], [0.1, 1.35, 0], [0.5, 0.6, 0], [0.42, 0, 0], [0.5, -0.6, 0], [0.1, -1.35, 0], [-0.55, -1.75, 0]], 0.13, 0.13, '#b9703f', { n: 90, gloss: 0.3 })
      e.ball(1, GOLD, [0.43, 0, 0], { s: [0.17, 0.32, 0.17], gloss: 0.6 })
      for (const y of [-1, 1]) { e.tube([[-0.55, y * 1.72, 0], [-0.95, 0, 0]], 0.026, '#fffaf0'); e.ball(0.17, GOLD, [-0.55, y * 1.78, 0], { gloss: 0.6 }) }
      e.tube([[-1.05, 0, 0.05], [1.35, 0, 0.05]], 0.055, '#ffe3b0')
      e.slab(heart(0.34), 0.22, '#f2738f', [1.55, 0, 0], { up: true, gloss: 0.5, r: [0, 0, Math.PI / 2 * -1 + Math.PI] })
      for (const y of [-1, 1]) for (const k of [0, 1]) e.ball(1, '#f59b9b', [-0.98 + k * 0.2, y * 0.11, 0.05], { s: [0.17, 0.075, 0.045], r: [0, 0, -y * 0.6] })
    })
    tuft(c, [-2.7, -3.05, 1.7], 1); c.at({ p: [-2.15, -3.05, 1.9], s: 0.6 }, (e) => { e.puck(0.16, 0.42, '#fff1de'); e.ball(1, '#ee7a68', [0, 0.45, 0], { s: [0.42, 0.28, 0.42] }); for (const x of [-0.18, 0.12]) e.ball(0.07, '#fff6ea', [x, 0.6, 0.27]) })
  },
  cap(c) {
    const sea = '#7cc6bd'
    // 海浪底座
    for (const [z, y, col] of [[-0.8, -3.35, '#6db7dc'], [0.8, -3.65, '#8fd0ee'], [2.2, -3.95, '#b5e4f8']] as [number, number, string][]) for (let i = -4; i <= 4; i++) c.ball(0.55, col, [i * 0.72 + (z > 0 && z < 1 ? 0.36 : 0), y, z], { s: [1, 0.8, 0.8], gloss: 0.5 })
    // 魚尾從旁邊捲上來
    const pts: V3[] = [[0.7, -2.4, -0.9], [2.0, -2.5, -0.9], [3.0, -1.9, -0.9], [3.25, -0.9, -0.9]]
    taper(c, pts, 1.15, 0.34, (t) => shade(sea, t * 0.14), { n: 44, gloss: 0.3 })
    for (const [x, y, z] of [[2.05, -2.15, 0.12], [2.5, -1.75, 0.0], [2.65, -2.3, -0.1], [2.95, -1.45, -0.25], [2.2, -2.7, 0.05]]) c.ball(1, shade(sea, 0.35), [x, y, z], { s: [0.17, 0.14, 0.06], gloss: 0.4 })
    fluke(c, [3.25, -0.75, -0.9], 1.05, '#5fb0b4', Math.PI / 2 + 0.05)
    const d = cat(c, { color1: '#efe9e2', color2: '#efe9e2' }, [-0.4, -1.2, 0], 5.8, 0.04)
    blush(d)
    // 往後彎的山羊角，左右一樣長
    both((x) => taper(d, [[x * 0.1, 0.33, 0.12], [x * 0.14, 0.45, 0.1], [x * 0.22, 0.54, 0.04], [x * 0.33, 0.56, -0.02]], 0.05, 0.018, (t) => (Math.floor(t * 9) % 2 ? '#a88466' : '#cdaa8b'), { ridge: 0.06, n: 40 }))
    for (const [x, y, r] of [[0, -0.135, 0.036], [-0.034, -0.115, 0.03], [0.034, -0.115, 0.03]]) d.ball(1, '#fffdf8', [x, y, 0.468], { s: [r, r * 1.6, r * 0.8] })
    collar(d, '#4f8fb0'); bell(d, [0, -0.245, 0.445], 0.05)
  },
  aqr(c) {
    cloud(c, '#dcebfb')
    const d = cat(c, { pattern: 'tuxedo', color1: '#a4bbe0', color2: '#f7f3ec' }, [0.75, -1.2, 0], 5.6, -0.22, { tail: true })
    blush(d); bow(d, [0, -0.16, 0.47], 0.27, '#f2b38c')
    // 水瓶抱在身邊，水流到雲上再滴下去
    c.at({ p: [-1.75, -1.15, 1.7], r: [0, 0, 1.02], s: 0.92 }, (e) => {
      e.lathe([[0, -1.05], [0.42, -1.05], [0.82, -0.62], [0.9, -0.1], [0.58, 0.42], [0.36, 0.64], [0.38, 0.84], [0.56, 1.02], [0.47, 1.04], [0.28, 0.84], [0, 0.78]], '#f4b48c', [0, 0, 0], { gloss: 0.35 })
      e.ring(0.87, 0.06, '#fff1de', [0, -0.2, 0], { r: [Math.PI / 2, 0, 0] })
      both((x) => e.tube([[x * 0.4, 0.72, 0], [x * 0.9, 0.7, 0], [x * 0.98, 0.25, 0], [x * 0.78, 0.05, 0]], 0.09, '#e2966e'))
      e.star(0.27, 0.12, GOLD, [0, -0.35, 0.86], { up: true, gloss: 0.6, r: [0, 0, -1.02] })
    })
    const w = ['#7fc4f2', '#b5e2fb', '#5fa9e6']
    for (let i = 0; i < 3; i++) taper(c, [[-2.55, -0.72, 1.7 + i * 0.12], [-3.05 - i * 0.06, -1.0, 1.8 + i * 0.12], [-3.25 - (i - 1) * 0.28, -2.1, 1.9], [-3.15 - (i - 1) * 0.3, -3.2, 2], [-3.0 - (i - 1) * 0.5, -4.05 - (i % 2) * 0.3, 2]], 0.3, 0.27, w[i], { gloss: 0.85, n: 130 })
    for (const [x, y, r] of [[-3.95, -1.5, 0.14], [-2.5, -2.4, 0.11], [-3.9, -0.4, 0.1]]) c.ball(r, '#b5e2fb', [x, y, 2], { gloss: 0.9 })
    fish(c, [-3.15, -2.0, 2.5], 0.52, '#f9b46b', 1.9)
  },
  psc(c) {
    // 兩隻首尾相連，游成一個圓
    const one = (sx: number, col: string) => c.at({ r: [0, 0, sx > 0 ? 0 : Math.PI], p: [0, -1.15, 0] }, (e) => {
      const pts: V3[] = [[-1.2, 1.55, -0.6], [0.3, 2.35, -0.7], [1.75, 1.85, -0.7], [2.55, 0.75, -0.6]]
      taper(e, pts, 0.82, 0.24, (t) => shade(col, t * 0.16), { n: 46, gloss: 0.35 })
      fluke(e, [2.55, 0.7, -0.5], 0.92, shade(col, -0.05), -1.25)
      e.ball(1, shade(col, -0.05), [0.35, 3.05, -0.8], { s: [0.5, 0.24, 0.1], r: [0, 0, -0.25] })
    })
    one(1, '#f5a0b6'); one(-1, '#84baee')
    for (const [x, y, col, fur] of [[-1.5, 0.15, '#f5a0b6', '#fff1e6'], [1.5, -2.5, '#84baee', '#eaf0fc']] as [number, number, string, string][]) {
      const d = cat(c, { color1: fur, color2: fur }, [x, y, 0.8], 3.7, x > 0 ? -0.1 : 0.1)
      blush(d)
      both((s) => { for (let i = 0; i < 3; i++) d.ball(1, shade(col, i * 0.14), [s * 0.45, 0.1 - i * 0.085, 0.04], { s: [0.12, 0.042, 0.03], r: [0, 0, s * (0.5 - i * 0.5)] }) })
      d.at({ p: [0.13, 0.35, 0.19], r: [-0.4, 0, -0.2] }, (e) => e.star(0.085, 0.05, GOLD, [0, 0, 0], { up: true, gloss: 0.4 }))
    }
    for (const [x, y, r] of [[-3.6, -1.6, 0.18], [-3.2, -2.3, 0.11], [3.5, -0.4, 0.13], [0, -1.15, 0.2], [0.45, -0.85, 0.1], [-2.6, -3.4, 0.13]]) c.ball(r, '#cfe9ff', [x, y, 0.4], { gloss: 0.9 })
  },
}
