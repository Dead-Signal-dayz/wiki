import { ART, SITE, STATIONS, NAV, esc } from './site.mjs'

const MARK = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="12" fill="#18181b"/><path d="M12 44a28 28 0 0 1 40 0" fill="none" stroke="#3f3f46" stroke-width="4" stroke-linecap="round"/><path d="M19 44a19 19 0 0 1 26 0" fill="none" stroke="#4ade80" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/><path d="M26 44a10 10 0 0 1 12 0" fill="none" stroke="#4ade80" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="47" r="4" fill="#4ade80"/></svg>`

export function header(page) {
  const links = STATIONS.map((s) => `<li><a href="@/${s.href}" data-fq="${s.fq}"${s.key === page.station ? ' class="on" aria-current="page"' : ''}>${s.label}</a></li>`).join('')
  return `<header class="head"><div class="head-in">
<a class="brand" href="@/"><span aria-hidden="true">${MARK}</span><span class="brand-name">Dead Signal<span class="brand-sub">field guide, fan made</span></span></a>
<nav class="dial" aria-label="Main"><div class="dial-wrap"><ul>${links}</ul><span class="ticks" aria-hidden="true"></span><span class="needle" aria-hidden="true"></span></div></nav>
<div class="head-tools"><div class="readout" aria-hidden="true"></div><div class="search"><label class="sr" for="site-search">Search the guide</label><input id="site-search" type="search" placeholder="Search" autocomplete="off" aria-controls="search-res" aria-expanded="false"><div class="search-res" id="search-res" role="region" aria-label="Search results" hidden></div></div></div>
</div></header>`
}

export function sidebar(page, pages) {
  const body = NAV.map((g) => `<p class="side-h">${esc(g.title)}</p><ul>${g.pages
    .map((s) => {
      const p = pages.find((x) => x.slug === s)
      return `<li><a href="@/${s}/"${s === page.slug ? ' aria-current="page"' : ''}>${esc(p.nav || p.title)}</a></li>`
    })
    .join('')}</ul>`).join('')
  return `<details class="side-toggle"><summary>Pages in this guide</summary><div class="side-body">${body}</div></details><aside class="side side-desk" aria-label="Guide pages">${body}</aside>`
}

export function footer() {
  return `<footer class="foot"><div class="foot-in">
<div><h2>Dead Signal Field Guide</h2><p>${SITE.tagline} Not an official page. Not affiliated with Bohemia Interactive. DayZ is theirs.</p><p>Written by players. Details can change when the server updates.</p></div>
<div><h2>Learn</h2><ul><li><a href="@/getting-started/">Getting started</a></li><li><a href="@/survival/">Survival</a></li><li><a href="@/recipes/">Recipe browser</a></li><li><a href="@/raiding/">Raiding</a></li></ul></div>
<div><h2>World</h2><ul><li><a href="@/keycards/">Key cards and vaults</a></li><li><a href="@/koth/">King of the Hill</a></li><li><a href="@/market/">Market</a></li><li><a href="@/rarity/">Rarity tiers</a></li></ul></div>
<div><h2>Community</h2><ul><li><a href="${SITE.discord}" rel="noopener">Discord</a></li><li><a href="@/faq/">FAQ</a></li><li><a href="@/credits/">Credits</a></li></ul></div>
</div></footer>`
}

export function render(page, ctx) {
  const { pages, scripts = [] } = ctx
  const isHome = page.slug === ''
  const art = ART[page.slug || '']
  if (art && !isHome) {
    const m = /^\s*(<h1>[\s\S]*?<\/h1>)(\s*<p class="lede">[\s\S]*?<\/p>)?/.exec(page.body)
    if (m) page.body = `<header class="pagehead"><img class="pagehead-art" src="@/img/art/${art.f}.webp" srcset="@/img/art/${art.f}-800.webp 800w, @/img/art/${art.f}.webp 1600w" sizes="(min-width: 1100px) 1060px, 100vw" width="1600" height="500" alt="${esc(art.alt)}" decoding="async" fetchpriority="high"><div class="pagehead-text">${m[1]}${m[2] || ''}</div></header>` + page.body.slice(m[0].length)
  }
  const toc = (page.toc || []).length > 1
    ? `<aside class="toc" aria-label="On this page"><h2>On this page</h2><ul>${page.toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ul></aside>`
    : '<aside class="toc"></aside>'
  const main = isHome
    ? `<main id="main" class="home">${page.body}</main>`
    : `<div class="doc${page.wide ? ' doc-wide' : ''}">${sidebar(page, pages)}<main id="main" class="prose${page.wide ? ' wide' : ''}">${page.body}</main>${toc}</div>`
  const title = isHome ? `${SITE.name}: Dead Signal DayZ server wiki` : `${page.title} | ${SITE.name}`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.desc)}">
${page.slug === '__404' ? '' : `<link rel="canonical" href="{{SITEURL}}/${page.slug ? page.slug + '/' : ''}">\n`}<meta name="theme-color" content="#09090b">
<meta name="color-scheme" content="dark">
<link rel="icon" href="@/favicon.svg" type="image/svg+xml">
<link rel="icon" href="@/img/art/icon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="@/img/art/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(page.desc)}">
<meta property="og:image" content="{{SITEURL}}/img/art/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A radio mast on a dark hill sending green signal rings over a misty valley.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="@/fonts/anybody-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="@/css/site.css">
<link rel="stylesheet" href="@/css/features.css">
</head>
<body data-base="@BASE@">
<a class="skip" href="#main">Skip to content</a>
${header(page)}
<div class="ruler" aria-hidden="true"><i></i></div>
<div class="frame">${main}</div>
${footer()}
<script src="@/js/main.js" defer></script>
<script src="@/js/features.js" defer></script>
${scripts.map((s) => `<script src="@/js/${s}" defer></script>`).join('\n')}
</body>
</html>`
}
