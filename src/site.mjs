// Shared site constants and small HTML helpers used by the page modules.

export const SITE = {
  name: 'Dead Signal Field Guide',
  short: 'Dead Signal',
  discord: 'https://discord.gg/GhWQjP4dQd',
  tagline: 'Fan-made notes for survivors of the Dead Signal DayZ server.',
}

// The dial. Order is left to right. `at` is the position on the 0-100 home tuner.
export const STATIONS = [
  { key: 'start', label: 'Start', href: 'getting-started/', fq: '88.1', at: 4, blurb: 'Spawn, starter gear and the first hour.' },
  { key: 'survive', label: 'Survive', href: 'survival/', fq: '90.3', at: 18, blurb: 'Food, medicine, gear and not dying twice.' },
  { key: 'recipes', label: 'Recipes', href: 'recipes/', fq: '92.7', at: 33, blurb: 'Every craft, combine and build recipe, searchable by item name.' },
  { key: 'raid', label: 'Raid', href: 'raiding/', fq: '95.4', at: 48, blurb: 'Raid charges, points, fuse times and what cannot be breached.' },
  { key: 'vaults', label: 'Vaults', href: 'keycards/', fq: '98.0', at: 63, blurb: 'Keycard colours, key crates and vault doors.' },
  { key: 'world', label: 'World', href: 'koth/', fq: '101.5', at: 79, blurb: 'King of the Hill, factions, quests, market and rarity.' },
  { key: 'credits', label: 'Credits', href: 'credits/', fq: '104.2', at: 94, blurb: 'The people whose work this server stands on.' },
]

// Sidebar groups.
export const NAV = [
  { title: 'Start here', pages: ['getting-started', 'server-info', 'survival', 'food', 'death-respawn'] },
  { title: 'Make things', pages: ['recipes', 'combining'] },
  { title: 'Take and hold', pages: ['raiding', 'keycards', 'koth', 'factions'] },
  { title: 'The world', pages: ['map', 'events', 'hunting', 'quests', 'market', 'rarity'] },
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
  { id: 5, name: 'Epic', c: '#9B5DE5', line: 'Plate carriers, heavy armour, epinephrine. People will fight you for these.' },
  { id: 6, name: 'Legendary', c: '#F08A24', line: 'Sniper rifles, launchers and the best vests.' },
  { id: 7, name: 'Mythic', c: '#E5484D', line: 'Rocket launchers and black key cards. Most players never hold one.' },
  { id: 8, name: 'Exotic', c: '#E9C46A', line: 'A handful of special items, gold key cards among them.' },
]

export const tierChip = (t) => `<span class="chip tier" style="--c:${t.c}"><i></i>${t.name}</span>`

export const CARDS = [
  { name: 'Green', c: '#22c55e', note: 'First rung of the chain. Opens the Green vault, which hands out Blue.' },
  { name: 'Blue', c: '#3b82f6', note: 'Opens the Blue vault, which hands out Red.' },
  { name: 'Red', c: '#ef4444', note: 'Opens the Red vault, which hands out Black.' },
  { name: 'Black', c: '#27272a', note: 'Opens the Black vault, which hands out Purple.' },
  { name: 'Purple', c: '#a855f7', note: 'End of the chain. A vault and a crate, no next card.' },
  { name: 'Orange', c: '#f97316', note: 'Tinned food. Worth a trip if you are hungry.' },
  { name: 'Yellow', c: '#facc15', note: 'Tools for the workbench.' },
  { name: 'Olive', c: '#7a8450', note: 'Sniper kit.' },
  { name: 'Brown', c: '#92602f', note: 'Base building supplies.' },
  { name: 'Pink', c: '#ec4899', note: 'Sweets and soda. Morale, mostly.' },
  { name: 'Cyan', c: '#22d3ee', note: 'Electronics.' },
  { name: 'Grey', c: '#9ca3af', note: 'Vehicle parts.' },
  { name: 'Tan', c: '#d2b48c', note: 'Camo clothing.' },
  { name: 'Gold', c: '#d4a017', note: 'Weapons, the good ones.' },
  { name: 'White', c: '#f4f4f5', note: 'The rarest card. Opens its own crate and its own vault door, nothing else. Winter gear inside.' },
]

// Page art: Codex-generated, text-free. file is in public/img/art, banners are 1600x500.
export const ART = {
  '': { f: 'hero', w: 2000, h: 1125, alt: 'A rusted radio mast on a dark hill sending green signal rings over a misty ruined valley.' },
  'getting-started': { f: 'b-start', alt: 'A cracked road leading into mist toward a faint green beacon on a distant hill.' },
  survival: { f: 'b-survive', alt: 'A workbench with hanging tools beside a small green campfire in dark woods.' },
  'death-respawn': { f: 'b-start', alt: 'A cracked road leading into mist toward a faint green beacon on a distant hill.' },
  recipes: { f: 'b-survive', alt: 'A workbench with hanging tools beside a small green campfire in dark woods.' },
  combining: { f: 'b-survive', alt: 'A workbench with hanging tools beside a small green campfire in dark woods.' },
  raiding: { f: 'b-raid', alt: 'A breached fence and a reinforced door with a green fuse burning toward a charge.' },
  keycards: { f: 'b-vaults', alt: 'A round vault door in a concrete wall with a green card reader glowing beside it.' },
  koth: { f: 'b-koth', alt: 'A ruined hilltop tower with a green beam of light rising into the clouds.' },
  factions: { f: 'b-factions', alt: 'A ring of tents and a flag pole around a fire pit at dusk, a lantern glowing green.' },
  quests: { f: 'b-quests', alt: 'A notice board with pinned papers beside a field radio and a green lamp.' },
  market: { f: 'b-market', alt: 'A trade stall built from a shipping container, with crates, a lantern and a scale.' },
  rarity: { f: 'b-rarity', alt: 'A shelf of eight item silhouettes lit brighter green from left to right.' },
  map: { f: 'b-map', alt: 'A survey chart in thin green lines with contours, a river and small pin markers.' },
  'server-info': { f: 'b-start', alt: 'A cracked road leading into mist toward a faint green beacon on a distant hill.' },
  food: { f: 'b-survive', alt: 'A workbench with hanging tools beside a small green campfire in dark woods.' },
  events: { f: 'b-koth', alt: 'A ruined hilltop tower with a green beam of light rising into the clouds.' },
  hunting: { f: 'b-quests', alt: 'A notice board with pinned papers beside a field radio and a green lamp.' },
  discord: { f: 'b-faq', alt: 'An old field telephone on a rock under a night sky with green signal arcs.' },
  faq: { f: 'b-faq', alt: 'An old field telephone on a rock under a night sky with green signal arcs.' },
  credits: { f: 'b-credits', alt: 'A line of power poles and radio masts marching over hills, each with a small green light.' },
}
