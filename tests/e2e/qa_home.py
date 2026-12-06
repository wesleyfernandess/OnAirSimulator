"""QA da home redesenhada (entrada de simulador).

Uso: python tests/e2e/qa_home.py
Porta: QA_PORT ou homologacao/server.port; se não responder, sobe um http.server
temporário na raiz e encerra ao final. Nenhum arquivo do app é editado.

A home é montada via page.evaluate somente para importar o módulo e chamar
mountHome() num host criado pelo próprio script. Toda a validação seguinte é
feita por cliques reais e leitura do DOM, sem tocar em index.html/app.js.
Evidências: homologacao/evidencias/home-*.png e home-qa-results.json.
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
EVID = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(EVID, exist_ok=True)
RESULTS, CONSOLE = [], []
SERVER = None

DATA = json.load(open(os.path.join(ROOT, 'homologacao', 'data.json'), encoding='utf-8'))
EXPECTED = {
    'phases': DATA['counts']['phases'],
    'items': DATA['counts']['equipment'],
}

ACTION_IDS = [
    'career-continue', 'career-new', 'free', 'academy', 'operation',
    'sandbox', 'sos', 'encyclopedia', 'profile', 'settings', 'language'
]

HARNESS_HTML = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Home QA</title>
<link rel="stylesheet" href="/src/ui/tokens.css">
<style>
:root{--bg:#101215;--panel:#171a1f;--card:#1e2229;--line:#2b3139;--ink:#e9ecf1;--mute:#9aa4b2;--amb:#ffb21e}
*{box-sizing:border-box}html,body{margin:0;padding:0;background:var(--bg);color:var(--ink)}
</style></head><body></body></html>"""

MOUNT = """async () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  window.__calls = { start: 0, demo: 0, modules: [] };
  const mod = await import('/src/ui/home.js');
  window.__home = mod.mountHome({
    doc: document, win: window, storage: localStorage, host, lang: 'pt',
    onStart: () => { window.__calls.start += 1; },
    onDemo: () => { window.__calls.demo += 1; },
    onModule: (id, detail) => { window.__calls.modules.push({ id, lang: detail && detail.lang }); }
  });
  const root = document.getElementById('onair-home');
  return {
    api: Object.keys(window.__home).sort(),
    rootInHost: !!root && (root === host || root.parentElement === host),
    hostIntact: host.tagName === 'DIV' && document.body.contains(host),
    actions: [...root.querySelectorAll('[data-action]')].map(b => b.dataset.action),
    metrics: mod.METRICS,
    exported: mod.ACTION_IDS,
    css: !!document.querySelector('link[data-onair-home-css]')
  };
}"""


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def server_ok(port):
    try:
        return urllib.request.urlopen(f'http://127.0.0.1:{port}/index.html', timeout=2).status == 200
    except Exception:
        return False


def mount_with_retry(pg):
    """O servidor de homologação pode reiniciar no meio do QA; tenta de novo."""
    last = None
    for _ in range(4):
        try:
            return pg.evaluate(MOUNT)
        except Exception as exc:
            last = exc
            for _wait in range(20):
                if server_ok(PORT):
                    break
                time.sleep(0.2)
            pg.wait_for_timeout(200)
    raise last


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


PORT, SERVER = port_or_start()
BASE = f'http://127.0.0.1:{PORT}'
HARNESS = f'{BASE}/__home_qa_harness.html'

