"""QA real da fundação 2D/3D: WebGL2, vistas, seleção, fallback e estado canônico.

Uso: python tests/e2e/qa_scene3d.py
Lê homologacao/server.port (ou QA_PORT); se o servidor não estiver no ar, sobe
um http.server local somente para o teste e o encerra no final. A página de teste
tem CSP `script-src 'self'` (sem CDN) e NÃO carrega index.html/app.js.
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


MOUNT = """async ({ forceFallback }) => {
  const contract = await import('/src/data/scene-state.js');
  const ui = await import('/src/ui/scene3d.js');
  const { CATALOG } = await import('/src/data/equipment.js');
  const bench = {
    devices: [
      { uid: 't', type: 'local-tomada', x: 10, y: 20 },
      { uid: 'cam1', type: 'cam-fixa', x: 30, y: 40 },
      { uid: 'net', type: 'local-internet', x: 50, y: 60 },
      { uid: 'mon1', type: 'monitor', x: 70, y: 80 }
    ],
    cables: [
      { id: 'ac1', from: { uid: 't', port: 'out-ac-1' }, to: { uid: 'cam1', port: 'in-ac-1' }, type: 'ac' },
      { id: 'sd1', from: { uid: 'cam1', port: 'out-sdi-1' }, to: { uid: 'net', port: 'in-rj45-1' }, type: 'sdi' }
    ]
  };
  const venue = { id: 'qa', bounds: { width: 20, depth: 12 }, visit: { cableLengthBonus: 0 } };
  const state = contract.createSceneState({ bench, venue, catalog: CATALOG });
  const host = document.createElement('div');
  host.id = forceFallback ? 'sceneHostFallback' : 'sceneHost';
  host.style.cssText = 'width:100%;height:460px';
  document.body.appendChild(host);
  const controller = ui.mountScene3d({ doc: document, win: window, host, state,
    profile: 'equilibrado', forceFallback: !!forceFallback });
  if (forceFallback) window.__sceneFallback = controller;
  else { window.__scene = controller; window.__state = state; }
  window.__contract = contract;
  return { diag: controller.diagnostic(), root: !!document.getElementById('onair-scene3d') };
}"""

PORT, SERVER = port_or_start()
BASE = f'http://127.0.0.1:{PORT}'
HARNESS = f'{BASE}/__scene3d_harness.html'
HARNESS_HTML = (
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
    '<meta http-equiv="Content-Security-Policy" '
    'content="default-src \'self\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; '
    'img-src \'self\' data: blob:; connect-src \'self\'">'
    '<title>Scene3D QA</title><style>body{margin:0;background:#05080f}</style>'
    '</head><body></body></html>'
)


def wire(page):
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.route(HARNESS, lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=HARNESS_HTML))
    page.goto(HARNESS)
    page.wait_for_timeout(120)


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        wire(page)
        mounted = page.evaluate(MOUNT, {'forceFallback': False})
        check('01 módulo monta sozinho (sem app.js/index.html)', mounted['root'])
        check('02 canvas presente e dimensionado',
              page.locator('[data-scene-canvas]').count() == 1
              and mounted['diag']['canvas']['pixelWidth'] > 0
              and mounted['diag']['canvas']['pixelHeight'] > 0,
              str(mounted['diag']['canvas']))
        renderer = page.get_attribute('#onair-scene3d', 'data-renderer')
        check('03 renderer declarado honestamente', renderer == mounted['diag']['renderer']
              and renderer in ('webgl2', '2d-fallback'), f'{renderer} / {mounted["diag"]["renderer"]}')
        check('04 vista inicial é isométrica', page.get_attribute('#onair-scene3d', 'data-view') == 'iso')
        for mode in ('top', 'perspective', 'inspect'):
            page.click(f'[data-scene-view="{mode}"]')
            check(f'05 troca de vista -> {mode}',
                  page.get_attribute('#onair-scene3d', 'data-view') == mode
                  and page.get_attribute(f'[data-scene-view="{mode}"]', 'aria-pressed') == 'true')
        page.click('[data-scene-view="iso"]')

        check('06 lista tem um botão por equipamento', page.locator('[data-scene-select]').count() == 4)
        page.click('[data-scene-select="cam1"]')
        check('07 seleção por lista atualiza estado e legenda',
              page.get_attribute('#onair-scene3d', 'data-selected') == 'cam1'
              and 'cam1' in page.inner_text('[data-scene-status]'))

        target = page.evaluate("window.__scene.screenPosition('net')")
        box = page.locator('[data-scene-canvas]').bounding_box()
        page.mouse.click(box['x'] + target['x'], box['y'] + target['y'])
        check('08 seleção por clique no canvas', page.evaluate("window.__scene.diagnostic().selected") == 'net',
              str(target))

        page.evaluate("window.__scene.setProfile('alto')")
        hi = page.evaluate('window.__scene.diagnostic()')
        check('09 perfil alto aplicado', hi['profile'] == 'alto' and page.get_attribute('#onair-scene3d', 'data-profile') == 'alto')
        page.evaluate("window.__scene.setProfile('economico')")
        eco = page.evaluate('window.__scene.diagnostic()')
        check('10 perfil econômico limita pixelRatio', eco['profile'] == 'economico' and eco['pixelRatio'] <= 1,
              str(eco['pixelRatio']))

        before = page.evaluate('window.__scene.diagnostic().camera')
        page.evaluate('window.__scene.orbit(40, 10); window.__scene.zoom(120)')
        after = page.evaluate('window.__scene.diagnostic().camera')
        check('11 órbita e zoom alteram câmera', before != after, f'{before} -> {after}')

        lengths = page.evaluate("""() => {
          const c = window.__contract, s = window.__state;
          const moved = c.setDevicePose(s, 'cam1', { z: 12 });
          return { before: c.cableLength(s, 'sd1'), after: c.cableLength(moved, 'sd1'), name: c.sceneSummary(moved).devices.find(d => d.uid === 'cam1').inAir };
        }""")
        check('12 pose 3D muda comprimento do cabo (estado canônico)',
              lengths['after'] > lengths['before'] + 9, str(lengths))
        page.evaluate("window.__scene.setState(window.__contract.setDevicePose(window.__state, 'cam1', { z: 12 }))")
        check('13 setState reflete pose sem recriar inventário',
              page.evaluate('window.__scene.diagnostic().deviceCount') == 4)

        off = page.evaluate("""() => {
          const c = window.__contract;
          const s = c.setDevicePower(window.__state, 'cam1', false);
          return { inAir: c.sceneSummary(s).devices.find(d => d.uid === 'cam1').inAir,
                   benchPower: c.to2DBench(s).devices.find(d => d.uid === 'cam1').power };
        }""")
        check('14 desligar na 2D apaga o sinal na 3D', off['inAir'] is False and off['benchPower'] is False, str(off))
        page.screenshot(path=os.path.join(OUT, 'scene3d-desktop.png'), full_page=True)

        fallback = page.evaluate(MOUNT, {'forceFallback': True})
        check('15 fallback forçado usa canvas 2D (sem WebGL)',
              fallback['diag']['renderer'] == '2d-fallback'
              and page.get_attribute('#sceneHostFallback #onair-scene3d', 'data-renderer') == '2d-fallback')
        check('16 legenda do fallback é explícita',
              'fallback' in page.inner_text('#sceneHostFallback [data-scene-status]').lower())
        painted = page.evaluate("""() => {
          const c = document.querySelector('#sceneHostFallback canvas');
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let painted = 0;
          for (let i = 0; i < d.length; i += 400) if (d[i] > 20 || d[i+1] > 30 || d[i+2] > 45) painted++;
          return painted;
        }""")
        check('17 fallback desenha cena (pixels não vazios)', painted > 20, str(painted))
        page.locator('#sceneHostFallback').screenshot(path=os.path.join(OUT, 'scene3d-fallback.png'))

        reduced = page.evaluate("""() => { window.__scene.setReducedMotion(true); return window.__scene.diagnostic(); }""")
        check('18 redução de movimento desativa animação', reduced['reducedMotion'] is True)

        frame_ms = page.evaluate('window.__scene.diagnostic().lastFrameMs')
        check('19 orçamento de frame (CPU de desenho) < 16 ms', frame_ms < 16, f'{frame_ms} ms')

        mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
        wire(mobile)
        m = mobile.evaluate(MOUNT, {'forceFallback': False})
        box_m = mobile.locator('[data-scene-canvas]').bounding_box()
        check('20 mobile 390: canvas cabe na largura e é visível',
              box_m['width'] <= 390 and box_m['width'] > 0 and box_m['height'] > 100, str(box_m))
        check('21 mobile 390: vistas continuam acessíveis', mobile.is_visible('[data-scene-view="inspect"]'))
        mobile.screenshot(path=os.path.join(OUT, 'scene3d-mobile-390.png'), full_page=True)
        check('22 sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
        browser.close()
finally:
    if SERVER is not None:
        SERVER.terminate()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
