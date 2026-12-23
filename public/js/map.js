// Dead Signal map: dependency-free pan/zoom canvas. World units are metres, 0..15360, x east, z north.
;(function () {
  const $ = (s) => document.querySelector(s)
  const view = $('#map-view'), cv = $('#map-cv'), ctx = cv.getContext('2d')
  const card = $('#map-card'), coord = $('#map-coord'), scaleEl = $('#map-scale'), results = $('#map-results'), q = $('#map-q')
  const base = (document.body.dataset.base || '').replace(/\/$/, '')
  const SIZE = 15360
  const KIND = {
    vehicles: { label: 'Vehicle trader', glyph: 'car', d: 'Buy and sell cars and trucks here.', tip: 'Sell your loot at a trader hub first so you arrive with money. How prices work is on the Market page.', link: ['market', 'Market'] },
    boats: { label: 'Boat trader', glyph: 'boat', d: 'Boats are sold here.', tip: 'Boats are the way out to the water. Plan your fuel before you leave the shore.', link: ['market', 'Market'] },
    air: { label: 'Aircraft trader', glyph: 'plane', d: 'Aircraft are sold here.', tip: 'Aircraft are an expensive buy, so build up money from loot and quests first.', link: ['market', 'Market'] },
    heli: { label: 'Helicopter pickup', glyph: 'heli', d: 'A helicopter ride to the traders starts here.', tip: 'Stand on the pad and wait out the countdown. Moving off the pad stops the ride.' },
    portal: { label: 'Portal to the mainland', glyph: 'portal', d: 'The way back to the mainland from the ship.', tip: 'It is the quickest way off the ship when you are done at the traders.' },
    vault: { label: 'Vault door', glyph: 'vault', d: 'A locked vault door.', tip: 'Bring the matching key card. Cards drop from key crates, so read the Key cards page first.', link: ['keycards', 'Key cards and vaults'] },
    npc: { label: 'Quest giver', glyph: 'npc', d: 'Talk to them to see what they need.', tip: 'Quests reward gear and items. Keep anything with a BARTER label for hand-ins.', link: ['quests', 'Quests'] },
    board: { label: 'Quest board', glyph: 'board', d: 'The dispatch board lists the jobs on offer.', tip: 'Check it each time you pass, jobs change.', link: ['quests', 'Quests'] },
  }
  const GLYPH = {
    car: 'M3 15v-4l2-4h10l2 4h2v4h-2a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0zM6.5 11h9l-1-2h-7z',
    boat: 'M2 14h20l-3 5H5zM11 3v9H5zM13 5l6 7h-6z',
    plane: 'M12 2l2 7 8 4v2l-8-2v5l3 2v1l-5-1-5 1v-1l3-2v-5l-8 2v-2l8-4z',
    heli: 'M3 5h18v2H13v3h4a3 3 0 0 1 3 3v3h-9a3 3 0 0 1-3-3v-1H7l-2 2H3v-3l2-2h3a3 3 0 0 1 3-2V7H3z',
    portal: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
    vault: 'M6 10V8a6 6 0 0 1 12 0v2h2v11H4V10zm2 0h8V8a4 4 0 0 0-8 0z',
    npc: 'M4 4h16v12H9l-5 4zM8 8v2h8V8z',
    board: 'M4 3h16v18H4zM7 7v2h10V7zm0 4v2h10v-2zm0 4v2h6v-2z',
  }
  const paths = {}
  for (const k in GLYPH) paths[k] = new Path2D(GLYPH[k])
  const VC = { green: '#22c55e', blue: '#3b82f6', black: '#a1a1aa', red: '#ef4444', purple: '#a855f7' }
  const COL = { places: '#4ade80', quests: '#c084fc', vaults: '#fafafa' }

  let data, items = {}, tiles = {}, pts = [], zones = [], towns = [], on = {}, hot = null, openId = null
  let W = 0, H = 0, dpr = 1
  const v = { x: SIZE / 2, z: SIZE / 2, s: 0.04 } // centre in metres, pixels per metre
  const minS = () => Math.max(W, H) / SIZE * 0.6, maxS = 1.1

  const toScr = (x, z) => [(x - v.x) * v.s + W / 2, H / 2 - (z - v.z) * v.s]
  const toWorld = (px, py) => [(px - W / 2) / v.s + v.x, v.z - (py - H / 2) / v.s]

  function size() {
    const r = view.getBoundingClientRect()
    W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(2, window.devicePixelRatio || 1)
    cv.width = W * dpr; cv.height = H * dpr
    cv.style.width = W + 'px'; cv.style.height = H + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    v.s = Math.min(maxS, Math.max(minS(), v.s)); draw()
  }

  // satellite pyramid: z has 2^z x 2^z tiles of 512 px (z0 = whole chart in one tile, z5 = about 1 m per pixel)
  const TOP = 5
  function tile(z, tx, ty) {
    const k = z + '/' + tx + '_' + ty
    if (tiles[k]) return tiles[k]
    const im = new Image(); im.decoding = 'async'
    im.onload = () => { im.ok = 1; sched() }
    im.src = base + '/img/map/z' + z + '/' + tx + '_' + ty + '.webp'
    return (tiles[k] = im)
  }
  function drawLevel(z, x0, y0, px) {
    const n = 2 ** z, ts = px / n
    const i0 = Math.max(0, Math.floor(-x0 / ts)), i1 = Math.min(n - 1, Math.floor((W - x0) / ts))
    const j0 = Math.max(0, Math.floor(-y0 / ts)), j1 = Math.min(n - 1, Math.floor((H - y0) / ts))
    for (let ty = j0; ty <= j1; ty++) for (let tx = i0; tx <= i1; tx++) {
      const t = tile(z, tx, ty)
      if (t.ok) ctx.drawImage(t, x0 + tx * ts - 0.4, y0 + ty * ts - 0.4, ts + 0.8, ts + 0.8)
    }
  }
  function drawTiles() {
    const need = SIZE * v.s * dpr
    let z = 0
    while (z < TOP && 512 * 2 ** z < need) z++
    const [x0, y0] = toScr(0, SIZE), px = SIZE * v.s
    const levels = [...new Set([0, z >= 4 ? 2 : -1, z >= 3 ? z - 1 : -1, z])].filter((l) => l >= 0)
    for (const l of levels) drawLevel(l, x0, y0, px)
  }

  function drawGrid() {
    const step = v.s * 1000 > 70 ? 1000 : v.s * 5000 > 70 ? 5000 : 10000
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(250,250,250,0.06)'; ctx.fillStyle = 'rgba(161,161,170,0.8)'
    ctx.font = '11px "IBM Plex Mono", monospace'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'
    ctx.beginPath()
    for (let g = 0; g <= SIZE; g += step) {
      const [sx] = toScr(g, 0), [, sy] = toScr(0, g)
      if (sx >= 0 && sx <= W) { ctx.moveTo(Math.round(sx) + 0.5, 0); ctx.lineTo(Math.round(sx) + 0.5, H) }
      if (sy >= 0 && sy <= H) { ctx.moveTo(0, Math.round(sy) + 0.5); ctx.lineTo(W, Math.round(sy) + 0.5) }
    }
    ctx.stroke()
    for (let g = step; g < SIZE; g += step) {
      const [sx] = toScr(g, 0), [, sy] = toScr(0, g)
      if (sx > 24 && sx < W - 20) ctx.fillText(g / 1000 + 'k', sx + 3, 4)
      if (sy > 20 && sy < H - 14) ctx.fillText(g / 1000 + 'k', 4, sy + 3)
    }
    const [ex, ey] = toScr(0, SIZE), [fx, fy] = toScr(SIZE, 0)
    ctx.strokeStyle = 'rgba(74,222,128,0.35)'; ctx.strokeRect(ex + 0.5, ey + 0.5, fx - ex, fy - ey)
  }

  function drawZones() {
    if (!on.safe) return
    for (const z of zones) {
      if (z.poly) {
        ctx.beginPath()
        z.poly.forEach(([px, pz], i) => { const [qx, qy] = toScr(px, pz); if (i) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy) })
        ctx.closePath(); ctx.fillStyle = 'rgba(74,222,128,0.10)'; ctx.fill()
        ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(74,222,128,0.85)'; ctx.stroke(); ctx.setLineDash([])
        const [lx, ly] = toScr(z.x, z.z)
        ctx.font = '600 12.5px "Atkinson Hyperlegible", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9,9,11,0.85)'; ctx.strokeText(z.n, lx, ly)
        ctx.fillStyle = '#86efac'; ctx.fillText(z.n, lx, ly)
        continue
      }
      const [sx, sy] = toScr(z.x, z.z), r = z.r * v.s
      if (sx + r < 0 || sy + r < 0 || sx - r > W || sy - r > H) continue
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(74,222,128,0.10)'; ctx.fill()
      ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(74,222,128,0.85)'; ctx.stroke(); ctx.setLineDash([])
    }
  }

  function drawTowns() {
    if (!on.towns) return
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const sh = (t) => (t === 'Capital' ? 0 : t === 'City' ? 1 : t === 'Village' ? 2 : 3)
    const minS_ = [0, 0.018, 0.05, 0.12]
    const placed = []
    for (const t of towns) {
      const lvl = sh(t.t)
      if (v.s < minS_[lvl]) continue
      const [sx, sy] = toScr(t.x, t.z)
      if (sx < -40 || sy < -20 || sx > W + 40 || sy > H + 20) continue
      const fs = lvl === 0 ? 14 : lvl === 1 ? 12.5 : 11.5
      ctx.font = `${lvl < 2 ? 600 : 400} ${fs}px "Atkinson Hyperlegible", sans-serif`
      const w = ctx.measureText(t.n).width + 6
      const box = [sx - w / 2, sy - 9, sx + w / 2, sy + 9]
      if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue
      placed.push(box)
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9,9,11,0.85)'; ctx.strokeText(t.n, sx, sy)
      ctx.fillStyle = lvl < 2 ? '#e4e4e7' : '#a1a1aa'; ctx.fillText(t.n, sx, sy)
    }
  }

  // markers; neighbours closer than 15px merge into one counted pin
  let drawn = []
  function drawMarkers() {
    drawn = []
    const vis = pts.filter((p) => on[p.l])
    const used = new Set()
    for (const p of vis) {
      if (used.has(p.id)) continue
      const [sx, sy] = toScr(p.x, p.z)
      if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue
      const group = [p]; used.add(p.id)
      for (const o of vis) {
        if (used.has(o.id)) continue
        const [ox, oy] = toScr(o.x, o.z)
        if (Math.hypot(ox - sx, oy - sy) < 17) { group.push(o); used.add(o.id) }
      }
      drawn.push({ sx, sy, group })
    }
    for (const g of drawn) {
      const p = g.group[0], isHot = g.group.some((x) => x.id === hot || x.id === openId)
      const R = isHot ? 13 : 11
      const col = p.k === 'vault' ? VC[p.card] || '#fafafa' : COL[p.l]
      ctx.beginPath(); ctx.arc(g.sx, g.sy, R, 0, Math.PI * 2)
      ctx.fillStyle = '#09090b'; ctx.fill()
      ctx.lineWidth = isHot ? 3 : 2; ctx.strokeStyle = col; ctx.stroke()
      if (g.group.length > 1) {
        ctx.fillStyle = col; ctx.font = '700 12px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText(String(g.group.length), g.sx, g.sy + 0.5)
      } else {
        ctx.save(); ctx.translate(g.sx - 7, g.sy - 7); ctx.scale(14 / 24, 14 / 24); ctx.fillStyle = col; ctx.fill(paths[KIND[p.k].glyph]); ctx.restore()
      }
    }
    // labels for single pins when zoomed in enough
    if (v.s > 0.05) {
      ctx.font = '600 12px "Atkinson Hyperlegible", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      for (const g of drawn) {
        if (g.group.length > 1) continue
        const p = g.group[0]
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9,9,11,0.9)'; ctx.strokeText(p.n, g.sx + 17, g.sy)
        ctx.fillStyle = '#fafafa'; ctx.fillText(p.n, g.sx + 17, g.sy)
      }
    }
  }

  function drawScale() {
    const want = 110 / v.s
    const steps = [100, 250, 500, 1000, 2000, 5000]
    let m = steps.find((s) => s >= want * 0.6) || 5000
    const w = m * v.s
    scaleEl.innerHTML = `<i style="width:${w}px"></i><span>${m >= 1000 ? m / 1000 + ' km' : m + ' m'}</span>`
  }

  let raf = 0
  function sched() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw() }) }
  function draw() {
    if (!W) return
    ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, W, H)
    drawTiles(); drawGrid(); drawZones(); drawTowns(); drawMarkers(); drawScale()
    placeCard()
  }

  function clamp() {
    v.s = Math.min(maxS, Math.max(minS(), v.s))
    const hw = W / 2 / v.s, hh = H / 2 / v.s
    v.x = Math.min(SIZE + hw * 0.2, Math.max(-hw * 0.2, v.x)); v.z = Math.min(SIZE + hh * 0.2, Math.max(-hh * 0.2, v.z))
  }
  function zoomAt(px, py, f) {
    const [wx, wz] = toWorld(px, py)
    v.s = Math.min(maxS, Math.max(minS(), v.s * f))
    v.x = wx - (px - W / 2) / v.s; v.z = wz + (py - H / 2) / v.s
    clamp(); sched()
  }
  function flyTo(x, z, s) { v.x = x; v.z = z; if (s) v.s = s; clamp(); sched() }

  // pointers: one drags, two pinch
  const ptr = new Map()
  let moved = 0, start = null, pinch = 0
  view.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.map-ui, #map-card')) return
    view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; start = [e.clientX, e.clientY]
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]) }
  })
  view.addEventListener('pointermove', (e) => {
    const r = view.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
    const [wx, wz] = toWorld(px, py)
    coord.textContent = `x ${Math.round(wx)}  z ${Math.round(wz)}`
    if (!ptr.has(e.pointerId)) { hover(px, py); return }
    const prev = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY])
    if (ptr.size === 2) {
      const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (pinch) zoomAt((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, d / pinch)
      pinch = d; moved = 99
    } else {
      const dx = e.clientX - prev[0], dy = e.clientY - prev[1]
      moved += Math.abs(dx) + Math.abs(dy)
      v.x -= dx / v.s; v.z += dy / v.s; clamp(); sched()
    }
  })
  const up = (e) => {
    if (ptr.has(e.pointerId) && ptr.size === 1 && moved < 6 && start) {
      const r = view.getBoundingClientRect(); pick(e.clientX - r.left, e.clientY - r.top)
    }
    ptr.delete(e.pointerId); pinch = 0
  }
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', (e) => { ptr.delete(e.pointerId); pinch = 0 })
  view.addEventListener('wheel', (e) => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0016)) }, { passive: false })
  view.addEventListener('dblclick', (e) => { if (e.target.closest('.map-ui, #map-card')) return; const r = view.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, 1.8) })
  $('#map-in').onclick = () => zoomAt(W / 2, H / 2, 1.6)
  $('#map-out').onclick = () => zoomAt(W / 2, H / 2, 1 / 1.6)
  $('#map-home').onclick = () => { closeCard(); fit() }

  function hit(px, py) {
    let best = null, bd = 20
    for (const g of drawn) { const d = Math.hypot(g.sx - px, g.sy - py); if (d < bd) { bd = d; best = g } }
    return best
  }
  function hover(px, py) { const g = hit(px, py); view.style.cursor = g ? 'pointer' : ''; const id = g ? g.group[0].id : null; if (id !== hot) { hot = id; sched() } }
  function pick(px, py) {
    const g = hit(px, py)
    if (!g) { closeCard(); return }
    if (g.group.length > 1) { const [wx, wz] = toWorld(g.sx, g.sy); flyTo(wx, wz, Math.max(v.s * 2.6, 0.2)); closeCard(); return }
    openCard(g.group[0])
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]) }
  function openCard(p) {
    openId = p.id
    const K = KIND[p.k]
    let name = p.n, kindLabel = K.label, d = K.d, tip = K.tip, img = ''
    if (p.k === 'vault') {
      const c = p.card[0].toUpperCase() + p.card.slice(1)
      d = `${c} vault door. It opens with a ${p.card} key card.`
      const f = items['mrnewb_rfidcard_' + p.card]
      if (f) img = `<img class="mc-img" src="${base}/img/items/${f}-s.webp" width="64" height="64" alt="${c} key card">`
    }
    if (p.k === 'npc' && p.job) kindLabel = 'Quest giver, ' + p.job.toLowerCase()
    if (p.k === 'npc' && p.job) name = p.n
    const link = K.link ? `<a href="${base}/${K.link[0]}/">${esc(K.link[1])}</a>` : ''
    card.innerHTML = `<button class="mc-x" type="button" aria-label="Close">&times;</button>${img}<div class="mc-t"><b>${esc(name)}</b><span>${esc(kindLabel)}</span></div><p>${esc(d)}</p><p class="mc-tip">${esc(tip)}</p><p class="mc-f"><code>x ${p.x}  z ${p.z}</code>${link}</p>`
    card.hidden = false
    card.querySelector('.mc-x').onclick = closeCard
    sched()
  }
  function closeCard() { openId = null; card.hidden = true; sched() }
  function placeCard() {
    if (card.hidden || !openId) return
    const p = pts.find((x) => x.id === openId); if (!p) return
    const [sx, sy] = toScr(p.x, p.z)
    if (W < 640) { card.style.left = '0.6rem'; card.style.right = '0.6rem'; card.style.top = ''; card.style.bottom = '0.6rem'; card.style.width = 'auto'; return }
    const cw = 300, ch = card.offsetHeight || 190
    let x = sx + 20, y = sy - 20
    if (x + cw > W - 8) x = sx - cw - 20
    y = Math.min(H - ch - 8, Math.max(8, y))
    card.style.left = Math.max(8, x) + 'px'; card.style.top = y + 'px'; card.style.right = ''; card.style.bottom = ''; card.style.width = cw + 'px'
  }

  function fit() { v.x = SIZE / 2; v.z = SIZE / 2; v.s = (W < H ? H : Math.min(W, H) * 1.02) / SIZE * (W < H ? 0.96 : 1); clamp(); sched() }

  // layer toggles and legend
  function buildLayers() {
    $('#map-layers').innerHTML = data.layers.map((l) => {
      const n = l.id === 'safe' ? zones.length : l.id === 'towns' ? towns.length : pts.filter((p) => p.l === l.id).length
      const sw = l.id === 'safe' ? '<i class="sw ring"></i>' : l.id === 'towns' ? '<i class="sw txt">Aa</i>' : `<i class="sw" style="--c:${COL[l.id] || '#fafafa'}"></i>`
      const sub = l.id === 'vaults' ? `<span class="sw-row">${Object.keys(VC).map((c) => `<i class="dot" style="background:${VC[c]}" title="${c}"></i>`).join('')}</span>` : ''
      return `<label class="ml"><input type="checkbox" data-l="${l.id}" ${l.on ? 'checked' : ''}>${sw}<span class="ml-n"><b>${esc(l.name)}</b><small>${esc(l.note)}</small>${sub}</span><span class="ml-c">${n}</span></label>`
    }).join('')
    document.querySelectorAll('#map-layers input').forEach((i) => {
      on[i.dataset.l] = i.checked
      i.addEventListener('change', () => { on[i.dataset.l] = i.checked; if (!i.checked && openId && pts.find((p) => p.id === openId).l === i.dataset.l) closeCard(); renderResults(); sched() })
    })
  }

  function renderResults() {
    const t = q.value.trim().toLowerCase()
    if (!t) { results.hidden = true; results.innerHTML = ''; return }
    const hits = []
    for (const p of pts) if (on[p.l] && (p.n.toLowerCase().includes(t) || (p.job || '').toLowerCase().includes(t) || KIND[p.k].label.toLowerCase().includes(t) || (p.card || '') === t)) hits.push({ n: p.n, sub: KIND[p.k].label, x: p.x, z: p.z, id: p.id })
    if (on.towns) for (const tn of towns) if (tn.n.toLowerCase().includes(t)) hits.push({ n: tn.n, sub: 'Town', x: tn.x, z: tn.z })
    results.hidden = false
    results.innerHTML = hits.length ? hits.slice(0, 12).map((h, i) => `<li><button type="button" data-i="${i}"><b>${esc(h.n)}</b><span>${esc(h.sub)}</span></button></li>`).join('') : '<li class="none">Nothing matches. Check that its layer is switched on.</li>'
    results.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      const h = hits[+b.dataset.i]; flyTo(h.x, h.z, Math.max(v.s, 0.22)); const p = h.id && pts.find((x) => x.id === h.id)
      if (p) openCard(p); else closeCard()
      if (W < 900) view.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }))
  }
  q.addEventListener('input', renderResults)

  Promise.all([fetch(base + '/map.json').then((r) => r.json()), fetch(base + '/items.json').then((r) => r.json()).catch(() => ({}))]).then(([d, it]) => {
    data = d; items = it; pts = d.points; zones = d.zones; towns = d.towns
    window.__map = { pts, zones, towns, SIZE, view: v, toScr, on }
    buildLayers(); size(); fit()
    view.classList.add('ready')
  }).catch(() => { coord.textContent = 'Could not load the map data.' })
  new ResizeObserver(size).observe(view)
})()
