// Copies static assets, media, favicon, and built Admin Studio into web/public/ for Vercel CDN hosting.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const webDir = process.cwd()
const repoRoot = resolve(webDir, '..')
const targetPublic = resolve(webDir, 'public')

rmSync(targetPublic, { recursive: true, force: true })
mkdirSync(targetPublic, { recursive: true })

const filterStatic = (src) => !src.endsWith('.br') && !src.endsWith('.gz')

for (const sub of ['assets', 'media']) {
  const from = resolve(repoRoot, 'public', sub)
  if (!existsSync(from)) throw new Error(`Missing ${from}`)
  cpSync(from, resolve(targetPublic, sub), { recursive: true, filter: filterStatic })
}

const fav = resolve(repoRoot, 'public/favicon.ico')
if (existsSync(fav)) cpSync(fav, resolve(targetPublic, 'favicon.ico'))

const adminDist = resolve(repoRoot, 'public/admin-app')
if (!existsSync(adminDist)) {
  throw new Error('Missing public/admin-app. Build admin/ first (npm --prefix ../admin run build).')
}
cpSync(adminDist, resolve(targetPublic, 'admin'), { recursive: true, filter: filterStatic })

console.log('Synced public/assets, public/media, favicon.ico, and public/admin-app -> web/public/')
