"""QA real do estúdio 3D (P3) — Playwright/Chromium.

Uso: python tests/e2e/qa_studio3d.py
  QA_PORT=<porta> reaproveita um servidor já ativo; sem isso a suíte sobe um
  http.server local na raiz do repositório e o encerra ao final.

Cada verificação lê estado observável (getSnapshot, DOM, pixels do canvas) —
"cena carregou" nunca é aceito como sucesso. Screenshots reais em
homologacao/evidencias/studio3d-*.png.
"""
import json
import os
import socket
import subprocess
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

try:  # Windows/cp1252: os nomes e setas dos checks são UTF-8
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def wait_http(url, seconds=8):
    deadline = time.time() + seconds
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(0.12)
    return False


def start_server():
    configured = os.environ.get('QA_PORT')
    if configured:
        base = f'http://127.0.0.1:{configured}'
        if wait_http(base + '/index.html'):
            return base, None
        print(f'AVISO: QA_PORT={configured} não respondeu; subindo servidor local.')
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        configured = open(f, encoding='utf-8').read().strip()
        base = f'http://127.0.0.1:{configured}'
        if wait_http(base + '/index.html'):
            return base, None
    port = free_port()
    proc = subprocess.Popen(
        [sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'],
        cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f'http://127.0.0.1:{port}'
    if not wait_http(base + '/index.html'):
        proc.terminate()
        raise SystemExit('Não foi possível iniciar o servidor local de homologação.')
    return base, proc


BASE, SERVER = start_server()

# O módulo scene-state do outro agente é usado quando já existe; até lá o
# adaptador oficial deste módulo lê/escreve o próprio state (sem paralelismo).
HAS_SCENE_STATE = os.path.exists(os.path.join(ROOT, 'src', 'data', 'scene-state.js'))
SCENE_IMPORT = ("const sceneState = await import('/src/data/scene-state.js');" if HAS_SCENE_STATE else "const sceneState = null;")

HARNESS = """<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/src/ui/studio3d.css">
<style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0;height:100%;background:#080b0f}#host{width:100%;height:100vh;padding:6px}</style>
</head><body><div id="host"></div>
<script type="module">
window.__qa = { ready:false, actions:[], errors:[] };
try {
  const { CATALOG } = await import('/src/data/equipment.js');
  const layout = await import('/src/data/studio-layout.js');
  const { mountStudio3d, STUDIO3D_CONTRACT } = await import('/src/ui/studio3d.js');
  __SCENE_IMPORT__
  const bench = layout.studioBenchState(CATALOG);
  // scene-state.normalizeVenue lê p.z como ALTURA e p.y como PROFUNDIDADE.
  const placements = layout.STUDIO_EQUIPMENT.map(e => ({
    uid:e.uid, type:e.type, fixed:!e.type, x:e.pose.x,
    y:e.pose.z, z:e.pose.y, rotationY:e.pose.yaw, zoneId:e.zone
  }));
  const state = sceneState ? sceneState.createSceneState({
    bench, catalog:CATALOG,
    venue:{ id:'estudio-podcast-a', placements, bounds:{ width:6.2, depth:5.2 } }
  }) : bench;
  const handle = mountStudio3d({ doc:document, win:window, host:document.getElementById('host'),
    state, catalog:CATALOG, layout:layout.STUDIO_LAYOUT, sceneState,
    onAction:(a)=>window.__qa.actions.push(a) });
  await handle.ready;
  window.__qa.handle = handle;
  window.__qa.contract = STUDIO3D_CONTRACT;
  window.__qa.sceneState = sceneState;
} catch (e) { window.__qa.errors.push(String(e && e.stack || e)); }
window.__qa.ready = true;
</script></body></html>""".replace('__SCENE_IMPORT__', SCENE_IMPORT)


def boot(context):
    page = context.new_page()
    page.route('**/__qa_studio3d.html', lambda route: route.fulfill(
        status=200, content_type='text/html; charset=utf-8', body=HARNESS))
    page.on('console', lambda m: CONSOLE.append('console: ' + m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append('pageerror: ' + str(e)))
    page.goto(BASE + '/__qa_studio3d.html')
    page.wait_for_function('window.__qa && window.__qa.ready === true', timeout=15000)
    return page


def snap(page):
    return page.evaluate('() => window.__qa.handle.getSnapshot()')


def action_types(page):
    return [a['type'] for a in page.evaluate('() => window.__qa.actions')]


def point_of(page, uid):
    return page.evaluate("""(uid) => {
      const h = window.__qa.handle; const p = h.project(uid); const r = h.canvas.getBoundingClientRect();
      return p ? { x: r.left + p.x, y: r.top + p.y } : null;
    }""", uid)


def port_point(page, uid, port):
    return page.evaluate("""([uid, port]) => {
      const h = window.__qa.handle, r = h.canvas.getBoundingClientRect();
      const p = h.ports().find(x => x.uid === uid && x.port === port);
      return p ? { x: r.left + p.x, y: r.top + p.y } : null;
    }""", [uid, port])


def image_key(page):
    return page.evaluate("() => window.__qa.handle.canvas.toDataURL('image/png').length + ':' + window.__qa.handle.canvas.toDataURL('image/png').slice(-180)")


with sync_playwright() as p:
    browser = p.chromium.launch()
    context = browser.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page = boot(context)
    errors = page.evaluate('() => window.__qa.errors')
    check('01 · harness montou sem erro de inicialização', not errors, ' | '.join(errors[:2]))
    check('02 · contrato público e handle global', page.evaluate("() => window.__qa.contract === 'onair.studio3d/1' && !!window.OnAirStudio3D"))
    check('03 · canvas 3D presente e dimensionado', page.evaluate("""() => {
      const c = window.__qa.handle.canvas; return c && c.width > 300 && c.height > 200 && c.getContext('2d') !== null;
    }"""), page.evaluate("() => window.__qa.handle.canvas.width + 'x' + window.__qa.handle.canvas.height"))

    painted = page.evaluate("""() => {
      const c = window.__qa.handle.canvas, d = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const colors = new Set();
      for (let y=0;y<c.height;y+=17) for (let x=0;x<c.width;x+=17) {
        const i=(y*c.width+x)*4; colors.add((d[i]>>3)+','+(d[i+1]>>3)+','+(d[i+2]>>3));
      }
      return colors.size;
    }""")
    check('04 · cena realmente desenhada (muitas cores)', painted > 40, f'{painted} cores amostradas')
    metrics = snap(page)['metrics']
    # WebGL2 agrupa a geometria em lotes (poucas draw calls reais); o caminho
    # Canvas2D pinta triângulo a triângulo (centenas de "draw calls").
    gl_ok = metrics.get('renderer') == 'webgl2' and 1 <= metrics['drawCalls'] <= 16
    sw_ok = metrics.get('renderer') != 'webgl2' and metrics['drawCalls'] > 100
    check('05 · malha e draw calls mensuráveis', metrics['triangles'] > 6000 and (gl_ok or sw_ok),
          f"{metrics.get('renderer')}: {metrics['triangles']} tri / {metrics['drawCalls']} draw calls")
    check('06 · scene-state por nome quando disponível', snap(page)['sceneState']['available'] == HAS_SCENE_STATE,
          f"arquivo presente={HAS_SCENE_STATE}")

    # Inspeção frente/trás: peças reconhecíveis e imagem diferente.
    page.evaluate("() => window.__qa.handle.inspect('cam-01','front')")
    s = snap(page)
    parts = s['inspection']['parts']
    check('07 · inspeção reconhece câmera (corpo/lente/base)', s['inspection']['uid'] == 'cam-01'
          and all(k in parts for k in ['corpo', 'lente', 'base']), ','.join(parts))
    front_key = image_key(page)
    page.evaluate("() => window.__qa.handle.inspect('cam-01','back')")
    back_key = image_key(page)
    check('08 · frente e trás produzem imagens diferentes', snap(page)['inspection']['face'] == 'back' and front_key != back_key)
    check('09 · inspetor mostra uid e portas da câmera',
          'cam-01' in page.inner_text('.s3d-inspector') and
          page.locator('.s3d-port[data-port="out-hdmi-1"]').count() == 1)

    # Clique real na cena seleciona e registra ação.
    page.evaluate("() => window.__qa.handle.setView('iso')")
    pt = point_of(page, 'cadeira-02')
    page.mouse.click(pt['x'], pt['y'])
    check('10 · clique no canvas seleciona equipamento', snap(page)['selected'] == 'cadeira-02', str(snap(page)['selected']))
    check('11 · clique gerou ação verificável', 'select' in action_types(page))

    # Lista lateral também seleciona.
    page.click('.s3d-item[data-select="switcher-01"]')
    check('12 · lista seleciona e troca estado', snap(page)['selected'] == 'switcher-01'
          and action_types(page).count('select') >= 2)

    # Mover muda comprimento do cabo.
    page.evaluate("() => window.__qa.handle.select('cam-01')")
    before = next(c['length'] for c in snap(page)['cables'] if c['id'] == 's-cam1-switcher')
    page.evaluate("() => window.__qa.handle.move('cam-01', 2.60, 1.90)")
    after = next(c['length'] for c in snap(page)['cables'] if c['id'] == 's-cam1-switcher')
    check('13 · mover equipamento atualiza comprimento do cabo', after > before + 0.3, f'{before} m → {after} m')
    check('14 · movimento aparece no log de ações', 'move' in action_types(page))
    before_img = image_key(page)
    page.evaluate("() => window.__qa.handle.rotate('cam-01', 1.1)")
    rotated = next(d['pose']['yaw'] for d in snap(page)['devices'] if d['uid'] == 'cam-01')
    check('15 · rotação muda pose e imagem', abs(rotated - 1.1) < 0.001 and image_key(page) != before_img)

    # Conectar por origem → destino usando clique nas portas do inspetor.
    page.evaluate("() => window.__qa.handle.disconnect('s-cam2-switcher')")
    page.evaluate("() => window.__qa.handle.select('cam-02')")
    count_before = len(snap(page)['cables'])
    page.click('.s3d-port[data-uid="cam-02"][data-port="out-hdmi-1"]')
    pending = snap(page)['pendingPort']
    # O destino é clicado no marcador 3D: trocar a seleção no inspetor limparia
    # a origem pendente, então o clique na porta projetada preserva a intenção.
    pt = port_point(page, 'switcher-01', 'in-hdmi-2')
    page.mouse.click(pt['x'], pt['y'])
    s = snap(page)
    linked = [c for c in s['cables'] if c['from']['uid'] == 'cam-02' and c['to']['uid'] == 'switcher-01']
    check('16 · origem→destino conecta porta por ID',
          pending and pending['port'] == 'out-hdmi-1' and len(s['cables']) == count_before + 1
          and len(linked) == 1 and 'connect' in action_types(page))
    check('17 · comprimento do novo cabo aparece no inspetor', 'm' in page.inner_text('.s3d-cable'))

    # Energia → sinal.
    page.evaluate("() => window.__qa.handle.select('cam-01')")
    page.evaluate("() => window.__qa.handle.setPower('cam-01', false)")
    s = snap(page)
    d = next(x for x in s['devices'] if x['uid'] == 'cam-01')
    c = next(x for x in s['cables'] if x['id'] == 's-cam1-switcher')
    check('18 · desligar apaga o sinal do equipamento e do cabo', not d['active'] and not c['live']
          and 'SEM ENERGIA' in page.inner_text('[data-role="device-state"]'))
    page.evaluate("() => window.__qa.handle.setPower('cam-01', true)")
    check('19 · religar restaura sinal', next(x for x in snap(page)['cables'] if x['id'] == 's-cam1-switcher')['live'])

    # Vistas isométrica / planta / frente / perspectiva.
    keys = []
    for view in ['top', 'front', 'perspective', 'iso']:
        page.evaluate("(v) => window.__qa.handle.setView(v)", view)
        keys.append((view, snap(page)['camera']['name'], image_key(page)))
        page.screenshot(path=os.path.join(OUT, f'studio3d-view-{view}.png'))
    check('20 · vistas isométrica/planta/frente/perspectiva mudam a cena',
          all(k[0] == k[1] for k in keys) and len({k[2] for k in keys}) == 4,
          ', '.join(f'{k[0]}:{k[2][:12]}' for k in keys))

    # Inspector e monitor com a fonte do programa.
    text = page.inner_text('.s3d-inspector')
    check('21 · inspector mostra fonte do monitor e métricas',
          'Monitor:' in text and 'triângulos' in text and snap(page)['monitorSource']['uid'] == 'cam-01')

    # Save → mover → load → recarregar a página.
    page.evaluate('() => { window.__qa.saved = window.__qa.handle.save(); }')
    saved = page.evaluate('() => JSON.parse(JSON.stringify(window.__qa.saved))')
    saved_pose = saved['poses']['cam-01']
    page.evaluate("() => window.__qa.handle.move('cam-01', 2.35, 1.10)")
    moved = next(d['pose'] for d in snap(page)['devices'] if d['uid'] == 'cam-01')
    page.evaluate('() => window.__qa.handle.load(window.__qa.saved)')
    restored = next(d['pose'] for d in snap(page)['devices'] if d['uid'] == 'cam-01')
    check('22 · salvar/recuperar restaura pose na sessão',
          abs(restored['x'] - saved_pose['x']) < 0.01 and abs(moved['x'] - 2.35) < 0.01
          and 'save' in action_types(page) and 'load' in action_types(page))
    page.reload()
    page.wait_for_function('window.__qa && window.__qa.ready === true', timeout=15000)
    reloaded = next(d['pose'] for d in snap(page)['devices'] if d['uid'] == 'cam-01')
    check('23 · montagem recuperada após recarregar a página',
          abs(reloaded['x'] - saved_pose['x']) < 0.01 and abs(reloaded['z'] - saved_pose['z']) < 0.01,
          f"x={reloaded['x']} z={reloaded['z']}")

    # Screenshot de inspeção real.
    page.evaluate("() => window.__qa.handle.inspect('cam-01','front')")
    page.screenshot(path=os.path.join(OUT, 'studio3d-inspecao-cam01.png'))

    # Mobile 390 px.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_timeout(250)
    mobile = page.evaluate("""() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cw: window.__qa.handle.canvas.width,
      inspector: !!document.querySelector('.s3d-inspector')
    })""")
    check('24 · mobile 390 px sem rolagem horizontal e canvas ativo',
          mobile['overflow'] <= 1 and mobile['cw'] > 100 and mobile['inspector'], json.dumps(mobile))
    page.screenshot(path=os.path.join(OUT, 'studio3d-mobile-390.png'))

    # Reduced motion em contexto separado: sem laço de animação.
    rctx = browser.new_context(locale='pt-BR', viewport={'width': 1100, 'height': 760}, reduced_motion='reduce')
    rpage = boot(rctx)
    f1 = rpage.evaluate('() => window.__qa.handle.getMetrics().frames')
    rpage.wait_for_timeout(320)
    f2 = rpage.evaluate('() => window.__qa.handle.getMetrics().frames')
    check('25 · prefers-reduced-motion para o laço de animação',
          rpage.evaluate('() => window.__qa.handle.getMetrics().reducedMotion') and f1 == f2,
          f'frames {f1} → {f2}')

    check('26 · console e página sem erros', not CONSOLE, ' | '.join(CONSOLE[:3]))
    shots = [f for f in os.listdir(OUT) if f.startswith('studio3d-') and f.endswith('.png')]
    big = [f for f in shots if os.path.getsize(os.path.join(OUT, f)) > 5000]
    check('27 · screenshots reais gravados', len(big) >= 5, f'{len(big)} arquivos > 5 KB')

    rctx.close()
    context.close()
    browser.close()

if SERVER is not None:
    SERVER.terminate()
    try:
        SERVER.wait(timeout=4)
    except subprocess.TimeoutExpired:
        SERVER.kill()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
print(f'Evidências: {OUT}')
raise SystemExit(1 if falhas else 0)
