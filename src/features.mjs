// Tool pages: item lookup and cost calculator, raid calculator, trader prices, mining guide, new-here checklist,
// patch notes. addFeaturePages() appends them to the page list and puts the tip and tool links on the home page.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE, NAV, esc, note, table } from './site.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'))
const raid = readJson('raid.json')
const mining = readJson('mining.json')
const P = raid.params
const discord = `<a href="${SITE.discord}" rel="noopener">Discord</a>`
const mins = (s) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return m ? (r ? `${m} min ${r} s` : `${m} min`) : `${r} s` }

const stepper = (id, value, extra = '') => `<div class="stepper" role="group" aria-label="How many"><button type="button" data-d="-1" aria-label="One fewer">-</button><input${id ? ` id="${id}"` : ''} type="number" min="1" max="999" value="${value}" inputmode="numeric" aria-label="Quantity"${extra}><button type="button" data-d="1" aria-label="One more">+</button></div>`
const shareBtn = '<button type="button" class="btn ghost sm" data-copylink>Copy link to this setup</button>'
const printBtn = '<button type="button" class="btn ghost sm" data-print>Print this page</button>'

// ---------- raid targets ----------
const PIECE = { 'BBP door': 'Base door, window or hatch', 'BBP gate': 'Base gate or hangar roof', 'Expansion door': 'Large wall door', 'Expansion gate': 'Large wall gate', 'Expansion hatch': 'Large floor hatch' }
function raidTargets() {
  const groups = new Map()
  for (const b of raid.breach) {
    const k = [b.kind, b.tier, b.light, b.heavy, b.tl, b.th].join('|')
    if (!groups.has(k)) groups.set(k, { b, cls: new Set() })
    groups.get(k).cls.add(b.cls)
  }
  const out = []
  for (const { b, cls } of groups.values()) {
    let label = PIECE[b.kind] || (/metal/.test(b.kind) ? 'Metal fence gate' : /wood/.test(b.kind) ? 'Wooden fence gate' : b.kind)
    if ([...cls].join() === 'BBP_Mesh_Gate') label = 'Mesh gate'
    const tier = /^T\d$/.test(b.tier) ? ', tier ' + b.tier.slice(1) : ''
    out.push({ id: label.toLowerCase().replace(/[^a-z]+/g, '-') + (tier ? '-t' + b.tier.slice(1) : ''), label: label + tier, light: b.light, heavy: b.heavy, tl: b.tl, th: b.th })
  }
  return out.sort((a, c) => a.label.localeCompare(c.label))
}

// ---------- tips ----------
const TIPS = [
  'Walls, floors and roofs cannot be breached. Doors, gates, hatches and windows are the weak point, so put your best tier there.',
  `Anyone can defuse a planted charge with bare hands in ${P.defuse_seconds} seconds. Keep someone watching the door.`,
  'A tier 3 door needs 4 light charges or 2 heavy ones. A tier 1 or 2 door needs one.',
  `After a raid, nobody can build within ${P.no_build_radius_m} m for ${P.no_build_minutes} minutes.`,
  'Items with a BARTER label are for quest hand-ins. Keep them before you sell.',
  'A wrench flips a rolled vehicle back onto its wheels.',
  'Logging out puts you to sleep and starts a countdown, so leaving mid-fight is not free.',
  'Buried barrels are all over the map. Dig one up with a shovel.',
  'Check the rarity color before you sell. Blue and above is worth a second look.',
  'The traders are in the market hall. Stand in the purple smoke on the top deck of the market ship to get there.',
  'The market ship and its market hall are the only safe place. The vehicle shop at Krasnostav is not one.',
  'The Research Facility opens by itself every two and a half hours for 30 minutes. Floor 1 needs no keycard then.',
  'Every underground lab has one main power switch, a wall lever with a red lamp over it. Bring a flashlight to find it.',
  'The server restarts four hours after it last started. Warnings show at 20, 15, 10 and 5 minutes, then every minute for the last five.',
  'A wrong keycard is refused and stays with you. The right one is used up.',
  'There are 15 colored keycards, each opening its own keycard room. Green, Blue, Red, Black and Purple also chain: each room gives the next card.',
  'Every keycard, White included, opens only its own keycard room door.',
  'On the recipe bench, click an ingredient to see everything it goes into.',
  'Your gear is in a body bag where you died. Anyone can search it, so go back fast.',
  'You can craft a base kit only at a workbench, within 10 m of it.',
  'Item lookup shows the raw cost of any craft. Try a raid charge or a door kit.',
  'Mining: iron veins give 6 swings, copper 5, coal 8. Then the vein is rubble for 90 minutes.',
  'Steel needs two coal: one goes into the steel, one burns as fuel for the smelter.',
  'Prices on the trader table are a range. They move with stock, so a price you remember can be old.',
  'Bolt cutters take 300 seconds to cut barbed wire and are used up doing it.',
  'A territory flag comes apart top first: pole with a saw, support with a shovel, base with a sledgehammer.',
]

