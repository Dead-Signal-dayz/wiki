// Step 3: render item images from the DayZ model browser server (headless Chrome, three.js, transparent background).
// Usage: node scripts/images/render.mjs [--server http://127.0.0.1:8791] [--limit N] [--force]
// Needs the model browser running (python dayzmodels.py serve --port 8791) and .work/item-models.json from resolve.py.
// Output: public/img/items/<class>.webp (512) and <class>-s.webp (160), data/item-images.json (class -> file), .work/missing.json
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
import { chromePath } from '../config.mjs'

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d }
const server = arg('--server', 'http://127.0.0.1:8791')
const limit = Number(arg('--limit', 0))
const force = process.argv.includes('--force')
const chrome = chromePath()
const outDir = 'public/img/items'
fs.mkdirSync(outDir, { recursive: true })

const models = JSON.parse(fs.readFileSync('.work/item-models.json', 'utf8'))
const lists = JSON.parse(fs.readFileSync('.work/item-classes.json', 'utf8'))
const EXTRA = JSON.parse(fs.readFileSync('scripts/images/extra-items.json', 'utf8'))
const wanted = new Set([...lists.items.map((c) => c.toLowerCase()), ...EXTRA.flatMap((e) => e.items.map((c) => c.toLowerCase()))])

// group classes by model path; the first (sorted) class names the file
const byModel = new Map()
for (const [cls, m] of Object.entries(models)) {
  if (!wanted.has(cls.toLowerCase()) || m.kind !== 'odol') continue
  const key = m.model.toLowerCase()
  if (!byModel.has(key)) byModel.set(key, { model: m.model, classes: [] })
  byModel.get(key).classes.push(cls.toLowerCase())
}
let jobs = [...byModel.values()].map((j) => ({ ...j, classes: [...new Set(j.classes)].sort() }))
jobs.forEach((j) => (j.file = j.classes[0].replace(/[^a-z0-9_.-]/g, '_')))
if (limit) jobs = jobs.slice(0, limit)
console.log(`${jobs.length} models for ${jobs.reduce((n, j) => n + j.classes.length, 0)} classes`)

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'],
})

// runs in the page: render one model path to a PNG data URL
const PAGE_FN = async (modelPath, size) => {
  const THREE = await import('/static/vendor/three.module.js')
  if (!window.__r) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    r.setSize(size, size, false)
    r.setPixelRatio(1)
    r.outputColorSpace = THREE.SRGBColorSpace
    r.setClearColor(0x000000, 0)
    window.__r = r
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0x55555c, 2.0))
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 6, 4); scene.add(key)
    const fill = new THREE.DirectionalLight(0xb8c4ff, 0.9); fill.position.set(-4, 2, -3); scene.add(fill)
    window.__scene = scene
    window.__cam = new THREE.PerspectiveCamera(30, 1, 0.01, 5000)
    window.__texCache = new Map()
  }
  const r = window.__r, scene = window.__scene, cam = window.__cam
  const model = await (await fetch('/api/model?path=' + encodeURIComponent(modelPath))).json()
  if (model.error) throw new Error(model.error)
  const vis = model.lods.filter((l) => l.visual && l.tris > 0)
  const lod = vis.length ? vis.reduce((a, b) => (a.res <= b.res ? a : b)) : model.lods.find((l) => l.tris > 0)
  if (!lod) throw new Error('no visual lod')
  const resp = await fetch('/api/geo?path=' + encodeURIComponent(modelPath) + '&lod=' + lod.index)
  const buf = await resp.arrayBuffer()
  const hl = new DataView(buf).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)))
  let o = 4 + hl
  const n = head.vertices
  const pos = new Float32Array(buf.slice(o, o + n * 12)); o += n * 12
  const nor = new Float32Array(buf.slice(o, o + n * 12)); o += n * 12
  const uv = new Float32Array(buf.slice(o, o + n * 8)); o += n * 8
  const idx = new Uint32Array(buf.slice(o, o + head.indices * 4))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.clearGroups()
  const loader = new THREE.TextureLoader()
  const loadTex = (p) => {
    if (!window.__texCache.has(p)) {
      window.__texCache.set(p, new Promise((res) => loader.load('/api/tex?path=' + encodeURIComponent(p) + '&dim=512', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; res(t) }, undefined, () => res(null))))
    }
    return window.__texCache.get(p)
  }
  const mats = []
  for (let i = 0; i < head.groups.length; i++) {
    const gr = head.groups[i]
    g.addGroup(gr.start, gr.count, i)
    const m = new THREE.MeshStandardMaterial({ color: 0xb4b4ba, roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide })
    if (gr.color) { const c = gr.color.split(',').map(Number); if (c.length >= 3 && c.every((v) => !Number.isNaN(v))) m.color.setRGB(c[0], c[1], c[2]) }
    if (gr.texture) {
      const t = await loadTex(gr.texture)
      if (t) { m.map = t; m.color.set(0xffffff); if (/_(ca|cat)\.paa$/i.test(gr.texture)) m.alphaTest = 0.4 }
    }
    mats.push(m)
  }
  const mesh = new THREE.Mesh(g, mats)
  scene.add(mesh)
  // bounds in the viewer's world space (X mirrored)
  const box = new THREE.Box3(new THREE.Vector3(-lod.max[0], lod.min[1], lod.min[2]), new THREE.Vector3(-lod.min[0], lod.max[1], lod.max[2]))
  if (box.isEmpty() || !isFinite(box.min.x + box.max.x + box.min.y + box.max.y + box.min.z + box.max.z)) throw new Error('bad bounds')
  const corners = []
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z))
  const dir = new THREE.Vector3(0.62, 0.4, 0.68).normalize()
  const center = box.getCenter(new THREE.Vector3())
  const target = center.clone()
  const FILL = 0.8
  const project = (d, tgt) => {
    cam.position.copy(tgt).addScaledVector(dir, d)
    cam.near = d / 400; cam.far = d * 40
    cam.lookAt(tgt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
    let minx = 9, maxx = -9, miny = 9, maxy = -9
    for (const c of corners) { const p = c.clone().project(cam); minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y) }
    return { minx, maxx, miny, maxy }
  }
  const radius = Math.max(box.getSize(new THREE.Vector3()).length() * 0.5, 0.02)
  for (let pass = 0; pass < 3; pass++) {
    let lo = radius * 0.3, hi = radius * 40
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2
      const p = project(mid, target)
      const ext = Math.max(Math.abs(p.minx), Math.abs(p.maxx), Math.abs(p.miny), Math.abs(p.maxy))
      if (ext > FILL) lo = mid; else hi = mid
    }
    const d = (lo + hi) / 2
    const p = project(d, target)
    const ox = (p.minx + p.maxx) / 2, oy = (p.miny + p.maxy) / 2
    const half = d * Math.tan((cam.fov * Math.PI) / 360)
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0)
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1)
    target.addScaledVector(right, ox * half).addScaledVector(up, oy * half)
    window.__d = d
  }
  project(window.__d, target)
  r.render(scene, cam)
  const url = r.domElement.toDataURL('image/png')
  scene.remove(mesh)
  g.dispose()
  mats.forEach((m) => m.dispose())
  return { url, tris: lod.tris, dims: box.getSize(new THREE.Vector3()).toArray() }
}

