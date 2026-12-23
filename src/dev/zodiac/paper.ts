// 十二貓星座的星空圖「剪紙繪本」：一層一層的色紙，每個星座有自己的小場景
import type { ZodiacId } from '../../data/zodiac'
import { bell, both, bow, cat, claw, cloud, collar, curve, dark, ell, fish, flower, g, heart, leaf, lite, mix, ram, ribbon, scallop, star, wheat, wing, type P, type Style } from './flat'

const S: Style = {
  s: (d, fill, o) => (o?.flat ? `<path d="${d}" fill="${fill}"/>` : `<path d="${d}" fill="${fill}" stroke="${lite(fill, 0.4)}" stroke-width="1.3" filter="url(#sh)"/>`),
  l: (d, col, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
}
const GOLD = '#f7c95c'
const hill = (y: number, amp: number, col: string, ph = 0, n = 2) => S.s(curve([[-40, 1050], [-40, y], ...Array.from({ length: 13 }, (_, i): P => [i * 85, y + Math.sin((i / 12) * Math.PI * n + ph) * amp]), [1050, y], [1050, 1050]]) + 'Z', col)
const waves = (y: number, col: string, off = 0, r = 38) => { let d = `M-60 1050L-60 ${y}`; for (let x = -60 + off; x < 1060; x += r * 2) d += `Q${x + r} ${y - r * 1.1} ${x + r * 2} ${y}`; return S.s(d + 'L1100 1050Z', col) }
const grass = (x: number, y: number, s: number, col: string) => S.s(`M${x - 16 * s} ${y}Q${x - 20 * s} ${y - 26 * s} ${x - 30 * s} ${y - 40 * s}Q${x - 8 * s} ${y - 30 * s} ${x - 5 * s} ${y - 14 * s}Q${x - 4 * s} ${y - 40 * s} ${x + 2 * s} ${y - 58 * s}Q${x + 10 * s} ${y - 34 * s} ${x + 8 * s} ${y - 12 * s}Q${x + 14 * s} ${y - 30 * s} ${x + 30 * s} ${y - 38 * s}Q${x + 20 * s} ${y - 18 * s} ${x + 18 * s} ${y}Z`, col)
const stem = (x: number, y: number, h: number, R: number, col: string, green = '#6fae7a') => S.l(`M${x} ${y}Q${x + 6} ${y - h / 2} ${x} ${y - h}`, green, 6) + leaf(S, x + 2, y - h * 0.35, 34, -30, green) + flower(S, x, y - h, R, col)
const pine = (x: number, y: number, s: number, col: string) => g(x, y, s, 0, S.s('M-12 0L-12 -40L12 -40L12 0Z', '#8a6250') + [0, 1, 2].map((i) => S.s(`M${-78 + i * 17} ${-30 - i * 58}Q0 ${-14 - i * 58} ${78 - i * 17} ${-30 - i * 58}L0 ${-140 - i * 58}Z`, lite(col, i * 0.1))).join(''))
const moon = (x: number, y: number, r: number, col = '#ffe9b0', rot = -20) => g(x, y, r / 100, rot, S.s('M30 -95A100 100 0 1 0 95 30A78 78 0 1 1 30 -95Z', col))
const flowerCrown = (n = 5, cols = ['#f7a9bf', '#fff1c9', '#ffffff'], y = -82) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) / ((n - 1) / 2); return flower(S, a * 46, y + a * a * 13, 17, cols[i % cols.length]) }).join('')
/** 直直的短牛角、彎彎的山羊角 */
const bullHorns = both((k) => ribbon(S, [[k * 20, -78], [k * 34, -104], [k * 32, -128], [k * 20, -142]], 12, 4, '#fff0d2'))
const goatHorns = both((k) => ribbon(S, [[k * 22, -78], [k * 32, -112], [k * 54, -136], [k * 84, -142]], 13, 4, '#c79f80', 6))
const tail = (pts: P[], r: number, col: string, stripe = 0, c2?: string) => ribbon(S, pts, r, r * 0.86, col, stripe, c2)
const fluke = (x: number, y: number, s: number, r: number, col: string) => g(x, y, s, r, both((k) => S.s(`M0 8C${k * 14} -26 ${k * 50} -52 ${k * 74} -56C${k * 74} -22 ${k * 44} 10 0 14Z`, col) + S.l(`M${k * 8} -4L${k * 50} -36`, lite(col, 0.4), 3)))
const mane = (cols: [string, string], R = 1) => S.s(scallop(0, -4, 142 * R, 130 * R, 15, 0.13), cols[0]) + S.s(scallop(0, -2, 121 * R, 110 * R, 14, 0.12), cols[1])
const crown = (y = -94) => S.s(`M-36 ${y}L-42 ${y - 44}L-20 ${y - 24}L0 ${y - 54}L20 ${y - 24}L42 ${y - 44}L36 ${y}Z`, GOLD) + [-42, 0, 42].map((x) => S.s(ell(x, y - (x ? 46 : 56), 6.5), '#f0728a')).join('')
const jar = (col: string) => both((k) => S.l(`M${k * 22} -72C${k * 78} -92 ${k * 104} -44 ${k * 62} -14`, dark(col, 0.14), 13)) + S.s('M-26 -92L26 -92L32 -80L22 -70C24 -50 72 -36 72 18C72 62 40 88 0 88C-40 88 -72 62 -72 18C-72 -36 -24 -50 -22 -70L-32 -80Z', col) + S.l('M-70 8Q0 34 70 8', lite(col, 0.6), 7) + S.s(star(0, 48, 20), GOLD)
const bowArrow = () => S.l('M-14 -118L-44 0L-14 118', '#fff6e4', 3.4) + ribbon(S, [[-22, -128], [22, -92], [40, -36], [32, 0], [40, 36], [22, 92], [-22, 128]], 9, 9, '#b06a42') + S.s(ell(33, 0, 11, 20), GOLD) + S.l('M-50 0L96 0', '#f2dcae', 6) + S.s(heart(0, 0, 20).replace(/^/, ''), '#f0728a').replace('<path', '<path transform="translate(108 0) rotate(-90)"') + both((k) => S.s(`M-52 0L-72 ${k * 17}L-36 ${k * 17}L-20 0Z`, '#f59b9b'))