const TOOLS = [
  ['items/', 'Item lookup', 'How an item is made, what it goes into, and what it costs in raw parts.'],
  ['raid-calculator/', 'Raid calculator', 'Charges, time and raw parts for the doors you want open.'],
  ['prices/', 'Trader prices', 'Search every item traders handle, by name or category.'],
  ['mining/', 'Mining and forging', 'Veins, the smelter, the anvil, and a planner for ore and fuel.'],
  ['checklist/', 'New here checklist', 'The first hour and the first quests, ticked off on this device.'],
  ['changelog/', 'Patch notes', 'What changed on the server, in plain words.'],
]

// ---------- checklist ----------
const CHECK = [
  ['First hour', [
    ['inv', 'Open your inventory and see what fits where. Vests and pouches are made to fit each other.'],
    ['food', 'Find water and food. Cook what you find.'],
    ['colours', 'Learn the rarity colors. <a href="@/rarity/">Rarity tiers</a>.'],
    ['trader', 'Take a Trader Extract helicopter to the market ship, step into the purple smoke on the top deck and sell something in the market hall. <a href="@/market/">Market</a>, <a href="@/prices/">trader prices</a>.'],
    ['bench', 'Look up something you picked up on the <a href="@/recipes/">recipe bench</a> or in <a href="@/items/">item lookup</a>.'],
  ]],
  ['First quests', [
    ['q901', '<b>Welcome to Dead Signal.</b> Ride a helicopter to the ship and find Ed on the deck.'],
    ['q902', '<b>Meet the Radio Operator.</b> Talk to Crowley on the ship.'],
    ['q1101', '<b>Someone Still Listening.</b> Talk to Gauge. Bring Sofia a 9V battery and duct tape.'],
    ['q1102', '<b>Weather Report.</b> Sofia wants a notebook from a lighthouse.'],
    ['q1103', '<b>The Missing Courier.</b> Gauge is looking for a satchel.'],
    ['q1104', '<b>Inventory Discrepancy.</b> Moth is missing a tag.'],
    ['q1105', '<b>A Doctor\'s Request.</b> Bring Dr. Petrenko the medical supplies she asks for. That is the end of chapter 1.'],
  ]],
  ['Then build', [
    ['base', 'Read <a href="@/raiding/">Raiding</a> before you pick a spot. Doors are the weak point.'],
    ['kit', 'Craft a workbench and your first base kit. Search "workbench" on the recipe bench.'],
    ['alarm', 'Get a raid alarm for your base.'],
    ['cards', 'Learn the <a href="@/keycards/">keycards</a>: 15 colors, and the Green to Purple chain.'],
  ]],
]

