"""QA do Editor P6: abrir, validar, exportar/importar, prévia da referência,
testar cenário sem mexer na carreira, templates, permissões, mobile e console.

Uso: python tests/e2e/qa_editor.py
Lê homologacao/server.port (ou QA_PORT); se o servidor não estiver no ar, sobe
um http.server local somente para o teste e o encerra no final.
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


def port_or_start():
    port = os.environ.get('QA_PORT')
    if not port:
        path = os.path.join(ROOT, 'homologacao', 'server.port')
        if os.path.exists(path):
            port = open(path, encoding='utf-8').read().strip()
    if port and server_ok(port):
        return port, None
    if port:
        process = subprocess.Popen([sys.executable, '-m', 'http.server', str(port)], cwd=ROOT,
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(40):
            if server_ok(port):
                return port, process
            time.sleep(0.1)
        process.terminate()
        print(f'Servidor na porta {port} não respondeu.')
        sys.exit(2)
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)


def server_ok(port):
    try:
        return urllib.request.urlopen(f'http://127.0.0.1:{port}/index.html', timeout=2).status == 200
    except Exception:
        return False


MOUNT = """async ({ seed }) => {
  const editor = await import('/src/ui/editor.js');
  const schema = await import('/src/data/scenario-schema.js');
  const host = document.createElement('div');
  host.id = 'editorHost';
  document.body.appendChild(host);
  if (seed) localStorage.setItem('onair-carreira-v1', JSON.stringify(seed));
  window.__editor = editor.mountEditor({
    doc: document, win: window, storage: localStorage, host,
    onTest: (payload) => { window.__testPayload = payload; return 'recebido'; },
  });
  window.__scenario = schema.sampleScenario();
  window.__editor.setValue(window.__scenario);
  return { tabs: document.querySelectorAll('#onair-editor [data-ed-tab]').length,
           root: !!document.getElementById('onair-editor') };
}"""

PORT, SERVER = port_or_start()
BASE = f'http://127.0.0.1:{PORT}'
# Página de teste mínima, servida pelo próprio Playwright: o editor é autônomo,
# então não precisamos carregar index.html/app.js (que têm seus próprios recursos).
HARNESS = f'{BASE}/__editor_harness.html'
HARNESS_HTML = ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
                '<title>Editor QA</title></head><body></body></html>')
SEED = {'version': 2, 'xp': 999, 'money': 0, 'cards': 1, 'phases': {}}

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.route(HARNESS, lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=HARNESS_HTML))
        page.goto(HARNESS)
        page.wait_for_timeout(100)

        mounted = page.evaluate(MOUNT, {'seed': SEED})
        check('módulo do editor importa e monta sem tocar na raiz', mounted['root'])
        check('editor tem 4 abas', mounted['tabs'] == 4, str(mounted['tabs']))
        check('painel inicial visível', page.is_visible('#onair-editor [data-ed-panel="geral"]'))
        page.evaluate("document.querySelector('[data-ed-tab=\"requisitos\"]').click()")
        check('troca de aba funciona', page.is_visible('#onair-editor [data-ed-panel="requisitos"]')
              and not page.is_visible('#onair-editor [data-ed-panel="geral"]'))
        page.evaluate("document.querySelector('[data-ed-tab=\"geral\"]').click()")

        status = page.inner_text('#ed-status')
        check('cenário de exemplo valida em tempo real', 'válido' in status.lower(), status)
        page.fill('#ed-title', '')
        page.wait_for_timeout(80)
        invalid = page.inner_text('#ed-status')
        check('título vazio gera erro imediato', 'problema' in invalid.lower(), invalid)
        check('erros são listados', page.locator('#ed-errors li').count() >= 1)
        page.fill('#ed-title', 'Cenário QA')
        page.wait_for_timeout(80)
        check('correção restaura validade', 'válido' in page.inner_text('#ed-status').lower())

        page.fill('#ed-summary', '()=>alert(1)')
        page.wait_for_timeout(80)
        check('código arbitrário é rejeitado pela UI',
              'código' in page.inner_text('#ed-errors').lower())
        page.fill('#ed-summary', page.evaluate("window.__scenario.summary"))
        page.wait_for_timeout(80)
        check('resumo original volta a validar', 'válido' in page.inner_text('#ed-status').lower())

        preview = page.evaluate("window.__editor.preview()")
        check('prévia da referência passa no motor', preview.get('ok') and preview.get('allOk'),
              str(preview.get('reqs', [])[:1]))
        check('referência tira 3 estrelas', preview.get('stars') == 3, str(preview.get('stars')))
        check('findProblem não aponta problema', preview.get('problem') is None)
        check('prévia aparece na tela', '3 estrelas' in page.inner_text('#ed-preview'))

        exported = page.evaluate("window.__editor.exportJson()")
        payload = json.loads(exported)
        check('exporta JSON completo', payload['id'] == 'f1-forum' and len(payload['requirements']) == 12)
        page.fill('#ed-title', 'Título temporário')
        imported = page.evaluate("(text) => window.__editor.importJson(text)", exported)
        check('importa JSON e restaura título', imported.get('ok') and page.input_value('#ed-title') == 'Cenário QA')
        rejected = page.evaluate("(text) => window.__editor.importJson(text)",
                                 json.dumps({**payload, 'summary': 'function bad() {}'}))
        check('importação com código é recusada', not rejected.get('ok'))
        check('importação recusada preserva o cenário atual', page.input_value('#ed-title') == 'Cenário QA')

        page.evaluate("window.__editor.save()")
        check('salva local em onair-editor-v1', page.evaluate("!!localStorage.getItem('onair-editor-v1')"))
        page.fill('#ed-title', 'Outro título')
        loaded = page.evaluate("window.__editor.load()")
        check('carrega cenário salvo', loaded.get('ok') and page.input_value('#ed-title') == 'Cenário QA')

        career_before = page.evaluate("localStorage.getItem('onair-carreira-v1')")
        tested = page.evaluate("window.__editor.testScenario()")
        career_after = page.evaluate("localStorage.getItem('onair-carreira-v1')")
        check('botão testar cenário entrega payload para bancada',
              tested.get('preview', {}).get('ok') and tested.get('preview', {}).get('allOk'))
        check('onTest recebe o cenário', page.evaluate("Boolean(window.__testPayload && window.__testPayload.noCareer)"))
        check('testar cenário não altera carreira', career_before == career_after)
        check('sessão de teste fica em storage separado',
              page.evaluate("!!localStorage.getItem('onair-editor-test-v1')"))
        check('payload de teste não contém applyResult/XP',
              'applyResult' not in json.dumps(tested) and 'xp' not in json.dumps(tested).lower())
        page.screenshot(path=os.path.join(OUT, 'editor-desktop.png'), full_page=True)

        modules = page.evaluate("""async () => {
          const t = await import('/src/data/training.js');
          const o = await import('/src/data/organizations.js');
          return {
            templates: t.TRAINING_TEMPLATES.length,
            valid: t.TRAINING_TEMPLATES.every((x) => t.validateTrainingTemplate(x).ok),
            owner: o.can('org.delete', 'owner'),
            trainee: o.can('org.delete', 'trainee'),
            entities: o.ORGANIZATION_ENTITIES.length,
          };
        }""")
        check('7 templates de treinamento válidos', modules['templates'] == 7 and modules['valid'])
        check('permissões owner/trainee corretas', modules['owner'] and not modules['trainee'])
        check('9 entidades de organização declaradas', modules['entities'] == 9)

        mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
        mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
        mobile.route(HARNESS, lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=HARNESS_HTML))
        mobile.goto(HARNESS)
        mobile.evaluate(MOUNT, {'seed': SEED})
        mobile.wait_for_timeout(200)
        box = mobile.evaluate("""() => {
          const root = document.getElementById('onair-editor');
          const rect = root.getBoundingClientRect();
          return { visible: rect.width > 0 && rect.height > 0, width: rect.width };
        }""")
        check('mobile: editor abre e cabe na largura', box['visible'] and box['width'] <= 390, str(box['width']))
        check('mobile: abas permanecem visíveis', mobile.is_visible('#onair-editor [data-ed-tab="avaliacao"]'))
        mobile.screenshot(path=os.path.join(OUT, 'editor-mobile.png'), full_page=True)

        check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()
finally:
    if SERVER is not None:
        SERVER.terminate()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
