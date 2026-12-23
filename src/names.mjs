// Turns an item typename into a name a player would say. Keep in sync with public/js/recipes.js.
const OVERRIDE = {
  MrNewb_RaidCharge: 'Raid charge',
  MrNewb_RaidChargeHeavy: 'Heavy raid charge',
  MrNewb_UnwiredCharge: 'Unwired charge',
  MrNewb_C4Stick: 'C4 stick',
  MrNewb_C4Sticks: 'C4 bundle',
}
export function nice(t) {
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
