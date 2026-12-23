import * as THREE from 'three'
import { prizeById } from '../data/trophies'
import { toonMat } from '../scenes/common/materials'
import { ribbonColor, trophyParts } from '../scenes/common/trophyParts'

/** 產生配件模型；回傳的物件放在對應掛點（帽子：頭頂、臉：眼睛前、頸：胸前） */
export function buildAccessory(id: string): { obj: THREE.Object3D; dispose: () => void } {
  const g = new THREE.Group()
  const geoms: THREE.BufferGeometry[] = []
  const mats: THREE.Material[] = []
  const add = (geom: THREE.BufferGeometry, color: string, pos: [number, number, number], rot: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) => {
    const m = toonMat(color)
    geoms.push(geom)
    mats.push(m)
    const mesh = new THREE.Mesh(geom, m)
    mesh.position.set(...pos)
    mesh.rotation.set(...rot)
    mesh.scale.set(...scale)
    mesh.castShadow = true
    g.add(mesh)
    return mesh
  }

  // 賽車安全帽（不在衣櫃裡，只有開車時戴）：raceHelmet:#顏色。耳朵會從上面露出來
  if (id.startsWith('raceHelmet')) {
    const color = id.split(':')[1] ?? '#f6a9b8'
    add(new THREE.SphereGeometry(0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), color, [0, -0.13, -0.06], [-0.12, 0, 0], [1.02, 0.72, 1])
    add(new THREE.TorusGeometry(0.345, 0.03, 8, 32), '#fffaf0', [0, -0.13, -0.06], [Math.PI / 2 - 0.12, 0, 0])
    add(new THREE.SphereGeometry(0.348, 12, 12, Math.PI / 2 - 0.16, 0.32, 0, Math.PI / 2), '#fffaf0', [0, -0.13, -0.06], [-0.12, 0, 0], [1.02, 0.72, 1])
    add(new THREE.SphereGeometry(0.348, 12, 12, -Math.PI / 2 - 0.16, 0.32, 0, Math.PI / 2), '#fffaf0', [0, -0.13, -0.06], [-0.12, 0, 0], [1.02, 0.72, 1])
  }

  // 賽車獎牌：緞帶項圈，獎牌垂在胸前（獎牌的幾何和材質是共用的，不用釋放）
  const prize = prizeById(id)
  if (prize?.kind === 'medal') {
    add(new THREE.TorusGeometry(0.29, 0.018, 8, 56), ribbonColor(prize.track), [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
    const m = new THREE.Group()
    for (const [geo, mat] of trophyParts(prize.track, 'medal')) m.add(new THREE.Mesh(geo, mat))
    m.position.set(0, -0.057, 0.1)
    m.rotation.x = 0.25
    m.scale.setScalar(0.28)
    g.add(m)
  }

  switch (id) {
    case 'hatStraw':
      add(new THREE.CylinderGeometry(0.34, 0.34, 0.025, 28), '#e9c97a', [0, 0.02, 0])
      add(new THREE.CylinderGeometry(0.15, 0.17, 0.13, 20), '#e9c97a', [0, 0.09, 0])
      add(new THREE.CylinderGeometry(0.172, 0.172, 0.035, 20), '#d9534f', [0, 0.05, 0])
      g.rotation.x = -0.15
      break
    case 'hatBeanie':
      add(new THREE.SphereGeometry(0.24, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#6b9bd1', [0, -0.03, 0], [0, 0, 0], [1, 0.75, 1])
      add(new THREE.TorusGeometry(0.235, 0.035, 8, 24), '#4a78ad', [0, -0.03, 0], [Math.PI / 2, 0, 0])
      add(new THREE.SphereGeometry(0.06, 10, 8), '#ffffff', [0, 0.17, 0])
      break
    case 'hatBow':
      add(new THREE.ConeGeometry(0.07, 0.13, 10), '#f07ca0', [0.23, 0, 0.02], [0, 0, Math.PI / 2])
      add(new THREE.ConeGeometry(0.07, 0.13, 10), '#f07ca0', [0.37, 0, 0.02], [0, 0, -Math.PI / 2])
      add(new THREE.SphereGeometry(0.04, 10, 8), '#d95c84', [0.3, 0, 0.02])
      g.rotation.z = -0.3
      break
    case 'hatCrown': {
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16, 1, true), '#f2c33a', [0, 0.04, 0])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        add(new THREE.ConeGeometry(0.03, 0.08, 6), '#f2c33a', [Math.sin(a) * 0.12, 0.11, Math.cos(a) * 0.12])
      }
      add(new THREE.SphereGeometry(0.025, 8, 6), '#e0475b', [0, 0.05, 0.13])
      break
    }
    case 'hatBeret':
      add(new THREE.SphereGeometry(0.22, 20, 10), '#b04a5a', [0.04, 0.02, -0.02], [0, 0, -0.25], [1.1, 0.35, 1])
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), '#b04a5a', [0.06, 0.1, -0.02])
      break
    case 'hatSanta':
      add(new THREE.ConeGeometry(0.2, 0.36, 18), '#d6383f', [0, 0.16, -0.03], [-0.35, 0, 0])
      add(new THREE.TorusGeometry(0.2, 0.045, 8, 24), '#ffffff', [0, 0.0, 0], [Math.PI / 2, 0, 0])
      add(new THREE.SphereGeometry(0.055, 10, 8), '#ffffff', [0, 0.3, -0.17])
      break
    case 'hatBarista':
      add(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#7a4c36', [0, -0.02, 0], [0, 0, 0], [1, 0.55, 1])
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.015, 20, 1, false, -Math.PI / 2, Math.PI), '#5a3426', [0, -0.02, 0.08])
      add(new THREE.SphereGeometry(0.025, 8, 6), '#f6e3c8', [0, 0.1, 0])
      break
    case 'hatChef':
      add(new THREE.CylinderGeometry(0.15, 0.16, 0.18, 18), '#ffffff', [0, 0.06, 0])
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        add(new THREE.SphereGeometry(0.09, 10, 8), '#ffffff', [Math.sin(a) * 0.08, 0.18, Math.cos(a) * 0.08])
      }
      add(new THREE.SphereGeometry(0.1, 10, 8), '#ffffff', [0, 0.21, 0])
      break
    case 'hatCap':
      add(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#e9786a', [0, -0.02, 0], [0, 0, 0], [1, 0.6, 1])
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 20, 1, false, -Math.PI / 2, Math.PI), '#d9604f', [0, -0.02, 0.12])
      add(new THREE.SphereGeometry(0.025, 8, 6), '#fffaf0', [0, 0.1, 0])
      break
    case 'hatStar': {
      const sh = new THREE.Shape()
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5
        const r = i % 2 ? 0.045 : 0.1
        if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), '#f2c94c', [0.15, 0.03, 0.05], [0, 0, -0.3])
      break
    }
    case 'hatTowel':
      add(new THREE.BoxGeometry(0.26, 0.05, 0.2), '#ffffff', [0, 0.02, 0], [0, 0.3, 0])
      add(new THREE.BoxGeometry(0.26, 0.015, 0.03), '#8fc4f0', [0, 0.05, 0.05], [0, 0.3, 0])
      break
    case 'hatFisher':
      add(new THREE.CylinderGeometry(0.15, 0.18, 0.13, 20), '#c9b48a', [0, 0.05, 0])
      add(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 24), '#c9b48a', [0, -0.01, 0], [0.12, 0, 0])
      add(new THREE.CylinderGeometry(0.155, 0.155, 0.03, 20), '#6fa8d6', [0, 0.0, 0])
      break
    case 'neckCamera':
      add(new THREE.TorusGeometry(0.29, 0.016, 8, 56), '#3c4552', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.BoxGeometry(0.16, 0.1, 0.07), '#5d6a7a', [0, -0.1, 0.09], [0.25, 0, 0])
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 14), '#8fc4f0', [0, -0.1, 0.13], [Math.PI / 2 + 0.25, 0, 0])
      break
    case 'neckMoon': {
      add(new THREE.TorusGeometry(0.29, 0.01, 6, 56), '#f2c94c', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      const m = new THREE.Shape()
      m.absarc(0, 0, 0.05, 0.6, Math.PI * 2 - 0.6, false)
      m.absarc(0.03, 0, 0.04, Math.PI * 2 - 0.9, 0.9, true)
      add(new THREE.ExtrudeGeometry(m, { depth: 0.015, bevelEnabled: false }), '#f2c94c', [0, -0.08, 0.09], [0.25, 0, Math.PI / 2])
      break
    }
    case 'faceHeart':
      for (const sx of [-1, 1]) {
        const h = new THREE.Shape()
        h.moveTo(0, -0.06)
        h.bezierCurveTo(-0.09, 0, -0.05, 0.07, 0, 0.03)
        h.bezierCurveTo(0.05, 0.07, 0.09, 0, 0, -0.06)
        add(new THREE.ExtrudeGeometry(h, { depth: 0.012, bevelEnabled: false }), '#f29aa8', [sx * 0.115, 0, 0.03])
      }
      add(new THREE.BoxGeometry(0.08, 0.012, 0.012), '#e9786a', [0, 0.015, 0.035])
      break
    case 'hatFlash':
      // 髮箍上一顆小閃光燈
      add(new THREE.TorusGeometry(0.21, 0.02, 8, 28, Math.PI), '#e9786a', [0, -0.08, 0], [0, 0, 0], [1, 0.6, 1])
      add(new THREE.BoxGeometry(0.15, 0.1, 0.09), '#5d6a7a', [0, 0.09, 0])
      add(new THREE.BoxGeometry(0.12, 0.07, 0.02), '#fff3c4', [0, 0.09, 0.05])
      break
    case 'hatNightcap':
      // 深藍睡帽：帽尖往旁邊垂，掛一顆黃毛球
      add(new THREE.TorusGeometry(0.2, 0.045, 8, 24), '#f4ead4', [0, 0, 0], [Math.PI / 2, 0, 0])
      add(new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#5c6a9a', [0, 0, 0], [0, 0, 0], [1, 0.8, 1])
      add(new THREE.SphereGeometry(0.12, 16, 12), '#5c6a9a', [0.0, 0.1, 0])
      add(new THREE.ConeGeometry(0.12, 0.28, 16), '#5c6a9a', [0.13, 0.16, 0], [0, 0, -1.15])
      add(new THREE.SphereGeometry(0.055, 10, 8), '#f2c94c', [0.27, 0.21, 0])
      break
    case 'neckHappi':
      // 藍色短褂領口＋白邊
      add(new THREE.TorusGeometry(0.29, 0.035, 8, 56), '#5f7fb0', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      for (const sx of [-1, 1]) {
        add(new THREE.BoxGeometry(0.09, 0.2, 0.03), '#5f7fb0', [sx * 0.065, -0.11, 0.08], [0.25, 0, sx * 0.12])
        add(new THREE.BoxGeometry(0.022, 0.2, 0.034), '#ffffff', [sx * 0.022, -0.11, 0.083], [0.25, 0, sx * 0.12])
      }
      break
    case 'hatScoop':
      // 戴在頭上的小甜筒（倒著的餅乾筒＋兩球）
      add(new THREE.ConeGeometry(0.08, 0.18, 14), '#e3a35e', [0.06, 0.04, 0], [Math.PI, 0, -0.3])
      add(new THREE.SphereGeometry(0.09, 12, 10), '#f4a3b4', [0.09, 0.15, 0])
      add(new THREE.SphereGeometry(0.075, 12, 10), '#a8e0cc', [0.11, 0.26, 0])
      add(new THREE.SphereGeometry(0.025, 8, 6), '#d6383f', [0.12, 0.34, 0])
      break
    case 'hatBaker':
      // 米色頭巾＋後面打結
      add(new THREE.SphereGeometry(0.21, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#f3e2c0', [0, -0.03, 0], [0, 0, 0], [1, 0.6, 1])
      add(new THREE.TorusGeometry(0.205, 0.025, 8, 28), '#d9934a', [0, -0.03, 0], [Math.PI / 2, 0, 0])
      add(new THREE.SphereGeometry(0.045, 10, 8), '#f3e2c0', [-0.04, 0.0, -0.21])
      add(new THREE.SphereGeometry(0.045, 10, 8), '#f3e2c0', [0.04, 0.0, -0.21])
      break
    case 'neckFlorist': {
      // 一圈小花
      const cs = ['#f29aa8', '#ffd27a', '#ffffff', '#c9a4e8']
      add(new THREE.TorusGeometry(0.29, 0.018, 8, 56), '#7fbf68', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        // 與頸圈同樣傾斜（繞 x 軸轉 π/2-0.25）
        const t = Math.PI / 2 - 0.25
        const sy = Math.cos(a) * 0.17
        add(new THREE.SphereGeometry(0.038, 10, 8), cs[i % cs.length], [Math.sin(a) * 0.17, sy * Math.cos(t), sy * Math.sin(t) - 0.08])
      }
      break
    }
    case 'neckApron':
      add(new THREE.TorusGeometry(0.29, 0.02, 8, 56), '#3f9a6a', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.BoxGeometry(0.2, 0.22, 0.03), '#3f9a6a', [0, -0.12, 0.08], [0.25, 0, 0])
      add(new THREE.BoxGeometry(0.08, 0.05, 0.035), '#ffffff', [0, -0.1, 0.09], [0.25, 0, 0])
      break
    case 'neckBartender':
      add(new THREE.TorusGeometry(0.29, 0.025, 8, 56), '#ffffff', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.ConeGeometry(0.06, 0.1, 8), '#b8323a', [-0.055, -0.02, 0.07], [0, 0, -Math.PI / 2])
      add(new THREE.ConeGeometry(0.06, 0.1, 8), '#b8323a', [0.055, -0.02, 0.07], [0, 0, Math.PI / 2])
      add(new THREE.SphereGeometry(0.03, 8, 6), '#8a2028', [0, -0.02, 0.075])
      break
    case 'neckBell':
      add(new THREE.TorusGeometry(0.29, 0.022, 8, 56), '#d6383f', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.SphereGeometry(0.045, 12, 10), '#f2c33a', [0, -0.05, 0.08])
      break
    case 'neckBandana':
      add(new THREE.TorusGeometry(0.29, 0.025, 8, 56), '#3b7dc4', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.ConeGeometry(0.13, 0.18, 3), '#3b7dc4', [0, -0.09, 0.07], [0.35, 0, Math.PI], [1, 1, 0.3])
      break
    case 'neckBowtie':
      add(new THREE.ConeGeometry(0.06, 0.1, 8), '#2e2a2b', [-0.055, -0.02, 0.07], [0, 0, -Math.PI / 2])
      add(new THREE.ConeGeometry(0.06, 0.1, 8), '#2e2a2b', [0.055, -0.02, 0.07], [0, 0, Math.PI / 2])
      add(new THREE.SphereGeometry(0.03, 8, 6), '#2e2a2b', [0, -0.02, 0.075])
      break
    case 'faceGlasses':
      for (const sx of [-1, 1]) add(new THREE.TorusGeometry(0.07, 0.012, 6, 20), '#5a3b2e', [sx * 0.115, 0, 0.03])
      add(new THREE.BoxGeometry(0.09, 0.015, 0.015), '#5a3b2e', [0, 0.01, 0.03])
      break
    case 'faceSunglasses':
      for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 18), '#1f1f24', [sx * 0.115, 0, 0.035], [Math.PI / 2, 0, 0])
      add(new THREE.BoxGeometry(0.1, 0.018, 0.018), '#1f1f24', [0, 0.02, 0.035])
      break
    // ---------- 一週輪替的穿戴 ----------
    case 'hatFlowerCrown': {
      const cs = ['#f29aa8', '#ffd27a', '#ffffff', '#c9a4e8', '#f7b58c']
      add(new THREE.TorusGeometry(0.2, 0.022, 8, 28), '#7fbf68', [0, 0, 0], [Math.PI / 2, 0, 0])
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        add(new THREE.SphereGeometry(0.05, 10, 8), cs[i % cs.length], [Math.sin(a) * 0.2, 0.025, Math.cos(a) * 0.2], [0, 0, 0], [1, 0.8, 1])
        add(new THREE.SphereGeometry(0.02, 8, 6), '#f2b84b', [Math.sin(a) * 0.235, 0.055, Math.cos(a) * 0.235])
      }
      break
    }
    case 'hatStrawberry':
      add(new THREE.SphereGeometry(0.21, 20, 14), '#ee6a6a', [0, 0.06, 0], [0, 0, 0], [1, 0.85, 1])
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        add(new THREE.SphereGeometry(0.016, 6, 5), '#fbe3a0', [Math.sin(a) * 0.2, i % 2 ? 0.1 : 0, Math.cos(a) * 0.2])
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        add(new THREE.SphereGeometry(0.07, 10, 6), '#6fae4f', [Math.sin(a) * 0.08, 0.22, Math.cos(a) * 0.08], [Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5], [1, 0.25, 1])
      }
      add(new THREE.CylinderGeometry(0.014, 0.018, 0.1, 8), '#5f9e48', [0, 0.28, 0], [0, 0, 0.2])
      break
    case 'hatSprout':
      add(new THREE.CylinderGeometry(0.014, 0.018, 0.16, 8), '#7fbf68', [0, 0.07, 0])
      for (const sx of [-1, 1]) add(new THREE.SphereGeometry(0.085, 14, 8), '#8fd06b', [sx * 0.08, 0.17, 0], [0, 0, sx * 0.45], [1, 0.3, 0.6])
      break
    case 'hatBunny':
      add(new THREE.TorusGeometry(0.22, 0.02, 8, 28, Math.PI), '#ffffff', [0, -0.08, 0], [0, 0, 0], [1, 0.6, 1])
      for (const sx of [-1, 1]) {
        add(new THREE.SphereGeometry(0.07, 14, 12), '#ffffff', [sx * 0.08, 0.2, 0], [0, 0, sx * -0.16], [0.85, 2.6, 0.5])
        add(new THREE.SphereGeometry(0.045, 12, 10), '#f8bcc4', [sx * 0.08, 0.2, 0.025], [0, 0, sx * -0.16], [0.8, 2.9, 0.4])
      }
      break
    case 'hatTop':
      add(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 28), '#4a4458', [0, 0, 0])
      add(new THREE.CylinderGeometry(0.17, 0.15, 0.24, 24), '#4a4458', [0, 0.13, 0])
      add(new THREE.CylinderGeometry(0.16, 0.158, 0.05, 24), '#ef8f9f', [0, 0.04, 0])
      g.rotation.z = -0.12
      break
    case 'hatParty':
      add(new THREE.ConeGeometry(0.14, 0.32, 20), '#8fb8dc', [0, 0.14, 0])
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4
        const h = 0.02 + i * 0.028
        const r = 0.14 * (1 - (h + 0.02) / 0.32)
        add(new THREE.SphereGeometry(0.02, 8, 6), ['#f2c94c', '#ef8f9f', '#ffffff'][i % 3], [Math.sin(a) * r, h, Math.cos(a) * r])
      }
      add(new THREE.SphereGeometry(0.05, 10, 8), '#f2c94c', [0, 0.31, 0])
      break
    case 'hatWizard':
      add(new THREE.CylinderGeometry(0.32, 0.32, 0.025, 28), '#6a63a8', [0, 0, 0])
      add(new THREE.ConeGeometry(0.18, 0.26, 20), '#6a63a8', [0, 0.13, 0])
      add(new THREE.ConeGeometry(0.1, 0.22, 16), '#6a63a8', [0.05, 0.28, -0.02], [0, 0, -0.55])
      add(new THREE.CylinderGeometry(0.178, 0.185, 0.04, 22), '#f2c94c', [0, 0.03, 0])
      add(new THREE.OctahedronGeometry(0.024), '#ffe9a0', [0.05, 0.12, 0.13])
      add(new THREE.OctahedronGeometry(0.024), '#ffe9a0', [-0.1, 0.1, 0.08])
      add(new THREE.OctahedronGeometry(0.024), '#ffe9a0', [0, 0.2, 0.09])
      break
    case 'hatDuck':
      add(new THREE.SphereGeometry(0.12, 16, 12), '#f7d65a', [0, 0.07, -0.01], [0, 0, 0], [1, 0.75, 1.2])
      add(new THREE.SphereGeometry(0.085, 14, 12), '#f7d65a', [0, 0.18, 0.07])
      add(new THREE.SphereGeometry(0.035, 10, 8), '#f29a2e', [0, 0.17, 0.155], [0, 0, 0], [1.2, 0.5, 1])
      add(new THREE.ConeGeometry(0.05, 0.1, 10), '#f7d65a', [0, 0.11, -0.16], [-1.0, 0, 0])
      for (const sx of [-1, 1]) {
        add(new THREE.SphereGeometry(0.014, 8, 6), '#3a2723', [sx * 0.04, 0.2, 0.14])
        add(new THREE.SphereGeometry(0.06, 10, 8), '#f2c93a', [sx * 0.11, 0.08, -0.02], [0, 0, 0], [0.4, 0.7, 1.2])
      }
      break
    case 'hatFrog':
      add(new THREE.SphereGeometry(0.23, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#8fcf74', [0, -0.03, 0], [0, 0, 0], [1, 0.75, 1])
      add(new THREE.TorusGeometry(0.23, 0.025, 8, 28), '#78bb5e', [0, -0.03, 0], [Math.PI / 2, 0, 0])
      for (const sx of [-1, 1]) {
        add(new THREE.SphereGeometry(0.06, 14, 12), '#8fcf74', [sx * 0.1, 0.15, 0.06])
        add(new THREE.SphereGeometry(0.042, 12, 10), '#ffffff', [sx * 0.1, 0.16, 0.09])
        add(new THREE.SphereGeometry(0.02, 10, 8), '#3a2723', [sx * 0.1, 0.165, 0.125])
      }
      break
    case 'hatNurse':
      add(new THREE.CylinderGeometry(0.17, 0.14, 0.12, 22), '#ffffff', [0, 0.06, 0], [0, 0, 0], [1.1, 1, 0.8])
      add(new THREE.BoxGeometry(0.08, 0.026, 0.02), '#ef7a84', [0, 0.065, 0.128], [0.2, 0, 0])
      add(new THREE.BoxGeometry(0.026, 0.08, 0.02), '#ef7a84', [0, 0.065, 0.13], [0.2, 0, 0])
      break
    case 'neckScarf':
      add(new THREE.TorusGeometry(0.29, 0.045, 10, 56), '#ef9d8a', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.BoxGeometry(0.09, 0.24, 0.04), '#ef9d8a', [0.07, -0.14, 0.1], [0.25, 0, 0.12])
      for (const y of [-0.1, -0.18]) add(new THREE.BoxGeometry(0.094, 0.03, 0.045), '#fff4e2', [0.07 - (y + 0.14) * 0.12, y, 0.1 + (y + 0.14) * 0.25], [0.25, 0, 0.12])
      break
    case 'neckPearl':
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2
        const t = Math.PI / 2 - 0.25
        const sy = Math.cos(a) * 0.295
        add(new THREE.SphereGeometry(0.03, 10, 8), '#fffaf2', [Math.sin(a) * 0.295, sy * Math.cos(t) - 0.03, sy * Math.sin(t) - 0.22])
      }
      break
    case 'neckTie':
      add(new THREE.TorusGeometry(0.29, 0.018, 8, 56), '#ffffff', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.SphereGeometry(0.035, 10, 8), '#5f8fbc', [0, -0.03, 0.085])
      add(new THREE.BoxGeometry(0.07, 0.17, 0.025), '#5f8fbc', [0, -0.13, 0.08], [0.25, 0, 0])
      for (const y of [-0.09, -0.15]) add(new THREE.BoxGeometry(0.074, 0.02, 0.03), '#f2c94c', [0, y, 0.08 + (y + 0.13) * 0.25], [0.25, 0, 0.25])
      break
    case 'neckRibbon':
      add(new THREE.TorusGeometry(0.29, 0.022, 8, 56), '#f29aa8', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      for (const sx of [-1, 1]) {
        add(new THREE.SphereGeometry(0.08, 14, 10), '#f29aa8', [sx * 0.1, -0.02, 0.09], [0, 0, sx * 0.3], [1.15, 0.75, 0.45])
        add(new THREE.BoxGeometry(0.05, 0.14, 0.02), '#ef8798', [sx * 0.05, -0.12, 0.09], [0.2, 0, sx * 0.3])
      }
      add(new THREE.SphereGeometry(0.036, 10, 8), '#e0708a', [0, -0.02, 0.11])
      break
    case 'neckWhistle':
      add(new THREE.TorusGeometry(0.29, 0.014, 8, 56), '#5f8fbc', [0, -0.03, -0.225], [Math.PI / 2 - 0.25, 0, 0])
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.045, 16), '#f29a2e', [0, -0.1, 0.1], [Math.PI / 2, 0, 0])
      add(new THREE.BoxGeometry(0.09, 0.03, 0.04), '#f29a2e', [0.055, -0.075, 0.1])
      break
    case 'faceStar':
      for (const sx of [-1, 1]) {
        const s = new THREE.Shape()
        for (let i = 0; i < 10; i++) {
          const a = Math.PI / 2 + (i * Math.PI) / 5
          const r = i % 2 ? 0.045 : 0.088
          if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
          else s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        }
        add(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), '#f2c94c', [sx * 0.115, 0, 0.03])
      }
      add(new THREE.BoxGeometry(0.08, 0.012, 0.012), '#d9a441', [0, 0.015, 0.035])
      break
    case 'faceMonocle':
      add(new THREE.TorusGeometry(0.075, 0.013, 8, 24), '#d9a441', [0.115, 0, 0.035])
      for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.01, 6, 5), '#d9a441', [0.185 + i * 0.008, -0.04 - i * 0.026, 0.02 - i * 0.008])
      break
    case 'faceMask':
      add(new THREE.SphereGeometry(0.12, 20, 12), '#ffffff', [0, -0.1, 0.04], [0, 0, 0], [1.15, 0.62, 0.55])
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.14, 0.012, 0.012), '#cfd8de', [sx * 0.18, -0.08, 0], [0, sx * 0.7, sx * 0.15])
      add(new THREE.TorusGeometry(0.03, 0.007, 6, 14, Math.PI), '#ef8f9f', [0, -0.1, 0.108], [0, 0, Math.PI])
      break
    case 'faceGoggles':
      for (const sx of [-1, 1]) {
        add(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 22), '#ef8f5a', [sx * 0.11, 0, 0.03], [Math.PI / 2, 0, 0])
        add(new THREE.CylinderGeometry(0.066, 0.066, 0.045, 22), '#a9dcee', [sx * 0.11, 0, 0.033], [Math.PI / 2, 0, 0])
      }
      add(new THREE.BoxGeometry(0.06, 0.03, 0.03), '#ef8f5a', [0, 0.01, 0.035])
      break
  }
  return { obj: g, dispose: () => (geoms.forEach((x) => x.dispose()), mats.forEach((x) => x.dispose())) }
}
