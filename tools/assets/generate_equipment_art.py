"""Gera arte própria para equipamentos sem imagem.

Padrão visual: 256x256, fundo transparente, corpo escuro em perspectiva
simplificada, detalhes laranja, sem marcas/textos. Determinístico por ID.
"""
import json, math, os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'tools', 'assets-missing.json')
OUT = os.path.join(ROOT, 'assets', 'icons', 'gerado')
os.makedirs(OUT, exist_ok=True)

DARK = (38, 43, 50)
DARK2 = (24, 28, 34)
MID = (67, 75, 86)
LIGHT = (150, 160, 172)
ORANGE = (255, 178, 30)
BLUE = (80, 190, 210)
WHITE = (235, 240, 246)


def hseed(text):
    h = 2166136261
    for ch in text:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h


def shade(base, amount):
    return tuple(max(0, min(255, c + amount)) for c in base)


def rounded(d, box, radius=14, fill=DARK, outline=None, width=2):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def shadow(im, box, blur=12):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(layer)
    sd.ellipse(box, fill=(0, 0, 0, 80))
    layer = layer.filter(ImageFilter.GaussianBlur(blur))
    im.alpha_composite(layer)


def draw_camera(d, seed):
    rounded(d, (34, 88, 205, 178), 20, DARK)
    rounded(d, (46, 98, 150, 168), 12, shade(DARK, 10))
    d.ellipse((142, 98, 200, 164), fill=DARK2, outline=MID, width=5)
    d.ellipse((158, 112, 188, 150), fill=BLUE, outline=shade(BLUE, -40), width=3)
    rounded(d, (180, 72, 224, 92), 8, MID)
    d.ellipse((64, 70, 112, 96), fill=shade(DARK, -8), outline=MID, width=3)
    d.rectangle((54, 182, 104, 190), fill=ORANGE)


def draw_switcher(d, seed):
    rounded(d, (28, 70, 228, 180), 12, DARK)
    rounded(d, (38, 82, 218, 122), 6, DARK2)
    for i in range(6):
        x = 46 + i * 28
        d.rounded_rectangle((x, 88, x + 18, 112), 3, fill=shade(MID, (seed + i) % 20 - 10))
    for i in range(4):
        x = 52 + i * 44
        d.ellipse((x, 134, x + 22, 156), fill=MID, outline=ORANGE if i == seed % 4 else LIGHT, width=3)
    d.rectangle((40, 170, 218, 174), fill=ORANGE)


def draw_monitor(d, seed):
    rounded(d, (30, 48, 226, 166), 10, DARK)
    rounded(d, (42, 60, 214, 148), 5, DARK2, outline=MID, width=3)
    d.rectangle((54, 72, 202, 136), fill=shade(BLUE, -50))
    d.line((62, 128, 194, 80), fill=ORANGE, width=4)
    d.polygon([(194, 80), (172, 82), (188, 98)], fill=ORANGE)
    d.rectangle((108, 166, 148, 190), fill=MID)
    d.rounded_rectangle((78, 190, 178, 198), 4, fill=DARK)


def draw_mic(d, seed):
    d.rounded_rectangle((108, 38, 148, 132), 18, fill=DARK, outline=MID, width=3)
    d.ellipse((104, 30, 152, 70), fill=shade(MID, -10), outline=LIGHT, width=2)
    for i in range(3):
        d.line((112 + i * 10, 50, 112 + i * 10, 66), fill=LIGHT, width=2)
    d.rectangle((120, 132, 136, 180), fill=MID)
    d.ellipse((72, 180, 184, 200), fill=DARK, outline=ORANGE, width=3)


def draw_speaker(d, seed):
    rounded(d, (62, 32, 194, 210), 16, DARK)
    d.ellipse((82, 56, 174, 142), fill=DARK2, outline=MID, width=4)
    d.ellipse((104, 78, 152, 124), fill=shade(DARK, -6))
    d.ellipse((90, 150, 166, 198), fill=DARK2, outline=MID, width=4)
    d.ellipse((118, 164, 138, 184), fill=ORANGE)


def draw_mixer(d, seed):
    rounded(d, (24, 78, 232, 184), 12, DARK)
    for i in range(8):
        x = 36 + i * 24
        d.rounded_rectangle((x, 92, x + 12, 158), 4, fill=DARK2)
        y = 104 + (seed + i * 7) % 38
        d.rectangle((x + 3, y, x + 9, y + 8), fill=ORANGE)
        d.ellipse((x + 1, 64, x + 15, 78), fill=MID)
    d.rounded_rectangle((208, 92, 226, 158), 4, fill=MID)


def draw_network(d, seed):
    rounded(d, (30, 72, 226, 178), 12, DARK)
    for i in range(8):
        x = 42 + i * 22
        d.rectangle((x, 92, x + 14, 108), fill=DARK2, outline=LIGHT, width=2)
        d.rectangle((x + 3, 96, x + 11, 104), fill=ORANGE if i % 3 == seed % 3 else BLUE)
    d.rectangle((44, 132, 212, 136), fill=MID)
    d.ellipse((194, 146, 210, 162), fill=ORANGE)


def draw_power(d, seed):
    rounded(d, (56, 42, 200, 204), 14, DARK)
    for i in range(3):
        y = 62 + i * 46
        d.ellipse((80, y, 116, y + 30), fill=DARK2, outline=LIGHT, width=3)
        d.line((94, y + 10, 94, y + 20), fill=ORANGE, width=3)
        d.line((102, y + 10, 102, y + 20), fill=ORANGE, width=3)
    d.rectangle((140, 66, 178, 74), fill=MID)


