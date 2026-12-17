"""QA da campanha C4–C6 (cards, briefing e catálogo) com Playwright/Chromium.

Uso: python tests/e2e/qa_campaign_c4_c6.py
Porta: QA_PORT=<porta> ou homologacao/server.port (padrão 8080).
Screenshots em homologacao/evidencias/. Imprime OK/FALHA e termina com 1 se houver falha.
"""
import json, os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
PORT = PORT or '8080'
BASE = f'http://127.0.0.1:{PORT}/'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)

RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


# XP 5.000 => nível 21: libera C4 (9), C5 (12) e C6 (15). Fases anteriores marcadas como vistas.
PASSED = ['f1-forum', 'f2-podcast', 'f3-culto', 'f4-culto-completo', 'f5-show', 'f6-futsal', 'f7-webinar']
C4C6 = ['c4-show-acustico', 'c5-podcast-plateia', 'c6-treinamento-encoder']
CAREER = {
    'version': 2, 'xp': 5000, 'money': 0, 'cards': 1,
    'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in PASSED + C4C6},
}

TITLES = [
    'Show acústico com PA e gravador',
    'Podcast ao vivo com plateia',
    'Treinamento corporativo com encoder separado',
]
BRIEF_HINTS = [
    ('show acústico', 'gravador'),
    ('podcast ao vivo', 'plateia'),
    ('treinamento corporativo', 'encoder'),
]

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(BASE)
    page.wait_for_timeout(500)
    page.evaluate("(c) => localStorage.setItem('onair-carreira-v1', JSON.stringify(c));", CAREER)
    page.reload()
    page.wait_for_timeout(700)

    if not page.locator('#fases.show').count():
        page.evaluate("document.getElementById('bFases').click()")
        page.wait_for_selector('#fases.show')
        page.wait_for_timeout(250)

    fases = page.inner_text('#fasesBody')
    for title in TITLES:
        check(f'card C4–C6: {title}', title in fases)
    for cid in C4C6:
        check(f'jogável: {cid}', page.locator(f'[data-play="{cid}"]').count() == 1)
    page.screenshot(path=os.path.join(OUT, 'campaign-c4-c6-fases.png'), full_page=True)

    for cid, title, (needle1, needle2) in zip(C4C6, TITLES, BRIEF_HINTS):
        page.evaluate("(id) => document.querySelector(`[data-play='${id}']`).click()", cid)
        page.wait_for_selector('#brief.show')
        brief = page.inner_text('#brief').lower()
        check(f'{cid}: briefing abre com o título', title.lower() in brief)
        check(f'{cid}: briefing explica {needle1} e {needle2}', needle1 in brief and needle2 in brief)
        check(f'{cid}: briefing não mostra valor em $', '$ ' not in page.inner_text('#brief'))
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(350)
        check(f'{cid}: entra na bancada', cid[:2].upper() in page.inner_text('#phase'))
        check(f'{cid}: dificuldade disponível', not page.eval_on_selector('#bDiff', 'el => el.disabled'))
        catcount = page.inner_text('#catCount')
        check(f'{cid}: catálogo completo', 'equipamentos' in catcount and 'etapa' not in catcount)
        page.screenshot(path=os.path.join(OUT, f'campaign-c4-c6-{cid}.png'), full_page=True)
        page.evaluate("document.getElementById('bFases').click()")
        page.wait_for_selector('#fases.show')
        page.wait_for_timeout(200)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
