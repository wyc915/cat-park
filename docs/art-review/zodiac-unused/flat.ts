// B 組「剪紙繪本」與 C 組「金線星盤」共用的平面造型。
// 貓的比例直接取自遊戲模型（buildCat）：身體半寬 100、眼睛 ±33、耳朵 ±55，y 往下。
export type P = [number, number]
export interface Style {
  /** 一片形狀 */
  s: (d: string, fill: string, o?: { flat?: boolean; w?: number }) => string
  /** 一條線 */
  l: (d: string, col: string, w: number) => string
}
const f = (n: number) => Math.round(n * 10) / 10
export const mix = (a: string, b: string, k: number) => { const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const x = h(a), y = h(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('') }
export const lite = (c: string, k = 0.25) => mix(c, '#ffffff', k)
export const dark = (c: string, k = 0.15) => mix(c, '#4a2a3a', k)

/** 通過每一點的平滑曲線 */
export function curve(p: P[], closed = false) {
  const n = p.length, at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))])
  let d = `M${f(p[0][0])} ${f(p[0][1])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return d + (closed ? 'Z' : '')
}
export const poly = (p: P[]) => 'M' + p.map((q) => q.map(f).join(' ')).join('L') + 'Z'
export const ell = (x: number, y: number, rx: number, ry = rx) => `M${f(x - rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`
export const g = (x: number, y: number, s: number, r: number, body: string, flip = false) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)}) scale(${flip ? -s : s} ${s})">${body}</g>`
export const both = (h: (x: 1 | -1) => string) => h(-1) + h(1)
const sample = (p: P[], n = 40): P[] => { const out: P[] = []; for (let i = 0; i <= n; i++) { const j = (i / n) * (p.length - 1), a = Math.min(p.length - 2, Math.floor(j)), t = j - a, q = (k: number) => p[Math.max(0, Math.min(p.length - 1, k))]; out.push([0, 1].map((m) => { const [w, x, y, z] = [q(a - 1)[m], q(a)[m], q(a + 1)[m], q(a + 2)[m]]; return 0.5 * (2 * x + (y - w) * t + (2 * w - 5 * x + 4 * y - z) * t * t + (3 * x - w - 3 * y + z) * t ** 3) }) as P) } return out }
/** 粗細會變的帶子（尾巴、角）；stripe = 有幾段環紋 */
export function ribbon(S: Style, pts: P[], r0: number, r1: number, col: string, stripe = 0, col2 = dark(col, 0.14)) {
  const c = sample(pts, 48), L: P[] = [], R: P[] = []
  const nor = c.map((_, i): P => { const a = c[Math.max(0, i - 1)], b = c[Math.min(48, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / h, (b[0] - a[0]) / h] })
  const rr = (i: number) => r0 + (r1 - r0) * (i / 48)
  c.forEach((q, i) => { L.push([q[0] + nor[i][0] * rr(i), q[1] + nor[i][1] * rr(i)]); R.push([q[0] - nor[i][0] * rr(i), q[1] - nor[i][1] * rr(i)]) })
  const e = c[48], n = nor[48]
  const cap: P = [e[0] + n[1] * r1, e[1] - n[0] * r1]
  let out = S.s(curve([...L.filter((_, i) => i % 3 === 0), cap, ...R.filter((_, i) => i % 3 === 0).reverse()], true), col)
  for (let k = 0; k < stripe; k++) {
    const a = Math.round(((k + 0.55) / stripe) * 46), b = Math.min(48, a + Math.max(2, Math.round(20 / stripe)))
    out += S.s(poly([...L.slice(a, b + 1), ...R.slice(a, b + 1).reverse()]), col2, { flat: true })
  }
  return out
}
export const star = (x: number, y: number, R: number, r = -90, n = 5, k = 0.52) => { const p: P[] = []; for (let i = 0; i < n * 2; i++) { const a = ((r + (i * 180) / n) * Math.PI) / 180, q = i % 2 ? R * k : R; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]) } return poly(p) }
export const heart = (x: number, y: number, s: number) => `M${f(x)} ${f(y + s * 0.85)}C${f(x - s * 1.5)} ${f(y - s * 0.1)} ${f(x - s * 0.75)} ${f(y - s * 1.15)} ${f(x)} ${f(y - s * 0.35)}C${f(x + s * 0.75)} ${f(y - s * 1.15)} ${f(x + s * 1.5)} ${f(y - s * 0.1)} ${f(x)} ${f(y + s * 0.85)}Z`
export const leaf = (S: Style, x: number, y: number, L: number, r: number, col: string) => g(x, y, 1, r, S.s(`M0 0C${f(L * 0.3)} ${f(-L * 0.36)} ${f(L * 0.8)} ${f(-L * 0.26)} ${f(L)} 0C${f(L * 0.8)} ${f(L * 0.26)} ${f(L * 0.3)} ${f(L * 0.36)} 0 0Z`, col) + S.l(`M${f(L * 0.12)} 0L${f(L * 0.8)} 0`, dark(col, 0.18), 1.6))
export const flower = (S: Style, x: number, y: number, R: number, col: string, mid = '#f7c95c', n = 5) => { let o = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; o += S.s(ell(x + Math.cos(a) * R * 0.58, y + Math.sin(a) * R * 0.58, R * 0.44), col, { w: 1.4 }) } return o + S.s(ell(x, y, R * 0.3), mid, { w: 1.4 }) }
/** 波浪邊的圓 */
export const scallop = (x: number, y: number, rx: number, ry: number, n: number, k = 0.16) => { let d = ''; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; if (!i) { d = `M${f(px)} ${f(py)}`; continue } const m = a - Math.PI / n; d += `Q${f(x + Math.cos(m) * rx * (1 + k * 1.9))} ${f(y + Math.sin(m) * ry * (1 + k * 1.9))} ${f(px)} ${f(py)}` } return d + 'Z' }
export const cloud = (x: number, y: number, w: number) => { const u = w / 10; return `M${f(x - 5 * u)} ${f(y)}a${f(1.5 * u)} ${f(1.5 * u)} 0 0 1 ${f(1.1 * u)} ${f(-2.4 * u)}a${f(2.1 * u)} ${f(2.1 * u)} 0 0 1 ${f(3.6 * u)} ${f(-1.1 * u)}a${f(1.9 * u)} ${f(1.9 * u)} 0 0 1 ${f(3.3 * u)} ${f(1.1 * u)}a${f(1.4 * u)} ${f(1.4 * u)} 0 0 1 ${f(2 * u)} ${f(2.4 * u)}Z` }
/** 小魚，頭朝右 */
export const fish = (S: Style, x: number, y: number, s: number, r: number, col: string, flip = false) => g(x, y, s, r, S.s('M-34 0C-46 -20 -62 -26 -70 -22C-64 -8 -64 8 -70 22C-62 26 -46 20 -34 0Z', dark(col, 0.1)) + S.s('M-40 0C-20 -34 32 -36 52 0C32 36 -20 34 -40 0Z', col) + S.s('M-6 -6C2 6 2 12 -8 22C-20 16 -18 4 -6 -6Z', lite(col, 0.35), { w: 1.4 }) + S.s(ell(30, -6, 4.6), '#3a2420', { flat: true }), flip)
export const bow = (S: Style, x: number, y: number, s: number, col: string) => g(x, y, s, 0, both((k) => S.s(`M0 0C${k * 12} -20 ${k * 36} -22 ${k * 38} -8C${k * 40} 6 ${k * 34} 20 ${k * 26} 18C${k * 14} 16 ${k * 6} 8 0 0Z`, col)) + S.s(ell(0, 0, 9, 10), dark(col, 0.14)))
export const wheat = (S: Style, x: number, y: number, s: number, r: number) => { let o = S.l('M0 90C4 50 -2 20 0 -20', '#c99a3c', 5); for (let i = 0; i < 6; i++) o += both((k) => g(k * 9, 8 - i * 17, 1, k * 28, S.s(ell(0, 0, 7, 13), i % 2 ? '#f6cf6c' : '#ecb94e', { w: 1.6 }))); return g(x, y, s, r, o + S.s(ell(0, -100, 7, 14), '#f6cf6c', { w: 1.6 })) }
/** 螃蟹鉗子，開口朝上 */
export const claw = (S: Style, x: number, y: number, s: number, r: number, col: string, flip = false) => g(x, y, s, r, S.s('M-6 34C-42 30 -52 -6 -40 -34C-32 -54 -14 -64 0 -66C-10 -48 -14 -34 -8 -18C-2 -30 10 -46 26 -52C40 -30 38 20 6 34Z', col) + S.s('M-32 -8C-32 -24 -26 -36 -18 -44C-24 -28 -24 -16 -20 -4Z', lite(col, 0.35), { flat: true }), flip)
/** 捲捲羊角（右側），中心在 0,0 */
export const ram = (S: Style, x: number, y: number, s: number, col: string, flip = false) => g(x, y, s, 0, ribbon(S, Array.from({ length: 18 }, (_, i): P => { const t = i / 17, a = -2.3 + t * 6.6, R = 44 * (1 - t * 0.74); return [Math.cos(a) * R, Math.sin(a) * R] }), 17, 5, col, 9), flip)
/** 翅膀（右側），根部在 0,0 */
export const wing = (S: Style, x: number, y: number, s: number, r: number, cols: [string, string], flip = false) => { let o = ''; for (let i = 0; i < 6; i++) { const L = 150 - i * 17; o += g(0, 0, 1, -58 + i * 19, S.s(`M0 -9C${L * 0.35} -26 ${L * 0.85} -24 ${L} 0C${L * 0.85} 20 ${L * 0.35} 18 0 11Z`, cols[i % 2])) } return g(x, y, s, r, o + S.s(ell(6, 4, 23, 20), cols[0]), flip) }

