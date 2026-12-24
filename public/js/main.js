(() => {
  const root = document.documentElement
  root.classList.add('js')
  const base = document.body.dataset.base || ''
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  // ----- dial nav: needle follows hover/focus, rests on the current station -----
  const wrap = document.querySelector('.dial-wrap')
  if (wrap) {
    const needle = wrap.querySelector('.needle')
    const readout = document.querySelector('.readout')
    const links = [...wrap.querySelectorAll('a')]
    const home = wrap.querySelector('a.on') || null
    const place = (a) => {
      if (!a) { needle.style.opacity = '0'; return }
      const w = wrap.getBoundingClientRect()
      const r = a.getBoundingClientRect()
      needle.style.opacity = '1'
      needle.style.setProperty('--nx', Math.round(r.left - w.left + r.width / 2 - 1) + 'px')
      if (readout) readout.innerHTML = a.dataset.fq + ' <span>MHz</span>'
    }
    links.forEach((a) => {
      a.addEventListener('mouseenter', () => place(a))
      a.addEventListener('focus', () => place(a))
    })
    wrap.addEventListener('mouseleave', () => place(home))
    wrap.addEventListener('focusout', () => place(home))
    addEventListener('resize', () => place(home))
    const strip = wrap.parentElement
    const fades = () => {
      strip.classList.toggle('fade-l', strip.scrollLeft > 4)
      strip.classList.toggle('fade-r', strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 4)
    }
    strip.addEventListener('scroll', fades, { passive: true })
    addEventListener('resize', fades)
    if (home) strip.scrollTo({ left: Math.max(0, home.offsetLeft - (strip.clientWidth - home.offsetWidth) / 2) })
    fades()
    needle.style.transition = 'none'
    place(home)
    requestAnimationFrame(() => (needle.style.transition = ''))
  }

  // ----- edge ruler: needle shows scroll position -----
  const ruler = document.querySelector('.ruler i')
  if (ruler) {
    const upd = () => {
      const h = document.documentElement.scrollHeight - innerHeight
      const p = h > 0 ? scrollY / h : 0
      ruler.style.setProperty('--sy', Math.round(p * (ruler.parentElement.clientHeight - 2)) + 'px')
    }
    addEventListener('scroll', upd, { passive: true })
    addEventListener('resize', upd)
    upd()
  }

  // ----- on-this-page highlight -----
  const toc = [...document.querySelectorAll('.toc a')]
  if (toc.length && 'IntersectionObserver' in window) {
    const map = new Map(toc.map((a) => [a.getAttribute('href').slice(1), a]))
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { toc.forEach((a) => a.classList.remove('on')); map.get(e.target.id)?.classList.add('on') } })
    }, { rootMargin: '-15% 0px -75% 0px' })
    map.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el) })
  }

  // ----- site search -----
  const input = document.querySelector('.search input')
  const box = document.querySelector('.search-res')
  if (input && box) {
    let docs = null
    const load = () => docs || (docs = fetch(base + '/search.json').then((r) => r.json()).catch(() => []))
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
    const run = async () => {
      const q = input.value.trim().toLowerCase()
      if (q.length < 2) { close(); return }
      const list = await load()
      const alias = { vault: 'keycard', vaults: 'keycard', 'key card': 'keycard', 'key cards': 'keycard', keycards: 'keycard', store: 'market', shop: 'market', prices: 'market', koth: 'hill', respawn: 'death', gear: 'items' }
      const words = (alias[q] || q).split(/\s+/)
      const near = (a, b) => {
        const n = a.length <= 3 ? 0 : a.length <= 6 ? 1 : 2
        if (!n || Math.abs(a.length - b.length) > n) return false
        let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
        for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur }
        return prev[b.length] <= n
      }
      const hits = list.map((d) => {
        let s = 0
        const tl = d.t.toLowerCase(), hl = d.h.toLowerCase()
        for (const w of words) {
          if (tl.includes(w)) s += 8
          if (hl.includes(w)) s += 4
          if (d.x.includes(w)) s += 1
          else if (!tl.includes(w) && !hl.includes(w)) {
            const toks = (tl + ' ' + hl).split(/[^a-z0-9]+/)
            if (toks.some((t) => near(w, t))) s += 3
            else return { d, s: 0 }
          }
        }
        return { d, s }
      }).filter((h) => h.s > 0).sort((a, b) => b.s - a.s).slice(0, 7)
      box.innerHTML = (hits.length ? '' : '<p class="none">No guide page matches.</p>') + hits.map(({ d }) => `<a href="${d.u}"><b>${esc(d.t)}</b><small>${esc(d.d)}</small></a>`).join('') +
        `<a href="${base}/recipes/#q=${encodeURIComponent(input.value.trim())}"><b>Search recipes for "${esc(input.value.trim())}"</b><small>Item names, ingredients and tools</small></a>`
      box.hidden = false
      input.setAttribute('aria-expanded', 'true')
    }
    const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false') }
    input.addEventListener('input', run)
    input.addEventListener('focus', run)
    document.addEventListener('click', (e) => { if (!e.target.closest('.search')) close() })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { close(); input.blur() }
      if (e.key === 'ArrowDown') { box.querySelector('a')?.focus(); e.preventDefault() }
      if (e.key === 'Enter') { box.querySelector('a')?.click() }
    })
    box.addEventListener('keydown', (e) => {
      const links = [...box.querySelectorAll('a')], i = links.indexOf(document.activeElement)
      if (e.key === 'ArrowDown') { links[Math.min(i + 1, links.length - 1)]?.focus(); e.preventDefault() }
      if (e.key === 'ArrowUp') { (i > 0 ? links[i - 1] : input).focus(); e.preventDefault() }
      if (e.key === 'Escape') { close(); input.focus() }
    })
  }

  // ----- home tuner -----
  const tuner = document.querySelector('.tuner')
  if (tuner) {
    const stations = JSON.parse(tuner.dataset.stations)
    const range = tuner.querySelector('input[type=range]')
    const out = tuner.querySelector('output')
    const rx = tuner.querySelector('.rx')
    const title = rx.querySelector('h2')
    const text = rx.querySelector('p')
    const go = rx.querySelector('a.go')
    const lits = [...tuner.querySelectorAll('.st')]
    const canvas = rx.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    canvas.width = 160; canvas.height = 72
    let level = 1, raf = 0, last = 0
    const frame = (t) => {
      raf = 0
      if (level > 0.02 && !reduced && t - last > 70) {
        last = t
        const img = ctx.createImageData(canvas.width, canvas.height)
        for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = v * 0.7; img.data[i + 1] = v; img.data[i + 2] = v * 0.75; img.data[i + 3] = 255 }
        ctx.putImageData(img, 0, 0)
      }
      if (level > 0.02 && !reduced) raf = requestAnimationFrame(frame)
    }
    const tune = () => {
      const v = Number(range.value)
      let best = 0, bd = 1e9
      stations.forEach((s, i) => { const d = Math.abs(s.at - v); if (d < bd) { bd = d; best = i } })
      const s = stations[best]
      const freq = (87.5 + v * 0.2).toFixed(1)
      out.textContent = freq
      level = Math.min(1, Math.max(0, (bd - 1.2) / 5))
      rx.style.setProperty('--static', String(0.08 + level * 0.8))
      rx.style.setProperty('--clear', String(1 - level * 0.95))
      title.textContent = s.title
      text.textContent = s.blurb
      go.href = s.href
      go.hidden = level > 0.35
      lits.forEach((el, i) => el.classList.toggle('lit', i === best && level < 0.2))
      range.setAttribute('aria-valuetext', level > 0.35 ? freq + ' MHz, static' : freq + ' MHz, ' + s.title)
      if (!raf) raf = requestAnimationFrame(frame)
    }
    range.addEventListener('input', tune)
    // snap to nearest station when released so the dial never rests on static
    const snap = () => {
      const v = Number(range.value)
      const s = stations.reduce((a, b) => (Math.abs(b.at - v) < Math.abs(a.at - v) ? b : a))
      if (Math.abs(s.at - v) <= 3.5) { range.value = s.at; tune() }
    }
    range.addEventListener('change', snap)
    range.addEventListener('pointerup', snap)
    tuner.querySelectorAll('.st').forEach((el, i) => el.addEventListener('click', () => { range.value = stations[i].at; tune() }))
    range.value = stations[0].at
    tune()
  }
})()
