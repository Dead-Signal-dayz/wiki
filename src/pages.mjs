import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE, STATIONS, TIERS, CARDS, tierChip, note, soon, table, esc } from './site.mjs'
import { nice } from './names.mjs'
import { addLorePages } from './lore.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const recipes = JSON.parse(fs.readFileSync(path.join(root, 'data', 'recipes.json'), 'utf8'))
const raid = JSON.parse(fs.readFileSync(path.join(root, 'data', 'raid.json'), 'utf8'))

const ws = (id) => `https://steamcommunity.com/sharedfiles/filedetails/?id=${id}`
const ext = (href, text) => `<a href="${href}" rel="noopener">${esc(text)}</a>`
const wsl = (id, text) => ext(ws(id), text || `Workshop ${id}`)
const mins = (s) => {
  const m = Math.floor(s / 60), r = Math.round(s % 60)
  return m ? (r ? `${m} min ${r} s` : `${m} min`) : `${r} s`
}
const count = (k) => recipes.filter((r) => r.k === k).length
const discord = `<a href="${SITE.discord}" rel="noopener">Discord</a>`
const imgMap = fs.existsSync(path.join(root, 'data', 'item-images.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'data', 'item-images.json'), 'utf8')) : {}
const PH = '<span class="ico ph" aria-hidden="true"><svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/></svg></span>'
function ico(cls, label, px = 104) {
  const f = imgMap[cls.toLowerCase()]
  if (!f) return PH
  return `<img class="ico" src="@/img/items/${f}-s.webp"${px < 70 ? ` srcset="@/img/items/${f}-xs.webp 64w, @/img/items/${f}-s.webp 160w" sizes="${px}px"` : ''} width="${px}" height="${px}" loading="lazy" decoding="async" alt="${esc(label)}">`
}
const card = (item) => {
  const [cls, label] = Array.isArray(item) ? item : [item, nice(item)]
  return `<figure class="icard">${ico(cls, label)}<figcaption>${esc(label)}</figcaption></figure>`
}
const strip = (items) => `<div class="istrip">${items.map(card).join('')}</div>`
const RAR_EX = { 1: [['pipe', 'Pipe'], ['stoneknife', 'Stone knife'], ['matchbox', 'Matchbox']], 2: [['sneakers_white', 'White sneakers'], ['bomberjacket_blue', 'Blue bomber jacket'], ['canteen', 'Canteen']], 3: [['firstaidkit', 'First aid kit'], ['waterbottle', 'Water bottle'], ['battery9v', '9V battery']], 4: [['salinebag', 'Saline bag'], ['acogoptic', 'ACOG optic'], ['handcuffs', 'Handcuffs']], 5: [['platecarriervest', 'Plate carrier'], ['epinephrine', 'Epinephrine'], ['nvgoggles', 'Night vision goggles']], 6: [['sv98', 'SV-98 rifle'], ['m79', 'M79 launcher'], ['smershvest', 'Smersh vest']], 7: [['rpg7', 'RPG-7'], ['law', 'LAW launcher'], ['mrnewb_rfidcard_black', 'Black keycard']], 8: [['mrnewb_rfidcard_gold', 'Gold keycard'], ['mrnewb_securecase_kappa', 'Kappa secure case']] }

function ingText(r) {
  return r.i.map((x) => `${esc(nice(x.a[0]))}${x.q && x.q !== 'kept' ? ' ' + esc(x.q) : ''}${x.q === 'kept' ? ' (kept)' : ''}`).join(', ')
}
const chargeRecipes = recipes.filter((r) => r.g === 'Raiding' && r.k !== 'part')
const chargeChain = ['MrNewbCraftC4Bundle', 'MrNewbCraftExplosive', 'MrNewbCraftUnwiredCharge'].map((id) => recipes.find((r) => r.id === id)).filter(Boolean)

// raid breach summary, grouped by piece and tier, with player labels
const PIECE = {
  'BBP door': 'Base door, window or hatch',
  'BBP gate': 'Base gate or hangar roof',
  'Expansion door': 'Large wall door',
  'Expansion gate': 'Large wall gate',
  'Expansion hatch': 'Large floor hatch',
}
const pieceLabel = (k) => PIECE[k] || (/metal/.test(k) ? 'Metal fence gate' : /wood/.test(k) ? 'Wooden fence gate' : k.charAt(0).toUpperCase() + k.slice(1))
function breachSummary() {
  const groups = new Map()
  for (const b of raid.breach) {
    const label = pieceLabel(b.kind)
    const tier = /^T\d$/.test(b.tier) ? 'Tier ' + b.tier.slice(1) : '-'
    const key = [label, tier, b.light, b.heavy].join('|')
    if (!groups.has(key)) groups.set(key, { label, tier, b })
  }
  return [...groups.values()]
    .sort((a, c) => a.label.localeCompare(c.label) || a.tier.localeCompare(c.tier))
    .map((g) => [esc(g.label), esc(g.tier), String(g.b.light), String(g.b.heavy), mins(g.b.tl), mins(g.b.th)])
}

const CHAIN = ['Green', 'Blue', 'Red', 'Black', 'Purple']
const cardLi = (c) => { const k = 'mrnewb_rfidcard_' + c.name.toLowerCase(); return `<li>${imgMap[k] ? ico(k, c.name + ' keycard', 52).replace('class="ico"', 'class="ico rfid-img"') : `<span class="rfid" style="--c:${c.c}" aria-hidden="true"></span>`}<b>${c.name}</b><small>${c.note}</small></li>` }

// ---------- pages ----------
export const pages = []
const add = (p) => pages.push(p)

const homeStations = STATIONS.map((s) => ({ at: s.at, title: s.label, blurb: s.blurb, href: '@/' + s.href }))
const total = recipes.length

// HOME
add({
  slug: '',
  title: 'Home',
  desc: 'Survivor guide to the Dead Signal DayZ server: guides, every crafting recipe, raiding, keycards, King of the Hill and more.',
  station: '',
  wide: true,
  body: `
<section class="hero">
  <img class="hero-art" src="@/img/art/hero.webp" srcset="@/img/art/hero-1000.webp 1000w, @/img/art/hero.webp 1920w" sizes="100vw" width="1920" height="1080" alt="A rusted radio mast on a grassy hill above a foggy valley with a ruined village, a chapel and power poles." decoding="async" fetchpriority="high">
  <div>
    <h1>Dead Signal<em>Survivor guide</em></h1>
    <p class="lede">Someone is still broadcasting. These are the notes we keep taped inside the radio: what to eat, what to build, which doors to blow and which to swipe.</p>
    <p class="hero-log">Made by players, for players.<br>${total} recipes you can search by item name.<br>Server updates can change details. The Discord has the latest.</p>
    <div class="btns"><a class="btn" href="@/getting-started/">Start here</a><a class="btn ghost" href="@/recipes/">Open the recipe bench</a></div>
  </div>
  <div class="tuner js-only" data-stations='${esc(JSON.stringify(homeStations)).replace(/'/g, '&#39;')}'>
    <div class="tuner-top"><span>TUNER</span><output aria-live="off">87.9</output></div>
    <div class="scale">
      <svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 101 }, (_, i) => `<line x1="${i * 10}" x2="${i * 10}" y1="0" y2="${i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10}" stroke="${i % 10 === 0 ? '#71717a' : '#3f3f46'}" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
      ${STATIONS.map((s) => `<button type="button" class="st" style="left:${s.at}%">${s.label}</button>`).join('')}
    </div>
    <label class="sr" for="tune">Tune the dial</label>
    <input id="tune" type="range" min="0" max="100" step="0.5" value="4">
    <div class="rx"><canvas aria-hidden="true"></canvas><div class="rx-body"><h2>Start</h2><p>Spawn, starter gear and the first hour.</p><a class="go" href="@/getting-started/">Open this page</a></div></div>
    <p class="tuner-hint">Drag the needle, or use the arrow keys. Stations lock in. Between them is static.</p>
  </div>
</section>

<section class="index">
  <h2>All guides</h2>
  <ol class="log">
    {{LOG}}
  </ol>
</section>

<section class="split">
  <div class="a"><h2>Read these first</h2></div>
  <div class="b prose">
    <p><strong>Charges break doors, gates, hatches and windows.</strong> Walls, floors and roofs cannot be breached at all, so put your effort into the doors. See <a href="@/raiding/">Raiding</a>.</p>
    <p><strong>Cards open doors.</strong> 15 colored keycards, each opening its own keycard room. Five of them also form a chain, Green to Blue to Red to Black to Purple. Thirty crates hide in buildings around the map and want a color key. See <a href="@/keycards/">Keycard rooms</a>.</p>
    <p><strong>There are labs under the map.</strong> Four of them, dark until somebody finds the power switch. See <a href="@/labs/">Underground labs</a>.</p>
    <p><strong>Search by name.</strong> Type "plank" into the recipe bench and it lists every recipe that uses planks.</p>
    <div class="btns"><a class="btn" href="${SITE.discord}" rel="noopener">Join the Discord</a><a class="btn ghost" href="@/faq/">Read the FAQ</a></div>
  </div>
</section>`,
})

// GETTING STARTED
add({
  slug: 'getting-started',
  title: 'Getting started',
  nav: 'Getting started',
  fq: '88.1',
  desc: 'Your first hour on Dead Signal: choosing a spawn town, starter gear, quests, traders and the safe zone.',
  station: 'start',
  body: `
<h1>Getting started</h1>
<p class="lede">You are alive, you have a little kit and the sky is quiet. Here is your first hour, in the order that usually works.</p>

<h2>How to join</h2>
<p>Join the ${discord} first. The pinned messages there have the current connection details, so this page does not copy them and risk going stale. Dead Signal is a PvPvE server: you fight other players and the computer-run threats at the same time, so expect company you did not invite.</p>
<p>Once you are in, <a href="@/discord/">link your Discord account</a> so your roles follow you into the game.</p>

<h2>Where you spawn</h2>
<p>You choose a town: <strong>Berezino</strong>, <strong>Solnichniy</strong>, <strong>Elektrozavodsk</strong> or <strong>Chernogorsk</strong>. All four are on the coast, and each has several spawn spots, so you will not always start on the same street. Playing with friends? Agree on a town first.</p>

<h2>What you start with</h2>
<p>Every new survivor gets plain starter clothing, named "Freshie", and a little food. Some starting outfits are themed by job. You also carry an <strong>ID card</strong>, a license-style card made for your character.</p>
<p>The starter set keeps you warm. That is all it does.</p>
${strip(['Jeans_Blue', 'TShirt_Grey', 'Sneakers_Black', 'Apple'])}

<h2>The first hour</h2>
<ol class="steps">
  <li><div><strong>Check your pockets.</strong> Open the inventory and see what fits where. Vests and pouches are made to fit each other, so try swapping them.</div></li>
  <li><div><strong>Start the quests.</strong> The first one begins by itself and sends you to the ship. Most quest givers stand on its top deck. Items marked BARTER are worth keeping for hand-ins.</div></li>
  <li><div><strong>Find water and food.</strong> Cook what you find.</div></li>
  <li><div><strong>Learn the colors.</strong> Items carry a colored strip for rarity. Gray is junk, green is useful, blue and purple are worth a second look. See <a href="@/rarity/">Rarity tiers</a>.</div></li>
  <li><div><strong>Visit the traders.</strong> Open the <a href="@/map/">map</a>, find the nearest Trader Extract and take the helicopter to the market ship. The purple smoke on the top deck takes you on to the market hall. Sell loot, buy kit. See <a href="@/market/">Market</a>.</div></li>
  <li><div><strong>Plan a base.</strong> Doors are the weak point of every base. Read <a href="@/raiding/">Raiding</a> before you pick a spot.</div></li>
</ol>

<h2>The safe zone</h2>
<p>The <strong>market ship</strong> and its <strong>market hall</strong> are the only safe place. Nobody takes damage there and nobody can plant a charge, so you can shop without watching your back.</p>
<h2>Getting to the ship</h2>
<p>Four <strong>Trader Extract</strong> helicopters are marked on your map: <strong>NWAF</strong> (north west airfield), <strong>NEF</strong> (north east fields), <strong>CF</strong> (central fields) and <strong>Balota</strong>. Stand in the green smoke and wait out the countdown. To go back, use the smoke at the helicopter on the ship. You land near the pad you left from.</p>
<h2>On the ship</h2>
<p>The ship will never sail again. Its top deck is a community center now: a well with clean water, a soup kitchen, a garden with a greenhouse, notice boards and a fire ring. Most quest givers and the Dispatch board are here too.</p>
<p>The traders are in the <strong>market hall</strong>. Stand in the <strong>purple smoke</strong> on the top deck for 10 seconds and you are there. The purple smoke in the corner of the hall where you arrive brings you back to the deck.</p>
<h2>Cars and helicopters</h2>
<p>Both are sold in one place, the hangar at the <strong>Krasnostav airstrip</strong>. It is <strong>not a safe zone</strong>. Other survivors can shoot you there, so look around before you walk in with cash. More on the <a href="@/market/">Market</a> page.</p>

<h2>Good to know</h2>
<ul>
  <li><strong>Restarts.</strong> The server restarts four hours after it last started. A banner warns you at 20, 15, 10 and 5 minutes, then every minute for the last five. Get somewhere safe.</li>
  <li><strong>Logging out in a fight.</strong> Logging out puts you to sleep and starts a countdown. Leaving mid-fight is not free.</li>
  <li><strong>Rolled your vehicle?</strong> A wrench flips it back onto its wheels.</li>
  <li><strong>Protect your base.</strong> A raid alarm kit tells you when someone is at the door.</li>
  <li><strong>Lost?</strong> The pause menu has a Wiki button, and <code>/top</code> opens the Leaderboard.</li>
</ul>`,
})

// SURVIVAL
add({
  slug: 'survival',
  title: 'Survival and crafting',
  nav: 'Survival and crafting',
  fq: '90.3',
  desc: 'Loot sources, food, medicine, farming, gear and base building on Dead Signal.',
  station: 'survive',
  body: `
<h1>Survival and crafting</h1>
<p class="lede">Loot gets you started and crafting keeps you alive. This page says where to look. The <a href="@/recipes/">recipe bench</a> says what to bring.</p>

<h2>Where loot comes from</h2>
<dl class="facts">
  <dt>Loot boxes</dt><dd>Boxes and cases in four tiers. Higher tier, better contents. Metal cases hold guns more often.</dd>
  <dt>Gun cases</dt><dd>Pistol, rifle and shotgun cases. Hold the key to open. Gun case keys turn up as loot.</dd>
  <dt>Oil rig</dt><dd>A platform out at sea with armed guards. Loot lies on the main deck and on the floor above it, in the upper crew quarters and on the mezzanine. Several stairs lead up, so watch more than one. Its locked room takes the <a href="@/keycards/">Oil Rig Storage Keycard</a>.</dd>
  <dt>Beach radio station</dt><dd>A walled station on a platform by the shore. Walk in over the causeway from the beach, or come by boat and use one of the two slips. Look in the radio building, the radar building, the guard shed, the tower and the containers.</dd>
  <dt>Buried barrels</dt><dd>Hundreds are buried across the map. Dig one up with a shovel. They hold less than a box, but nobody is watching them.</dd>
  <dt>Crash wrecks</dt><dd>Helicopter wreck sites with locked crates. A Military key opens them.</dd>
  <dt>Keyed crates</dt><dd>Police, Civilian, Hunter, Military and Fishing crates each want their own key, and the key is used up. Color key crates sit inside buildings, two per color. More in <a href="@/keycards/">Keycard rooms</a>.</dd>
  <dt>Airdrops</dt><dd>Military drops arrive on a timer. They are loud, and others will come for them.</dd>
</dl>

<h2>Food</h2>
<p>There are ${count('dish')} cooked dishes on top of basic cooking: baked potato boxes, sausages, stews, soups, canned goods and more. A dish usually needs a few ingredients, such as potatoes, cheese and meat. Open the recipe bench and pick <strong>Cooking</strong> to see them all. What traders sell, and where the real food comes from, is on <a href="@/food/">Food and water</a>.</p>

<h2>Rain catcher</h2>
<p>A rain catcher gives your base clean water without a well.</p>
<ol class="steps">
  <li><div><strong>Gather the parts.</strong> One rope, four metal sheets, four long sticks and a burlap sack. Keep them on you or on the ground within 2 m.</div></li>
  <li><div><strong>Craft the kit.</strong> Hold the rope and combine it with a metal sheet.</div></li>
  <li><div><strong>Place it under open sky.</strong> Take the kit in your hands and look at flat, clear ground about 2 m in front of you. It cannot go in another clan's territory. Pick the spot with care. Once it stands you cannot pick it up again.</div></li>
  <li><div><strong>Fill up.</strong> Hold a bottle, canteen, pot or bucket, look at the catcher and use Drain liquid. Coffee cups, mugs and the coffee thermos do not take water.</div></li>
</ol>
<p>It holds up to 200 liters. Heavy rain adds about 750 ml a minute. In dry weather it still gathers about 20 ml a minute, up to 20 liters. The rain catcher is made by Crowley (gononono). See <a href="@/credits/">Credits</a>.</p>

<h2>Medicine</h2>
${strip([['BandageDressing', 'Bandage'], 'Epinephrine', ['SalineBag', 'Saline bag']])}
<p>Field treatment kits, injectors and pills each have their own use. Saline and epinephrine are rare finds. When someone dies, their belongings go into a body bag at that spot.</p>

<h2>Farming</h2>
<p>Grow your own food. A compost bin needs 10 wooden planks and 20 nails. Cannabis plants and growing stations are also available.</p>

<h2>Base building</h2>
${strip(['Hatchet', 'Hacksaw', 'Shovel', 'Crowbar', ['SledgeHammer', 'Sledgehammer']])}
<p>Bases have three tiers: wood, then metal, then concrete. Pieces are made at a <strong>workbench</strong>. Attach a blueprint to the bench, put the materials in it, and craft the kit while you stand within 10 m.</p>
<ul>
  <li>Walls, floors and roofs cannot be breached. Doors, gates, hatches and windows can.</li>
  <li>Fence and watchtower kits from the base-building set are craftable. The plain fence kits are not.</li>
  <li>You can craft a territory flag kit.</li>
  <li>Locks are keypads. They need no battery.</li>
</ul>
<p>Every piece has a recipe in the bench under <strong>Build part</strong>. Try searching "door".</p>

<h2>Weapons</h2>
<p>The server carries more than 200 different guns, and over 470 once every finish and camo is counted, plus about 40 melee weapons. Most come from loot, crates and keycard rooms, and traders buy any you do not need.</p>
<p>Heavy .338 and .50 semi-automatic rifles hit hard but fire slowly, and many rifles and machine guns climb on full auto. Fire in short bursts.</p>

<h2>Gear</h2>
${strip([['PlateCarrierVest', 'Plate carrier'], ['AliceBag_Green', 'Alice backpack'], ['MountainBag_Green', 'Mountain backpack'], ['HuntingBag', 'Hunting backpack']])}
<p>Vests, rigs and fifteen kinds of pouch are made to fit each other. Most pairings attach. A few are refused on purpose, so a small vest cannot carry a huge pouch.</p>

<h2>Armor</h2>
<p>Armor cuts the damage of a hit and wears out as it takes them. Paragon vests and helmets stop the most, but they are not magic: rifle hits can still knock you out, and they wear out in a long fight.</p>
<p>This is how many chest hits it takes at close range against armor in good condition. Bleeding or a knockout can end a fight sooner.</p>
${table(['Round', 'No armor', 'Plate carrier', 'Best Paragon vest'], [
  ['5.56', '1', '4', '6'],
  ['5.45', '1', '3', '5'],
  ['.308', '1', '3', '4'],
  ['.338', '1', '2', '3'],
  ['12.7x55', '1', '3', '4'],
  ['.300 Blackout', '2', '4', '6'],
  ['4.6x30 (MP7)', '3', '7', '12'],
], { num: [1, 2, 3] })}`,
})

// DEATH
add({
  slug: 'death-respawn',
  title: 'Death and respawn',
  nav: 'Death and respawn',
  fq: '91.0',
  desc: 'What happens when you die on Dead Signal: the respawn menu, body bags, and getting your gear back.',
  station: 'survive',
  body: `
<h1>Death and respawn</h1>
<p class="lede">You will die. What matters is how fast you get back to your body bag.</p>
<h2>How to respawn</h2>
<p>When you die, the screen shows "You are dead" and the respawn menu opens by itself a moment later. Pick <strong>Respawn</strong>, choose a town (Berezino, Solnichniy, Elektrozavodsk or Chernogorsk), and you are back as a new survivor. If the menu does not appear, press Esc.</p>
<h2>Getting your gear back</h2>
<p>Your belongings go into a <strong>body bag</strong> where you fell. Go back for it. Anyone can search it, so move fast, or bring a friend to cover you. If someone else has already taken it, it is gone. A body bag is too heavy for any inventory, so you carry it in your hands.</p>
<h2>Waiting to respawn</h2>
<p>There is a short wait before you can respawn again. Use it to plan your run back.</p>`,
})

// RECIPES
add({
  slug: 'recipes',
  title: 'Recipe browser',
  nav: 'Recipe browser',
  fq: '92.7',
  desc: 'Search every craft, cooking, workbench, build and combine recipe on Dead Signal by item name, ingredient, tool or category.',
  station: 'recipes',
  wide: true,
  scripts: ['recipes.js'],
  body: `
<h1>Recipe bench</h1>
<p class="lede">${total} recipes. Type an item, pick a category, or click an ingredient to put it on the bench and see everything it goes into.</p>
<div class="bench">
  <form class="bench-rail" onsubmit="return false" aria-label="Recipe filters">
    <div><label for="q">Search</label><input id="q" type="search" placeholder="Plank, hacksaw, door kit" autocomplete="off"></div>
    <fieldset><legend>Kind</legend><div class="kinds">
      <label><input type="checkbox" value="craft" checked>Craft<span>0</span></label>
      <label><input type="checkbox" value="dish" checked>Cooking<span>0</span></label>
      <label><input type="checkbox" value="bench" checked>Workbench<span>0</span></label>
      <label><input type="checkbox" value="part" checked>Build part<span>0</span></label>
      <label><input type="checkbox" value="combine" checked>Combine<span>0</span></label>
    </div></fieldset>
    <div><label for="cat">Category</label><select id="cat"><option value="">All categories</option></select></div>
    <div><label for="tool">Tool</label><select id="tool"><option value="">Any tool</option></select></div>
    <div><label id="bench-label">On the bench</label><div class="slots" id="slots" aria-labelledby="bench-label"></div></div>
    <button class="reset" type="button" id="reset">Clear everything</button>
  </form>
  <div class="bench-out">
    <p class="bench-count" id="count" aria-live="polite">Loading recipes...</p>
    <ul class="rlist" id="rlist"></ul>
    <p class="more-btn"><button class="btn ghost" type="button" id="more" hidden>Show more</button></p>
    <dialog id="imgdlg" aria-labelledby="imgdlg-name"><img alt="Item picture" loading="lazy" width="512" height="512"><p id="imgdlg-name"></p><form method="dialog"><button>Close</button></form></dialog>
    <noscript><p class="note">The recipe bench needs JavaScript. Ask on the Discord if you cannot use it.</p></noscript>
    ${note('How to read a row', `<p>The big name is the item. The small gray code under it is the exact name the game uses, which you need for admin commands or a bug report. Press <strong>copy</strong> to grab it.</p><p><strong>x3</strong> means three are used up. <strong>kept</strong> means the item stays with you, and may lose some durability. When an ingredient has alternatives, the first is shown and the others follow after "or".</p>`)}
  </div>
</div>`,
})

// COMBINING
const combineByAction = {}
recipes.filter((r) => r.k === 'combine').forEach((r) => (combineByAction[r.c] = (combineByAction[r.c] || 0) + 1))
const actionRows = Object.entries(combineByAction).sort((a, b) => b[1] - a[1]).map(([a, n]) => [esc(a.charAt(0).toUpperCase() + a.slice(1)), String(n)])
add({
  slug: 'combining',
  title: 'Combining recipes',
  nav: 'Combining recipes',
  fq: '93.6',
  desc: 'How combining items works on Dead Signal: attach, repair, fill and transform, with counts per action.',
  station: 'recipes',
  body: `
<h1>Combining recipes</h1>
<p class="lede">Combining means putting two items together in your inventory. Some make a new item. Most just change one of the two.</p>
<h2>How to combine</h2>
<p>Drag one item onto another, or open the item menu and pick the action. If the pair is a recipe, the action appears. If nothing shows, that pair does not combine.</p>
<h2>What kinds exist</h2>
<p>There are ${count('combine')} combine recipes. Most are weapon attachments, repairs and cleaning.</p>
${table(['Action', 'Recipes'], actionRows, { num: [1] })}
<ul>
  <li><strong>In place</strong> means no new item appears. Cleaning a weapon, repairing, filling and loading work like this.</li>
  <li><strong>Transform</strong> means the result replaces one of the ingredients.</li>
  <li><strong>Attach</strong> and <strong>mix</strong> make a new item from the two.</li>
</ul>
<h2>Example: building a raid charge</h2>
<p>Four crafts in a row turn scrap into a charge you can plant.</p>
${table(['Result', 'You need', 'Time'], chargeChain.map((r) => [esc(nice(r.o[0])), ingText(r), esc(r.tm)]))}
<p><a class="btn" href="@/recipes/#k=combine">Browse all combine recipes</a></p>
${note('Not listed here', '<p>Stacking items, pouring liquids and plain slot attach and detach are normal game actions, not recipes.</p>')}`,
})

// RAIDING
const P = raid.params
add({
  slug: 'raiding',
  title: 'Raiding and base building',
  nav: 'Raiding',
  fq: '95.4',
  desc: 'How raiding works on Dead Signal: raid charges, how many you need per door tier, fuse times and what cannot be breached.',
  station: 'raid',
  body: `
<h1>Raiding and base building</h1>
<p class="lede">Bases fall to raid charges, and only at doors. Bullets, axes and grenades will not get you through a wall.</p>

<h2>What can be breached</h2>
${table(['Piece', 'Raid charge works?'], [
  ['Doors, gates, hatches and windows on player bases', 'Yes'],
  ['Wood and metal fence gates', 'Yes'],
  ['Large wall doors, gates and floor hatches', 'Yes'],
  ['Walls, floors, roofs, stairs, pillars, ramps', 'No'],
  ['Safes and locks', 'No'],
  ['Keycard room doors', 'No'],
])}
<p>On a piece that cannot be breached you do not even get the plant option. Blow the door and walk in. Everything else stays standing.</p>

<h2>Using a charge</h2>
${table(['Step', 'What to know'], [
  ['Plant', `${P.plant_seconds} seconds, crouched, within 3 m of the door`],
  ['Fuse', `${P.fuse_seconds} seconds. Get away from the blast.`],
  ['Defuse', `Anyone can defuse it in ${P.defuse_seconds} seconds with bare hands`],
  ['One at a time', 'Only one charge can sit on a door. Plant the next after the first blows or is defused.'],
  ['Blast', 'Hurts a lot up close, less at range. Walls block it.'],
  ['Build lock', `After a raid, nobody can build within ${P.no_build_radius_m} m for ${P.no_build_minutes} minutes`],
  ['Safe zones', 'You cannot plant or breach inside a safe zone'],
])}
<p>A light charge counts for 1, a heavy charge for 2. Higher tier doors need more. Each light charge costs you ${mins(P.plant_seconds + P.fuse_seconds)} of planting and waiting, which is why a tier 3 door takes minutes.</p>

<h2>Making a charge</h2>
${strip([['MrNewb_RaidCharge', 'Raid charge'], ['MrNewb_RaidChargeHeavy', 'Heavy raid charge'], ['MrNewb_C4Stick', 'C4 stick'], ['DuctTape', 'Duct tape'], ['PersonalRadio', 'Personal radio'], ['ElectronicRepairKit', 'Electronic repair kit'], ['BurlapSack', 'Burlap sack']])}
<p><strong>Raid charge.</strong> Make gunpowder from charcoal and sulfur. Five gunpowder and a burlap sack make an explosive. The explosive plus a personal radio makes the charge. Raw totals: 5 charcoal, 5 sulfur, 1 burlap sack, 1 personal radio.</p>
<p><strong>Heavy raid charge.</strong> Two C4 sticks and 25 duct tape make a bundle. Add a detonator, then an electronic repair kit. Raw totals: 2 C4 sticks, 25 duct tape, 1 detonator, 1 electronic repair kit.</p>
<p>The recipe bench has the full steps. Search "charge".</p>

<h2>How many charges</h2>
${table(['Piece', 'Tier', 'Light charges', 'Heavy charges', 'Time, light', 'Time, heavy'], breachSummary(), { num: [2, 3] })}
<p>Times assume nobody defuses and you plant the charges one after the other.</p>
${note('Tier 2 note', '<p>Right now a tier 2 door, gate or hatch takes the same single charge as tier 1. Tier 3 is the real wall. The Discord has current numbers.</p>', 'warn')}

<h2>Other ways in</h2>
${strip(['Hatchet', 'Crowbar', ['ExpansionBoltCutters', 'Bolt cutters'], 'Hacksaw', ['HandSaw', 'Handsaw'], 'Shovel', ['SledgeHammer', 'Sledgehammer']])}
<ul>
  <li><strong>Take it apart from the inside.</strong> Pieces of a player base can be dismantled with a hatchet or crowbar, about 2 seconds a piece, but only from the inner side, and not inside someone else's territory.</li>
  <li><strong>Barbed wire.</strong> Bolt cutters take 300 seconds and are used up doing it.</li>
  <li><strong>Territory flag.</strong> Anyone with tools can take one apart, top first: pole with a hacksaw or handsaw (20 s), support with a shovel (20 s), base with a sledgehammer (10 s).</li>
  <li><strong>Not possible:</strong> breaking locks on walls, fences, tents or containers, and cracking safes.</li>
</ul>

<h2>Building so you last</h2>
${strip([['MrNewb_RaidAlarmKit', 'Raid alarm kit']])}
<ul>
  <li>Use tier 3 doors where you can. They are the only ones that make a raider wait.</li>
  <li>Put a raid alarm up so you hear about it before the fuse is lit.</li>
  <li>Anyone nearby can defuse a charge in ${P.defuse_seconds} seconds, so someone watching the door beats a thicker door.</li>
</ul>`,
})

// KEYCARDS
add({
  slug: 'keycards',
  title: 'Keycard rooms',
  nav: 'Keycard rooms',
  fq: '98.0',
  desc: 'Keycard colors, the Green to Purple chain, key crates, keycard room doors and keyed crates on Dead Signal.',
  station: 'vaults',
  body: `
<h1>Keycard rooms</h1>
<p class="lede">15 colored keycards. Each one opens its own matching keycard room and its own crate, and five of the colors also lead on to the next.</p>

<h2>The cards</h2>
<p>Start with Green. These five lead on to each other.</p>
<ul class="cards">${CARDS.filter((c) => CHAIN.includes(c.name)).map(cardLi).join('')}</ul>
<p>The other ten each open their own keycard room too, with a different kind of loot behind each.</p>
<ul class="cardlist">${CARDS.filter((c) => !CHAIN.includes(c.name)).map(cardLi).join('')}</ul>

<h2>The chain</h2>
<div class="chain" role="img" aria-label="Green leads to Blue, Blue to Red, Red to Black, Black to Purple">
  ${['Green:#22c55e', 'Blue:#3b82f6', 'Red:#ef4444', 'Black:#71717a', 'Purple:#a855f7'].map((x, i, a) => `<span class="chip" style="--c:${x.split(':')[1]}"><i></i>${x.split(':')[0]}</span>${i < a.length - 1 ? '<span class="arrow">&rarr;</span>' : ''}`).join('')}
</div>
<p>Open a Green crate or keycard room and a Blue card is inside. Blue gives Red, Red gives Black and Black gives Purple. Purple ends the chain. The other ten colors do not feed it.</p>

<h2>Key crates</h2>
${strip([['MrNewb_KeyCrate_Green', 'Green key crate'], ['MrNewb_KeyCrate_Blue', 'Blue key crate'], ['MrNewb_KeyCrate_Red', 'Red key crate'], ['MrNewb_KeyCrate_Black', 'Black key crate'], ['MrNewb_KeyCrate_Purple', 'Purple key crate']])}
<p>There are thirty color key crates, two per color, tucked inside buildings across the map and never close together. Each opens with its matching card or color key and refuses everything else. Color keys turn up as rare loot in other crates and house boxes, so a crate you cannot open yet is worth remembering. The Black crate takes about 30 seconds to open.</p>

<h2>Keycard room doors</h2>
<p>Swipe the right card and the door opens. After a while it shuts again, and the chest empties and refills for the next group.</p>
${table(['Step', 'What happens'], [
  ['Swipe', 'The right card opens the door. The card is used up.'],
  ['Wrong card', 'Denied. The card stays with you. Every color, White included, opens only its own door.'],
  ['Open', 'The door stays open about 30 minutes. A warning shows before it closes. Get out in time: if you are inside when it shuts, you stay locked in.'],
  ['Closed', 'A short cooldown, then the chest is cleared and refilled.'],
])}
<p>All fifteen colors have a keycard room door. A raid charge does nothing to them.</p>

<h3>Finding the doors</h3>
<p>One keycard room for each of the 15 colors is marked on the <a href="@/map/">map</a>, each pin in its card color. The key crates and anything inside a room are not marked, so finding those is up to you. A few more card doors are out there and not marked at all.</p>
<p>The <a href="@/labs/">underground labs</a> have keycard doors too. They take the same Green, Blue, Red, Black and Purple cards.</p>

<h2>Named keycards</h2>
<p>Four more cards have a name instead of a color. They are rare. Look in military buildings, military crates and crash site crates, and some bosses carry one.</p>
${table(['Card', 'What it opens'], [
  ['<strong>Research Facility Keycard</strong>', 'The Research Facility gate. Puts you on floor 1.'],
  ['<strong>Research Facility Floor 2 Keycard</strong>', 'The same gate, but you arrive on floor 2. Rarer.'],
  ['<strong>Research Facility Floor 3 Keycard</strong>', 'The same gate, straight to floor 3. The rarest of the four.'],
  ['<strong>Oil Rig Storage Keycard</strong>', 'The keycard room on the oil rig. A Black card does not open it.'],
])}
<p>Each card has its own moving picture, so you can tell them apart in your hand. How the gate works is on <a href="@/research-facility/">Research Facility</a>.</p>

<h2>Keyed crates</h2>
${strip([['MrNewb_Key_Police', 'Police key'], ['MrNewb_Key_Military', 'Military key']])}
<p>These use plain keys, not cards. A key is used up when it opens a crate, and the wrong key does nothing.</p>
${table(['Crate', 'Key', 'Where the crate stands'], [
  ['Police crate', 'Police key', 'Police stations and the prison'],
  ['Civilian crate', 'Civilian key', 'Houses and towns'],
  ['Hunter crate', 'Hunter key', 'Hunting camps'],
  ['Military crate', 'Military key', 'Military sites. Some wait 30 seconds before they open.'],
  ['Fishing crate', 'Fishing key', 'Boathouses'],
])}
<p>The loot matches the name: police gear from Police crates, fishing gear from Fishing crates. A few supply and cache crates need no key at all. One press opens them. Bunker reserve crates take a Military key. A crowbar does not open any of them.</p>

<h2>Lock rooms</h2>
<p>Three more rooms sit behind a card reader. One takes a Blue card, one a Red card and one a Black card. Each takes only its own color, and an alarm sounds while it is open.</p>`,
})

// LABS
add({
  slug: 'labs',
  title: 'Underground labs',
  nav: 'Underground labs',
  fq: '98.6',
  desc: 'The four underground labs on Dead Signal: Object 61, Cold Stack, Ward Nine and Black Depot, the power switch, locked rooms and how to get out. Plus Relay Bunker K-7 and the Yellow Halls.',
  station: 'vaults',
  body: `
<h1>Underground labs</h1>
<p class="lede">Four sealed labs, reached through a ring of light. They are dark when you arrive, full of infected, and the best rooms are behind keycard doors.</p>

<h2>The four labs</h2>
${table(['Lab', 'Floors', 'What it is like'], [
  ['<strong>Object 61</strong>', '3', 'Glass labs and offices round open walkways, with L-shaped stairs between the floors. No keycard doors to worry about.'],
  ['<strong>Cold Stack</strong> (Object 62)', '4', 'Four rings of rooms round a deep central pit. Long sight lines across the drop.'],
  ['<strong>Ward Nine</strong> (Object 63)', '3', 'A quarantine hospital: wards, an operating theatre, a morgue and long corridors.'],
  ['<strong>Black Depot</strong> (Object 64)', '3', 'A freight hall with galleries above it. Whoever holds a gallery sees the whole floor.'],
], { num: [1] })}

<h2>Getting in</h2>
<p>Each lab has its own way in out in the world: a tall ring with a turning light inside. Step into the ring and you are in the lab. The rings are not on the map and not on this page. Finding them is part of the job.</p>
<p>Object 61 has a second way in, behind a Black keycard door somewhere on the map. Go in that way and you come out at one of 20 spots around that door, not at the usual exit.</p>
<ul>
  <li>In Cold Stack, Ward Nine and Black Depot your group arrives together, and other people arrive somewhere else.</li>
  <li>If every arrival spot is busy or watched, stay in the ring. It lets you in when one is clear.</li>
  <li>The server announces that someone has gone into one of those three labs. It gives no name and no place.</li>
</ul>

<h2>Turn the power on</h2>
<p>Every lab starts dark, with only red emergency lamps burning. Each has <strong>one main power switch</strong>, a wall lever with a red lamp over it. Throw it and the lights come on in the whole lab.</p>
<ul>
  <li>Anyone can throw it, on or off, and everybody sees the change. After a throw it waits 15 seconds before it moves again.</li>
  <li>The power goes off again about 10 minutes after the last person leaves.</li>
  <li>A voice over the speakers says when the power comes back, and everybody in the lab hears it. It also speaks when someone comes in through a ring. If you hear "Entry detected", you are not alone.</li>
  <li>Bring a flashlight. You need it to find the switch.</li>
  <li>Light helps everyone. If you know the way, you may prefer the dark.</li>
</ul>

<h2>Doors</h2>
<p>The heavy grey cell doors between rooms never lock, with the power on or off. You can shut one behind you and always open it again. So can everyone else. Only the keycard doors below stay locked.</p>

<h2>Locked rooms</h2>
<p>Cold Stack, Ward Nine and Black Depot each have five keycard doors: one Green, one Blue, one Red, one Black and one Purple. Each takes only its own color. See <a href="@/keycards/">Keycard rooms</a> for where the cards come from.</p>
${table(['Door', 'Crates unlock after', 'What to know'], [
  ['Green', '2 min', 'The count starts when the door opens.'],
  ['Blue', '3 min', 'Same.'],
  ['Red', '5 min', 'Same. It also holds a military crate.'],
  ['Black', '4 min', 'The room in front of the final vault. You need it to reach the Purple door.'],
  ['Purple', '10 min', 'The final vault, with the best loot in the lab. The count only runs while someone is standing in the room.'],
])}
<p>The server announces these rooms when they are opened and when their crates unlock, so expect company. Everybody in the lab shares the same loot. The first to open a crate gets it.</p>

<h2>Getting out</h2>
<p>Look for a ring inside the lab. You never need a card, a key or a timer to leave. Object 61 has one ring to leave by. The other three have several, on different floors, and they put you back on the surface near the lab. Cold Stack picks from a dozen spots, so nobody can camp the exit.</p>

<h2>When it refills</h2>
<ul>
  <li><strong>Object 61:</strong> new infected and crates 45 minutes after the last visit began, once the lab is empty.</li>
  <li><strong>The other three:</strong> 90 minutes after the first person went in, once nobody has been inside for 5 minutes. The doors lock again and the crates are restocked.</li>
  <li>Leaving and coming back does not refill anything early.</li>
</ul>

<h2>Two more places behind a ring</h2>
<p>These are not labs, but you get in the same way: find the ring and step in. They have no keycard doors.</p>
<dl class="facts">
  <dt>Relay Bunker K-7</dt><dd>An old military relay bunker, still garrisoned by infected. Look for supply crates, a relay cache and, on a good day, a military crate.</dd>
  <dt>The Yellow Halls</dt><dd>Yellow rooms and corridors that all look the same. Supply and civilian crates stand among them, and sometimes a police crate. Remember the way back to the ring.</dd>
</dl>
<p>The more people go in, the more infected wake up. New infected and crates come 45 minutes after the last visit began, once the place is empty. Where the rings stand is for you to find.</p>`,
})

// RESEARCH FACILITY
add({
  slug: 'research-facility',
  title: 'Research Facility',
  nav: 'Research Facility',
  fq: '98.8',
  desc: 'The Research Facility on Dead Signal: the sealed gate, the three keycards, the free opening every two and a half hours and what the server announces.',
  station: 'vaults',
  body: `
<h1>Research Facility</h1>
<p class="lede">Three floors behind a sealed gate. Bring a keycard, or wait for the gate to open by itself.</p>

<h2>Getting in with a card</h2>
<p>Hold the card in your hands and step into the gate. The card is used up.</p>
${table(['Card', 'You arrive on'], [
  ['Research Facility Keycard', 'Floor 1'],
  ['Research Facility Floor 2 Keycard', 'Floor 2'],
  ['Research Facility Floor 3 Keycard', 'Floor 3'],
])}
<p>The card decides where you arrive, not how far you can go. Stairs join all three floors. A higher card gets you to the top before the people walking up from floor 1. The cell doors between the rooms never lock.</p>
<p>Without a card nothing happens, and a message tells you how many minutes are left until the gate opens by itself. Where to look for the cards is on <a href="@/keycards/">Keycard rooms</a>.</p>

<h2>The free opening</h2>
<p>Every <strong>two and a half hours</strong> the gate opens by itself for <strong>30 minutes</strong>. Floor 1 needs no card while it is open. Floors 2 and 3 always need theirs.</p>
<ul>
  <li>Everybody on the server is told when it opens, 5 minutes before it seals, and when it seals.</li>
  <li>A floor 1 card is not used up while the gate is open.</li>
  <li>The count goes on after a server restart. It does not start over.</li>
</ul>

<h2>Everyone will know</h2>
<p>Use a card while the gate is sealed and the whole server reads "Someone has entered the Research Facility." It gives no name, but others may come.</p>

<h2>Getting out</h2>
<p>The way out is always free. You need no card and there is no timer.</p>

<h2>Where is it?</h2>
<p>The gate is not marked on the map, and we are not going to tell you here.</p>`,
})

// KOTH
add({
  slug: 'koth',
  title: 'King of the Hill',
  nav: 'King of the Hill',
  fq: '101.5',
  desc: 'King of the Hill on Dead Signal: the six hills, how to capture, how often it runs and what you win.',
  station: 'world',
  body: `
<h1>King of the Hill</h1>
<p class="lede">A hill lights up on the map. Hold it long enough and a crate drops. Everyone else will want it.</p>
<h2>How a round works</h2>
<ol class="steps">
  <li><div><strong>Announcement.</strong> A message goes out 5 minutes before a hill starts. Get there early and pick your spot.</div></li>
  <li><div><strong>Capture.</strong> Stand inside the circle. The meter fills while you hold it alone. Rivals on the hill drain it.</div></li>
  <li><div><strong>The crate.</strong> A reward crate lands a few seconds after a capture and stays for 30 minutes.</div></li>
  <li><div><strong>The board.</strong> Wins and time held count toward the Leaderboard in the Hub. Type <code>/top</code> to open it.</div></li>
</ol>
<h2>The hills</h2>
${table(['Hill', 'Hold time'], [
  ['Northwest Airfield Tower', '7 min'],
  ['Veresnik Barracks', '6 min'],
  ['Balota Airfield', '5 min'],
  ['Zub Castle', '5 min'],
  ['Eastern Ridge Castle', '5 min'],
  ['Myshkino Outpost', '4 min'],
])}
<p>Other events are on the <a href="@/events/">Events</a> page. A round runs every 90 to 150 minutes and lasts up to 25 minutes. Vehicles do not count on the hill, and you cannot capture from far above or below the circle. The Discord has current times.</p>`,
})

// FACTIONS
add({
  slug: 'factions',
  title: 'Factions',
  nav: 'Factions',
  fq: '102.3',
  desc: 'The AI factions that roam Dead Signal, how they gear up and build bases, and player clans.',
  station: 'world',
  body: `
<h1>Factions</h1>
<p class="lede">You are not alone out here. Four computer-run factions of four members patrol the map, camp on it and build on it.</p>
<h2>What to expect</h2>
<ul>
  <li>Up to 12 faction members are near players at any time.</li>
  <li>They travel between sites and stay about 15 minutes at one.</li>
  <li>Their gear gets better over time, stepping up about every 75 minutes.</li>
  <li>Factions build bases. Up to three stand at once. Most factions hold a site.</li>
  <li>They stay away from trader hubs and safe zones.</li>
  <li>Defeated members come back after a long wait.</li>
</ul>
<h2>Fighting them</h2>
<p>Use cover and listen before you move. Their gear matches their faction. A faction base means a fight, and the loot is the reason to take it.</p>
<h2>Player clans</h2>
<p>Clans, chat tags and clan territory are built in. Clan territory covers a 30 m radius. Outsiders can dismantle there but cannot build.</p>`,
})

// MAP
add({
  slug: 'map',
  title: 'Map',
  nav: 'Map',
  fq: '99.2',
  desc: 'The Dead Signal map: the vehicle trader, trader extracts, quest givers, the safe zone and towns, with a keycard room pinned for each of the 15 colors.',
  station: 'vaults',
  wide: true,
  scripts: ['map.js'],
  body: `
<h1>Map</h1>
<p class="lede">The places your in-game map marks, plus a keycard room for each of the 15 colors. Drag to move, scroll or pinch to zoom, tap a pin for what it is and what to bring.</p>
<div class="mapapp">
  <div class="map-stage">
    <div class="map-view" id="map-view">
      <canvas id="map-cv" aria-label="Map of Chernarus with Dead Signal places" role="img"></canvas>
      <div class="map-ui map-zoom"><button type="button" id="map-in" aria-label="Zoom in">+</button><button type="button" id="map-out" aria-label="Zoom out">&minus;</button><button type="button" id="map-home" aria-label="Show the whole map">&#9635;</button></div>
      <div class="map-ui map-coord" id="map-coord">x 0  z 0</div>
      <div class="map-ui map-scale" id="map-scale"></div>
      <div class="map-card" id="map-card" hidden></div>
      <noscript><p class="note">The map needs JavaScript. The pages for <a href="@/keycards/">keycards</a> and <a href="@/market/">the market</a> describe the same places in words.</p></noscript>
    </div>
  </div>
  <aside class="map-rail" aria-label="Map layers and search">
    <div><label for="map-q">Find a place</label><input id="map-q" type="search" placeholder="Green keycard room, Kamenka, Crowley" autocomplete="off"><ul class="map-results" id="map-results" hidden></ul></div>
    <div><span class="rail-h">Layers</span><div class="map-layers" id="map-layers"></div></div>
    <p class="map-note"><b>Safe zone.</b> The market ship is the only one on the map. The traders stand in the market hall, which you reach through the purple smoke on the ship's top deck. It is just as safe. Inside the circle nobody takes damage or bleeds, vehicles are protected, infected and animals are cleared, and you cannot plant a charge or breach a door. Items left on the ground are cleaned up after 15 minutes.</p>
    <p class="map-note"><b>Krasnostav airstrip.</b> Cars and helicopters are sold here, and Colonel Radan stands next to the traders. It is not a safe zone.</p>
    <p class="map-note"><b>Keycard rooms.</b> One door per color is pinned, each in its card color. Key crates and what is inside the rooms are not marked.</p>
    <p class="map-note">Coordinates are in meters, x east and z north, the same numbers the game uses. The base is the game's own satellite map.</p>
  </aside>
</div>`,
})

// QUESTS
add({
  slug: 'quests',
  title: 'Quests',
  nav: 'Quests',
  fq: '103.0',
  desc: 'Dead Signal quests: the eight-chapter story, who gives which quest, daily and weekly jobs and BARTER items.',
  station: 'world',
  body: `
<h1>Quests</h1>
<p class="lede">More than a hundred and fifty quests, and a story in eight chapters. No spoilers and no solutions here.</p>
<h2>Where to start</h2>
<ol class="steps">
  <li><div><strong>Welcome to Dead Signal.</strong> Begins by itself. Take a Trader Extract helicopter to the ship and find Ed on the deck.</div></li>
  <li><div><strong>Meet the Radio Operator.</strong> Ed sends you to Crowley, also on the deck.</div></li>
  <li><div><strong>Someone Still Listening.</strong> Talk to Gauge, the mechanic. This is the first quest of the story. When it is done, the Dispatch board and Hank have work for you too.</div></li>
</ol>
<h2>The story</h2>
<p>The story is based on the world Ted wrote. It has eight chapters, and each one opens the next. You can stop anywhere and simply live here. Read the quest text: it names the building, the room and the floor. For the background, see <a href="@/lore/">The story in one minute</a>.</p>
${table(['Chapter', 'What to expect'], [
  ['1. The first transmission', 'Easy errands near the coast. Good for a new survivor.'],
  ['2. Names without graves', 'Papers from the first weeks, in towns and villages, and your first vault.'],
  ['3. Standing orders', 'Police stations, a military camp and another vault.'],
  ['4. Below the surface', 'Object 61 and the other labs. Bring a light and read <a href="@/labs/">Underground labs</a> first.'],
  ['5. A ship that never made port', 'The wreck of the Mercy Star. You need full gas protection.'],
  ['6. The island of steel', 'The oil rig and its armed guards. Bring a friend.'],
  ['7 and 8', 'We are not going to tell you.'],
])}
<p><strong>The Last Safe Harbor</strong> is a side story from Sofia about the closed sea. It opens after chapter 1.</p>
<h2>Who gives quests</h2>
${table(['Who', 'Where', 'What for'], [
  ['Gauge, Sofia, Dr. Petrenko, Dr. Sokolov, Moth', 'Top deck of the market ship', 'The story'],
  ['Colonel Radan', 'Krasnostav airstrip, next to the vehicle traders. Not a safe zone.', 'The story'],
  ['Brother Tomas', 'His place in the west. See the <a href="@/map/">map</a>.', 'The story'],
  ['Dispatch board', 'Top deck', 'Daily and weekly jobs, secure case upgrades'],
  ['Carl, Christian, Stretch', 'Top deck', 'Their own odd errands. You can start these right away.'],
  ['Crowley', 'Top deck', 'Camps, dead drops and strange ideas'],
  ['Gary and Ed', 'Top deck', 'Crafting and supply errands'],
  ['Hank', 'Top deck', 'Hunting and fishing. See <a href="@/hunting/">Hunting and fishing</a>.'],
])}
<h2>Good to know</h2>
<ul>
  <li>Items with a BARTER label are for hand-ins, so keep them.</li>
  <li>The old radio chain is gone, and everyone starts the new story at its first quest. Other quests you finished stay finished.</li>
  <li>The Dispatch board posts daily and weekly contracts and a daily treasure dig. Secure case upgrades are Dispatch quests too. See <a href="@/market/">Market</a>.</li>
  <li>Hand-ins use items you find or make. See the <a href="@/recipes/">recipe bench</a> for how to craft them.</li>
</ul>`,
})

// MARKET
add({
  slug: 'market',
  title: 'Market and economy',
  nav: 'Market',
  fq: '104.0',
  desc: 'How the Dead Signal market works: traders, the cart, selling and sell-only items.',
  station: 'world',
  body: `
<h1>Market and economy</h1>
<p class="lede">Traders buy your loot and sell you kit. Everything goes through one window with a cart.</p>
<h2>Where the traders are</h2>
<p>In the <strong>market hall</strong>. Take a Trader Extract helicopter to the market ship and stand in the <strong>purple smoke</strong> on the top deck for 10 seconds. The purple smoke in the corner where you arrive takes you back. The hall is a safe zone, like the ship.</p>
<ul>
  <li><strong>West half.</strong> Stalls built from shipping containers: food, medicine, weapons, attachments, building supplies, vehicle parts, clothing and spray cans.</li>
  <li><strong>By the walkway.</strong> The player market, the special stock trader, the safe for your personal stash and the bounty clerk.</li>
  <li><strong>East side.</strong> A small farm with a well, and the gardening, fishing and hunting stalls.</li>
</ul>
<h2>Using the market</h2>
<ul>
  <li>Open a trader to see a list or a grid of items with pictures and prices.</li>
  <li>Add things to the <strong>cart</strong>. The footer shows the running total.</li>
  <li><strong>Buy all</strong> buys the cart. Above 5,000 cash a confirm window asks first.</li>
  <li><strong>Sell all</strong> sells what you pick, and also asks before it goes through.</li>
  <li>History shows what you bought and sold.</li>
</ul>
<h2>Buying a vehicle</h2>
<p>Cars and helicopters are sold in the hangar at the Krasnostav airstrip, side by side. It is not a safe zone, so go in a group or go quietly.</p>
<ul>
  <li>Your vehicle arrives on the tarmac outside. Keep the key on you.</li>
  <li><strong>Parking meter.</strong> Park within 20 m of the meter at the hangar, with the key on you, to store up to two vehicles. The cargo is stored with the vehicle. Storing costs about 1 percent of the vehicle price, in cash.</li>
</ul>
<h2>The Black Market</h2>
<p>One trader pays more than the rest: about 15 percent more for most things, and up to about 30 percent more for high-end guns and most weed products. Loose buds and small bags of weed bring the normal price. He also sells, but he asks more than the hall does.</p>
<ul>
  <li>He stays in one place. He is not on the map, and we are not going to tell you where he is.</li>
  <li>There is <strong>no safe zone</strong> around him. You can be shot while you trade.</li>
  <li>He takes no vehicles, vehicle parts, meat or fish.</li>
</ul>
<h2>Sell-only items</h2>
<p>Base building items and base storage are <strong>sell-only</strong>. A trader buys them from you. You cannot buy them. Craft them instead. Most other loot that traders accept, such as extra weapons, magazines, attachments, clothing and wild finds, is sell-only too. If you carried it, a trader will almost always buy it.</p>
<h2>What you get paid</h2>
<p>A trader pays you a share of what it charges for the same item, and that share was raised from 45 to 72 percent of the buy price, which is about 60 percent more cash per sale. Quest cash was raised by the same amount. Some things keep the old, lower payout on purpose: cars, helicopters, vehicle parts, night vision, raid charges, base storage and the few items that already pay a lot in one sale. Every price is a range that moves with stock. Search them all on <a href="@/prices/">Trader prices</a>.</p>
<h2>Secure cases</h2>
<p>The Dispatch quests upgrade your secure case. Each step needs cash and loot parts handed in. Your case is swapped for the new one when you hand in, and everything inside moves across by itself. Anything that does not fit is lost for good and cannot be refunded.</p>
${table(['Case', 'Slots', 'Cash handed in', 'Loot parts'], [
  ['Mini', '-', 'Free on spawn', '-'],
  ['Alpha', '4', '5,000', '4 metal plate, 3 duct tape'],
  ['Beta', '6', '12,000', '8 metal plate, 5 duct tape'],
  ['Epsilon', '8', '30,000', '12 metal plate, 5 wire, 3 epoxy'],
  ['Gamma', '9', '70,000', '20 metal plate, 8 wire, 3 electronic repair kit'],
  ['Kappa', '12', '150,000', '32 metal plate, 5 repair kits, 8 epoxy, 2 combination lock'],
], { num: [1, 2] })}
<p>You cannot take your case off, drop it or give it away. It only changes when you hand in an upgrade quest.</p>
<p>A lost case can be bought back for the cash it took to earn, all the steps up to it added together (Alpha 5,000, Beta 17,000, Epsilon 47,000, Gamma 117,000, Kappa 267,000).</p>
<h2>Tips</h2>
<ul>
  <li>Check the rarity color before you sell. See <a href="@/rarity/">Rarity tiers</a>.</li>
  <li>Prices change when the server is rebalanced, so a price you remember can be out of date.</li>
  <li>Helicopters cost a lot and the stock is limited.</li>
  <li>Bank terminals and a bank chip let you store cash safely.</li>
</ul>`,
})

// RARITY
add({
  slug: 'rarity',
  title: 'Rarity tiers',
  nav: 'Rarity tiers',
  fq: '104.8',
  desc: 'The eight rarity tiers on Dead Signal, their colors and what to expect from each.',
  station: 'world',
  body: `
<h1>Rarity tiers</h1>
<p class="lede">Every item has a colored strip. Learn the eight colors and you can judge a pile of loot at a glance.</p>
<div>${TIERS.map((t) => `<div class="tier-row">${tierChip(t)}${strip(RAR_EX[t.id] || [])}<p>${esc(t.line)}</p></div>`).join('')}</div>
<p>The strip shows on the item, in your hotbar and in the market. Higher tiers drop less often, so a blue strip is worth stopping for.</p>
<p>Almost nothing lies on the ground, so tiers are earned from where you look. House boxes give the low tiers, supply and police crates a step up, military crates and crashes more, airdrops the most. The 15 keycard rooms climb the same way, from Green up to Gold.</p>`,
})

// FAQ
const faq = (q, a) => `<details class="faq"><summary>${q}</summary><div>${a}</div></details>`
add({
  slug: 'faq',
  title: 'FAQ',
  nav: 'FAQ',
  fq: '105.1',
  desc: 'Frequently asked questions about Dead Signal: respawning, getting your gear back, keycards, King of the Hill and raiding.',
  station: 'world',
  body: `
<h1>FAQ</h1>
<p class="lede">Short answers. If yours is not here, ask in the ${discord}.</p>
${faq('How do I respawn?', '<p>The respawn menu opens by itself after you die. Pick Respawn and choose a town: Berezino, Solnichniy, Elektrozavodsk or Chernogorsk. If it does not open, press Esc.</p>')}
${faq('How do I get my gear back?', '<p>Your things are in a body bag where you died. Go back and open it. Anyone can loot it, so be quick.</p>')}
${faq('What are keycards?', '<p>Colored cards that open locked crates and keycard room doors. There are 15 colored keycards, and each opens its own matching keycard room. Five of them, Green, Blue, Red, Black and Purple, also form a chain: each room gives the next card. See <a href="@/keycards/">Keycard rooms</a>.</p>')}
${faq('How do I get into the Research Facility?', '<p>Step into its gate with a Research Facility keycard in your hands. Or wait: the gate opens by itself every two and a half hours for 30 minutes, and floor 1 is free then. See <a href="@/research-facility/">Research Facility</a>.</p>')}
${faq('Where do I find the Purple card?', '<p>Open a Black crate or the Black keycard room. Green gives Blue, Blue gives Red, Red gives Black, and Black gives Purple. A Purple color key can also turn up as loot.</p>')}
${faq('A keycard room door did not open. Why?', '<p>Check the color. Each door wants its own card, and the wrong one is refused. After someone uses a door it also has a short cooldown.</p>')}
${faq('Where do I buy a car or a helicopter?', '<p>At the Krasnostav airstrip, both in the same hangar. It is not a safe zone. See <a href="@/market/">Market</a>.</p>')}
${faq('Where are the safe zones?', '<p>There is one, the market ship with its market hall. Take a Trader Extract helicopter to get there. Krasnostav and Green Mountain are not safe zones.</p>')}
${faq('The lab is pitch dark. What now?', '<p>Find the main power switch, a wall lever with a red lamp over it. There is one in every lab, and it lights the whole place. See <a href="@/labs/">Underground labs</a>.</p>')}
${faq('How do I open a color key crate?', '<p>Use the matching card or color key, crouched, aiming at the crate. The wrong one is refused. Two crates per color hide in buildings across the map.</p>')}
${faq('How do I see the leaderboard?', '<p>Type <code>/top</code> in chat, or open the Leaderboard in the Hub.</p>')}
${faq('What is King of the Hill?', '<p>A timed event. A hill appears on the map, and whoever holds it long enough wins a loot crate. See <a href="@/koth/">King of the Hill</a>.</p>')}
${faq('How do I raid a base?', `<p>Make a raid charge and plant it on a door, gate, hatch or window. Walls cannot be breached. A tier 3 door needs 4 light charges or 2 heavy. See <a href="@/raiding/">Raiding</a>.</p>`)}
${faq('How long does a raid take?', `<p>Each light charge costs about ${mins(P.plant_seconds + P.fuse_seconds)} to plant and wait out. A tier 1 door needs one charge, a tier 3 door needs four light ones.</p>`)}
${faq('Can I raid walls?', '<p>No. Only doors, gates, hatches and windows can be breached.</p>')}
${faq('What do the item colors mean?', '<p>Rarity. Gray is junk, green is useful, blue is rare, purple is epic, and it climbs from there. See <a href="@/rarity/">Rarity tiers</a>.</p>')}
${faq('Can I craft base kits?', '<p>Yes, at a workbench with a blueprint. The recipe bench lists every piece. Traders only buy base items from you, they do not sell them.</p>')}
${faq('When does the server restart?', '<p>Four hours after it last started, so there are no fixed clock times. A banner on your screen counts down the last 20 minutes. See <a href="@/server-info/">Server info</a>.</p>')}
${faq('How many players can be in a group?', '<p>Six, clan and team together. See <a href="@/server-info/">Server info</a>.</p>')}
${faq('Can I have more than one base?', '<p>No. Each player can claim one territory, and a second flag is refused. Your clan, up to six members, can build inside it with you. Outsiders cannot build there.</p>')}
${faq('Where did the traders go?', '<p>They moved to the market hall. Stand in the purple smoke on the top deck of the market ship and wait 10 seconds. See <a href="@/market/">Market</a>.</p>')}
${faq('Where is the Black Market?', '<p>Somewhere out there. He is not on the map, and finding him is part of the job. See <a href="@/market/">Market</a> for what he pays.</p>')}
${faq('Where do I sell meat and pelts?', '<p>At the Hunter stall in the market hall. See <a href="@/hunting/">Hunting and fishing</a>.</p>')}
${faq('How many weapons are there?', '<p>More than 200 different guns, and over 470 counting every finish and camo, plus about 40 melee weapons. See <a href="@/survival/">Survival and crafting</a>.</p>')}
${faq('How do I link my Discord?', '<p>Type /link in the Discord and paste the code it gives you into the game. See <a href="@/discord/">Discord and linking</a>.</p>')}
${faq('What proof do I need for a ticket?', '<p>Player reports need a video or screenshots. Lost loot needs proof of the item and the loss. Bug reports need numbered steps. See <a href="@/discord/">Discord and linking</a>.</p>')}
${faq('Who runs this guide?', '<p>It is the Dead Signal server\'s own guide, written by the people who play and run it. It is not affiliated with Bohemia Interactive.</p>')}
${faq('A detail looks wrong.', '<p>The server changes often. Tell us in the Discord and we will fix the page.</p>')}
${faq('Who made all the items and features?', '<p>A lot of people. See the <a href="@/credits/">Credits</a> page.</p>')}
<p class="btns"><a class="btn" href="${SITE.discord}" rel="noopener">Ask on Discord</a></p>`,
})

// CREDITS
const cr = (creator, mod, link, gives, extra = '') => [esc(creator), `<strong>${esc(mod)}</strong><br><small>${link}</small>`, esc(gives) + (extra ? `<br><small>${esc(extra)}</small>` : '')]
add({
  slug: 'credits',
  title: 'Credits',
  nav: 'Credits',
  fq: '105.9',
  desc: 'Credits for the creators whose work Dead Signal uses, repacks or adapts, with Workshop links.',
  station: 'credits',
  wide: false,
  body: `
<h1>Credits</h1>
<p class="lede">A server is a stack of other people's work. This is the list of whose.</p>
${note('Reviewed periodically', '<p>These credits are checked against what the server actually runs, and we audit them from time to time. If your work is missing or wrong here, tell us on Discord and we will fix it.</p>')}

<h2>Repacked with credit</h2>
<p>These packs are repacked into the server's own asset mod with changed class names. Each author's Workshop page has the original.</p>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr('peetpan', 'CookZ', wsl(3302732231, 'CookZ'), 'Recipes, dishes, the cookbook, scripts and models for cooking.', 'Third-party art credited by the author: box model after gulvtaepper (CC BY 4.0), icons from Flaticon and Freepik artists. Only class names were changed.'),
  cr('7ka', 'CookZ Realistic Packaging', wsl(3566508757, 'CookZ Realistic Packaging'), 'Realistic can, box and cheese textures for CookZ.'),
  cr('The One Who Knocks (credits: Kyle)', "TOWK's Medical", wsl(3786013374, "TOWK's Medical"), 'Field treatment kits, injectors and pills, with their actions and effects.'),
  cr('Crowley (gononono)', 'MRC Rain Catcher', wsl(3862798166, 'MRC Rain Catcher'), 'A rain catcher you craft and place under open sky to collect water, with its model, recipe and scripts.', 'Repacked with the author\'s permission. We added a small patch so it stays open when nobody is near.'),
  cr('Averie (LifeAfter)', 'MegaFoodPack', wsl(2789302074, 'MegaFoodPack'), 'A large pack of food items.'),
  cr('Sir Kydric', 'Namalsk Clothing Expansion', wsl(2319479581, 'Namalsk Clothing Expansion'), 'Extra clothing.'),
  cr('HennySea, after More Containers and Decorations', 'More Containers V2', wsl(3450039079, 'More Containers V2') + ' (original ' + ext(ws(1638457776), 'here') + ')', 'Storage containers and crafted container items.'),
  cr('SPBuilding authors', 'SPBuilding', wsl(2177232791, 'SPBuilding'), 'Building models.'),
  cr('Bohemia Interactive (Arma 2 Sample Models)', 'Enterable Buildings (Hero)', wsl(2902339238, 'Enterable Buildings'), 'Enterable buildings, from the Arma 2 sample models (Arma Public License Share Alike).'),
  cr('JNG (Jingles)', 'Static Military Planes, Vehicles and Equipment', wsl(3617359464, 'Static Military'), 'Three static helicopters: UH-1Y Venom, MV-22 Osprey and CH-47 Chinook. Only models and textures were taken.'),
  cr('KDOG / boostit18', 'Bunch Of Keys', wsl(3427366886, 'Bunch Of Keys'), 'Keycard room door, key and card models, textures and sounds, plus the suitcase model for house boxes.'),
  cr('DaddyPrapor', 'Modular Vest System', wsl(1962144102, 'Modular Vest System'), 'Modular vests and pouches.', 'We adapted its patches for Dead Signal.'),
  cr('jad', 'AimSounds', wsl(2550932214, 'AimSounds'), 'Weapon aiming sounds.'),
])}

<h2>Used as they are</h2>
<p>These run unchanged. We only edit their settings and item lists. Thank you to everyone listed.</p>

<h2>Frameworks</h2>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr("◣ ▲▼▲, Arkensor, Jacob_Mango", 'Community Framework (CF)', wsl(1559212036, 'CF'), 'Core framework for other mods.'),
  cr('dab', 'Dabs Framework', wsl(2545327648, 'Dabs Framework'), 'UI framework.'),
])}

