import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

export const RELIEF_RENDER_VERSION = 'v1'
export const RELIEF_WIDTH = 900
export const RELIEF_HEIGHT = 600

export interface NormalizedReliefParams {
  west: number
  east: number
  centerLat: number
}

interface GeoPoint {
  lat: number
  lng: number
}

interface ParsedAfricaGeo {
  countries: GeoPoint[][][]
  lakes: GeoPoint[][][]
}

interface RawAfricaJson {
  projection: { R: number; lon0: number; lat0: number }
  countries: { code: string; d: string }[]
  lakes: string[]
}

const RAD = Math.PI / 180
const MAX_TILES = 36
const FETCH_CONCURRENCY = 6

// Hypsometric palette tuned to match static Nashivai relief maps (north.webp, tanzania.webp)
const ELEV_STOPS: readonly (readonly [number, number, number, number])[] = [
  [-50, 236, 229, 200],
  [0, 237, 231, 204],
  [350, 234, 228, 199],
  [850, 230, 226, 199],
  [1450, 223, 226, 200],
  [2000, 204, 217, 187],
  [2800, 187, 204, 174],
  [3700, 207, 215, 195],
  [4800, 236, 239, 230],
  [6000, 248, 249, 245],
]

const mercY = (lat: number) => (Math.asinh(Math.tan(lat * RAD)) * 180) / Math.PI

const quantize = (v: number) => Math.round(v * 20) / 20

/**
 * Validates and quantizes query parameters to the Africa + surrounding islands envelope
 * to prevent open-proxy abuse and cache fragmentation.
 */
export function normalizeReliefParams(
  rawWest: string | null,
  rawEast: string | null,
  rawCenterLat: string | null,
): NormalizedReliefParams | null {
  const w = Number(rawWest)
  const e = Number(rawEast)
  const c = Number(rawCenterLat)
  if (!Number.isFinite(w) || !Number.isFinite(e) || !Number.isFinite(c)) return null

  const west = quantize(w)
  const east = quantize(e)
  const centerLat = quantize(c)
  const span = east - west

  if (west < -30 || east > 70 || span < 0.5 || span > 75 || centerLat < -45 || centerLat > 45) {
    return null
  }
  return { west, east, centerLat }
}

export function buildReliefCacheKey(p: NormalizedReliefParams): string {
  return `${RELIEF_RENDER_VERSION}_w${p.west.toFixed(2)}_e${p.east.toFixed(2)}_c${p.centerLat.toFixed(2)}`
}

declare global {
  var __nashivaiParsedAfricaGeo: ParsedAfricaGeo | undefined
}

function unprojectOrtho(
  proj: { R: number; lon0: number; lat0: number },
  x: number,
  ySvg: number,
): GeoPoint | null {
  const { R, lon0, lat0 } = proj
  const y = -ySvg
  const rho = Math.hypot(x, y)
  if (rho >= R) return null
  if (rho === 0) return { lat: lat0, lng: lon0 }
  const c = Math.asin(rho / R)
  const s0 = Math.sin(lat0 * RAD)
  const c0 = Math.cos(lat0 * RAD)
  const lat = Math.asin(Math.cos(c) * s0 + (y * Math.sin(c) * c0) / rho) / RAD
  const lng = lon0 + Math.atan2(x * Math.sin(c), rho * Math.cos(c) * c0 - y * Math.sin(c) * s0) / RAD
  return { lat, lng }
}

