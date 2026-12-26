import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { NextResponse } from 'next/server'
import { getPgPool, isPostgresConfigured } from '@/lib/db'
import {
  buildReliefCacheKey,
  normalizeReliefParams,
  renderTerrariumReliefWebp,
} from '@/lib/reliefRenderer'
import { DATA_DIR } from '@/lib/storePersistence'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RELIEF_CACHE_DIR = resolve(DATA_DIR, 'relief-maps')
const MAX_MEM_ENTRIES = 64
const IMMUTABLE_CACHE = 'public, max-age=31536000, s-maxage=31536000, immutable'

declare global {
  var __nashivaiReliefMemCache: Map<string, Buffer> | undefined
  var __nashivaiReliefInFlight:
    | Map<string, Promise<{ buffer: Buffer; source: 'terrarium' | 'fallback' }>>
    | undefined
  var __nashivaiReliefTableReady: boolean | undefined
}

function getMemCache(): Map<string, Buffer> {
  if (!globalThis.__nashivaiReliefMemCache) {
    globalThis.__nashivaiReliefMemCache = new Map()
  }
  return globalThis.__nashivaiReliefMemCache
}

function setMemCache(key: string, buf: Buffer) {
  const map = getMemCache()
  if (map.has(key)) map.delete(key)
  map.set(key, buf)
  if (map.size > MAX_MEM_ENTRIES) {
    const oldest = map.keys().next().value
    if (oldest) map.delete(oldest)
  }
}

function getInFlight(): Map<string, Promise<{ buffer: Buffer; source: 'terrarium' | 'fallback' }>> {
  if (!globalThis.__nashivaiReliefInFlight) {
    globalThis.__nashivaiReliefInFlight = new Map()
  }
  return globalThis.__nashivaiReliefInFlight
}

function readDiskCache(key: string): Buffer | null {
  try {
    const file = resolve(RELIEF_CACHE_DIR, `${key}.webp`)
    if (!existsSync(file)) return null
    return readFileSync(file)
  } catch {
    return null
  }
}

function writeDiskCache(key: string, buf: Buffer) {
  try {
    mkdirSync(RELIEF_CACHE_DIR, { recursive: true })
    writeFileSync(resolve(RELIEF_CACHE_DIR, `${key}.webp`), buf)
  } catch {
    // Non-blocking disk cache write
  }
}

async function ensureReliefTable(): Promise<boolean> {
  if (!isPostgresConfigured()) return false
  if (globalThis.__nashivaiReliefTableReady) return true
  try {
    const pool = getPgPool()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS relief_map_cache (
        cache_key TEXT PRIMARY KEY,
        image_webp BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)
    globalThis.__nashivaiReliefTableReady = true
    return true
  } catch {
    return false
  }
}

async function readDbCache(key: string): Promise<Buffer | null> {
  if (!(await ensureReliefTable())) return null
  try {
    const pool = getPgPool()
    const { rows } = await pool.query<{ image_webp: Buffer }>(
      'SELECT image_webp FROM relief_map_cache WHERE cache_key = $1 LIMIT 1',
      [key],
    )
    return rows[0]?.image_webp ?? null
  } catch {
    return null
  }
}

async function writeDbCache(key: string, buf: Buffer) {
  if (!(await ensureReliefTable())) return
  try {
    const pool = getPgPool()
    await pool.query(
      `INSERT INTO relief_map_cache (cache_key, image_webp)
       VALUES ($1, $2)
       ON CONFLICT (cache_key) DO NOTHING`,
      [key, buf],
    )
  } catch {
    // Non-blocking DB cache write
  }
}

function webpResponse(buf: Buffer, etag: string, source: string, immutable: boolean) {
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      'Content-Type': 'image/webp',
      'Content-Length': String(buf.length),
      'Cache-Control': immutable ? IMMUTABLE_CACHE : 'public, max-age=60',
      ETag: etag,
      'X-Content-Type-Options': 'nosniff',
      'X-Relief-Source': source,
    },
  })
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const params = normalizeReliefParams(
    searchParams.get('w'),
    searchParams.get('e'),
    searchParams.get('c'),
  )
  if (!params) {
    return NextResponse.json({ error: 'Invalid relief map bounds.' }, { status: 400 })
  }

  const cacheKey = buildReliefCacheKey(params)
  const etag = `"relief-${cacheKey}"`

  if (req.headers.get('if-none-match') === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: etag, 'Cache-Control': IMMUTABLE_CACHE },
    })
  }

  // L1: In-memory cache
  const memHit = getMemCache().get(cacheKey)
  if (memHit) {
    return webpResponse(memHit, etag, 'cache-mem', true)
  }

  // L2: Persistent disk cache (/app/.data/relief-maps or /tmp on Vercel)
  const diskHit = readDiskCache(cacheKey)
  if (diskHit) {
    setMemCache(cacheKey, diskHit)
    return webpResponse(diskHit, etag, 'cache-disk', true)
  }

  // L3: PostgreSQL cache (persists across Vercel serverless cold starts & Supabase)
  const dbHit = await readDbCache(cacheKey)
  if (dbHit) {
    setMemCache(cacheKey, dbHit)
    writeDiskCache(cacheKey, dbHit)
    return webpResponse(dbHit, etag, 'cache-db', true)
  }

  // L4: Render once via AWS Open Data Terrarium DEM (deduplicated for parallel requests)
  const inFlight = getInFlight()
  let promise = inFlight.get(cacheKey)
  if (!promise) {
    promise = renderTerrariumReliefWebp(params).finally(() => {
      inFlight.delete(cacheKey)
    })
    inFlight.set(cacheKey, promise)
  }

  const { buffer, source } = await promise
  if (source === 'terrarium') {
    setMemCache(cacheKey, buffer)
    writeDiskCache(cacheKey, buffer)
    await writeDbCache(cacheKey, buffer)
    return webpResponse(buffer, etag, 'terrarium', true)
  }

  return webpResponse(buffer, etag, 'fallback', false)
}