export interface CatOpt {
  c: string
  c2?: string
  /** 轉身角度：0 正面、正數朝右 */
  t?: number
  pat?: 'tabby' | 'cow' | 'bib' | 'mask'
  feet?: boolean
  eyes?: 'open' | 'happy' | 'sleep'
  ears?: boolean
  behind?: string // 身體後面、耳朵前面
  over?: string // 蓋在頭上、五官下面
}
let clip = 0
const DARK = '#3a2430'
/** 小鎮的麻糬貓 */
export function cat(S: Style, o: CatOpt) {
  const t = o.t ?? 0, C = Math.cos(t), N = Math.sin(t)
  const px = (x: number, z: number) => (x * C + z * N) * 247
  const W = Math.hypot(100 * C, 117 * N), id = `cat${++clip}`
  const c2 = o.c2 ?? dark(o.c, 0.25), cream = '#fdf0df'
  const body: P[] = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); return [Math.sign(x) * Math.abs(x) ** 0.93 * W, y < 0 ? y * 90 : Math.abs(y) ** 0.92 * 80] })
  const bd = curve(body, true)
  let out = ''
  if (o.feet !== false) for (const [x, z] of [[-0.2, -0.235], [0.2, -0.235], [-0.18, 0.205], [0.18, 0.205]]) out += S.s(ell(px(x, z), 74 + z * 12, 25, 21), o.pat === 'tabby' || o.pat === 'bib' ? cream : o.c)
  if (o.ears !== false) for (const k of [-1, 1]) {
    const ex = px(k * 0.235, 0.08), w = 31 * (0.72 + 0.28 * C)
    const col = (o.pat === 'cow' && k < 0) || o.pat === 'mask' ? c2 : o.c
    out += S.s(`M${f(ex - w)} -44C${f(ex - w * 0.8 + k * 3)} -78 ${f(ex + k * 6 - 8)} -112 ${f(ex + k * 8)} -112C${f(ex + k * 9 + 8)} -112 ${f(ex + w * 0.95 + k * 2)} -76 ${f(ex + w)} -44Z`, col)
    const u = w * 0.56, ix = ex + N * 8
    out += S.s(`M${f(ix - u)} -56C${f(ix - u * 0.7)} -76 ${f(ix + k * 5 - 4)} -96 ${f(ix + k * 6)} -96C${f(ix + k * 6 + 4)} -96 ${f(ix + u * 0.8)} -76 ${f(ix + u)} -56Z`, '#f8b3aa', { flat: true })
  }
  out += o.behind ?? ''
  out += S.s(bd, o.c)
  const fx = px(0, 0.44)
  // 花紋剪在身體裡
  let p = ''
  if (o.pat === 'tabby') {
    for (const [x, h] of [[-0.1, 27], [0, 36], [0.1, 27]]) p += S.s(`M${f(px(x, 0.3) - 7)} -98L${f(px(x, 0.3) + 7)} -98C${f(px(x, 0.34) + 6)} ${-88 + h * 0.5} ${f(px(x, 0.36) + 3)} ${-88 + h} ${f(px(x, 0.36))} ${-86 + h}C${f(px(x, 0.36) - 3)} ${-88 + h} ${f(px(x, 0.34) - 6)} ${-88 + h * 0.5} ${f(px(x, 0.3) - 7)} -98Z`, c2, { flat: true })
    for (const k of [-1, 1]) for (const [y, L] of [[-26, 24], [0, 30], [25, 22]]) p += S.s(`M${f(k * (W + 4))} ${y - 9}C${f(k * (W - L * 0.6))} ${y - 7} ${f(k * (W - L))} ${y - 2} ${f(k * (W - L))} ${y + 2}C${f(k * (W - L))} ${y + 6} ${f(k * (W - L * 0.5))} ${y + 8} ${f(k * (W + 4))} ${y + 8}Z`, c2, { flat: true })
    p += S.s(`M${f(-W - 9)} 92L${f(-W - 9)} 46C${f(fx - 70)} 42 ${f(fx - 32)} 0 ${f(fx)} -2C${f(fx + 32)} 0 ${f(fx + 70)} 42 ${f(W + 9)} 46L${f(W + 9)} 92Z`, cream, { flat: true })
  } else if (o.pat === 'cow') {
    p += S.s(curve([[px(-0.36, 0.2), -100], [px(-0.08, 0.35), -96], [px(-0.06, 0.42), -52], [px(-0.14, 0.44), -12], [px(-0.3, 0.38), 4], [px(-0.46, 0.2), -24]], true), c2, { flat: true })
    p += S.s(curve([[W + 8, -34], [W - 22, -26], [W - 32, 6], [W - 16, 38], [W + 8, 40]], true), c2, { flat: true })
  } else if (o.pat === 'bib') p += S.s(`M${f(fx)} -44C${f(fx + 8)} -22 ${f(fx + 22)} 0 ${f(fx + 58)} 26C${f(fx + 74)} 44 ${f(fx + 70)} 96 ${f(fx)} 96C${f(fx - 70)} 96 ${f(fx - 74)} 44 ${f(fx - 58)} 26C${f(fx - 22)} 0 ${f(fx - 8)} -22 ${f(fx)} -44Z`, cream, { flat: true })
  if (p) out += `<clipPath id="${id}"><path d="${bd}"/></clipPath><g clip-path="url(#${id})">${p}</g>`
  out += o.over ?? ''
  // 五官：豆豆眼、W 嘴、腮紅
  for (const k of [-1, 1]) {
    const x = px(k * 0.133, 0.44), e = o.eyes ?? 'open'
    if (e === 'open') out += S.s(ell(x, -16, 8.6 * (0.7 + 0.3 * Math.cos(t + k * 0.3)), 10.4), DARK, { flat: true, w: 0 }) + S.s(ell(x + 2.4, -20, 2.5), '#ffffff', { flat: true, w: 0 })
    else out += S.l(`M${f(x - 9)} ${e === 'happy' ? -12 : -17}Q${f(x)} ${e === 'happy' ? -25 : -7} ${f(x + 9)} ${e === 'happy' ? -12 : -17}`, DARK, 4)
    out += S.s(ell(px(k * 0.215, 0.4), 6, 11, 6.5), '#f79d97', { flat: true, w: 0 })
  }
  return out + S.l(`M${f(fx - 11.5)} -6Q${f(fx - 10)} 2 ${f(fx - 5)} 2Q${f(fx)} 2 ${f(fx)} -5Q${f(fx)} 2 ${f(fx + 5)} 2Q${f(fx + 10)} 2 ${f(fx + 11.5)} -6`, DARK, 3.6)
}
/** 項圈 */
export const collar = (S: Style, col: string, w = 82) => S.l(`M${-w} 42Q0 74 ${w} 42`, col, 11)
export const bell = (S: Style, y = 62) => S.s(ell(0, y, 14), '#f7c95c') + S.l(`M-7 ${y + 3}L7 ${y + 3}`, '#8a5a24', 3)