def draw_support(d, seed):
    d.line((128, 48, 76, 200), fill=MID, width=10)
    d.line((128, 48, 180, 200), fill=shade(MID, -15), width=10)
    d.line((128, 48, 128, 196), fill=shade(MID, 10), width=8)
    d.rounded_rectangle((96, 30, 160, 56), 8, fill=DARK, outline=ORANGE, width=3)
    d.ellipse((116, 36, 140, 52), fill=DARK2)


def draw_cable(d, seed):
    for i in range(3):
        d.ellipse((40 + i * 18, 62 + i * 10, 200 - i * 12, 180 - i * 4), outline=shade(DARK, 10), width=12)
    d.ellipse((44, 66, 76, 98), fill=MID, outline=ORANGE, width=4)
    d.ellipse((168, 150, 200, 182), fill=MID, outline=ORANGE, width=4)


def draw_light(d, seed):
    d.polygon([(62, 58), (194, 58), (176, 132), (80, 132)], fill=DARK, outline=MID)
    d.ellipse((86, 92, 170, 124), fill=shade(ORANGE, -30), outline=ORANGE, width=3)
    d.rectangle((108, 132, 148, 178), fill=MID)
    d.rounded_rectangle((82, 178, 174, 196), 8, fill=DARK, outline=ORANGE, width=3)


def draw_computer(d, seed):
    rounded(d, (38, 66, 208, 166), 10, DARK)
    d.rectangle((50, 78, 196, 150), fill=shade(BLUE, -60))
    d.line((62, 140, 184, 86), fill=ORANGE, width=4)
    d.polygon([(62, 164), (196, 164), (216, 188), (40, 188)], fill=MID)
    d.rounded_rectangle((104, 170, 152, 176), 3, fill=DARK2)


def draw_person(d, seed):
    d.ellipse((100, 40, 156, 96), fill=DARK, outline=MID, width=3)
    d.rounded_rectangle((76, 104, 180, 206), 30, fill=DARK, outline=MID, width=3)
    d.rectangle((112, 104, 144, 180), fill=ORANGE)


def family(item):
    s = (item['cat'] + ' ' + item['name'] + ' ' + ' '.join(item.get('roles') or [])).lower()
    if any(x in s for x in ['person', 'operador', 'técnico', 'cinegrafista', 'produtor', 'diretor', 'coordenador', 'equipe']):
        return 'person'
    if any(x in s for x in ['câmera', 'camera', 'cam-']): return 'camera'
    if any(x in s for x in ['microfone', 'mic', 'microphone']): return 'mic'
    if any(x in s for x in ['mesa de som', 'mixer', 'interface de áudio', 'audio']): return 'mixer'
    if any(x in s for x in ['caixa', 'speaker', 'alto-falante', 'subwoofer', 'amplificador', 'pa-']): return 'speaker'
    if any(x in s for x in ['notebook', 'computador', 'pc', 'workstation', 'ssd', 'laptop']): return 'computer'
    if any(x in s for x in ['monitor', 'tv', 'telão', 'tela', 'screen', 'display', 'painel led']): return 'monitor'
    if any(x in s for x in ['switcher', 'mesa de corte', 'corte', 'mixer de vídeo', 'matriz']): return 'switcher'
    if any(x in s for x in ['switch', 'roteador', 'modem', 'access point', 'rede', 'encoder', 'decoder' ]): return 'network'
    if any(x in s for x in ['tomada', 'energia', 'nobreak', 'gerador', 'régua', 'bateria', 'pilha', 'fonte', 'power']): return 'power'
    if any(x in s for x in ['tripé', 'suporte', 'pedestal', 'gimbal', 'slider', 'grua', 'rack', 'truss', 'case', 'suport']): return 'support'
    if any(x in s for x in ['cabo', 'cable', 'adaptador', 'conversor', 'convers']): return 'cable'
    if any(x in s for x in ['luz', 'ilumina', 'led', 'softbox', 'par', 'moving', 'dimmer', 'reflect']): return 'light'
    return 'switcher'


DRAWERS = {
    'camera': draw_camera, 'mic': draw_mic, 'mixer': draw_mixer, 'speaker': draw_speaker,
    'computer': draw_computer, 'monitor': draw_monitor, 'switcher': draw_switcher,
    'network': draw_network, 'power': draw_power, 'support': draw_support,
    'cable': draw_cable, 'light': draw_light, 'person': draw_person,
}

items = json.load(open(SRC, encoding='utf8'))
index = json.load(open(os.path.join(ROOT, 'assets', 'icons', 'index.json'), encoding='utf8'))
generated = []
for item in items:
    fam = family(item)
    seed = hseed(item['id']) % 997
    im = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    shadow(im, (48, 202, 208, 230))
    DRAWERS[fam](ImageDraw.Draw(im), seed)
    name = item['id']
    path = os.path.join(OUT, name + '.webp')
    im.save(path, 'WEBP', lossless=True, quality=92)
    generated.append(name)

index['gerado'] = sorted(generated)
with open(os.path.join(ROOT, 'assets', 'icons', 'index.json'), 'w', encoding='utf8') as fh:
    json.dump(index, fh, ensure_ascii=False, indent=2)
    fh.write('\n')

with open(os.path.join(ROOT, 'src', 'data', 'equipment-art.js'), 'w', encoding='utf8') as fh:
    fh.write('// Arte gerada no padrão visual escuro/laranja para equipamentos sem imagem dedicada.\n')
    fh.write('// Arquivo gerado por tools/assets/generate_equipment_art.py; não editar à mão.\n')
    fh.write('export const EQUIPMENT_ART = Object.freeze({\n')
    for n in sorted(generated):
        fh.write(f"  '{n}': 'gerado/{n}',\n")
    fh.write('});\n\nexport default EQUIPMENT_ART;\n')

print('generated', len(generated), 'families', sorted(set(family(i) for i in items)))