// ---------- patch notes ----------
const NOTES = [
  ['December 25, 2026', [
    ['Changed', 'The server now restarts four hours after it last started, not at fixed clock times. The warnings on your screen count down to the real restart. See <a href="@/server-info/">Server info</a>.'],
    ['New', 'A story in eight chapters, based on Ted\'s lore, with seven new people to meet. It replaces the old radio chain. The errands from Carl, Christian and Stretch are still here. See <a href="@/quests/">Quests</a>.'],
    ['New', 'The traders moved to a new market hall. Stand in the purple smoke on the top deck of the market ship to get there. See <a href="@/market/">Market</a>.'],
    ['New', 'The top deck of the market ship is a community center now, with a well, a soup kitchen, a garden and a fire ring.'],
    ['New', 'The Black Market. He pays more than the other traders, above all for high-end guns. He has no safe zone and no map marker. See <a href="@/market/">Market</a>.'],
    ['New', 'A rain catcher you can craft for clean water at your base, made by Crowley (gononono). See <a href="@/survival/">Survival and crafting</a>.'],
    ['New', 'The labs have a voice. It speaks over the speakers when someone comes in and when the power is switched on. See <a href="@/labs/">Underground labs</a>.'],
    ['Changed', 'Paragon vests and helmets no longer make you immune to knockouts, and they wear out much sooner. They stop as much bullet damage as before. Paragon pants, jackets and boots wear out sooner too. See <a href="@/survival/">Survival and crafting</a>.'],
    ['Changed', 'The Gevar, MAR10, Kivaari, AS50, GM6 Lynx, ASh-12 and one PKP fire more slowly, and 12.7x55 rounds do less damage.'],
    ['Changed', 'Rounds of the same kind now hit alike. The AWM and .300 Blackout hit harder, and both MP7s do the same damage.'],
    ['Changed', 'Guns that hardly kicked on full auto climb more now, among them the RPK-16, U100, P90, AEK-545, AK5C and SG550.'],
    ['Changed', 'FOG bump helmets protect a little better, and Drippy Sneakers wear out like other shoes.'],
    ['Changed', 'The radio station on the beach was rebuilt. You can walk in from the shore now, or land a boat at one of its two slips.'],
    ['New', 'The story of Dead Signal, written by Ted, is on this wiki. Read the one-minute version or all nine chapters, without spoilers. See <a href="@/lore/">The story</a>.'],
    ['New', 'The Research Facility gate is sealed now and takes a keycard. There are three: one for each floor, and the floor 3 card is the rarest. See <a href="@/research-facility/">Research Facility</a>.'],
    ['New', 'Every two and a half hours the Research Facility opens by itself for 30 minutes. Floor 1 is free during that time, and the server announces it.'],
    ['New', 'The Oil Rig Storage Keycard. It opens the keycard room on the oil rig. The Black card no longer does. See <a href="@/keycards/">Keycard rooms</a>.'],
    ['New', 'A second way into Object 61, behind a Black keycard door. Where? Go and look.'],
    ['New', 'Three more underground labs: Cold Stack, Ward Nine and Black Depot. They join Object 61. Each has five keycard doors, a final vault behind a Purple card and several ways out. See <a href="@/labs/">Underground labs</a>.'],
    ['New', 'The labs start dark, with only red emergency lamps. One main power switch in each lab turns the lights on for everybody.'],
    ['New', 'The oil rig has an upper floor with crew quarters and a mezzanine, more stairs, more cover, more loot and one more guard.'],
    ['Changed', 'The labs and the Research Facility have new cell doors that never lock, and the labs have new railings, gates and blast doors. See <a href="@/labs/">Underground labs</a>.'],
    ['Changed', 'The labs, the Research Facility, Relay Bunker K-7 and the Yellow Halls moved to a place of their own, so you no longer hear infected walking overhead. The ways in are the same.'],
    ['Changed', 'Supply crates, field supply crates and relay caches open with one press. No more long hold.'],
    ['Changed', 'Starter clothing is now called Freshie.'],
    ['Fixed', 'Chests in the Research Facility no longer pile up on top of each other after a restart.'],
    ['Fixed', 'Flickering surfaces in the labs and the Research Facility.'],
    ['Changed', 'Cars and helicopters are now sold in one place, the hangar at the Krasnostav airstrip. The Green Mountain car trader is gone.'],
    ['Changed', 'Krasnostav and Green Mountain are no longer safe zones. The market ship is the only one left. Watch your back when you buy a vehicle.'],
    ['Changed', 'You now choose from four towns when you spawn: Berezino, Solnichniy, Elektrozavodsk and Chernogorsk.'],
    ['Changed', 'Shorter names on the map for the helicopters to the ship: Trader Extract - NWAF, NEF, CF and Balota.'],
  ]],
  ['December 24, 2026', [
    ['New', 'Relay Bunker K-7 and the Yellow Halls, two more places to find behind a ring. See <a href="@/labs/">Underground labs</a>.'],
    ['New', 'Object 61, a three-floor underground lab. See <a href="@/labs/">Underground labs</a>.'],
    ['Changed', 'Raid charges have new models, so you can tell each kind apart at a glance. How they work has not changed. See <a href="@/raiding/">Raiding</a>.'],
    ['Changed', 'Days are about a third longer and nights are half as long.'],
    ['Changed', 'Messages show as cards in the top left corner, and the Leaderboard in the Hub has a new look.'],
    ['Fixed', 'Guns found in crates now come with a magazine.'],
  ]],
  ['December 23, 2026', [
    ['New', 'Boss monsters. Eight of the fourteen boss spots now hold creatures: the Pahen Monstr, the Branch Monster, the Butcher, the Astronaut, a Cosmonaut and a zombie bear. See <a href="@/events/">Events</a>.'],
    ['New', 'A Hunter stall on the ship buys pelts, meat and fish, and Hank gives out hunting and fishing quests. See <a href="@/hunting/">Hunting and fishing</a>.'],
    ['New', 'The Dispatch board posts daily and weekly contracts: a venison run, a pelt run, a big catch order, a treasure dig and a weekly Trophy Season order.'],
    ['New', 'Crash sites with armed guards and infected, boss targets that carry a crate key, keycard room waves, airdrop guards, a horde that marches on a town, an ambushed convoy and a holiday event with sleighs, trees and bonfires. See <a href="@/events/">Events</a>.'],
    ['New', 'A weekly event on Saturday at 19:00 server time: a crash site and a boss together for 30 minutes.'],
    ['New', 'The White keycard is a normal card with its own keycard room door. That makes fifteen keycard room doors.'],
    ['New', 'A bounty clerk on the ship. Pay to post a bounty on a survivor, and whoever hands that survivor\'s ID card in at the board is paid the reward minus 25 percent. See <a href="@/events/">Events</a>.'],
    ['New', 'The Dead Signal Discord: server status, event alerts, mod update posts, a leaderboard, kill feed, account linking, tickets that open as private channels and voice rooms you create yourself. See <a href="@/discord/">Discord and linking</a>.'],
    ['New', 'Traders now buy almost every item you can carry. Most of the new buyers are sell-only, so you can cash in what you find without the shop selling it back.'],
    ['Changed', 'Traders pay more. Traders now pay 72 percent of the buy price instead of 45, which is about 60 percent more per sale, and quest cash went up by the same amount, so the secure case upgrades come sooner. Cars, boats, helicopters, vehicle parts, night vision, raid charges and the very expensive guns still pay what they did. See <a href="@/market/">Market</a>.'],
    ['Changed', 'Traders keep only basic food and water for sale. Meat and fish sell to the Hunter only, and the price drops as you sell. See <a href="@/food/">Food and water</a>.'],
    ['Changed', 'The restart schedule changed. For how it works now, see <a href="@/server-info/">Server info</a>.'],
    ['Changed', 'One territory per player, groups of up to six, and no building close to a keycard room door.'],
    ['Changed', 'Nights are darker. Bring a light.'],
    ['Changed', 'Loot was rebalanced. Many more items now turn up in crates and house boxes, the rarest crates are worth opening again, and the ambushed convoy crate no longer hands out launchers. Chainmail leggings are now Rare. Pelts have rarity colors.'],
  ]],
  ['December 22, 2026', [
    ['New', 'Fifteen colors of key crate. A crate opens with the matching card and a wrong card is refused.'],
    ['New', 'Police, Civilian, Hunter, Military and Fishing crates open with their own key. The key is used up. Military crates wait 30 seconds before they open.'],
    ['New', 'Vests, rigs and fifteen kinds of pouch now fit each other. 98 of 120 vest and pouch pairings attach, the rest are refused on purpose.'],
    ['New', 'The market window has a cart, a grid view and search. Buying above 5,000 asks you to confirm first.'],
    ['Fixed', 'The Black crate gives exactly one Purple card, so the Green, Blue, Red, Black, Purple chain can be finished.'],
    ['Fixed', 'The Grey crate had only four possible items and opened empty about one time in nine. It has eleven items now and almost never opens empty.'],
    ['Fixed', 'The death screen and the chat layout no longer show errors.'],
  ]],
  ['Mining update', [
    ['New', 'Iron, copper and coal veins to mine with a pickaxe or sledgehammer, a smelter that turns ore into ingots, and an anvil for nails, wire, knives and pickaxes. See <a href="@/mining/">Mining and forging</a>.'],
  ]],
]

