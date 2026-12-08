"""Playtest v0.2: cartas de ajuda, tolerância de erros de conexão e botão Reportar (Playwright/Chromium).
Uso: python3 -m http.server 8798 (na raiz) e depois QA_PORT=8798 python3 tests/e2e/qa_v02_cartas.py
Screenshots em /tmp/qa-cartas2/. Imprime um log de verificações (OK/FALHA) e sai com 1 se algo falhar."""
import json, os, subprocess, sys
# Console Windows (cp1252) nao imprime caracteres como setas usados nos logs de verificacao.
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')
from pathlib import Path
from urllib.parse import unquote
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8798')
BASE = f'http://localhost:{PORT}/'
OUT = '/tmp/qa-cartas2/'
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# Node ESM exige file:// URL para caminhos absolutos no Windows (ERR_UNSUPPORTED_ESM_URL_SCHEME).
ROOT_URI = Path(ROOT).as_uri()
RESULTS, CONSOLE = [], []
CAREER = 'onair-carreira-v1'
F1, F4 = 'f1-forum', 'f4-culto-completo'


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


def ref(fn):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        f"import {{{fn}}} from '{ROOT_URI}/src/data/solutions.js';"
        f"const r={fn}();r.devices.forEach((d,i)=>{{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*340}});"
        "r.seq=r.devices.length;r.mistakes=0;r.mistakeLog=[];console.log(JSON.stringify(r))"]))


REF1, REF4 = ref('referenceF1'), ref('referenceF4')
T1 = {d['uid']: d['type'] for d in REF1['devices']}
CAMS1 = [u for u, t in T1.items() if t == 'cam-fixa']
PC1 = next(u for u, t in T1.items() if t == 'pc')
CAP1 = next(u for u, t in T1.items() if t == 'cap-sdi')
NET1 = next(u for u, t in T1.items() if t == 'local-internet')


def bench(st):
    return json.dumps({'state': st, 'seen': True})


def without(st, pred):
    s = json.loads(json.dumps(st)); s['cables'] = [c for c in s['cables'] if not pred(c)]; return s


def career(xp=0, cards='omit', phases=None):
    c = {'version': 1, 'xp': xp, 'money': 0, 'phases': phases or {}}
    if cards != 'omit': c['cards'] = cards
    return json.dumps(c)


def new_page(browser, w, h, ls=None, path='', wait='.dev'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    if ls is not None:
        ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                            + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}{"/" + path if path else ""}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text and CONSOLE.append((tag, m.type, m.text)))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE + path); p.wait_for_selector(wait); p.wait_for_timeout(300)
    return ctx, p


def ls_get(p, k):
    v = p.evaluate("k=>localStorage.getItem(k)", k)
    return json.loads(v) if v else None


def dot(p, uid, port):
    """Centro da bolinha da porta. Os painéis laterais cobrem as bordas da bancada: se a porta estiver
    coberta, centraliza na bancada antes de ler a posição."""
    sel = f'.port[data-uid="{uid}"][data-port="{port}"] i'
    loc = p.locator(sel)
    loc.scroll_into_view_if_needed()
    if not p.evaluate("""s=>{const i=document.querySelector(s),r=i.getBoundingClientRect(),
        e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!e&&i.closest('.port').contains(e)}""", sel):
        p.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center',inline:'center'})", sel)
        p.wait_for_timeout(80)
    b = loc.bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2


UNCOVERED = """s=>{const i=document.querySelector(s),r=i.getBoundingClientRect();
  if(r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)return null;
  const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&i.closest('.port').contains(e)?[r.x+r.width/2,r.y+r.height/2]:null}"""


def drag(p, a, b):
    """Arrasta de a até b quando as duas portas estão visíveis e descobertas; senão usa toque-toque."""
    dot(p, *b); x1, y1 = dot(p, *a)
    pb = p.evaluate(UNCOVERED, f'.port[data-uid="{b[0]}"][data-port="{b[1]}"] i')
    if pb:
        x2, y2 = pb
        p.mouse.move(x1, y1); p.mouse.down(); p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
        p.mouse.move(x2, y2, steps=8); p.mouse.up()
    else:
        p.mouse.click(x1, y1); p.wait_for_timeout(60); x2, y2 = dot(p, *b); p.mouse.click(x2, y2)
    p.wait_for_timeout(150)


def toast(p):
    return p.locator('#tMsg').inner_text()


