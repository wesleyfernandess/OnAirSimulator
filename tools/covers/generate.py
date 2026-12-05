"""Gera as 61 capas de fase e o contato sheet do OnAirSimulator.

Padrão visual: 16:9 (1280x720), fundo escuro em degradê, faixa laranja da marca,
título curto, capítulo, número da fase e uma silhueta temática por capítulo.
Nada de marcas externas, fotos ou texto grande demais.

Tudo é determinístico por id: a mesma fase sempre produz os mesmos bytes.
Fontes de dados: os módulos de fases lidos diretamente de src/data/briefings.js
(e os módulos importados por ele). Saídas: assets/covers/<id>.webp,
homologacao/evidencias/covers-contato.png e src/data/covers.js.

Uso: python tools/covers/generate.py
"""
from __future__ import annotations

import hashlib
import json
import os
import random
import re
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
COVERS_DIR = os.path.join(ROOT, 'assets', 'covers')
EVID_DIR = os.path.join(ROOT, 'homologacao', 'evidencias')
MODULE_PATH = os.path.join(ROOT, 'src', 'data', 'covers.js')

WIDTH, HEIGHT = 1280, 720
INK = (233, 236, 241)
AMBER = (255, 178, 30)
MUTE = (141, 150, 163)
RULE = (58, 65, 75)
TOP_BG = (14, 17, 21)
BOTTOM_BG = (26, 31, 39)
SIL = (38, 44, 53, 255)
SIL_DIM = (54, 62, 73, 255)
SIL_EDGE = (107, 85, 32, 255)

FONT_REGULAR = os.path.join(os.environ.get('WINDIR', r'C:\Windows'), 'Fonts', 'segoeui.ttf')
FONT_BOLD = os.path.join(os.environ.get('WINDIR', r'C:\Windows'), 'Fonts', 'segoeuib.ttf')

# Ordem de ALL_PHASES em src/data/briefings.js: INTRO, OPERATOR, BRIEFINGS
# (com SPORTS espalhado no meio) e as campanhas C1..C31.
PHASE_FILES = [
    'intro.js',
    'operator.js',
    'briefings.js',
    'sports.js',
    'campaign2.js',
    'campaign3.js',
    'campaign4.js',
    'campaign5.js',
    'campaign6.js',
    'campaign7.js',
]

# Capítulo -> silhueta. A ordem acompanha CHAPTERS em briefings.js.
CHAPTER_MOTIFS = {
    'Assistente de montagem': 'bancada',
    'Operador de montagem': 'mesa',
    'Fundamentos': 'camera',
    'Pequenas produções': 'estudio',
    'Eventos sociais e corporativos': 'palco',
    'Música e entretenimento': 'show',
    'Esportes': 'estadio',
    'Televisão': 'televisao',
}

# Títulos longos são encurtados à mão para caber numa linha sem perder o sentido.
SHORT_TITLES = {
    'f5-show': 'Show com câmeras longe',
    'c6-treinamento-encoder': 'Treinamento com encoder',
    'c7-telejornal-gc': 'Telejornal com GC e playback',
    'c8-festival-led': 'Festival com painel LED',
    'c9-movel-esportiva': 'Unidade móvel com replay',
    'c10-externa-4g': 'Live externa por 4G',
    'c11-formatura-telao': 'Formatura com telão',
    'c12-podcast-ifb': 'Podcast com IFB',
    'c13-documentario-campo': 'Documentário em externa',
    'c14-cozinha-ao-vivo': 'Cozinha ao vivo',
    'c15-arena-esports-2': 'Arena de e-sports',
    'c16-congresso-hibrido': 'Congresso híbrido',
    'c17-casamento-externo': 'Casamento ao ar livre',
    'c18-comedia-clube': 'Show de comédia',
    'c19-telemedicina': 'Telemedicina',
    'c20-aula-remota': 'Aula remota',
    'c21-leilao-arte': 'Leilão de arte',
    'c22-desfile-moda': 'Desfile de moda',
    'c23-feira-agro': 'Feira agro',
    'c24-culto-natal': 'Culto de Natal',
    'c25-final-campeonato': 'Final de campeonato',
    'c26-festival-inverno': 'Festival de inverno',
    'c27-opera-legendas': 'Ópera com legendas',
    'c28-apuracao-eleitoral': 'Apuração eleitoral',
    'c29-formatura-militar': 'Formatura militar',
    'c30-final-esportiva': 'Final esportiva',
    'c31-estudio-ptz-remoto': 'Estúdio remoto com PTZ',
}

