"""QA do painel de recordes e certificações.

Uso: python tests/e2e/qa_records.py (lê homologacao/server.port) ou QA_PORT=<porta>.
O teste depende da integração do coordenador: window.OnAirRecords precisa existir.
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
OUT = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-records'))
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []

CAREER = {
    'version': 2,
    'xp': 550,
    'money': 1200,
    'cards': 1,
    'phases': {
        'f1-forum': {'bestStars': 3, 'bestProfit': 900, 'plays': 2},
        'f2-podcast': {'bestStars': 2, 'bestProfit': 400, 'plays': 1},
        'f7-webinar': {'bestStars': 3, 'bestProfit': 0, 'plays': 1},
    },
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def finish(browser=None):
    if browser is not None:
        browser.close()
    falhas = [r for r in RESULTS if not r[0]]
    summary = {
        'suite': 'records',
        'pass': len(RESULTS) - len(falhas),
        'fail': len(falhas),
        'checks': [{'ok': ok, 'name': name, 'info': info} for ok, name, info in RESULTS],
        'console': CONSOLE,
        'base': BASE,
        'note': 'Falha explícita até o coordenador importar src/ui/records.js no jogo.'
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
        "localStorage.setItem('onair-carreira-v1', %s);" % json.dumps(json.dumps(CAREER))
    )
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(600)

    integrado = page.evaluate("!!(window.OnAirRecords && typeof window.OnAirRecords.open === 'function')")
    check('módulo integrado: window.OnAirRecords.open existe', integrado,
          '' if integrado else 'importe src/ui/records.js no app.js (integração do coordenador)')
    if not integrado:
        check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        finish(browser)

    # 1) Fallback: carreira salva em localStorage + ALL_PHASES + certificações padrão.
    page.evaluate("window.OnAirRecords.open()")
    page.wait_for_selector('#onair-records.show', timeout=3000)
    text = page.inner_text('#onair-records')
    check('abre o painel como diálogo acessível', page.evaluate("document.getElementById('onair-records').getAttribute('role')") == 'dialog')
    check('total de estrelas somado da carreira', page.inner_text('[data-stat="stars"]') == '8', page.inner_text('[data-stat="stars"]'))
    check('fases concluídas contadas', page.inner_text('[data-stat="phases"]') == '3', page.inner_text('[data-stat="phases"]'))
    check('melhor lucro entre as fases', '900' in page.inner_text('[data-stat="profit"]'), page.inner_text('[data-stat="profit"]'))
    check('nível derivado do XP', page.inner_text('[data-stat="level"]') == '3', page.inner_text('[data-stat="level"]'))
    check('certificação obtida aparece como Obtida', page.locator('[data-cert="fundamentos-live"][data-state="earned"]').count() == 1)
    check('certificação obtida mostra 3 de 3 fases', '3 de 3 fases' in page.inner_text('[data-cert="fundamentos-live"]'))
    check('certificação pendente aparece como Pendente', page.locator('[data-cert="montagem-basica"][data-state="pending"]').count() == 1)
    check('certificação pendente lista o que falta', 'Faltam:' in page.inner_text('[data-cert="montagem-basica"]'))
    check('próximos marcos têm mais de um item', page.locator('#orcMilestones li').count() >= 2, str(page.locator('#orcMilestones li').count()))
    check('próximo marco cita o próximo nível', 'Nível 4' in page.inner_text('#orcMilestones'))
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)
    check('Escape fecha o painel', page.locator('#onair-records.show').count() == 0)

    # 2) Contrato `data`: carreira, fases e certificações injetadas vencem o localStorage.
    page.evaluate("""window.OnAirRecords.open({
        career: { version: 2, xp: 0, money: 0, cards: 1, phases: {
            'qa-fase': { bestStars: 1, bestProfit: 50, plays: 1 }
        } },
        phases: [{ id: 'qa-fase', title: 'Fase de teste' }],
        certifications: [{ id: 'qa-cert', name: 'Certificado de teste', desc: 'Teste', phases: ['qa-fase'] }]
    })""")
    page.wait_for_selector('#onair-records.show', timeout=3000)
    check('data injetado controla as estrelas', page.inner_text('[data-stat="stars"]') == '1', page.inner_text('[data-stat="stars"]'))
    check('data injetado controla as fases', page.inner_text('[data-stat="phases"]') == '1')
    check('data injetado controla as certificações', page.locator('[data-cert="qa-cert"][data-state="earned"]').count() == 1)
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)

    # 3) Carreira nova: estado vazio claro, sem inventar progresso.
    page.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:2,xp:0,money:0,cards:1,phases:{}}))")
    page.evaluate("window.OnAirRecords.open()")
    page.wait_for_selector('#onair-records.show', timeout=3000)
    check('carreira nova mostra estado vazio', page.locator('#orcEmpty').is_visible())
    check('estado vazio explica que nenhuma fase foi concluída', 'Nenhuma fase concluída ainda' in page.inner_text('#orcEmpty'))
    check('carreira nova zera estrelas e fases', page.inner_text('[data-stat="stars"]') == '0' and page.inner_text('[data-stat="phases"]') == '0')
    check('carreira nova não inventa certificação obtida', page.locator('[data-cert][data-state="earned"]').count() == 0)
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)

    # 4) Sem carreira salva: mensagem própria, também sem erro.
    page.evaluate("localStorage.removeItem('onair-carreira-v1')")
    page.evaluate("window.OnAirRecords.open()")
    page.wait_for_selector('#onair-records.show', timeout=3000)
    check('sem carreira mostra aviso claro', page.locator('#orcEmpty').is_visible() and 'Nenhuma carreira encontrada' in page.inner_text('#orcEmpty'))
    check('sem carreira mantém o painel utilizável', 'Próximos marcos' in page.inner_text('#onair-records'))
    page.mouse.click(5, 5)
    page.wait_for_timeout(120)
    check('clique no fundo fecha o painel', page.locator('#onair-records.show').count() == 0)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    finish(browser)
