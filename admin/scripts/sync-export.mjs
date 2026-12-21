import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'

const src = resolve('out')
const dest = resolve('..', 'public', 'admin-app')

if (!existsSync(src)) {
  throw new Error(`Next.js export directory not found at ${src}`)
}

rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
cpSync(src, dest, { recursive: true })
console.log(`Synced Next.js Admin export -> ${dest}`)