# 12 fases representativas: todos os capítulos, vários formatos e campanhas.
CONTACT_IDS = [
    'f0-tutorial',
    'b1-gravacao',
    'f1-forum',
    'f3-culto',
    'f5-show',
    'f6-futsal',
    'f9-telejornal',
    'c1-esports',
    'c8-festival-led',
    'c17-casamento-externo',
    'c24-culto-natal',
    'c31-estudio-ptz-remoto',
]

RESET_WORDS = ('check:', 'label:', 'name:')


def read_phases():
    """Extrai (id, title, chapter) dos módulos, na ordem de ALL_PHASES."""
    phases = []
    for name in PHASE_FILES:
        path = os.path.join(ROOT, 'src', 'data', name)
        with open(path, encoding='utf-8') as handle:
            text = handle.read()
        current = None
        for line in text.splitlines():
            found = re.match(r"\s*id:\s*'([^']+)'", line)
            if found:
                current = {'id': found.group(1), 'title': None, 'chapter': None}
                continue
            if current is None:
                continue
            if current['title'] is None:
                title = re.search(r"\btitle:\s*'([^']+)'", line)
                if title:
                    current['title'] = title.group(1)
                    continue
            if current['chapter'] is None:
                chapter = re.search(r"\bchapter:\s*'([^']+)'", line)
                if chapter:
                    current['chapter'] = chapter.group(1)
                    if current['title']:
                        phases.append((current['id'], current['title'], current['chapter']))
                    current = None
                    continue
            if any(word in line for word in RESET_WORDS):
                current = None
    if len(phases) != 61:
        raise SystemExit(f'Esperadas 61 fases em src/data/briefings.js, encontradas {len(phases)}')
    ids = [item[0] for item in phases]
    if len(set(ids)) != 61:
        raise SystemExit('IDs de fase duplicados')
    unknown = sorted({item[2] for item in phases} - set(CHAPTER_MOTIFS))
    if unknown:
        raise SystemExit(f'Capítulos sem silhueta: {unknown}')
    return phases


def short_title(phase_id, title):
    core = title.split(' · ', 1)[-1].strip()
    if phase_id in SHORT_TITLES:
        return SHORT_TITLES[phase_id]
    if len(core) <= 32:
        return core
    words = core.split()
    out = ''
    for word in words:
        candidate = f'{out} {word}'.strip()
        if len(candidate) > 31:
            break
        out = candidate
    return out + '…'


def phase_code(title, phase_id):
    prefix = title.split(' · ', 1)[0].strip()
    match = re.fullmatch(r'Fase\s+(\d+)', prefix, flags=re.IGNORECASE)
    if match:
        return 'F' + match.group(1)
    return prefix or phase_id


def seed_for(phase_id):
    return int(hashlib.sha256(phase_id.encode('utf-8')).hexdigest()[:16], 16)


def font(size, bold=False):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REGULAR, size)


def text_width(draw, text, face):
    box = draw.textbbox((0, 0), text, font=face)
    return box[2] - box[0]


def spaced(draw, xy, text, face, fill, gap=3):
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=face, fill=fill)
        x += text_width(draw, char, face) + gap


def fit_title(draw, text, max_width):
    size = 58
    while size >= 34:
        face = font(size, bold=True)
        if text_width(draw, text, face) <= max_width:
            return face
        size -= 2
    return font(34, bold=True)


