// Regenerates data/recipes.json and data/raid.json from the CSV exports.
// Usage: node scripts/gen-data.mjs [--src <csv folder>]   (or WIKI_CSV_DIR, see scripts/config.mjs)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { setting } from './config.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const argSrc = process.argv.indexOf('--src')
const src = argSrc > -1 ? process.argv[argSrc + 1] : setting('WIKI_CSV_DIR', { required: true })

function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '')
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false }
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = '' }
    else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [head, ...rest] = rows
  return rest.filter((r) => r.length > 3).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ''])))
}
const read = (name) => parseCsv(fs.readFileSync(path.join(src, name), 'utf8'))

const MOD_NAMES = {
  VANILLA: 'Vanilla DayZ',
  '@MrNewb_ServerAssets (cookz)': 'CookZ (cooking)',
  '@MrNewb_ServerAssets (more_containers)': 'More Containers',
  '@MrNewb_ServerAssets': 'Server assets',
  '@BaseBuildingPlus': 'Base Building Plus',
  '@MMG-BaseStorage': 'MMG Base Storage',
  '@RaG_BaseItems': 'RaG Base Items',
  '@DayZ-Expansion-Bundle': 'DayZ Expansion',
  '@DeadSignal_VestSystem': 'Modular Vest System',
  '@DeadSignal_BaseKit': 'Dead Signal Base Kit',
  '@DeadSignal_Core': 'Dead Signal Core',
  '@MrNewb_RaidCharge': 'Raid Charge',
  '@SNAFU_Weapons': 'SNAFU Weapons',
  '@CJ187_MoreItems': 'CJ187 More Items',
  '@CannabisPlus': 'Cannabis Plus',
  '@AgricultureCore': 'Agriculture Core',
  '@ForwardOperatorGear': 'Forward Operator Gear',
}
const modName = (m) => MOD_NAMES[m] || m.replace(/^@/, '').replace(/_/g, ' ')

const CAT_BY_MOD = {
  'SNAFU Weapons': 'Weapons & ammo',
  'CookZ (cooking)': 'Food & cooking',
  'Base Building Plus': 'Base building',
  'MMG Base Storage': 'Base building',
  'RaG Base Items': 'Base building',
  'More Containers': 'Base building',
  'Dead Signal Base Kit': 'Base building',
  'Raid Charge': 'Raiding',
  'Modular Vest System': 'Clothing & armour',
  'Forward Operator Gear': 'Clothing & armour',
  'Cannabis Plus': 'Farming',
  'Agriculture Core': 'Farming',
}
const RULES = [
  ['Raiding', /raidcharge|c4stick|detonator|explosive|gunpowder|charcoal|sulfur|grenade|bolt.?cutter/],
  ['Medical', /bandage|saline|bloodbag|epinephrine|morphine|tetracycline|antibiotic|injector|pill|medic|afak|ifak|splint|disinfect|painkiller|vitamin|dressing|tourniquet|startkit|tablet|chelating/],
  ['Weapons & ammo', /ammo|mag_|magazine|rifle|pistol|shotgun|suppressor|optic|handguard|weapon|arrow|crossbow|bayonet|cleaning|gunbelt|barrel_|bipod|buttstock|scope|sight|baseballbat|trap(?!door)/],
  ['Vehicles', /(^|_)car(?!rier|go|tridge|bine|rot|ton|pet)|sparkplug|glowplug|radiator|tire|tyre|wheel|headlight|vehicle|engine|chassis|boat|rotor|gyro|truck|offroad|sedan|carkey/],
  ['Farming', /seed|compost|garden|farm|cannabis|weed|hoe\b|soil|lime|fertil|plant|greenhouse/],
  ['Base building', /fence|watchtower|gate|wall|door|hatch|workbench|flag|lock|barbed|camonet|tent|shelter|crate|barrel|storage|safe|cabinet|container|foundation|floor|roof|stair|pillar|ramp|window|bbp/],
  ['Clothing & armour', /vest|jacket|pants|shirt|boots|shoes|gloves|hat\b|cap\b|helmet|mask|backpack|bag|ghillie|armband|coat|plate|carrier|pouch|holster|belt|hood|bandana|scarf|glasses|sneaker|balaclava|headband|sweater|hoodie|raincoat|poncho/],
  ['Food & cooking', /meat|steak|fillet|fish|apple|banana|pear|plum|tomato|potato|pumpkin|zucchini|pepper|egg|bread|bean|tuna|sardine|spaghetti|rice|honey|jerky|sausage|cheese|milk|soup|cook|sugar|juice|vodka|beer|wine|can\b|food|bait|marmalade|pie|cake|salad|burger|taco|pizza|noodle|dish|stew|meal|water|bottle/],
  ['Tools & materials', /knife|saw|hammer|axe|shovel|pickaxe|screwdriver|wrench|pliers|tape|rope|rag|sewing|repair|kit|lighter|match|torch|flashlight|battery|radio|compass|binocular|stick|stone|fire|wood|log|plank|nail|bone|feather|burlap|strip|wire|metal|sheet|pelt|hook|net|cement|sand|hacksaw|handsaw|tool|spray|canister|leather|case|gas|lizard|headdress|hippack|sack/],
]
function categorise(mod, kind, prod, ing) {
  const s = (prod.join(' ') + ' ' + (prod.length ? '' : ing.map((x) => x.a[0]).join(' '))).toLowerCase()
  if (kind === 'dish') return 'Food & cooking'
  if (kind === 'part' || kind === 'bench') return /^(raid)/.test(s) ? 'Raiding' : 'Base building'
  if (CAT_BY_MOD[mod]) return CAT_BY_MOD[mod]
  for (const [c, re] of RULES) if (re.test(s)) return c
  const s2 = ing.map((x) => x.a[0]).join(' ').toLowerCase()
  for (const [c, re] of RULES) if (re.test(s2)) return c
  return 'Other'
}

