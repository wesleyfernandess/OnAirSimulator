import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    check('botao unico de formacao', pg.locator('#bFormacao').count() == 1 and pg.is_visible('#bFormacao'))
    for legacy in ['#bAcademy', '#bSos']:
        if pg.locator(legacy).count():
            check(f'launcher legado {legacy} oculto', not pg.is_visible(legacy))
    pg.click('#bFormacao'); pg.wait_for_timeout(150)
    check('menu de formacao abre', pg.locator('#formationMenu').count() == 1)
    entries = pg.locator('#formationMenu button[data-formation]').count()
    expected = pg.evaluate("[!!globalThis.onairAcademy, !!globalThis.onairSos, !!globalThis.onairTutorial].filter(Boolean).length")
    check('modulos disponiveis listados', entries == expected, f'{entries}/{expected}')
    if entries:
        pg.locator('#formationMenu button[data-formation]').first.click(); pg.wait_for_timeout(200)
        check('modulo abre pelo menu', pg.locator('.modal.show').count() >= 1)
        pg.evaluate("globalThis.onairFormationHub.close()")
    else:
        check('estado vazio traduzido', pg.locator('#formationMenu').inner_text().find('Nenhum') >= 0)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    check('Escape fecha o menu', pg.locator('#formationMenu').count() == 0)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
