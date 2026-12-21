// Map maths for the safari map page. The projection must match server/build-map.mjs
// and admin/src/lib/africaMap.ts.
const smRad = Math.PI / 180
function smProjection({ R, lon0, lat0 }) {
  const s0 = Math.sin(lat0 * smRad), c0 = Math.cos(lat0 * smRad)
  return (lat, lng) => {
    const l = (lng - lon0) * smRad, p = lat * smRad
    return [R * Math.cos(p) * Math.sin(l), -R * (c0 * Math.sin(p) - s0 * Math.cos(p) * Math.cos(l))]
  }
}

// Smooth zoom and pan between two views [centreX, centreY, viewWidth] (van Wijk & Nuij).
function smZoomPath(p0, p1) {
  const rho = Math.SQRT2, [ux0, uy0, w0] = p0, [ux1, uy1, w1] = p1
  const dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy
  let at, S
  if (d2 < 1e-9) {
    S = Math.log(w1 / w0) / rho
    at = (t) => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)]
  } else {
    const d1 = Math.sqrt(d2)
    const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (2 * w0 * 2 * d1)
    const b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (2 * w1 * 2 * d1)
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1)
    S = (r1 - r0) / rho
    at = (t) => {
      const s = t * S, c = Math.cosh(r0)
      const u = (w0 / (2 * d1)) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0))
      return [ux0 + u * dx, uy0 + u * dy, (w0 * c) / Math.cosh(rho * s + r0)]
    }
  }
  at.duration = Math.min(1700, Math.max(450, Math.abs(S) * 1000))
  return at
}

// Greedy screen-space clustering. Items: { x, y, weight }. Highest weight anchors first.
function smCluster(items, radius, minSpacing = 0) {
  const order = [...items].sort((a, b) => b.weight - a.weight)
  const used = new Set(), groups = []
  for (const anchor of order) {
    if (used.has(anchor)) continue
    const members = [anchor]
    used.add(anchor)
    for (const other of order) {
      if (used.has(other) || Math.hypot(other.x - anchor.x, other.y - anchor.y) > radius) continue
      members.push(other)
      used.add(other)
    }
    groups.push(members)
  }
  // Two separate groups can have overlapping centres on a narrow screen.
  if (minSpacing) {
    const centres = groups.map(smCentre)
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const [x, y] = centres[i], [a, b] = centres[j]
        if (Math.hypot(x - a, y - b) >= minSpacing) continue
        groups[i].push(...groups.splice(j, 1)[0])
        centres[i] = smCentre(groups[i])
        centres.splice(j, 1)
        j = i
      }
    }
  }
  return groups
}
const smCentre = (group) => [
  group.reduce((s, g) => s + g.x, 0) / group.length,
  group.reduce((s, g) => s + g.y, 0) / group.length,
]

// Returns true when the box [x, y, w, h] overlaps none of the placed boxes, and records it.
const smOverlaps = (placed, [x, y, w, h]) => placed.some(([a, b, c, d]) => x < a + c && x + w > a && y < b + d && y + h > b)
function smPlaceBox(placed, box) {
  if (smOverlaps(placed, box)) return false
  placed.push(box)
  return true
}
