"""Town names and positions from the world config (read-only): data/towns.json.
  python scripts/map/gen-towns.py [--pbo-tool <dayz-models folder>] [--addons <DayZ addons folder>]"""
import argparse, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cfg import setting
ap = argparse.ArgumentParser()
ap.add_argument('--pbo-tool', default=setting('WIKI_MODELS_DIR', False))
ap.add_argument('--addons', default=setting('WIKI_ADDONS_DIR', False))
a = ap.parse_args()
if not a.pbo_tool or not a.addons: raise SystemExit('Set WIKI_MODELS_DIR and WIKI_ADDONS_DIR (or pass --pbo-tool and --addons). See README_LOCAL.md.')
sys.path.insert(0, a.pbo_tool); sys.path.insert(0, os.path.dirname(__file__))
import pbo, rap
wp = pbo.Pbo(a.addons + '/worlds_chernarusplus.pbo')
cfg = rap.parse(wp.read([e for e in wp.entries if e[0] == 'config.bin'][0]))
names = cfg['CfgWorlds']['ChernarusPlus']['Names']
def nice(k):   # class names are the English names; the name field is Cyrillic
    k = k.split('_', 1)[1] if '_' in k else k
    return re.sub(r'([a-z])([A-Z])', r'\1 \2', k).replace('_', ' ')
towns = [{'n': nice(k), 't': v['type'], 'x': round(v['position'][0]), 'z': round(v['position'][1])} for k, v in names.items()
         if v['type'] in ('Capital', 'City', 'Village', 'Local', 'Camp', 'Ruin', 'Hill', 'Marine', 'RailroadStation', 'ViewPoint', 'LocalOffice')]
json.dump(towns, open('data/towns.json', 'w'), indent=1)
print('towns', len(towns))
