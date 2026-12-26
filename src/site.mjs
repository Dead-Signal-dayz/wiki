// Shared site constants and small HTML helpers used by the page modules.

export const SITE = {
  name: 'Dead Signal Survivor Guide',
  short: 'Dead Signal',
  discord: 'https://discord.gg/GhWQjP4dQd',
  tagline: 'Survivor guide for the Dead Signal DayZ server.',
}

// The dial. Order is left to right. `at` is the position on the 0-100 home tuner.
export const STATIONS = [
  { key: 'start', label: 'Start', href: 'getting-started/', fq: '88.1', at: 4, blurb: 'Spawn, starter gear and the first hour.' },
  { key: 'survive', label: 'Survive', href: 'survival/', fq: '90.3', at: 18, blurb: 'Food, medicine, gear and not dying twice.' },
  { key: 'recipes', label: 'Recipes', href: 'recipes/', fq: '92.7', at: 33, blurb: 'Every craft, combine and build recipe, searchable by item name.' },
  { key: 'raid', label: 'Raid', href: 'raiding/', fq: '95.4', at: 48, blurb: 'Raid charges, points, fuse times and what cannot be breached.' },
  { key: 'vaults', label: 'Keycard rooms', href: 'keycards/', fq: '98.0', at: 63, blurb: 'Keycard colors, key crates and keycard room doors.' },
  { key: 'world', label: 'World', href: 'koth/', fq: '101.5', at: 79, blurb: 'King of the Hill, factions, quests, market and rarity.' },
  { key: 'credits', label: 'Credits', href: 'credits/', fq: '104.2', at: 94, blurb: 'The people whose work this server stands on.' },
]

// Story chapters in reading order. The text is in lore.mjs.
export const LORE = ['lore', 'lore-prologue', 'lore-before', 'lore-outbreak', 'lore-after', 'lore-closed-coast', 'lore-places', 'lore-groups', 'lore-people', 'lore-papers']

// Sidebar groups.
export const NAV = [
  { title: 'Start here', pages: ['getting-started', 'server-info', 'survival', 'food', 'death-respawn'] },
  { title: 'Make things', pages: ['recipes', 'combining'] },
  { title: 'Take and hold', pages: ['raiding', 'keycards', 'labs', 'research-facility', 'koth', 'factions'] },
  { title: 'The world', pages: ['map', 'events', 'hunting', 'quests', 'market', 'rarity'] },
  { title: 'The story', pages: LORE },
  { title: 'More', pages: ['discord', 'faq', 'credits'] },
]

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const tn = (s) => `<code>${esc(s)}</code>`

export const note = (title, html, kind = '') => `<aside class="note ${kind}"><b>${esc(title)}</b>${html}</aside>`
export const soon = (html) => note('Coming soon', html, 'soon')