const manifest = {}
const missing = []
let done = 0
const queue = jobs.slice()
async function worker(id) {
  const page = await browser.newPage()
  await page.setViewport({ width: 600, height: 600 })
  await page.goto(server + '/static/vendor/LICENSE-three.txt', { waitUntil: 'domcontentloaded' })
  while (queue.length) {
    const job = queue.shift()
    const big = path.join(outDir, job.file + '.webp')
    const small = path.join(outDir, job.file + '-s.webp')
    try {
      if (!force && fs.existsSync(big) && fs.existsSync(small)) { job.classes.forEach((c) => (manifest[c] = job.file)); done++; continue }
      const res = await page.evaluate(PAGE_FN, job.model, 1024)
      const png = Buffer.from(res.url.split(',')[1], 'base64')
      const stats = await sharp(png).stats()
      const alpha = stats.channels[3]
      if (!alpha || alpha.mean < 3) throw new Error('blank render')
      await sharp(png).resize(512, 512).webp({ quality: 80, alphaQuality: 90, effort: 5 }).toFile(big)
      await sharp(png).resize(160, 160).webp({ quality: 72, alphaQuality: 80, effort: 5 }).toFile(small)
      job.classes.forEach((c) => (manifest[c] = job.file))
    } catch (e) {
      missing.push({ model: job.model, classes: job.classes, why: String(e.message || e).slice(0, 120) })
    }
    done++
    if (done % 25 === 0) console.log(`${done}/${jobs.length}  ok ${Object.keys(manifest).length} classes, missing ${missing.length}`)
  }
  await page.close()
}
await Promise.all([0, 1, 2].map(worker))
await browser.close()

// remove images that nothing on the site references any more
const keep = new Set(Object.values(manifest).flatMap((f) => [f + '.webp', f + '-s.webp', f + '-xs.webp']))
for (const f of fs.readdirSync(outDir)) if (!keep.has(f) && !process.argv.includes('--keep-extra')) fs.unlinkSync(path.join(outDir, f))
fs.writeFileSync('data/item-images.json', JSON.stringify(Object.fromEntries(Object.entries(manifest).sort())))
fs.writeFileSync('.work/missing.json', JSON.stringify(missing, null, 1))
console.log(`done: ${Object.keys(manifest).length} classes mapped to ${new Set(Object.values(manifest)).size} images, ${missing.length} models failed`)
