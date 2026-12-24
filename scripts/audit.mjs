// Headless audit (Lighthouse-style checks without Lighthouse): every page at phone, tablet and desktop.
// Reports overflow, layout shift, bytes, image attributes, tap targets, heading order, contrast, meta tags, console errors.
// Usage: node scripts/audit.mjs [baseUrl] [--json out.json]   (preview server must be running)
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import { chromePath } from './config.mjs'

const base = process.argv[2]?.startsWith('http') ? process.argv[2] : 'http://127.0.0.1:4173'
const chrome = chromePath()
const jsonOut = process.argv.includes('--json') ? process.argv[process.argv.indexOf('--json') + 1] : null
const pages = JSON.parse(fs.readFileSync((process.env.OUT_DIR || 'out') + '/search.json', 'utf8')).map((p) => p.u.replace(/^.*?(\/[^/]*\/?)$/, '$1')).filter(Boolean)
const urls = ['/', ...new Set(JSON.parse(fs.readFileSync((process.env.OUT_DIR || 'out') + '/search.json', 'utf8')).map((p) => new URL(p.u, base).pathname))].filter((u, i, a) => a.indexOf(u) === i)
const sizes = [['phone', 390, 844], ['tablet', 820, 1180], ['desk', 1440, 900], ['wide', 2560, 1300]]
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] })
const rows = []
const issues = []
for (const [sn, w, h] of sizes) {
  for (const url of urls) {
    const page = await browser.newPage()
    await page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 900 })
    const errs = []
    let bytes = 0, reqs = 0
    page.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
    page.on('pageerror', (e) => errs.push(e.message))
    page.on('response', async (r) => { try { const b = await r.buffer(); bytes += b.length; reqs++ } catch {} })
    await page.evaluateOnNewDocument(() => {
      window.__cls = 0
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.goto(base + url, { waitUntil: 'networkidle0' })
    await new Promise((r) => setTimeout(r, 600))
    const r = await page.evaluate(() => {
      const out = {}
      out.cls = +(window.__cls || 0).toFixed(3)
      out.overflow = document.documentElement.scrollWidth - innerWidth
      out.title = document.title
      out.lang = document.documentElement.lang
      out.desc = !!document.querySelector('meta[name="description"]')
      out.og = !!document.querySelector('meta[property="og:image"]')
      out.h1 = document.querySelectorAll('h1').length
      const hs = [...document.querySelectorAll('h1,h2,h3,h4')].map((e) => +e.tagName[1])
      out.headingSkips = hs.filter((x, i) => i && x - hs[i - 1] > 1).length
      out.imgNoDims = [...document.images].filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).length
      out.imgNoAlt = [...document.images].filter((i) => i.getAttribute('alt') === null).length
      out.imgBroken = [...document.images].filter((i) => !i.closest('dialog') && i.complete && i.naturalWidth === 0).length
      out.imgOversize = [...document.images].filter((i) => i.naturalWidth > 0 && i.naturalWidth > i.clientWidth * 2.6 && i.clientWidth > 0).length
      const tap = [...document.querySelectorAll('a,button,input,select,summary,[role=button]')].filter((e) => { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || e.type === 'hidden' || e.closest('[hidden]')) return false; const b = e.getBoundingClientRect(); if (!b.width || e.matches('input[type=checkbox],input[type=radio]') || e.closest('.sr')) return false; if (e.matches('a') && e.closest('p,li,.lede,td,.note,h2,h3') && !e.matches('.btn')) return false; if (e.matches('.anchor')) return false; return b.height < 36 || b.width < 36 })
      out.smallTap = tap.slice(0, 6).map((e) => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height))
      out.smallTapN = tap.length
      // contrast of visible text against the nearest opaque background
      const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
      const parse = (s) => (s.match(/[\d.]+/g) || []).map(Number)
      const bgOf = (e) => { for (; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.9)) return c.slice(0, 3) } return [9, 9, 11] }
      let low = 0; const lows = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      const seen = new Set()
      for (let n; (n = walker.nextNode()); ) {
        const e = n.parentElement
        if (!e || seen.has(e) || !n.textContent.trim() || e.closest('script,style,noscript,canvas,[hidden]')) continue
        seen.add(e)
        const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.5) continue
        const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue
        const fg = parse(cs.color).slice(0, 3), bg = bgOf(e)
        const a = lum(fg), c = lum(bg), ratio = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05)
        const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.7 && +cs.fontWeight >= 700)
        if (ratio < (big ? 3 : 4.5)) { low++; if (lows.length < 4) lows.push(`${e.className || e.tagName} ${ratio.toFixed(2)}`) }
      }
      out.lowContrast = low; out.lowSamples = lows
      return out
    })
    rows.push({ size: sn, url, bytesKB: Math.round(bytes / 1024), reqs, errs: errs.length, ...r })
    const tag = `${sn} ${url}`
    if (r.overflow > 0) issues.push(`${tag}: horizontal overflow ${r.overflow}px`)
    if (r.cls > 0.1) issues.push(`${tag}: layout shift ${r.cls}`)
    if (r.h1 !== 1) issues.push(`${tag}: ${r.h1} h1 elements`)
    if (r.headingSkips) issues.push(`${tag}: ${r.headingSkips} heading level skips`)
    if (!r.desc) issues.push(`${tag}: no meta description`)
    if (!r.og) issues.push(`${tag}: no og:image`)
    if (r.imgNoDims) issues.push(`${tag}: ${r.imgNoDims} images without width/height`)
    if (r.imgNoAlt) issues.push(`${tag}: ${r.imgNoAlt} images without alt`)
    if (r.imgBroken) issues.push(`${tag}: ${r.imgBroken} broken images`)
    if (r.imgOversize) issues.push(`${tag}: ${r.imgOversize} images far larger than shown`)
    if (r.smallTapN && sn !== 'desk' && sn !== 'wide') issues.push(`${tag}: ${r.smallTapN} small tap targets ${r.smallTap.join(', ')}`)
    if (r.lowContrast) issues.push(`${tag}: ${r.lowContrast} low contrast texts ${r.lowSamples.join('; ')}`)
    if (errs.length) issues.push(`${tag}: console errors ${errs.slice(0, 2).join(' | ')}`)
    if (bytes > 1.8 * 1024 * 1024 && !/recipes/.test(url)) issues.push(`${tag}: ${Math.round(bytes / 1024)} KB transferred`)
    await page.close()
  }
}
await browser.close()
const worstCls = Math.max(...rows.map((r) => r.cls))
const heaviest = rows.reduce((a, b) => (b.bytesKB > a.bytesKB ? b : a))
console.log(`${rows.length} page views, ${issues.length} issues, worst CLS ${worstCls}, heaviest ${heaviest.url} ${heaviest.bytesKB} KB`)
console.log(issues.join('\n'))
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ rows, issues }, null, 1))
