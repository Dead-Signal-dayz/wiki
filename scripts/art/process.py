"""Turns Codex PNGs into site art: banners 1600x500 WebP (<150 KB), hero 2000x1125, OG 1200x630 WebP+PNG, icons.
   python scripts/art/process.py <dir holding the PNGs> """
import sys, os, glob, io
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else '.work/art'
out = 'public/img/art'
os.makedirs(out, exist_ok=True)
files = {os.path.basename(p): p for p in glob.glob(src + '/**/*.png', recursive=True)}


def cover(im, w, h):
    r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def save_webp(im, path, limit):
    for q in (80, 72, 66, 60, 54, 48, 42):
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= limit:
            break
    open(path, 'wb').write(b.getvalue())
    return q, b.tell()


for name, p in sorted(files.items()):
    base = name[:-4]
    if base.startswith('v_'):
        continue
    im = Image.open(p).convert('RGB')
    if base.startswith('b-'):
        print(base, save_webp(cover(im, 1600, 500), f'{out}/{base}.webp', 140_000))
    elif base == 'hero':
        print(base, save_webp(cover(im, 2000, 1125), f'{out}/hero.webp', 230_000))
    elif base == 'og':
        o = cover(im, 1200, 630)
        print(base, save_webp(o, f'{out}/og.webp', 120_000))
        o.save(f'{out}/og.png', optimize=True)
        print('og.png', os.path.getsize(f'{out}/og.png'))
    elif base == 'mark-unused':
        for s in (32, 180, 512):
            im.resize((s, s), Image.LANCZOS).save(f'{out}/icon-{s}.png', optimize=True)
        print('icons written')
