import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { createApiApp } from '../../../server/app.mjs'

type ExpressHandler = (req: IncomingMessage, res: ServerResponse) => void

let cachedApp: ExpressHandler | null = null

function getApp(): ExpressHandler {
  if (!cachedApp) cachedApp = createApiApp({ mode: 'vercel' }) as unknown as ExpressHandler
  return cachedApp
}

export async function handleApiRequest(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const method = request.method.toUpperCase()
  const bodyBuf = method === 'GET' || method === 'HEAD' ? null : Buffer.from(await request.arrayBuffer())

  return new Promise<Response>((resolve, reject) => {
    const socket = new Socket()
    const req = new IncomingMessage(socket)
    req.method = method
    req.url = url.pathname + url.search

    const headers: Record<string, string> = {}
    request.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value
    })
    if (bodyBuf && !headers['content-length']) {
      headers['content-length'] = String(bodyBuf.length)
    }
    req.headers = headers

    if (bodyBuf && bodyBuf.length > 0) req.push(bodyBuf)
    req.push(null)

    const res = new ServerResponse(req)
    const chunks: Buffer[] = []
    let settled = false

    const origWrite = res.write.bind(res)
    const origEnd = res.end.bind(res)

    function collect(chunk: unknown, encoding?: BufferEncoding) {
      if (chunk === null || chunk === undefined || chunk === '') return
      if (Buffer.isBuffer(chunk)) chunks.push(chunk)
      else if (chunk instanceof Uint8Array) chunks.push(Buffer.from(chunk))
      else chunks.push(Buffer.from(String(chunk), encoding || 'utf8'))
    }

    res.write = ((chunk: unknown, encodingOrCb?: BufferEncoding | ((err?: Error | null) => void), cb?: (err?: Error | null) => void) => {
      const enc = typeof encodingOrCb === 'string' ? encodingOrCb : undefined
      collect(chunk, enc)
      const done = typeof encodingOrCb === 'function' ? encodingOrCb : cb
      if (done) done(null)
      return true
    }) as typeof res.write

    res.end = ((chunk?: unknown, encodingOrCb?: BufferEncoding | (() => void), cb?: () => void) => {
      if (typeof chunk === 'function') {
        cb = chunk as () => void
        chunk = undefined
      }
      const enc = typeof encodingOrCb === 'string' ? encodingOrCb : undefined
      if (chunk !== undefined) collect(chunk, enc)
      const done = typeof encodingOrCb === 'function' ? encodingOrCb : cb
      if (done) done()

      if (!settled) {
        settled = true
        const outHeaders = new Headers()
        const rawHeaders = res.getHeaders()
        for (const [k, v] of Object.entries(rawHeaders)) {
          if (v === undefined) continue
          if (Array.isArray(v)) {
            for (const item of v) outHeaders.append(k, String(item))
          } else {
            outHeaders.set(k, String(v))
          }
        }
        const status = res.statusCode || 200
        const body = status === 204 || status === 304 || method === 'HEAD' ? null : Buffer.concat(chunks)
        resolve(new Response(body, { status, headers: outHeaders }))
      }
      return res
    }) as typeof res.end

    // Suppress unused refs while keeping standard ServerResponse prototype intact
    void origWrite
    void origEnd

    res.on('error', (err) => {
      if (!settled) {
        settled = true
        reject(err)
      }
    })

    try {
      getApp()(req, res)
    } catch (err) {
      if (!settled) {
        settled = true
        reject(err)
      }
    }
  })
}
