"""QA da home com nova arquitetura de informação (5 áreas + secundários).

Uso: python tests/e2e/qa_home_ia.py
Porta: QA_PORT ou homologacao/server.port; se não responder, sobe um http.server
temporário na raiz e encerra ao final. Nenhum arquivo do app é editado.

A home é montada por page.evaluate e toda a validação é feita por cliques reais
e leitura do DOM. Evidências: homologacao/evidencias/home-ia-*.png.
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
EXPECTED_METRICS = [DATA['counts']['phases'], DATA['counts']['equipment']]

AREA_IDS = [
    'area:carreira', 'area:academia', 'area:simuladores',
    'area:produtora', 'area:livre'
]
SECONDARY_IDS = [
    'secondary:perfil', 'secondary:config', 'secondary:idioma',
    'secondary:ranking', 'secondary:ajuda'
]
ACTION_IDS = AREA_IDS + SECONDARY_IDS + ['career-continue', 'demo']
AREAS = ['carreira', 'academia', 'simuladores', 'produtora', 'livre']

HARNESS_HTML = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Home IA QA</title>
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
    onModule: (id, detail) => { window.__calls.modules.push({
      id, lang: detail && detail.lang, source: detail && detail.source,
      via: detail && detail.via, event: detail && detail.event,
      canonical: detail && detail.canonical,
      compatibility: !!(detail && detail.compatibility) }); }
  });
  const root = document.getElementById('onair-home');
  return {
    api: Object.keys(window.__home).sort(),
    rootInHost: !!root && (root === host || root.parentElement === host),
    hostIntact: host.tagName === 'DIV' && document.body.contains(host),
    actions: [...root.querySelectorAll('[data-action]')].map(b => b.dataset.action),
    areas: [...root.querySelectorAll('[data-area]')].map(a => a.dataset.area),
    metrics: mod.METRICS,
    exported: mod.ACTION_IDS,
    areaIds: mod.AREA_IDS,
    secondaryIds: mod.SECONDARY_IDS,
    css: !!document.querySelector('link[data-onair-home-css]')
  };
}"""

MOUNT_ALIAS = """async () => {
  document.getElementById('onair-home')?.remove();
  const host = document.createElement('div');
  document.body.appendChild(host);
  window.__aliasCalls = [];
  // Nome proposital: é assim que extras.js registra o roteador legado.
  function routeHomeAction(id, detail) {
    window.__aliasCalls.push({ id,
      canonical: detail && detail.canonical,
      compatibility: !!(detail && detail.compatibility) });
  }
  const mod = await import('/src/ui/home.js');
  window.__aliasHome = mod.mountHome({
    doc: document, win: window, storage: localStorage, host, lang: 'pt',
    onModule: routeHomeAction
  });
  return true;
}"""


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def reset_calls(pg):
    pg.evaluate("""() => { window.__calls = { start: 0, demo: 0, modules: [] }; }""")


def calls(pg):
    return pg.evaluate('window.__calls')


def server_ok(port):
    try:
        return urllib.request.urlopen(f'http://127.0.0.1:{port}/index.html', timeout=2).status == 200
    except Exception:
        return False


