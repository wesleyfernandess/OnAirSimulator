"""QA de desempenho leve em páginas-chave (P8).

Mede FPS real com requestAnimationFrame por 3 s, erros de console e, quando
disponível, heap do Chrome via performance.memory. Não generaliza hardware.
Uso: python tests/e2e/qa_desempenho.py (QA_PORT ou homologacao/server.port).
"""
import json, os, sys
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
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def measure(page):
    return page.evaluate("""async () => {
      const frames = [];
      const start = performance.now();
      let last = start;
      await new Promise(resolve => {
        const step = (t) => {
          frames.push(t - last); last = t;
          if (t - start < 3000) requestAnimationFrame(step); else resolve();
        };
        requestAnimationFrame(step);
      });
      const avg = frames.reduce((s,x)=>s+x,0)/frames.length;
      const sorted = frames.slice().sort((a,b)=>a-b);
      const p95 = sorted[Math.floor(sorted.length*0.95)];
      const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null;
      return { frames: frames.length, fps: Math.round(1000/avg), p95: Math.round(p95*100)/100, heapMb: mem,
               ua: navigator.userAgent, size: innerWidth + 'x' + innerHeight };
    }""")


PAGES = [
    ('jogo', '/index.html'),
    ('operação', '/operacao/index.html'),
    ('estações', '/operacao/estacoes.html'),
]

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(f'{m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    report = {}
    for name, path in PAGES:
        page.goto(f'{BASE}{path}')
        page.wait_for_timeout(900)
        m = measure(page)
        report[name] = m
        check(f'{name}: mediu quadros', m['frames'] > 20, str(m['frames']))
        check(f'{name}: FPS médio >= 30', m['fps'] >= 30, str(m['fps']))
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    with open(os.path.join(OUT, 'desempenho.json'), 'w', encoding='utf-8') as fh:
        json.dump({'checks': RESULTS, 'console': CONSOLE, 'measurements': report}, fh, ensure_ascii=False, indent=2)
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; relatório em {OUT}')
sys.exit(1 if falhas else 0)