<h2>DayZ Expansion</h2>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr("◣ ▲▼▲, ZeRoY, Josecitox, Not A Banana, LieutenantMaster, Jacob_Mango, thurston, Steve aka Salutesh, Wardog, DayZ Expansion, Camino", 'DayZ Expansion Bundle', wsl(2572331007, 'Expansion Bundle'), 'Market, traders, quests, AI, vehicles, helicopters, party and ATM.'),
  cr("◣ ▲▼▲, ZeRoY, Josecitox, Not A Banana, Cooltrain, Jacob_Mango, thurston, Steve aka Salutesh, D O J, Kola, dab, Wardog, DayZ Expansion, Camino", 'DayZ Expansion Licensed', wsl(2116157322, 'Expansion Licensed'), 'The licensed Expansion add-ons.'),
])}

<h2>Building and storage</h2>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr("MisterMuppit, Turdless the Turdle, [ANML] Asshat-swag, DaemonForge, HennySea, jest, Chris P. Bacon, Jacob_Mango, PhantomByte, Chopper", 'Base Building Plus', wsl(1710977250, 'Base Building Plus'), 'Base building with three tiers.'),
  cr('Mighty Moitzbert', 'MMG Base Storage', wsl(3210162677, 'MMG Base Storage'), 'Storage for bases.'),
  cr('RaG Tyson', 'RaG Base Items', wsl(2878980498, 'RaG Base Items'), 'Base items and decor.'),
  cr('RaG Tyson', 'RaG Core', wsl(3556131153, 'RaG Core'), 'Core for RaG items.'),
])}