type Scene = { sky: string; ring: string; rings?: [string, string, string]; draw: () => string }
const SCENES: Record<ZodiacId, Scene> = {
  ari: { sky: '#f9c3b4', ring: '#8d4f77', draw: () =>
    S.s(ell(690, 420, 92), '#ffe6b8') + S.s(cloud(270, 470, 190), '#fde4dc') + hill(690, 34, '#cfe0a8', 0.4) + hill(765, 26, '#a5cd93', 2.4)
    + [250, 370, 490, 610, 730].map((x) => S.s(`M${x - 15} 860L${x - 15} 742L${x} 722L${x + 15} 742L${x + 15} 860Z`, '#fff4e4')).join('') + S.s('M170 770L830 770L830 792L170 792Z', '#fff4e4')
    + g(500, 590, 1.58, -7, S.s(scallop(-8, 0, 124, 100, 13, 0.14), '#fffaf3') + S.s(ell(-140, -20, 27, 24), '#fffaf3') + cat(S, { c: '#fce7d3', t: 0.22, over: S.s('M-62 -58C-78 -84 -50 -104 -30 -96C-22 -118 14 -122 24 -102C46 -114 74 -94 62 -70C68 -52 44 -44 34 -54C24 -38 0 -40 -4 -54C-18 -36 -52 -40 -62 -58Z', '#fffaf3') }) + ram(S, -78, -26, 0.82, '#dca066', true) + ram(S, 104, -26, 0.82, '#dca066'))
    + hill(850, 16, '#7fb98a', 1) + stem(290, 880, 62, 24, '#f7a9bf') + stem(700, 885, 70, 26, '#fff1c9') + grass(410, 872, 1, '#5fa079') + grass(600, 878, 0.9, '#5fa079') },
  tau: { sky: '#bfe3d3', ring: '#3f7474', draw: () =>
    S.s(ell(320, 420, 84), '#fff0b8') + S.s(cloud(700, 450, 200), '#eefaf2') + hill(640, 40, '#a8d6a4', 0) + hill(720, 26, '#86c28c', 2.6)
    + g(500, 640, 1.78, 0, tail([[84, 26], [128, 14], [140, -30], [122, -62]], 9, '#fff6ea') + S.s(ell(121, -72, 17, 20), '#9a6a52') + cat(S, { c: '#fff6ea', c2: '#9a6a52', pat: 'cow', t: -0.12, eyes: 'happy', behind: bullHorns }) + flowerCrown(5) + collar(S, '#e2685f') + bell(S))
    + hill(795, 14, '#6cae7d', 1.2) + stem(230, 850, 84, 28, '#f7a9bf') + stem(320, 880, 60, 24, '#fff6e0') + stem(690, 880, 64, 24, '#f9d36c') + stem(780, 850, 88, 28, '#f7a9bf') + grass(430, 880, 1, '#4f9670') + grass(585, 884, 1, '#4f9670') },
  gem: { sky: '#8f8fd6', ring: '#3b3b86', draw: () =>
    [[250, 380], [760, 400], [230, 560], [790, 560]].map(([x, y], i) => S.s(star(x, y, i % 2 ? 17 : 24), '#fff0b8')).join('')
    + g(500, 560, 1, 0, S.s('M-300 0C-270 210 -130 300 0 300C130 300 270 210 300 0C236 116 120 158 0 158C-120 158 -236 116 -300 0Z', '#ffe7a6') + S.s(ell(-120, 212, 17), '#f6d488', { flat: true }) + S.s(ell(40, 236, 24), '#f6d488', { flat: true }) + S.s(ell(170, 176, 14), '#f6d488', { flat: true }))
    + g(394, 598, 1.18, 7, tail([[-60, 34], [-120, 30], [-140, -14], [-120, -50]], 15, '#c5d9fb', 5, '#93b5f0') + cat(S, { c: '#c5d9fb', t: 0.2 }) + bow(S, 14, 50, 0.72, '#5f8be0'))
    + g(606, 598, 1.18, -7, tail([[60, 34], [120, 30], [140, -14], [120, -50]], 15, '#fdd3dd', 5, '#f4a3b9') + cat(S, { c: '#fdd3dd', t: -0.2 }) + bow(S, -14, 50, 0.72, '#e56f91'))
    + S.s(heart(500, 455, 32), '#f2849c') + S.s(cloud(290, 850, 260), '#dcdcf8') + S.s(cloud(710, 870, 280), '#eeeefe') },
  cnc: { sky: '#aee0ec', ring: '#2b6c90', draw: () =>
    S.s(ell(670, 430, 82), '#fff0bd') + S.s(cloud(290, 450, 170), '#f3fcff') + waves(610, '#7cc6e2') + waves(660, '#5fb1d8', -36) + S.s(curve([[-40, 1050], [-40, 760], [160, 735], [400, 716], [640, 728], [860, 742], [1050, 760], [1050, 1050]]) + 'Z', '#fbe2b2')
    + g(500, 630, 1.62, 0, both((k) => S.l(`M${k * 84} 34Q${k * 128} 22 ${k * 128} 78`, '#e2705c', 9) + S.l(`M${k * 84} 50Q${k * 112} 46 ${k * 108} 88`, '#e2705c', 9) + ribbon(S, [[k * 78, 16], [k * 122, 6], [k * 136, -36]], 12, 11, '#ef8069') + claw(S, k * 136, -72, 0.8, k * 7, '#f28b72', k > 0))
      + cat(S, { c: '#fff0e0', over: S.s('M-88 -40C-96 -92 -44 -112 0 -112C44 -112 96 -92 88 -40C60 -56 30 -44 0 -52C-30 -44 -60 -56 -88 -40Z', '#f28b72') + [[-42, -78], [0, -90], [42, -78]].map(([x, y]) => S.s(ell(x, y, 8, 6), '#ffd3bf', { flat: true })).join('') + both((k) => S.l(`M${k * 26} -106L${k * 28} -128`, '#e2705c', 7) + S.s(ell(k * 28, -138, 13), '#ffffff') + S.s(ell(k * 28, -137, 6), '#3a2430', { flat: true })) }))
    + S.s(star(330, 812, 34, -70, 5, 0.6), '#f9a86c') + g(690, 836, 0.9, 12, both((k) => S.s(`M0 26C${k * 10} 0 ${k * 40} -10 ${k * 44} -30C${k * 26} -44 ${k * 8} -36 0 26Z`, '#f9b9cb')) + S.s('M0 28C-14 0 -16 -40 0 -46C16 -40 14 0 0 28Z', '#fcd3df')) + S.s(ell(630, 872, 11, 8), '#fff6e6') + S.s(ell(350, 880, 13, 9), '#eccb96') },
  leo: { sky: '#fbd08a', ring: '#9a4b3c', draw: () =>
    S.s(ell(500, 540, 262), '#fbe0a0') + S.s(ell(500, 540, 214), '#fdeebf') + S.s(cloud(235, 560, 150), '#fdebc8')
    + g(785, 700, 1, 0, S.s('M-7 0L-4 -120L8 -120L9 0Z', '#a56a48') + S.s('M-92 -108C-88 -150 -30 -164 0 -160C44 -168 96 -144 92 -108C40 -98 -40 -98 -92 -108Z', '#c9a75a')) + hill(730, 22, '#eab765', 0.6)
    + S.s('M250 900C250 800 320 770 420 768L600 768C700 770 760 810 760 900Z', '#c98a5c')
    + g(500, 610, 1.5, 0, tail([[84, 48], [140, 52], [166, 14], [156, -26]], 9, '#f8cb78') + S.s(scallop(155, -42, 19, 23, 8), '#d9793f') + mane(['#d9793f', '#ec9a55']) + cat(S, { c: '#f8cb78' }) + crown())
    + hill(850, 14, '#d99b4e', 2) + grass(330, 884, 1.2, '#b9793a') + grass(740, 892, 1.2, '#b9793a') + grass(600, 900, 0.9, '#b9793a') },
  vir: { sky: '#c9d6f2', ring: '#56639c', draw: () =>
    S.s(ell(500, 520, 200), '#fff4cf') + S.s(cloud(260, 520, 170), '#f3f6fe') + S.s(cloud(750, 470, 170), '#f3f6fe') + hill(740, 18, '#f3d58c', 0)
    + g(500, 605, 1.55, 0, both((k) => wing(S, k * 74, -8, 1.02, -6 * 1, ['#ffffff', '#ddd6f8'], k < 0)) + cat(S, { c: '#fffaf2', eyes: 'sleep' }) + flowerCrown(7, ['#f7a9bf', '#fff1c9', '#cdbcf5'], -86) + bow(S, 0, 54, 0.8, '#b7a4ec'))
    + hill(800, 12, '#eec56c', 2) + [215, 285, 350, 415, 585, 650, 715, 785].map((x, i) => wheat(S, x, 800 + (i % 2) * 26, 1.0, (x - 500) / 32)).join('') + hill(885, 8, '#d9a94e', 1) },
  lib: { sky: '#cdb6ea', ring: '#5b4490', draw: () =>
    S.s(cloud(280, 470, 150), '#e9dff8') + S.s(cloud(760, 540, 150), '#e9dff8')
    + S.s('M486 420L514 420L518 850L482 850Z', GOLD) + S.s('M380 880C380 850 440 838 500 838C560 838 620 850 620 880Z', '#eab64a') + S.s(ell(500, 640, 16, 24), '#ffe09a')
    + both((k) => [-1, 1].map((e) => S.l(`M${500 + k * 208} ${k < 0 ? 446 : 446}L${500 + k * 208 + e * 116} 690`, '#ffe9ae', 4)).join(''))
    + ribbon(S, [[282, 452], [390, 418], [500, 428], [610, 418], [718, 452]], 11, 11, GOLD) + S.s(ell(500, 418, 25), '#ffe09a') + S.s(heart(500, 419, 13), '#f0728a')
    + g(292, 628, 0.98, 0, tail([[-70, 34], [-108, 10], [-104, -34]], 13, '#fff3e2') + cat(S, { c: '#fff3e2', t: 0.16, eyes: 'happy' }) + bow(S, 12, 52, 0.7, '#a98be0'))
    + fish(S, 748, 612, 0.86, -14, '#8fc4ea', true) + fish(S, 668, 640, 0.86, 10, '#f7a58e') + fish(S, 742, 668, 0.95, -4, '#f9c56e', true)
    + both((k) => S.s(`M${500 + k * 208 - 124} 684L${500 + k * 208 + 124} 684C${500 + k * 208 + 112} 744 ${500 + k * 208 + 50} 764 ${500 + k * 208} 764C${500 + k * 208 - 50} 764 ${500 + k * 208 - 112} 744 ${500 + k * 208 - 124} 684Z`, '#f2bd50'))
    + S.s(cloud(330, 905, 300), '#efe6fb') + S.s(cloud(690, 915, 300), '#f8f3fe') },
  sco: { sky: '#7a5fae', ring: '#33245f', draw: () =>
    moon(300, 440, 66) + [[700, 350], [780, 470], [215, 590]].map(([x, y]) => S.s(star(x, y, 15), '#ffe9b0')).join('') + hill(700, 34, '#a47bc4', 0.4) + hill(760, 24, '#c394cf', 2.6)
    + g(225, 770, 1, 0, S.s('M-22 40L-22 -110C-22 -140 22 -140 22 -110L22 40Z', '#6aa58c') + S.s('M-22 -20L-52 -20C-62 -20 -66 -30 -66 -40L-66 -70C-66 -84 -46 -84 -46 -70L-46 -44L-22 -44Z', '#6aa58c') + flower(S, 0, -134, 16, '#f7a9bf'))
    + g(480, 640, 1.6, 0, ([[88, 54], [130, 46], [160, 18], [172, -20], [164, -60], [138, -94], [102, -112]] as P[]).map(([x, y], i) => S.s(ell(x, y, 27 - i * 1.8), i % 2 ? '#c3a0ec' : '#9a72cf')).join('') + g(62, -122, 1, 84, S.s(heart(0, 0, 24), '#f2738f'))
      + both((k) => ribbon(S, [[k * 74, 40], [k * 106, 46], [k * 116, 20]], 10, 9, '#9a72cf') + claw(S, k * 116, -10, 0.52, k * 6, '#a77fd8', k > 0)) + cat(S, { c: '#ecdffb', t: -0.1, over: S.s('M-80 -46C-84 -92 -40 -108 0 -108C40 -108 84 -92 80 -46C50 -60 24 -56 0 -40C-24 -56 -50 -60 -80 -46Z', '#9a72cf') + S.s(ell(-3, -62, 8), '#f2546e') }))
    + hill(850, 14, '#dcaed8', 1) + S.s(ell(690, 872, 30, 18), '#b583c4') + S.s(ell(730, 880, 20, 13), '#c998d2') },
  sgr: { sky: '#bcd9c8', ring: '#2f5d5c', draw: () =>
    S.s(ell(660, 420, 80), '#fff3c4') + pine(190, 740, 1.35, '#8fbfa0') + pine(330, 730, 1.05, '#a3ccae') + pine(830, 740, 1.35, '#8fbfa0') + hill(730, 18, '#7fb08a', 0.5) + pine(250, 800, 1.25, '#5f9a80')
    + g(470, 635, 1.62, 0, tail([[-84, 30], [-134, 20], [-146, -30], [-130, -64]], 15, '#f0b271', 6, '#cd8246') + cat(S, { c: '#f0b271', c2: '#cd8246', pat: 'tabby', t: 0.3, over: g(10, -86, 1, 8, S.s('M-62 4C-40 -12 40 -12 62 4C40 16 -40 16 -62 4Z', '#4f9f86') + S.s('M-42 0C-40 -34 -18 -52 4 -50C28 -48 42 -26 42 0C20 8 -20 8 -42 0Z', '#66b59b') + S.l('M-41 -5Q0 8 41 -5', GOLD, 6) + g(34, -8, 1, 32, S.s('M0 0C-18 -20 -14 -56 4 -76C20 -54 18 -20 0 0Z', '#f59b9b') + S.l('M0 -4L4 -62', '#fff0ec', 2.4))) }))
    + g(690, 640, 1.18, -14, bowArrow()) + hill(845, 14, '#5c9378', 1.6) + g(338, 868, 1, 0, S.s('M-14 0L-10 -34L10 -34L14 0Z', '#fff1de') + S.s('M-40 -30C-38 -66 38 -66 40 -30C20 -22 -20 -22 -40 -30Z', '#ee7a68') + S.s(ell(-14, -46, 6), '#fff6ea', { flat: true }) + S.s(ell(12, -42, 7), '#fff6ea', { flat: true })) + stem(400, 895, 46, 20, '#fff1c9') + grass(620, 890, 1, '#437a66') },
  cap: { sky: '#a9d5d6', ring: '#28596b', draw: () =>
    S.s(ell(310, 420, 74), '#fff3c4') + S.s('M40 760L250 470L330 580L400 510L620 780Z', '#8fb3ba') + S.s('M250 470L290 525L262 545L236 528L212 522Z', '#ffffff') + S.s('M400 510L436 556L404 566L372 548Z', '#ffffff') + S.s('M560 780L800 500L1000 780Z', '#a5c5c8') + S.s('M800 500L846 554L806 572L758 548Z', '#ffffff')
    + waves(735, '#79bfd2')
    + g(470, 625, 1.55, -4, ribbon(S, [[30, 36], [100, 60], [152, 40], [170, -14]], 50, 15, '#6fbfb5') + [[96, 44], [124, 60], [128, 28], [148, 34], [152, 6]].map(([x, y]) => S.s(ell(x, y, 8, 6), '#b8e6dc', { flat: true })).join('') + fluke(170, -18, 0.95, 4, '#58aaa8') + cat(S, { c: '#f3eee7', t: -0.08, feet: true, behind: goatHorns, over: '' }) + S.s('M-26 24C-22 52 -14 62 -8 66C-2 62 8 50 10 24C2 30 -16 30 -26 24Z', '#ffffff') )
    + waves(800, '#58a9c6', -30) + waves(862, '#3f8fb4') + both((k) => S.s(ell(470 + k * 190, 745, 9), '#eafaff') + S.s(ell(470 + k * 215, 715, 6), '#eafaff')) },
  aqr: { sky: '#a8c8ee', ring: '#2c4f92', draw: () =>
    [[250, 420], [770, 390], [800, 560]].map(([x, y], i) => S.s(star(x, y, 14 + i * 3), '#fff0b8')).join('') + S.s(cloud(740, 640, 210), '#d9e8fb')
    + S.s(cloud(570, 800, 560), '#f4f9ff')
    + g(590, 610, 1.5, 0, tail([[80, 30], [126, 22], [138, -22], [120, -54]], 15, '#8fa9d8') + cat(S, { c: '#8fa9d8', pat: 'bib', t: -0.16 }) + bow(S, -14, 54, 0.72, '#f4b48c'))
    + S.s('M300 628C236 640 226 720 232 800C238 880 200 930 190 1000L470 1000C420 930 400 880 392 800C386 730 372 690 340 668Z', '#6fb9ec') + S.s('M300 640C262 660 262 740 268 810C274 880 250 930 244 1000L340 1000C330 930 320 880 318 810C314 740 330 690 318 654Z', '#a6d9f8') + S.s('M350 700C372 760 356 830 384 900C396 940 410 970 424 1000L396 1000C372 950 350 900 344 840C340 790 346 740 350 700Z', '#4f9fdc')
    + g(400, 572, 0.98, -112, jar('#f2a981')) + fish(S, 300, 780, 0.62, 78, '#f9b46b') + S.s(star(368, 850, 17), '#fff0b8') + S.s(star(262, 900, 13), '#fff0b8') + S.s(cloud(640, 900, 420), '#dfeafb') },
  psc: { sky: '#8fc9dc', ring: '#33508f', draw: () =>
    S.s(ell(500, 590, 316, 300), '#a9dbe8') + S.s(ell(500, 590, 262, 248), '#c3e8ef')
    + both((k) => g(500, 595, 1.12, k < 0 ? 0 : 180, ribbon(S, [[-96, -122], [10, -186], [118, -150], [184, -62]], 54, 14, k < 0 ? '#f5a0b6' : '#7fb3ea') + [[10, -150], [44, -166], [78, -146], [110, -124], [48, -132]].map(([x, y]) => S.s(ell(x, y, 9, 7), k < 0 ? '#fcd0da' : '#bcd9f8', { flat: true })).join('') + fluke(184, -62, 0.95, 146, k < 0 ? '#ec879f' : '#649cd9')))
    + both((k) => g(500 + k * 112, 598 + k * 122, 1.04, 0, both((e) => [0, 1, 2].map((i) => g(e * 90, -22 + i * 21, 1, e > 0 ? -26 + i * 26 : 206 - i * 26, S.s('M0 -8C16 -14 34 -10 42 0C34 10 16 12 0 8Z', k < 0 ? '#f5a0b6' : '#7fb3ea'))).join('')) + cat(S, { c: k < 0 ? '#fff1e6' : '#eaf1fd', t: -k * 0.14, eyes: k < 0 ? 'open' : 'happy' }) + S.s(star(34, -92, 17), GOLD)))
    + [[215, 640, 62, 20], [790, 540, 58, 200], [700, 868, 66, 80]].map(([x, y, r, a]) => g(x, y, r / 100, a, S.s('M0 0L96 -26A100 100 0 1 0 96 26Z', '#6fb592') + S.l('M0 0L-70 -40M0 0L-80 20M0 0L-20 78M0 0L10 -80', '#94cdab', 5))).join('') + flower(S, 236, 600, 34, '#fbc3d4', GOLD, 7) + flower(S, 672, 842, 32, '#ffffff', GOLD, 7) },
}
const ringPath = (r: number, n: number, k: number, ph: number) => 'M-20 -20L1020 -20L1020 1020L-20 1020Z' + curve(Array.from({ length: n * 4 }, (_, i): P => { const a = (i / (n * 4)) * Math.PI * 2, q = r + Math.sin(a * n + ph) * k; return [500 + Math.cos(a) * q, 500 + Math.sin(a) * q] }), true)

