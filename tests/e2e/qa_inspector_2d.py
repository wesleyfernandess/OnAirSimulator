import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT_FILE = os.path.join(ROOT, 'homologacao', 'server.port')
PORT = os.environ.get('QA_PORT') or (open(PORT_FILE, encoding='utf-8').read().strip() if os.path.exists(PORT_FILE) else '8080')
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''), flush=True)

# Save antigo (sem `difficulty`, sem histórico de encaixes): a ficha lê o estado vivo migrado.
OLD_SAVE = {"state": {"devices": [
    {"uid": "local-tomada#1", "type": "local-tomada", "x": 24, "y": 24},
    {"uid": "local-internet#2", "type": "local-internet", "x": 24, "y": 120},
    {"uid": "cam-fixa#3", "type": "cam-fixa", "x": 260, "y": 24}], "cables": []}, "seen": True}
EXPECT = {
    'pt': ['Câmera de lente fixa', 'Câmera', 'Sem energia', 'Papéis no jogo'],
    'en': ['Fixed-lens camera', 'Camera', 'No power', 'Roles in the game'],
    'es': ['Cámara de lente fija', 'Cámara', 'Sin energía', 'Roles en el juego'],
}
with sync_playwright() as p:
    b = p.chromium.launch()
    for lang in ('pt', 'en', 'es'):
        pg = b.new_page(locale=lang, viewport={'width': 1440, 'height': 900})
        pg.on('pageerror', lambda e: E.append(str(e)))
        pg.add_init_script(f"localStorage.setItem('onair-idioma-v1','{lang}');"
                           f"localStorage.setItem('onair-bancada-f1-forum', {json.dumps(json.dumps(OLD_SAVE))})")
        pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
        pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
        pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
        pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(300)
        check(f'[{lang}] save antigo carrega o card', pg.locator('#board .dev[data-uid="cam-fixa#3"]').count() == 1)
        info = pg.locator('#board .dev[data-uid="cam-fixa#3"] .info')
        check(f'[{lang}] botão de inspeção existe', info.count() == 1)
        hd = pg.evaluate("Math.round(document.querySelector('#board .dev[data-uid=\"cam-fixa#3\"] .hd').getBoundingClientRect().height)")
        box = pg.evaluate("()=>{const r=document.querySelector('#board .dev .info').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]}")
        check(f'[{lang}] cabeçalho do card em 45 px', hd == 45, hd)
        check(f'[{lang}] ícone info 26x26', box == [26, 26], box)
        info.click(); pg.wait_for_timeout(250)
        check(f'[{lang}] inspector abre', pg.locator('#onair-inspector.show').count() == 1)
        text = pg.inner_text('#onair-inspector')
        flat = ' '.join(text.split())
        for expected in EXPECT[lang]:
            check(f'[{lang}] ficha traduzida: {expected}', expected in flat)
        check(f'[{lang}] sem uid interno', 'uid:' not in flat and 'cam-fixa#' not in flat)
        check(f'[{lang}] sem rótulo cru "fixo do local"', 'fixo do local' not in flat)
        note = 'frente/traseira' if lang == 'pt' else 'front/rear' if lang == 'en' else 'delantera/trasera'
        check(f'[{lang}] nota de portas aparece 1x', flat.count(note) == 1, flat.count(note))
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        check(f'[{lang}] Escape fecha', pg.locator('#onair-inspector.show').count() == 0)
        info.click(); pg.wait_for_timeout(150)
        pg.locator('#oixClose').click(); pg.wait_for_timeout(150)
        check(f'[{lang}] botão fecha', pg.locator('#onair-inspector.show').count() == 0)
        pg.close()
    pg = b.new_page(locale='en-US', viewport={'width': 390, 'height': 844})
    pg.add_init_script("localStorage.setItem('onair-idioma-v1','en')")
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(200)
    pg.locator('#board .dev.fixed .info').first.click(); pg.wait_for_timeout(250)
    over = pg.evaluate("()=>{const s=document.getElementById('oixSheet');return [s.scrollWidth,s.clientWidth,document.documentElement.scrollWidth,innerWidth]}")
    check('[390] ficha sem estouro horizontal', over[0] <= over[1] + 1 and over[2] <= over[3] + 1, over)
    check('sem erro de página', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificações OK')
sys.exit(0 if all(R) else 1)
