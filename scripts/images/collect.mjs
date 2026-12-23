// Step 1: list every item class the wiki mentions -> .work/item-classes.json
import fs from 'node:fs'
import { setting } from '../config.mjs'
const recipes = JSON.parse(fs.readFileSync('data/recipes.json', 'utf8'))
const set = new Set()
const base = (t) => t.replace(/\s*\(.*$/, '').replace(/\s+x[\w-]+$/, '').trim()
for (const r of recipes) {
  if (r.k === 'part') continue
  // only what the recipe rows actually show: first product and first ingredient of each slot
  if (r.o[0]) set.add(base(r.o[0]))
  r.i.forEach((x) => set.add(base(x.a[0])))
}
const colours = ['Green', 'Blue', 'Red', 'Black', 'Purple', 'Orange', 'Yellow', 'Olive', 'Brown', 'Pink', 'Cyan', 'Grey', 'Tan', 'Gold', 'White']
colours.forEach((c) => set.add(`MrNewb_RFIDCard_${c}`))
;['Green', 'Blue', 'Red', 'Black', 'Purple'].forEach((c) => set.add(`MrNewb_KeyCrate_${c}`))
;['Police', 'Civilian', 'Hunter', 'Military', 'Fishing'].forEach((k) => set.add(`MrNewb_Crate_${k}`))
;['Police', 'Military'].forEach((k) => set.add(`MrNewb_Key_${k}`))
;['MrNewb_RaidCharge', 'MrNewb_RaidChargeHeavy', 'MrNewb_RaidAlarmKit', 'PlateCarrierVest', 'Hacksaw', 'Hatchet', 'Crowbar', 'Shovel', 'SledgeHammer', 'HandSaw', 'ExpansionBoltCutters', 'DuctTape', 'PersonalRadio', 'ElectronicRepairKit', 'BurlapSack'].forEach((c) => set.add(c))
// rarity examples from the rarity file: all items listed, resolved later and one per tier chosen
const rar = JSON.parse(fs.readFileSync(setting('WIKI_RARITY_FILE', { required: true }), 'utf8'))
const tiers = {}
for (const [k, v] of Object.entries(rar.items)) (tiers[v] ||= []).push(k)
const rarityClasses = Object.values(tiers).flat()
fs.writeFileSync('.work/item-classes.json', JSON.stringify({ items: [...set].sort(), rarity: tiers }, null, 0))
console.log('classes', set.size, 'rarity items', rarityClasses.length)
