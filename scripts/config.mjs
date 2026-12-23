// Local settings for the data scripts. Nothing here is a real path: values come from environment variables or from
// wiki.config.local.json in the repo root (git-ignored). Keys:
//   WIKI_CSV_DIR       folder with recipes_craftable.csv, recipes_combine.csv, raid_requirements.csv
//   WIKI_PROFILES_DIR  server profiles folder (map data)
//   WIKI_MODELS_DIR    folder of the DayZ model browser scripts (item pictures, map tools)
//   WIKI_ADDONS_DIR    the game's addons folder (map imagery, town names)
//   WIKI_RARITY_FILE   rarity settings.json (item picture list)
//   CHROME             Chrome executable (tests, shots, renders); found automatically when installed normally
import fs from 'node:fs'
import path from 'node:path'

let local = {}
try { local = JSON.parse(fs.readFileSync(path.resolve('wiki.config.local.json'), 'utf8')) } catch {}

export function setting(key, { required = false } = {}) {
  const v = process.env[key] || local[key]
  if (!v && required) throw new Error(`${key} is not set. Set the environment variable or add it to wiki.config.local.json (see README_LOCAL.md).`)
  return v
}

export function chromePath() {
  const set = setting('CHROME')
  if (set) return set
  const rel = 'Google/Chrome/Application/chrome.exe'
  const cands = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).map((d) => path.join(d, rel))
  cands.push('/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  const hit = cands.find((p) => fs.existsSync(p))
  if (!hit) throw new Error('Chrome not found. Set CHROME to its executable path.')
  return hit
}
