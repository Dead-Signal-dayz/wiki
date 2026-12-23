# Dead Signal Field Guide: local notes

Fan wiki for the Dead Signal DayZ server. A static site with no framework. Node 20+ is the only requirement to build it.

## Run it

```
npm install          # only puppeteer-core, used for screenshots and tests
npm run build        # writes out/
npm run preview      # http://127.0.0.1:4173/
npm run shots        # screenshots into shots/ (preview must be running)
npm test             # links, recipe filters, search, tuner, contrast
```

## Refresh the data

Recipes and raid numbers come from three CSV exports:

```
node scripts/gen-data.mjs --src <folder with the CSV exports>
```

This reads `recipes_craftable.csv`, `recipes_combine.csv` and `raid_requirements.csv` and rewrites `data/recipes.json` and
`data/raid.json`. Disabled recipes, source paths and condition code are dropped, and admin tool names are filtered out.
Commit the JSON so the Pages build does not need the server folder. Then `npm run build`.

Other content (guides, keycards, KOTH and so on) lives in `src/pages.mjs`. Check those pages against the server when it changes.

## Publish to GitHub Pages

1. In GitHub Desktop, review and commit the changes, then push `main`.
2. On GitHub: repository Settings, Pages, Source: GitHub Actions.
3. The workflow `.github/workflows/pages.yml` builds with `BASE_PATH=/<repo name>` and deploys `out/`.
4. For a custom domain or an organisation site at the root, set `BASE_PATH` to an empty string in the workflow.

The site then lives at `https://<owner>.github.io/<repo>/`.

## Layout

- `src/site.mjs` nav, tiers, keycards. `src/pages.mjs` page bodies. `src/layout.mjs` page shell.
- `public/css/site.css`, `public/js/main.js` (dial, search, tuner), `public/js/recipes.js` (the recipe bench).
- `scripts/build.mjs` build, `preview.mjs` local server, `shots.mjs` screenshots, `test.mjs` checks.

Internal links in source are written `@/path/` and rewritten to the base path at build time.

## Item images

Item pictures are renders from the DayZ model browser (`dayz-models`, set `WIKI_MODELS_DIR`). Only items the site actually shows get an image. Pipeline, run from this folder:

```
python <models dir>/dayzmodels.py serve --port 8791 --quiet   # keep running
node scripts/images/collect.mjs      # item names the site shows -> .work/item-classes.json
python scripts/images/resolve.py     # item name -> model path (reads the browser index) -> .work/item-models.json
node scripts/images/render.mjs       # headless Chrome renders -> public/img/items/*.webp, data/item-images.json
```

Renders are 512 px WebP with a transparent background, plus a 160 px `-s` variant for rows. Items with no model show a plain placeholder.
`scripts/images/extra-items.json` lists the extra items used on guide pages and the rarity page. `.work/` (git-ignored) holds the failure and skipped lists.

## Local settings (not committed)

The data scripts need folders that only exist on the machine that runs the server. Put them in environment variables or in
`wiki.config.local.json` next to `package.json` (git-ignored):

```
{
  "WIKI_CSV_DIR": "folder with recipes_craftable.csv, recipes_combine.csv, raid_requirements.csv",
  "WIKI_PROFILES_DIR": "server profiles folder (map data)",
  "WIKI_MODELS_DIR": "folder with the DayZ model browser scripts",
  "WIKI_ADDONS_DIR": "the game's addons folder (map imagery, town names)",
  "WIKI_RARITY_FILE": "rarity settings.json (item picture list)",
  "CHROME": "optional, Chrome executable if it is not found automatically"
}
```

## Map

Map data and base imagery, rerun when the server's map settings or safe zones change:

```
node scripts/map/gen-map-data.mjs     # data/map.json from the profiles (mirrors the in-game map)
python scripts/map/gen-towns.py       # data/towns.json from the world config
python scripts/map/gen-sat.py         # satellite tile pyramid into public/img/map (about 30 MB)
```

Art: `python scripts/art/process.py <folder of generated PNGs>`. Audit: `node scripts/audit.mjs`.
