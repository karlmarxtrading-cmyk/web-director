/** Server statis loopback untuk hasil build. Menerapkan aturan dari dist/_headers. */
import { createReadStream, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createGzip } from 'node:zlib'

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8' }

export function parseHeaders(text) {
  const rules = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: [] })
    else { const i = line.indexOf(':'); rules.at(-1).headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]) }
  }
  return rules
}

/** omit melewatkan header tertentu, hanya untuk mengatasi batas alat uji. */
export function serve({ omit = '', root = fileURLToPath(new URL('../dist', import.meta.url)), port = 4173, host = '127.0.0.1', base = '/' } = {}) {
  const rules = parseHeaders(readFileSync(join(root, '_headers'), 'utf8'))
  const server = createServer((req, res) => {
    let path
    try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname) } catch { res.writeHead(400).end(); return }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return }
    if (!path.startsWith(base)) { res.writeHead(404).end('Tidak ditemukan'); return }
    path = `/${path.slice(base.length)}`
    for (const r of rules) if (r.path === path || (r.path.endsWith('*') && path.startsWith(r.path.slice(0, -1)))) for (const [k, v] of r.headers) if (k !== omit) res.setHeader(k, v)
    const file = normalize(join(root, path.endsWith('/') ? `${path}index.html` : path))
    let size
    try { if (!file.startsWith(root + sep) || file.endsWith(`${sep}_headers`) || !statSync(file).isFile()) throw new Error('404'); size = statSync(file).size } catch { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.writeHead(404).end('Tidak ditemukan'); return }
    const type = TYPES[extname(file)] ?? 'application/octet-stream'
    res.setHeader('Content-Type', type)
    if (req.method === 'HEAD') { res.writeHead(200).end(); return }
    if (/text|json|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '')) {
      res.writeHead(200, { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' })
      createReadStream(file).pipe(createGzip()).pipe(res)
    } else { res.writeHead(200, { 'Content-Length': size }); createReadStream(file).pipe(res) }
  })
  return new Promise((ok, no) => { server.once('error', no); server.listen(port, host, () => ok(server)) })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 4173)
  const base = process.env.BASE ?? '/'
  await serve({ port, base, omit: process.env.OMIT_HEADER })
  console.log(`UI/UX DIRECTOR tersedia di http://127.0.0.1:${port}${base}`)
}
