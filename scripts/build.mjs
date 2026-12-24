// Static build: src/pages.mjs -> out/. No framework. Mirrors the docs template's pattern:
// static export, basePath for GitHub Pages, .nojekyll, search index, sitemap.
// BASE_PATH="/repo-name" for a project Pages site, empty for a user site or local preview.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(root, 'out')
const base = (process.env.BASE_PATH || '').replace(/\/$/, '')
const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '')

const { pages } = await import('../src/pages.mjs')
const { render } = await import('../src/layout.mjs')
const { addFeaturePages } = await import('../src/features.mjs')
addFeaturePages(pages)

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
fs.cpSync(path.join(root, 'public'), out, { recursive: true })
fs.copyFileSync(path.join(root, 'data', 'recipes.json'), path.join(out, 'recipes.json'))
fs.copyFileSync(path.join(root, 'data', 'map.json'), path.join(out, 'map.json'))
fs.copyFileSync(path.join(root, 'data', 'market.json'), path.join(out, 'market.json'))
if (fs.existsSync(path.join(root, 'data', 'item-images.json'))) fs.copyFileSync(path.join(root, 'data', 'item-images.json'), path.join(out, 'items.json'))

const slug = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const strip = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim()
const fix = (html) => (siteUrl ? html : html.replace(/<link rel="canonical"[^>]*>\n/, '')).replace(/(?<![A-Za-z0-9])@\//g, base + '/').replace(/\{\{SITEURL\}\}/g, siteUrl + base).replace(/@BASE@/g, base)

const search = []
for (const p of pages) {
  p.toc = []
  p.body = p.body.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
    const id = slug(inner)
    p.toc.push({ id, text: strip(inner) })
    return `<h2 id="${id}"><a class="anchor" href="#${id}">${inner}</a></h2>`
  })
}
for (const p of pages) {
  const html = fix(render(p, { pages, scripts: p.scripts || [] }))
  const dir = p.slug ? path.join(out, p.slug) : out
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), html)
  if (p.slug) search.push({ t: p.nav || p.title, u: `${base}/${p.slug}/`, d: p.desc, h: p.toc.map((t) => t.text).join(' | '), x: strip(p.body).toLowerCase().slice(0, 4000) })
}
fs.writeFileSync(path.join(out, 'search.json'), JSON.stringify(search))

// 404
const nf = { slug: '__404', title: 'Lost signal', desc: 'Page not found', station: '', body: '<h1>Lost signal</h1><p class="lede">Nothing on this frequency. Try the dial above, or go back to the <a href="@/">start</a>.</p>', toc: [] }
fs.writeFileSync(path.join(out, '404.html'), fix(render(nf, { pages: [...pages, nf] })))

// sitemap + robots
const urls = pages.map((p) => `${siteUrl}${base}/${p.slug ? p.slug + '/' : ''}`)
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`)
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}${base}/sitemap.xml\n` : ''}`)
console.log(`built ${pages.length} pages to ${out} (base "${base}")`)