<h2>Farming</h2>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr('IceBlade', 'Agriculture Core', wsl(3690289718, 'Agriculture Core'), 'Farming.'),
  cr('IceBlade, Dumpgrah, kuli_vt', 'Cannabis Plus', wsl(1932611410, 'Cannabis Plus'), 'Cannabis plants and stations.'),
])}

<h2>Items and clothing</h2>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr('CJ187', 'CJ187 More Items', wsl(2040039995, 'CJ187 More Items'), 'Extra items.'),
  cr('tteett', 'Drippy Sneakers', wsl(2931436407, 'Drippy Sneakers'), 'Shoes.'),
  cr('AJ45', 'Forward Operator Gear', wsl(2931560672, 'Forward Operator Gear'), 'Military clothing and kit.'),
  cr('BreezyGoinCrazy', 'Paragon Gear', wsl(2820370970, 'Paragon Gear'), 'Armor and gear.'),
])}

<h2>Weapons</h2>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr("ScareCrow, Mono, Mr. Jay, Inkota, Mr. Fitch, Smilee, Chimere, Lad, janstey, Tscherremie, Bennyboy, Harlowe", 'SNAFU Weapons', wsl(2443122116, 'SNAFU Weapons'), 'Weapons.'),
])}

<h2>Boss creatures</h2>
<p>The monsters for the boss events are Workshop creatures, repacked into one boss mod with new patch names. They are live on the server.</p>
${table(['Creator', 'Mod', 'What it gives the server'], [
  cr('Beetle Bloods', 'Pahen Monstr', wsl(3816442038, 'Pahen Monstr'), 'The Pahen monster, its models, textures, sounds and effects.', 'Some sound effects were made with ElevenLabs and Adobe Firefly, as the author notes.'),
  cr('Kyyz (NadeDevelopment)', 'Custom Zombies: The Astronaut, The Butcher and The Zombie Bear', wsl(3557687387, 'TCHCZombies'), 'Three boss creatures: the Butcher, the Astronaut and a zombie bear.'),
  cr('Beetle Bloods', 'Branch Monster', wsl(3805656847, 'Branch Monster'), 'The Branch monster, its model, textures and sounds.', 'Some sound effects were made with ElevenLabs and Adobe Firefly, as the page notes.'),
])}