export function addFeaturePages(pages) {
  const add = (p) => pages.push(p)
  const targets = raidTargets()

  // ----- item lookup -----
  const pop = [['MrNewb_RaidCharge', 'Raid charge'], ['MrNewb_RaidChargeHeavy', 'Heavy raid charge'], ['BBP_Door_Kit', 'Door kit'], ['BBP_Workbench_Kit', 'Workbench kit'], ['AC_CompostBin', 'Compost bin'], ['Hacksaw', 'Hacksaw']]
  add({
    slug: 'items', title: 'Item lookup', nav: 'Item lookup', fq: '92.9', station: 'recipes', wide: true, scripts: ['items.js'],
    desc: 'Look up any item on Dead Signal: how it is made, what it goes into, its raw cost for any quantity, and the trader price.',
    body: `
<h1>Item lookup</h1>
<p class="lede">Pick an item. See how it is made, every recipe it goes into, and what a stack of them costs in raw parts.</p>
<div class="lookup">
  <div class="lk-search"><label for="lk-q">Item name</label><input id="lk-q" type="search" placeholder="Hacksaw, door kit, charge" autocomplete="off" aria-controls="lk-sug"><div class="lk-sug" id="lk-sug" hidden></div></div>
  <div id="lk-out" aria-live="polite"><noscript><p class="note">Item lookup needs JavaScript. The <a href="@/recipes/">recipe bench</a> has the same recipes.</p></noscript></div>
</div>
<template id="lk-start"><p class="lk-empty">Start with one of these, or type above.</p><p class="lk-pop">${pop.map(([c, n]) => `<a class="chip-link" href="@/items/#i=${c}">${esc(n)}</a>`).join('')}</p></template>`,
  })

  // ----- raid calculator -----
  const data = { targets: targets.map(({ id, label, light, heavy, tl, th }) => ({ id, label, light, heavy, tl, th })), light: 'MrNewb_RaidCharge', heavy: 'MrNewb_RaidChargeHeavy', plant: P.plant_seconds, fuse: P.fuse_seconds, defuse: P.defuse_seconds, radius: P.no_build_radius_m, minutes: P.no_build_minutes }
  add({
    slug: 'raid-calculator', title: 'Raid calculator', nav: 'Raid calculator', fq: '95.9', station: 'raid', wide: true, scripts: ['raid-calc.js'],
    desc: 'Work out how many raid charges, how much time and which raw parts you need for the doors, gates and hatches you want to breach.',
    body: `
<h1>Raid calculator</h1>
<p class="lede">Add the pieces you plan to breach. Get the charge count, the time it takes and the raw parts for both kinds of charge.</p>
<div class="calc">
  <div class="calc-in">
    <h2 class="sr">What you are breaching</h2>
    <ul class="rc-lines" id="rc-lines"></ul>
    <div class="btns"><button type="button" class="btn" id="rc-add">Add another piece</button><button type="button" class="btn ghost" id="rc-reset">Start over</button>${shareBtn}${printBtn}</div>
  </div>
  <div class="calc-out" id="rc-res" aria-live="polite"><noscript><p class="note">The calculator needs JavaScript. The table on the <a href="@/raiding/">Raiding</a> page has the same numbers.</p></noscript></div>
</div>
<script type="application/json" id="raid-data">${JSON.stringify(data)}</script>
${note('How it is counted', `<p>A light charge is worth 1 point and a heavy one 2. A piece needs a set number of points. Heavy charges cost more parts but save planting time, which is why tier 3 doors are the real wall. Raw parts are worked out from the recipes: gunpowder from charcoal and sulfur, then the explosive, then the charge.</p>`)}`,
  })

  // ----- prices -----
  add({
    slug: 'prices', title: 'Trader prices', nav: 'Trader prices', fq: '104.4', station: 'world', wide: true, scripts: ['prices.js'],
    desc: 'Search the Dead Signal trader price table by item name or category. Prices move with stock, so each row shows a low and a high.',
    body: `
<h1>Trader prices</h1>
<p class="lede">Every item traders handle. Each price is a range, because it moves with stock: low when plentiful, high when scarce. The Black Market sets its own prices.</p>
<div class="prices">
  <form class="pr-ctl" onsubmit="return false" aria-label="Price filters">
    <div><label for="pr-q">Search</label><input id="pr-q" type="search" placeholder="Magazine, vest, wrench" autocomplete="off"></div>
    <div><label for="pr-cat">Category</label><select id="pr-cat"><option value="">All categories</option></select></div>
    <div><span class="lbl" id="pr-sortl">Sort</span><div class="seg" role="group" aria-labelledby="pr-sortl"><button type="button" data-sort="name" aria-pressed="true">Name</button><button type="button" data-sort="low" aria-pressed="false">Cheapest</button><button type="button" data-sort="high" aria-pressed="false">Dearest</button></div></div>
    <div class="btns">${shareBtn}<button type="button" class="btn ghost sm" id="pr-reset">Clear</button></div>
  </form>
  <p class="bench-count" id="pr-count" aria-live="polite">Loading prices...</p>
  <div class="tbl-wrap"><table class="tbl pr-tbl"><thead><tr><th>Item</th><th class="num">Low</th><th class="num">High</th></tr></thead><tbody id="pr-body"></tbody></table></div>
  <p class="more-btn"><button class="btn ghost" type="button" id="pr-more" hidden>Show more</button></p>
  <noscript><p class="note">The price table needs JavaScript.</p></noscript>
</div>
${note('Reading the table', '<p>Low and high are the two ends the price swings between. Traders pay you less than they charge. Base building items and base storage are sell-only, so you will not find them here to buy. Prices change when the server is rebalanced. See <a href="@/market/">Market</a> for how the window works.</p>')}`,
  })

  // ----- mining -----
  const M = mining
  add({
    slug: 'mining', title: 'Mining and forging', nav: 'Mining and forging', fq: '104.6', station: 'world', scripts: ['mining.js'],
    desc: 'Mine iron, copper and coal, smelt ingots, forge nails, wire, knives and pickaxes on Dead Signal, with a planner for ore and fuel.',
    body: `
<h1>Mining and forging</h1>
<p class="lede">Swing a pickaxe at a vein, smelt the ore, forge the ingots. Three stations, one chain, no luck involved.</p>

<h2>The chain</h2>
<div class="chain" role="img" aria-label="Ore goes to ingot at the smelter, ingots go to tools and parts at the anvil">
  <span class="chip" style="--c:#a1a1aa"><i></i>Vein</span><span class="arrow">&rarr;</span><span class="chip" style="--c:#c9763d"><i></i>Ore</span><span class="arrow">&rarr;</span><span class="chip" style="--c:#f08a24"><i></i>Smelter</span><span class="arrow">&rarr;</span><span class="chip" style="--c:#d4d4d8"><i></i>Ingot</span><span class="arrow">&rarr;</span><span class="chip" style="--c:#4ade80"><i></i>Anvil</span>
</div>

<h2>Veins</h2>
<p>Iron, copper and coal veins sit at mining sites around the map. Equip a <strong>Pickaxe</strong> or a <strong>Sledgehammer</strong>, stand upright and hold the <strong>Mine ore</strong> action on a vein. You cannot mine with a broken leg.</p>
${table(['Vein', 'Swings until it is rubble', 'Gives'], [['Iron', String(M.ironSwings), 'Iron ore'], ['Copper', String(M.copperSwings), 'Copper ore'], ['Coal', String(M.coalSwings), 'Coal']], { num: [1] })}
<ul>
  <li>A pickaxe swing takes ${M.pickaxeSwingSeconds} seconds, a sledgehammer swing ${M.sledgeSwingSeconds}. The pickaxe is faster.</li>
  <li>Each swing gives one piece of ore. One swing in about eight gives a bonus second piece.</li>
  <li>Each swing wears the tool by ${M.toolWearPerSwing}. A ruined tool will not mine.</li>
  <li>A spent vein turns to rubble and grows back after about ${Math.round(M.respawnSeconds / 60)} minutes.</li>
</ul>

<h2>The smelter</h2>
<p>Drop the <strong>smelter</strong> on the ground. It will not work from your hands or a pocket. Put ore and fuel in its cargo and leave it. It runs by itself.</p>
${table(['Put in', 'Get', 'Time'], [['Iron ore', 'Iron ingot', mins(M.smeltSeconds)], ['Copper ore', 'Copper ingot', mins(M.smeltSeconds)], ['Iron ingot and coal', 'Steel ingot', mins(M.steelSeconds)]], { num: [2] })}
<ul>
  <li><strong>Fuel.</strong> One coal covers ${M.smeltsPerCoal} smelts. One firewood covers ${M.smeltsPerFirewood}.</li>
  <li><strong>Steel needs two coal.</strong> One goes into the steel. The other burns as fuel. With only one coal in the smelter it falls back to firewood.</li>
  <li>Picking the smelter up stops it. Drop it again and it carries on.</li>
</ul>

<h2>The anvil</h2>
<p>Stand within ${M.anvilReachMeters} m of an <strong>anvil</strong> with a <strong>Hammer</strong> or <strong>Sledgehammer</strong> in hand and combine it with an ingot. Each forge takes about 3 seconds and wears the hammer a little.</p>
${table(['Ingots', 'Makes'], [['1 iron ingot', '20 nails'], ['1 copper ingot', '1 metal wire'], ['1 steel ingot', '1 hunting knife'], ['3 steel ingots', '1 pickaxe']])}
<p>A pickaxe you forge yourself lets you keep mining without waiting for loot. The smelter and anvil are made for trade, not loot, so check the traders for them. Search <a href="@/items/">item lookup</a> for what nails and wire go into.</p>

<h2>Plan a run</h2>
<p>Pick what you want. The planner works out ore, coal, swings, veins and smelter time. Swing counts are averages.</p>
<form class="mn" id="mn-form" onsubmit="return false">
  <div><label for="mn-goal">I want</label><select id="mn-goal"><option value="iron">Iron ingots</option><option value="copper">Copper ingots</option><option value="steel">Steel ingots</option><option value="nails">Nails</option><option value="wire">Metal wire</option><option value="knife">Hunting knives</option><option value="pickaxe">Pickaxes</option></select></div>
  <div><label for="mn-n">How many</label>${stepper('mn-n', 5)}</div>
  <div><label for="mn-fuel">Fuel</label><select id="mn-fuel"><option value="coal">Coal</option><option value="firewood">Firewood</option></select></div>
  <div><label for="mn-tool">Tool</label><select id="mn-tool"><option value="pickaxe">Pickaxe</option><option value="sledge">Sledgehammer</option></select></div>
</form>
<div class="calc-out" id="mn-out" aria-live="polite"></div>
<div class="btns">${shareBtn}${printBtn}</div>
<script type="application/json" id="mining-data">${JSON.stringify(M)}</script>
${note('Numbers can change', `<p>These come from the server settings now. If something here looks off, tell us in the ${discord}.</p>`)}`,
  })

  // ----- checklist -----
  add({
    slug: 'checklist', title: 'New here checklist', nav: 'New here checklist', fq: '88.7', station: 'start', scripts: ['checklist.js'],
    desc: 'A tick-off list for your first hour on Dead Signal and the first quests. Progress stays on your device.',
    body: `
<h1>New here checklist</h1>
<p class="lede">The first hour, the first quests and your first base, in the order that goes well. Ticks stay on this device.</p>
<div class="ck-top"><div class="ck-bar" id="ck-bar" role="progressbar" aria-label="Checklist progress" aria-valuemin="0" aria-valuemax="${CHECK.reduce((n, g) => n + g[1].length, 0)}" aria-valuenow="0"><i></i></div><p id="ck-count">0 done</p><button type="button" class="btn ghost sm" id="ck-reset">Clear ticks</button>${printBtn}</div>
${CHECK.map(([title, items]) => `<section class="ck-group"><h2>${esc(title)} <span class="n ck-n"></span></h2><ul class="ck">${items.map(([id, html]) => `<li><label><input type="checkbox" id="ck-${id}"><span>${html}</span></label></li>`).join('')}</ul></section>`).join('')}
${note('About the quests', '<p>Quest text can change when the server updates. Rewards are left out on purpose, so the page stays right longer.</p>')}`,
  })

  // ----- changelog -----
  add({
    slug: 'changelog', title: 'Patch notes', nav: 'Patch notes', fq: '105.5', station: 'world',
    desc: 'What changed on the Dead Signal server, in plain words: new features and fixes players will notice.',
    body: `
<h1>Patch notes</h1>
<p class="lede">What changed that you will notice. Newest first. The ${discord} has anything newer.</p>
${NOTES.map(([date, rows]) => `<section class="pn"><h2>${esc(date)}</h2><ul class="pn-list">${rows.map(([kind, html]) => `<li><span class="pn-kind ${kind.toLowerCase()}">${kind}</span><span>${html}</span></li>`).join('')}</ul></section>`).join('')}`,
  })

  // nav group and home extras
  NAV.splice(NAV.length - 1, 0, { title: 'Tools', pages: ['items', 'raid-calculator', 'prices', 'mining', 'checklist', 'changelog'] })
  const home = pages.find((p) => p.slug === '')
  const strip = `<section class="toolsrow"><div class="tip" data-tip data-i="0" data-tips="${esc(JSON.stringify(TIPS))}"><p class="tip-k">Field tip</p><p class="tip-text">${TIPS[0]}</p><button type="button" class="btn ghost sm" data-tip-next>Another tip</button></div><ul class="toolnav">${TOOLS.map(([h, t, d]) => `<li><a href="@/${h}"><b>${esc(t)}</b><span>${esc(d)}</span></a></li>`).join('')}</ul></section>\n\n<section class="index">`
  if (home && !home.body.includes('toolsrow')) home.body = home.body.replace('<section class="index">', strip)
}
