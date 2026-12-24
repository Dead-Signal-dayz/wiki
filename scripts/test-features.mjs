// Checks for the tool pages: calculators against the data files, filters, links, persistence, phones, print.
// Called from test.mjs. Can also run alone: node scripts/test-features.mjs [baseUrl]
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import { chromePath } from './config.mjs'
import * as R from '../public/js/resolve.js'

const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const PAGES = ['items', 'raid-calculator', 'prices', 'mining', 'checklist', 'changelog']

export async function runFeatureTests({ browser, base, ok }) {
  const raid = json('data/raid.json'), recipes = json('data/recipes.json'), market = json('data/market.json'), mining = json('data/mining.json')
  const idx = R.index(recipes)
  const errs = []
  const open = async (url, vp = { width: 1440, height: 900 }) => {
    const p = await browser.newPage()
    await p.setViewport(vp)
    p.on('pageerror', (e) => errs.push(url + ': ' + e.message))
    await p.goto(base + url, { waitUntil: 'networkidle0' })
    return p
  }

  // ----- cost engine against known chains -----
  const raw = (item, n = 1, deep = true) => Object.fromEntries(R.sortedRaw(R.cost(idx, item, n, deep).raw))
  const light = raw('MrNewb_RaidCharge'), heavy = raw('MrNewb_RaidChargeHeavy')
  ok(light.MrNewb_Charcoal === 5 && light.MrNewb_Sulfur === 5 && light.BurlapSack === 1 && light.PersonalRadio === 1 && Object.keys(light).length === 4, 'cost: a raid charge is 5 charcoal, 5 sulfur, 1 burlap sack, 1 personal radio')
  ok(heavy.MrNewb_C4Stick === 2 && heavy.DuctTape === 25 && heavy.MrNewb_Detonator === 1 && heavy.ElectronicRepairKit === 1 && Object.keys(heavy).length === 4, 'cost: a heavy charge is 2 C4 sticks, 25 duct tape, 1 detonator, 1 repair kit')
  const door = raw('BBP_Door_Kit', 2)
  ok(door.Nail === 6 && door.WoodenPlank === 6, 'cost: two door kits are 6 nails and 6 wooden planks')
  const step = raw('MrNewb_RaidCharge', 1, false)
  ok(step.MrNewb_Explosive === 1 && step.PersonalRadio === 1, 'cost: one step only stops at the explosive')

  // ----- pages exist and are in the nav -----
  for (const s of PAGES) ok(fs.existsSync(`out/${s}/index.html`), `page /${s}/ is built`)
  const nav = fs.readFileSync('out/items/index.html', 'utf8')
  ok(PAGES.every((s) => nav.includes(`href="/${s}/"`)), 'sidebar lists every tool page')
  ok(!/"x":|"z":|sites\.json/.test(fs.readFileSync('out/mining/index.html', 'utf8')) && !('sites' in mining), 'mining page and data carry no site positions')

  // ----- raid calculator -----
  {
    const p = await open('/raid-calculator/')
    await p.waitForSelector('#out-light')
    const targets = await p.$$eval('#rc-t0 option', (o) => o.map((x) => [x.value, x.textContent]))
    ok(targets.length >= 10, `raid calculator offers ${targets.length} pieces`)
    // every option against the CSV-derived data
    const want = new Map()
    for (const b of raid.breach) want.set([b.kind, b.tier, b.light, b.heavy, b.tl, b.th].join('|'), b)
    let bad = 0
    for (const [id] of targets) {
      await p.evaluate((h) => { location.hash = h }, `t=${id}x1`)
      await wait(60)
      const got = await p.evaluate(() => ({ l: +document.querySelector('#out-light').textContent, h: +document.querySelector('#out-heavy').textContent }))
      const ok1 = [...want.values()].some((b) => b.light === got.l && b.heavy === got.h)
      if (!ok1) bad++
    }
    ok(bad === 0, `raid calculator: every piece gives a light/heavy count that exists in raid_requirements (${bad} bad)`)
    await p.evaluate(() => { location.hash = 't=base-door-window-or-hatch-t3x3,mesh-gate-t2x2' })
    await wait(100)
    const t3 = raid.breach.find((b) => b.kind === 'BBP door' && b.tier === 'T3'), mesh = raid.breach.find((b) => b.cls === 'BBP_Mesh_Gate')
    const tot = await p.evaluate(() => ({ l: +document.querySelector('#out-light').textContent, h: +document.querySelector('#out-heavy').textContent, tbl: [...document.querySelectorAll('.rc-opt')].map((s) => s.textContent) }))
    ok(tot.l === t3.light * 3 + mesh.light * 2 && tot.h === t3.heavy * 3 + mesh.heavy * 2, `raid calculator: 3 tier 3 doors and 2 mesh gates = ${tot.l} light or ${tot.h} heavy`)
    ok(tot.tbl[0].includes('Charcoal' + tot.l * 5) && tot.tbl[0].includes('Sulfur' + tot.l * 5), 'raid calculator: light charge parts scale with the count')
    ok(tot.tbl[1].includes('Duct Tape' + tot.h * 25), 'raid calculator: heavy charge parts scale with the count')
    const mins = await p.$eval('.rc-opt .sub', (e) => e.textContent)
    ok(new RegExp(`^${Math.floor((t3.tl * 3 + mesh.tl * 2) / 60)} min`).test(mins), `raid calculator: time reads "${mins}"`)
    await p.click('.rc-line .stepper button[data-d="1"]')
    ok((await p.evaluate(() => location.hash)).includes('x4'), 'raid calculator: stepper updates the shareable link')
    await p.click('#rc-add')
    ok((await p.$$('.rc-line')).length === 3, 'raid calculator: add a line')
    await p.click('.rc-x')
    ok((await p.$$('.rc-line')).length === 2, 'raid calculator: remove a line')
    await p.close()
  }

  // ----- item lookup -----
  {
    const p = await open('/items/#i=MrNewb_RaidChargeHeavy&n=2')
    await p.waitForSelector('#cost-tbl')
    const rows = await p.$$eval('#cost-tbl tbody tr', (r) => Object.fromEntries(r.map((x) => [x.cells[0].textContent.trim(), +x.cells[1].textContent])))
    ok(rows['Duct Tape'] === 50 && rows['C4 stick'] === 4 && rows['Detonator'] === 2 && rows['Electronic Repair Kit'] === 2, 'item lookup: 2 heavy charges cost 50 duct tape, 4 C4 sticks, 2 detonators, 2 repair kits')
    await p.click('.seg button[data-deep="0"]')
    const one = await p.$$eval('#cost-tbl tbody tr', (r) => r.map((x) => x.cells[0].textContent.trim()))
    ok(one.includes('Unwired Charge') || one.includes('Unwired charge'), 'item lookup: one step only shows the unwired charge')
    await p.click('.seg button[data-deep="1"]')
    await p.click('.stepper button[data-d="1"]')
    ok((await p.$eval('#lk-n', (i) => i.value)) === '3' && (await p.evaluate(() => location.hash)).includes('n=3'), 'item lookup: quantity stepper works and is in the link')
    // cross-links
    await p.goto(base + '/items/#i=BurlapSack', { waitUntil: 'networkidle0' })
    await p.waitForSelector('.lk-name')
    const usedIn = await p.$$eval('.lk-sec', (s) => s.map((x) => x.querySelector('h2').textContent))
    ok(usedIn.some((t) => /Goes into/.test(t)), 'item lookup: burlap sack has a "Goes into" list')
    await p.evaluate(() => [...document.querySelectorAll('.lk-sec')].find((s) => /Goes into/.test(s.textContent)).querySelector('.rc-out a.il').click())
    await wait(200)
    const h = await p.evaluate(() => location.hash)
    ok(/^#i=/.test(h) && !h.includes('BurlapSack'), `item lookup: clicking a result opens that item (${h})`)
    // search
    await p.goto(base + '/items/', { waitUntil: 'networkidle0' })
    await p.type('#lk-q', 'hacksaw')
    await wait(150)
    ok((await p.$$('#lk-sug a')).length > 0 && /hacksaw/i.test(await p.$eval('#lk-sug a', (a) => a.textContent)), 'item lookup: typing offers matching items')
    await p.keyboard.press('Enter')
    await wait(250)
    ok(/Hacksaw/i.test(await p.$eval('.lk-name', (e) => e.textContent)), 'item lookup: Enter opens the first match')
    await p.goto(base + '/items/#i=NoSuchItem', { waitUntil: 'networkidle0' })
    ok(/No recipe mentions/.test(await p.$eval('#lk-out', (e) => e.textContent)), 'item lookup: unknown item says so')
    // the recipe bench links here
    await p.goto(base + '/recipes/#q=raid%20charge', { waitUntil: 'networkidle0' })
    ok((await p.$$('.rrow .tn-link')).length > 0, 'recipe bench: item names link to item lookup')
    // every popular start link resolves
    await p.goto(base + '/items/', { waitUntil: 'networkidle0' })
    const pops = await p.$$eval('.lk-pop a', (a) => a.map((x) => x.getAttribute('href')))
    let missing = 0
    for (const h2 of pops) { await p.evaluate((x) => { location.hash = x.split("#")[1] }, h2); await wait(80); if (!(await p.$('.lk-name'))) missing++ }
    ok(pops.length >= 5 && missing === 0, `item lookup: ${pops.length} start links all open an item`)
    await p.close()
  }

  // ----- prices -----
  {
    const p = await open('/prices/')
    await p.waitForSelector('#pr-body tr')
    const total = await p.$eval('#pr-count', (e) => +e.querySelector('b').textContent)
    ok(total === market.length && total > 1500, `prices: ${total} items listed, matches market.json`)
    ok(market.every((m) => m.lo <= m.hi && m.hi > 0), 'prices: every row has a sane low and high')
    await p.type('#pr-q', 'magazine')
    await wait(150)
    const names = await p.$$eval('#pr-body tr', (r) => r.map((x) => x.textContent.toLowerCase()))
    ok(names.length > 5 && names.every((t) => t.includes('magazine')), `prices: search "magazine" shows ${names.length} matching rows`)
    await p.$eval('#pr-reset', (b) => b.click())
    await p.select('#pr-cat', 'Assault_Rifles')
    ok((await p.$eval('#pr-count', (e) => +e.querySelector('b').textContent)) === market.filter((m) => m.g === 'Assault_Rifles').length, 'prices: category filter count matches the data')
    await p.$eval('#pr-reset', (b) => b.click())
    await p.click('.seg button[data-sort="high"]')
    const first = await p.$$eval('#pr-body tr', (r) => r.slice(0, 2).map((x) => +x.cells[2].textContent.replace(/[$,]/g, '')))
    ok(first[0] >= first[1] && first[0] === Math.max(...market.map((m) => m.hi)), `prices: dearest first is $${first[0].toLocaleString('en-US')}`)
    await p.click('.seg button[data-sort="low"]')
    const cheap = await p.$$eval('#pr-body tr', (r) => r.slice(0, 2).map((x) => +x.cells[2].textContent.replace(/[$,]/g, '')))
    ok(cheap[0] <= cheap[1] && cheap[0] === Math.min(...market.map((m) => m.hi)), 'prices: cheapest first')
    await p.goto(base + '/prices/#q=wrench&sort=low', { waitUntil: 'networkidle0' })
    await p.waitForSelector('#pr-body tr')
    ok((await p.$eval('#pr-q', (i) => i.value)) === 'wrench' && (await p.$eval('.seg button[data-sort="low"]', (b) => b.getAttribute('aria-pressed'))) === 'true', 'prices: a shared link restores search and sort')
    await p.close()
  }

  // ----- mining -----
  {
    const p = await open('/mining/#g=steel&n=10&f=coal&t=pickaxe')
    await p.waitForSelector('#mn-out .big')
    const c = await p.evaluate(() => window.__mining.calc('steel', 10, 'coal', 'pickaxe'))
    const M = mining
    const per = 1 + M.bonusChance
    const fuelCoal = Math.ceil(20 / M.smeltsPerCoal), coal = 10 + fuelCoal
    ok(c.ingots === 10 && c.ore.iron === 10 && c.ore.coal === coal && c.smelts === 20, `mining: 10 steel = 10 iron ore, ${coal} coal, 20 smelts`)
    ok(c.swings.iron === Math.ceil(10 / per) && c.veins.iron === Math.ceil(Math.ceil(10 / per) / M.ironSwings) && c.veins.coal === Math.ceil(Math.ceil(coal / per) / M.coalSwings), 'mining: swings and veins follow the settings')
    ok(c.smelting === 10 * M.smeltSeconds + 10 * M.steelSeconds, `mining: smelter time ${c.smelting} s`)
    const nails = await p.evaluate(() => window.__mining.calc('nails', 100, 'firewood', 'sledge'))
    ok(nails.ingots === 5 && nails.firewood === 5 * M.smeltsPerFirewood && nails.mining === nails.swings.iron * M.sledgeSwingSeconds, 'mining: 100 nails are 5 iron ingots, firewood fuel, sledgehammer swings')
    const pick = await p.evaluate(() => window.__mining.calc('pickaxe', 2, 'coal', 'pickaxe'))
    ok(pick.ingots === 6 && pick.ore.iron === 6, 'mining: 2 pickaxes need 6 steel ingots')
    const text = await p.$eval('main', (m) => m.textContent)
    ok(text.includes(`${M.ironSwings}`) && text.includes('Steel needs two coal') && text.includes('Mine ore'), 'mining: guide text states swings, the two-coal rule and the Mine ore action')
    await p.select('#mn-goal', 'copper')
    ok((await p.evaluate(() => location.hash)).includes('g=copper'), 'mining: planner writes a shareable link')
    await p.close()
  }

  // ----- checklist -----
  {
    const p = await open('/checklist/')
    await p.evaluate(() => localStorage.clear())
    await p.reload({ waitUntil: 'networkidle0' })
    const total = (await p.$$('.ck input')).length
    await p.click('#ck-q101')
    await p.click('#ck-q102')
    ok((await p.$eval('#ck-count', (e) => e.textContent)) === `2 of ${total} done`, 'checklist: ticking updates the count')
    await p.reload({ waitUntil: 'networkidle0' })
    ok(await p.$eval('#ck-q101', (i) => i.checked) && (await p.$eval('#ck-count', (e) => e.textContent)) === `2 of ${total} done`, 'checklist: ticks survive a reload')
    await p.click('#ck-reset')
    ok((await p.$eval('#ck-count', (e) => e.textContent)) === `0 of ${total} done`, 'checklist: clear ticks resets')
    ok(total >= 15, `checklist: ${total} items`)
    await p.close()
  }

  // ----- home tip and tool links -----
  {
    const p = await open('/')
    const t1 = await p.$eval('.tip-text', (e) => e.textContent)
    await p.click('[data-tip-next]')
    const t2 = await p.$eval('.tip-text', (e) => e.textContent)
    ok(t1.length > 20 && t2.length > 20 && t1 !== t2, 'home: the tip changes on "Another tip"')
    const tools = await p.$$eval('.toolnav a', (a) => a.map((x) => x.getAttribute('href')))
    ok(tools.length === 6, `home: ${tools.length} tool links`)
    const tips = await p.$eval('[data-tip]', (e) => JSON.parse(e.dataset.tips))
    ok(tips.length >= 20 && new Set(tips).size === tips.length, `home: ${tips.length} distinct tips`)
    ok(tips.some((t) => /White included, opens only its own keycard room door/.test(t)), 'home: tip says every keycard, White included, opens only its own keycard room door')
    await p.close()
  }

  // ----- phones, print, page errors -----
  {
    const bad = []
    for (const s of PAGES) {
      const p = await open(`/${s}/`, { width: 390, height: 844, isMobile: true, hasTouch: true })
      await wait(300)
      const m = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.stepper button, .seg button, .chip-link, .rc-x, .ck label')].filter((e) => e.getBoundingClientRect().height && e.getBoundingClientRect().height < 40).length }))
      if (m.over > 1) bad.push(`${s} overflows by ${m.over}px`)
      if (m.small) bad.push(`${s} has ${m.small} small tap targets`)
      await p.close()
    }
    ok(bad.length === 0, `phone: no overflow and tap targets of 40 px or more on the tool pages${bad.length ? ' (' + bad.join('; ') + ')' : ''}`)
    const pr = await open('/raid-calculator/#t=base-door-window-or-hatch-t3x2')
    await pr.emulateMediaType('print')
    const hidden = await pr.evaluate(() => ['.head', '.foot', '.side-desk', '[data-print]'].every((s) => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none' }) && getComputedStyle(document.body).backgroundColor === 'rgb(255, 255, 255)')
    ok(hidden, 'print: menu, footer and buttons are hidden, white paper')
    await pr.close()
    ok(errs.length === 0, 'tool pages: no page errors' + (errs.length ? ' ' + errs.slice(0, 3).join('; ') : ''))
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const base = process.argv[2] || 'http://127.0.0.1:4173'
  let fail = 0
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++ }
  const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ['--no-sandbox'] })
  await runFeatureTests({ browser, base, ok })
  await browser.close()
  process.exit(fail ? 1 : 0)
}