export function table(head, rows, opts = {}) {
  const num = new Set(opts.num || [])
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${head.map((h, i) => `<th${num.has(i) ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => `<td${num.has(i) ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></div>`
}

export const TIERS = [
  { id: 1, name: 'Poor', c: '#8A8F98', line: 'Junk. Ruined bits and things nobody fights over.' },
  { id: 2, name: 'Common', c: '#C9CDD3', line: 'Everyday gear. Plain clothes, basic food, simple tools.' },
  { id: 3, name: 'Uncommon', c: '#5FBF6A', line: 'Better clothing, decent tools, common ammo. Pick it up.' },
  { id: 4, name: 'Rare', c: '#3D8BE0', line: 'Real weapons, optics and medical supplies that fix more than a scratch.' },
  { id: 5, name: 'Epic', c: '#9B5DE5', line: 'Plate carriers, heavy armor, epinephrine. People will fight you for these.' },
  { id: 6, name: 'Legendary', c: '#F08A24', line: 'Sniper rifles, launchers and the best vests.' },
  { id: 7, name: 'Mythic', c: '#E5484D', line: 'Rocket launchers and black keycards. Most players never hold one.' },
  { id: 8, name: 'Exotic', c: '#E9C46A', line: 'A handful of special items, gold keycards among them.' },
]

export const tierChip = (t) => `<span class="rar" style="--c:${t.c}">${t.name}</span>`

export const CARDS = [
  { name: 'Green', c: '#22c55e', note: 'First rung of the chain. Opens the Green keycard room, which hands out Blue.' },
  { name: 'Blue', c: '#3b82f6', note: 'Opens the Blue keycard room, which hands out Red.' },
  { name: 'Red', c: '#ef4444', note: 'Opens the Red keycard room, which hands out Black.' },
  { name: 'Black', c: '#27272a', note: 'Opens the Black keycard room, which hands out Purple.' },
  { name: 'Purple', c: '#a855f7', note: 'End of the chain. A keycard room and a crate, no next card.' },
  { name: 'Orange', c: '#f97316', note: 'Tinned food. Worth a trip if you are hungry.' },
  { name: 'Yellow', c: '#facc15', note: 'Tools for the workbench.' },
  { name: 'Olive', c: '#7a8450', note: 'Sniper kit.' },
  { name: 'Brown', c: '#92602f', note: 'Base building supplies.' },
  { name: 'Pink', c: '#ec4899', note: 'Sweets and soda. Morale, mostly.' },
  { name: 'Cyan', c: '#22d3ee', note: 'Electronics.' },
  { name: 'Grey', c: '#9ca3af', note: 'Vehicle parts.' },
  { name: 'Tan', c: '#d2b48c', note: 'Camo clothing.' },
  { name: 'Gold', c: '#d4a017', note: 'Weapons, the good ones.' },
  { name: 'White', c: '#f4f4f5', note: 'A normal card. Opens its own crate and its own keycard room door. Winter gear inside.' },
]

// Page art: Codex-generated, text-free. file is in public/img/art, banners are 1600x500.
export const ART = {
  '': { f: 'hero', w: 1920, h: 1080, alt: 'A rusted radio mast on a grassy hill above a foggy valley with a ruined village, a chapel and power poles.' },
}
const A_START = { f: 'b-start', alt: 'A survivor with a backpack walking down a cracked road toward a grey village at dawn.' }
const A_MARKET = { f: 'b-market', alt: 'A trade stall built from a rusted shipping container, with crates, jerry cans and a lantern.' }
const A_KEYS = { f: 'b-keycards', alt: 'A heavy rusted steel door in a mossy concrete wall, with a small keypad beside it.' }
const A_EVENTS = { f: 'b-events', alt: 'A wrecked helicopter and a supply crate with a faded orange parachute in a muddy field.' }
const A_MAP = { f: 'b-map', alt: 'A weathered paper map on a wooden table with a compass, a pencil and a lantern.' }
const A_RARITY = { f: 'b-rarity', alt: 'A wooden shelf with eight salvaged items in a row, from a knife to a rocket tube.' }
const A_HERO = { f: 'b-hero', alt: 'A rusted radio mast on a hill under an overcast sky.' }
Object.assign(ART, {
  'getting-started': A_START, 'server-info': A_START, 'death-respawn': A_START, survival: A_START, food: A_START, hunting: A_START, factions: A_START,
  recipes: A_MARKET, combining: A_MARKET, market: A_MARKET,
  raiding: A_KEYS, keycards: A_KEYS, labs: A_KEYS, 'research-facility': A_KEYS,
  koth: A_EVENTS, events: A_EVENTS,
  map: A_MAP, quests: A_MAP,
  rarity: A_RARITY,
  lore: A_HERO, 'lore-prologue': A_HERO, 'lore-before': A_KEYS, 'lore-outbreak': A_START, 'lore-after': A_START, 'lore-closed-coast': A_HERO, 'lore-places': A_MAP, 'lore-groups': A_MARKET, 'lore-people': A_START, 'lore-papers': A_MAP,
  discord: A_HERO, faq: A_HERO, credits: A_HERO,
})