def background(rng):
    image = Image.new('RGBA', (WIDTH, HEIGHT), TOP_BG + (255,))
    draw = ImageDraw.Draw(image)
    for y in range(HEIGHT):
        mix = y / (HEIGHT - 1)
        color = tuple(round(a + (b - a) * mix) for a, b in zip(TOP_BG, BOTTOM_BG))
        draw.line((0, y, WIDTH, y), fill=color + (255,))

    # Brilho difuso atrás da silhueta; deslocamento e intensidade vêm do id.
    glow = Image.new('RGBA', (WIDTH, HEIGHT), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    cx, cy = 980 + rng.randint(-24, 24), 480 + rng.randint(-18, 18)
    for step in range(14, 0, -1):
        radius = step * 26
        gd.ellipse((cx - radius, cy - radius // 2, cx + radius, cy + radius // 2),
                   fill=(255, 178, 30, 4 + step))
    glow = glow.filter(ImageFilter.GaussianBlur(38))
    image = Image.alpha_composite(image, glow)
    draw = ImageDraw.Draw(image)

    # Trama discreta confinada ao painel da silhueta, composta com alpha real.
    grid = Image.new('RGBA', (WIDTH, HEIGHT), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grid)
    step = rng.choice((36, 40, 44))
    for x in range(700, 1244, step):
        gd.line((x, 342, x, 662), fill=(255, 255, 255, 12), width=1)
    for y in range(342, 663, step):
        gd.line((700, y, 1244, y), fill=(255, 255, 255, 12), width=1)
    image = Image.alpha_composite(image, grid)
    return image, ImageDraw.Draw(image)


def motif_layer(motif, rng):
    layer = Image.new('RGBA', (500, 400), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    edge = SIL_EDGE
    if motif == 'bancada':
        d.rectangle((36, 274, 464, 302), fill=SIL, outline=edge, width=2)
        d.rectangle((72, 302, 92, 356), fill=SIL_DIM)
        d.rectangle((408, 302, 428, 356), fill=SIL_DIM)
        d.rectangle((206, 232, 236, 274), fill=SIL_DIM)
        d.rectangle((146, 108, 322, 234), fill=SIL, outline=edge, width=3)
        d.rectangle((158, 120, 310, 222), fill=(17, 20, 25, 255))
        d.ellipse((58, 162, 148, 232), fill=SIL, outline=edge, width=2)
        d.ellipse((104, 178, 136, 210), fill=(17, 20, 25, 255))
        d.line((104, 232, 66, 274), fill=edge, width=3)
        d.line((104, 232, 142, 274), fill=edge, width=3)
        d.rectangle((338, 246, 388, 274), fill=SIL_DIM, outline=edge, width=1)
    elif motif == 'mesa':
        d.polygon([(28, 282), (472, 282), (438, 330), (62, 330)], fill=SIL, outline=edge)
        d.rectangle((74, 110, 222, 218), fill=SIL, outline=edge, width=3)
        d.rectangle((278, 110, 426, 218), fill=SIL, outline=edge, width=3)
        d.rectangle((86, 122, 210, 206), fill=(17, 20, 25, 255))
        d.rectangle((290, 122, 414, 206), fill=(17, 20, 25, 255))
        for x in range(96, 412, 36):
            d.line((x, 248, x, 308), fill=edge, width=2)
            ky = 258 + rng.randint(0, 36)
            d.rectangle((x - 8, ky, x + 8, ky + 10), fill=(17, 20, 25, 255), outline=edge, width=1)
        for x in (108, 392):
            d.ellipse((x - 11, 224, x + 11, 246), fill=SIL_DIM, outline=edge, width=2)
    elif motif == 'camera':
        d.rectangle((116, 122, 330, 224), fill=SIL, outline=edge, width=3)
        d.rectangle((186, 94, 272, 122), fill=SIL, outline=edge, width=2)
        d.ellipse((326, 136, 434, 244), fill=SIL, outline=edge, width=3)
        d.ellipse((348, 158, 412, 222), fill=(17, 20, 25, 255), outline=edge, width=2)
        d.rectangle((214, 224, 244, 258), fill=SIL_DIM)
        d.line((230, 258, 108, 356), fill=edge, width=5)
        d.line((230, 258, 352, 356), fill=edge, width=5)
        d.line((230, 258, 230, 356), fill=edge, width=4)
        d.ellipse((298, 142, 314, 158), fill=AMBER + (255,))
    elif motif == 'estudio':
        d.ellipse((54, 244, 446, 326), fill=SIL, outline=edge, width=3)
        d.rectangle((222, 326, 278, 362), fill=SIL_DIM)
        d.line((142, 242, 142, 138), fill=edge, width=4)
        d.line((358, 242, 358, 138), fill=edge, width=4)
        d.ellipse((126, 108, 158, 144), fill=SIL, outline=edge, width=2)
        d.ellipse((342, 108, 374, 144), fill=SIL, outline=edge, width=2)
        d.ellipse((92, 186, 152, 246), fill=SIL_DIM, outline=edge, width=2)
        d.ellipse((348, 186, 408, 246), fill=SIL_DIM, outline=edge, width=2)
        d.polygon([(196, 48), (304, 48), (332, 88), (168, 88)], fill=SIL, outline=edge, width=2)
        d.polygon([(180, 88), (320, 88), (430, 238), (70, 238)], fill=(255, 178, 30, 13))
    elif motif == 'palco':
        d.rectangle((54, 96, 116, 332), fill=SIL, outline=edge, width=2)
        d.rectangle((384, 96, 446, 332), fill=SIL, outline=edge, width=2)
        d.rectangle((54, 68, 446, 110), fill=SIL, outline=edge, width=2)
        d.polygon([(116, 110), (168, 110), (140, 316), (116, 332)], fill=SIL_DIM)
        d.polygon([(384, 110), (332, 110), (360, 316), (384, 332)], fill=SIL_DIM)
        d.rectangle((34, 332, 466, 362), fill=SIL, outline=edge, width=2)
        for x in (160, 250, 340):
            d.ellipse((x - 14, 116, x + 14, 144), fill=SIL, outline=edge, width=2)
            d.polygon([(x - 12, 144), (x + 12, 144), (x + 56, 280), (x - 56, 280)],
                      fill=(255, 178, 30, 16))
    elif motif == 'show':
        d.rectangle((34, 66, 466, 100), fill=SIL, outline=edge, width=2)
        for x in range(46, 466, 42):
            d.line((x, 68, x + 30, 98), fill=edge, width=1)
        for x in (126, 250, 374):
            d.ellipse((x - 16, 100, x + 16, 130), fill=SIL, outline=edge, width=2)
            d.polygon([(x - 14, 130), (x + 14, 130), (x + 62, 280), (x - 62, 280)],
                      fill=(255, 178, 30, 16))
        d.rectangle((52, 204, 136, 338), fill=SIL, outline=edge, width=2)
        d.rectangle((364, 204, 448, 338), fill=SIL, outline=edge, width=2)
        d.ellipse((70, 226, 118, 274), fill=(17, 20, 25, 255), outline=edge, width=2)
        d.ellipse((382, 226, 430, 274), fill=(17, 20, 25, 255), outline=edge, width=2)
        d.rectangle((106, 338, 394, 364), fill=SIL, outline=edge, width=2)
    elif motif == 'estadio':
        d.arc((28, 106, 472, 342), 185, 355, fill=edge, width=3)
        d.arc((28, 106, 472, 342), 5, 175, fill=edge, width=3)
        d.rectangle((124, 172, 376, 304), outline=edge, width=3)
        for x in range(124, 377, 36):
            d.line((x, 172, x, 304), fill=(107, 85, 32, 120), width=1)
        for y in range(172, 305, 26):
            d.line((124, y, 376, y), fill=(107, 85, 32, 120), width=1)
        d.rectangle((176, 52, 324, 122), fill=SIL, outline=edge, width=2)
        d.rectangle((196, 70, 226, 104), fill=(17, 20, 25, 255), outline=edge, width=1)
        d.rectangle((274, 70, 304, 104), fill=(17, 20, 25, 255), outline=edge, width=1)
        d.ellipse((238, 320, 262, 344), fill=AMBER + (255,))
    else:  # televisao
        d.rectangle((82, 110, 398, 282), fill=SIL, outline=edge, width=3)
        d.rectangle((96, 124, 384, 268), fill=(17, 20, 25, 255), outline=edge, width=1)
        d.line((154, 110, 106, 52), fill=edge, width=3)
        d.line((326, 110, 374, 52), fill=edge, width=3)
        d.rectangle((224, 282, 256, 318), fill=SIL_DIM)
        d.rectangle((170, 318, 310, 332), fill=SIL, outline=edge, width=2)
        d.polygon([(52, 344), (448, 344), (420, 374), (80, 374)], fill=SIL, outline=edge)
        d.rectangle((410, 186, 466, 236), fill=SIL, outline=edge, width=2)
        d.ellipse((436, 196, 460, 220), fill=(17, 20, 25, 255), outline=edge, width=2)

    # Tally: pequeno ponto âmbar, posição determinística.
    tx, ty = rng.choice(((452, 120), (462, 168), (446, 214)))
    d.ellipse((tx - 7, ty - 7, tx + 7, ty + 7), fill=AMBER + (255,))
    scale = rng.choice((0.96, 1.0, 1.04))
    if scale != 1.0:
        size = (round(layer.width * scale), round(layer.height * scale))
        layer = layer.resize(size, Image.Resampling.LANCZOS)
    return layer


def draw_cover(phase, index, total):
    phase_id, title, chapter = phase
    rng = random.Random(seed_for(phase_id))
    image, draw = background(rng)

    code = phase_code(title, phase_id)
    caption = short_title(phase_id, title)

    # Faixa laranja: barra vertical na borda e travessão no cabeçalho.
    draw.rectangle((0, 0, 16, HEIGHT), fill=AMBER + (255,))
    draw.rectangle((72, 96, 386, 110), fill=AMBER + (255,))
    draw.rectangle((72, 110, WIDTH - 64, 112), fill=(107, 85, 32, 255))
    draw.rectangle((72, 668, WIDTH - 72, 670), fill=(107, 85, 32, 255))

    face_small = font(18, bold=True)
    spaced(draw, (72, 54), 'CAPA DE FASE', face_small, AMBER, gap=3)
    counter = f'{index + 1:02d} / {total:02d}'
    draw.text((WIDTH - 72, 54), counter, font=face_small, fill=MUTE, anchor='ra')

    draw.text((72, 132), chapter.upper(), font=font(24, bold=True), fill=AMBER)
    title_face = fit_title(draw, caption, 820)
    draw.text((72, 176), caption, font=title_face, fill=INK)

    # Número da fase em destaque discreto, atrás da silhueta.
    draw.text((1196, 176), code, font=font(104, bold=True), fill=(43, 50, 59, 255), anchor='ra')
    draw.line((72, 330, WIDTH - 72, 330), fill=RULE + (255,), width=1)

    motif = motif_layer(CHAPTER_MOTIFS[chapter], rng)
    px = 716 + rng.randint(-8, 12)
    py = 296 + rng.randint(-6, 6)
    image.alpha_composite(motif, (px, py))
    draw = ImageDraw.Draw(image)

    spaced(draw, (72, 684), f'{code} · {chapter.upper()}', font(17, bold=True), MUTE, gap=2)
    footer = f'FASE {index + 1:02d} DE {total:02d}'
    draw.text((WIDTH - 72, 684), footer, font=font(17, bold=True), fill=MUTE, anchor='ra')

    return image.convert('RGB')


def contact_sheet(paths, phases_by_id):
    thumb_w, thumb_h = 384, 216
    pad, gutter, header, footer = 28, 18, 86, 40
    cols = 3
    rows = (len(paths) + cols - 1) // cols
    width = pad * 2 + cols * thumb_w + (cols - 1) * gutter
    height = header + rows * (thumb_h + 30) + (rows - 1) * gutter + footer
    sheet = Image.new('RGB', (width, height), (14, 17, 21))
    d = ImageDraw.Draw(sheet)
    d.rectangle((0, 0, width, 10), fill=AMBER)
    d.text((pad, 26), 'Capas de fase · 12 representativas', font=font(34, bold=True), fill=INK)
    d.text((pad, 66), 'OnAirSimulator · 61 capas 1280x720 · determinísticas por id',
           font=font(17), fill=MUTE)

    for index, path in enumerate(paths):
        phase_id = os.path.splitext(os.path.basename(path))[0]
        row, col = divmod(index, cols)
        x = pad + col * (thumb_w + gutter)
        y = header + row * (thumb_h + 30 + gutter)
        with Image.open(path) as cover:
            thumb = cover.convert('RGB').resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (x, y))
        d.rectangle((x, y, x + thumb_w - 1, y + thumb_h - 1), outline=(107, 85, 32), width=1)
        title, chapter = phases_by_id[phase_id]
        d.text((x, y + thumb_h + 5), f'{phase_id} · {chapter}', font=font(14), fill=MUTE)
    d.text((pad, height - 28), 'Contato gerado por tools/covers/generate.py', font=font(14), fill=MUTE)
    return sheet


def write_module(phases):
    lines = [
        '// Gerado por tools/covers/generate.py; não editar à mão.',
        '// Mapa canônico id da fase -> caminho da capa (relativo à raiz do site).',
        'export const COVERS = Object.freeze({',
    ]
    for phase in phases:
        phase_id = phase[0]
        lines.append(f'  {json.dumps(phase_id, ensure_ascii=False)}: '
                     f'{json.dumps(f"assets/covers/{phase_id}.webp")},')
    lines += [
        '});',
        '',
        '// Capa de uma fase; null para ids desconhecidos.',
        'export function coverFor(phaseId) {',
        '  return Object.hasOwn(COVERS, phaseId) ? COVERS[phaseId] : null;',
        '}',
        '',
        '// Capítulo -> silhueta temática usada na capa.',
        'export const coverChapters = Object.freeze({',
    ]
    for chapter, motif in CHAPTER_MOTIFS.items():
        lines.append(f'  {json.dumps(chapter, ensure_ascii=False)}: {json.dumps(motif)},')
    lines += ['});', '']
    with open(MODULE_PATH, 'w', encoding='utf-8', newline='\n') as handle:
        handle.write('\n'.join(lines))


def main():
    if not os.path.isfile(FONT_BOLD) or not os.path.isfile(FONT_REGULAR):
        raise SystemExit('Fontes Segoe UI não encontradas; execute no Windows.')
    phases = read_phases()
    os.makedirs(COVERS_DIR, exist_ok=True)
    os.makedirs(EVID_DIR, exist_ok=True)
    total = len(phases)
    for index, phase in enumerate(phases):
        target = os.path.join(COVERS_DIR, f'{phase[0]}.webp')
        draw_cover(phase, index, total).save(target, 'WEBP', quality=88, method=6, exact=True)

    by_id = {phase[0]: (phase[1], phase[2]) for phase in phases}
    missing = [phase_id for phase_id in CONTACT_IDS if phase_id not in by_id]
    if missing:
        raise SystemExit(f'IDs de contato inexistentes: {missing}')
    sheet = contact_sheet([os.path.join(COVERS_DIR, f'{phase_id}.webp') for phase_id in CONTACT_IDS], by_id)
    sheet.save(os.path.join(EVID_DIR, 'covers-contato.png'), 'PNG', optimize=True)
    write_module(phases)
    print(f'capas={total} contato={len(CONTACT_IDS)} capitulos={len(CHAPTER_MOTIFS)}')


if __name__ == '__main__':
    main()
