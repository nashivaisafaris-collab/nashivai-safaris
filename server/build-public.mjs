// Bundles the 21 storefront CSS files and 29 storefront JS files into 1 hashed CSS + 1 hashed JS
// with pre-compressed Brotli (.br) and Gzip (.gz) editions, plus pre-compresses admin & map assets.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Script } from 'node:vm'
import { brotliCompressSync, constants as zc, gzipSync } from 'node:zlib'

const CSS_FILES = [
  'style', 'hero', 'components', 'pages', 'responsive', 'phone', 'compact', 'local',
  'directory', 'navigation', 'panorama', 'enhance', 'finder', 'journeys', 'destinations',
  'safari-map', 'hero-trail', 'contact', 'travel-guide', 'experiences', 'safari-map-mobile',
]

const JS_FILES = [
  'icons', 'content', 'travel-data', 'experience-data', 'photography', 'guides', 'travel-guide',
  'shared', 'components', 'experiences', 'countries', 'destinations', 'itineraries', 'views',
  'planner', 'planner-submit', 'motion', 'footer-leaves', 'hero-trail', 'testing', 'navigation',
  'finder', 'route-data', 'journeys', 'seasonal', 'map-core', 'safari-map', 'safari-map-view',
  'review',
]

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\(\s*(['"]?)assets\//g, 'url($1/assets/')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .replace(/\s*{\s*/g, '{')
    .replace(/\s*}\s*/g, '}\n')
    .replace(/;\s*/g, ';')
    .trim()
}

function hash8(content) {
  return createHash('sha256').update(content).digest('hex').slice(0, 8)
}

function writeCompressed(filePath, content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8')
  writeFileSync(filePath, buf)
  writeFileSync(filePath + '.br', brotliCompressSync(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }))
  writeFileSync(filePath + '.gz', gzipSync(buf, { level: 9 }))
  return buf.length
}

const distDir = 'public/dist'
mkdirSync(distDir, { recursive: true })
for (const old of readdirSync(distDir)) {
  if (/^app\.[a-f0-9]+\.(css|js)(\.(br|gz))?$/.test(old)) unlinkSync(join(distDir, old))
}

// 1. Bundle CSS
const rawCss = CSS_FILES.map((name) => readFileSync(`public/${name}.css`, 'utf8')).join('\n')
const minCss = minifyCss(rawCss)
const cssHash = hash8(minCss)
const cssFile = `app.${cssHash}.css`
const cssBytes = writeCompressed(join(distDir, cssFile), minCss)

// 2. Bundle JS inside window.__bootNashivai(archive) so download runs in parallel with /api/catalogue
const rawJs = JS_FILES.map((name) => `/* ${name}.js */\n` + readFileSync(`public/${name}.js`, 'utf8')).join('\n;\n')
const wrappedJs = `window.__bootNashivai = function (archive) {\nwindow.archive = archive;\n${rawJs}\n};\n`
// Syntax verification at build time
new Script(wrappedJs, { filename: 'public/dist/app.js' })
const jsHash = hash8(wrappedJs)
const jsFile = `app.${jsHash}.js`
const jsBytes = writeCompressed(join(distDir, jsFile), wrappedJs)

// 3. Pre-compress boot.js, africa-map.json, and built admin-app assets if present
for (const extra of ['public/boot.js', 'public/assets/africa-map.json']) {
  if (existsSync(extra)) {
    const buf = readFileSync(extra)
    writeFileSync(extra + '.br', brotliCompressSync(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }))
    writeFileSync(extra + '.gz', gzipSync(buf, { level: 9 }))
  }
}
function walkCompress(dir) {
  if (!existsSync(dir)) return
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name)
    if (e.isDirectory()) walkCompress(full)
    else if (/\.(js|css)$/.test(e.name)) {
      const buf = readFileSync(full)
      writeFileSync(full + '.br', brotliCompressSync(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }))
      writeFileSync(full + '.gz', gzipSync(buf, { level: 9 }))
    }
  }
}
walkCompress('public/admin-app/_next/static')

// 4. Write manifest & update public/index.html bundle tags
writeFileSync(join(distDir, 'manifest.json'), JSON.stringify({ css: `/dist/${cssFile}`, js: `/dist/${jsFile}` }, null, 2))
const indexPath = 'public/index.html'
let html = readFileSync(indexPath, 'utf8')
html = html.replace(
  /<!-- BUILD:CSS -->[\s\S]*?<!-- \/BUILD:CSS -->/,
  `<!-- BUILD:CSS -->\n    <link rel="stylesheet" href="dist/${cssFile}" />\n    <!-- /BUILD:CSS -->`,
)
html = html.replace(
  /<!-- BUILD:JS -->[\s\S]*?<!-- \/BUILD:JS -->/,
  `<!-- BUILD:JS -->\n    <script defer src="dist/${jsFile}"></script>\n    <script defer src="boot.js?v=${jsHash}"></script>\n    <!-- /BUILD:JS -->`,
)
writeFileSync(indexPath, html, 'utf8')

const cssBr = readFileSync(join(distDir, cssFile + '.br')).length
const jsBr = readFileSync(join(distDir, jsFile + '.br')).length
console.log(
  `Built storefront bundles: ${cssFile} (${(cssBytes / 1024).toFixed(1)} KB raw / ${(cssBr / 1024).toFixed(1)} KB br), ` +
    `${jsFile} (${(jsBytes / 1024).toFixed(1)} KB raw / ${(jsBr / 1024).toFixed(1)} KB br)`,
)