<h2>Code we adapted</h2>
${table(['Creator', 'Work', 'What we took'], [
  cr('nanidev', 'Forest Encounters 0.3.0', ext('https://github.com/nanidev/ForestEncounters', 'github.com/nanidev/ForestEncounters') + ', MIT', 'Scripts, particle and material definitions and sound classes, renamed and given an on/off setting.', 'We drew our own crow texture.'),
  cr('Zenarchist', 'Zen Raid Alarm', wsl(3297571122, 'Workshop') + ' ' + ext('https://github.com/ZenarchistCode/ZenRaidAlarm', 'GitHub'), 'The rack, packed rack, radar dish, proxies, textures and alarm sound. Scripts and menu are ours.'),
])}
<p>Three Sketchfab 3D models are also credited from the Zen Raid Alarm pack: ${ext('https://sketchfab.com/3d-models/old-scifi-satellite-dish-f01a91e9773e4622b25c4d27903e85c6', 'Old sci-fi satellite dish')}, ${ext('https://sketchfab.com/3d-models/shield-rack-05ab5d8e85c84463b6648d52e1e45b24', 'Shield rack')} and ${ext('https://sketchfab.com/3d-models/cardboard-box-1bcef93a72c74e9683720788716ed9a6', 'Cardboard box')}.</p>

