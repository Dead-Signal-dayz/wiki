// Builds data/map.json from the live server files, read-only. It mirrors what the in-game map draws:
//   safe zones (circles), fixed places (server markers), quest givers, and the town names.
// Keycard room doors come from DeadSignal_Keycards/placements.json, doors[] only (id, position, accepted card).
// Not published: chests, loot spots, key crates, personal/clan pins, death marks, airdrops, vehicles, sleeping bags,
// claimed bases, and anything else that is not a door or on the in-game map (KOTH, faction sites, stashes).
//   node scripts/map/gen-map-data.mjs [--profiles <server profiles folder>] [--keycards <placements.json>]
//   (or WIKI_PROFILES_DIR / WIKI_KEYCARDS_FILE)
import fs from 'node:fs'
import path from 'node:path'
import { setting } from '../config.mjs'

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const prof = arg('profiles', setting('WIKI_PROFILES_DIR', { required: true }))
const rd = (f) => JSON.parse(fs.readFileSync(path.join(prof, f), 'utf8'))
const placementsFile = arg('keycards', setting('WIKI_KEYCARDS_FILE')) || path.join(prof, 'DeadSignal_Keycards/placements.json')
const placements = JSON.parse(fs.readFileSync(placementsFile, 'utf8'))
// Only the doors are read. Chests and loot spots are never touched, except to build the guard list below.
// One door per card color, the first in the file. Further doors of a color are left for players to find.
const seenCards = new Set()
const doors = placements.doors
  .map((d) => ({ id: d.id, position: d.position, accepted: d.accepted }))
  // A door that takes a named card (the oil rig) is not a color door and is not published.
  .filter((d) => /RFIDCard_\w+$/.test(d.accepted?.[0] || ''))
  .filter((d) => { const c = d.accepted?.[0]; if (seenCards.has(c)) return false; seenCards.add(c); return true })
const secretSpots = [...(placements.chests || []), ...(placements.lootSpots || [])].flatMap((o) => {
  const p = o.position || o.pos || (Array.isArray(o) ? o : null)
  return p ? [Math.round(p[0]), Math.round(p[2] ?? p[1])] : []
})
const CARD_COLOURS = { green: '#22c55e', blue: '#3b82f6', red: '#ef4444', black: '#a1a1aa', purple: '#a855f7', orange: '#f97316', yellow: '#facc15', olive: '#7a8450', brown: '#92602f', pink: '#ec4899', cyan: '#22d3ee', grey: '#9ca3af', tan: '#d2b48c', gold: '#d4a017', white: '#f4f4f5' }
const CARD_ORDER = Object.keys(CARD_COLOURS)

const map = rd('DeadSignal/Map/settings.json')
// The market hall is reached by a pad and lies off the map on purpose, so its zone is not published.
const zones = rd('DeadSignal_SafeZone/settings.json').zones.filter((z) => !/market hall/i.test(z.name || ''))
const quest = rd('DeadSignal/Quest/quests.json').npcs
const towns = JSON.parse(fs.readFileSync(new URL('../../data/towns.json', import.meta.url), 'utf8'))

const rgb = (c) => '#' + (c >>> 0).toString(16).slice(2).padStart(6, '0')
const r = (n) => Math.round(n)

const layers = [
  { id: 'places', name: 'Traders and places', note: 'The vehicle trader and the helicopters to the market ship.', on: true },
  { id: 'vaults', name: 'Keycard rooms', note: 'One keycard room door per card color. What is inside is not marked.', on: true },
  { id: 'quests', name: 'Quest givers', note: 'People who hand out quests.', on: true },
  { id: 'safe', name: 'Safe zone', note: 'The market ship. No raiding and no damage inside. The market hall you reach from its deck is safe too.', on: true },
  { id: 'towns', name: 'Town names', note: 'Cities and villages.', on: true },
]

const pts = []
const KIND = { 62: 'vehicles', 16: 'extract' }
let n = 0
for (const m of map.serverMarkers) {
  if (/vault|keycard room/i.test(m.label)) continue
  const vault = false
  const kind = vault ? 'vault' : /helicopter trader/i.test(m.label) ? 'air' : /extract/i.test(m.label) ? 'heli' : KIND[m.icon] || 'place'
  pts.push({ id: 'p' + n++, l: vault ? 'vaults' : 'places', k: kind, n: m.label, x: r(m.position[0]), z: r(m.position[2]), c: rgb(m.color) })
}
const doorPins = doors.map((d) => {
  const card = /RFIDCard_(\w+)$/.exec(d.accepted?.[0] || '')?.[1]?.toLowerCase()
  if (!CARD_COLOURS[card]) throw new Error('door ' + d.id + ' accepts no known keycard color')
  return { card, x: r(d.position[0]), z: r(d.position[2]) }
}).sort((a, b) => CARD_ORDER.indexOf(a.card) - CARD_ORDER.indexOf(b.card))
for (const d of doorPins) pts.push({ id: 'p' + n++, l: 'vaults', k: 'vault', n: d.card[0].toUpperCase() + d.card.slice(1) + ' keycard room', x: d.x, z: d.z, c: CARD_COLOURS[d.card], card: d.card })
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
// Secrecy guard: only door pins may carry keycard coordinates. Never chests, loot spots, crates, bosses or no-build areas.
const json = JSON.stringify(out)
if (json.match(/chest|lootspot|crate|boss|nobuild|hidden/i)) throw new Error('map.json would contain a staff-only term, refusing to write')
const doorKeys = new Set(doorPins.map((d) => d.x + ',' + d.z))
for (let i = 0; i < secretSpots.length; i += 2) {
  const k = secretSpots[i] + ',' + secretSpots[i + 1]
  if (!doorKeys.has(k) && out.points.some((p) => p.x === secretSpots[i] && p.z === secretSpots[i + 1])) throw new Error('a chest or loot spot coordinate is on the map, refusing to write')
}
const vp = pts.filter((p) => p.l === 'vaults')
if (vp.length !== doors.length || vp.length > 15 || vp.some((p) => p.k !== 'vault')) throw new Error('keycard pins must be exactly the door pins (15 at most)')
fs.writeFileSync(new URL('../../data/map.json', import.meta.url), JSON.stringify(out))
console.log(`map.json: ${pts.length} points, ${circles.length} zone circles, ${out.towns.length} towns`)
const by = {}; pts.forEach((p) => (by[p.l + '/' + p.k] = (by[p.l + '/' + p.k] || 0) + 1)); console.log(by)
