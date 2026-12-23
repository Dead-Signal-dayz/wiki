// Builds data/map.json from the live server files, read-only. It mirrors what the in-game map draws:
//   safe zones (circles), fixed places (server markers), quest givers, and the town names.
// Not published: personal/clan pins, death marks, airdrops, vehicles, sleeping bags, claimed bases, and
// anything that is not on the in-game map (KOTH, key crates, faction sites, stashes).
//   node scripts/map/gen-map-data.mjs [--profiles <server profiles folder>]   (or WIKI_PROFILES_DIR)
import fs from 'node:fs'
import path from 'node:path'
import { setting } from '../config.mjs'

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const prof = arg('profiles', setting('WIKI_PROFILES_DIR', { required: true }))
const rd = (f) => JSON.parse(fs.readFileSync(path.join(prof, f), 'utf8'))

const map = rd('DeadSignal/Map/settings.json')
const zones = rd('DeadSignal_SafeZone/settings.json').zones
const quest = rd('DeadSignal/Quest/quests.json').npcs
const towns = JSON.parse(fs.readFileSync('data/towns.json', 'utf8'))

const rgb = (c) => '#' + (c >>> 0).toString(16).slice(2).padStart(6, '0')
const r = (n) => Math.round(n)

const layers = [
  { id: 'places', name: 'Traders and places', note: 'Vehicle traders, boats, aircraft, helicopter pickups and the ship portal.', on: true },
  { id: 'vaults', name: 'Vaults', note: 'The five coloured vault doors that take a key card.', on: true },
  { id: 'quests', name: 'Quest givers', note: 'People who hand out quests.', on: true },
  { id: 'safe', name: 'Safe zones', note: 'No raiding and no damage inside the green rings.', on: true },
  { id: 'towns', name: 'Town names', note: 'Cities and villages.', on: true },
]

const pts = []
const KIND = { 62: 'vehicles', 22: 'boats', 16: 'extract' }
let n = 0
for (const m of map.serverMarkers) {
  const vault = /vault/i.test(m.label)
  const kind = vault ? 'vault' : /aircraft/i.test(m.label) ? 'air' : /teleport back/i.test(m.label) ? 'portal' : /extract/i.test(m.label) ? 'heli' : KIND[m.icon] || 'place'
  const colour = /^(\w+) Vault/i.exec(m.label)?.[1]?.toLowerCase()
  pts.push({ id: 'p' + n++, l: vault ? 'vaults' : 'places', k: kind, n: m.label.replace(/ - /g, ', '), x: r(m.position[0]), z: r(m.position[2]), c: rgb(m.color), ...(colour ? { card: colour } : {}) })
}
for (const q of quest) {
  if (/dispatch/i.test(q.name)) { pts.push({ id: 'p' + n++, l: 'quests', k: 'board', n: q.name, x: r(q.position[0]), z: r(q.position[2]) }); continue }
  const [who, job] = q.name.split(', ')
  pts.push({ id: 'p' + n++, l: 'quests', k: 'npc', n: who, ...(job ? { job } : {}), x: r(q.position[0]), z: r(q.position[2]) })
}
const circles = zones.filter((z) => z.radius > 0).map((z) => ({ x: r(z.x), z: r(z.z), r: r(z.radius) }))
const polys = zones.filter((z) => !(z.radius > 0) && z.points?.length > 2).map((z) => {
  const p = z.points.map(([x, zz]) => [r(x), r(zz)])
  return { n: 'Krasnostav Safe Zone', x: r(p.reduce((a, q) => a + q[0], 0) / p.length), z: r(p.reduce((a, q) => a + q[1], 0) / p.length), r: 0, poly: p }
})
const out = {
  size: 15360,
  layers,
  points: pts,
  zones: [...circles, ...polys],
  towns: towns.filter((t) => ['Capital', 'City', 'Village', 'Local'].includes(t.t)).map((t) => ({ n: t.n, t: t.t, x: t.x, z: t.z })),
}
fs.writeFileSync('data/map.json', JSON.stringify(out))
console.log(`map.json: ${pts.length} points, ${circles.length} zone circles, ${out.towns.length} towns`)
const by = {}; pts.forEach((p) => (by[p.l + '/' + p.k] = (by[p.l + '/' + p.k] || 0) + 1)); console.log(by)
