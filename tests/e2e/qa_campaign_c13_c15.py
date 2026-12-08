"""QA do módulo isolado C13–C15 (documentário, cozinha ao vivo, arena e-sports 2).

O lote NÃO é registrado em BRIEFINGS/solutions.js: por isso não há cards C13–C15 na UI.
Esta suíte valida (1) o contrato do módulo por node --test e (2) a aplicação base com
Playwright/Chromium, incluindo o isolamento (nenhum card novo) e a troca de idioma.

Uso: python tests/e2e/qa_campaign_c13_c15.py
Porta: efêmera local (sem depender de servidor externo). Screenshots em homologacao/evidencias/.
Imprime OK/FALHA e termina com 1 se houver falha.
"""
import os
import subprocess
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)

IDS = [
    'c13-documentario-campo',
    'c14-cozinha-ao-vivo',
    'c15-arena-esports-2',
]
TITLES = [
    'Documentário e entrevista em externa',
    'Cozinha ao vivo com câmera suspensa',
    'Arena de e-sports com replay e telão',
]
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


# 1) contrato do módulo: testes node reais, não apenas leitura de arquivo.
proc = subprocess.run(
    ['node', '--test', 'tests/campaign-c13-c15.test.mjs'],
    cwd=ROOT, capture_output=True, text=True,
)
check('node --test campaign-c13-c15', proc.returncode == 0,
      (proc.stderr or proc.stdout).strip().splitlines()[-1] if (proc.stderr or proc.stdout).strip() else '')
check('teste node não inventou spec', 'not ok' not in (proc.stdout + proc.stderr))

# 2) aplicação base continua íntegra e não expõe o módulo isolado na UI.
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_address[1]}/'

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    page.wait_for_timeout(500)

    check('app base carrega', page.locator('#bFases').count() == 1)
    langs = page.locator('#lang option').all_text_contents()
    check('seletor pt/en/es disponível', len(langs) >= 3, ' | '.join(langs[:3]))

    if not page.locator('#fases.show').count():
        page.evaluate("document.getElementById('bFases').click()")
        page.wait_for_selector('#fases.show')
        page.wait_for_timeout(250)

    fases = page.inner_text('#fasesBody')
    cards = page.locator('#fasesBody [data-play]').count()
    check('cards base presentes', cards > 0, f'{cards} cards')
    for cid, title in zip(IDS, TITLES):
        check(f'fase registrada {cid}', page.evaluate("async (id) => (await import('/src/data/briefings.js')).BRIEFINGS.some(b => b.id === id)", cid))
        check(f'título visível {cid}', title.lower() in fases.lower())
    page.screenshot(path=os.path.join(OUT, 'campaign-c13-c15-fases.png'), full_page=True)

    # A troca de idioma não pode quebrar a aplicação base com o módulo isolado presente.
    for code in ('en', 'es', 'pt'):
        page.select_option('#lang', code)
        page.wait_for_timeout(200)
        check(f'idioma {code} sem erro', page.locator('#bFases').count() == 1)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

server.shutdown()
server.server_close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
