// Builds data/market.json from the server's market category files and trader files.
// Usage: node scripts/gen-market.mjs   (reads WIKI_PROFILES_DIR, see scripts/config.mjs)
// Keeps only categories that at least one trader lists, and drops admin tools. Prices are the low and high
// ends the market moves between as stock changes. No stock numbers, no trader names, no positions.
import fs from 'node:fs'
import path from 'node:path'
import { setting } from './config.mjs'

const dir = path.join(setting('WIKI_PROFILES_DIR', { required: true }), 'ExpansionMod')
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))

const traded = new Set()
for (const f of fs.readdirSync(path.join(dir, 'Traders'))) {
  if (!f.endsWith('.json')) continue
  for (const c of read(path.join(dir, 'Traders', f)).Categories || []) traded.add(c.split(':')[0].toLowerCase())
}

const rows = []
const cats = {}
for (const f of fs.readdirSync(path.join(dir, 'Market'))) {
  if (!f.endsWith('.json')) continue
  const cat = f.replace(/\.json$/, '')
  if (!traded.has(cat.toLowerCase())) continue
  const j = read(path.join(dir, 'Market', f))
  if (j.IsExchange) continue
  for (const i of j.Items || []) {
    if (/admin|inventory_base/i.test(i.ClassName)) continue
    const lo = Math.min(i.MinPriceThreshold, i.MaxPriceThreshold)
    const hi = Math.max(i.MinPriceThreshold, i.MaxPriceThreshold)
    if (!(hi > 0)) continue
    rows.push({ c: i.ClassName, g: cat, lo, hi })
    cats[cat] = (cats[cat] || 0) + 1
  }
}
rows.sort((a, b) => a.g.localeCompare(b.g) || a.c.localeCompare(b.c))
fs.writeFileSync('data/market.json', JSON.stringify(rows))
console.log(`market.json: ${rows.length} items in ${Object.keys(cats).length} categories`)

// Mining numbers: the tuning values only. The site list with positions is never read.
const m = read(path.join(setting('WIKI_PROFILES_DIR'), 'MrNewb_Mining', 'settings.json'))
const keep = ['pickaxeSwingSeconds', 'sledgeSwingSeconds', 'toolWearPerSwing', 'bonusChance', 'ironSwings', 'copperSwings', 'coalSwings', 'respawnSeconds', 'smeltSeconds', 'steelSeconds', 'smeltsPerCoal', 'smeltsPerFirewood', 'anvilReachMeters']
const mining = Object.fromEntries(keep.map((k) => [k, Math.round(m[k] * 1000) / 1000]))
fs.writeFileSync('data/mining.json', JSON.stringify(mining, null, 2) + '\n')
console.log('mining.json: ' + keep.length + ' values')
