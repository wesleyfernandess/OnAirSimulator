import os, sys
from playwright.sync_api import sync_playwright, expect
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_selector('#cat')
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_selector('#board .dev')
    pg.evaluate("document.getElementById('bStart')?.click()")
    item = pg.locator('#cat .item[data-add=cam-mirrorless]')
    try:
        expect(item).to_have_count(1, timeout=5000)
    except Exception:
        pass
    check('catalogo possui camera mirrorless', item.count() == 1)
    item.click()
    # Alvo correto: o cartao da camera recem-adicionada. O primeiro `.eq-slots` da bancada
    # pertence a `cam#1` (2 slots) e fica parcialmente coberto pelo cartao de `mirror#1`.
    card = pg.locator('#board .dev[data-uid^="cam-mirrorless#"]')
    slots = card.locator('.eq-slots')
    try:
        expect(slots).to_have_count(1, timeout=5000)
    except Exception:
        pass
    check('slots aparecem no card', slots.count() >= 1, str(slots.count()))
    eq = slots.locator('.eq-slot')
    try:
        expect(eq).to_have_count(3, timeout=5000)
    except Exception:
        pass
    check('camera incompleta mostra 3 slots', eq.count() == 3, str(eq.count()))
    first = eq.first
    expect(first).to_be_visible()
    first.click()
    # Condicao observavel de preenchimento, sem sleep fixo.
    pg.wait_for_function("document.querySelectorAll('#board .dev .eq-slot.filled').length >= 1", timeout=5000)
    check('slot preenchido ao clicar', pg.locator('#board .dev .eq-slot.filled').count() >= 1)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
