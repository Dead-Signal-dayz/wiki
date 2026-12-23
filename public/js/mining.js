// Mining planner: from a goal item to swings, veins, smelter time and fuel. Numbers come from the server settings
// embedded in the page, so they match what the guide text says.
(() => {
  const $ = (s) => document.querySelector(s)
  const S = JSON.parse($('#mining-data').textContent)
  const GOALS = {
    iron: { ingot: 'iron', per: 1, out: 1 },
    copper: { ingot: 'copper', per: 1, out: 1 },
    steel: { ingot: 'steel', per: 1, out: 1 },
    nails: { ingot: 'iron', per: 1, out: 20 },
    wire: { ingot: 'copper', per: 1, out: 1 },
    knife: { ingot: 'steel', per: 1, out: 1 },
    pickaxe: { ingot: 'steel', per: 3, out: 1 },
  }
  const perSwing = 1 + S.bonusChance
  const swingsFor = (ore) => Math.ceil(ore / perSwing - 1e-9)
  const mins = (s) => { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return m ? (r ? `${m} min ${r} s` : `${m} min`) : `${r} s` }

  // n is how many of the goal you want. For nails it is the number of nails, for the rest the number of items.
  function calc(goal, n, fuel, tool) {
    const g = GOALS[goal]
    const ingots = Math.ceil(n / g.out) * g.per
    const steel = g.ingot === 'steel' ? ingots : 0
    const iron = g.ingot === 'iron' ? ingots : steel
    const copper = g.ingot === 'copper' ? ingots : 0
    const smelts = iron + copper + steel
    const fuelCoal = fuel === 'coal' ? Math.ceil(smelts / S.smeltsPerCoal) : 0
    const firewood = fuel === 'firewood' ? smelts * S.smeltsPerFirewood : 0
    const coal = steel + fuelCoal
    const swing = tool === 'sledge' ? S.sledgeSwingSeconds : S.pickaxeSwingSeconds
    const sw = { iron: swingsFor(iron), copper: swingsFor(copper), coal: swingsFor(coal) }
    const veins = { iron: Math.ceil(sw.iron / S.ironSwings), copper: Math.ceil(sw.copper / S.copperSwings), coal: Math.ceil(sw.coal / S.coalSwings) }
    const mining = (sw.iron + sw.copper + sw.coal) * swing
    const smelting = (iron + copper) * S.smeltSeconds + steel * S.steelSeconds
    return { ingots, ore: { iron, copper, coal }, fuelCoal, firewood, smelts, swings: sw, veins, mining, smelting, wear: (sw.iron + sw.copper + sw.coal) * S.toolWearPerSwing }
  }

  const form = $('#mn-form'), out = $('#mn-out')
  const f = (id) => form.querySelector('#' + id)
  const clamp = (v) => Math.min(999, Math.max(1, parseInt(v, 10) || 1))
  function hashRead() {
    const p = new URLSearchParams(location.hash.slice(1))
    if (GOALS[p.get('g')]) f('mn-goal').value = p.get('g')
    if (p.get('n')) f('mn-n').value = clamp(p.get('n'))
    if (['coal', 'firewood'].includes(p.get('f'))) f('mn-fuel').value = p.get('f')
    if (['pickaxe', 'sledge'].includes(p.get('t'))) f('mn-tool').value = p.get('t')
  }
  const row = (a, b) => `<tr><td>${a}</td><td class="num">${b}</td></tr>`
  const veinText = (k, c) => `${c.ore[k]} <small>about ${c.swings[k]} swings, ${c.veins[k]} vein${c.veins[k] === 1 ? '' : 's'}</small>`
  function draw() {
    const goal = f('mn-goal').value, n = clamp(f('mn-n').value), fuel = f('mn-fuel').value, tool = f('mn-tool').value
    const c = calc(goal, n, fuel, tool)
    const rows = []
    if (c.ore.iron) rows.push(row('Iron ore', veinText('iron', c)))
    if (c.ore.copper) rows.push(row('Copper ore', veinText('copper', c)))
    if (c.ore.coal) rows.push(row('Coal', veinText('coal', c)))
    if (c.firewood) rows.push(row('Firewood', String(c.firewood)))
    out.innerHTML = `<p class="big"><b>${c.ingots}</b> ingot${c.ingots === 1 ? '' : 's'} to forge${goal === 'nails' ? ` for ${n} nails` : ''}</p>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>You need</th><th class="num">Count</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
      <dl class="facts"><dt>Mining time</dt><dd>${mins(c.mining)} of swinging, about ${Math.round(c.wear)} points of tool wear</dd><dt>Smelter time</dt><dd>${mins(c.smelting)} in one smelter, ${c.smelts} smelt${c.smelts === 1 ? '' : 's'} in all</dd></dl>`
    history.replaceState(null, '', '#' + new URLSearchParams({ g: goal, n, f: fuel, t: tool }).toString())
  }
  form.addEventListener('input', draw)
  form.addEventListener('change', draw)
  form.querySelectorAll('.stepper button').forEach((b) => b.addEventListener('click', () => { const i = f('mn-n'); i.value = clamp((parseInt(i.value, 10) || 1) + Number(b.dataset.d)); draw() }))
  addEventListener('hashchange', () => { hashRead(); draw() })
  hashRead(); draw()
  document.documentElement.classList.add('ready')
  window.__mining = { calc }
})()
