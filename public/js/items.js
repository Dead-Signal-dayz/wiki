// Item lookup: how an item is made, what it goes into, what it costs in raw parts, and what traders charge.
(async () => {
  const base = document.body.dataset.base || ''
  const $ = (s) => document.querySelector(s)
  const q = $('#lk-q'), sug = $('#lk-sug'), out = $('#lk-out')
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const R = await import(base + '/js/resolve.js')
  const [rows, imgs, market] = await Promise.all([
    fetch(base + '/recipes.json').then((r) => r.json()),
    fetch(base + '/items.json').then((r) => r.json()).catch(() => ({})),
    fetch(base + '/market.json').then((r) => r.json()).catch(() => []),
  ])
  const idx = R.index(rows)
  const price = new Map(market.map((m) => [m.c.toLowerCase(), m]))
  const KIND = { craft: 'Craft', combine: 'Combine', dish: 'Cooking', bench: 'Workbench', part: 'Build part' }
  const key = (s) => String(s).replace(/\s+x\d+$/, '').toLowerCase()
  const name = (s) => R.nice(idx.names.get(key(s)) || s)
  const money = (n) => '$' + Number(n).toLocaleString('en-US')
  let qty = 1, deep = true, current = ''

  const PH = '<span class="ico ph" aria-hidden="true"><svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/></svg></span>'
  const pic = (n, px = 28) => {
    const f = imgs[key(n)]
    if (!f) return px > 40 ? PH : ''
    return `<img class="ico${px > 40 ? '' : ' chipico'}" src="${base}/img/items/${f}${px > 40 ? '-s' : '-xs'}.webp" width="${px}" height="${px}" loading="lazy" decoding="async" alt="">`
  }
  const link = (n) => `<a class="il" href="#i=${encodeURIComponent(idx.names.get(key(n)) || n)}">${pic(n)}${esc(name(n))}</a>`

  function recCard(r) {
    const ins = r.i.map((x) => {
      const kept = x.q === 'kept'
      const alt = x.a.length > 1 ? `<span class="more"> or ${x.a.slice(1, 3).map((a) => esc(name(a))).join(', ')}${x.a.length > 3 ? ' +' + (x.a.length - 3) : ''}</span>` : ''
      return `<span class="rc-i">${link(x.a[0])}${x.q && !kept ? `<span class="q">${esc(x.q)}</span>` : ''}${kept ? '<span class="q kept">kept</span>' : ''}${alt}</span>`
    }).join('')
    const outs = (r.o.length ? r.o : [r.id]).map((o) => link(o)).join('')
    const tools = r.t.length ? `<span>Tool: ${r.t.slice(0, 3).map((t) => esc(name(t))).join(', ')}${r.t.length > 3 ? ' +' + (r.t.length - 3) : ''}</span>` : ''
    return `<li class="rc"><div class="rc-out"><span class="kind">${KIND[r.k]}</span>${outs}</div><div class="rc-in">${ins || '<span class="more">no ingredients listed</span>'}</div><div class="rc-meta"><span>${esc(r.g)}</span>${tools}${r.tm ? `<span>Time: ${esc(r.tm)}</span>` : ''}</div></li>`
  }

  function list(title, id, recs, limit = 8) {
    if (!recs.length) return ''
    const shown = recs.slice(0, limit), rest = recs.slice(limit)
    return `<section class="lk-sec"><h2>${title} <span class="n">${recs.length}</span></h2><ul class="rcs">${shown.map(recCard).join('')}</ul>${rest.length ? `<details class="lk-more"><summary>Show ${rest.length} more</summary><ul class="rcs">${rest.map(recCard).join('')}</ul></details>` : ''}</section>`
  }

  function costBlock(item) {
    const top = R.pick(idx, item)
    if (!top) return ''
    const c = R.cost(idx, item, qty, deep)
    const rawRows = R.sortedRaw(c.raw).map(([n, v]) => `<tr><td>${link(n)}</td><td class="num">${v}</td></tr>`).join('')
    const steps = c.steps.map((s) => `<li>${esc(name(s.item))}${s.times > 1 ? ' x' + s.times : ''} <small>(${esc(KIND[s.recipe.k])}${s.recipe.tm && /\d/.test(s.recipe.tm) ? ', ' + esc(s.recipe.tm) : ''})</small></li>`).join('')
    const tools = c.tools.size ? `<p class="lk-tools">Tools needed, not used up: ${[...c.tools].slice(0, 6).map((t) => esc(name(t))).join(', ')}${c.tools.size > 6 ? ' and more' : ''}.</p>` : ''
    const time = c.seconds ? `<p class="lk-time">Bench time, all steps: <b>${R.minutes(c.seconds)}</b>${c.unknownTime ? ' plus build steps that have no fixed time' : ''}.</p>` : ''
    return `<section class="lk-sec cost" id="cost">
      <h2>What it costs</h2>
      <div class="cost-ctl">
        <div class="stepper" role="group" aria-label="How many"><button type="button" data-d="-1" aria-label="One fewer">-</button><input id="lk-n" type="number" min="1" max="999" value="${qty}" inputmode="numeric" aria-label="Quantity"><button type="button" data-d="1" aria-label="One more">+</button></div>
        <div class="seg" role="group" aria-label="Breakdown"><button type="button" data-deep="1" aria-pressed="${deep}">Down to raw items</button><button type="button" data-deep="0" aria-pressed="${!deep}">One step only</button></div>
      </div>
      <div class="tbl-wrap"><table class="tbl" id="cost-tbl"><thead><tr><th>Item</th><th class="num">Count</th></tr></thead><tbody>${rawRows}</tbody></table></div>
      ${tools}${time}
      ${c.steps.length > 1 ? `<details class="lk-more"><summary>Steps in order, ${c.steps.length}</summary><ol class="lk-steps">${steps}</ol></details>` : ''}
      <p class="lk-fine">Items with no recipe of their own, or only a take-apart recipe, count as raw. Where an ingredient has alternatives, the first one is used.</p>
    </section>`
  }

  function show(item) {
    const k = key(item)
    if (!idx.names.has(k)) {
      out.innerHTML = `<p class="lk-empty">No recipe mentions "${esc(item)}". Try another spelling, or search the <a href="${base}/recipes/#q=${encodeURIComponent(item)}">recipe bench</a>.</p>`
      return
    }
    current = idx.names.get(k)
    const made = (idx.byOut.get(k) || []).filter((r) => r.k !== 'part')
    const parts = (idx.byOut.get(k) || []).filter((r) => r.k === 'part')
    const used = (idx.usedIn.get(k) || [])
    const toolFor = (idx.toolFor.get(k) || [])
    const p = price.get(k)
    const priceLine = p ? `<p class="lk-price"><span>Trader price</span> <b>${money(p.lo)}</b> to <b>${money(p.hi)}</b> <a href="${base}/prices/#q=${encodeURIComponent(R.nice(current))}">on the price table</a></p>` : ''
    out.innerHTML = `<div class="lk-head">${pic(current, 96)}<div><h2 class="lk-name">${esc(R.nice(current))}</h2><p class="lk-code"><code>${esc(current)}</code> <button type="button" class="copy" data-copy="${esc(current)}">copy</button> <button type="button" class="copy" data-copylink>copy link</button></p>${priceLine}<p class="lk-stats">${made.length ? made.length + (made.length === 1 ? ' way' : ' ways') + ' to make it' : 'Not crafted'}<span>${used.length} recipe${used.length === 1 ? '' : 's'} use it</span>${toolFor.length ? `<span>tool in ${toolFor.length}</span>` : ''}</p></div></div>` +
      costBlock(current) + list('Made by', 'made', made) + list('Goes into', 'used', used) + list('Used as a tool in', 'tool', toolFor, 5) + (parts.length ? list('Build step', 'part', parts, 4) : '')
    document.title = R.nice(current) + ' | Item lookup | Dead Signal Field Guide'
  }

  const score = (q, n) => {
    const t = (R.nice(n) + ' ' + n).toLowerCase()
    let s = 0
    for (const w of q) { const i = t.indexOf(w); if (i < 0) return 0; s += i === 0 ? 4 : t.includes(' ' + w) ? 2 : 1 }
    if (R.nice(n).toLowerCase() === q.join(' ')) s += 6
    return s
  }
  function suggest() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) { sug.innerHTML = ''; sug.hidden = true; return }
    const hits = [...idx.names.values()].map((n) => [n, score(words, n)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1] || R.nice(a[0]).length - R.nice(b[0]).length).slice(0, 10)
    sug.innerHTML = hits.length ? hits.map(([n]) => `<a href="#i=${encodeURIComponent(n)}">${pic(n)}<span>${esc(R.nice(n))}</span><code>${esc(n)}</code></a>`).join('') : '<p class="none">No item matches.</p>'
    sug.hidden = false
  }

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1))
    qty = Math.min(999, Math.max(1, parseInt(p.get('n'), 10) || 1))
    deep = p.get('raw') !== '0'
    return p.get('i') || ''
  }
  function writeHash() {
    const p = new URLSearchParams()
    p.set('i', current)
    if (qty > 1) p.set('n', qty)
    if (!deep) p.set('raw', '0')
    history.replaceState(null, '', '#' + p.toString())
  }
  function route() {
    const i = readHash()
    sug.hidden = true
    if (!i) { out.innerHTML = $('#lk-start').innerHTML; current = ''; return }
    show(i)
    q.value = ''
  }

  q.addEventListener('input', suggest)
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = sug.querySelector('a'); if (a) { location.hash = a.getAttribute('href').slice(1); q.blur() } } })
  sug.addEventListener('click', () => { sug.hidden = true })
  document.addEventListener('click', (e) => { if (!e.target.closest('.lk-search')) sug.hidden = true })
  addEventListener('hashchange', route)

  out.addEventListener('click', (e) => {
    const step = e.target.closest('.stepper button')
    const seg = e.target.closest('.seg button')
    const cp = e.target.closest('.copy')
    if (step) { qty = Math.min(999, Math.max(1, qty + Number(step.dataset.d))); show(current); writeHash(); $('#lk-n')?.focus() }
    if (seg) { deep = seg.dataset.deep === '1'; show(current); writeHash() }
    if (cp) {
      const text = cp.dataset.copy || location.href
      navigator.clipboard?.writeText(text)
      const old = cp.textContent; cp.textContent = 'copied'; setTimeout(() => (cp.textContent = old), 1200)
    }
  })
  out.addEventListener('change', (e) => {
    if (e.target.id === 'lk-n') { qty = Math.min(999, Math.max(1, parseInt(e.target.value, 10) || 1)); show(current); writeHash(); $('#lk-n')?.focus() }
  })
  document.documentElement.classList.add('ready')
  route()
  window.__items = { show: (i, n, d) => { qty = n || 1; deep = d !== false; show(i) } }
})()