def mount_with_retry(pg, script=MOUNT):
    last = None
    for _ in range(4):
        try:
            return pg.evaluate(script)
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
SHOTS = [f'home-ia-{w}.png' for w in (320, 390, 768, 1440)]
BASE = f'http://127.0.0.1:{PORT}'
HARNESS = f'{BASE}/__home_ia_qa_harness.html'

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
        page.wait_for_function(
            "getComputedStyle(document.getElementById('onair-home')).backgroundColor !== 'rgba(0, 0, 0, 0)'")
        root = '#onair-home'

        # --- 1..6: API, identidade e textos de destaque ---
        check('01 API pública mantém root/destroy/setLanguage',
              mounted['api'] == ['destroy', 'root', 'setLanguage'], str(mounted['api']))
        check('02 root montado no host sem substituí-lo',
              mounted['rootInHost'] and mounted['hostIntact'])
        check('03 stylesheet home.css injetada', mounted['css'])
        logo_ok = page.evaluate(
            "document.querySelector('#onair-home .oah-logo').naturalWidth > 0")
        logo_src = page.get_attribute(f'{root} .oah-logo', 'src') or ''
        check('04 wordmark real carrega', 'assets/brand/logo.svg' in logo_src and logo_ok, logo_src)
        eyebrow = page.inner_text(f'{root} .oah-eyebrow')
        headline = page.inner_text(f'{root} h1')
        check('05 destaque mostra as duas frases pedidas',
              eyebrow == 'Da primeira conexão ao vivo.'
              and headline == 'Sua próxima produção começa aqui.',
              f'{eyebrow} / {headline}')
        check('06 credo presente sem duplicar tagline',
              page.inner_text(f'{root} .oah-creed') == 'Aprenda. Monte. Opere. Evolua.')

        # --- 7..10: cinco áreas, ações, ausência de menu de ferramentas ---
        check('07 exatamente 5 cards grandes de área',
              mounted['areas'] == AREAS and page.locator(f'{root} .oah-card').count() == 5,
              str(mounted['areas']))
        # O card Carreira usa data-action="career-continue" (onStart) e emite
        # area:carreira pelo onModule; os outros quatro usam data-action direto.
        check('08 ACTION_IDS/AREA_IDS/SECONDARY_IDS coerentes com o DOM',
              list(mounted['exported']) == ACTION_IDS
              and list(mounted['areaIds']) == AREA_IDS
              and list(mounted['secondaryIds']) == SECONDARY_IDS
              and set(mounted['actions']) == set(ACTION_IDS) - {'area:carreira'},
              str(sorted(set(mounted['actions']))))
        no_menu = page.evaluate("""() => {
          const root = document.getElementById('onair-home');
          const ids = [...root.querySelectorAll('[data-action]')].map(b => b.dataset.action);
          const legacy = ids.filter(id => [
            'operation','sandbox','sos','encyclopedia','profile','settings','language',
            'career-new','tools','free','academy'].includes(id));
          return { drawer: !!document.getElementById('oah-tools'), legacy };
        }""")
        check('09 ferramentas antigas NÃO são menu principal',
              not no_menu['drawer'] and not no_menu['legacy'], str(no_menu))
        contextual = ['Planta', 'Inspector', 'Monitor', 'Comparador', 'Presets',
                      'Cronômetro', 'Ensaio', 'Ciclo', 'Checklist', 'Relatório', 'Avaliação']
        visible_text = page.evaluate("""() => {
          const root = document.getElementById('onair-home');
          return [...root.querySelectorAll('button, summary, a')]
            .filter(el => el.getClientRects().length)
            .map(el => (el.textContent || el.getAttribute('aria-label') || '').trim());
        }""")
        leaked = [word for word in contextual
                  if any(word.lower() in label.lower() for label in visible_text)]
        check('10 ferramentas contextuais não aparecem como entradas',
              not leaked, 'vazamentos: ' + ', '.join(leaked) if leaked else '0')

        # --- 11..18: secundários acessíveis ---
        labels = page.evaluate("""() => [...document.querySelectorAll(
          '#onair-home .oah-secondary [data-action]')].map(b => ({
            id: b.dataset.action, label: b.getAttribute('aria-label') || '' }))""")
        check('11 cinco acessos secundários com rótulo acessível',
              [b['id'] for b in labels] == [
                  'secondary:perfil', 'secondary:config', 'secondary:ranking',
                  'secondary:ajuda', 'secondary:idioma']
              and all(b['label'].strip() for b in labels), str(labels))
        cta = page.inner_text(f'{root} [data-action="career-continue"]')
        check('12 CTA principal rotulado "Continuar carreira"',
              cta.strip() == 'Continuar carreira', cta)

        # --- 13..16: CTA e demo por cliques reais ---
        reset_calls(page)
        page.click(f'{root} [data-action="career-continue"]')
        c = calls(page)
        check('13 clique no CTA chama onStart uma vez, sem demo',
              c['start'] == 1 and c['demo'] == 0, f"start={c['start']} demo={c['demo']}")
        check('14 CTA emite area:carreira com via=start',
              [m['id'] for m in c['modules']] == ['area:carreira']
              and c['modules'][0]['via'] == 'start', str(c['modules']))
        check('15 demo explicitamente rotulada e sem login/recompensa',
              page.inner_text(f'{root} .oah-chip').strip() == 'Demonstração'
              and 'sem login' in page.inner_text(f'{root} .oah-note').lower()
              and 'sem recompensa' in page.inner_text(f'{root} .oah-note').lower())
        page.click(f'{root} [data-action="demo"]')
        c = calls(page)
        check('16 clique na demo chama onDemo sem tocar em onStart',
              c['demo'] == 1 and c['start'] == 1 and len(c['modules']) == 1,
              f"demo={c['demo']} start={c['start']}")
        check('17 sem formulário ou campo de login na home',
              page.locator(f'{root} form').count() == 0
              and page.locator(f'{root} input').count() == 0)

        # --- 18..23: objetivos, métricas e 4 áreas por clique ---
        check('18 próximos objetivos visíveis (3 itens)',
              page.locator(f'{root} .oah-goal').count() == 3
              and 'Próximos objetivos' in page.inner_text(f'{root} .oah-goals'))
        metric_values = page.evaluate(
            """() => [...document.querySelectorAll('#onair-home .oah-metric b')].map(b => b.textContent.trim())""")
        real_stations = page.evaluate(
            "async () => (await import('/src/ui/operation-stations.js')).STATIONS.length")
        check('19 métricas batem com data.json e STATIONS',
              metric_values == [str(v) for v in EXPECTED_METRICS]
              + [str(real_stations)]
              and mounted['metrics'] == {
                  'phases': EXPECTED_METRICS[0], 'items': EXPECTED_METRICS[1],
                  'stations': real_stations},
              f'{metric_values} stations={real_stations}')
        mismatches = []
        for area in AREAS:
            reset_calls(page)
            page.click(f'{root} [data-area="{area}"] [data-action]')
            c = calls(page)
            expected = ('area:carreira' if area == 'carreira' else f'area:{area}')
            if area == 'carreira':
                if c['start'] != 1 or [m['id'] for m in c['modules']] != [expected]:
                    mismatches.append(f'{area}:start')
            elif ([m['id'] for m in c['modules']] != [expected]
                  or c['modules'][0]['source'] != 'home'
                  or c['modules'][0]['lang'] != 'pt'):
                mismatches.append(area)
        check('20 cinco áreas emitem id canônico por clique real',
              not mismatches, 'falhas: ' + ', '.join(mismatches) if mismatches else '5/5')

        for sid in ['secondary:perfil', 'secondary:config',
                    'secondary:ranking', 'secondary:ajuda']:
            reset_calls(page)
            page.click(f'{root} [data-action="{sid}"]')
            got = [m['id'] for m in calls(page)['modules']]
            check(f'21 clique em {sid} emite o id canônico', got == [sid], str(got))

        # --- 24..27: idioma por cliques e API ---
        reset_calls(page)
        page.click(f'{root} [data-action="secondary:idioma"]')
        c = calls(page)
        check('24 botão Idioma abre seletor e emite secondary:idioma(open)',
              page.is_visible(f'{root} #oah-langs')
              and page.locator(f'{root} [data-lang-set]').count() == 3
              and [m['id'] for m in c['modules']] == ['secondary:idioma']
              and c['modules'][0]['event'] == 'open', str(c['modules']))
        page.click(f'{root} [data-lang-set="en"]')
        english = page.inner_text(f'{root} h1')
        saved = page.evaluate("localStorage.getItem('onair-lang')")
        check('25 escolher EN traduz e persiste',
              english == 'Your next production starts here.' and saved == 'en',
              f'{english} / {saved}')
        page.click(f'{root} [data-action="secondary:idioma"]')
        page.click(f'{root} [data-lang-set="es"]')
        check('26 escolher ES traduz destaque',
              page.inner_text(f'{root} h1') == 'Tu próxima producción empieza aquí.',
              page.inner_text(f'{root} h1'))
        restored = page.evaluate("window.__home.setLanguage('pt')")
        check('27 setLanguage() restaura PT mantendo API',
              restored == 'pt' and page.inner_text(f'{root} h1') == 'Sua próxima produção começa aqui.')

        # --- 28..32: responsividade real, alvos e capturas ---
        page.evaluate("document.getElementById('onair-home').querySelector('.oah-langs').hidden = true")
        for width in (320, 390, 768, 1440, 2560):
            page.set_viewport_size({'width': width, 'height': 900})
            page.wait_for_timeout(120)
            overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            inner = page.evaluate("""() => { const e = document.getElementById('onair-home');
                return e.scrollWidth - e.clientWidth; }""")
            check(f'28 {width}px sem overflow horizontal',
                  overflow <= 1 and inner <= 1, f'doc={overflow}px root={inner}px')
            if width in (320, 390, 768, 1440):
                page.screenshot(path=os.path.join(EVID, f'home-ia-{width}.png'),
                                full_page=(width != 1440))

        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(120)
        heights = page.evaluate("""() => [...document.querySelectorAll('#onair-home button')]
            .filter(el => el.getClientRects().length)
            .map(el => Math.round(el.getBoundingClientRect().height))""")
        check('29 mobile: todos os botões com pelo menos 44px',
              bool(heights) and min(heights) >= 44,
              f'min={min(heights) if heights else 0}px')
        check('30 mobile: wordmark compacto (logo-mark)',
              page.evaluate("""() => { const s = document.querySelector('#onair-home picture source');
                  return !!s && s.srcset.includes('logo-mark.svg'); }"""))

        # --- 31: destroy preserva o host ---
        torn = page.evaluate("""() => {
          const host = document.getElementById('onair-home');
          window.__home.destroy();
          return { empty: host.innerHTML === '', hostKept: document.body.contains(host),
                   css: !document.querySelector('link[data-onair-home-css]') };
        }""")
        check('31 destroy limpa conteúdo/CSS e preserva host',
              torn['empty'] and torn['hostKept'] and torn['css'], str(torn))

        # --- 32: compatibilidade com roteador legado nomeado de extras.js ---
        mount_with_retry(page, MOUNT_ALIAS)
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.click('#onair-home [data-action="area:academia"]')
        alias_calls = page.evaluate('window.__aliasCalls')
        check('32 aliases legados apenas para routeHomeAction',
              [m['id'] for m in alias_calls] == ['area:academia', 'academy']
              and alias_calls[1]['canonical'] == 'area:academia'
              and alias_calls[1]['compatibility'] is True, str(alias_calls))
        page.evaluate("window.__aliasHome.destroy(); document.getElementById('onair-home')?.remove();")

        check('33 console do navegador limpo', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()

    check('34 capturas home-ia-*.png salvas',
          all(os.path.getsize(os.path.join(EVID, s)) > 0 for s in SHOTS), ', '.join(SHOTS))

except Exception as exc:
    import traceback
    traceback.print_exc()
    check('execução do QA sem exceção', False, f'{type(exc).__name__}: {exc}')
finally:
    if SERVER is not None:
        SERVER.terminate()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
print('Evidências: ' + ', '.join('homologacao/evidencias/' + s for s in SHOTS))
raise SystemExit(1 if falhas else 0)