def test_tx(p):
    p.locator('#bTest').click(); p.wait_for_selector('#result.show', timeout=6000); p.wait_for_timeout(350)
    return p.locator('#resBody').inner_text()


def nstars(p):
    return p.get_attribute('#resBody .stars', 'aria-label') if p.locator('#resBody .stars').count() else None


def head_cards(p):
    return p.locator('#bCareer .cdc b').inner_text()


def bench_key(pid):
    return f'onair-bancada-{pid}'


def ls_f1(st, car=None):
    return {bench_key(F1): bench(st), 'onair-fase-atual': F1, CAREER: car or career(cards=1)}


def overflow(p, sel):
    return p.evaluate("""s=>{const vw=innerWidth,out=[];document.querySelectorAll(s+' *').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.right>vw+1||r.left<-1))out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))});return out.slice(0,8)}""", sel)


def build_f1_by_ui(p, tag):
    """Bancada com os equipamentos da referência em grade (sem cabos); liga todos os cabos pela interface.
    Antes, faz 2 encaixes recusados: HDMI da câmera em SDI da captura e saída com saída.
    (Adicionar 21 itens pelo catálogo empilha os cards no canto e cobre a tomada; ver relatório de QA.)"""
    uids = p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)')
    check(f'[{tag}] F1 UI: uids iguais aos da referência', uids == [d['uid'] for d in REF1['devices']], str(uids[:6]))
    drag(p, (CAMS1[0], 'out-hdmi-1'), (CAP1, 'in-sdi-4'))
    t1 = toast(p)
    check(f'[{tag}] F1 erro 1: HDMI em SDI recusado com dica de conversor', 'conversor' in t1.lower(), t1)
    drag(p, (PC1, 'out-hdmi-2'), (CAMS1[1], 'out-hdmi-1'))
    t2 = toast(p)
    check(f'[{tag}] F1 erro 2: saída com saída recusado', 'saída' in t2.lower(), t2)
    mist = p.locator('#mist').inner_text()
    check(f'[{tag}] contador "Erros de conexão: 2 de 3 tolerados"', mist == 'Erros de conexão: 2 de 3 tolerados', mist)
    p.locator('#mist').click(); p.wait_for_timeout(100)
    log = p.locator('#mistLog').inner_text()
    check(f'[{tag}] histórico lista os 2 encaixes com a mensagem', log.count('→') >= 2 and 'conversor' in log.lower(), log[:200])
    p.screenshot(path=OUT + f'{tag}-f1-historico-erros.png')
    p.locator('#mist').click()
    for c in REF1['cables']:
        drag(p, (c['from']['uid'], c['from']['port']), (c['to']['uid'], c['to']['port']))
    n = len(ls_get(p, bench_key(F1))['state']['cables'])
    check(f'[{tag}] F1 UI: todos os cabos da referência ligados', n == len(REF1['cables']), f'{n}/{len(REF1["cables"])}; {p.locator("#mist").inner_text()}')


