// Tiny static server for out/. Usage: node scripts/preview.mjs [port]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out')
const base = (process.env.BASE_PATH || '').replace(/\/$/, '')
const port = Number(process.argv[2] || process.env.PORT || 4173)
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.webp': 'image/webp', '.png': 'image/png' }
process.on('uncaughtException', (e) => console.error(e))
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (base) {
    if (p === base) { res.writeHead(301, { location: base + '/' }).end(); return }
    if (p.startsWith(base + '/')) p = p.slice(base.length)
    else p = '/__outside__'
  }
  let f = path.join(root, p)
  if (!f.startsWith(root)) { res.writeHead(403).end(); return }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': types['.html'] }); res.end(fs.readFileSync(path.join(root, '404.html'))); return }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  const rs = fs.createReadStream(f)
  rs.on('error', () => res.destroy())
  res.on('close', () => rs.destroy())
  rs.pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}${base}/`))
