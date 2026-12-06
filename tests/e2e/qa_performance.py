"""Medições de laboratório (NÃO dados de campo) com Playwright: LCP, CLS, INP,
TBT aproximado, carregamento e bytes transferidos. 3 execuções frescas, com
mediana e variância amostral. Interações reais via page.click().

Uso: python tests/e2e/qa_performance.py   (QA_PORT ou homologacao/server.port)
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
RUNS = 3

# Guarda IDEMPOTENTE somente em memória; não toca arquivos do repositório.
BROKEN_AUX = "aux: d.aux ?? d.audio?.aux ?? ports.filter((p) => p.dir === 'out' && /aux/i.test(p.id || '')).length || 0,"
FIXED_AUX = "aux: (d.aux ?? d.audio?.aux ?? ports.filter((p) => p.dir === 'out' && /aux/i.test(p.id || '')).length) || 0,"

PERF_INIT = r"""(() => {
  const s = window.__perf = { lcp: 0, cls: 0, fcp: 0, longTasks: [], events: [], shifts: [],
                              inp: 0, inpName: null, clickLatencies: [] };
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) s.lcp = Math.max(s.lcp, e.startTime);
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (!e.hadRecentInput) {
          s.cls += e.value;
          s.shifts.push({ value: e.value, start: e.startTime,
            sources: (e.sources || []).slice(0, 3).map((x) => {
              const n = x.node;
              return { node: n ? (n.id || String(n.tagName || '') + '.' + String(n.className || '').slice(0, 40)) : null,
                       fromY: x.previousRect ? Math.round(x.previousRect.y) : null,
                       toY: x.currentRect ? Math.round(x.currentRect.y) : null };
            }) });
        }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.name === 'first-contentful-paint') s.fcp = e.startTime;
    }).observe({ type: 'paint', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.duration > 50) s.longTasks.push({ start: e.startTime, duration: e.duration });
    }).observe({ type: 'longtask', buffered: true });
  } catch (_) {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        s.events.push({ name: e.name, duration: e.duration, interactionId: e.interactionId || 0 });
        if ((e.interactionId || 0) > 0 && e.duration > s.inp) { s.inp = e.duration; s.inpName = e.name; }
      }
    }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  } catch (_) {}
  // INP aproximado por latência de clique -> dois quadros, usado se 'event' não existir.
  for (const type of ['pointerdown', 'click']) {
    document.addEventListener(type, () => {
      const t0 = performance.now();
      requestAnimationFrame(() => requestAnimationFrame(() => s.clickLatencies.push(performance.now() - t0)));
    }, true);
  }
})();"""

patch_hits = [0]


def route_patch(route):
    response = route.fetch()
    body = response.text()
    if BROKEN_AUX in body:
        body = body.replace(BROKEN_AUX, FIXED_AUX)
        patch_hits[0] += 1
    route.fulfill(response=response, body=body)


def dismiss(page):
    page.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")


def close_module(page):
    # Enter no botão de fechar: interação real de teclado, sem clique sintético.
    close = page.locator('#onair-extra-module > button')
    close.focus(timeout=6000)
    page.keyboard.press('Enter')
    page.wait_for_selector('#onair-extra-module', state='detached', timeout=6000)


def interactions(page, errors):
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(f'HTTP {r.status} {r.url}') if r.status >= 400 else None)
    dismiss(page)
    page.click('#bBrief', timeout=6000)
    page.wait_for_timeout(350)
    page.keyboard.press('Escape')
    dismiss(page)
    page.click('#bFases', timeout=6000)
    page.wait_for_timeout(350)
    page.keyboard.press('Escape')
    dismiss(page)
    for button, panel in [('bPlanta', '#onair-plan'),
                          ('bComparador', '#onair-comparator'),
                          ('bCiclo', '#eventCycle')]:
        if not page.locator('#' + button).count():
            continue
        page.click('#' + button, timeout=6000)
        page.wait_for_selector(panel, timeout=6000, state='attached')
        page.wait_for_timeout(250)
        close_module(page)
        page.wait_for_timeout(150)
    dismiss(page)
    page.wait_for_timeout(900)


def collect(page, transfer_bytes):
    raw = page.evaluate("""() => {
      const p = window.__perf || {};
      const nav = (performance.getEntriesByType('navigation') || [{}])[0];
      const res = performance.getEntriesByType('resource') || [];
      const lt = p.longTasks || [];
      return {
        lcpMs: Math.round(p.lcp || 0),
        cls: Math.round((p.cls || 0) * 10000) / 10000,
        clsAtLoad: Math.round((p.clsLoad || 0) * 10000) / 10000,
        topShifts: (p.shifts || []).slice().sort((a, b) => b.value - a.value).slice(0, 5),
        fcpMs: Math.round(p.fcp || 0),
        inpMs: Math.round(p.inp || 0),
        inpName: p.inpName || null,
        inpApproxClickMs: Math.round(Math.max(0, ...(p.clickLatencies || [0]))),
        longTaskCount: lt.length,
        tbtApproxMs: Math.round(lt.reduce((s, t) => s + Math.max(0, t.duration - 50), 0)),
        longTaskMaxMs: Math.round(Math.max(0, ...lt.map((t) => t.duration))),
        eventEntries: (p.events || []).length,
        domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd || 0),
        loadEventMs: Math.round(nav.loadEventEnd || 0),
        responseStartMs: Math.round(nav.responseStart || 0),
        resourceEntries: res.length,
        resourceDecodedBytes: res.reduce((s, r) => s + (r.decodedBodySize || 0), 0),
        transferBytes: 0,
        userAgent: navigator.userAgent,
        viewport: innerWidth + 'x' + innerHeight,
      };
    }""")
    raw['transferBytes'] = sum(transfer_bytes)
    raw['transferKb'] = round(raw['transferBytes'] / 1024, 1)
    return raw


runs = []
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--enable-precise-memory-info'])
    for i in range(RUNS):
        context = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        context.route('**/src/engine/graph.js', route_patch)
        # Fase já escolhida: evita o modal inicial e deslocamentos artificiais de setup.
        context.add_init_script("localStorage.setItem('onair-fase-atual','f1-forum');"
                                "localStorage.setItem('onair-carreira-v1', JSON.stringify({version:3,xp:1000,money:100,cards:3,phases:{'f1-forum':{bestStars:3,bestProfit:100,plays:1}}}));")
        context.add_init_script(PERF_INIT)
        page = context.new_page()
        errors = []
        transfer_bytes = []
        cdp = context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
        cdp.on('Network.loadingFinished', lambda e: transfer_bytes.append(e.get('encodedDataLength', 0)))
        page.goto(f'{BASE}/index.html', wait_until='load', timeout=60000)
        page.wait_for_timeout(700)
        page.evaluate('(v) => { window.__perf.clsLoad = v; }', page.evaluate('window.__perf.cls'))
        interactions(page, errors)
        result = collect(page, transfer_bytes)
        result['run'] = i + 1
        result['consoleErrors'] = errors[:5]
        runs.append(result)
        print(f"execução {i+1}: LCP={result['lcpMs']}ms CLS={result['cls']} "
              f"(carga={result['clsAtLoad']}) INP={result['inpMs']}ms "
              f"INPaprox={result['inpApproxClickMs']}ms TBT~={result['tbtApproxMs']}ms "
              f"load={result['loadEventMs']}ms transfer={result['transferKb']}KB "
              f"erros={result['consoleErrors']}", flush=True)
        context.close()
    browser.close()

METRICS = ['lcpMs', 'cls', 'clsAtLoad', 'inpMs', 'inpApproxClickMs', 'tbtApproxMs', 'longTaskCount',
           'loadEventMs', 'domContentLoadedMs', 'responseStartMs', 'fcpMs', 'transferBytes']
summary = {}
for key in METRICS:
    values = [r[key] for r in runs]
    summary[key] = {
        'runs': values,
        'median': statistics.median(values),
        'variance': statistics.variance(values) if len(values) > 1 else 0.0,
        'stdev': statistics.stdev(values) if len(values) > 1 else 0.0,
    }

report = {
    'suite': 'qa_performance',
    'type': 'laboratório (Chrome headless emulação local, NÃO campo)',
    'at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
    'base': BASE, 'runs': RUNS, 'results': runs, 'summary': summary,
    'inMemorySyntaxGuardHits': patch_hits[0],
    'method': {
        'LCP': 'PerformanceObserver largest-contentful-paint (buffered)',
        'CLS': 'soma de layout-shift sem hadRecentInput',
        'INP': 'maior duration de entry "event" com interactionId>0; fallback aproximado: clique até 2 quadros',
        'TBT': 'soma de (longtask.duration - 50ms), sem janela TTI rigorosa',
        'transferencia': 'soma de Network.loadingFinished.encodedDataLength via CDP, cache desligado',
        'variancia': 'amostral (ddof=1) entre as 3 execuções',
    },
    'limits': ['Headless não reproduz dispositivo real, rede real nem usuário real.',
               'Cache desligado e contexto fresco inflam bytes/load frente a uma sessão aquecida.',
               'INP por observer depende de interação real; valores de laboratório não são percentis de campo.'],
}
print('\n=== MEDIANA / VARIÂNCIA (3 execuções) ===')
for key in METRICS:
    s = summary[key]
    print(f'{key:22s} mediana={s["median"]:>12}  variância={s["variance"]:>14.2f}  runs={s["runs"]}')
out = os.environ.get('QA_PERF_OUT')
if out:
    with open(out, 'w', encoding='utf-8') as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)
    print('Relatório opcional:', out)
