(() => {
  const base = document.body.dataset.base || ''
  const $ = (s) => document.querySelector(s)
  const q = $('#q'), modSel = $('#cat'), toolSel = $('#tool'), slotsEl = $('#slots'), listEl = $('#rlist'), countEl = $('#count'), moreBtn = $('#more'), resetBtn = $('#reset')
  const KIND_LABEL = { craft: 'Craft', combine: 'Combine', dish: 'Cooking', bench: 'Workbench', part: 'Build part' }
  const PAGE = 40
  let rows = [], shown = PAGE, slots = [], imgs = {}
  const kinds = new Set(['craft', 'combine', 'dish', 'bench', 'part'])

  const OVERRIDE = { MrNewb_RaidCharge: 'Raid charge', MrNewb_RaidChargeHeavy: 'Heavy raid charge', MrNewb_UnwiredCharge: 'Unwired charge', MrNewb_C4Stick: 'C4 stick', MrNewb_C4Sticks: 'C4 bundle' }
  const nice = (t) => {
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
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

  function hay(r) {
    return (r.o.map((o) => o + ' ' + nice(o)).join(' ') + ' ' + r.n + ' ' + r.id + ' ' + r.i.map((x) => x.a.map((a) => a + ' ' + nice(a)).join(' ')).join(' ') + ' ' + r.t.map((t) => t + ' ' + nice(t)).join(' ') + ' ' + r.g + ' ' + (r.c || '')).toLowerCase()
  }

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1))
    if (p.has('q')) q.value = p.get('q')
    if (p.has('cat')) modSel.value = p.get('cat')
    if (p.has('tool')) toolSel.value = p.get('tool')
    if (p.has('k')) { const ks = p.get('k').split(','); kinds.clear(); ks.forEach((k) => kinds.add(k)) }
    if (p.has('with')) slots = p.get('with').split(',').filter(Boolean)
  }
  function writeHash() {
    const p = new URLSearchParams()
    if (q.value.trim()) p.set('q', q.value.trim())
    if (modSel.value) p.set('cat', modSel.value)
    if (toolSel.value) p.set('tool', toolSel.value)
    if (kinds.size !== 5) p.set('k', [...kinds].join(','))
    if (slots.length) p.set('with', slots.join(','))
    history.replaceState(null, '', p.toString() ? '#' + p.toString() : location.pathname + location.search)
  }

  function matches(r) {
    if (!kinds.has(r.k)) return false
    if (modSel.value && r.g !== modSel.value) return false
    if (toolSel.value && !r.t.some((t) => t === toolSel.value)) return false
    for (const s of slots) if (!r._in.has(s.toLowerCase())) return false
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
    for (const w of words) if (!r._h.includes(w)) return false
    return true
  }

  const PH = '<span class="ico ph" aria-hidden="true"><svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/></svg></span>'
  function icon(name, cls, small) {
    const f = imgs[String(name).replace(/\s+x\d+$/, '').toLowerCase()]
    if (!f) return cls ? '' : PH
    const px = small ? 28 : 72
    return `<img class="ico ${cls || ''}" src="${base}/img/items/${f}${small ? '-xs' : '-s'}.webp" width="${px}" height="${px}" loading="lazy" decoding="async" alt="${esc(nice(name))}" data-big="${f}" data-name="${esc(nice(name))}">`
  }
  function bigPic(name) {
    const html = icon(name)
    if (!html.startsWith('<img')) return html
    return `<button type="button" class="pic" data-big="${esc(imgs[String(name).toLowerCase()])}" data-name="${esc(nice(name))}" aria-haspopup="dialog" aria-label="Enlarge picture of ${esc(nice(name))}">${html}</button>`
  }
  function chip(x) {
    const first = x.a[0]
    const extra = x.a.length > 1 ? `<span class="more"> or ${x.a.slice(1, 3).map((a) => esc(nice(a))).join(', ')}${x.a.length > 3 ? ' +' + (x.a.length - 3) : ''}</span>` : ''
    const qty = x.q ? `<span class="q">${esc(x.q)}</span>` : ''
    return `<button type="button" class="ing${x.q === 'kept' ? ' kept' : ''}" data-i="${esc(first)}" title="Put ${esc(nice(first))} on the bench">${icon(first, 'chipico', true)}${esc(nice(first))}${qty}</button>${extra}${x.more ? `<span class="more">${esc(x.more)} more</span>` : ''}`
  }

  function rowHtml(r) {
    const tier = r.n && /^\(T[\d-]+\)/.test(r.n) ? r.n : ''
    const main = r.o.length ? r.o : [r.id]
    const out = main.map((o) => `<span class="tn"><a class="tn-link" href="${base}/items/#i=${encodeURIComponent(o.replace(/\s+x\d+$/, ''))}" title="Cost, uses and price">${esc(tier && main.length === 1 ? tier : nice(o))}</a></span><span class="code"><code>${esc(o.replace(/\s+x\d+$/, ''))}</code><button type="button" class="copy" data-copy="${esc(o.replace(/\s+x\d+$/, ''))}" aria-label="Copy item name ${esc(nice(o))}">copy</button></span>`).join('')
    const label = r.k === 'combine' ? 'Combine: ' + (r.c || 'other') : KIND_LABEL[r.k]
    const dn = ''
    const tools = r.t.length ? `<span class="tool">Tool: ${r.t.slice(0, 3).map((t) => esc(nice(t))).join(', ')}${r.t.length > 3 ? ' +' + (r.t.length - 3) : ''}</span>` : ''
    return `<li class="rrow"><div class="r-pic">${bigPic(main[0].replace(/\s+x\d+$/, ''))}</div><div class="r-out"><span class="kind">${label}</span>${out}${dn}</div><div class="r-in">${r.i.map(chip).join('') || '<span class="more">no ingredients listed</span>'}</div><div class="r-meta"><span>${esc(r.g)}</span>${tools}${r.tm ? `<span class="tl">Time: ${esc(r.tm)}</span>` : ''}</div></li>`
  }

  function render() {
    const hits = rows.filter(matches)
    const slice = hits.slice(0, shown)
    listEl.innerHTML = slice.length ? slice.map(rowHtml).join('') : ''
    if (!slice.length) listEl.innerHTML = '<li class="empty">Nothing on this frequency. Loosen a filter or clear the bench.</li>'
    countEl.innerHTML = `<b>${hits.length}</b> of ${rows.length} recipes`
    moreBtn.hidden = hits.length <= shown
    moreBtn.textContent = 'Show more (' + Math.max(0, hits.length - shown) + ' left)'
    slotsEl.innerHTML = slots.map((s) => `<button type="button" data-s="${esc(s)}">${esc(nice(s))}</button>`).join('')
    document.querySelectorAll('.kinds input').forEach((i) => (i.checked = kinds.has(i.value)))
    writeHash()
  }

  function counts() {
    const c = {}
    rows.forEach((r) => (c[r.k] = (c[r.k] || 0) + 1))
    document.querySelectorAll('.kinds label').forEach((l) => { l.querySelector('span').textContent = c[l.querySelector('input').value] || 0 })
  }

  Promise.all([fetch(base + '/recipes.json').then((r) => r.json()), fetch(base + '/items.json').then((r) => r.json()).catch(() => ({}))]).then(([data, items]) => {
    imgs = items
    rows = data
    rows.forEach((r) => { r._h = hay(r); r._in = new Set(r.i.flatMap((x) => x.a.map((n) => n.toLowerCase()))) })
    const mods = [...new Set(rows.map((r) => r.g))].sort()
    modSel.innerHTML = '<option value="">All categories</option>' + mods.map((m) => `<option>${esc(m)}</option>`).join('')
    const tc = {}
    rows.forEach((r) => r.t.forEach((t) => (tc[t] = (tc[t] || 0) + 1)))
    const tools = Object.entries(tc).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([t]) => t).sort((a, b) => nice(a).localeCompare(nice(b)))
    toolSel.innerHTML = '<option value="">Any tool</option>' + tools.map((t) => `<option value="${esc(t)}">${esc(nice(t))}</option>`).join('')
    readHash(); counts(); render()
    document.documentElement.classList.add('ready')
  }).catch(() => { countEl.textContent = 'Could not load the recipe data.' })

  q.addEventListener('input', () => { shown = PAGE; render() })
  modSel.addEventListener('change', () => { shown = PAGE; render() })
  toolSel.addEventListener('change', () => { shown = PAGE; render() })
  document.querySelectorAll('.kinds input').forEach((i) => i.addEventListener('change', () => { i.checked ? kinds.add(i.value) : kinds.delete(i.value); shown = PAGE; render() }))
  moreBtn.addEventListener('click', () => { shown += PAGE * 2; render() })
  resetBtn.addEventListener('click', () => { q.value = ''; modSel.value = ''; toolSel.value = ''; slots = []; ['craft', 'combine', 'dish', 'bench', 'part'].forEach((k) => kinds.add(k)); shown = PAGE; render() })
  const dlg = document.getElementById('imgdlg')
  dlg?.addEventListener('click', (e) => { if (e.target === dlg) dlg.close() })
  listEl.addEventListener('click', (e) => {
    const pic = e.target.closest('.pic')
    if (pic && dlg) { dlg.querySelector('img').src = base + '/img/items/' + pic.dataset.big + '.webp'; dlg.querySelector('img').alt = pic.dataset.name; dlg.querySelector('p').textContent = pic.dataset.name; dlg.showModal(); return }
    const cp = e.target.closest('.copy')
    if (cp) { navigator.clipboard?.writeText(cp.dataset.copy); cp.textContent = 'copied'; setTimeout(() => (cp.textContent = 'copy'), 1200); return }
    const b = e.target.closest('.ing')
    if (!b) return
    const n = b.dataset.i
    if (!slots.includes(n)) slots.push(n)
    shown = PAGE; render()
    document.getElementById('slots').scrollIntoView({ block: 'nearest' })
  })
  slotsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    slots = slots.filter((s) => s !== b.dataset.s)
    render()
  })
  addEventListener('hashchange', () => { readHash(); render() })
})()
