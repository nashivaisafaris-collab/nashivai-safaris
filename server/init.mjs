import { mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
mkdirSync('.local', { recursive: true })
try {
  writeFileSync('.local/password', randomBytes(30).toString('hex'), { flag: 'wx', mode: 0o600 })
} catch (error) {
  if (error.code !== 'EEXIST') throw error
}
