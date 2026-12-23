"""Step 2: map class names to model paths using the DayZ model browser index (read only).
Usage: python resolve.py [models-dir]   reads .work/item-classes.json, writes .work/item-models.json"""
import json, os, sqlite3, sys
from pathlib import Path

mdir = Path(sys.argv[1] if len(sys.argv) > 1 else os.environ.get('WIKI_MODELS_DIR') or __import__('json').load(open('wiki.config.local.json')).get('WIKI_MODELS_DIR'))
sys.path.insert(0, str(mdir))
import config  # noqa: E402

db = sqlite3.connect('file:%s?mode=ro' % (config.cache_dir() / 'index.sqlite').as_posix(), uri=True)
by = {}
for name, kind, parent, model, display, scope in db.execute('SELECT name,kind,parent,model,display,scope FROM classes'):
    e = by.setdefault(name.lower(), {'name': name, 'parent': '', 'model': '', 'display': ''})
    if parent and not e['parent']: e['parent'] = parent
    if model and not e['model']: e['model'] = model
    if display and not e['display']: e['display'] = display

def resolve(e, d=0):
    if e['model'] or d > 24 or not e['parent']: return e['model']
    p = by.get(e['parent'].lower())
    return resolve(p, d + 1) if p else ''

models = {}
for path, nlods, tris, status, kind in db.execute('SELECT path,nlods,tris,status,kind FROM models'):
    models[path.lower().replace('/', '\\').lstrip('\\')] = (path, nlods, tris, status, kind)

src = json.loads(Path('.work/item-classes.json').read_text())
want = set(src['items'])
for ids in src['rarity'].values(): want.update(ids)
for g in json.loads(Path('scripts/images/extra-items.json').read_text()): want.update(g['items'])
out = {}
for c in sorted(want):
    e = by.get(c.lower())
    if not e: continue
    m = resolve(e)
    if not m: continue
    row = models.get(m.lower().replace('/', '\\').lstrip('\\'))
    out[c] = {'model': row[0] if row else m, 'display': e['display'] if not e['display'].startswith('$STR') else '', 'nlods': row[1] if row else 0, 'tris': row[2] if row else 0, 'status': row[3] if row else 'missing', 'kind': row[4] if row else 'missing'}
Path('.work/item-models.json').write_text(json.dumps(out))
ok = sum(1 for v in out.values() if v['kind'] == 'odol' or v['kind'] == 'mlod')
print('classes wanted', len(want), 'with model', len(out), 'status ok', ok)
print({s: sum(1 for v in out.values() if v['status'] == s) for s in {v['status'] for v in out.values()}})
