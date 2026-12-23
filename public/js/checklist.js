// New-here checklist. Ticks are kept in this browser only (localStorage). Nothing is sent anywhere.
(() => {
  const KEY = 'ds-checklist-v1'
  const boxes = [...document.querySelectorAll('.ck input[type=checkbox]')]
  const bar = document.querySelector('#ck-bar'), txt = document.querySelector('#ck-count')
  let saved = {}
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch {} }
  function paint() {
    const done = boxes.filter((b) => b.checked).length
    txt.textContent = `${done} of ${boxes.length} done`
    bar.style.setProperty('--p', (done / boxes.length * 100).toFixed(1) + '%')
    bar.setAttribute('aria-valuenow', String(done))
    document.querySelectorAll('.ck-group').forEach((g) => {
      const b = [...g.querySelectorAll('input')], d = b.filter((x) => x.checked).length
      g.querySelector('.ck-n').textContent = `${d}/${b.length}`
    })
  }
  boxes.forEach((b) => {
    b.checked = !!saved[b.id]
    b.addEventListener('change', () => { if (b.checked) saved[b.id] = 1; else delete saved[b.id]; save(); paint() })
  })
  document.querySelector('#ck-reset').addEventListener('click', () => { saved = {}; boxes.forEach((b) => (b.checked = false)); save(); paint() })
  paint()
  document.documentElement.classList.add('ready')
})()
