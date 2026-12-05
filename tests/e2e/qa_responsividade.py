"""QA de responsividade ampliada (11 resolucoes, 3 telas, pt/en/es)."""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)

SIZES = [(320, 568), (360, 800), (390, 844), (430, 932), (768, 1024),
         (1024, 768), (1280, 720), (1366, 768), (1440, 900), (1920, 1080), (2560, 1440)]

with sync_playwright() as p:
    browser = p.chromium.launch()
    fails, n = [], 0
    for lang in ('pt', 'en', 'es'):
        for w, h in SIZES:
            page = browser.new_page(locale='pt-BR', viewport={'width': w, 'height': h})
            console = []
            page.on('pageerror', lambda e: console.append(str(e)))
            page.goto(f'{BASE}/index.html')
            page.evaluate(f"localStorage.setItem('onair-lang','{lang}')")
            page.reload()
            page.wait_for_timeout(250)
            for view in ('home', 'fases', 'bancada'):
                if view == 'fases':
                    page.evaluate("document.getElementById('bFases')?.click()")
                elif view == 'bancada':
                    page.evaluate("document.querySelector('[data-play=\"f0-tutorial\"]')?.click()")
                    page.evaluate("document.getElementById('bStart')?.click()")
                page.wait_for_timeout(120)
                width = page.evaluate('document.documentElement.scrollWidth')
                n += 1
                if width > w + 1:
                    fails.append(f'{lang} {w}x{h} {view}: scrollWidth={width}')
            if console:
                fails.append(f'{lang} {w}x{h}: ' + ' | '.join(console[:2]))
            if (w, h) == (390, 844) and lang == 'en':
                page.screenshot(path=os.path.join(OUT, 'responsividade-en-390.png'), full_page=True)
            page.close()
    browser.close()

for f in fails:
    print('FALHA', f)
print(f'{n - len(fails)}/{n} verificações de responsividade OK')
sys.exit(1 if fails else 0)
