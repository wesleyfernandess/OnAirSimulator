"""QA ponta a ponta do painel de planejamento técnico no hub de formação.

Abre o hub, clica em Planejamento, verifica planta SVG, visita técnica, listas de
materiais/cabos e observações em desktop e mobile, sem erro de console/página.
Uso: QA_PORT=8080 python3 tests/e2e/qa_planning_panel.py
"""
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(
    os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []


def check(name, cond, info=''):
    R.append(bool(cond))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


SEED = """async () => {
  const { referenceF1 } = await import('/src/data/solutions.js');
  const bench = referenceF1();
  localStorage.setItem('onair-fase-atual', 'f1-forum');
  localStorage.setItem('onair-bancada-f1-forum', JSON.stringify({
    state: { ...bench, seq: 30, mistakes: 0, mistakeLog: [] }, seen: true, difficulty: 'padrao'
  }));
  return bench.devices.length;
}"""


def dismiss(pg):
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")


def run(pg, label):
    errs_before = len(E)
    pg.goto(BASE + '/index.html', wait_until='domcontentloaded')
    pg.wait_for_timeout(450)
    dismiss(pg)
    devices = pg.evaluate(SEED)
    pg.reload(wait_until='domcontentloaded')
    pg.wait_for_timeout(450)
    dismiss(pg)
    check(f'{label}: bancada semeada', devices > 5, f'{devices} dispositivos')

    check(f'{label}: hub disponível', pg.locator('#bFormacao').count() == 1 and pg.is_visible('#bFormacao'))
    check(f'{label}: sem launcher próprio', pg.locator('#bPlanning').count() == 0)
    pg.click('#bFormacao')
    pg.wait_for_timeout(150)
    check(f'{label}: menu do hub abre', pg.locator('#formationMenu').count() == 1)
    entry = pg.locator('#formationMenu button[data-formation="planning"]')
    check(f'{label}: entrada Planejamento no menu', entry.count() == 1)
    if not entry.count():
        pg.keyboard.press('Escape')
        return
    entry.click()
    pg.wait_for_timeout(250)

    panel = pg.locator('#planningPanel')
    check(f'{label}: painel de planejamento abre', panel.count() == 1 and panel.is_visible())
    svg = pg.locator('#planningPanel [data-testid="planning-floorplan"]')
    check(f'{label}: planta 2D SVG', svg.count() == 1)
    check(f'{label}: 11 zonas na planta', pg.locator('#planningPanel [data-zone]').count() == 11)
    check(f'{label}: dispositivos na planta', pg.locator('#planningPanel [data-device]').count() == devices)
    check(f'{label}: cabos na planta', pg.locator('#planningPanel [data-cable]').count() > 0)
    check(f'{label}: visita técnica (9 pontos)', pg.locator('#planningPanel [data-visit-point]').count() == 9)
    check(f'{label}: lista de materiais', pg.locator('#planningPanel [data-testid="planning-materials"] [data-material]').count() == devices)
    check(f'{label}: lista de cabos', pg.locator('#planningPanel [data-testid="planning-cables"] [data-cable-row]').count() > 0)
    check(f'{label}: observações', pg.locator('#planningPanel [data-testid="planning-notes"]').count() == 1)

    pg.click('#planningCheck')
    pg.wait_for_timeout(100)
    check(f'{label}: validação da visita responde', '0 de 9' in pg.locator('#planningScore').inner_text()
          or '0 of 9' in pg.locator('#planningScore').inner_text()
          or '0 de 9' in pg.locator('#planningScore').inner_text())
    pg.click('#pClose')
    pg.wait_for_timeout(100)
    check(f'{label}: painel fecha', pg.locator('#planningPanel.show').count() == 0)
    check(f'{label}: sem erro de página/console', len(E) == errs_before, ' | '.join(E[errs_before:][:2]))


with sync_playwright() as p:
    browser = p.chromium.launch()
    for label, viewport in [('desktop', {'width': 1440, 'height': 900}),
                            ('mobile', {'width': 390, 'height': 844})]:
        pg = browser.new_page(locale='pt-BR', viewport=viewport)
        pg.on('pageerror', lambda e: E.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: E.append('console: ' + m.text) if m.type == 'error' else None)
        try:
            run(pg, label)
        except Exception as exc:  # noqa: BLE001 - falha vira verificacao vermelha
            check(f'{label}: execução sem exceção', False, str(exc)[:160])
        pg.close()
    browser.close()

print(f'\n{sum(R)}/{len(R)} verificações OK')
sys.exit(0 if all(R) else 1)
