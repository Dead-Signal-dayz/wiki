// Checks: internal links resolve, recipe filter + search behave, key colour pairs meet contrast.
// Usage: node scripts/build.mjs && node scripts/preview.mjs & node scripts/test.mjs [baseUrl]
import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { chromePath } from './config.mjs'

const base = process.argv[2] || 'http://127.0.0.1:4173'
const out = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.resolve('out')
const basePath = new URL(base).pathname.replace(/\/$/, '')
let fail = 0
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++ }

// 1. links
const files = []
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') && files.push(path.join(d, e.name))))
walk(out)
let bad = [], n = 0
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8')
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]))
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1]
    if (/^(https?:|mailto:|data:)/.test(u)) continue
    n++
    if (u.startsWith('#')) { if (!ids.has(u.slice(1))) bad.push(`${path.relative(out, f)} -> ${u}`); continue }
    let p = u.split('#')[0].split('?')[0]
    if (basePath && (p === basePath || p.startsWith(basePath + '/'))) p = p.slice(basePath.length) || '/'
    let target = path.join(out, p)
    if (p.endsWith('/')) target = path.join(target, 'index.html')
    if (!fs.existsSync(target)) bad.push(`${path.relative(out, f)} -> ${u}`)
  }
}
ok(bad.length === 0, `${n} internal links in ${files.length} pages resolve${bad.length ? ': ' + bad.slice(0, 8).join('; ') : ''}`)

// 1b. images: alt, size, lazy loading
let badImg = 0, imgs = 0, ph = 0
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8')
  for (const m of html.matchAll(/<img\b[^>]*>/g)) { imgs++; if (!/ alt="[^"]+"/.test(m[0]) || !/ width=/.test(m[0]) || !/ height=/.test(m[0]) || !(/loading="lazy"/.test(m[0]) || /fetchpriority="high"/.test(m[0]))) badImg++ }
  ph += (html.match(/class="ico ph"/g) || []).length
}
ok(badImg === 0, `${imgs} static images all have alt, width and height, and lazy loading (hero art is eager) (${ph} placeholders)`)

// 2. behaviour
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
await page.goto(base + '/recipes/', { waitUntil: 'networkidle0' })
const count = () => page.$eval('#count', (e) => Number(e.querySelector('b')?.textContent || -1))
const total = await count()
ok(total > 800, `recipe bench loaded ${total} recipes`)
await page.type('#q', 'wooden plank')
const c1 = await count()
const loaded = await page.$$eval('#rlist img.ico:not(.ph)', (is) => is.length)
await new Promise((r) => setTimeout(r, 800))
const broken = await page.$$eval('#rlist img.ico:not(.ph)', (is) => is.filter((i) => i.complete && i.naturalWidth === 0).length)
ok(loaded > 0 && broken === 0, `recipe rows show ${loaded} item images, ${broken} broken`)
ok(c1 > 0 && c1 < total, `search "wooden plank" narrows to ${c1}`)
const rowsOk = await page.$$eval('.rrow', (rs) => rs.every((r) => /wooden ?plank/i.test(r.textContent)))
ok(rowsOk, 'every visible row mentions the plank')
await page.$eval('#reset', (b) => b.click())
await page.select('#cat', 'Raiding')
const c2 = await count()
ok(c2 >= 4 && c2 < 40, `category filter "Raiding" gives ${c2}`)
await page.$eval('#reset', (b) => b.click())
await page.$eval('.kinds input[value="part"]', (i) => i.click())
await page.$eval('.kinds input[value="combine"]', (i) => i.click())
const c3 = await count()
ok(c3 < total && c3 > 0, `kind toggle removes build parts and combines: ${c3}`)
await page.$eval('#reset', (b) => b.click())
await page.select('#tool', 'Hatchet')
ok((await count()) > 0, `tool filter Hatchet gives ${await count()}`)
await page.$eval('#reset', (b) => b.click())
await page.type('#q', 'gunpowder')
await page.$eval('.ing', (b) => b.click())
ok((await page.$$('#slots button')).length === 1, 'clicking an ingredient puts it on the bench')


