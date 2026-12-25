import { ALL_AFRICAN_COUNTRIES } from './africanCountries'

export interface AfricaMapData {
  projection: { R: number; lon0: number; lat0: number }
  countries: {
    code: string
    name: string
    africa: boolean
    d: string
    label: [number, number]
    rank: number
  }[]
  lakes: string[]
  view: [number, number, number, number]
  oceans?: [string, [number, number]][]
}

export type ScreenBox = [number, number, number, number]

export interface ZoomPathFn {
  (t: number): [number, number, number]
  duration: number
}

let mapCache: Promise<AfricaMapData> | null = null

export function loadAfricaMap(): Promise<AfricaMapData> {
  mapCache ??= fetch('/assets/africa-map.json').then((r) => {
    if (!r.ok) throw new Error('Failed to load Africa map data')
    return r.json() as Promise<AfricaMapData>
  })
  mapCache.catch(() => {
    mapCache = null
  })
  return mapCache
}

const RAD = Math.PI / 180

export function projectPoint(map: AfricaMapData, lat: number, lng: number): [number, number] {
  const { R, lon0, lat0 } = map.projection
  const l = (lng - lon0) * RAD
  const p = lat * RAD
  const s0 = Math.sin(lat0 * RAD)
  const c0 = Math.cos(lat0 * RAD)
  return [
    R * Math.cos(p) * Math.sin(l),
    -R * (c0 * Math.sin(p) - s0 * Math.cos(p) * Math.cos(l)),
  ]
}

export function unprojectPoint(map: AfricaMapData, x: number, ySvg: number): { lat: number; lng: number } | null {
  const { R, lon0, lat0 } = map.projection
  const y = -ySvg
  const rho = Math.hypot(x, y)
  if (rho > R) return null
  if (rho === 0) return { lat: lat0, lng: lon0 }
  const c = Math.asin(rho / R)
  const s0 = Math.sin(lat0 * RAD)
  const c0 = Math.cos(lat0 * RAD)
  const lat = Math.asin(Math.cos(c) * s0 + (y * Math.sin(c) * c0) / rho) / RAD
  const lng = lon0 + Math.atan2(x * Math.sin(c), rho * Math.cos(c) * c0 - y * Math.sin(c) * s0) / RAD
  return {
    lat: Math.round(lat * 1000) / 1000,
    lng: Math.round(lng * 1000) / 1000,
  }
}

/**
 * Smooth zoom and pan between two views [centreX, centreY, viewWidth]
 * following van Wijk & Nuij's optimal zoom-and-pan path.
 */
export function smZoomPath(
  p0: [number, number, number],
  p1: [number, number, number],
): ZoomPathFn {
  const rho = Math.SQRT2
  const [ux0, uy0, rawW0] = p0
  const [ux1, uy1, rawW1] = p1
  const w0 = Math.max(1e-6, rawW0)
  const w1 = Math.max(1e-6, rawW1)
  const dx = ux1 - ux0
  const dy = uy1 - uy0
  const d2 = dx * dx + dy * dy

  let fn: (t: number) => [number, number, number]
  let S: number

  if (d2 < 1e-9) {
    S = Math.log(w1 / w0) / rho
    fn = (t: number): [number, number, number] => [
      ux0 + t * dx,
      uy0 + t * dy,
      w0 * Math.exp(rho * t * S),
    ]
  } else {
    const d1 = Math.sqrt(d2)
    const b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (2 * w0 * 2 * d1)
    const b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (2 * w1 * 2 * d1)
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0)
    const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1)
    S = (r1 - r0) / rho
    fn = (t: number): [number, number, number] => {
      const s = t * S
      const c = Math.cosh(r0)
      const u = (w0 / (2 * d1)) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0))
      return [ux0 + u * dx, uy0 + u * dy, (w0 * c) / Math.cosh(rho * s + r0)]
    }
  }

  const at = fn as ZoomPathFn
  at.duration = Math.min(1700, Math.max(450, Math.abs(S) * 1000))
  return at
}

