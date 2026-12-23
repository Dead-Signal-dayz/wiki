// Raid calculator: pick what you are breaking and how many, get charges, time and raw parts.
(async () => {
  const base = document.body.dataset.base || ''
  const $ = (s) => document.querySelector(s)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const data = JSON.parse($('#raid-data').textContent)
  const R = await import(base + '/js/resolve.js')
  const rows = await fetch(base + '/recipes.json').then((r) => r.json())
  const idx = R.index(rows)
  const list = $('#rc-lines'), res = $('#rc-res')
  const byId = new Map(data.targets.map((t) => [t.id, t]))
  let lines = []

  const raw = (item) => R.cost(idx, item, 1, true).raw
  const rawLight = raw(data.light), rawHeavy = raw(data.heavy)

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1))
    const t = (p.get('t') || '').split(',').map((s) => s.split('x')).filter((x) => byId.has(x[0]))
    lines = t.map(([id, n]) => ({ id, n: Math.min(99, Math.max(1, parseInt(n, 10) || 1)) }))
    if (!lines.length) lines = [{ id: data.targets[0].id, n: 1 }]
  }
  function writeHash() {
    history.replaceState(null, '', '#t=' + lines.map((l) => l.id + 'x' + l.n).join(','))
  }

  function drawLines() {
    list.innerHTML = lines.map((l, i) => `<li class="rc-line" data-i="${i}">
      <label class="sr" for="rc-t${i}">What you are breaching</label>
      <select id="rc-t${i}">${data.targets.map((t) => `<option value="${t.id}"${t.id === l.id ? ' selected' : ''}>${esc(t.label)}</option>`).join('')}</select>
      <div class="stepper" role="group" aria-label="How many"><button type="button" data-d="-1" aria-label="One fewer">-</button><input type="number" min="1" max="99" value="${l.n}" inputmode="numeric" aria-label="Quantity"><button type="button" data-d="1" aria-label="One more">+</button></div>
      <button type="button" class="rc-x" aria-label="Remove this line"${lines.length < 2 ? ' disabled' : ''}>Remove</button></li>`).join('')
  }

  const rawRows = (m, n) => R.sortedRaw(m).map(([name, v]) => `<tr><td>${esc(R.nice(name))}</td><td class="num">${v * n}</td></tr>`).join('')

  function totals() {
    let light = 0, heavy = 0, tl = 0, th = 0
    for (const l of lines) {
      const t = byId.get(l.id)
      light += t.light * l.n; heavy += t.heavy * l.n; tl += t.tl * l.n; th += t.th * l.n
    }
    return { light, heavy, tl, th }
  }

  function drawResult() {
    const t = totals()
    res.innerHTML = `<div class="rc-opts">
      <section class="rc-opt"><h3>With light charges</h3><p class="big"><b id="out-light">${t.light}</b> charges</p><p class="sub">${R.minutes(t.tl)} planting and waiting</p>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Raw parts</th><th class="num">Count</th></tr></thead><tbody>${rawRows(rawLight, t.light)}</tbody></table></div></section>
      <section class="rc-opt"><h3>With heavy charges</h3><p class="big"><b id="out-heavy">${t.heavy}</b> charges</p><p class="sub">${R.minutes(t.th)} planting and waiting</p>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Raw parts</th><th class="num">Count</th></tr></thead><tbody>${rawRows(rawHeavy, t.heavy)}</tbody></table></div></section>
    </div>
    <p class="rc-fine">One charge at a time per door: ${data.plant} s to plant, then a ${data.fuse} s fuse. Anyone can defuse a charge in ${data.defuse} s. After a raid, nobody can build within ${data.radius} m for ${data.minutes} minutes. Pick one kind for each door, do not mix them on the same piece.</p>`
  }

  function render() { drawLines(); drawResult(); writeHash() }
  list.addEventListener('change', (e) => {
    const li = e.target.closest('.rc-line'); if (!li) return
    const l = lines[Number(li.dataset.i)]
    if (e.target.tagName === 'SELECT') l.id = e.target.value
    else l.n = Math.min(99, Math.max(1, parseInt(e.target.value, 10) || 1))
    drawResult(); writeHash()
  })
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.rc-line'); if (!li) return
    const i = Number(li.dataset.i)
    const st = e.target.closest('.stepper button')
    if (st) { lines[i].n = Math.min(99, Math.max(1, lines[i].n + Number(st.dataset.d))); render(); list.querySelectorAll('.rc-line')[i].querySelector('input').focus() }
    if (e.target.closest('.rc-x') && lines.length > 1) { lines.splice(i, 1); render() }
  })
  $('#rc-add').addEventListener('click', () => { lines.push({ id: data.targets[0].id, n: 1 }); render(); list.lastElementChild.querySelector('select').focus() })
  $('#rc-reset').addEventListener('click', () => { lines = [{ id: data.targets[0].id, n: 1 }]; render() })
  addEventListener('hashchange', () => { readHash(); render() })
  readHash(); render()
  document.documentElement.classList.add('ready')
  window.__raid = { totals, lines: () => lines }
})()
