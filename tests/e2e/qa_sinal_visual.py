"""QA de navegador do MOD-06 — monitoração visual de sinal com estado real.

Sobe um servidor HTTP temporário na raiz do repositório, abre uma página em
branco na mesma origem, monta o painel sobre a bancada de referência da Fase 1,
adultera o estado (sem energia e sem sinal) e confere o desenho em cada estado.
Nada é gravado no repositório: screenshots vão para $QA_OUT (padrão temp/qa-sinal-visual).

Uso: python tests/e2e/qa_sinal_visual.py
"""
import functools
import http.server
import json
import os
import sys
import tempfile
import threading

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    print('Playwright não instalado; instale playwright + chromium para rodar este QA.')
    sys.exit(2)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-sinal-visual'))
os.makedirs(OUT, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


server = Server(('127.0.0.1', 0), functools.partial(QuietHandler, directory=ROOT))
BASE = f'http://127.0.0.1:{server.server_address[1]}'
threading.Thread(target=server.serve_forever, daemon=True).start()

RESULTS, CONSOLE = [], []
BLANK = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>QA Sinal Visual</title><style>body{margin:0}</style></head>
<body><div id="host"></div><div id="hostMobile"></div></body></html>"""

SETUP = """async (compact) => {
  const m = await import('/src/ui/signal-monitor.js');
  const { CATALOG } = await import('/src/data/equipment.js');
  const { referenceF1 } = await import('/src/data/solutions.js');
  const { BRIEFINGS } = await import('/src/data/briefings.js');
  const state = referenceF1();
  const phase = BRIEFINGS.find(b => b.id === 'f1-forum');
  const host = compact ? document.getElementById('hostMobile') : document.getElementById('host');
  window.__qa = { m, CATALOG, state, phase, host, saved: JSON.stringify(state) };
  window.__qa.handle = m.mountSignalMonitor({
    doc: document, win: window, host, catalog: CATALOG,
    getState: () => window.__qa.state, getPhase: () => window.__qa.phase,
    compact: Boolean(compact)
  });
  return { contract: m.SIGNAL_MONITOR_CONTRACT, status: window.__qa.handle.view.status,
           badge: window.__qa.handle.view.badge,
           panels: host.querySelectorAll('.sm-monitor').length };
}"""


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def watch(page):
    page.on('console', lambda msg: CONSOLE.append(msg.text) if msg.type == 'error' else None)
    page.on('pageerror', lambda err: CONSOLE.append(str(err)))
    page.route(f'{BASE}/qa-sinal/', lambda route: route.fulfill(
        status=200, content_type='text/html; charset=utf-8', body=BLANK))
    page.goto(f'{BASE}/qa-sinal/')
    page.wait_for_timeout(120)
    page.add_style_tag(url=f'{BASE}/src/ui/signal-monitor.css')


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        watch(page)

        # 1) Módulo e bancada de referência carregam na origem da página.
        boot = page.evaluate(SETUP, False)
        check('módulo MOD-06 carrega e monta sobre a bancada real',
              boot['contract'] == 'onair.signal.monitor/1' and boot['panels'] == 1, str(boot))
        check('bancada válida aparece como NO AR',
              boot['status'] == 'live' and boot['badge'] == 'NO AR', str(boot))

        # 2) Desenho: fontes, cabos, SVG, legenda e acessibilidade.
        dom = page.evaluate("""() => {
            const h = document.getElementById('host');
            const root = h.querySelector('.sm-monitor');
            return {
                status: root.getAttribute('data-status'),
                aria: root.getAttribute('aria-label'),
                role: root.getAttribute('role'),
                sources: h.querySelectorAll('.sm-monitor__source').length,
                sourcesLive: h.querySelectorAll('.sm-monitor__source--live').length,
                cables: h.querySelectorAll('.sm-monitor__cable').length,
                cablesLive: h.querySelectorAll('.sm-monitor__cable--live').length,
                svg: h.querySelectorAll('svg.sm-monitor__svg').length,
                canvas: h.querySelectorAll('canvas').length,
                iframe: h.querySelectorAll('iframe').length,
                legend: h.querySelectorAll('.sm-monitor__legend-item').length,
                sourceAria: [...h.querySelectorAll('.sm-monitor__source')].every(el => el.getAttribute('aria-label')),
                problem: h.querySelector('[data-problem-kind]')?.textContent || null,
                power: h.querySelector('.sm-monitor__power')?.textContent || '',
                text: h.innerText
            };
        }""")
        check('fontes ativas e cabos com sinal são desenhados',
              dom['sources'] > 0 and dom['sourcesLive'] > 0 and dom['cablesLive'] > 0,
              f"fontes={dom['sources']} noAr={dom['sourcesLive']} cabosVivos={dom['cablesLive']}")
        check('mapa é SVG leve, sem canvas nem iframe',
              dom['svg'] == 1 and dom['canvas'] == 0 and dom['iframe'] == 0,
              f"svg={dom['svg']} canvas={dom['canvas']}")
        check('legenda e rótulos acessíveis estão presentes',
              dom['legend'] == 4 and dom['sourceAria'] and bool(dom['aria']) and dom['role'] == 'group',
              f"legenda={dom['legend']} aria={str(dom['aria'])[:60]}")
        check('bancada válida não mostra problema e mostra energia OK',
              dom['problem'] is None and 'Energia' in dom['power'] and 'OK' in dom['power'],
              dom['power'][:80])

        # 3) PGM/PVW: só aparecem quando declarados em state.routes.
        buses = page.evaluate("""() => {
            const { m, state, handle, CATALOG } = window.__qa;
            const before = document.querySelectorAll('#host .sm-monitor__bus').length;
            const mixer = state.devices.find(d => CATALOG[d.type].roles.includes('mixer'));
            const nb = state.devices.find(d => d.type === 'notebook');
            // Saída de programa declarada: não bloqueia as outras entradas do corte.
            state.routes = { [mixer.uid]: {
                program: { uid: mixer.uid, port: 'out-rj45-1' },
                preview: { uid: nb.uid, port: 'out-hdmi-1' }
            } };
            window.__qa.saved = JSON.stringify(state);
            handle.update();
            return { before, after: document.querySelectorAll('#host .sm-monitor__bus').length,
                     declared: handle.view.buses.map(b => b.declared),
                     text: [...document.querySelectorAll('#host .sm-monitor__bus')].map(el => el.innerText),
                     status: handle.view.status };
        }""")
        check('PGM/PVW aparecem somente após declaração de rota',
              buses['before'] == 0 and buses['after'] == 2 and
              buses['declared'] == [True, True] and buses['status'] == 'live', str(buses))
        check('PGM e PVW mostram a fonte declarada',
              any('PGM' in text for text in buses['text']) and any('PVW' in text for text in buses['text']),
              ' | '.join(buses['text'])[:120])
        valid_shot = os.path.join(OUT, 'sinal-valido-pgm.png')
        page.screenshot(path=valid_shot, full_page=True)

        # 4) Estado adulterado A: tomadas desligadas => SEM ENERGIA.
        no_power = page.evaluate("""() => {
            const { state, handle } = window.__qa;
            state.cables = state.cables.filter(c => c.type !== 'ac');
            handle.update();
            const root = document.querySelector('#host .sm-monitor');
            const problem = root.querySelector('[data-problem-kind]');
            return { status: handle.view.status, badge: handle.view.badge,
                     data: root.getAttribute('data-status'),
                     kind: problem?.getAttribute('data-problem-kind'),
                     live: handle.view.counts.sourcesLive,
                     missing: handle.view.power.missing,
                     liveText: root.innerText.includes('SEM ENERGIA'),
                     ariaLive: problem?.getAttribute('aria-live'),
                     panels: document.querySelectorAll('#host .sm-monitor').length };
        }""")
        check('sem energia muda o estado real para SEM ENERGIA',
              no_power['status'] == 'no-power' and no_power['badge'] == 'SEM ENERGIA' and
              no_power['data'] == 'no-power' and no_power['live'] == 0 and no_power['missing'] > 0,
              str(no_power))
        check('problema de energia é anunciado com aria-live',
              no_power['kind'] == 'inactive' and no_power['ariaLive'] == 'polite' and no_power['liveText'],
              str(no_power))
        check('atualização não duplica o painel', no_power['panels'] == 1, str(no_power['panels']))
        page.screenshot(path=os.path.join(OUT, 'sinal-sem-energia.png'), full_page=True)

        # 5) Estado adulterado B: energia ok, internet desligada => SEM SINAL.
        no_signal = page.evaluate("""() => {
            const { m, handle } = window.__qa;
            window.__qa.state = JSON.parse(window.__qa.saved);
            window.__qa.state.cables = window.__qa.state.cables.filter(c => c.type !== 'rj45');
            handle.update();
            const root = document.querySelector('#host .sm-monitor');
            const problem = root.querySelector('[data-problem-kind]');
            return { status: handle.view.status, badge: handle.view.badge,
                     data: root.getAttribute('data-status'),
                     kind: problem?.getAttribute('data-problem-kind'),
                     power: handle.view.power.label,
                     text: root.innerText,
                     buses: document.querySelectorAll('#host .sm-monitor__bus').length };
        }""")
        check('sem cabo de internet muda para SEM SINAL com energia preservada',
              no_signal['status'] == 'no-signal' and no_signal['badge'] == 'SEM SINAL' and
              no_signal['data'] == 'no-signal' and 'OK' in no_signal['power'],
              str({k: no_signal[k] for k in ('status', 'badge', 'power')}))
        check('problema de sinal aponta o ponto onde o sinal para',
              no_signal['kind'] == 'signal' and 'SEM SINAL' in no_signal['text'],
              no_signal['text'][:110].replace('\n', ' | '))
        check('PGM/PVW declarados permanecem visíveis nos dois estados',
              no_signal['buses'] == 2, str(no_signal['buses']))
        page.screenshot(path=os.path.join(OUT, 'sinal-sem-sinal.png'), full_page=True)

        # 6) CSS real aplicado e mobile 390 em modo compacto.
        style = page.evaluate("""() => {
            const root = document.querySelector('#host .sm-monitor');
            const css = getComputedStyle(root), badge = getComputedStyle(root.querySelector('.sm-monitor__badge'));
            return { display: css.display, border: css.borderStyle, radius: css.borderRadius,
                     background: css.backgroundColor, badge: badge.borderRadius,
                     color: badge.color };
        }""")
        check('CSS do painel é aplicado no navegador',
              style['display'] == 'grid' and style['border'] != 'none' and style['radius'] != '0px',
              str(style))

        mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
        watch(mobile)
        boot_m = mobile.evaluate(SETUP, True)
        mobile_info = mobile.evaluate("""() => {
            const root = document.querySelector('#hostMobile .sm-monitor');
            return { compact: root.classList.contains('sm-monitor--compact'),
                     cables: root.querySelectorAll('.sm-monitor__cable').length,
                     legend: root.querySelectorAll('.sm-monitor__legend').length,
                     overflow: document.documentElement.scrollWidth - window.innerWidth,
                     status: root.getAttribute('data-status'),
                     sources: root.querySelectorAll('.sm-monitor__source').length };
        }""")
        check('mobile 390: modo compacto sem rolagem horizontal',
              boot_m['status'] == 'live' and mobile_info['compact'] and
              mobile_info['overflow'] <= 1 and mobile_info['cables'] == 0 and mobile_info['legend'] == 0,
              str(mobile_info))
        check('mobile 390: fontes e status continuam visíveis',
              mobile_info['sources'] > 0 and mobile_info['status'] == 'live', str(mobile_info))
        mobile.screenshot(path=os.path.join(OUT, 'sinal-mobile-390.png'), full_page=True)

        # 7) Evidências e console.
        shots = ['sinal-valido-pgm.png', 'sinal-sem-energia.png', 'sinal-sem-sinal.png', 'sinal-mobile-390.png']
        sizes = {name: os.path.getsize(os.path.join(OUT, name)) for name in shots}
        check('screenshots dos três estados e do mobile foram gravados',
              all(size > 1000 for size in sizes.values()), str(sizes))
        check('console do navegador permanece limpo', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()
finally:
    server.shutdown()
    server.server_close()

falhas = [item for item in RESULTS if not item[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