function parseOrthoPathToRings(
  proj: { R: number; lon0: number; lat0: number },
  d: string,
): GeoPoint[][] {
  const tokens = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g)
  if (!tokens) return []
  const rings: GeoPoint[][] = []
  let ring: GeoPoint[] = []
  let cx = 0
  let cy = 0
  let sx = 0
  let sy = 0
  let cmd = ''
  let i = 0
  while (i < tokens.length) {
    const t = tokens[i]
    if (/^[a-zA-Z]$/.test(t)) {
      cmd = t
      i++
      if (cmd === 'z' || cmd === 'Z') {
        if (ring.length >= 3) rings.push(ring)
        ring = []
        cx = sx
        cy = sy
      }
      continue
    }
    const x = Number(tokens[i])
    const y = Number(tokens[i + 1])
    i += 2
    if (cmd === 'M') {
      if (ring.length >= 3) rings.push(ring)
      ring = []
      cx = x
      cy = y
      sx = x
      sy = y
      cmd = 'L'
    } else if (cmd === 'm') {
      if (ring.length >= 3) rings.push(ring)
      ring = []
      cx += x
      cy += y
      sx = cx
      sy = cy
      cmd = 'l'
    } else if (cmd === 'L') {
      cx = x
      cy = y
    } else if (cmd === 'l') {
      cx += x
      cy += y
    }
    const geo = unprojectOrtho(proj, cx, cy)
    if (geo) ring.push(geo)
  }
  if (ring.length >= 3) rings.push(ring)
  return rings
}

function loadAfricaGeo(): ParsedAfricaGeo {
  if (globalThis.__nashivaiParsedAfricaGeo) return globalThis.__nashivaiParsedAfricaGeo
  const candidates = [
    resolve(process.cwd(), 'public', 'assets', 'africa-map.json'),
    resolve(process.cwd(), 'web', 'public', 'assets', 'africa-map.json'),
  ]
  const found = candidates.find((p) => existsSync(p))
  if (!found) {
    return { countries: [], lakes: [] }
  }
  const raw = JSON.parse(readFileSync(found, 'utf8')) as RawAfricaJson
  const parsed: ParsedAfricaGeo = {
    countries: raw.countries.map((c) => parseOrthoPathToRings(raw.projection, c.d)),
    lakes: raw.lakes.map((d) => parseOrthoPathToRings(raw.projection, d)),
  }
  globalThis.__nashivaiParsedAfricaGeo = parsed
  return parsed
}

function projectRingsToPath(rings: GeoPoint[][], west: number, span: number, cMerc: number): string {
  let out = ''
  for (const ring of rings) {
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    const pts: string[] = []
    for (const p of ring) {
      const x = ((p.lng - west) / span) * RELIEF_WIDTH
      const y = 300 + ((cMerc - mercY(p.lat)) / span) * RELIEF_WIDTH
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
    }
    if (maxX < -60 || minX > RELIEF_WIDTH + 60 || maxY < -60 || minY > RELIEF_HEIGHT + 60) {
      continue
    }
    out += `M${pts.join('L')}Z`
  }
  return out
}

function buildOverlayPaths(params: NormalizedReliefParams) {
  const geo = loadAfricaGeo()
  const span = params.east - params.west
  const cMerc = mercY(params.centerLat)
  let countriesD = ''
  for (const rings of geo.countries) {
    countriesD += projectRingsToPath(rings, params.west, span, cMerc)
  }
  let lakesD = ''
  for (const rings of geo.lakes) {
    lakesD += projectRingsToPath(rings, params.west, span, cMerc)
  }
  return { countriesD, lakesD }
}

function sampleLandColor(h: number): [number, number, number] {
  if (h <= ELEV_STOPS[0][0]) return [ELEV_STOPS[0][1], ELEV_STOPS[0][2], ELEV_STOPS[0][3]]
  for (let i = 1; i < ELEV_STOPS.length; i++) {
    const [h1, r1, g1, b1] = ELEV_STOPS[i]
    if (h <= h1) {
      const [h0, r0, g0, b0] = ELEV_STOPS[i - 1]
      const t = (h - h0) / (h1 - h0)
      return [r0 + (r1 - r0) * t, g0 + (g1 - g0) * t, b0 + (b1 - b0) * t]
    }
  }
  const last = ELEV_STOPS[ELEV_STOPS.length - 1]
  return [last[1], last[2], last[3]]
}

function sampleOceanColor(h: number): [number, number, number] {
  const depth = Math.min(1, Math.max(0, -h / 4200))
  return [154 - depth * 22, 198 - depth * 16, 222 - depth * 8]
}