<h2>Adapted 3D models</h2>
${table(['Creator', 'Work', 'What we did'], [
  cr('carlcapu9', 'Backrooms VR', ext('https://sketchfab.com/3d-models/backrooms-vr-d9b98eca8d064d0eafcd7f5484bb61ed', 'Model page') + ', ' + ext('https://sketchfab.com/carlcapu9', 'creator') + ', ' + ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), 'A backrooms level model, adapted for Dead Signal: split into pieces, simplified, textures resized and collision added.', 'Not endorsed by the creator.'),
])}

<h2>Map imagery</h2>
<p>The map page uses the Chernarus satellite imagery from the game itself. Chernarus map imagery &copy; Bohemia Interactive.</p>

<h2>The story</h2>
<p>The story of Dead Signal, its history, places and characters, is written by <strong>Ted</strong>. Read it in <a href="@/lore/">The story in one minute</a> and the chapters after it.</p>

<h2>Made in-house by MrNewb</h2>
<p>These are our own work: the loot system, key crates and keycard room doors, raid charges, the admin and staff menu, King of the Hill, bank, extraction, factions, the market window, quests, rarity badges, survival tweaks, the keypad lock, body bags, gear fit, trader hub, sky and custom props, plus the Dead Signal loot props, bags and original art.</p>

