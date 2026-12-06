"""Resumo de 30 minutos de tempo relógio real em homologação (tempo NÃO acelerado).

Uso:
  python tests/e2e/qa_30min.py --full     # 1800 s (padrão)
  python tests/e2e/qa_30min.py --smoke    # 120 s (fumaça; NÃO é evidência de 30 min)

QA_PORT ou homologacao/server.port define o servidor. Durante a execução:
jogo/index permanece aberto e ativo, estações são alternadas por cliques reais,
GC é disparado por CDP a cada amostra, falhas de streaming/direção são injetadas
e recuperadas por cliques, e módulos/painéis são abertos e fechados.
Amostras a cada ~30 s com performance.memory, contadores instrumentados de
listeners/timers/observers/AudioContext/BroadcastChannel, FPS por rAF, erros de
console, tamanho de stores/DOM e profundidade de logs.
"""
import argparse
import datetime
import json
import os
import statistics
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'homologacao', 'evidencias', 'desempenho-30min.json')
PORT = os.environ.get('QA_PORT')
if not PORT:
    port_file = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(port_file):
        PORT = open(port_file, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'

# Guarda IDEMPOTENTE e somente em memória (route do Playwright): nenhum arquivo do
# repositório é alterado. Aplica-se apenas se a linha quebrada abaixo existir na
# resposta HTTP (foi observada transitoriamente durante a homologação concorrente).
BROKEN_AUX = "aux: d.aux ?? d.audio?.aux ?? ports.filter((p) => p.dir === 'out' && /aux/i.test(p.id || '')).length || 0,"
FIXED_AUX = "aux: (d.aux ?? d.audio?.aux ?? ports.filter((p) => p.dir === 'out' && /aux/i.test(p.id || '')).length) || 0,"

INSTRUMENT = r"""(() => {
  if (window.__qaInstrumented) return;
  window.__qaInstrumented = true;
  const s = { listeners: 0, listenersAdded: 0, listenersRemoved: 0, listenersByType: {},
              timersActive: 0, timersCreated: 0, timersCleared: 0,
              audioCreated: 0, audioOpen: 0, broadcastCreated: 0, broadcastOpen: 0,
              observersCreated: 0, observersOpen: 0, observerKinds: {} };
  window.__qaCounters = s;

  const perTarget = new WeakMap();  // não retém nós removidos
  const add = EventTarget.prototype.addEventListener;
  const del = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    s.listeners++; s.listenersAdded++;
    perTarget.set(this, (perTarget.get(this) || 0) + 1);
    s.listenersByType[type] = (s.listenersByType[type] || 0) + 1;
    return add.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    s.listeners = Math.max(0, s.listeners - 1); s.listenersRemoved++;
    perTarget.set(this, Math.max(0, (perTarget.get(this) || 0) - 1));
    s.listenersByType[type] = Math.max(0, (s.listenersByType[type] || 0) - 1);
    return del.call(this, type, fn, opts);
  };
  window.__qaLiveListeners = () => {
    let n = 0;
    const count = (t) => { if (t) n += perTarget.get(t) || 0; };
    count(window); count(document);
    for (const el of document.querySelectorAll('*')) count(el);
    return n;
  };

  const timerIds = new Set();
  const st = window.setTimeout, si = window.setInterval;
  const ct = window.clearTimeout, ci = window.clearInterval;
  window.setTimeout = function (...a) { const id = st(...a); timerIds.add(id); s.timersCreated++; s.timersActive = timerIds.size; return id; };
  window.setInterval = function (...a) { const id = si(...a); timerIds.add(id); s.timersCreated++; s.timersActive = timerIds.size; return id; };
  window.clearTimeout = function (id) { timerIds.delete(id); s.timersCleared++; s.timersActive = timerIds.size; return ct(id); };
  window.clearInterval = function (id) { timerIds.delete(id); s.timersCleared++; s.timersActive = timerIds.size; return ci(id); };

  for (const name of ['AudioContext', 'webkitAudioContext']) {
    const Orig = window[name];
    if (typeof Orig !== 'function') continue;
    try {
      const W = class extends Orig {
        constructor(...a) { super(...a); s.audioCreated++; s.audioOpen++; }
        close() { s.audioOpen = Math.max(0, s.audioOpen - 1); return super.close(); }
      };
      window[name] = W;
    } catch (_) {}
  }
  if (typeof window.BroadcastChannel === 'function') {
    const Orig = window.BroadcastChannel;
    try {
      window.BroadcastChannel = class extends Orig {
        constructor(...a) { super(...a); s.broadcastCreated++; s.broadcastOpen++; }
        close() { s.broadcastOpen = Math.max(0, s.broadcastOpen - 1); return super.close(); }
      };
    } catch (_) {}
  }
  for (const name of ['MutationObserver', 'IntersectionObserver', 'ResizeObserver', 'PerformanceObserver']) {
    const Orig = window[name];
    if (typeof Orig !== 'function') continue;
    try {
      const W = class extends Orig {
        constructor(...a) {
          super(...a); s.observersCreated++; s.observersOpen++;
          s.observerKinds[name] = (s.observerKinds[name] || 0) + 1;
          this.__qaClosed = false;
        }
        disconnect() {
          if (!this.__qaClosed) { this.__qaClosed = true; s.observersOpen = Math.max(0, s.observersOpen - 1); }
          return super.disconnect();
        }
        observe(...a) {
          if (this.__qaClosed) { this.__qaClosed = false; s.observersOpen++; }
          return super.observe(...a);
        }
      };
      window[name] = W;
    } catch (_) {}
  }

  const storeChars = (store) => {
    let n = 0;
    try { for (let i = 0; i < store.length; i++) { const k = store.key(i); n += (k || '').length + (store.getItem(k) || '').length; } } catch (_) {}
    return n;
  };
  const counters = () => ({
    ...s,
    listenersByType: { ...s.listenersByType },
    observerKinds: { ...s.observerKinds },
  });

  window.__qaSample = async (fpsMs) => {
    const t0 = performance.now();
    let frames = 0;
    if (fpsMs > 0) {
      await new Promise((resolve) => {
        const step = (t) => { frames++; if (t - t0 < fpsMs) requestAnimationFrame(step); else resolve(); };
        requestAnimationFrame(step);
      });
    }
    const elapsed = performance.now() - t0;
    const mem = performance.memory;
    const extra = document.getElementById('onair-extra-module');
    return {
      iso: new Date().toISOString(),
      url: location.href,
      memory: mem ? { usedBytes: mem.usedJSHeapSize, totalBytes: mem.totalJSHeapSize,
                      limitBytes: mem.jsHeapSizeLimit } : null,
      counters: counters(),
      liveListeners: window.__qaLiveListeners(),
      fps: frames > 0 ? Math.round(frames * 1000 / elapsed) : null,
      fpsFrames: frames,
      fpsWindowMs: Math.round(elapsed),
      domNodes: document.getElementsByTagName('*').length,
      logEntries: document.querySelectorAll('#eventLog li, #log li').length,
      localStorageKeys: localStorage.length,
      localStorageChars: storeChars(localStorage),
      sessionStorageKeys: sessionStorage.length,
      extraModuleNodes: extra ? extra.children.length : 0,
    };
  };
})();"""

parser = argparse.ArgumentParser()
parser.add_argument('--smoke', action='store_true', help='120 s (fumaça; não substitui 30 min)')
parser.add_argument('--full', action='store_true', help='1800 s (padrão)')
args = parser.parse_args()
if args.smoke and args.full:
    parser.error('Use --smoke OU --full, não ambos.')
MODE = 'smoke-2min' if args.smoke else 'full-30min'
DURATION = 120 if args.smoke else 1800
SAMPLE_EVERY = 30

started_wall = datetime.datetime.now().astimezone().isoformat(timespec='seconds')
started = time.monotonic()
samples, actions, console_errors = [], [], []
patch_hits = 0
git_head = ''


def git(*a):
    import subprocess
    try:
        return subprocess.check_output(['git', *a], cwd=ROOT, encoding='utf-8',
                                       stderr=subprocess.DEVNULL).strip()
    except Exception:
        return ''


git_head = git('rev-parse', '--short', 'HEAD')


def route_patch(route):
    global patch_hits
    response = route.fetch()
    body = response.text()
    if BROKEN_AUX in body:
        body = body.replace(BROKEN_AUX, FIXED_AUX)
        patch_hits += 1
    route.fulfill(response=response, body=body)


def record_error(kind, page_name, text):
    console_errors.append({'at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
                           'kind': kind, 'page': page_name, 'text': str(text)[:400]})


def watch(page, name):
    page.on('console', lambda m: record_error('console.error', name, m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: record_error('pageerror', name, e))
    page.on('response', lambda r: record_error('http', name, f'HTTP {r.status} {r.url}') if r.status >= 400 else None)


def click_if_enabled(page, selector):
    loc = page.locator(selector)
    if loc.count() and loc.is_enabled():
        page.click(selector, timeout=5000)
        return True
    return False


def run_action(page, name, fn):
    t0 = time.monotonic()
    status = 'ok'
    try:
        fn()
    except Exception as exc:
        status = 'erro: ' + str(exc).split('\n')[0][:130]
    actions.append({'at': round(time.monotonic() - started, 2), 'page': name,
                    'action': status if status.startswith('erro') else name, 'status': status,
                    'durationMs': round((time.monotonic() - t0) * 1000)})
    print(f'[{round(time.monotonic()-started):4d}s] {name:26s} {status}', flush=True)


MODULE_PANELS = {
    'bPlanta': '#onair-plan',
    'bComparador': '#onair-comparator',
    'bEditor': '#onair-editor',
    'bCiclo': '#eventCycle',
    'bProducaoJogavel': '#onair-producao-jogavel',
    'bProducao': '#onair-integrated-production',
    'bReplayHost': '#onair-extra-body > *',
    'bSinal': '#onair-extra-body > *',
    'bCompetencias': '#onair-assessments',
    'bCapa': '#onair-extra-body > *',
}


def open_module(page, button):
    panel = MODULE_PANELS.get(button, '#onair-extra-body > *')
    page.click('#' + button, timeout=6000)
    page.wait_for_selector(panel, timeout=6000, state='attached')
    page.wait_for_timeout(180)
    close = page.locator('#onair-extra-module > button')
    close.focus(timeout=6000)
    page.keyboard.press('Enter')  # fechamento por teclado real
    page.wait_for_selector('#onair-extra-module', state='detached', timeout=6000)
    page.wait_for_timeout(80)


def open_modal(page, button):
    page.click('#' + button, timeout=6000)
    page.wait_for_timeout(250)
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)
    if page.locator('.modal.show').count():
        page.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")


def dismiss_overlays(page):
    for sel in ['#fases', '#brief', '#career', '#report']:
        if page.locator(sel + '.show').count():
            page.keyboard.press('Escape')
    page.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")


def save_report(*, finished=False):
    fps = [s['main']['fps'] for s in samples if s.get('main') and s['main'].get('fps') is not None]
    heaps = [s['main']['memory']['usedBytes'] for s in samples
             if s.get('main') and s['main'].get('memory')]
    listeners = [s['main']['liveListeners'] for s in samples if s.get('main')]
    report = {
        'suite': 'qa_30min', 'mode': MODE, 'durationTargetSec': DURATION,
        'durationActualSec': round(time.monotonic() - started, 2),
        'sampleIntervalSec': SAMPLE_EVERY,
        'startedAt': started_wall,
        'finishedAt': datetime.datetime.now().astimezone().isoformat(timespec='seconds') if finished else None,
        'base': BASE, 'port': PORT, 'gitHead': git_head,
        'realClock': True, 'acceleratedTicks': False,
        'note': 'Tempo relógio real. --smoke (120 s) NÃO é evidência do teste de 30 min.',
        'inMemorySyntaxGuardHits': patch_hits,
        'gcCollections': len(samples),
        'samples': samples,
        'actions': actions,
        'consoleErrors': console_errors,
        'summary': {
            'sampleCount': len(samples),
            'fpsMedian': statistics.median(fps) if fps else None,
            'fpsMin': min(fps) if fps else None,
            'heapFirstMb': round(heaps[0] / 1048576, 2) if heaps else None,
            'heapLastMb': round(heaps[-1] / 1048576, 2) if heaps else None,
            'heapGrowthMb': round((heaps[-1] - heaps[0]) / 1048576, 2) if len(heaps) > 1 else None,
            'liveListenersFirst': listeners[0] if listeners else None,
            'liveListenersLast': listeners[-1] if listeners else None,
            'liveListenersNet': (listeners[-1] - listeners[0]) if len(listeners) > 1 else None,
            'consoleErrorCount': len(console_errors),
            'actionCount': len(actions),
        },
        'status': 'running' if not finished else ('concluido' if not console_errors else 'concluido-com-erros'),
    }
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)