with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- A. F1 montada pela UI + 2 encaixes recusados -> 3 estrelas e +1 carta (desktop) ----------
    ctx, p = new_page(br, 1440, 900, ls=ls_f1(without(REF1, lambda c: True), career(cards=1)))
    check('[1440] cabeçalho mostra 1 carta', head_cards(p) == '1', head_cards(p))
    build_f1_by_ui(p, '1440')
    body = test_tx(p)
    check('[1440] F1 com 2 erros: No ar! com 3 estrelas', 'No ar!' in body and nstars(p) == '3 de 3 estrelas', nstars(p))
    check('[1440] resultado mostra "+1 carta de ajuda"', '+1 carta de ajuda' in body, body[-400:])
    check('[1440] texto "2 de 3 erros tolerados"', '2 de 3 erros tolerados' in body)
    check('[1440] carreira salva cards=2', ls_get(p, CAREER).get('cards') == 2, str(ls_get(p, CAREER)))
    check('[1440] cabeçalho mostra 2 cartas', head_cards(p) == '2', head_cards(p))
    p.screenshot(path=OUT + '1440-f1-3estrelas-carta.png')
    p.locator('#rClose').click(); p.wait_for_timeout(150)
    body = test_tx(p)
    check('[1440] 2º teste 3 estrelas não dá outra carta', '+1 carta' not in body and ls_get(p, CAREER).get('cards') == 2)
    p.locator('#rClose').click()
    # Reportar do cabeçalho
    p.locator('#bReport').click(); p.wait_for_selector('#report.show'); p.wait_for_timeout(150)
    opts = p.locator('#report .rp-opt').count()
    check('[1440] Reportar abre painel com 2 opções (copiar + GitHub)', opts == 2 and p.locator('#rpIssue').count() and p.locator('#rpCopyText').count(), str(opts))
    focus_in = p.evaluate("document.getElementById('report').contains(document.activeElement)")
    check('[1440] foco vai para o painel', focus_in)
    mail = p.evaluate("document.querySelector('meta[name=onair-report-mail]')?.content || ''")
    if mail:
        check('[1440] meta preenchida: mailto com o endereço', p.locator(f'#report a[href^="mailto:{mail}"]').count() >= 1)
        check('[1440] meta preenchida: campo de endereço visível', p.locator('#rpAddr').count() >= 1)
    else:
        check('[1440] meta vazia: sem opção de e-mail (sem mailto)', p.locator('#rpMailto').count() == 0 and p.locator('#report a[href^="mailto:"]').count() == 0)
        check('[1440] meta vazia: sem campo de endereço/Copiar endereço', p.locator('#rpAddr').count() == 0)
    rtxt = p.locator('#rpText').input_value()
    check('[1440] relatório traz fase, erros e cartas', 'f1-forum' in rtxt and 'Erros de conexão: 2' in rtxt and 'Cartas de ajuda: 2' in rtxt, rtxt[:300])
    check('[1440] issue abre em nova aba', p.get_attribute('#rpIssue', 'target') == '_blank')
    p.screenshot(path=OUT + '1440-reportar.png')
    p.locator('#rpCopyText').click(); p.wait_for_timeout(200)
    check('[1440] Copiar relatório dá retorno', p.locator('#rpMailOk').inner_text() != '', p.locator('#rpMailOk').inner_text())
    p.keyboard.press('Escape'); p.wait_for_timeout(150)
    check('[1440] Esc fecha Reportar', not p.locator('#report.show').count())
    check('[1440] foco volta ao botão Reportar', p.evaluate("document.activeElement.id") == 'bReport', p.evaluate("document.activeElement.id"))
    ctx.close()

    # ---------- B. F4 referência + 1 erro -> 2 estrelas com texto de tolerância ----------
    for w, h in [(1440, 900), (390, 844)]:
        tag = str(w)
        ctx, p = new_page(br, w, h, ls={bench_key(F4): bench(REF4), 'onair-fase-atual': F4, CAREER: career(xp=900, cards=1)})
        check(f'[{tag}] F4 abre (nível 4)', 'F4' in p.locator('#phaseNo').inner_text(), p.locator('#phaseNo').inner_text())
        check(f'[{tag}] F4 contador "0 de 0 tolerados"', p.locator('#mist').inner_text() == 'Erros de conexão: 0 de 0 tolerados', p.locator('#mist').inner_text())
        pc4 = next(d['uid'] for d in REF4['devices'] if d['type'] == 'pc')
        net4 = next(d['uid'] for d in REF4['devices'] if d['type'] == 'local-internet')
        cam4 = next(d for d in REF4['devices'] if d['type'].startswith('cam'))
        from_port = next(c['from']['port'] for c in REF4['cables'] if c['from']['uid'] == cam4['uid'] and c['type'] != 'ac')
        # saída da câmera (ocupada ou não) para a entrada de rede da internet (tipo errado): recusado
        drag(p, (pc4, 'out-hdmi-2'), (cam4['uid'], 'in-ac-1'))
        t = toast(p)
        mist = p.locator('#mist').inner_text()
        check(f'[{tag}] F4 1 encaixe recusado pela UI', mist.startswith('Erros de conexão: 1'), f'{mist} | {t}')
        check(f'[{tag}] F4 contador marca acima da tolerância', 'over' in (p.get_attribute('#mist', 'class') or ''))
        body = test_tx(p)
        check(f'[{tag}] F4 No ar! com 2 estrelas', 'No ar!' in body and nstars(p) == '2 de 3 estrelas', nstars(p))
        check(f'[{tag}] F4 texto de tolerância', '1 erro de conexão (a fase tolera 0)' in body and 'nenhum encaixe recusado' in body, body[:900])
        check(f'[{tag}] F4 bloco de encaixes recusados aberto', p.locator('#resBody details.rmist[open]').count() == 1)
        check(f'[{tag}] F4 2 estrelas não dá carta', '+1 carta' not in body and ls_get(p, CAREER).get('cards') == 1)
        check(f'[{tag}] resultado sem overflow horizontal', not overflow(p, '#result'), str(overflow(p, '#result')))
        p.screenshot(path=OUT + f'{tag}-f4-2estrelas-tolerancia.png', full_page=True)
        # Reportar a partir do resultado
        p.locator('#rReport').click(); p.wait_for_selector('#report.show'); p.wait_for_timeout(150)
        subj = p.locator('#rpText').input_value()
        check(f'[{tag}] Reportar do resultado: relatório com a F4', 'Fase 4' in subj or 'Culto' in subj, subj[:200])
        check(f'[{tag}] painel Reportar sem overflow', not overflow(p, '#report'), str(overflow(p, '#report')))
        p.screenshot(path=OUT + f'{tag}-reportar-do-resultado.png')
        p.keyboard.press('Escape'); p.wait_for_timeout(150)
        check(f'[{tag}] Esc fecha só o Reportar e mantém o resultado', not p.locator('#report.show').count() and p.locator('#result.show').count())
        ctx.close()

    # ---------- C. carta com câmera sem energia, bancada certa, sem cartas, carreira antiga ----------
    cam_off = CAMS1[0]
    st_off = without(REF1, lambda c: c['to']['uid'] == cam_off and c['to']['port'] == 'in-ac-1')
    for w, h in [(1440, 900), (390, 844)]:
        tag = str(w)
        # carreira antiga sem `cards`
        ctx, p = new_page(br, w, h, ls=ls_f1(st_off, career()))
        check(f'[{tag}] carreira antiga sem cards mostra 1', head_cards(p) == '1' and 'Usar carta de ajuda (1)' in p.locator('#bCardLbl').inner_text(), head_cards(p))
        p.locator('#bCareer').click(); p.wait_for_selector('#career.show'); p.wait_for_timeout(150)
        check(f'[{tag}] aba Carreira: "1 de 3 cartas de ajuda"', '1 de 3 cartas de ajuda' in p.locator('#careerBody').inner_text())
        p.keyboard.press('Escape'); p.wait_for_timeout(100)
        p.locator('#bCard').scroll_into_view_if_needed(); p.locator('#bCard').click(); p.wait_for_timeout(500)
        hinted = p.eval_on_selector_all('.dev.hint', 'els=>els.map(e=>e.dataset.uid)')
        hport = p.eval_on_selector_all('.port.hint', 'els=>els.map(e=>e.dataset.uid+":"+e.dataset.port)')
        t = toast(p)
        check(f'[{tag}] carta pulsa a câmera sem energia', hinted == [cam_off], str(hinted))
        check(f'[{tag}] carta pisca a porta de energia', hport == [f'{cam_off}:in-ac-1'], str(hport))
        check(f'[{tag}] toast explica (nome + sem energia)', 'Carta de ajuda' in t and 'câmera' in t.lower() and 'energia' in t.lower(), t)
        anim = p.eval_on_selector(f'.dev[data-uid="{cam_off}"]', 'e=>getComputedStyle(e).animationName')
        check(f'[{tag}] pulso animado', anim and anim != 'none', anim)
        box = p.locator(f'.dev[data-uid="{cam_off}"]').bounding_box()
        check(f'[{tag}] câmera apontada visível na tela', box and box['y'] < h and box['y'] + box['height'] > 0 and box['x'] < w, str(box))
        check(f'[{tag}] carta gasta (cards=0 salvo)', ls_get(p, CAREER).get('cards') == 0 and head_cards(p) == '0', str(ls_get(p, CAREER)))
        p.screenshot(path=OUT + f'{tag}-carta-camera-sem-energia.png')
        p.wait_for_timeout(4500)
        check(f'[{tag}] pulso some depois de ~4 s', p.locator('.hint').count() == 0, str(p.locator('.hint').count()))
        # sem cartas
        check(f'[{tag}] sem cartas: botão aria-disabled', p.get_attribute('#bCard', 'aria-disabled') == 'true')
        note = p.locator('#cardNote').inner_text()
        check(f'[{tag}] sem cartas: texto "Ganhe cartas fechando fases com 3 estrelas"', 'Ganhe cartas fechando fases com 3 estrelas' in note, note)
        op = p.eval_on_selector('#bCard', 'e=>getComputedStyle(e).opacity+"|"+getComputedStyle(e).cursor')
        print('   estilo do botão desabilitado:', op)
        p.locator('#bCard').click(force=True); p.wait_for_timeout(200)
        check(f'[{tag}] sem cartas: clique não gasta nem pulsa', ls_get(p, CAREER).get('cards') == 0 and p.locator('.dev.hint').count() == 0, toast(p))
        p.screenshot(path=OUT + f'{tag}-sem-cartas.png')
        # resultado com teste falhando mostra a carta desabilitada
        body = test_tx(p)
        check(f'[{tag}] resultado falho mostra carta desabilitada', p.get_attribute('#rCard', 'aria-disabled') == 'true' and 'Ganhe cartas' in body)
        p.locator('#rClose').click()
        ctx.close()

        # bancada certa: carta não gasta
        ctx, p = new_page(br, w, h, ls=ls_f1(REF1, career(cards=2)))
        p.locator('#bCard').scroll_into_view_if_needed(); p.locator('#bCard').click(); p.wait_for_timeout(300)
        t = toast(p)
        check(f'[{tag}] bancada certa: carta não gasta', ls_get(p, CAREER).get('cards') == 2 and head_cards(p) == '2', t)
        check(f'[{tag}] bancada certa: mensagem "Tudo certo"', 'Tudo certo' in t, t)
        ctx.close()

        # carta a partir do resultado (teste falhou)
        ctx, p = new_page(br, w, h, ls=ls_f1(st_off, career(cards=1)))
        body = test_tx(p)
        p.locator('#rCard').click(); p.wait_for_timeout(500)
        check(f'[{tag}] carta no resultado fecha o modal e pulsa a câmera', not p.locator('#result.show').count() and p.locator(f'.dev.hint[data-uid="{cam_off}"]').count() == 1)
        ctx.close()

    # ---------- D. F1 no celular: referência + 2 recusados por toque -> 3 estrelas, +1 carta ----------
    ctx, p = new_page(br, 390, 844, ls=ls_f1(REF1, career(cards=1)))
    drag(p, (CAMS1[0], 'out-hdmi-1'), (PC1, 'in-usb-2'))
    drag(p, (PC1, 'out-hdmi-2'), (CAMS1[1], 'out-hdmi-1'))
    check('[390] F1 2 recusados por toque', p.locator('#mist').inner_text() == 'Erros de conexão: 2 de 3 tolerados', p.locator('#mist').inner_text())
    body = test_tx(p)
    check('[390] F1 3 estrelas e +1 carta', nstars(p) == '3 de 3 estrelas' and '+1 carta de ajuda' in body and ls_get(p, CAREER).get('cards') == 2, nstars(p))
    p.screenshot(path=OUT + '390-f1-3estrelas-carta.png', full_page=True)
    p.locator('#rClose').click(); p.wait_for_timeout(100)
    p.locator('#bReport').click(); p.wait_for_selector('#report.show'); p.wait_for_timeout(150)
    check('[390] Reportar: 2 opções no celular', p.locator('#report .rp-opt').count() == 2)
    check('[390] Reportar sem overflow', not overflow(p, '#report'), str(overflow(p, '#report')))
    p.screenshot(path=OUT + '390-reportar.png')
    p.keyboard.press('Escape'); p.wait_for_timeout(100)
    check('[390] Esc fecha', not p.locator('#report.show').count())
    ctx.close()

    # ---------- E. máximo de cartas ----------
    ctx, p = new_page(br, 1440, 900, ls=ls_f1(REF1, career(cards=3)))
    body = test_tx(p)
    check('máx 3: 3 estrelas com 3 cartas não passa de 3', ls_get(p, CAREER).get('cards') == 3 and 'máximo' in body, body[-300:])
    ctx.close()

    # ---------- F. iniciante: falta só o cabo de rede do corte até a internet ----------
    st_net = without(REF1, lambda c: c['to']['uid'] == NET1)
    for w, h in [(1440, 900), (390, 844)]:
        ctx, p = new_page(br, w, h, ls=ls_f1(st_net, career(cards=1)))
        p.locator('#bCard').scroll_into_view_if_needed(); p.locator('#bCard').click(); p.wait_for_timeout(500)
        hinted = p.eval_on_selector_all('.dev.hint', 'els=>els.map(e=>e.dataset.uid)')
        hport = p.eval_on_selector_all('.port.hint', 'els=>els.map(e=>e.dataset.uid+":"+e.dataset.port)')
        hreq = p.eval_on_selector_all('#reqs li.hint', 'els=>els.map(e=>e.textContent.trim().slice(0,60))')
        print(f'   [{w}] só falta o cabo de rede -> pulsa {hinted}, porta {hport}, requisito {hreq}')
        print(f'   [{w}] toast: {toast(p)}')
        # Avaliação de UX (não reprova): hoje a carta aponta para a 1ª câmera e para a saída HDMI livre dela.
        print(('AVISO ' if not any(u in (PC1, NET1) for u in hinted) else 'OK    ')
              + f'[{w}] falta só a rede: carta aponta para {hinted} {hport} (esperado para iniciante: computador/internet)')
        p.screenshot(path=OUT + f'{w}-carta-falta-rede.png')
        ctx.close()

    # ---------- F2. prefers-reduced-motion: sem pulso, só contorno ----------
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                        + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls_f1(st_off).items()) + "}")
    p = ctx.new_page(); p.goto(BASE); p.wait_for_selector('.dev'); p.wait_for_timeout(300)
    p.locator('#bCard').click(); p.wait_for_timeout(400)
    el = f'.dev[data-uid="{cam_off}"]'
    anim = p.eval_on_selector(el, 'e=>getComputedStyle(e).animationName+"|"+getComputedStyle(e).boxShadow')
    pa = p.eval_on_selector(f'.port[data-uid="{cam_off}"][data-port="in-ac-1"] i', 'e=>getComputedStyle(e).animationName')
    check('reduced-motion: câmera com contorno e sem pulso', anim.startswith('none|') and 'none' not in anim.split('|')[1], anim)
    check('reduced-motion: porta sem piscar', pa == 'none', pa)
    p.screenshot(path=OUT + '1440-carta-reduced-motion.png')
    ctx.close()

    # ---------- G. simulador de corte ----------
    for w, h in [(1440, 900), (390, 844)]:
        ctx, p = new_page(br, w, h, path='simulador-corte/index.html', wait='#bReport')
        state = lambda: p.evaluate("""()=>{const ix=(s)=>[...document.querySelectorAll(s+' .k')].findIndex(e=>e.matches(s==='#rPvw'?'.v':'.p'))+1;
            return [ix('#rPvw'),ix('#rPgm'),document.getElementById('bDsk').classList.contains('on'),document.getElementById('bFtb').classList.contains('p')]}""")
        pvw0, pgm0, dsk0, ftb0 = state()
        p.locator('#bReport').click(); p.wait_for_selector('#rp.show'); p.wait_for_timeout(150)
        check(f'[{w}] corte: Reportar abre com 2 opções (copiar + GitHub)', p.locator('#rp .rp-opt').count() == 2 and p.locator('#rpCT').count() == 1)
        cmail = p.evaluate("document.querySelector('meta[name=onair-report-mail]')?.content || ''")
        check(f'[{w}] corte: opção de e-mail coerente com a meta', (p.locator('#rp a[href^="mailto:"]').count() > 0) == bool(cmail))
        for k in ['Digit3', 'Space', 'Enter', 'g', 'f', 'Shift+Digit4']:
            p.keyboard.press(k); p.wait_for_timeout(60)
        st = state()
        check(f'[{w}] corte: atalhos não disparam com o painel aberto', st == [pvw0, pgm0, dsk0, ftb0], f'{st} (antes {[pvw0, pgm0, dsk0, ftb0]})')
        check(f'[{w}] corte: painel continua aberto após atalhos', p.locator('#rp.show').count() == 1)
        check(f'[{w}] corte: painel sem overflow', not overflow(p, '#rp'), str(overflow(p, '#rp')))
        p.screenshot(path=OUT + f'{w}-corte-reportar.png')
        p.keyboard.press('Escape'); p.wait_for_timeout(150)
        check(f'[{w}] corte: Esc fecha', not p.locator('#rp.show').count())
        p.keyboard.press('Digit3'); p.wait_for_timeout(60)
        check(f'[{w}] corte: atalho volta a funcionar após fechar', state()[0] == 3, str(state()))
        ctx.close()

    br.close()

print('\nConsole/erros de rede:')
for c in CONSOLE: print('  ', c)
fails = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(fails)}/{len(RESULTS)} OK')
sys.exit(1 if fails else 0)
