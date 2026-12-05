"""QA do inspetor técnico de equipamento.

Uso: python tests/e2e/qa_inspector.py (lê homologacao/server.port) ou QA_PORT=<porta>.
O teste depende da integração do coordenador: window.OnAirInspector precisa existir.
Enquanto o módulo não estiver importado no jogo, a suíte falha de forma explícita.
"""
import os
import sys
import json
import tempfile
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-inspector'))
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []

# Bancada de teste: câmera ativa pela tomada do local e HDMI indo para um monitor.
# O estado é instalado antes do jogo carregar, como um save real da fase.
BENCH = {
    'state': {
        'seq': 4,
        'mistakes': 0,
        'mistakeLog': [],
        'devices': [
            {'uid': 'local-tomada#1', 'type': 'local-tomada', 'x': 24, 'y': 24},
            {'uid': 'local-internet#1', 'type': 'local-internet', 'x': 24, 'y': 160},
            {'uid': 'cam-fixa#1', 'type': 'cam-fixa', 'x': 280, 'y': 24},
            {'uid': 'monitor#1', 'type': 'monitor', 'x': 280, 'y': 240},
        ],
        'cables': [
            {'id': 'qa-ac', 'from': {'uid': 'local-tomada#1', 'port': 'out-ac-1'},
             'to': {'uid': 'cam-fixa#1', 'port': 'in-ac-1'}, 'type': 'ac'},
            {'id': 'qa-hdmi', 'from': {'uid': 'cam-fixa#1', 'port': 'out-hdmi-1'},
             'to': {'uid': 'monitor#1', 'port': 'in-hdmi-1'}, 'type': 'hdmi'},
        ],
    },
    'seen': True,
    'difficulty': 'normal',
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def finish(browser=None):
    if browser is not None:
        browser.close()
    falhas = [r for r in RESULTS if not r[0]]
    summary = {
        'suite': 'inspector',
        'pass': len(RESULTS) - len(falhas),
        'fail': len(falhas),
        'checks': [{'ok': ok, 'name': name, 'info': info} for ok, name, info in RESULTS],
        'console': CONSOLE,
        'base': BASE,
        'note': 'Falha explícita até o coordenador importar src/ui/inspector.js no jogo.'
                if any(not ok and 'integrado' in name for ok, name, _ in RESULTS) else '',
    }
    with open(os.path.join(OUT, 'results.json'), 'w', encoding='utf-8') as fh:
        json.dump(summary, fh, ensure_ascii=False, indent=2)
    print(f'\n{summary["pass"]}/{len(RESULTS)} verificações OK; resultados em {OUT}')
    raise SystemExit(1 if falhas else 0)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.add_init_script(
        "localStorage.setItem('onair-fase-atual', 'f0-tutorial');"
        "localStorage.setItem('onair-bancada-f0-tutorial', %s);" % json.dumps(json.dumps(BENCH))
    )
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(600)

    integrado = page.evaluate("!!(window.OnAirInspector && typeof window.OnAirInspector.open === 'function')")
    check('módulo integrado: window.OnAirInspector.open existe', integrado,
          '' if integrado else 'importe src/ui/inspector.js no app.js (integração do coordenador)')
    if not integrado:
        check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        finish(browser)

    # 1) Ficha do modelo: sem uid, sem estado de bancada.
    page.evaluate("window.OnAirInspector.open({type:'cam-fixa'})")
    page.wait_for_selector('#onair-inspector.show', timeout=3000)
    text = page.inner_text('#onair-inspector')
    modo = page.evaluate("document.getElementById('onair-inspector').getAttribute('role')")
    check('abre o modal como diálogo acessível', modo == 'dialog', str(modo))
    check('mostra o nome do modelo', page.inner_text('#oixTitle') == 'Câmera de lente fixa', page.inner_text('#oixTitle'))
    check('mostra departamento, categoria e tier', 'Vídeo e Broadcast' in text and 'Câmeras' in text and 'Profissional' in text)
    check('mostra capacidade e preço', '0 entradas · 2 saídas' in text and '300' in text, text[:80])
    check('mostra descrição do catálogo', 'Camcorder com zoom embutido' in text)
    low = text.lower()
    check('agrupa portas por direção e tipo', 'entradas' in low and 'saídas' in low and 'sdi ×1' in low and 'hdmi ×1' in low and 'energia ×1' in low)
    check('modelo sem uid não inventa estado', page.locator('#oixState').count() == 0)
    page.keyboard.press('Tab')
    focused = page.evaluate("document.activeElement && document.activeElement.id")
    check('teclado alcança o botão de fechar', focused == 'oixClose', str(focused))
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)
    check('Escape fecha o inspetor', page.locator('#onair-inspector.show').count() == 0)

    # 2) Equipamento da bancada: estado ativo e conexões reais.
    page.evaluate("window.OnAirInspector.open({uid:'cam-fixa#1'})")
    page.wait_for_selector('#onair-inspector.show', timeout=3000)
    text = page.inner_text('#onair-inspector')
    check('uid abre a ficha do equipamento certo', 'Câmera de lente fixa' in text)
    check('mostra estado ativo da bancada', page.locator('#oixState[data-active="true"]').count() == 1 and 'Ativo na bancada' in text)
    low = text.lower()
    check('mostra conexões de entrada', 'entradas conectadas' in low and 'tomada do local' in low)
    check('mostra conexões de saída', 'saídas conectadas' in low and 'monitor 24"' in low)
    check('uid aparece no estado', 'cam-fixa#1' in text)
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)
    check('Escape fecha a ficha da bancada', page.locator('#onair-inspector.show').count() == 0)

    # 3) uid inexistente: sem erro e com aviso claro.
    page.evaluate("window.OnAirInspector.open({type:'cam-fixa', uid:'cam-fixa#99'})")
    page.wait_for_selector('#onair-inspector.show', timeout=3000)
    check('uid inexistente não quebra a ficha', 'Câmera de lente fixa' in page.inner_text('#onair-inspector'))
    check('uid inexistente avisa e mantém o modelo', page.locator('#oixNotFound').is_visible())
    page.mouse.click(5, 5)
    page.wait_for_timeout(120)
    check('clique no fundo fecha o inspetor', page.locator('#onair-inspector.show').count() == 0)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    finish(browser)