function chooseZoom(spanDeg: number): number {
  const ideal = Math.log2((360 * RELIEF_WIDTH) / (spanDeg * 256))
  let z = Math.max(3, Math.min(10, Math.round(ideal)))
  // Keep tile grid compact for predictable latency
  while (z > 3) {
    const n = 2 ** z
    const approxCols = Math.ceil((spanDeg / 360) * n) + 1
    const approxRows = Math.ceil(((spanDeg * 0.67) / 360) * n) + 1
    if (approxCols * approxRows <= MAX_TILES) break
    z--
  }
  return z
}

async function fetchTerrariumTile(z: number, x: number, y: number) {
  const urls = [
    `https://elevation-tiles-prod.s3.amazonaws.com/terrarium/${z}/${x}/${y}.png`,
    `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
  ]
  let lastErr: unknown = null
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.timeout(6500),
      })
      if (!res.ok) throw new Error(`Terrarium HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true })
      return { data, channels: info.channels }
    } catch (err) {
      lastErr = err
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Terrarium tile fetch failed')
}

async function fetchTilesBounded(z: number, coords: { tx: number; ty: number }[]) {
  const out: { tx: number; ty: number; data: Buffer; channels: number }[] = []
  for (let i = 0; i < coords.length; i += FETCH_CONCURRENCY) {
    const slice = coords.slice(i, i + FETCH_CONCURRENCY)
    const batch = await Promise.all(
      slice.map(async ({ tx, ty }) => ({ tx, ty, ...(await fetchTerrariumTile(z, tx, ty)) })),
    )
    out.push(...batch)
  }
  return out
}