<h2>Thank you</h2>
<p>To every modder who published their work and every player who told us what broke. DayZ belongs to Bohemia Interactive. This site is not affiliated with them and uses none of their art.</p>`,
})

// SERVER INFO
add({
  slug: 'server-info',
  title: 'Server info and rules',
  nav: 'Server info',
  fq: '88.7',
  desc: 'Dead Signal server info: restart times, the base and group rules, and darker nights.',
  station: 'start',
  body: `
<h1>Server info and rules</h1>
<p class="lede">The server rules, when the server restarts and the few limits that shape how you build and group up.</p>
<h2>Rules</h2>
<p>Dead Signal is a hard server, not a lawless one. The rules are short. Play hard, play fair. They are the same as the ones pinned in the Discord rules channel.</p>
<h3>Play fair</h3>
<ol class="rules" start="1">
  <li>No cheating, hacks, scripts or macros.</li>
  <li>No exploits or glitching. That covers duping, getting inside walls or terrain, and abusing a bug for loot or kills. Found one? Report it in a ticket, do not use it.</li>
  <li>No duplicating items, ever. Dupes and anything gained from them are removed and can lead to a ban.</li>
</ol>
<h3>Respect people</h3>
<ol class="rules" start="4">
  <li>Be decent in chat and voice. Banter is fine, harassment, slurs, threats and hate are not.</li>
  <li>No spam, no advertising other servers or communities, no scam links.</li>
  <li>English in the public channels so staff can follow along.</li>
  <li>Keep personal details of other people private. No doxxing.</li>
