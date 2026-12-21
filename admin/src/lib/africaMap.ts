// Africa map data and projection shared by the admin map tools.
// The projection must match server/build-map.mjs and public/map-core.js.
export interface AfricaMap {
  projection: { R: number; lon0: number; lat0: number }
  countries: { code: string; name: string; africa: boolean; d: string; label: [number, number]; rank: number }[]
  lakes: string[]
  view: [number, number, number, number]
}

let cache: Promise<AfricaMap> | null = null
export function loadAfricaMap(): Promise<AfricaMap> {
  cache ??= fetch('/assets/africa-map.json').then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json() as Promise<AfricaMap>
  })
  cache.catch(() => { cache = null })
  return cache
}

const rad = Math.PI / 180
export function project(map: AfricaMap, lat: number, lng: number): [number, number] {
  const { R, lon0, lat0 } = map.projection
  const l = (lng - lon0) * rad, p = lat * rad, s0 = Math.sin(lat0 * rad), c0 = Math.cos(lat0 * rad)
  return [R * Math.cos(p) * Math.sin(l), -R * (c0 * Math.sin(p) - s0 * Math.cos(p) * Math.cos(l))]
}

export function unproject(map: AfricaMap, x: number, ySvg: number): { lat: number; lng: number } | null {
  const { R, lon0, lat0 } = map.projection
  const y = -ySvg, rho = Math.hypot(x, y)
  if (rho > R) return null
  if (rho === 0) return { lat: lat0, lng: lon0 }
  const c = Math.asin(rho / R), s0 = Math.sin(lat0 * rad), c0 = Math.cos(lat0 * rad)
  const lat = Math.asin(Math.cos(c) * s0 + (y * Math.sin(c) * c0) / rho) / rad
  const lng = lon0 + Math.atan2(x * Math.sin(c), rho * Math.cos(c) * c0 - y * Math.sin(c) * s0) / rad
  return { lat: Math.round(lat * 10000) / 10000, lng: Math.round(lng * 10000) / 10000 }
}

export const POINT_LIMITS = { latMin: -38, latMax: 38, lngMin: -26, lngMax: 60 }
export const validPoint = (lat?: number, lng?: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat! >= POINT_LIMITS.latMin && lat! <= POINT_LIMITS.latMax && lng! >= POINT_LIMITS.lngMin && lng! <= POINT_LIMITS.lngMax
