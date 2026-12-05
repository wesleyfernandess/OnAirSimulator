"""Validação final de assets (substitui o gerador provisório).

Todo equipamento deve usar uma arte do acervo original indexado em
assets/icons/index.json. O mapeamento determinístico vive em
src/data/equipment-art.js; não criamos artes com estilo divergente.
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
INDEX = os.path.join(ROOT, 'assets', 'icons', 'index.json')

with open(INDEX, encoding='utf8') as fh:
    index = json.load(fh)
flat = {f'{cat}/{name}' for cat, names in index.items() for name in names}

sys.path.insert(0, ROOT)
os.environ.setdefault('ONAIR_ASSETS_CHECK', '1')

missing = []
for cat, names in index.items():
    for name in names:
        path = os.path.join(ROOT, 'assets', 'icons', cat, name + '.webp')
        if not os.path.isfile(path) or os.path.getsize(path) == 0:
            missing.append(f'{cat}/{name}')

print(f'indexed={len(flat)} missing={len(missing)}')
if missing:
    print('\n'.join(missing))
    sys.exit(1)