</ol>
<h3>In the world</h3>
<ol class="rules" start="8">
  <li>Raiding is part of the game. Only doors, gates, hatches and windows can be breached, and the trader ship is off limits. See <a href="@/raiding/">Raiding</a>.</li>
  <li>One base per player and groups of up to six. Do not work around either limit.</li>
  <li>Do not build to block keycard room doors, traders or spawn points.</li>
</ol>
<h3>Staff and appeals</h3>
<ol class="rules" start="11">
  <li>Staff decisions stand in the moment. Follow the instruction first, argue after in a ticket.</li>
  <li>Ban appeals go through a ticket, category Ban appeal. Be honest and short. Report a player with a clip or screenshots, not rumours.</li>
</ol>
<p>Breaking a rule can mean a warning, a timeout, a kick or a ban, depending on how bad it is. Something looks wrong? Open a ticket in the tickets channel on Discord. See <a href="@/discord/">Discord and linking</a>.</p>
<h2>Restarts</h2>
<p>The server restarts <strong>four hours after it last started</strong>. There are no fixed clock times, because an extra restart for an update moves the next one.</p>
<ul>
  <li>A banner on your screen warns you at 20, 15, 10 and 5 minutes, then every minute for the last five. Get somewhere safe and log out in a quiet spot.</li>
  <li>The server is back a few minutes later.</li>
</ul>
<h2>Rules that change how you play</h2>
<dl class="facts">
  <dt>One base per player</dt><dd>You can claim one territory. A second flag is refused. Your clan can build inside your territory, up to six members. Outsiders cannot build there, they can only dismantle.</dd>
  <dt>Groups of up to six</dt><dd>A clan or team holds at most six members, counted together. You cannot invite a seventh.</dd>
  <dt>No building near keycard room doors</dt><dd>Nobody can place base pieces or claim a flag close to a keycard room door. If a placement is refused near one, pick another spot. See <a href="@/keycards/">Keycard rooms</a>.</dd>
  <dt>Wipes are manual</dt><dd>Nothing wipes on a timer. When the server is wiped it is done by hand and announced in the Discord.</dd>
  <dt>Safe zone</dt><dd>The market ship and its market hall, nowhere else. No damage, no charges, no raids. See <a href="@/getting-started/">Getting started</a>.</dd>
</dl>
<h2>Day and night</h2>
<p>Daylight lasts longer than it used to and the night is over in half the time. Nights are properly dark, though. Carry a flashlight or night vision if you plan to move after dark, and do not count on seeing the road.</p>
<h2>Weekly event</h2>
<p>Every Saturday at 19:00 server time a crash site and a boss appear together for 30 minutes. Details are on the <a href="@/events/">Events</a> page.</p>
<p>Questions or something that looks wrong: ask in the ${discord}.</p>`,
})

// FOOD
add({
  slug: 'food',
  title: 'Food and water',
  nav: 'Food and water',
  fq: '90.7',
  desc: 'What Dead Signal traders sell for food and water, where the rest comes from and how meat and fish sell.',
  station: 'survive',
  body: `
<h1>Food and water</h1>
<p class="lede">Traders keep you alive, but only just. A real meal comes from a hunt, a fishing trip or a loot find.</p>
<h2>What traders sell</h2>
<p>A new survivor can buy enough to stay alive and nothing more.</p>
<dl class="facts">
  <dt>Tins and dry food</dt><dd>Baked beans, sardines, crackers and rice. They cost a fair amount, so buying every meal gets expensive fast.</dd>
  <dt>Water</dt><dd>Water bottle, canteen, glass bottle and filtering bottle. Pumps and wells give water for free, and there is a well on the top deck of the ship. At your base, a <a href="@/survival/">rain catcher</a> collects it for you.</dd>
  <dt>Garden produce</dt><dd>Potato, tomato, pumpkin, sliced pumpkin, zucchini and bell pepper, plus potato seeds and a few more seed packs. Seeds let you grow your own. See <a href="@/survival/">Survival and crafting</a>.</dd>
</dl>
<p>Everything else is <strong>sell-only</strong>: sweets, soda, snack food, other tins, bread, cheese, fruit and mushrooms. You can still sell what you find, you cannot buy it back. Meat and fish are not sold to players at all.</p>
<h2>Where the real food comes from</h2>
<ul>
  <li><strong>Hunting.</strong> Deer, boar and wolves give steaks. Cook them. See <a href="@/hunting/">Hunting and fishing</a>.</li>
  <li><strong>Fishing.</strong> Carp, mackerel, steelhead and pollock.</li>
  <li><strong>Foraging.</strong> Berries, fruit and mushrooms grow in the woods.</li>
  <li><strong>Farming.</strong> Grow potatoes, tomatoes and pumpkins at your base.</li>
  <li><strong>Loot.</strong> Houses, loot boxes and the Orange keycard crate hold tinned food.</li>
</ul>
<h2>How meat and fish sell</h2>
<p>Meat and fish sell at the Hunter's stall in the market hall, nowhere else. The price follows a simple curve.</p>
<ol class="steps">
  <li><div><strong>The first few sales pay well.</strong> A steak pays most when the stall is short of it.</div></li>
  <li><div><strong>Every sale drops the price.</strong> It falls fast. After about ten of one kind it is worth next to nothing.</div></li>
  <li><div><strong>It climbs back over a day.</strong> The stall slowly works its stock off, so a price you crushed is back to normal after about a day.</div></li>
  <li><div><strong>Everyone shares it.</strong> The limit is for the whole server, not per player. If someone sold a pile before you, the price is already low.</div></li>
</ol>
<p>Sell a little of each kind rather than all of one. Hand-ins for quests pay more than the stall for the same items.</p>`,
})

// HUNTING
add({
  slug: 'hunting',
  title: 'Hunting and fishing',
  nav: 'Hunting and fishing',
  fq: '100.8',
  desc: 'Hunting and fishing on Dead Signal: the Hunter in the market hall, which pelts sell, where animals live and the hunting quests.',
  station: 'world',
  body: `
<h1>Hunting and fishing</h1>
<p class="lede">Skin what you kill, carry it to the Hunter in the market hall and sell it there. Wild animals pay best.</p>
<h2>Where to sell</h2>
<p>The Hunter has a stall on the east side of the market hall, next to the fishing stall. It is the only place that buys meat and fish. Hank stands on the top deck of the ship and gives out the hunting and fishing work. The stall <strong>buys only</strong>. It never sells.</p>
<h2>What sells</h2>
<ul>
  <li><strong>Pelts.</strong> Wolf, deer, boar, cow, sheep, goat and pig. Bigger and meaner animals pay more. Farm animals pay little on purpose.</li>
  <li><strong>Meat.</strong> Every kind of steak.</li>
  <li><strong>Fish.</strong> All the fish you catch.</li>
</ul>
<p>Each sale lowers the price and it climbs back over about a day. Sell as you go. For how meat and fish prices behave, see <a href="@/food/">Food and water</a>.</p>
<h2>How to hunt</h2>
<ol class="steps">
  <li><div><strong>Bring a knife.</strong> You skin the animal with it and cut steaks.</div></li>
  <li><div><strong>Find the animals.</strong> Deer live in the forests, boar near fields and woods, wolves in packs on the hills. Wolves come in fours and fives, so do not take a pack in the open.</div></li>
  <li><div><strong>Carry it back.</strong> Take the pelts and steaks to the market hall.</div></li>
  <li><div><strong>Be patient.</strong> Animals respawn slowly. There is not a deer behind every tree.</div></li>
</ol>
<h2>Quests from Hank</h2>
<p>Finish Someone Still Listening, the first quest of the story, before Hank has work for you.</p>
${table(['Quest', 'What you do', 'How often'], [
  ['Deer, Boar and Wolf Tally', 'Three steps each. Kill 10, 25 then 50 deer or boar, and 5, 15 then 30 wolves. The last wolf step also gives the Hunter key.', 'Once. The count carries across sessions.'],
  ['Hunting Party', 'A group kills twenty animals between them. Everyone is paid.', 'Daily'],
  ['First Hide', 'Hand in one deer pelt.', 'Once'],
  ['Tanner\'s Order', 'Hand in pelts.', 'Weekly'],
  ['Venison Run', 'Hand in steaks. Pick cash, a hunting bag or a hunting knife.', 'Weekly'],
  ['Tackle I to III', 'Catch carp, mackerel, steelhead and pollock.', 'Once each'],
])}
<p>A hand-in pays better than selling the same pelts, but only once per reset.</p>
<h2>The Dispatch board</h2>
<p>The daily board also posts a venison run, a pelt run and a big catch order every day. A weekly Trophy Season order gives the Hunter key. See <a href="@/quests/">Quests</a>.</p>
<h2>Good to know</h2>
<ul>
  <li>There are no bears on Chernarus. A bear pelt has a price if you ever find one.</li>
  <li>Hunting and fishing are the safest way to eat well once traders sell only basic food.</li>
</ul>`,
})

// EVENTS
add({
  slug: 'events',
  title: 'Events',
  nav: 'Events',
  fq: '100.2',
  desc: 'Events on Dead Signal: airdrops, crash sites, convoys, bosses, keycard room waves, King of the Hill, the weekly event and holiday events.',
  station: 'world',
  body: `
