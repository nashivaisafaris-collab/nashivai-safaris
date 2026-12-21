import express from 'express'
import { db, hasDatabase, invalidateCatalogue } from './db.mjs'

// Some browsers include a colour profile before the canvas frame. Store the plain VP8 frame.
function unwrapProfile(bytes) {
  if (bytes.length < 58 || bytes.toString('latin1', 0, 4) !== 'RIFF' ||
      bytes.readUInt32LE(4) + 8 !== bytes.length ||
      bytes.toString('latin1', 8, 16) !== 'WEBPVP8X' || bytes.readUInt32LE(16) !== 10 ||
      bytes[20] !== 32 || bytes.toString('latin1', 30, 34) !== 'ICCP') return bytes
  const length = bytes.readUInt32LE(34)
  const frame = bytes.subarray(38 + length + length % 2)
  const plain = Buffer.concat([bytes.subarray(0, 12), frame])
  plain.writeUInt32LE(plain.length - 8, 4)
  return plain
}

function isPhoto(bytes) {
  if (bytes.length < 30 || bytes.length > 1500000 ||
      bytes.toString('latin1', 0, 4) !== 'RIFF' ||
      bytes.readUInt32LE(4) + 8 !== bytes.length ||
      bytes.toString('latin1', 8, 16) !== 'WEBPVP8 ' ||
      bytes.readUIntBE(23, 3) !== 0x9d012a) return false
  const size = bytes.readUInt32LE(16)
  const width = bytes.readUInt16LE(26)
  const height = bytes.readUInt16LE(28)
  return size + (size % 2) + 20 === bytes.length &&
    width > 0 && width <= 1600 && height > 0 && height <= 1600
}

export function photographRoutes(app) {
  app.post('/api/admin/photographs', express.json({ limit: '2mb' }), async (req, res) => {
    const { caption, data } = req.body || {}
    if (typeof caption !== 'string' || !caption.trim() || caption.length > 150 ||
        /[<>\x00-\x1f]/.test(caption) || typeof data !== 'string') return res.sendStatus(400)
    const image = unwrapProfile(Buffer.from(data, 'base64'))
    if (!isPhoto(image)) return res.sendStatus(400)
    const { rows } = await db.query(
      'insert into nashivai.photographs(caption,image) values ($1,$2) returning id',
      [caption.trim(), image])
    invalidateCatalogue()
    res.status(201).json(rows[0])
  })

  app.delete('/api/admin/photographs/:id', async (req, res) => {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 10000 || id > 999999999) return res.sendStatus(400)
    const result = await db.query('delete from nashivai.photographs where id=$1 returning id', [id])
    if (!result.rowCount) return res.sendStatus(404)
    invalidateCatalogue()
    res.sendStatus(204)
  })

  const servePhoto = async (req, res) => {
    if (!hasDatabase) return res.sendStatus(404)
    const id = req.params[0] ?? req.params.id
    if (!/^\d{5,9}$/.test(String(id || ''))) return res.sendStatus(404)
    const { rows } = await db.query('select image from nashivai.photographs where id=$1', [id])
    if (!rows.length) return res.sendStatus(404)
    res.type('image/webp').set('Cache-Control', 'public, max-age=31536000, immutable').send(rows[0].image)
  }

  app.get(/^\/assets\/(\d{5,9})\.webp$/, servePhoto)
  app.get('/api/photographs/:id', servePhoto)
}
