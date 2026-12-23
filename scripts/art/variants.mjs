// Makes the smaller responsive variants that the pages point at with srcset.
//   public/img/art/b-*.webp (1600 wide)  -> b-*-800.webp, hero.webp (2000) -> hero-1000.webp
//   public/img/items/*-s.webp (160)      -> *-xs.webp (64, for 28 to 52 px chips and thumbnails)
// Run from the wiki folder after adding art or item renders: node scripts/art/variants.mjs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const art = 'public/img/art'
for (const f of fs.readdirSync(art)) {
  const m = /^(b-[a-z]+|hero)\.webp$/.exec(f)
  if (!m) continue
  const w = m[1] === 'hero' ? 1000 : 800
  await sharp(path.join(art, f)).resize({ width: w }).webp({ quality: 74, effort: 5 }).toFile(path.join(art, `${m[1]}-${w}.webp`))
}
const items = 'public/img/items'
let n = 0
for (const f of fs.readdirSync(items)) {
  const m = /^(.+)-s\.webp$/.exec(f)
  if (!m) continue
  await sharp(path.join(items, f)).resize({ width: 64 }).webp({ quality: 78, effort: 5 }).toFile(path.join(items, `${m[1]}-xs.webp`))
  n++
}
console.log(`art variants written, ${n} item thumbnails`)
