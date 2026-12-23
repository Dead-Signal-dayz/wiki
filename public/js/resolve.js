// Recipe lookups and crafting cost. An ES module: the browser imports it, and the build and the tests import
// the same file, so the numbers on the pages and in the checks come from one place.

const OVERRIDE = { MrNewb_RaidCharge: 'Raid charge', MrNewb_RaidChargeHeavy: 'Heavy raid charge', MrNewb_UnwiredCharge: 'Unwired charge', MrNewb_C4Stick: 'C4 stick', MrNewb_C4Sticks: 'C4 bundle' }

export function nice(t) {
  t = String(t).replace(/\s+x\d+$/, '').trim()
  if (OVERRIDE[t]) return OVERRIDE[t]
  let m
  if ((m = t.match(/^MrNewb_RFIDCard_(\w+)$/i))) return m[1] + ' key card'
  if ((m = t.match(/^MrNewb_KeyCrate_(\w+)$/i))) return m[1] + ' key crate'
  if ((m = t.match(/^MrNewb_Key_(\w+)$/i))) return m[1] + ' key'
  if ((m = t.match(/^MrNewb_Crate_(\w+)$/i))) return m[1] + ' crate'
  let s = t.replace(/^(MrNewbCraft|MrNewb|DeadSignal|BBP|CookZ|RaG|AC|CP|FOG|SNAFU|DS|CJ|Expansion)_?/i, '').replace(/_ColorBase$|_Base$/i, '').replace(/_/g, ' ')
  s = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/\s+/g, ' ').trim()
  if (!s) return t
  return s.toLowerCase().replace(/(^|\s)([a-z])/g, (_, a, b) => a + b.toUpperCase())
}

const KIND_RANK = { craft: 0, combine: 1, dish: 2, bench: 3 }
const NOT_A_BUILD = /de-?craft|destroy|dismantle|disassemble|unpack|deconstruct|salvage|split|empty|refill|repair/i
const stripQty = (s) => String(s).replace(/\s+x\d+$/, '')
const key = (s) => stripQty(s).toLowerCase()

// "Name x3" in an output means the recipe yields 3.
const outYield = (o) => { const m = /\sx(\d+)$/.exec(o); return m ? Number(m[1]) : 1 }
const inQty = (q) => { const m = /^x(\d+)$/.exec(q || ''); return m ? Number(m[1]) : 1 }

export function seconds(tm) {
  const m = /^([\d.]+)\s*s$/.exec(tm || '')
  return m ? Number(m[1]) : 0
}

export function index(rows) {
  const byOut = new Map(), usedIn = new Map(), toolFor = new Map(), names = new Map()
  const push = (m, k, r) => { if (!m.has(k)) m.set(k, []); const a = m.get(k); if (a[a.length - 1] !== r) a.push(r) }
  for (const r of rows) {
    for (const o of r.o) { push(byOut, key(o), r); if (!names.has(key(o))) names.set(key(o), stripQty(o)) }
    for (const x of r.i) for (const a of x.a) { push(usedIn, key(a), r); if (!names.has(key(a))) names.set(key(a), stripQty(a)) }
    for (const t of r.t) { push(toolFor, key(t), r); if (!names.has(key(t))) names.set(key(t), t) }
  }
  return { rows, byOut, usedIn, toolFor, names }
}

// The recipe used to make an item, or null when it is a base item.
// A recipe with one ingredient line is nearly always a conversion or a take-apart (bag to sack, tool to nails), not
// a way to build the item, so it is only used when nothing else makes the item.
const lines = (r) => r.i.filter((x) => x.q !== 'kept').length
export function pick(idx, item, path = new Set()) {
  const k = key(item)
  const cands = (idx.byOut.get(k) || []).filter((r) => r.k in KIND_RANK && !NOT_A_BUILD.test(r.id + ' ' + r.n) && !r.i.some((x) => x.a.some((a) => key(a) === k || path.has(key(a)))) && r.i.length)
  cands.sort((a, b) => (lines(b) > 1) - (lines(a) > 1) || KIND_RANK[a.k] - KIND_RANK[b.k] || a.i.length - b.i.length || a.id.localeCompare(b.id))
  return cands[0] || null
}

// What it takes to make `qty` of `item`. deep=false stops after one step.
// Returns { raw: Map(name -> count), tools: Set(name), steps: [{ item, recipe, times }], seconds, unknownTime }
export function cost(idx, item, qty = 1, deep = true) {
  const raw = new Map(), tools = new Set(), steps = []
  let secs = 0, unknown = false
  const addRaw = (name, n) => raw.set(name, (raw.get(name) || 0) + n)
  const go = (name, need, path, top) => {
    const k = key(name)
    let r = (top || deep) ? pick(idx, name, path) : null
    if (r && !top && lines(r) < 2) r = null
    if (!r) { addRaw(idx.names.get(k) || stripQty(name), need); return }
    const out = r.o.find((o) => key(o) === k) || r.o[0]
    const times = Math.ceil(need / outYield(out))
    steps.push({ item: idx.names.get(k) || stripQty(name), recipe: r, times })
    const t = seconds(r.tm)
    if (t) secs += t * times; else unknown = true
    const next = new Set(path); next.add(k)
    for (const x of r.i) {
      const first = x.a[0]
      if (x.q === 'kept') { tools.add(idx.names.get(key(first)) || stripQty(first)); continue }
      go(first, inQty(x.q) * times, next, false)
    }
    for (const t of r.t) tools.add(idx.names.get(key(t)) || t)
  }
  go(item, qty, new Set(), true)
  return { raw, tools, steps, seconds: secs, unknownTime: unknown }
}

export const sortedRaw = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))

export function minutes(s) {
  s = Math.round(s)
  const m = Math.floor(s / 60), r = s % 60
  return m ? (r ? `${m} min ${r} s` : `${m} min`) : `${r} s`
}