// show more: real clicks, unfiltered, filtered, mobile
async function showMore(pg, label) {
  const rows = () => pg.$$eval('.rrow', (x) => x.length)
  const vis = () => pg.$eval('#more', (e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none')
  const first = await rows()
  const b = await pg.$('#more')
  await b.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await b.click()
  await new Promise((r) => setTimeout(r, 250))
  const second = await rows()
  ok(second > first, `${label}: Show more adds rows (${first} -> ${second})`)
  let guard = 0
  while (await vis() && guard++ < 40) { const bb = await pg.$('#more'); await bb.evaluate((e) => e.scrollIntoView({ block: 'center' })); await bb.click(); await new Promise((r) => setTimeout(r, 120)) }
  const total = Number(await pg.$eval('#count b', (e) => e.textContent))
  ok((await rows()) === total && !(await vis()), `${label}: button gone once all ${total} rows show`)
}
await page.goto(base + '/recipes/', { waitUntil: 'networkidle0' })
await showMore(page, 'show more (all)')
await page.goto(base + '/recipes/', { waitUntil: 'networkidle0' })
await page.type('#q', 'a')
await showMore(page, 'show more (search)')
const mob = await browser.newPage()
await mob.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
await mob.goto(base + '/recipes/', { waitUntil: 'networkidle0' })
await showMore(mob, 'show more (mobile)')
await mob.close()


// map
{
  const mp = await browser.newPage()
  await mp.setViewport({ width: 1440, height: 900 })
  const errs = []
  mp.on('pageerror', (e) => errs.push(e.message))
  await mp.goto(base + '/map/', { waitUntil: 'networkidle0' })
  await mp.waitForSelector('#map-view.ready')
  const inb = (p) => p.x >= 0 && p.x <= 15360 && p.z >= 0 && p.z <= 15360
  const md = await mp.evaluate(`(() => { const inb = ${inb.toString()}; const m = window.__map; return { pts: m.pts.length, bad: [...m.pts, ...m.zones, ...m.towns].filter((p) => !inb(p)).length } })()`)
  ok(md.pts > 15 && md.bad === 0, `map: ${md.pts} markers, all inside the 0..15360 bounds (${md.bad} outside)`)
  // landmarks: the town positions from the world config must sit on land in the satellite tiles, and open sea must be water
  const lm = await mp.evaluate(async () => {
    const t3 = {}
    const load = (tx, ty) => t3[tx + '_' + ty] || (t3[tx + '_' + ty] = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = document.body.dataset.base + '/img/map/z3/' + tx + '_' + ty + '.webp' }))
    const px = async (x, z) => {
      const u = (x / 15360) * 8, v = ((15360 - z) / 15360) * 8, tx = Math.min(7, Math.floor(u)), ty = Math.min(7, Math.floor(v))
      const im = await load(tx, ty), c = document.createElement('canvas'); c.width = c.height = 1
      const g = c.getContext('2d'); g.drawImage(im, (u - tx) * 512, (v - ty) * 512, 1, 1, 0, 0, 1, 1)
      const d = g.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2] }
    }
    const sea = (c) => c.g - c.r > 8 && c.r < 48
    const land = [['Chernogorsk', 6779, 2322], ['Elektrozavodsk', 10287, 1993], ['Berezino', 12372, 9761], ['Novodmitrovsk', 11340, 14391], ['Green keycard room', 10658, 2355], ['Blue keycard room', 10157, 5529]]
    const water = [['open sea south', 7000, 300], ['open sea east', 14900, 5000], ['open sea south-east', 13900, 1200]]
    const bad = []
    for (const [n, x, z] of land) if (sea(await px(x, z))) bad.push(n + ' reads as sea')
    for (const [n, x, z] of water) if (!sea(await px(x, z))) bad.push(n + ' reads as land')
    return bad
  })
  ok(lm.length === 0, `map: landmarks line up with the satellite base${lm.length ? ' (' + lm.join('; ') + ')' : ''}`)
  const raw = JSON.stringify(await mp.evaluate(() => window.__map.pts))
  ok(!/koth|crate|stash|barrel|faction|steam|password/i.test(raw), 'map data carries no KOTH, crate, stash or faction points')
  const doorPins = await mp.evaluate(() => window.__map.pts.filter((p) => p.l === 'vaults'))
  ok(doorPins.length === 15 && new Set(doorPins.map((p) => p.card)).size === 15 && doorPins.every((p) => p.k === 'vault' && /^[A-Z][a-z]+ keycard room$/.test(p.n) && p.c), 'map: exactly 15 keycard room door pins, one per card color')
  const layers = await mp.$$eval('#map-layers input', (i) => i.map((x) => x.dataset.l))
  ok(layers.length === 5, `map: ${layers.length} layers (${layers.join(', ')})`)
  await mp.$eval('#map-layers input[data-l="vaults"]', (i) => i.click())
  ok(await mp.evaluate(() => window.__map.on.vaults === false), 'map: unticking Keycard rooms hides the layer')
  await mp.$eval('#map-layers input[data-l="vaults"]', (i) => i.click())
  await mp.type('#map-q', 'blue')
  ok((await mp.$$('#map-results button')).length === 1, 'map: search "blue" finds the Blue keycard room')
  await mp.$eval('#map-results button', (b) => b.click())
  await new Promise((r) => setTimeout(r, 400))
  ok(await mp.$eval('#map-card', (c) => !c.hidden && /Blue keycard room/.test(c.textContent) && /blue keycard/.test(c.textContent)), 'map: result opens its card')
  await mp.$eval('.mc-x', (b) => b.click())
  ok(await mp.$eval('#map-card', (c) => c.hidden), 'map: card closes')
  await mp.evaluate(() => { const m = window.__map; const p = m.pts.find((x) => x.n === 'Red keycard room'); m.view.x = p.x; m.view.z = p.z; m.view.s = 0.3 })
  await mp.mouse.move(10, 10)
  const pos = await mp.evaluate(() => { const m = window.__map, p = m.pts.find((x) => x.n === 'Red keycard room'), r = document.querySelector('#map-view').getBoundingClientRect(); const [sx, sy] = m.toScr(p.x, p.z); return [r.left + sx, r.top + sy] })
  await mp.mouse.move(pos[0] + 40, pos[1]); await mp.mouse.move(pos[0], pos[1]); await new Promise((r) => setTimeout(r, 150))
  await mp.mouse.click(pos[0], pos[1])
  await new Promise((r) => setTimeout(r, 300))
  ok(await mp.$eval('#map-card', (c) => !c.hidden && /Red keycard room/.test(c.textContent)), 'map: clicking a pin opens its card')
  await mp.close()
  const mm = await browser.newPage()
  await mm.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await mm.goto(base + '/map/', { waitUntil: 'networkidle0' })
  await mm.waitForSelector('#map-view.ready')
  const lay = await mm.evaluate(() => { const v = document.querySelector('#map-view').getBoundingClientRect(), r = document.querySelector('.map-rail').getBoundingClientRect(); return { over: document.documentElement.scrollWidth - innerWidth, vw: v.width, vh: v.height, railBelow: r.top >= v.bottom - 1 } })
  ok(lay.over <= 0 && lay.vw > 340 && lay.vh > 300 && lay.railBelow, `map mobile: no overflow, map ${Math.round(lay.vw)}x${Math.round(lay.vh)}, controls below it`)
  const tiny = await mm.$$eval('.map-zoom button, .ml, .map-results button', (b) => b.filter((x) => x.getBoundingClientRect().height < 40).length)
  ok(tiny === 0, 'map mobile: tap targets are at least 40px')
  await mm.close()
  ok(errs.length === 0, 'map: no page errors')
}

