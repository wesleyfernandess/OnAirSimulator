"""QA de vazamento: 20 aberturas/fechamentos por módulo disponível.

Mede usedJSHeapSize após GC real (CDP HeapProfiler.collectGarbage), contadores
instrumentados de listeners/timers/observers/AudioContext/BroadcastChannel e
crescimento de DOM/store. Limiares documentados no próprio script e em
docs/entrega/performance-qa.md. Nenhum arquivo de código-fonte é alterado.

Uso: python tests/e2e/qa_leaks.py  (QA_PORT ou homologacao/server.port)
"""
import datetime
import json
import os
import statistics
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    port_file = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(port_file):
        PORT = open(port_file, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'
CYCLES = 20

# Limiares de QA (decisão empírica, não limite do navegador):
HEAP_NET_FAIL_MB = 2.0          # crescimento líquido após GC entre 1ª e última amostra
HEAP_SLOPE_FAIL_MB = 0.15       # inclinação por ciclo (MB/ciclo)
LISTENER_NET_FAIL = 20          # listeners ativos (aproximados)
RESOURCE_NET_FAIL = 2           # timers/observers ativos; AudioContext/BroadcastChannel > 0

BROKEN_AUX = "aux: d.aux ?? d.audio?.aux ?? ports.filter((p) => p.dir === 'out' && /aux/i.test(p.id || '')).length || 0,"
FIXED_AUX = "aux: (d.aux ?? d.audio?.aux ?? ports.filter((p) => p.dir === 'out' && /aux/i.test(p.id || '')).length) || 0,"

INSTRUMENT = r"""(() => {
  if (window.__qaInstrumented) return;
  window.__qaInstrumented = true;
  const s = { listeners: 0, listenersAdded: 0, listenersRemoved: 0,
              timersActive: 0, timersCreated: 0, timersCleared: 0,
              audioCreated: 0, audioOpen: 0, broadcastCreated: 0, broadcastOpen: 0,
              observersCreated: 0, observersOpen: 0 };
  window.__qaCounters = s;
  const perTarget = new WeakMap();  // sem referência forte: não retém nós removidos
  const add = EventTarget.prototype.addEventListener;
  const del = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) {
    s.listeners++; perTarget.set(this, (perTarget.get(this) || 0) + 1);
    return add.call(this, t, f, o);
  };
  EventTarget.prototype.removeEventListener = function (t, f, o) {
    s.listeners = Math.max(0, s.listeners - 1);
    perTarget.set(this, Math.max(0, (perTarget.get(this) || 0) - 1));
    return del.call(this, t, f, o);
  };
  window.__qaLiveListeners = () => {
    let n = 0;
    const count = (t) => { if (t) n += perTarget.get(t) || 0; };
    count(window); count(document);
    for (const el of document.querySelectorAll('*')) count(el);
    return n;
  };
  const st = window.setTimeout, si = window.setInterval, ct = window.clearTimeout, ci = window.clearInterval;
  const ids = new Set();
  window.setTimeout = function (...a) { const id = st(...a); ids.add(id); s.timersActive = ids.size; return id; };
  window.setInterval = function (...a) { const id = si(...a); ids.add(id); s.timersActive = ids.size; return id; };
  window.clearTimeout = function (id) { ids.delete(id); s.timersActive = ids.size; return ct(id); };
  window.clearInterval = function (id) { ids.delete(id); s.timersActive = ids.size; return ci(id); };
  for (const name of ['AudioContext', 'webkitAudioContext']) {
    const O = window[name]; if (typeof O !== 'function') continue;
    try { window[name] = class extends O {
      constructor(...a) { super(...a); s.audioCreated++; s.audioOpen++; }
      close() { s.audioOpen = Math.max(0, s.audioOpen - 1); return super.close(); }
    }; } catch (_) {}
  }
  if (typeof window.BroadcastChannel === 'function') {
    const O = window.BroadcastChannel;
    try { window.BroadcastChannel = class extends O {
      constructor(...a) { super(...a); s.broadcastCreated++; s.broadcastOpen++; }
      close() { s.broadcastOpen = Math.max(0, s.broadcastOpen - 1); return super.close(); }
    }; } catch (_) {}
  }
  for (const name of ['MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'PerformanceObserver']) {
    const O = window[name]; if (typeof O !== 'function') continue;
    try { window[name] = class extends O {
      constructor(...a) { super(...a); s.observersCreated++; s.observersOpen++; this.__closed = false; }
      disconnect() { if (!this.__closed) { this.__closed = true; s.observersOpen = Math.max(0, s.observersOpen - 1); } return super.disconnect(); }
      observe(...a) { if (this.__closed) { this.__closed = false; s.observersOpen++; } return super.observe(...a); }
    }; } catch (_) {}
  }
  const storeChars = (store) => {
    let n = 0;
    try { for (let i = 0; i < store.length; i++) { const k = store.key(i); n += (k || '').length + (store.getItem(k) || '').length; } } catch (_) {}
    return n;
  };
  window.__qaSample = () => {
    const m = performance.memory;
    return {
      iso: new Date().toISOString(), url: location.href,
      usedBytes: m ? m.usedJSHeapSize : null,
      counters: { ...s },
      liveListeners: window.__qaLiveListeners(),
      domNodes: document.getElementsByTagName('*').length,
      storageChars: storeChars(localStorage) + storeChars(sessionStorage),
      moduleNodes: document.getElementById('onair-extra-module')?.children.length || 0,
      visiblePanels: document.querySelectorAll('.modal.show, #onair-inspector.show, [data-panel]:not([hidden])').length,
    };
  };
})();"""

MODULES = [
    {'name': 'comparador', 'button': 'bComparador', 'panel': '#onair-comparator', 'src': 'src/ui/comparator.js'},
    {'name': 'editor', 'button': 'bEditor', 'panel': '#onair-editor', 'src': 'src/ui/editor.js'},
    {'name': 'planta', 'button': 'bPlanta', 'panel': '#onair-plan', 'src': 'src/ui/plan.js'},
    {'name': 'inspector', 'api': True, 'panel': '#onair-inspector.show', 'src': 'src/ui/inspector.js'},
    {'name': 'ciclo', 'button': 'bCiclo', 'panel': '#eventCycle', 'src': 'src/ui/event-cycle.js'},
    {'name': 'producao-jogavel', 'button': 'bProducaoJogavel', 'panel': '#onair-producao-jogavel', 'src': 'src/ui/production-play.js'},
    {'name': 'producao-demo', 'button': 'bProducao', 'panel': '#onair-integrated-production', 'src': 'src/ui/production-flow.js'},
    {'name': 'replay-host', 'button': 'bReplayHost', 'panel': '#onair-extra-body > *', 'src': 'src/ui/replay-host.js'},
    {'name': 'sinal', 'button': 'bSinal', 'panel': '#onair-extra-body > *', 'src': 'src/ui/signal-monitor.js'},
    {'name': 'competencias', 'button': 'bCompetencias', 'panel': '#onair-assessments', 'src': 'src/ui/assessments.js'},
    {'name': 'capa', 'button': 'bCapa', 'panel': '#onair-extra-body > *', 'src': 'src/ui/extras.js'},
]
STATION_MODULES = [
    {'name': 'estacoes', 'tab': None, 'src': 'operacao/estacoes.js + src/ui/operation-stations.js'},
    {'name': 'estacoes-replay', 'tab': 'replay', 'src': 'operacao/estacoes.js + src/ui/replay-host.js'},
]


def route_patch(route):
    response = route.fetch()
    body = response.text()
    if BROKEN_AUX in body:
        body = body.replace(BROKEN_AUX, FIXED_AUX)
    route.fulfill(response=response, body=body)


def slope(values):
    n = len(values)
    if n < 2:
        return 0.0
    mx = (n - 1) / 2
    my = statistics.fmean(values)
    num = sum((i - mx) * (v - my) for i, v in enumerate(values))
    den = sum((i - mx) ** 2 for i in range(n))
    return num / den if den else 0.0


def evaluate_growth(samples):
    heap = [(s['usedBytes'] or 0) / 1048576 for s in samples]
    net = heap[-1] - heap[0] if heap else 0.0
    sl = slope(heap)
    ups = sum(1 for a, b in zip(heap, heap[1:]) if b > a)
    c0 = samples[0]['counters'] if samples else {}
    c1 = samples[-1]['counters'] if samples else {}
    d = {
        'heapFirstMb': round(heap[0], 3), 'heapLastMb': round(heap[-1], 3),
        'heapNetMb': round(net, 3), 'heapSlopeMbPerCycle': round(sl, 4),
        'heapIncreases': ups, 'heapSamples': len(heap),
        'countersFirst': c0, 'countersLast': c1,
        'listenersNet': samples[-1]['liveListeners'] - samples[0]['liveListeners'],
        'listenerRegistrationsNet': c1.get('listeners', 0) - c0.get('listeners', 0),
        'storageCharsNet': samples[-1]['storageChars'] - samples[0]['storageChars'],
        'timersNet': c1.get('timersActive', 0) - c0.get('timersActive', 0),
        'observersNet': c1.get('observersOpen', 0) - c0.get('observersOpen', 0),
        'audioOpenLast': c1.get('audioOpen', 0),
        'broadcastOpenLast': c1.get('broadcastOpen', 0),
        'domNet': samples[-1]['domNodes'] - samples[0]['domNodes'] if len(samples) > 1 else 0,
    }
    reasons = []
    if net > HEAP_NET_FAIL_MB and sl > HEAP_SLOPE_FAIL_MB:
        reasons.append(f'heap líquido {net:.2f}MB e inclinação {sl:.3f}MB/ciclo')
    if ups >= CYCLES - 5 and net > 1.0:
        reasons.append(f'crescimento quase monotônico ({ups}/{len(heap)-1} subidas)')
    if d['listenersNet'] > LISTENER_NET_FAIL:
        reasons.append(f'listeners +{d["listenersNet"]}')
    if d['timersNet'] > RESOURCE_NET_FAIL:
        reasons.append(f'timers +{d["timersNet"]}')
    if d['observersNet'] > RESOURCE_NET_FAIL:
        reasons.append(f'observers +{d["observersNet"]}')
    if d['audioOpenLast'] > 0:
        reasons.append(f'AudioContext aberto={d["audioOpenLast"]}')
    if d['broadcastOpenLast'] > 0:
        reasons.append(f'BroadcastChannel aberta={d["broadcastOpenLast"]}')
    d['verdict'] = 'FALHA' if reasons else 'OK'
    d['reasons'] = reasons
    return d


def open_and_close(page, mod):
    if mod.get('api'):
        page.evaluate("window.OnAirInspector.open({type:'cam-fixa'})")
        page.wait_for_selector(mod['panel'], timeout=5000)
        page.wait_for_timeout(90)
        page.keyboard.press('Escape')  # fecha o inspetor como usuário real
    else:
        page.click('#' + mod['button'], timeout=6000)
        page.wait_for_selector(mod['panel'], timeout=6000, state='attached')
        page.wait_for_timeout(120)
        close = page.locator('#onair-extra-module > button')
        close.focus(timeout=6000)
        page.keyboard.press('Enter')  # teclado real; cliques podem ser interceptados pelo módulo
        page.wait_for_selector('#onair-extra-module', state='detached', timeout=6000)
    page.wait_for_timeout(60)


results = []
console_errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-precise-memory-info'])
    context = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    context.route('**/src/engine/graph.js', route_patch)
    context.add_init_script(INSTRUMENT)

    page = context.new_page()
    page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: console_errors.append(str(e)))
    page.on('response', lambda r: console_errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    page.goto(f'{BASE}/index.html', wait_until='domcontentloaded', timeout=60000)
    page.wait_for_timeout(1200)
    page.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    cdp = context.new_cdp_session(page)
    cdp.send('HeapProfiler.enable')

    for mod in MODULES:
        present = True if mod.get('api') else page.locator('#' + mod['button']).count() > 0
        if mod.get('api'):
            present = page.evaluate('!!(window.OnAirInspector && window.OnAirInspector.open)')
        if not present:
            results.append({'module': mod['name'], 'verdict': 'SKIP', 'reason': 'módulo indisponível', 'src': mod['src']})
            print(f'{mod["name"]:20s} SKIP (indisponível)', flush=True)
            continue
        samples, errors = [], []
        try:
            open_and_close(page, mod)  # warm-up: descarga de import/caching fora da série
            cdp.send('HeapProfiler.collectGarbage')
            samples.append(page.evaluate('window.__qaSample()'))
            for _ in range(CYCLES):
                open_and_close(page, mod)
                cdp.send('HeapProfiler.collectGarbage')
                samples.append(page.evaluate('window.__qaSample()'))
        except Exception as exc:
            errors.append(str(exc).split('\n')[0][:180])
        growth = evaluate_growth(samples) if samples else {'verdict': 'ERRO', 'reasons': ['sem amostras']}
        growth.update({'module': mod['name'], 'cycles': CYCLES, 'src': mod['src'],
                       'errors': errors, 'samples': samples})
        results.append(growth)
        print(f'{mod["name"]:20s} {growth["verdict"]:5s} heap {growth.get("heapFirstMb","-")}->'
              f'{growth.get("heapLastMb","-")}MB delta={growth.get("heapNetMb","-")}MB '
              f'slope={growth.get("heapSlopeMbPerCycle","-")}MB/ciclo '
              f'listeners delta={growth.get("listenersNet","-")} '
              f'razões={growth.get("reasons",[])}', flush=True)

    # Estações: 20 aberturas (navegação) e fechamentos (nova navegação) na mesma página/renderer.
    for mod in STATION_MODULES:
        samples, errors = [], []
        try:
            page.goto(f'{BASE}/operacao/estacoes.html', wait_until='domcontentloaded', timeout=60000)
            page.wait_for_timeout(500)
            cdp.send('HeapProfiler.collectGarbage')
            samples.append(page.evaluate('window.__qaSample()'))
            for _ in range(CYCLES):
                page.goto(f'{BASE}/operacao/estacoes.html', wait_until='domcontentloaded', timeout=60000)
                page.wait_for_timeout(260)
                tabs = page.eval_on_selector_all('#stationTabs button', 'els=>els.map(e=>e.dataset.station)')
                for tab in (['cortar', 'replay', 'gc', 'audio', 'streaming', 'ptz', 'diretor']
                            if mod['tab'] is None else [mod['tab']]):
                    if tab not in tabs:
                        continue
                    page.click(f'#stationTabs button[data-station="{tab}"]', timeout=5000)
                    page.wait_for_timeout(70)
                if mod['tab'] is None and page.locator('#streamFaults button').count():
                    page.click('#streamFaults button[data-fault="dropped"]', timeout=5000)
                    page.click('#streamRecover button[data-action="lower-bitrate"]', timeout=5000)
                    page.wait_for_timeout(100)
                cdp.send('HeapProfiler.collectGarbage')
                samples.append(page.evaluate('window.__qaSample()'))
        except Exception as exc:
            errors.append(str(exc).split('\n')[0][:180])
        growth = evaluate_growth(samples) if samples else {'verdict': 'ERRO', 'reasons': ['sem amostras']}
        growth.update({'module': mod['name'], 'cycles': CYCLES, 'src': mod['src'],
                       'errors': errors, 'samples': samples})
        results.append(growth)
        print(f'{mod["name"]:20s} {growth["verdict"]:5s} heap {growth.get("heapFirstMb","-")}->'
              f'{growth.get("heapLastMb","-")}MB delta={growth.get("heapNetMb","-")}MB '
              f'slope={growth.get("heapSlopeMbPerCycle","-")}MB/ciclo '
              f'listeners delta={growth.get("listenersNet","-")} '
              f'razões={growth.get("reasons",[])}', flush=True)

    browser.close()

fails = [r for r in results if r['verdict'] == 'FALHA']
report = {
    'suite': 'qa_leaks',
    'at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
    'base': BASE, 'cyclesPerModule': CYCLES,
    'thresholds': {'heapNetMb': HEAP_NET_FAIL_MB, 'heapSlopeMbPerCycle': HEAP_SLOPE_FAIL_MB,
                   'listenersNet': LISTENER_NET_FAIL, 'resourceNet': RESOURCE_NET_FAIL,
                   'nearMonotonicIncreases': CYCLES - 5},
    'method': 'GC CDP antes de cada amostra; medição iniciada após 1 ciclo de warm-up; contadores instrumentados em memória.',
    'consoleErrors': console_errors[:10],
    'results': results,
    'verdict': 'FALHA' if fails else 'OK',
    'failureModules': [r['module'] for r in fails],
}
out = os.environ.get('QA_LEAKS_OUT')
if out:
    with open(out, 'w', encoding='utf-8') as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)
    print('Relatório:', out)
print(f'\nVEREDITO: {report["verdict"]} · {len(fails)} módulo(s) com suspeita: {report["failureModules"]}')
sys.exit(1 if fails else 0)
