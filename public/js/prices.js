// Trader price table with search, category filter and sort. Prices are the low and high ends the market moves between.
(async () => {
  const base = document.body.dataset.base || ''
  const $ = (s) => document.querySelector(s)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const q = $('#pr-q'), cat = $('#pr-cat'), body = $('#pr-body'), count = $('#pr-count'), more = $('#pr-more')
  const R = await import(base + '/js/resolve.js')
  const [items, imgs, rows] = await Promise.all([
    fetch(base + '/market.json').then((r) => r.json()),
    fetch(base + '/items.json').then((r) => r.json()).catch(() => ({})),
    fetch(base + '/recipes.json').then((r) => r.json()),
  ])
  const idx = R.index(rows)
  const PAGE = 50
  let shown = PAGE, sort = 'name'
  const money = (n) => '$' + Number(n).toLocaleString('en-US')
  const label = (g) => g.replace(/^(FOG|MVS|RaG|SNAFU)_/i, '$1 ').replace(/_/g, ' ')
  items.forEach((m) => { m.name = R.nice(idx.names.get(m.c.toLowerCase()) || m.c); m.cl = idx.names.get(m.c.toLowerCase()) || m.c; m.h = (m.name + ' ' + m.c + ' ' + label(m.g)).toLowerCase() })
  const cats = [...new Set(items.map((m) => m.g))].sort((a, b) => label(a).localeCompare(label(b)))
  cat.innerHTML = '<option value="">All categories</option>' + cats.map((g) => `<option value="${esc(g)}">${esc(label(g))}</option>`).join('')

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1))
    q.value = p.get('q') || ''
    cat.value = cats.includes(p.get('cat')) ? p.get('cat') : ''
    sort = ['name', 'low', 'high'].includes(p.get('sort')) ? p.get('sort') : 'name'
  }
  function writeHash() {
    const p = new URLSearchParams()
    if (q.value.trim()) p.set('q', q.value.trim())
    if (cat.value) p.set('cat', cat.value)
    if (sort !== 'name') p.set('sort', sort)
    history.replaceState(null, '', p.toString() ? '#' + p.toString() : location.pathname)
  }

  function hits() {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
    const out = items.filter((m) => (!cat.value || m.g === cat.value) && words.every((w) => m.h.includes(w)))
    if (sort === 'low') out.sort((a, b) => a.hi - b.hi || a.name.localeCompare(b.name))
    else if (sort === 'high') out.sort((a, b) => b.hi - a.hi || a.name.localeCompare(b.name))
    else out.sort((a, b) => a.name.localeCompare(b.name))
    return out
  }

  function pic(c) {
    const f = imgs[c.toLowerCase()]
    return f ? `<img class="ico chipico" src="${base}/img/items/${f}-xs.webp" width="28" height="28" loading="lazy" decoding="async" alt="">` : ''
  }
  function render() {
    const all = hits()
    body.innerHTML = all.slice(0, shown).map((m) => {
      const known = idx.names.has(m.c.toLowerCase())
      const nm = known ? `<a href="${base}/items/#i=${encodeURIComponent(m.cl)}">${esc(m.name)}</a>` : esc(m.name)
      return `<tr><td class="pr-n">${pic(m.c)}<span>${nm}<small>${esc(label(m.g))}</small></span></td><td class="num">${money(m.lo)}</td><td class="num">${money(m.hi)}</td></tr>`
    }).join('') || '<tr><td colspan="3" class="empty">Nothing matches. Loosen the search or pick All categories.</td></tr>'
    count.innerHTML = `<b>${all.length}</b> of ${items.length} items`
    more.hidden = all.length <= shown
    more.textContent = 'Show more (' + Math.max(0, all.length - shown) + ' left)'
    document.querySelectorAll('.seg button[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === sort)))
    writeHash()
  }
  q.addEventListener('input', () => { shown = PAGE; render() })
  cat.addEventListener('change', () => { shown = PAGE; render() })
  more.addEventListener('click', () => { shown += PAGE * 2; render() })
  document.querySelectorAll('.seg button[data-sort]').forEach((b) => b.addEventListener('click', () => { sort = b.dataset.sort; shown = PAGE; render() }))
  $('#pr-reset').addEventListener('click', () => { q.value = ''; cat.value = ''; sort = 'name'; shown = PAGE; render() })
  addEventListener('hashchange', () => { readHash(); render() })
  readHash(); render()
  document.documentElement.classList.add('ready')
  window.__prices = { items }
})()
