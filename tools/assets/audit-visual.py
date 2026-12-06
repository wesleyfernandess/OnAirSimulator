"""Auditoria visual local de assets: folha de contato, duplicatas e capas."""
import hashlib, json, os
from collections import defaultdict
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(ROOT, 'homologacao', 'data.json'), encoding='utf-8'))
ICONS = os.path.join(ROOT, 'assets', 'icons')
COVERS = os.path.join(ROOT, 'assets', 'covers')
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)


def ahash(path):
    img = Image.open(path).convert('L').resize((16, 16))
    px = list(img.getdata())
    avg = sum(px) / len(px)
    return ''.join('1' if p > avg else '0' for p in px)


items = DATA['equipment']
missing, hashes, exact = [], defaultdict(list), defaultdict(list)
for item in items:
    rel = item.get('img')
    path = os.path.join(ICONS, (rel + '.webp') if rel else '')
    if not rel or not os.path.exists(path):
        missing.append(item.get('id'))
        continue
    hashes[ahash(path)].append(item['id'])
    exact[hashlib.sha256(open(path, 'rb').read()).hexdigest()].append(item['id'])

dup_hash = [ids for ids in hashes.values() if len(ids) > 1]
dup_exact = [ids for ids in exact.values() if len(ids) > 1]

# Folha de contato com IDs legíveis (sem acentos para evitar fonte ausente).
cell, cols = 92, 20
rows = (len(items) + cols - 1) // cols
sheet = Image.new('RGB', (cols * cell, rows * (cell + 14)), (18, 22, 28))
draw = ImageDraw.Draw(sheet)
font = ImageFont.load_default()
for i, item in enumerate(items):
    x, y = (i % cols) * cell, (i // cols) * (cell + 14)
    rel = item.get('img')
    path = os.path.join(ICONS, (rel + '.webp') if rel else '')
    if os.path.exists(path):
        try:
            im = Image.open(path).convert('RGBA')
            im.thumbnail((80, 80))
            sheet.paste(im, (x + (cell - im.width) // 2, y + (80 - im.height) // 2), im)
        except Exception:
            draw.text((x + 4, y + 32), 'ERRO', fill=(255, 140, 140), font=font)
    else:
        draw.text((x + 4, y + 32), 'SEM ARTE', fill=(255, 140, 140), font=font)
    draw.text((x + 2, y + 82), str(item.get('id', ''))[:14], fill=(220, 228, 238), font=font)
sheet.save(os.path.join(OUT, 'contato-equipamentos.png'))

covers = sorted(os.listdir(COVERS))
cover_sizes, cover_hashes = defaultdict(list), defaultdict(list)
for name in covers:
    path = os.path.join(COVERS, name)
    if not os.path.isfile(path):
        continue
    try:
        im = Image.open(path)
        cover_sizes[im.size].append(name)
        cover_hashes[ahash(path)].append(name)
    except Exception:
        cover_sizes['INVALIDO'].append(name)

report = {
    'equipment': len(items),
    'missing_images': missing,
    'duplicate perceptual groups': len(dup_hash),
    'duplicate exact groups': len(dup_exact),
    'largest_reuse': sorted([[len(g), g[:6]] for g in dup_hash], reverse=True)[:12],
    'covers': len(covers),
    'cover_sizes': {str(k): len(v) for k, v in cover_sizes.items()},
    'duplicate_cover_groups': [g for g in cover_hashes.values() if len(g) > 1],
    'contact_sheet': 'homologacao/evidencias/contato-equipamentos.png',
}
json.dump(report, open(os.path.join(ROOT, 'docs', 'auditoria', 'assets-visual.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=2)
print(json.dumps({k: v for k, v in report.items() if k != 'largest_reuse'}, ensure_ascii=False, indent=2)[:1800])
