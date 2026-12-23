"""Stitches the game's own satellite mosaic (layers\\S_aaa_bbb_lco.paa, 32x32 tiles of 512 px, 480 m each) into a
WebP tile pyramid. Read-only on the game files. No third-party imagery.
  python scripts/map/gen-sat.py [--pbo-tool <dayz-models folder>] [--addons <DayZ addons folder>] [--out public/img/map]
Tile name S_<a>_<b>: a is the column from the west, b is the row from the north.
Output: z0..z5, tile 512 px, z has 2^z tiles per side (z5 = 16384 px, about 0.94 m per pixel)."""
import argparse, os, sys, shutil
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cfg import setting
ap = argparse.ArgumentParser()
ap.add_argument('--pbo-tool', default=setting('WIKI_MODELS_DIR', False))
ap.add_argument('--addons', default=setting('WIKI_ADDONS_DIR', False))
ap.add_argument('--out', default='public/img/map')
ap.add_argument('--quality', type=int, default=68)
a = ap.parse_args()
if not a.pbo_tool or not a.addons: raise SystemExit('Set WIKI_MODELS_DIR and WIKI_ADDONS_DIR (or pass --pbo-tool and --addons). See README_LOCAL.md.')
sys.path.insert(0, a.pbo_tool)
import pbo, paa

p = pbo.Pbo(a.addons + '/worlds_chernarusplus_data.pbo')
idx = {e[0]: e for e in p.entries}
TOP = 5
N = 32
size = 512 * 2 ** TOP
# the sat layer is dark: lift the mid-tones a little so pins and labels sit on a readable ground
LUT = [int(min(255, 255 * ((i / 255) ** 0.82) * 1.08)) for i in range(256)]
mosaic = Image.new('RGB', (size, size))
ts = size // N  # 256 px per source tile at the top level
for ax in range(N):
    for by in range(N):
        im = paa.decode(p.read(idx['layers\\S_%03d_%03d_lco.paa' % (ax, by)])).convert('RGB')
        if im.size != (ts, ts): im = im.resize((ts, ts), Image.LANCZOS)
        im = im.point(LUT * 3)
        mosaic.paste(im, (ax * ts, by * ts))
if os.path.isdir(a.out):
    for f in os.listdir(a.out):
        fp = os.path.join(a.out, f)
        shutil.rmtree(fp) if os.path.isdir(fp) else os.remove(fp)
total = 0
for z in range(TOP + 1):
    n = 2 ** z
    lv = mosaic if z == TOP else mosaic.resize((512 * n, 512 * n), Image.LANCZOS)
    for ty in range(n):
        for tx in range(n):
            d = f'{a.out}/z{z}'
            os.makedirs(d, exist_ok=True)
            fn = f'{d}/{tx}_{ty}.webp'
            lv.crop((tx * 512, ty * 512, tx * 512 + 512, ty * 512 + 512)).save(fn, 'WEBP', quality=a.quality, method=6)
            total += os.path.getsize(fn)
print('tiles written, %.1f MB' % (total / 1e6))