try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.add_init_script("localStorage.removeItem('onair-lang');localStorage.removeItem('onair-idioma-v1');")
        page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: CONSOLE.append(str(e)))
        page.route(HARNESS, lambda route: route.fulfill(
            status=200, content_type='text/html; charset=utf-8', body=HARNESS_HTML))
        page.goto(HARNESS)

        mounted = mount_with_retry(page)
        page.wait_for_function("getComputedStyle(document.getElementById('onair-home')).backgroundColor !== 'rgba(0, 0, 0, 0)'")
        root = '#onair-home'

        # --- API e identidade ---
        check('módulo importa e expõe exatamente root/destroy/setLanguage',
              mounted['api'] == ['destroy', 'root', 'setLanguage'], str(mounted['api']))
        check('root é montado dentro do host, sem substituí-lo',
              mounted['rootInHost'] and mounted['hostIntact'])
        check('stylesheet home.css é injetado e aplicado', mounted['css'])
        logo_src = page.get_attribute(f'{root} .oah-logo', 'src') or ''
        logo_ok = page.evaluate("document.querySelector('#onair-home .oah-logo').naturalWidth > 0")
        check('wordmark usa assets/brand/logo.svg e carrega', 'assets/brand/logo.svg' in logo_src and logo_ok, logo_src)
        check('tagline visível em PT', page.inner_text(f'{root} h1') == 'Da primeira conexão ao vivo.',
              page.inner_text(f'{root} h1'))
        check('creed visível em PT', page.inner_text(f'{root} .oah-eyebrow') == 'Aprenda. Monte. Opere. Evolua.',
              page.inner_text(f'{root} .oah-eyebrow'))

        # --- ações ---
        present = set(mounted['actions'])
        check('11 ações públicas presentes e sem duplicatas',
              len(mounted['actions']) == len(present)
              and present & set(ACTION_IDS) == set(ACTION_IDS),
              str(sorted(present & set(ACTION_IDS))))
        check('export ACTION_IDS bate com o DOM', list(mounted['exported']) == ACTION_IDS)
        advanced = page.evaluate("""() => {
          const d = document.getElementById('oah-tools');
          const ids = [...d.querySelectorAll('[data-action]')].map(b => b.dataset.action);
          return { tag: d.tagName, open: d.open,
                   ids: ids.filter(id => id !== 'tools') };
        }""")
        check('ações avançadas agrupadas em Ferramentas recolhível',
              advanced['tag'] == 'DETAILS' and advanced['open'] is False
              and set(advanced['ids']) == {'operation', 'sandbox', 'sos', 'encyclopedia', 'profile', 'settings'},
              str(advanced['ids']))
        check('CTA principal "Começar treinamento" visível',
              'Começar treinamento' in page.inner_text(f'{root} [data-action="start"]'))

        # --- primeiro sucesso e demonstração (por cliques) ---
        page.click(f'{root} [data-action="start"]')
        calls = page.evaluate('window.__calls')
        check('clique no CTA chama onStart uma vez, sem demo nem módulo',
              calls['start'] == 1 and calls['demo'] == 0 and calls['modules'] == [],
              f"start={calls['start']} demo={calls['demo']} mods={len(calls['modules'])}")
        check('cartão traz rótulo explícito "Demonstração"',
              page.inner_text(f'{root} .oah-chip').strip() == 'Demonstração')
        page.click(f'{root} [data-action="demo"]')
        calls = page.evaluate('window.__calls')
        check('clique na demonstração chama onDemo, sem login/recompensa',
              calls['demo'] == 1 and calls['start'] == 1 and calls['modules'] == [],
              f"demo={calls['demo']} start={calls['start']}")
        check('sem formulário ou campo de login na home',
              page.locator(f'{root} form').count() == 0 and page.locator(f'{root} input').count() == 0)
        note = page.inner_text(f'{root} .oah-note').lower()
        check('nota declara sem login e sem recompensa',
              'sem login' in note and 'sem recompensa' in note, note[:90])

        # --- métricas reais ---
        metric_values = page.evaluate("""() => [...document.querySelectorAll('#onair-home .oah-metric b')].map(b => b.textContent.trim())""")
        metric_labels = page.evaluate("""() => [...document.querySelectorAll('#onair-home .oah-metric span')].map(b => b.textContent.trim())""")
        check('métricas mostram 61 fases, 420 itens, 7 estações',
              metric_values == ['61', '420', '7'] and metric_labels == ['fases', 'itens', 'estações'],
              f'{metric_values} / {metric_labels}')
        real_stations = page.evaluate("async () => (await import('/src/ui/operation-stations.js')).STATIONS.length")
        check('métricas batem com data.json e STATIONS reais',
              metric_values == [str(EXPECTED['phases']), str(EXPECTED['items']), str(real_stations)]
              and mounted['metrics'] == {'phases': EXPECTED['phases'], 'items': EXPECTED['items'], 'stations': real_stations},
              f"data={EXPECTED} stations={real_stations}")

        # --- todas as 11 ações por clique real ---
        page.click(f'{root} [data-action="tools"]')
        check('Ferramentas abre ao clicar', page.evaluate("document.getElementById('oah-tools').open") is True)
        mismatches = []
        for action in ACTION_IDS:
            before = page.evaluate('window.__calls.modules.length')
            page.click(f'{root} [data-action="{action}"]')
            if action == 'language':
                page.click(f'{root} h1')  # fecha o seletor sem disparar outra ação
            calls = page.evaluate('window.__calls')
            if calls['modules'].__len__() != before + 1 or calls['modules'][-1]['id'] != action:
                mismatches.append(action)
        calls = page.evaluate('window.__calls')
        check('cada uma das 11 ações chama onModule com seu id',
              not mismatches and calls['start'] == 1 and calls['demo'] == 1,
              'falhas: ' + ', '.join(mismatches) if mismatches else '11/11')

        # --- idioma por cliques e pela API ---
        page.click(f'{root} [data-action="language"]')
        check('botão Idioma abre seletor com PT/EN/ES',
              page.is_visible(f'{root} #oah-langs')
              and page.locator(f'{root} [data-lang-set]').count() == 3)
        page.click(f'{root} [data-lang-set="en"]')
        english = page.inner_text(f'{root} h1')
        saved = page.evaluate("localStorage.getItem('onair-lang')")
        check('escolher EN traduz tagline e persiste idioma',
              english == 'From the first connection to live.' and saved == 'en', f'{english} / {saved}')
        page.click(f'{root} [data-action="language"]')
        page.click(f'{root} [data-lang-set="es"]')
        check('escolher ES traduz tagline',
              page.inner_text(f'{root} h1') == 'De la primera conexión al directo.',
              page.inner_text(f'{root} h1'))
        restored = page.evaluate("window.__home.setLanguage('pt')")
        check('setLanguage() restaura PT e mantém API pública',
              restored == 'pt' and page.inner_text(f'{root} h1') == 'Da primeira conexão ao vivo.')

        # --- responsividade real 320–2560 ---
        page.click(f'{root} [data-action="tools"]')  # recolhe antes das capturas
        for width in (320, 390, 768, 1440, 2560):
            page.set_viewport_size({'width': width, 'height': 900})
            page.wait_for_timeout(120)
            overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            inner = page.evaluate("""() => { const e = document.getElementById('onair-home');
                return e.scrollWidth - e.clientWidth; }""")
            check(f'{width}px sem overflow horizontal',
                  overflow <= 1 and inner <= 1, f'doc={overflow}px root={inner}px')

            if width in (320, 390, 1440):
                name = {320: 'home-mobile-320.png', 390: 'home-mobile-390.png', 1440: 'home-desktop.png'}[width]
                page.screenshot(path=os.path.join(EVID, name), full_page=(width != 1440))

        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(120)
        heights = page.evaluate("""() => [...document.querySelectorAll('#onair-home button, #onair-home summary')]
            .filter(el => el.getClientRects().length)
            .map(el => Math.round(el.getBoundingClientRect().height))""")
        check('mobile: todos os alvos têm no mínimo 44px',
              bool(heights) and min(heights) >= 44, f'min={min(heights) if heights else 0}px')
        check('mobile: wordmark compacto (logo-mark)',
              page.evaluate("""() => { const s = document.querySelector('#onair-home picture source');
                return !!s && s.srcset.includes('logo-mark.svg'); }"""))

        # Com host fornecido, destroy() limpa o conteúdo e mantém o host (contrato).
        torn = page.evaluate("""() => {
          const host = document.getElementById('onair-home');
          window.__home.destroy();
          return { empty: host.innerHTML === '', hostKept: document.body.contains(host),
                   css: !document.querySelector('link[data-onair-home-css]') };
        }""")
        check('destroy limpa conteúdo e stylesheet e preserva o host',
              torn['empty'] and torn['hostKept'] and torn['css'], str(torn))

        check('console do navegador limpo', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()

    shots = ['home-desktop.png', 'home-mobile-390.png', 'home-mobile-320.png']
    check('capturas de evidência salvas',
          all(os.path.getsize(os.path.join(EVID, s)) > 0 for s in shots), ', '.join(shots))

except Exception as exc:  # falha de infraestrutura também é reportada como verificação
    import traceback
    traceback.print_exc()
    check('execução do QA sem exceção', False, f'{type(exc).__name__}: {exc}')
finally:
    if SERVER is not None:
        SERVER.terminate()

falhas = [r for r in RESULTS if not r[0]]
summary = {
    'suite': 'home',
    'base': BASE,
    'pass': len(RESULTS) - len(falhas),
    'fail': len(falhas),
    'checks': [{'ok': ok, 'name': name, 'info': info} for ok, name, info in RESULTS],
    'evidence': [f'homologacao/evidencias/{s}' for s in
                 ('home-desktop.png', 'home-mobile-390.png', 'home-mobile-320.png')],
}
with open(os.path.join(EVID, 'home-qa-results.json'), 'w', encoding='utf-8') as fh:
    json.dump(summary, fh, ensure_ascii=False, indent=2)
print(f'\n{summary["pass"]}/{len(RESULTS)} verificações OK; resultados em homologacao/evidencias/home-qa-results.json')
raise SystemExit(1 if falhas else 0)
