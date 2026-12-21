// Pre-compresses static Admin Studio chunks and the Africa GeoJSON map into Brotli (.br) and Gzip (.gz).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, constants as zc, gzipSync } from 'node:zlib'

let count = 0

function compressFile(filePath) {
  const buf = readFileSync(filePath)
  writeFileSync(filePath + '.br', brotliCompressSync(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }))
  writeFileSync(filePath + '.gz', gzipSync(buf, { level: 9 }))
  count++
}

function walkCompress(dir) {
  if (!existsSync(dir)) return
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkCompress(full)
    else if (/\.(js|css)$/.test(entry.name)) compressFile(full)
  }
}

if (existsSync('public/assets/africa-map.json')) {
  compressFile('public/assets/africa-map.json')
}
walkCompress('public/admin-app/_next/static')

console.log(`Pre-compressed ${count} static asset(s) (.br + .gz)`)
