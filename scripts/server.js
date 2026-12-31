import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFile, appendFile, mkdir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
const root = fileURLToPath(new URL('../', import.meta.url))
const dev = process.argv.includes('--dev')
const vite = dev
  ? await (
      await import('vite')
    ).createServer({
      server: { middlewareMode: true, fs: { deny: ['**/inbox/**', '**/.env*', '**/.git/**'] } },
      root,
    })
  : null
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
}
const inbox = path.resolve(process.env.DENTARA_INBOX || path.join(root, '../Dentara-Enquiries'))
const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/api/enquiries') {
      res.setHeader('Content-Type', 'application/json')
      if (
        req.method !== 'POST' ||
        req.headers['content-type'] !== 'application/json' ||
        (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      ) {
        res.writeHead(403)
        return res.end('{}')
      }
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 12000) {
          res.writeHead(413)
          return res.end('{}')
        }
      }
      const valid = {}
      let input
      try {
        input = JSON.parse(body)
      } catch {
        res.writeHead(400)
        return res.end('{}')
      }
      for (const [field, max] of Object.entries({
        name: 90,
        email: 180,
        company: 150,
        message: 1600,
        kind: 10,
      })) {
        const value = input?.[field]
        if (typeof value !== 'string' || !value.trim() || value.length > max) {
          res.writeHead(400)
          return res.end('{}')
        }
        valid[field] = value.trim()
      }
      if (
        !['clinic', 'supplier'].includes(valid.kind) ||
        !/^\S+@[^\s@]+\.[^\s@]+$/.test(valid.email)
      ) {
        res.writeHead(400)
        return res.end('{}')
      }
      await mkdir(inbox, { recursive: true })
      await appendFile(
        path.join(inbox, valid.kind + '.jsonl'),
        JSON.stringify({ id: randomUUID(), received: new Date(), ...valid }) + '\n',
        { mode: 0o600 },
      )
      return res.end('{"saved":true}')
    }
    if (/^\/evolution\/?(?:\?|$)/.test(req.url))
      req.url = req.url.replace(/^\/evolution\/?/, '/evolution.html')
    if (dev) return vite.middlewares(req, res)
    const url = new URL(req.url, 'http://localhost').pathname
    const file = path.resolve(root, 'dist', '.' + (url === '/' ? '/index.html' : url))
    if (!file.startsWith(path.join(root, 'dist') + path.sep)) throw Error()
    const payload = await readFile(file)
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream')
    res.setHeader('Content-Length', payload.length)
    res.end(payload)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
server.listen(Number(process.env.PORT || 4173), '127.0.0.1', () =>
  console.log('Dentara preview http://127.0.0.1:' + server.address().port),
)
