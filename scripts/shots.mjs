// Screenshots + checks with puppeteer-core and the installed Chrome.
// Usage: node scripts/shots.mjs [baseUrl]   (preview server must be running)
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import { chromePath } from './config.mjs'
const base = process.argv[2] || 'http://127.0.0.1:4173'
const chrome = chromePath()
fs.mkdirSync('shots', { recursive: true })
const targets = [['home', '/'], ['recipes', '/recipes/'], ['raiding', '/raiding/'], ['keycards', '/keycards/'], ['rarity', '/rarity/'], ['survival', '/survival/'], ['map', '/map/']]
const sizes = [['desk', 1440, 900], ['mob', 390, 844], ['ultra', 2560, 1200]]
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] })
const errors = []
for (const [sn, w, h] of sizes) {
  const page = await browser.newPage()
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
  page.on('console', (m) => m.type() === 'error' && errors.push(`${sn} console: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`${sn} pageerror: ${e.message}`))
  for (const [tn, url] of targets) {
    if (sn === 'ultra' && tn !== 'home') continue
    await page.goto(base + url, { waitUntil: 'networkidle0' })
    await new Promise((r) => setTimeout(r, 700))
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (overflow > 0) errors.push(`${sn} ${tn}: horizontal overflow ${overflow}px`)
    await page.screenshot({ path: `shots/${tn}-${sn}.png` })
  }
  await page.close()
}
// map: filtered layer (vaults only) with a card open, desktop and phone
for (const [sn, w, h] of [['desk', 1440, 900], ['mob', 390, 844]]) {
  const page = await browser.newPage()
  await page.setViewport({ width: w, height: h, isMobile: w < 500, hasTouch: w < 500 })
  await page.goto(base + '/map/', { waitUntil: 'networkidle0' })
  for (const l of ['places', 'quests', 'safe', 'towns']) await page.$eval(`#map-layers input[data-l="${l}"]`, (i) => i.click())
  await page.type('#map-q', 'green')
  await page.$eval('#map-results button', (b) => b.click())
  await new Promise((r) => setTimeout(r, 900))
  await page.screenshot({ path: `shots/map-filtered-${sn}.png` })
  await page.close()
}
await browser.close()
console.log(errors.length ? errors.join('\n') : 'no console errors or overflow')