/** 小鎮 logo：茶茶坐在小鎮前面。App 圖示和海灘入口的招牌用同一張 */
const house = (x: number, y: number, s: number, roof: string, flip = false) => g(x, y, s, 0, S.s('M-92 0L-92 -128L92 -128L92 0Z', '#fff6e6') + S.s('M44 -190L44 -262L76 -262L76 -170Z', '#c98a68') + S.s('M-122 -112C-126 -122 -20 -236 0 -238C20 -236 126 -122 122 -112C80 -102 -80 -102 -122 -112Z', roof)
  + S.s(ell(0, -160, 19), '#fff0c4') + both((k) => S.s(`M${k * 46 - 24} -34L${k * 46 - 24} -72Q${k * 46} -98 ${k * 46 + 24} -72L${k * 46 + 24} -34Z`, '#ffd878')), flip)
const LOGO: Scene = { sky: '#a9e0d6', ring: '#7c4a4a', rings: ['#fff4de', '#fbd08f', '#ef8c78'], draw: () =>
  S.s(ell(500, 400, 250), '#ffeeb4') + S.s(cloud(250, 330, 150), '#f4fcf8') + S.s(cloud(770, 300, 130), '#f4fcf8')
  + hill(640, 22, '#cbe7a6', 0.6) + house(244, 690, 1.2, '#ee8673', true) + house(756, 690, 1.2, '#58b3a6') + hill(700, 20, '#a3d58d', 2.4)
  + g(500, 572, 2.6, 0, cat(S, { c: '#c98a56', c2: '#94592f', pat: 'tabby', over: S.s(ell(0, -44, 6.5, 10), '#fff8ec', { flat: true }) }) + S.s('M-88 38Q0 72 88 38L84 52Q0 88 -84 52Z', '#ec7a6c') + S.s(ell(0, 69, 15), '#f9c74f') + S.l('M-7 72L7 72', '#8a5a24', 3))
  + hill(806, 12, '#7dc27f', 1.2) + stem(262, 862, 50, 27, '#fff6ea') + stem(738, 862, 50, 27, '#f9a9bd') + flower(S, 368, 862, 21, '#ffd666', '#f08a5c') + flower(S, 632, 862, 21, '#fff6ea') + grass(316, 872, 0.9, '#57a56b') + grass(690, 872, 0.9, '#57a56b') }

