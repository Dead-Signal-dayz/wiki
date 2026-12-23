// Small extras loaded on every page: copy-link buttons, print buttons and the home page tip.
(() => {
  document.addEventListener('click', (e) => {
    const cl = e.target.closest('[data-copylink]')
    if (cl && !cl.classList.contains('copy')) {
      navigator.clipboard?.writeText(location.href)
      const old = cl.textContent; cl.textContent = 'Link copied'; setTimeout(() => (cl.textContent = old), 1400)
    }
    if (e.target.closest('[data-print]')) print()
    const nx = e.target.closest('[data-tip-next]')
    if (nx) pick(true)
  })

  const tip = document.querySelector('[data-tip]')
  function pick(next) {
    if (!tip) return
    const tips = JSON.parse(tip.dataset.tips)
    let i = Number(tip.dataset.i)
    i = next ? (i + 1 + Math.floor(Math.random() * (tips.length - 1))) % tips.length : Math.floor(Math.random() * tips.length)
    tip.dataset.i = i
    tip.querySelector('.tip-text').innerHTML = tips[i]
  }
  if (tip) pick(false)
})()