<h1>Events</h1>
<p class="lede">Something is always happening somewhere. Most events are loud, and other survivors will come for the same loot.</p>
<h2>Airdrops</h2>
<p>A plane flies over and drops a crate with red smoke. The first one comes about 20 minutes after a restart, then one about every 75 minutes. A message tells you roughly where it lands. Crates are Military, Medical or Building. Three armed guards arrive a little after it lands, and the crate is guarded by infected too.</p>
<h2>Crash sites</h2>
<p>Helicopter wrecks lie across the map with infected around them and locked crates inside. A Military key opens the crate. Some wrecks have armed patrols nearby.</p>
<p>A crash also happens on a schedule. A banner, a blast you can hear from far away, black smoke and a map pin tell you where. Four armed guards arrive one by one and infected come in waves. It stays for about 25 minutes. The first comes half an hour after a restart, then about every two hours.</p>
<h2>Convoys</h2>
<p>Wrecked military convoys stand on the roads with loot in each wreck and infected soldiers around. Nothing announces them, so you find them by looking.</p>
<h2>Bosses</h2>
<p>A message names a boss target, where he is holding and his level. A map pin marks the spot. Armed leaders bring guards. Some spots hold a monster instead: the Pahen Monstr, the Branch Monster, the Butcher, the Astronaut, a Cosmonaut and a zombie bear. Monsters have far more health than a person, so bring real firepower. A level 1 boss carries a Blue crate key, level 2 a Red key and level 3 a Black key. The first boss shows up 45 minutes after a restart, then about every 90 minutes, and each stays for up to an hour. Kill it and take the key before it disappears.</p>
<h2>Keycard room waves</h2>
<p>When someone swipes a card at a keycard room door, the server announces the color and the place. Infected then rush the door. The more people at the door, the bigger the wave. The Green door does not do this. See <a href="@/keycards/">Keycard rooms</a>.</p>
<h2>Research Facility opening</h2>
<p>Every two and a half hours the Research Facility gate opens for 30 minutes and floor 1 needs no keycard. The server announces it. See <a href="@/research-facility/">Research Facility</a>.</p>
<h2>King of the Hill</h2>
<p>A hill opens on the map and the crate goes to whoever holds it. See <a href="@/koth/">King of the Hill</a>.</p>
<h2>Weekly event</h2>
<p>Every Saturday at 19:00 server time a crash site and a boss appear together and stay for 30 minutes. If you only come for one event a week, make it this one. The Discord pings the Events role. See <a href="@/discord/">Discord and linking</a>.</p>
<h2>Hordes</h2>
<p>A horde of infected sets off along a route toward a town. You get a warning of about two minutes first. It is big, it grows with the number of players online, and a leader in the crowd carries a Blue crate key. If nobody is near, it gives up after a few minutes. The first comes about an hour and a half after a restart, then roughly every four hours.</p>
<h2>Ambushed convoys</h2>
<p>A convoy of wrecked military trucks appears on a road with a blast and black smoke. Armed raiders stand guard and infected arrive in waves. The crate on the convoy is take-only: grab what you can carry. It stays about 30 minutes. The first comes about 75 minutes after a restart, then about every three hours.</p>
<h2>Patrols</h2>
<p>Armed computer-run patrols walk the roads and towns, most of them in the east of the map. Guards also stand at military towers and police stations.</p>
<h2>Treasure dig</h2>
<p>A daily quest, Dig Order, sends you to a marked dig site. The site changes from day to day.</p>
<h2>Holiday event</h2>
<p>For the holidays, crashed sleighs, Christmas trees and bonfires appear around the map. They go away when the holiday event ends.</p>
<h2>Boss monsters</h2>
<p>Eight of the fourteen boss spots now hold creatures from Workshop mods. They use the same rules as any boss: a message, a map pin and a crate key as the prize. See <a href="@/credits/">Credits</a> for the creators.</p>
<h2>Bounty board</h2>
<p>The bounty clerk in the market hall lets you put a price on another survivor. Anyone who hands in that survivor's ID card to the clerk collects it.</p>
<ol class="steps">
  <li><div><strong>Post a bounty.</strong> Talk to the bounty clerk in the market hall, open the bounty board, search for a survivor the server has seen and set a reward. It costs a 5,000 fee on top of the reward. The fee is never refunded.</div></li>
  <li><div><strong>Hunt.</strong> A survivor's ID card is on their body when they die. Take it. You cannot claim your own card, a card from your own group, or a bounty you posted yourself.</div></li>
  <li><div><strong>Hand it in.</strong> Give the ID card to the bounty clerk. You are paid the bounties on that survivor, minus 25%. The card is used up and cannot be handed in twice.</div></li>
</ol>
<ul>
  <li>Bounties last 7 days. When one runs out the reward goes back to whoever posted it, without the fee.</li>
  <li>The poster can cancel with the bounty clerk and gets the reward back, without the fee.</li>
  <li>Kills inside a safe zone do not count, and a bounty has to be posted before the death.</li>
  <li>A reward is 1,000 to 250,000. One survivor can carry up to 1,000,000 in all.</li>
</ul>
<p>The Discord bounty-board channel shows who is wanted, what they are worth and how long is left. It also posts when a bounty is posted, collected or runs out. It never says who posted one. See <a href="@/discord/">Discord and linking</a>.</p>
`,
})

// DISCORD
add({
  slug: 'discord',
  title: 'Discord and linking',
  nav: 'Discord and linking',
  fq: '105.3',
  desc: 'The Dead Signal Discord: linking your account, tickets and what proof to bring, alert roles, voice rooms and the leaderboard.',
  station: 'world',
  body: `
<h1>Discord and linking</h1>
<p class="lede">The Discord has the server status, event alerts, tickets and a leaderboard. Link your account to get your Discord roles in game.</p>
${note('Being switched on', '<p>The bot is being turned on one channel at a time. If a command or a panel below is missing when you look, ask in the Discord.</p>')}
<p><a class="btn" href="${SITE.discord}" rel="noopener">Join the Discord</a></p>
<h2>Link your account</h2>
<ol class="steps">
  <li><div><strong>Type /link</strong> in the Discord. The bot answers only you, with a short code.</div></li>
  <li><div><strong>Paste the code in the game.</strong> The verify window asks for it. When the game accepts it you are linked.</div></li>
  <li><div><strong>Roles carry over.</strong> The bot checks your Discord roles every few minutes and passes them to the game. Leave the Discord or type /unlink and they go away at the next check.</div></li>
</ol>
<p>You can only link one game account to one Discord account. Typing a Steam number does not link you, because that would not prove it is yours.</p>
<h2>Channels</h2>
<dl class="facts">
  <dt>rules, how-to-join, info</dt><dd>The rules, the steps to connect and the server basics: restarts, group size and bases.</dd>
  <dt>guides, faq, team</dt><dd>Short guides that point back to this wiki, quick answers, and who runs the server.</dd>
  <dt>infographics</dt><dd>One-picture guides to server features, with an index that jumps to each one. The first is #safeupgrades, the Personal Stash Safe upgrades.</dd>
  <dt>notification-roles</dt><dd>Pick the pings you want. See below.</dd>
  <dt>link-account</dt><dd>Link your Discord to your survivor. See above.</dd>
  <dt>server-status</dt><dd>One message that updates itself: online or offline, and how many players are on.</dd>
  <dt>events</dt><dd>Airdrops, crash sites, bosses, keycard room waves and the weekly event as they happen.</dd>
  <dt>killfeed</dt><dd>Who killed whom, with what weapon, from how far and where the hit landed. It never shows a position.</dd>
  <dt>mod-updates</dt><dd>A post when the mods you need to download change.</dd>
  <dt>leaderboard</dt><dd>Kills, best kill streaks and King of the Hill wins.</dd>
  <dt>bounty-board</dt><dd>One message that updates itself with who is wanted, the reward and the time left, plus a short post when a bounty is posted, collected or runs out. It never shows who posted a bounty. See <a href="@/events/">Events</a> for how bounties work.</dd>
  <dt>changelog</dt><dd>Patch notes. The <a href="@/changelog/">Patch notes</a> page here has the same news.</dd>
  <dt>Forums</dt><dd>Bug reports, suggestions, find-a-squad and a showcase of new work. One topic per post.</dd>
  <dt>tickets</dt><dd>Private help, reports and appeals. See below.</dd>
  <dt>support-the-server</dt><dd>How to chip in. See below.</dd>
</dl>
<h2>Alert roles</h2>
<p>Pick the alerts you want in the notification-roles channel, or type /roles. Each role pings you at most once every half hour. Take it off the same way.</p>
${table(['Role', 'You get pinged for'], [
  ['Events', 'Crash sites, bosses, keycard room waves, the weekly event'],
  ['Airdrops', 'Airdrops'],
  ['Restarts', 'Wipe news and restart warnings, when they are turned on'],
  ['Updates', 'A mod was updated and you need to download it again'],
])}
<h2>Tickets</h2>
<p>Type /ticket or use the buttons in the tickets channel and pick a category. The bot opens a private channel that only you and the staff can see, and posts a short checklist of what is still needed.</p>
${table(['Category', 'What to bring'], [
  ['Report a player', '<strong>Proof is required.</strong> A video, a clip link or screenshots that show what happened, plus the player name, when and where. Without proof the staff cannot act.'],
  ['Report a bug', '<strong>Numbered steps.</strong> What you did, step by step, what you expected and what happened. A clip is welcome. A bug that cannot be repeated may be closed.'],
  ['Lost loot request', '<strong>Proof is required or it is declined.</strong> A screenshot or video of the item and the loss: your inventory before and after, the kill or crash, the time.'],
  ['Other', 'Anything else. Check this wiki first, many answers are here.'],
])}
<p>You can have one open ticket at a time, and three a day. The staff may ask for more proof in the channel and can add or remove people. When a ticket is closed you lose access and the channel is deleted after a while.</p>
<h2>Voice rooms</h2>
<p>Join the "Create Squad Voice" channel and the bot makes a room for you and moves you in. You run the room. A control panel is posted in the room's own chat and tags you when the room is made.</p>
<ul>
  <li>Lock it so only people you let in can join, or hide it. Permit lets a friend in while it is locked.</li>
  <li>Kick someone out of your room, or kick and block them from it. The kick only removes them from your voice room. It is never a server kick or ban.</li>
  <li>Rename it, set a user limit, hand the room to someone else, or close it.</li>
  <li>Mods can use every control and cannot be kicked or blocked from any room.</li>
  <li>If the owner leaves, someone still inside can claim the room after a few minutes.</li>
  <li>The same controls are in the /voice commands. The room is deleted after everyone leaves.</li>
</ul>
<h2>Supporting the server</h2>
<p>The support-the-server channel links to <a href="https://ko-fi.com/mrnewb" rel="noopener">ko-fi.com/mrnewb</a>. Support helps pay for running costs and for models and assets. Supporters get a Supporter role and a lounge channel to chat in. It buys no in-game advantage: no pay to win, no better loot or gear, no extra slots. The game is the same for everyone.</p>
<h2>Roles</h2>
<p>Linked means your Discord is linked to your survivor. Supporter is for people who chip in on Ko-fi. Events, Restarts, Airdrops and Updates are the alert roles above. The Mod Team role belongs to the staff.</p>
<h2>Raid alerts</h2>
<p>The bot does not send raid alerts. They come from the raid alarm item in the game.</p>`,
})

// THE STORY
addLorePages(pages)

// ordering for the home index
const ORDER = ['getting-started', 'server-info', 'survival', 'food', 'death-respawn', 'recipes', 'combining', 'raiding', 'keycards', 'labs', 'research-facility', 'map', 'events', 'koth', 'hunting', 'factions', 'quests', 'market', 'rarity', 'lore', 'discord', 'faq', 'credits']
export const home = pages.find((p) => p.slug === '')
const BLURB = {
  'getting-started': 'Spawn, starter kit, quests and your first trader.',
  survival: 'Where loot hides, what to cook and what to build with.',
  'death-respawn': 'Where your gear goes and how to get back to it.',
  recipes: 'Search every recipe by item, ingredient or tool.',
  combining: 'Drag one item onto another: attach, repair, fill, transform.',
  raiding: 'Charges, fuse times and how many a door takes.',
  keycards: 'Fifteen card colors, thirty crates and fifteen keycard room doors.',
  labs: 'Four dark labs, one power switch each and five locked rooms.',
  'research-facility': 'Three keycards, one sealed gate and a free opening every 2.5 hours.',
  map: 'The vehicle trader, keycard room doors, quest givers and trader extracts.',
  koth: 'Six hills, a capture meter and a crate for the winner.',
  factions: 'Computer-run crews that roam, build and fight back.',
  quests: 'A story in eight chapters, daily jobs and who to talk to.',
  market: 'The market hall, the trader window and the Black Market.',
  rarity: 'Eight strip colors, from junk to exotic.',
  lore: 'What happened to Chernarus, in one minute or nine chapters.',
  'server-info': 'When the server restarts, and the rules for bases and groups.',
  food: 'What traders sell, and how meat and fish sell.',
  events: 'Airdrops, crash sites, bosses, the weekly event and more.',
  hunting: 'The Hunter in the market hall, pelts and hunting quests.',
  discord: 'Linking, tickets, alert roles and voice rooms.',
  faq: 'Short answers to the usual questions.',
  credits: 'Whose work the server runs on.',
}
const ICON = { recipes: 'recipes', combining: 'recipes', raiding: 'raiding', keycards: 'raiding', labs: 'raiding', 'research-facility': 'raiding', koth: 'koth', factions: 'factions', hunting: 'hunting', food: 'hunting', quests: 'quests', events: 'events', map: 'map' }
const logItems = ORDER.map((s) => {
  const p = pages.find((x) => x.slug === s)
  return `<li><a href="@/${s}/"><span class="fq">${ICON[s] ? `<i class="cat" style="--i:url(@/img/icons/${ICON[s]}.svg)"></i>` : ''}</span><span class="ti">${esc(p.nav || p.title)}</span><span class="de">${esc(BLURB[s] || p.desc)}</span><span class="go" aria-hidden="true">&rarr;</span></a></li>`
}).join('\n')
home.body = home.body.replace('{{LOG}}', logItems)