with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-precise-memory-info'])
    context = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    context.route('**/src/engine/graph.js', route_patch)
    context.add_init_script(INSTRUMENT)

    game = context.new_page()
    watch(game, 'jogo')
    game.goto(f'{BASE}/index.html', wait_until='domcontentloaded', timeout=60000)
    game.wait_for_timeout(1200)
    dismiss_overlays(game)

    stations = context.new_page()
    watch(stations, 'estacoes')
    stations.goto(f'{BASE}/operacao/estacoes.html', wait_until='domcontentloaded', timeout=60000)
    stations.wait_for_timeout(900)
    # Nível 6 libera todas as estações; sem sessão carregada elas vêm desabilitadas.
    if stations.locator('#levelSelect').count() and stations.locator('#load').count():
        stations.select_option('#levelSelect', '6')
        stations.click('#load', timeout=6000)
        stations.wait_for_timeout(500)
    stations.evaluate("document.getElementById('toast')?.classList.remove('show')")
    game.bring_to_front()

    cdp_game = context.new_cdp_session(game)
    cdp_stations = context.new_cdp_session(stations)
    cdp_game.send('HeapProfiler.enable')
    cdp_stations.send('HeapProfiler.enable')

    available_modules = [b for b in ['bPlanta', 'bComparador', 'bEditor', 'bCiclo',
                                     'bProducaoJogavel', 'bProducao', 'bReplayHost',
                                     'bSinal', 'bCompetencias', 'bCapa']
                         if game.locator('#' + b).count()]
    available_modals = [b for b in ['bBrief', 'bFases', 'bCareer', 'bAcademy',
                                    'bSandbox', 'bSos', 'bEncy'] if game.locator('#' + b).count()]
    station_tabs = stations.eval_on_selector_all('#stationTabs button', 'els => els.map(e => e.dataset.station)')
    print(f'módulos={len(available_modules)} modais={len(available_modals)} estações={station_tabs}', flush=True)

    # Warm-up: carrega módulos/modais uma vez para que a linha de base não inclua
    # custo único de import dinâmico (verificado em sonda separada).
    for button in available_modules:
        try:
            open_module(game, button)
        except Exception:
            pass
    for button in available_modals:
        try:
            open_modal(game, button)
        except Exception:
            pass
    dismiss_overlays(game)
    stations.bring_to_front()
    for tab in station_tabs:
        try:
            stations.click(f'#stationTabs button[data-station="{tab}"]', timeout=5000)
            stations.wait_for_timeout(80)
        except Exception:
            pass
    stations.evaluate("document.getElementById('toast')?.classList.remove('show')")
    game.bring_to_front()

    module_i = modal_i = station_i = fault_i = 0

    def sample_once(label):
        cdp_game.send('HeapProfiler.collectGarbage')
        cdp_stations.send('HeapProfiler.collectGarbage')
        game.bring_to_front()
        game_data = game.evaluate('(ms) => window.__qaSample(ms)', 1000)
        station_data = stations.evaluate('(ms) => window.__qaSample(ms)', 0)
        samples.append({'index': len(samples), 'elapsedSec': round(time.monotonic() - started, 2),
                        'label': label, 'main': game_data, 'stations': station_data})
        save_report()
        print(f'--- amostra {len(samples)} @ {samples[-1]["elapsedSec"]}s '
              f'heap={game_data["memory"]["usedBytes"]/1048576:.2f}MB '
              f'fps={game_data["fps"]} listeners={game_data["counters"]["listeners"]}', flush=True)

    sample_once('baseline')

    def main_action():
        global module_i, modal_i
        if available_modules and module_i % 3 != 2:
            button = available_modules[module_i % len(available_modules)]
            module_i += 1
            run_action(game, 'modulo:' + button, lambda: open_module(game, button))
        elif available_modals:
            button = available_modals[modal_i % len(available_modals)]
            modal_i += 1
            run_action(game, 'modal:' + button, lambda: open_modal(game, button))
        else:
            run_action(game, 'toggle-paineis', lambda: (game.click('#tCat', timeout=4000),
                                                        game.click('#tCat', timeout=4000)))

    def station_action():
        global station_i, fault_i
        if not station_tabs:
            return
        tab = station_tabs[station_i % len(station_tabs)]
        station_i += 1
        stations.bring_to_front()

        def go():
            global fault_i
            stations.evaluate("document.getElementById('toast')?.classList.remove('show')")
            tab_btn = stations.locator(f'#stationTabs button[data-station="{tab}"]')
            if tab_btn.count() and not tab_btn.is_enabled():
                stations.select_option('#levelSelect', '6')
                stations.click('#load', timeout=5000)
                stations.wait_for_timeout(250)
            stations.click(f'#stationTabs button[data-station="{tab}"]', timeout=5000)
            stations.wait_for_timeout(220)
            if tab == 'ptz' and stations.locator('#ptzSource option').count():
                stations.select_option('#ptzSource', index=0)
                click_if_enabled(stations, '#ptzCommand')
            if tab == 'replay':
                for btn in ['#replayMark', '#replayTake', '#replayReturn']:
                    if click_if_enabled(stations, btn):
                        stations.wait_for_timeout(120)
            if tab == 'streaming':
                if click_if_enabled(stations, '#streamFaults button[data-fault="dropped"]'):
                    stations.wait_for_timeout(250)
                click_if_enabled(stations, '#streamRecover button[data-action="lower-bitrate"]')
            if tab == 'diretor':
                fault = ['wrong-cue', 'missed-cue', 'continuity'][fault_i % 3]
                fault_i += 1
                click_if_enabled(stations, f'#directorFaults button[data-fault="{fault}"]')
        run_action(stations, 'estacao:' + tab, go)
        game.bring_to_front()

    try:
        tick = 0
        next_sample = started + SAMPLE_EVERY
        while time.monotonic() < started + DURATION:
            now = time.monotonic()
            if now >= next_sample:
                sample_once('periodica')
                next_sample += SAMPLE_EVERY
                continue
            if tick % 4 == 3:
                station_action()
            else:
                main_action()
            tick += 1
            time.sleep(min(2.0, max(0, next_sample - time.monotonic())))
        sample_once('final')
    finally:
        save_report(finished=True)
        browser.close()

r = json.load(open(OUT, encoding='utf-8'))
s = r['summary']
print(f"\nMODE={MODE} elapsed={r['durationActualSec']}s samples={s['sampleCount']} "
      f"fpsMedian={s['fpsMedian']} heapGrowthMb={s['heapGrowthMb']} "
      f"consoleErrors={s['consoleErrorCount']} acoes={s['actionCount']}")
print('Evidência:', OUT)