/** 只有底圖；星星和連線由遊戲畫在上面（src/ui/StarChart.tsx） */
function paperSvg(c: Scene) {
  const R = c.rings ?? [mix(c.ring, c.sky, 0.42), mix(c.ring, c.sky, 0.18), c.ring]
  const ring = (r: number, n: number, k: number, ph: number, col: string) => `<path d="${ringPath(r, n, k, ph)}" fill="${col}" fill-rule="evenodd" stroke="${lite(col, 0.25)}" stroke-width="1.5" filter="url(#deep)"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="100%" height="100%"><defs>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="1.5" dy="4.5" stdDeviation="3.4" flood-color="${dark(c.ring, 0.4)}" flood-opacity="0.42"/></filter>
<filter id="deep" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="9" stdDeviation="10" flood-color="#1c1236" flood-opacity="0.5"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="4" result="n"/><feDiffuseLighting in="n" surfaceScale="0.9" lighting-color="#ffffff" result="l"><feDistantLight azimuth="225" elevation="58"/></feDiffuseLighting></filter></defs>
<rect width="1000" height="1000" fill="${c.sky}"/>${S.s(ell(500, 500, 366), lite(c.sky, 0.2))}${c.draw()}
${ring(424, 11, 11, 0.5, R[0])}${ring(452, 9, 13, 2, R[1])}${ring(482, 12, 10, 4, R[2])}
<rect width="1000" height="1000" filter="url(#grain)" style="mix-blend-mode:multiply" opacity="0.5"/></svg>`
}

/** 輸出成 public/zodiac/<id>.webp 用的圖（開發時在 ?clay 的主控台呼叫 zodiacPaper('leo')；'logo' 是小鎮 logo） */
export async function zodiacPaper(id: ZodiacId | 'logo', w = 960, type = 'image/webp') {
  const img = new Image(w, w)
  img.src = URL.createObjectURL(new Blob([paperSvg(id === 'logo' ? LOGO : SCENES[id]).replace('width="100%" height="100%"', `width="${w}" height="${w}"`)], { type: 'image/svg+xml' }))
  await img.decode()
  const c = document.createElement('canvas')
  c.width = c.height = w
  c.getContext('2d')!.drawImage(img, 0, 0, w, w)
  URL.revokeObjectURL(img.src)
  return c.toDataURL(type, 0.88)
}