export function smCentre(group: { x: number; y: number }[]): [number, number] {
  if (group.length === 0) return [0, 0]
  return [
    group.reduce((sum, item) => sum + item.x, 0) / group.length,
    group.reduce((sum, item) => sum + item.y, 0) / group.length,
  ]
}

/**
 * Greedy screen-space clustering. Highest weight anchors first.
 * When minSpacing > 0, merges adjacent clusters whose centres fall too close together.
 */
export function smCluster<T extends { x: number; y: number; weight: number }>(
  items: T[],
  radius: number,
  minSpacing = 0,
): T[][] {
  const order = [...items].sort((a, b) => b.weight - a.weight)
  const used = new Set<T>()
  const groups: T[][] = []

  for (const anchor of order) {
    if (used.has(anchor)) continue
    const members: T[] = [anchor]
    used.add(anchor)
    for (const other of order) {
      if (used.has(other) || Math.hypot(other.x - anchor.x, other.y - anchor.y) > radius) continue
      members.push(other)
      used.add(other)
    }
    groups.push(members)
  }

  if (minSpacing > 0) {
    const centres = groups.map(smCentre)
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const [x, y] = centres[i]
        const [a, b] = centres[j]
        if (Math.hypot(x - a, y - b) >= minSpacing) continue
        const merged = groups.splice(j, 1)[0]
        if (merged) groups[i].push(...merged)
        centres[i] = smCentre(groups[i])
        centres.splice(j, 1)
        j = i
      }
    }
  }

  return groups
}

export function smOverlaps(placed: ScreenBox[], box: ScreenBox): boolean {
  const [x, y, w, h] = box
  return placed.some(([a, b, c, d]) => x < a + c && x + w > a && y < b + d && y + h > b)
}

export function smPlaceBox(placed: ScreenBox[], box: ScreenBox): boolean {
  if (smOverlaps(placed, box)) return false
  placed.push(box)
  return true
}

export const COUNTRY_NAMES: Record<string, string> = Object.fromEntries(
  ALL_AFRICAN_COUNTRIES.map((c) => [c.slug, c.name]),
)

export const COUNTRY_ISO: Record<string, string> = Object.fromEntries(
  ALL_AFRICAN_COUNTRIES.map((c) => [c.slug, c.iso3]),
)

/**
 * Computes the projected SVG bounding box [minX, minY, width, height] from an SVG path string.
 */
export function computePathBounds(d: string): [number, number, number, number] | null {
  const nums = d.match(/-?\d+(?:\.\d+)?/g)
  if (!nums || nums.length < 4) return null
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i])
    const y = Number(nums[i + 1])
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null
  return [minX, minY, Math.max(100, maxX - minX), Math.max(100, maxY - minY)]
}

export function computeCountryViewBox(
  map: AfricaMapData,
  iso3: string,
  paddingFactor = 0.28,
): { viewBox: string; width: number; cx: number; cy: number } | null {
  const country = map.countries.find((c) => c.code === iso3)
  if (!country) return null
  const bounds = computePathBounds(country.d)
  if (!bounds) return null
  const [minX, minY, w, h] = bounds
  const span = Math.max(w, h, 900)
  const pad = span * paddingFactor
  const boxW = Math.max(w + pad * 2, 1600)
  const boxH = Math.max(h + pad * 2, 1500)
  const size = Math.max(boxW, boxH)
  const cx = minX + w / 2
  const cy = minY + h / 2
  const vx = Math.round(cx - size / 2)
  const vy = Math.round(cy - size / 2)
  const vw = Math.round(size)
  return {
    viewBox: `${vx} ${vy} ${vw} ${vw}`,
    width: vw,
    cx,
    cy,
  }
}

export function formatCoords(lat?: number, lng?: number): string {
  if (typeof lat !== 'number' || typeof lng !== 'number') return 'East & Southern Africa'
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lng >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lng).toFixed(2)}°${ew}`
}
