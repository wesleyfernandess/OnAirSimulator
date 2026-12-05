"""QA das estações de operação (P3): níveis, abas, GC no ar, áudio efetivo, streaming,
PTZ, diretor, celular 390 px e console limpo.
Uso: QA_PORT=<porta> python tests/e2e/qa_estacoes.py (ou lê homologacao/server.port).
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []

AC = {
    'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mesa-som', 'gerador-caracteres',
    'servidor-replay', 'pc-encoder', 'gravador-2ch', 'modem-4g', 'tally-controller'
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def full_bench():
    """Bancada completa derivada do jogo: fontes, áudio, GC, replay, encoder, backup e tally."""
    spec = [
        'cam-fixa', 'cam-ptz-ndi', 'notebook', 'mic-fio', 'mic-sf', 'mesa-som',
        'gerador-caracteres', 'servidor-replay', 'pc-encoder', 'gravador-2ch',
        'modem-4g', 'tally-controller'
    ]
    devices, cables, counts = [], [], {}
    sockets = 0
    for kind in spec:
        counts[kind] = counts.get(kind, 0) + 1
        uid = f'{kind}#{counts[kind]}'
        devices.append({'uid': uid, 'type': kind, 'x': 0, 'y': 0})
        if kind == 'mic-sf':
            batteries = counts.get('pilhas', 0) + 1
            counts['pilhas'] = batteries
            bat = f'pilhas#{batteries}'
            devices.append({'uid': bat, 'type': 'pilhas', 'x': 0, 'y': 0})
            cables.append({'id': f'bat-{uid}', 'from': {'uid': bat, 'port': 'out-pilha-1'},
                           'to': {'uid': uid, 'port': 'in-pilha-1'}, 'type': 'pilha'})
        if kind in AC:
            if sockets % 3 == 0:
                outlet = sockets // 3 + 1
                devices.append({'uid': f'local-tomada#{outlet}', 'type': 'local-tomada', 'x': 0, 'y': 0})
            cables.append({
                'id': f'ac-{uid}',
                'from': {'uid': f'local-tomada#{sockets // 3 + 1}', 'port': f'out-ac-{sockets % 3 + 1}'},
                'to': {'uid': uid, 'port': 'in-ac-1'}, 'type': 'ac'
            })
            sockets += 1
    return {'devices': devices, 'cables': cables}


def seed(page, bench, level=6):
    page.evaluate("""([b, n]) => {
        localStorage.setItem('onair-bancada-f1-forum', JSON.stringify(b));
        localStorage.setItem('onair-fase-atual', 'f1-forum');
        localStorage.setItem('onair-estacoes-nivel', String(n));
    }""", [bench, level])


def load(page, level=None):
    if level is not None:
        page.select_option('#levelSelect', str(level))
    page.click('#load')
    page.wait_for_timeout(250)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))

    # 1) Página abre com as sete abas e o contrato da sessão.
    page.goto(f'{BASE}/operacao/estacoes.html')
    page.wait_for_timeout(400)
    check('página de Estações abre', 'Estações' in page.title(), page.title())
    check('sete abas de estação no topo', page.locator('#stationTabs button').count() == 7,
          str(page.locator('#stationTabs button').count()))
    check('link para a mesa de corte da operação',
          page.locator('#backOperacao').get_attribute('href') == 'index.html')

    # 2) Nível 1: só a estação Cortar é liberada.
    page.evaluate("localStorage.clear()")
    seed(page, full_bench(), 1)
    page.reload()
    page.wait_for_timeout(350)
    check('nível 1 libera só Cortar',
          page.locator('#stationTabs button:not([disabled])').count() == 1,
          str(page.locator('#stationTabs button:not([disabled])').count()))
    locked = page.locator('#stationTabs button[data-station="gc"]').get_attribute('disabled')
    check('GC bloqueada no nível 1', locked is not None)
    check('nível 1 lê as fontes reais da bancada e não inventa outras',
          page.locator('#cutSources .tile').count() >= 3,
          f'{page.locator("#cutSources .tile").count()} fontes')
    page.screenshot(path=os.path.join(OUT, 'estacoes-nivel1.png'), full_page=True)

    # 3) Nível 6 com bancada completa: abas, fontes e relógio compartilhado.
    seed(page, full_bench(), 6)
    page.reload()
    load(page)
    check('nível 6 libera as sete abas',
          page.locator('#stationTabs button:not([disabled])').count() == 7)
    check('fontes da bancada aparecem na estação Cortar',
          page.locator('#cutSources .tile').count() >= 3,
          f'{page.locator("#cutSources .tile").count()} fontes')
    check('tally compartilhado mostra central oficial', 'oficial' in page.inner_text('#tallyShare').lower(),
          page.inner_text('#tallyShare'))
    before = page.inner_text('#clock')
    page.wait_for_timeout(350)
    check('relógio da sessão avança', page.inner_text('#clock') != before,
          f'{before} -> {page.inner_text("#clock")}')

    # 4) Cortar: preview, CUT, tally e log de eventos.
    page.locator('#cutSources .tile:not([disabled])').first.click()
    page.click('#cutBtn')
    page.wait_for_timeout(120)
    check('CUT leva fonte ao programa', page.inner_text('#cutProgram') != 'PRETO',
          page.inner_text('#cutProgram'))
    check('tally do tile no ar', 'NO AR' in page.inner_text('#cutSources .tile.pgm'),
          page.inner_text('#cutSources .tile.pgm'))
    check('eventos das estações são compartilhados',
          'cut' in page.inner_text('#eventLog'), page.inner_text('#eventLog')[:120])

    # 5) Replay: marca clipe do último corte e volta ao programa.
    page.click('#stationTabs button[data-station="replay"]')
    page.click('#replayMark')
    page.wait_for_timeout(100)
    check('replay marca o último corte', 'Replay' in page.inner_text('#replayClip'),
          page.inner_text('#replayClip'))
    page.click('#replayTake')
    page.wait_for_timeout(120)
    check('replay entra no programa', page.inner_text('#cutProgram').startswith('Replay'),
          page.inner_text('#cutProgram'))
    page.click('#stationTabs button[data-station="replay"]')
    page.click('#replayReturn')
    page.wait_for_timeout(100)
    check('replay volta ao programa anterior', not page.inner_text('#cutProgram').startswith('Replay'),
          page.inner_text('#cutProgram'))

    # 6) GC: lower third no ar, informação errada detectada e corrigida (nível 3).
    load(page, 3)
    page.click('#stationTabs button[data-station="gc"]')
    page.wait_for_timeout(120)
    page.fill('#gcField-name', 'Nome incorreto')
    page.fill('#gcField-role', 'Apresentadora')
    page.click('#gcTakeIn')
    page.wait_for_timeout(120)
    check('GC entra no ar e aparece no PROGRAM',
          page.locator('#gcOnAir').is_visible() and 'Nome incorreto' in page.inner_text('#gcProgram'),
          page.inner_text('#gcProgram'))
    page.click('#gcAudit')
    page.wait_for_timeout(100)
    check('auditoria acusa informação incorreta no ar',
          'problema' in page.inner_text('#gcAuditResult').lower(), page.inner_text('#gcAuditResult'))
    page.fill('#gcField-name', 'Marina Costa')
    page.click('#gcTakeIn')
    page.click('#gcAudit')
    page.wait_for_timeout(100)
    check('GC no ar com dado correto passa na auditoria',
          'correta' in page.inner_text('#gcAuditResult').lower(), page.inner_text('#gcAuditResult'))
    page.fill('#gcField-name', 'Edicao no preview')
    page.wait_for_timeout(100)
    check('edição do preview não altera o que está no ar',
          'Edicao no preview' in page.inner_text('#gcPreview') and 'Marina Costa' in page.inner_text('#gcProgram'),
          f'prev={page.inner_text("#gcPreview")} pgm={page.inner_text("#gcProgram")}')
    page.screenshot(path=os.path.join(OUT, 'estacoes-gc.png'), full_page=True)

    # 7) Áudio: fader, mute e áudio efetivo com Web Audio.
    load(page, 6)
    page.click('#stationTabs button[data-station="audio"]')
    page.wait_for_timeout(120)
    channels = page.locator('#audioChannels .ch')
    check('áudio deriva canais da bancada', channels.count() >= 2, f'{channels.count()} canais')
    first = channels.first
    fader = first.locator('.ch-fader')
    fader.evaluate("el => { el.value = '12'; el.dispatchEvent(new Event('input', { bubbles: true })); }")
    page.wait_for_timeout(100)
    check('fader altera o medidor do canal',
          first.locator('.ch-top span').inner_text() == '10' and fader.input_value() == '12',
          first.inner_text())
    first.locator('.ch-mute').click()
    page.wait_for_timeout(100)
    check('mute zera o canal', page.locator('#audioChannels .ch').first.locator('.ch-top span').inner_text() == '0',
          page.locator('#audioChannels .ch').first.inner_text())
    first.locator('.ch-mute').click()
    page.click('#btnEffectiveAudio')
    page.wait_for_timeout(150)
    check('Web Audio gera áudio efetivo e diz isso na tela',
          'áudio efetivo' in page.inner_text('#audioEngine').lower(), page.inner_text('#audioEngine'))
    check('solo, aux e ganho aparecem nos canais',
          page.locator('#audioChannels .ch').first.locator('.ch-solo').count() == 1 and
          page.locator('#audioChannels .ch').first.locator('.ch-aux').count() == 1 and
          page.locator('#audioChannels .ch').first.locator('.ch-gain').count() == 1)
    first.locator('.ch-gain').evaluate("el => { el.value = '200'; el.dispatchEvent(new Event('input', { bubbles: true })); }")
    page.wait_for_timeout(100)
    check('ganho do canal altera o medidor',
          page.locator('#audioChannels .ch').first.locator('.ch-top span').inner_text() == '19',
          page.locator('#audioChannels .ch').first.inner_text())
    page.screenshot(path=os.path.join(OUT, 'estacoes-audio.png'), full_page=True)

    # 8) Streaming: config, quatro falhas e recuperação coerente no dashboard.
    page.click('#stationTabs button[data-station="streaming"]')
    page.wait_for_timeout(120)
    check('streaming começa no ar com encoder da bancada',
          'NO AR' in page.inner_text('#streamStatus'), page.inner_text('#streamStatus'))
    page.click('#streamFaults button[data-fault="dropped"]')
    page.wait_for_timeout(250)
    check('quadro perdido degrada o dashboard',
          'DEGRADADO' in page.inner_text('#streamStatus'), page.inner_text('#streamStatus'))
    page.click('#streamRecover button[data-action="lower-bitrate"]')
    page.wait_for_timeout(120)
    check('reduzir bitrate recupera o sinal', 'NO AR' in page.inner_text('#streamStatus'),
          page.inner_text('#streamStatus'))
    page.click('#streamFaults button[data-fault="internet"]')
    page.wait_for_timeout(120)
    check('perda de internet derruba a transmissão', 'FORA DO AR' in page.inner_text('#streamStatus'),
          page.inner_text('#streamStatus'))
    page.click('#streamRecover button[data-action="switch-backup"]')
    page.wait_for_timeout(120)
    check('backup volta no ar em modo degradado',
          'DEGRADADO' in page.inner_text('#streamStatus') and
          'ativo' in page.inner_text('#streamBackupState').lower(),
          f'{page.inner_text("#streamStatus")} / {page.inner_text("#streamBackupState")}')
    page.click('#streamFaults button[data-fault="encoder"]')
    page.wait_for_timeout(120)
    check('falha do encoder zera o bitrate', page.inner_text('#streamBitrateNow').startswith('0 kbps'),
          page.inner_text('#streamBitrateNow'))
    page.click('#streamRecover button[data-action="restart-encoder"]')
    page.wait_for_timeout(120)
    check('reiniciar encoder restabelece o programa',
          'DEGRADADO' in page.inner_text('#streamStatus'), page.inner_text('#streamStatus'))
    page.screenshot(path=os.path.join(OUT, 'estacoes-streaming.png'), full_page=True)

    # 9) PTZ: comando, preset e avaliação de enquadramento com tally.
    page.click('#stationTabs button[data-station="ptz"]')
    page.wait_for_timeout(120)
    ptz_value = page.evaluate("Object.keys(window.OnAirStations.session.ptz.state)[0] || ''")
    check('câmera PTZ derivada da bancada', bool(ptz_value), ptz_value)
    target = page.evaluate("window.OnAirStations.levels.find(l => l.level === 6).scenario.framing")
    page.evaluate("""(t) => {
        for (const [id, value] of [['ptzPan', t.pan], ['ptzTilt', t.tilt], ['ptzZoom', t.zoom]]) {
            const el = document.getElementById(id);
            el.value = value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }""", target)
    page.wait_for_timeout(150)
    check('comando PTZ altera pan/tilt/zoom',
          page.inner_text('#ptzPanVal') == str(target['pan']) and
          page.inner_text('#ptzZoomVal') == f"{float(target['zoom']):.1f}x",
          f'{page.inner_text("#ptzPanVal")} / {page.inner_text("#ptzZoomVal")}')
    page.click('#ptzPresetSave')
    page.click('#ptzAudit')
    page.wait_for_timeout(120)
    check('enquadramento atinge o alvo do nível',
          '100/100' in page.inner_text('#ptzFrameScore'), page.inner_text('#ptzFrameScore'))
    page.evaluate("""() => {
        const el = document.getElementById('ptzPan');
        el.value = '-100';
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }""")
    page.click('#ptzPresetRecall')
    page.wait_for_timeout(120)
    check('preset restaura o comando salvo', page.inner_text('#ptzPanVal') == str(target['pan']),
          page.inner_text('#ptzPanVal'))
    page.screenshot(path=os.path.join(OUT, 'estacoes-ptz.png'), full_page=True)

    # 10) Diretor: comando chamado, corte correto, continuidade e falha injetada.
    page.click('#stationTabs button[data-station="diretor"]')
    page.click('#directorNext')
    page.wait_for_timeout(120)
    cue = page.inner_text('#directorCue')
    check('diretor chama comando do rundown', '·' in cue and 'Sem comando' not in cue, cue)
    source_id = page.evaluate("window.OnAirStations.session.director.cue?.sourceId || ''")
    check('comando do diretor usa fonte real da bancada', bool(source_id), source_id)
    page.evaluate("""(id) => {
        window.OnAirStations.dispatch({ type: 'preview:set', sourceId: id });
        window.OnAirStations.dispatch({ type: 'cut' });
    }""", source_id)
    page.wait_for_timeout(150)
    check('corte correto conta acerto', '1 acertos' in page.inner_text('#directorHits'),
          page.inner_text('#directorHits'))
    continuity = page.inner_text('#continuityScore')
    page.click('#stationTabs button[data-station="diretor"]')
    page.click('#directorFaults button[data-fault="continuity"]')
    page.wait_for_timeout(120)
    check('falha de continuidade reduz a nota',
          page.inner_text('#continuityScore') != continuity,
          f'{continuity} -> {page.inner_text("#continuityScore")}')
    page.click('#sessionResultBtn')
    page.wait_for_timeout(100)
    check('resultado da sessão reúne GC, stream e áudio',
          'Resultado:' in page.inner_text('#sessionResult'), page.inner_text('#sessionResult'))
    page.screenshot(path=os.path.join(OUT, 'estacoes-diretor.png'), full_page=True)

    # 11) Mobile 390 px: abas e painéis sem rolagem horizontal.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.reload()
    load(page)
    overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    check('390 px sem rolagem horizontal', overflow <= 1, f'{overflow}px')
    check('abas navegáveis no celular', page.locator('#stationTabs button').count() == 7 and
          page.locator('#stationTabs').is_visible())
    page.click('#stationTabs button[data-station="cortar"]')
    check('CUT continua visível no celular', page.locator('#cutBtn').is_visible())
    page.click('#stationTabs button[data-station="gc"]')
    check('painel de GC aparece no celular', page.locator('#gcFields input').count() > 0)
    page.screenshot(path=os.path.join(OUT, 'estacoes-mobile.png'), full_page=True)

    # 12) Launcher das estações aparece no jogo, sem duplicar botões antigos.
    launcher = browser.new_context(locale='pt-BR', viewport={'width': 1100, 'height': 800})
    root_page = launcher.new_page()
    # Recursos externos da raiz (fontes/Supabase) podem falhar no homologador sem afetar as estações.
    root_page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    root_page.goto(f'{BASE}/')
    root_page.wait_for_timeout(500)
    check('jogo mantém botões de Academia/Sandbox/SOS/Enciclopédia',
          all(root_page.locator(f'#{btn}').count() == 1
              for btn in ['bAcademy', 'bSandbox', 'bSos', 'bEncy']))
    check('extras montam o launcher das estações',
          root_page.locator('#bEstacoes').get_attribute('href') == 'operacao/estacoes.html')
    launcher.close()

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
sys.exit(1 if falhas else 0)
