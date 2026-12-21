// 等高線：在格點上用 marching squares 找 f(x, z) = level 的那一圈（給形狀不規則、不能從中心往外找的海岸線用）

export interface LoopPt {
  x: number
  z: number
  /** 往 f 變大（往海）的方向 */
  nx: number
  nz: number
}

/**
 * 回傳最長的那一圈，點和點大約相隔 spacing。
 * f 在 box 外面必須是 > level（陸地被海包住），否則線會斷掉。
 */
export function contourLoop(f: (x: number, z: number) => number, box: [number, number, number, number], step: number, level = 0, spacing = 1): LoopPt[] {
  const [x0, x1, z0, z1] = box
  const nx = Math.ceil((x1 - x0) / step)
  const nz = Math.ceil((z1 - z0) / step)
  const v = new Float32Array((nx + 1) * (nz + 1))
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f(x0 + i * step, z0 + j * step) - level
  const at = (i: number, j: number) => v[j * (nx + 1) + i]
  // 每條格線上的交點用「邊的 id」當 key，相鄰格子共用同一點，才串得起來
  const edgePt = new Map<number, [number, number]>()
  const hId = (i: number, j: number) => (j * (nx + 1) + i) * 2
  const vId = (i: number, j: number) => (j * (nx + 1) + i) * 2 + 1
  const cross = (id: number, ax: number, az: number, bx: number, bz: number, a: number, b: number) => {
    if (!edgePt.has(id)) {
      const t = a / (a - b)
      edgePt.set(id, [ax + (bx - ax) * t, az + (bz - az) * t])
    }
    return id
  }
  const next = new Map<number, number[]>()
  const link = (a: number, b: number) => {
    next.set(a, [...(next.get(a) ?? []), b])
    next.set(b, [...(next.get(b) ?? []), a])
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const X = x0 + i * step, Z = z0 + j * step
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1)
      const hits: number[] = []
      if (a < 0 !== b < 0) hits.push(cross(hId(i, j), X, Z, X + step, Z, a, b))
      if (b < 0 !== c < 0) hits.push(cross(vId(i + 1, j), X + step, Z, X + step, Z + step, b, c))
      if (d < 0 !== c < 0) hits.push(cross(hId(i, j + 1), X, Z + step, X + step, Z + step, d, c))
      if (a < 0 !== d < 0) hits.push(cross(vId(i, j), X, Z, X, Z + step, a, d))
      if (hits.length === 2) link(hits[0], hits[1])
      else if (hits.length === 4) {
        // 鞍點：看中心是陸地還是海決定怎麼接
        const center = (a + b + c + d) / 4
        if (center < 0 === a < 0) (link(hits[0], hits[1]), link(hits[2], hits[3]))
        else (link(hits[0], hits[3]), link(hits[1], hits[2]))
      }
    }
  }
  // 串成一圈一圈，留最長的
  const seen = new Set<number>()
  let best: number[] = []
  for (const start of next.keys()) {
    if (seen.has(start)) continue
    const loop = [start]
    seen.add(start)
    let prev = -1
    let cur = start
    for (;;) {
      const nb = (next.get(cur) ?? []).find((n) => n !== prev && !seen.has(n))
      if (nb === undefined) break
      seen.add(nb)
      loop.push(nb)
      prev = cur
      cur = nb
    }
    if (loop.length > best.length) best = loop
  }
  // 等距重新取樣，再用梯度算法線
  const raw = best.map((id) => edgePt.get(id)!)
  const out: LoopPt[] = []
  let carry = 0
  for (let k = 0; k < raw.length; k++) {
    const [ax, az] = raw[k]
    const [bx, bz] = raw[(k + 1) % raw.length]
    const len = Math.hypot(bx - ax, bz - az)
    let t = carry
    while (t < len) {
      const x = ax + ((bx - ax) * t) / len
      const z = az + ((bz - az) * t) / len
      const e = 0.2
      const gx = f(x + e, z) - f(x - e, z)
      const gz = f(x, z + e) - f(x, z - e)
      const l = Math.hypot(gx, gz) || 1
      out.push({ x, z, nx: gx / l, nz: gz / l })
      t += spacing
    }
    carry = t - len
  }
  return out
}
