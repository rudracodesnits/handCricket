import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, resolve } from 'node:path'

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

export function originPolicy() {
  const configured = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL
  if (configured && (!configured.startsWith('https://') || new URL(configured).origin !== configured))
    throw Error('Expected PUBLIC_ORIGIN to be an HTTPS origin without a trailing slash')
  return (req: IncomingMessage) => {
    const origin = req.headers.origin
    // Same-origin polling GETs and native clients may omit Origin.
    if (!origin) return req.headers['sec-fetch-site'] !== 'cross-site'
    return configured ? origin === configured : origin === 'http://' + req.headers.host
  }
}

export async function serve(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=()')
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
  res.setHeader('Cache-Control', 'no-store')
  if (!['GET', 'HEAD'].includes(req.method || '')) return res.writeHead(405).end()
  const path = req.url?.split('?')[0] || '/'
  if (path === '/health')
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true}')
  // All game screens, including invitations, use the root path.
  const file = path === '/' ? '/index.html' : path
  const mime = types[extname(file)]
  if (!mime || !/^\/(?:assets\/|vision-wasm\/|models\/)?[\w.-]+$/.test(file))
    return res.writeHead(404).end()
  const location = resolve('dist', file.slice(1))
  const info = await stat(location).catch(() => null)
  if (!info?.isFile()) return res.writeHead(404).end()
  const tag = 'W/"' + info.size + '-' + info.mtimeMs + '"'
  const immutable = file.startsWith('/assets/') || file === '/models/hand-v1.task'
  res.setHeader('Cache-Control', immutable ? 'public,max-age=31536000,immutable' : 'no-cache')
  res.setHeader('ETag', tag)
  if (req.headers['if-none-match'] === tag) return res.writeHead(304).end()
  res.writeHead(200, { 'Content-Type': mime, 'Content-Length': info.size })
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(location)
  res.on('close', () => stream.destroy())
  stream.on('error', () => res.destroy()).pipe(res)
}
