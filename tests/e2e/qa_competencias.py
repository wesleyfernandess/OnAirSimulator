"""QA das avaliações por capítulo (CAM-07) e da UI de competências.

Uso: QA_PORT=8080 python tests/e2e/qa_competencias.py
Lê homologacao/server.port quando QA_PORT não é definido. Se a porta estiver
livre, sobe um http.server só para o teste e encerra ao final. A UI é montada
num harness próprio: não depende de mudanças em index.html/app.js.
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []
SERVER = None


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def server_ok(port):
    try:
        return urllib.request.urlopen(f'http://127.0.0.1:{port}/index.html', timeout=2).status == 200
    except Exception:
        return False


def port_or_start():
    port = os.environ.get('QA_PORT')
    if not port:
        path = os.path.join(ROOT, 'homologacao', 'server.port')
        if os.path.exists(path):
            port = open(path, encoding='utf-8').read().strip()
    if port and server_ok(port):
        return port, None
    if port:
        proc = subprocess.Popen([sys.executable, '-m', 'http.server', str(port)], cwd=ROOT,
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(40):
            if server_ok(port):
                return port, proc
            time.sleep(0.1)
        proc.terminate()
        print(f'Servidor na porta {port} não respondeu.')
        sys.exit(2)
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)


MOUNT = """async () => {
  const mod = await import('/src/ui/assessments.js');
  const host = document.createElement('div');
  host.style.cssText = 'position:relative;z-index:1';
  document.body.appendChild(host);
  window.__qa = mod.mountAssessments({ doc: document, win: window, storage: localStorage, host });
  const chapters = [...document.querySelectorAll('#onair-assessments [data-ass-chapter]')]
    .map(b => b.getAttribute('data-ass-chapter'));
  const counts = {};
  for (const id of chapters) {
    window.__qa.select(id);
    counts[id] = document.querySelectorAll('#onair-assessments [data-ass-criterion]').length;
  }
  window.__qa.select('diagnostico');
  return { root: !!document.getElementById('onair-assessments'), chapters, counts,
           externals: window.OnAirAssessments ? window.OnAirAssessments.chapters().length : 0 };
}"""

PORT, SERVER = port_or_start()
BASE = f'http://127.0.0.1:{PORT}'
HARNESS = f'{BASE}/__competencias_harness.html'
HARNESS_HTML = ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
                '<title>Competências QA</title></head><body></body></html>')

SEED_CAREER = {
    'version': 2, 'xp': 300, 'money': 0, 'cards': 1,
    'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in [
        'f0-tutorial', 'f0-08-avaliacao', 'b2-reuniao', 'f1-forum']},
    'cut': {'passed': True, 'bestPct': 90, 'scored': 12},
}
SEED_QUIZ = {
    'version': 1,
    'answers': {f'q{i:02d}': {'ok': True, 'tries': 1} for i in range(1, 53)},
    'skills': {}, 'attempts': 52, 'correct': 52,
}

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.route(HARNESS, lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=HARNESS_HTML))
        page.goto(HARNESS)
        page.evaluate("""({ career, quiz }) => {
          localStorage.setItem('onair-quiz-v1', JSON.stringify(quiz));
          localStorage.setItem('onair-carreira-v1', JSON.stringify(career));
        }""", {'career': SEED_CAREER, 'quiz': SEED_QUIZ})

        mounted = page.evaluate(MOUNT)
        check('módulo de avaliações importa e monta sem tocar na raiz', mounted['root'])
        check('dez capítulos aparecem na lista', len(mounted['chapters']) == 10, str(len(mounted['chapters'])))
        check('gancho público expõe os mesmos capítulos', mounted['externals'] == 10, str(mounted['externals']))
        counts = mounted['counts']
        check('cada capítulo tem 3 a 6 critérios',
              all(3 <= n <= 6 for n in counts.values()),
              ', '.join(f'{k}:{v}' for k, v in counts.items()))
        check('critérios mostram origem motor/quiz',
              'motor' in page.inner_text('#onair-assessments')
              or 'quiz' in page.inner_text('#onair-assessments'))
        check('cargo aparece no cabeçalho', 'Cargo:' in page.inner_text('#oaRole'),
              page.inner_text('#oaRole'))

        # Diagnóstico é inteiramente verificado pelo quiz; todas as respostas foram
        # semeadas como corretas, então a avaliação deve fechar e registrar competência.
        page.evaluate("document.getElementById('oaEvaluate').click()")
        page.wait_for_timeout(150)
        result = page.inner_text('#oaResult')
        check('avaliação concluída aparece no resultado',
              'competência registrada' in result or 'já conquistada' in result, result)
        saved = page.evaluate("JSON.parse(localStorage.getItem('onair-carreira-v1'))")
        check('competência de diagnóstico foi salva', saved.get('competencies', {}).get('diagnostico') is True)
        check('avaliação tem nota, total e tentativa registrados',
              saved.get('assessments', {}).get('diagnostico', {}).get('passed') is True
              and saved['assessments']['diagnostico']['attempts'] >= 1)
        page.screenshot(path=os.path.join(OUT, 'avaliacoes-competencias.png'), full_page=True)

        # Uma nota baixa em outro capítulo não apaga a competência já conquistada.
        failed = page.evaluate("window.__qa.evaluate('fundamentos', {})")
        check('falha não marca competência como perdida', failed.get('passed') is False)
        saved2 = page.evaluate("JSON.parse(localStorage.getItem('onair-carreira-v1'))")
        check('competência anterior permanece após erro',
              saved2.get('competencies', {}).get('diagnostico') is True)
        check('nenhuma competência virou false', all(v is True for v in saved2.get('competencies', {}).values()))
        check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()

except Exception as exc:  # noqa: BLE001 - relatório de QA precisa ser explícito
    check('execução do QA sem exceção', False, repr(exc))
finally:
    if SERVER:
        SERVER.terminate()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
