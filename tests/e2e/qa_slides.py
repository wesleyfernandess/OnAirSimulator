"""QA end-to-end dos slides de formação (Playwright, sem dependências extras).

Uso:
  QA_BASE=http://127.0.0.1:8090 python tests/e2e/qa_slides.py
Se QA_BASE não é definido, usa homologacao/server.port (quando existir) ou 8080.
A página padrão é /index.html; com QA_PAGE=/_verify/fixture/index.html roda o fixture isolado.
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT_FILE = os.path.join(ROOT, 'homologacao', 'server.port')
if os.environ.get('QA_BASE'):
    BASE = os.environ['QA_BASE'].rstrip('/')
else:
    port = os.environ.get('QA_PORT')
    if not port and os.path.exists(PORT_FILE):
        with open(PORT_FILE, encoding='utf-8') as fh:
            port = fh.read().strip()
    BASE = f'http://127.0.0.1:{port or 8080}'
PAGE = os.environ.get('QA_PAGE', '/index.html')
R = []
E = []


def check(name, ok, info=''):
    R.append(bool(ok))
    print(('OK    ' if ok else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def reset_lang(page, code='pt'):
    page.evaluate("(c) => localStorage.setItem('onair-idioma-v1', c)", code)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_timeout(150)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 900})
    page.on('pageerror', lambda exc: E.append(str(exc)))
    page.goto(BASE + PAGE, wait_until='domcontentloaded')
    page.evaluate("document.querySelectorAll('.modal.show').forEach((m) => m.classList.remove('show'))")
    reset_lang(page, 'pt')

    page.evaluate("import('/src/ui/slides.js')")
    page.wait_for_timeout(150)
    keys = page.evaluate('window.OnAirSlides.keys()')
    check('12 slides disponíveis', len(keys) == 12, str(len(keys)))
    check('dados não dependem de vídeo externo', page.evaluate(
        "import('/src/data/slides.js').then(m => Object.values(m.SLIDES).every(s => s.video === null && s.frames.length >= 3))"))

    reg = page.evaluate('window.OnAirSlides.registration()')
    has_hub = page.evaluate('!!globalThis.onairFormationHub')
    if has_hub:
        listed = page.evaluate("globalThis.onairFormationHub.modules().some(m => m.id === 'slides')")
        check('registrado no hub', listed or reg['registered'], str(reg))
    else:
        check('launcher próprio sem hub', page.locator('#bSlides').count() == 1 and reg['inRegistry'], str(reg))

    page.evaluate("window.OnAirSlides.open('camera')")
    page.wait_for_timeout(100)
    check('modal abre', page.locator('#onair-slides.show').count() == 1)
    check('quadro inicial', page.evaluate('window.OnAirSlides.index()') == 0)
    check('título usa o dicionário', page.locator('#oslTitle').inner_text().strip().endswith('Câmera'))
    total = page.evaluate('window.OnAirSlides.frames().length')
    page.click('#oslNext')
    check('botão próxima avança', page.evaluate('window.OnAirSlides.index()') == 1)
    page.keyboard.press('ArrowLeft')
    check('seta volta', page.evaluate('window.OnAirSlides.index()') == 0)
    page.locator('#oslDots button').last.click()
    check('dot vai ao último quadro', page.evaluate('window.OnAirSlides.index()') == total - 1)
    page.keyboard.press('Escape')
    check('Escape fecha', page.locator('#onair-slides.show').count() == 0)

    # Abertura pelo launcher também funciona quando não há hub.
    if not has_hub:
        check('launcher existe sem hub', page.locator('#bSlides').count() == 1)
        page.evaluate("window.OnAirSlides.open('camera')")
        check('launcher abre o modal', page.locator('#onair-slides.show').count() == 1)
        page.evaluate('window.OnAirSlides.close()')

    # Tradução: o texto visível muda com o idioma salvo na main.
    reset_lang(page, 'en')
    page.evaluate("import('/src/ui/slides.js')")
    page.evaluate("window.OnAirSlides.open('camera')")
    page.wait_for_timeout(100)
    check('título em inglês', 'Camera' in page.locator('#oslTitle').inner_text()
          and 'Câmera' not in page.locator('#oslTitle').inner_text())
    check('texto do quadro em inglês', 'camera' in page.locator('#oslFrameText').inner_text().lower()
          and 'câmera' not in page.locator('#oslFrameText').inner_text().lower())
    page.evaluate('window.OnAirSlides.close()')

    # Registro via hub explícito (fake hub instalado antes do módulo).
    page2 = browser.new_page()
    page2.on('pageerror', lambda exc: E.append(str(exc)))
    page2.add_init_script("globalThis.onairFormationHub = { register: (m) => { (globalThis.__hub = globalThis.__hub || []).push(m); } };")
    page2.goto(BASE + PAGE, wait_until='domcontentloaded')
    page2.evaluate("import('/src/ui/slides.js')")
    page2.wait_for_timeout(100)
    check('hub.register chamado', page2.evaluate('window.OnAirSlides.registration().registered')
          and page2.evaluate("(globalThis.__hub || []).some(m => m.id === 'slides') || (globalThis.onairFormationModules || []).some(m => m.id === 'slides')"))
    check('launcher removido com hub', page2.locator('#bSlides').count() == 0)
    check('sem erro de página', not E, ' | '.join(E[:2]))

    browser.close()

print(f'\n{sum(R)}/{len(R)} verificações OK')
sys.exit(0 if all(R) else 1)
