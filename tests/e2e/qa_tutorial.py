import os, sys
from playwright.sync_api import sync_playwright, expect
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'onair-evidencias')
os.makedirs(OUT, exist_ok=True)
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_selector('#cat')
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_selector('#board .dev')
    # Baseline da campanha: capturada apos carregar a fase e ANTES do onboarding (250 ms) trocar a bancada.
    before = pg.locator('#board .dev').count()
    pg.evaluate("document.getElementById('bStart')?.click()")
    # Carreira nova: onboarding abre o tutorial automaticamente (ver career-onboarding.js).
    # Espera uma condicao observavel: painel aberto OU onboarding ja decidiu nao iniciar.
    try:
        pg.wait_for_function("!!document.getElementById('onair-tutorial') || !!localStorage.getItem('onair-onboarding-v1')", timeout=5000)
    except Exception:
        pass
    panel = pg.locator('#onair-tutorial')

    if pg.locator('#bFormacao').count():
        pg.click('#bFormacao')
        entry = pg.locator('#formationMenu [data-formation=tutorial]')
        try:
            expect(entry).to_have_count(1, timeout=5000)
        except Exception:
            pass
        check('tutorial registrado no hub', entry.count() == 1)
        if panel.count():
            # Ja aberto pelo onboarding: nunca clicar no item (isso alternaria e fecharia o painel).
            pg.keyboard.press('Escape')
            expect(panel).to_be_visible()
        else:
            entry.click()
            expect(panel).to_be_visible()
    else:
        check('botao proprio do tutorial', pg.locator('#bTutorial').count() == 1)
        if not panel.count():
            pg.click('#bTutorial')
            expect(panel).to_be_visible()

    check('painel do instrutor abre', panel.count() == 1)
    expect(panel).to_be_visible()
    check('primeira etapa A1', 'Energia primeiro' in panel.inner_text())
    check('destaque de porta', pg.locator('.port.tut-hi').count() >= 1)
    pg.screenshot(path=os.path.join(OUT, 'tutorial-a1.png'))

    pg.click('.port[data-uid="outlet#1"][data-port="out-ac-1"]')
    pg.click('.port[data-uid="cam#1"][data-port="in-ac-1"]')
    try:
        expect(pg.locator('#tutStatus')).to_contain_text('Conexão correta', timeout=5000)
    except Exception:
        pass
    check('acao real validada', 'Conexão correta' in pg.locator('#tutStatus').inner_text())
    pg.click('#tutNext')
    try:
        expect(panel).to_contain_text('lente', timeout=5000)
    except Exception:
        pass
    check('progressao para A2', 'lente' in panel.inner_text().lower())
    progress = pg.evaluate("JSON.parse(localStorage.getItem('onair-tutorial-v1')||'{}')")
    check('progresso salvo', progress.get('step', 0) >= 1, str(progress))
    pg.screenshot(path=os.path.join(OUT, 'tutorial-a2.png'))

    pg.click('#tutExit')
    try:
        expect(panel).to_have_count(0, timeout=5000)
    except Exception:
        pass
    check('painel fecha', panel.count() == 0)
    check('campanha restaurada', pg.locator('#board .dev').count() == before)
    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