async function renderFallbackVectorWebp(countriesD: string, lakesD: string): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" viewBox="0 0 ${RELIEF_WIDTH} ${RELIEF_HEIGHT}">
    <rect width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" fill="#94C5DF"/>
    <path d="${countriesD}" fill="#EAE3C8" stroke="rgba(96,90,78,0.45)" stroke-width="1" stroke-linejoin="round"/>
    <path d="${lakesD}" fill="#9AC5D9" stroke="rgba(116,159,180,0.65)" stroke-width="0.8" stroke-linejoin="round"/>
  </svg>`
  return sharp(Buffer.from(svg)).webp({ quality: 82 }).toBuffer()
}

/**
 * Generates a 900x600 shaded topographic relief WebP using public AWS Open Data Terrarium DEM
 * tiles plus local coastline/lake/border overlays. Falls back cleanly to exact-aligned local
 * geometry if upstream S3 tiles are unreachable.
 */
export async function renderTerrariumReliefWebp(
  params: NormalizedReliefParams,
): Promise<{ buffer: Buffer; source: 'terrarium' | 'fallback' }> {
  const { west, east, centerLat } = params
  const span = east - west
  const cMerc = mercY(centerLat)
  const mercTop = cMerc + span / 3
  const mercBot = cMerc - span / 3
  const { countriesD, lakesD } = buildOverlayPaths(params)

  const z = chooseZoom(span)
  const n = 2 ** z
  const pxLeft = ((west + 180) / 360) * n * 256
  const pxRight = ((east + 180) / 360) * n * 256
  const pxTop = ((180 - mercTop) / 360) * n * 256
  const pxBot = ((180 - mercBot) / 360) * n * 256

  const txMin = Math.max(0, Math.floor((pxLeft - 2) / 256))
  const txMax = Math.min(n - 1, Math.floor((pxRight + 2) / 256))
  const tyMin = Math.max(0, Math.floor((pxTop - 2) / 256))
  const tyMax = Math.min(n - 1, Math.floor((pxBot + 2) / 256))

  const tileCoords: { tx: number; ty: number }[] = []
  for (let ty = tyMin; ty <= tyMax; ty++) {
    for (let tx = txMin; tx <= txMax; tx++) {
      tileCoords.push({ tx, ty })
    }
  }

  if (tileCoords.length === 0 || tileCoords.length > MAX_TILES) {
    return { buffer: await renderFallbackVectorWebp(countriesD, lakesD), source: 'fallback' }
  }

  const landMaskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" viewBox="0 0 ${RELIEF_WIDTH} ${RELIEF_HEIGHT}"><rect width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" fill="#000"/><path d="${countriesD}" fill="#fff"/></svg>`
  const borderMaskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" viewBox="0 0 ${RELIEF_WIDTH} ${RELIEF_HEIGHT}"><rect width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" fill="#000"/><path d="${countriesD}" fill="none" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>`
  const lakesSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${RELIEF_WIDTH}" height="${RELIEF_HEIGHT}" viewBox="0 0 ${RELIEF_WIDTH} ${RELIEF_HEIGHT}"><path d="${lakesD}" fill="#9AC5D9" stroke="rgba(116,159,180,0.65)" stroke-width="0.8" stroke-linejoin="round"/></svg>`

  try {
    const [tiles, landMaskRes, borderMaskRes] = await Promise.all([
      fetchTilesBounded(z, tileCoords),
      sharp(Buffer.from(landMaskSvg)).greyscale().blur(12).raw().toBuffer({ resolveWithObject: true }),
      sharp(Buffer.from(borderMaskSvg)).greyscale().raw().toBuffer({ resolveWithObject: true }),
    ])

    const tilesW = (txMax - txMin + 1) * 256
    const tilesH = (tyMax - tyMin + 1) * 256
    const dem = new Float32Array(tilesW * tilesH)

    for (const tile of tiles) {
      const ox = (tile.tx - txMin) * 256
      const oy = (tile.ty - tyMin) * 256
      const ch = tile.channels
      const d = tile.data
      for (let y = 0; y < 256; y++) {
        const dstRow = (oy + y) * tilesW + ox
        const srcRow = y * 256 * ch
        for (let x = 0; x < 256; x++) {
          const si = srcRow + x * ch
          dem[dstRow + x] = d[si] * 256 + d[si + 1] + d[si + 2] / 256 - 32768
        }
      }
    }

    const gw = RELIEF_WIDTH + 2
    const gh = RELIEF_HEIGHT + 2
    const elev = new Float32Array(gw * gh)
    const originPxX = txMin * 256
    const originPxY = tyMin * 256
    const stepX = (pxRight - pxLeft) / RELIEF_WIDTH
    const stepY = (pxBot - pxTop) / RELIEF_HEIGHT

    for (let gy = 0; gy < gh; gy++) {
      const fy = pxTop + (gy - 0.5) * stepY - originPxY
      const y0 = Math.max(0, Math.min(tilesH - 2, Math.floor(fy)))
      const wy = Math.max(0, Math.min(1, fy - y0))
      const row0 = y0 * tilesW
      const row1 = (y0 + 1) * tilesW
      for (let gx = 0; gx < gw; gx++) {
        const fx = pxLeft + (gx - 0.5) * stepX - originPxX
        const x0 = Math.max(0, Math.min(tilesW - 2, Math.floor(fx)))
        const wx = Math.max(0, Math.min(1, fx - x0))
        elev[gy * gw + gx] =
          (dem[row0 + x0] * (1 - wx) + dem[row0 + x0 + 1] * wx) * (1 - wy) +
          (dem[row1 + x0] * (1 - wx) + dem[row1 + x0 + 1] * wx) * wy
      }
    }

    const blurredLand = landMaskRes.data
    const borderMask = borderMaskRes.data
    const oceanRaw = Buffer.alloc(RELIEF_WIDTH * RELIEF_HEIGHT)

    for (let y = 0; y < RELIEF_HEIGHT; y++) {
      const r1 = (y + 1) * gw
      for (let x = 0; x < RELIEF_WIDTH; x++) {
        const pi = y * RELIEF_WIDTH + x
        oceanRaw[pi] = elev[r1 + x + 1] <= 0.3 && blurredLand[pi] < 245 ? 255 : 0
      }
    }

    const { data: oceanNear } = await sharp(oceanRaw, {
      raw: { width: RELIEF_WIDTH, height: RELIEF_HEIGHT, channels: 1 },
    })
      .blur(8)
      .raw()
      .toBuffer({ resolveWithObject: true })

    const cosLat = Math.max(0.2, Math.cos(centerLat * RAD))
    const metersPerPx = (span * 111320 * cosLat) / RELIEF_WIDTH
    const zFactor = Math.max(1.8, Math.min(10, 1.5 + span * 0.45))

    const az1 = 315 * RAD
    const alt1 = 44 * RAD
    const lx1 = Math.sin(az1) * Math.cos(alt1)
    const ly1 = -Math.cos(az1) * Math.cos(alt1)
    const lz1 = Math.sin(alt1)

    const az2 = 275 * RAD
    const alt2 = 58 * RAD
    const lx2 = Math.sin(az2) * Math.cos(alt2)
    const ly2 = -Math.cos(az2) * Math.cos(alt2)
    const lz2 = Math.sin(alt2)
    const flat = lz1 * 0.72 + lz2 * 0.28

    const rgb = Buffer.alloc(RELIEF_WIDTH * RELIEF_HEIGHT * 3)

    for (let y = 0; y < RELIEF_HEIGHT; y++) {
      const r0 = y * gw
      const r1 = (y + 1) * gw
      const r2 = (y + 2) * gw
      for (let x = 0; x < RELIEF_WIDTH; x++) {
        const pi = y * RELIEF_WIDTH + x
        const h = elev[r1 + x + 1]

        let r: number
        let g: number
        let b: number

        if (oceanRaw[pi] === 255) {
          ;[r, g, b] = sampleOceanColor(h)
        } else {
          const a = elev[r0 + x]
          const b1 = elev[r0 + x + 1]
          const c = elev[r0 + x + 2]
          const d = elev[r1 + x]
          const f = elev[r1 + x + 2]
          const g1 = elev[r2 + x]
          const h1 = elev[r2 + x + 1]
          const i1 = elev[r2 + x + 2]

          const dzdx = (((c + 2 * f + i1) - (a + 2 * d + g1)) / (8 * metersPerPx)) * zFactor
          const dzdy = (((g1 + 2 * h1 + i1) - (a + 2 * b1 + c)) / (8 * metersPerPx)) * zFactor
          const invLen = 1 / Math.sqrt(dzdx * dzdx + dzdy * dzdy + 1)
          const nx = -dzdx * invLen
          const ny = -dzdy * invLen
          const nz = invLen

          const dot1 = Math.max(0, nx * lx1 + ny * ly1 + nz * lz1)
          const dot2 = Math.max(0, nx * lx2 + ny * ly2 + nz * lz2)
          const delta = dot1 * 0.72 + dot2 * 0.28 - flat

          ;[r, g, b] = sampleLandColor(h)
          if (delta >= 0) {
            const lift = Math.min(0.24, delta * 0.75)
            r += (254 - r) * lift
            g += (252 - g) * lift
            b += (238 - b) * lift
          } else {
            const dim = Math.max(-0.34, delta * 0.92)
            r *= 1 + dim * 1.05
            g *= 1 + dim * 0.96
            b *= 1 + dim * 0.88
          }

          const bAlpha = borderMask[pi]
          if (bAlpha > 4 && oceanNear[pi] < 16) {
            const blend = (bAlpha / 255) * 0.34
            r = r * (1 - blend) + 74 * blend
            g = g * (1 - blend) + 72 * blend
            b = b * (1 - blend) + 62 * blend
          }
        }

        const idx = pi * 3
        rgb[idx] = Math.max(0, Math.min(255, Math.round(r)))
        rgb[idx + 1] = Math.max(0, Math.min(255, Math.round(g)))
        rgb[idx + 2] = Math.max(0, Math.min(255, Math.round(b)))
      }
    }

    const buffer = await sharp(rgb, {
      raw: { width: RELIEF_WIDTH, height: RELIEF_HEIGHT, channels: 3 },
    })
      .composite([{ input: Buffer.from(lakesSvg), top: 0, left: 0 }])
      .webp({ quality: 82 })
      .toBuffer()

    return { buffer, source: 'terrarium' }
  } catch {
    return { buffer: await renderFallbackVectorWebp(countriesD, lakesD), source: 'fallback' }
  }
}