await page.goto(base + '/', { waitUntil: 'networkidle0' })
await page.type('#site-search', 'raid charge')
await new Promise((r) => setTimeout(r, 400))
const hit = await page.$eval('.search-res', (e) => e.textContent)
ok(/Raiding/.test(hit), 'site search "raid charge" finds the Raiding page')
// tuner
await page.$eval('#tune', (r) => { r.value = 48; r.dispatchEvent(new Event('input')) })
const t = await page.$eval('.rx h2', (e) => e.textContent)
ok(t === 'Raid', `tuner at 48 receives "${t}"`)


// 2b. responsive images, landmarks, dialog, search keyboard, tuner targets, phone nav
{
  const rp = await browser.newPage()
  await rp.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await rp.goto(base + '/keycards/', { waitUntil: 'networkidle0' })
  const art = await rp.$eval('.pagehead-art', (i) => ({ set: i.srcset, sizes: i.sizes, cur: i.currentSrc, nat: i.naturalWidth }))
  ok(/-800\.webp 800w/.test(art.set) && art.sizes && /-800\.webp/.test(art.cur) && art.nat <= 800, `banner serves the 800 px file on a phone (${art.cur.split('/').pop()})`)
  const thumbs = await rp.$$eval('img.ico[loading]', (a) => a.filter((i) => i.clientWidth && i.naturalWidth > i.clientWidth * 2.6).length)
  ok(thumbs === 0, `key card thumbnails are not served far larger than shown (${thumbs} oversize)`)
  const side = await rp.$$eval('.side-body h2, .side h2', (h) => h.length)
  ok(side === 0, 'sidebar group labels are not headings, so the page has one heading order')
  const fq = await rp.$$eval('link[rel=canonical]', (l) => l.length)
  ok(fq === 0 || fq === 1, 'at most one canonical link')
  await rp.goto(base + '/', { waitUntil: 'networkidle0' })
  const nav = await rp.$eval('.dial', (d) => ({ fadeR: d.classList.contains('fade-r'), sw: d.scrollWidth > d.clientWidth }))
  ok(!nav.sw || nav.fadeR || (await rp.$eval('.dial', (d) => d.classList.contains('fade-l'))), 'phone nav strip shows a fade on its cut edge')
  const ph = await rp.$eval('#site-search', (i) => i.placeholder.length)
  ok(ph <= 8, 'search placeholder is short enough not to clip on a phone')
  await rp.setViewport({ width: 820, height: 1180, hasTouch: true })
  await rp.goto(base + '/', { waitUntil: 'networkidle0' })
  const st = await rp.$$eval('.scale .st', (b) => b.filter((x) => x.getBoundingClientRect().height < 44).length)
  ok(st === 0, 'tuner station buttons are at least 44 px tall')
  const foot = await rp.$$eval('.foot li a', (a) => Math.min(...a.map((x) => x.getBoundingClientRect().height)))
  ok(foot >= 24, `footer links are at least 24 px tall (${Math.round(foot)})`)
  await rp.close()

  const dp = await browser.newPage()
  await dp.setViewport({ width: 1440, height: 900 })
  await dp.goto(base + '/recipes/', { waitUntil: 'networkidle0' })
  await dp.waitForSelector('.r-pic button.pic')
  await dp.focus('.r-pic button.pic')
  await dp.keyboard.press('Enter')
  const dlg = await dp.$eval('#imgdlg', (d) => ({ open: d.open, label: d.getAttribute('aria-labelledby'), name: d.querySelector('p').textContent, alt: d.querySelector('img').alt }))
  ok(dlg.open && dlg.label && dlg.name && dlg.alt === dlg.name, `enlarge dialog opens from the keyboard and is named (${dlg.name})`)
  await dp.keyboard.press('Escape')
  ok(!(await dp.$eval('#imgdlg', (d) => d.open)), 'enlarge dialog closes on Escape')
  const chips = await dp.$$eval('.ing img.chipico', (a) => a.filter((i) => (i.getAttribute('src') || '').includes('-xs.webp')).length === a.length)
  ok(chips, 'ingredient chips use the 64 px thumbnail')
  await dp.goto(base + '/', { waitUntil: 'networkidle0' })
  await dp.type('#site-search', 'raid')
  await new Promise((r) => setTimeout(r, 300))
  await dp.keyboard.press('ArrowDown')
  ok(await dp.evaluate(() => document.activeElement.closest('.search-res') !== null), 'search results can be reached with the arrow keys')
  ok((await dp.$eval('#site-search', (i) => i.getAttribute('aria-expanded'))) === 'true', 'search input reports expanded results')
  await dp.close()
}

// 2c. tool pages: calculators, lookup, prices, mining, checklist, patch notes
const { runFeatureTests } = await import('./test-features.mjs')
await runFeatureTests({ browser, base, ok })

// 3. contrast
const pairs = await page.evaluate(() => {
  const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
  const root = getComputedStyle(document.documentElement)
  const bg = getComputedStyle(document.body).backgroundColor
  const rows = []
  for (const [sel, name] of [['.hero .lede', 'lede'], ['.hero-log', 'log text'], ['.tuner-hint', 'hint'], ['.log .de', 'index blurb'], ['.dial a', 'nav'], ['.foot p', 'footer text'], ['.btn', 'primary button']]) {
    const e = document.querySelector(sel); if (!e) continue
    const cs = getComputedStyle(e)
    const back = sel === '.btn' ? cs.backgroundColor : (sel === '.foot p' ? getComputedStyle(document.querySelector('.foot')).backgroundColor : bg)
    rows.push([name, ratio(cs.color, back).toFixed(2)])
  }
  return rows
})
for (const [name, r] of pairs) ok(Number(r) >= 4.5, `contrast ${name}: ${r}:1`)
await browser.close()
process.exit(fail ? 1 : 0)