const splitTop = (s, sep) => s.split(sep).map((x) => x.trim()).filter(Boolean)

function qtyFrom(note) {
  if (/kept/.test(note)) return 'kept'
  let m = note.match(/consumed (\d+) unit/)
  if (m) return 'x' + m[1]
  if (/whole item/.test(note)) return 'x1'
  if (/consumed/.test(note)) return 'x1'
  return ''
}

function parseIngredients(s) {
  const out = []
  for (const part of splitTop(s, ' ; ')) {
    let names = part.replace(/\[.*$/, '').replace(/\{.*?\}/g, '').trim()
    const note = (part.match(/\[(.*?)\]/) || [, ''])[1]
    let q = qtyFrom(note)
    names = names.replace(/\s*\((health|replaces)[^)]*\)/g, '').trim()
    const inline = names.match(/^(.*?)\s+x(-?\d+|full)$/)
    if (inline) { names = inline[1]; q = q || (inline[2].startsWith('-') ? '' : 'x' + inline[2]) }
    let more = ''
    const mm = names.match(/\(\+(\d+) more\)/)
    if (mm) { more = '+' + mm[1]; names = names.replace(/\s*\/?\s*\(\+\d+ more\)/, '') }
    names = names.replace(/\s*\/\s*\.\.\.$/, '')
    const alts = names.split(/\s[\/|]\s/).map((x) => x.trim()).filter(Boolean)
    if (alts.length) out.push({ a: alts, q, more })
  }
  return out
}

function parseTools(s) {
  if (!s || /^none/i.test(s)) return []
  const set = []
  for (const part of splitTop(s, ' ; ')) {
    let p = part.replace(/^.*?\):\s*/, '').replace(/\s*\.\.\.$/, '')
    for (const alt of p.split(/\s[\/|]\s/)) {
      for (const n of alt.split(', ')) if (/^[A-Za-z0-9_]+$/.test(n.trim()) && !/admin|inventory_base/i.test(n)) set.push(n.trim())
    }
  }
  return [...new Set(set)]
}

function parseProducts(s) {
  const out = []
  for (const part of splitTop(s, ' ; ')) {
    const p = part  .replace(/\s*\((health|replaces)[^)]*\)/g, '').replace(/\s*dish\(es\).*$/, '').replace(/\s+x1$/, '').trim()
    if (/^\(in place/.test(p)) continue
    if (!out.includes(p)) out.push(p)
  }
  return out
}

const KIND = {
  craft: 'craft',
  'workbench book': 'bench',
  'workbench action': 'bench',
  'CookZ dish': 'dish',
  'construction part': 'part',
}
const ACTION = {
  'in-place (no result item)': 'in place',
  'keyword:mount': 'attach',
  'keyword:attach': 'attach',
  'keyword:mix': 'mix',
  'keyword:fill': 'fill',
  'keyword:paint': 'paint',
  'keyword:split': 'split',
  'transform (result replaces an ingredient)': 'transform',
}
const cleanTime = (t) => (t || '').replace(/^cooking time.*/, 'cooking').replace(/^build action$/, 'build').replace(/^anim\s*/, '').replace(/^(\d+(\.\d+)?)$/, '$1 s')

function convert(rows, combine) {
  const out = []
  for (const r of rows) {
    if (r.status !== 'active') continue
    const kind = combine ? 'combine' : KIND[r.category] || 'craft'
    let name = r.rname || ''
    if (name.startsWith('#')) name = ''
    if (kind === 'part') name = r.rclass.replace(':', ' ').replace(/>/g, ' ')
    const o = kind === 'part' ? [r.rclass.split(':')[0] + ' / ' + (r.rclass.split(':')[1] || '')] : parseProducts(r.products)
    const prodList = kind === 'part' ? [r.rclass.split(':')[0]] : parseProducts(r.products)
    const ings = parseIngredients(r.ingredients)
    out.push({
      k: kind,
      g: categorise(modName(r.mod), kind, prodList, ings),
      c: combine ? ACTION[r.category] || 'other' : '',
      n: name,
      o,
      i: parseIngredients(r.ingredients),
      t: parseTools(r.tools),
      tm: cleanTime(r.time),
      id: r.rclass,
    })
  }
  return out
}

const craft = convert(read('recipes_craftable.csv'), false)
const comb = convert(read('recipes_combine.csv'), true)
const all = [...craft, ...comb]
fs.mkdirSync(path.join(root, 'data'), { recursive: true })
fs.writeFileSync(path.join(root, 'data', 'recipes.json'), JSON.stringify(all))

const raidRows = read('raid_requirements.csv')
const raid = {
  breach: raidRows.filter((r) => r.kind === 'charge breach').map((r) => ({
    cls: r.target_class,
    kind: r.target,
    tier: r.tier,
    part: r.first_part_removed,
    pts: Number(r.points_first),
    light: Number(r.light_first),
    heavy: Number(r.heavy_first),
    tl: Number(r.time_first_s),
    th: Number(r.time_first_heavy_s),
    ptsTotal: Number(r.points_total),
    lightTotal: Number(r.light_total),
    heavyTotal: Number(r.heavy_total),
  })),
  params: Object.fromEntries(raidRows.filter((r) => r.kind === 'parameter').map((r) => [r.target, r.count])),
}
fs.writeFileSync(path.join(root, 'data', 'raid.json'), JSON.stringify(raid))
const byKind = {}
all.forEach((r) => (byKind[r.k] = (byKind[r.k] || 0) + 1))
console.log('recipes', all.length, byKind, 'raid rows', raid.breach.length)
