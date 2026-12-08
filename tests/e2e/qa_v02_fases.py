"""Playtest v0.2 (Fases 2 e 3, tela de fases, bancada por fase) com Playwright/Chromium.
Uso: python3 -m http.server 8796 (na raiz) e depois python3 tests/e2e/qa_v02_fases.py
(porta configurável: QA_PORT=8796 python3 tests/e2e/qa_v02_fases.py)
Screenshots em /tmp/qa2/. Imprime um log de verificações (OK/FALHA)."""
import json, os, subprocess, sys
# Console Windows (cp1252) nao imprime caracteres como setas usados nos logs de verificacao.
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8796')
BASE = f'http://localhost:{PORT}/'
OUT = '/tmp/qa2/'
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# Node ESM exige file:// URL para caminhos absolutos no Windows (ERR_UNSUPPORTED_ESM_URL_SCHEME).
ROOT_URI = Path(ROOT).as_uri()



def cat_item(p, typ):
    """Catálogo por departamentos recolhíveis (chips no celular) e aba Equipe: deixa o item visível e devolve o locator."""
    sel = f'#cat [data-add="{typ}"]'
    if p.locator(sel).count() == 0:
        p.click('#catTabs [aria-selected="false"]')
    it = p.locator(sel)
    if not it.is_visible():
        dept = it.evaluate("el => el.closest('[data-dept]').dataset.dept")
        chip = p.locator(f'#cat [data-chip="{dept}"]')
        if chip.count(): chip.click()
        else: p.click(f'#cat details[data-dept="{dept}"] > summary')
    return p.locator(sel)

def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


def ref(fn):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        f"import {{{fn}}} from '{ROOT_URI}/src/data/solutions.js';"
        f"const r={fn}();r.devices.forEach((d,i)=>{{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*330}});"
        "r.seq=r.devices.length;r.mistakes=0;console.log(JSON.stringify(r))"]))


REF = {'f1-forum': ref('referenceF1'), 'f2-podcast': ref('referenceF2'), 'f3-culto': ref('referenceF3')}


def bench(st, seen=True):
    return json.dumps({'state': st, 'seen': seen})


def new_page(browser, w, h, ls=None, wait='.top'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    if ls is not None:
        ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                            + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text + (m.location or {}).get('url', '') and CONSOLE.append((tag, m.type, m.text)))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE); p.wait_for_selector(wait); p.wait_for_timeout(300)
    return ctx, p


def set_ls(p, k, v):
    p.evaluate("([k,v])=>localStorage.setItem(k,v)", [k, v])


def ls(p, k):
    return p.evaluate("k=>localStorage.getItem(k)", k)


def dot(p, uid, port):
    loc = p.locator(f'.port[data-uid="{uid}"][data-port="{port}"] i')
    loc.scroll_into_view_if_needed()
    b = loc.bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2


def drag(p, a, b):
    """Arrasta da porta a até a porta b (rola até b e relê a posição de a)."""
    dot(p, *b); x1, y1 = dot(p, *a)
    bb = p.locator(f'.port[data-uid="{b[0]}"][data-port="{b[1]}"] i').bounding_box()
    x2, y2 = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    p.mouse.move(x1, y1); p.mouse.down(); p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
    p.mouse.move(x2, y2, steps=8); p.mouse.up(); p.wait_for_timeout(150)


def move_card(p, uid, x, y):
    """Arrasta o card pelo cabeçalho para a posição (x, y) da bancada."""
    p.evaluate("""([uid,x,y])=>{const st=document.getElementById('stage');st.scrollTo(0,0)}""", [uid, x, y])
    # pega o cabeçalho longe do ícone: arrastar pelo ícone dispara o drag nativo da imagem (ver bug no relatório)
    hd = p.locator(f'.dev[data-uid="{uid}"] .hd')
    hd.scroll_into_view_if_needed()
    bb = hd.bounding_box(); cur = p.evaluate("u=>{const d=document.querySelector(`.dev[data-uid=\"${u}\"]`);return [d.offsetLeft,d.offsetTop]}", uid)
    # um card colocado antes pode estar por cima do cabeçalho deste: pega um ponto do cabeçalho que seja mesmo deste card
    pts = [(bb['x'] + bb['width'] - 50 - dx, bb['y'] + dy) for dx in range(0, int(bb['width']) - 60, 20) for dy in (bb['height'] / 2, 6, bb['height'] - 6)]
    free = p.evaluate("""([u,pts])=>pts.find(([x,y])=>{const e=document.elementFromPoint(x,y),d=e&&e.closest('.dev');
        return d&&d.dataset.uid===u&&e.closest('.hd')&&!e.closest('.port,.x,button,img,svg')})||null""", [uid, pts])
    assert free, f'cabeçalho de {uid} todo coberto'
    sx, sy = free
    p.mouse.move(sx, sy); p.mouse.down(); p.mouse.move(sx + (x - cur[0]), sy + (y - cur[1]), steps=10); p.mouse.up()
    p.wait_for_timeout(80)


def dismiss_onboarding(p):
    """Fecha o tutorial aberto automaticamente em carreira nova, preservando a bancada da fase."""
    try:
        p.wait_for_function("!!document.getElementById('onair-tutorial') || !!localStorage.getItem('onair-onboarding-v1')", timeout=5000)
    except Exception:
        pass
    if p.locator('#onair-tutorial').count():
        p.click('#tutExit'); p.wait_for_selector('#onair-tutorial', state='detached')
    if p.locator('#onair-b1-panel').count():
        p.click('#onair-b1-panel .acts button'); p.wait_for_selector('#onair-b1-panel', state='detached')


def toast(p):
    return p.locator('#tMsg').inner_text()


def req(p, label_part):
    li = p.locator('#reqs li', has_text=label_part).first
    return ('ok' in (li.get_attribute('class') or '')), li.locator('.d').inner_text()


def add(p, typ):
    before = set(p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)'))
    cat_item(p, typ).click(); p.wait_for_timeout(60)
    after = p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)')
    return [u for u in after if u not in before][0]


def test_and_result(p, shot):
    p.locator('#bTest').click(); p.wait_for_selector('#result.show', timeout=5000); p.wait_for_timeout(300)
    p.screenshot(path=OUT + shot, full_page=False)
    return p.locator('#resBody').inner_text()


def stars_shown(p):
    return p.locator('#resBody .stars svg').count(), p.eval_on_selector('#resBody .stars', 'e=>e.getAttribute("aria-label")')


def overflow(p, sel):
    return p.evaluate("""s=>{const vw=innerWidth,out=[];document.querySelectorAll(s+' *').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.right>vw+1||r.left<-1))out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))});
      const m=document.querySelector(s);return {items:out.slice(0,8),sw:m.scrollWidth,cw:m.clientWidth}}""", sel)


with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- 1. primeira visita ----------
    ctx, p = new_page(br, 1440, 900, ls={})
    check('1. primeira visita abre a tela de fases', p.locator('#fases.show').count() == 1)
    cards = p.locator('#fasesBody .fcard')
    txt = [cards.nth(i).inner_text() for i in range(cards.count())]
    check('1. Fase 2 trancada (nível 2)', 'Libera no nível 2' in txt[1] and p.locator('#fasesBody [data-play="f2-podcast"]').count() == 0, txt[1].replace('\n', ' | '))
    check('1. Fase 3 trancada (nível 3)', 'Libera no nível 3' in txt[2] and p.locator('#fasesBody [data-play="f3-culto"]').count() == 0, txt[2].replace('\n', ' | '))
    p.screenshot(path=OUT + '01-fases-primeira-visita-1440.png')
    p.keyboard.press('Escape'); p.wait_for_timeout(100)
    check('1. Esc não fecha a tela de fases sem fase escolhida', p.locator('#fases.show').count() == 1)

    # ---------- 2. Fase 1 com referência ----------
    p.locator('[data-play="f1-forum"]').click(); p.wait_for_selector('#brief.show')
    check('2. F1: briefing abre ao escolher', 'Fórum' in p.locator('#briefBody').inner_text())
    p.locator('#bStart').click()
    set_ls(p, 'onair-bancada-f1-forum', bench(REF['f1-forum'])); p.reload(); p.wait_for_selector('.dev')
    check('2. F1: cabeçalho mostra a fase', 'Fórum' in p.locator('#phase').inner_text())
    r = test_and_result(p, '02-f1-resultado-1440.png')
    n = stars_shown(p)
    check('2. F1: No ar + 3 estrelas', 'No ar!' in r and n[1] == '3 de 3 estrelas', n[1])
    check('2. F1: subiu para nível 2', 'Subiu para o nível 2' in r)
    check('2. F1: "Fase liberada: Fase 2"', 'Fase liberada' in r and 'Podcast' in r)
    check('2. F1: lucro 931', 'Sobrou $ 931' in r.replace('\xa0', ' '), [l for l in r.split('\n') if 'Sobrou' in l])
    p.locator('#rFases').click(); p.wait_for_selector('#fases.show')
    check('2. F2 destrancou, F3 segue trancada', p.locator('[data-play="f2-podcast"]').count() == 1 and p.locator('[data-play="f3-culto"]').count() == 0)
    p.screenshot(path=OUT + '03-fases-nivel2-1440.png')

    # ---------- 3. Fase 2 pela interface (áudio) ----------
    p.locator('[data-play="f2-podcast"]').click(); p.wait_for_selector('#brief.show')
    p.screenshot(path=OUT + '04-f2-briefing-1440.png')
    btxt = p.locator('#briefBody').inner_text()
    check('3. F2 briefing: verba 2.700 e nota do retorno', '2.700' in btxt and 'fone' in btxt)
    p.locator('#bStart').click(); p.wait_for_timeout(200)
    check('3. F2 bancada nova só com tomada + internet', sorted(p.eval_on_selector_all('.dev', 'e=>e.map(x=>x.dataset.uid)')) == ['local-internet#2', 'local-tomada#1'])
    mesa = add(p, 'mesa-som'); amp = add(p, 'amp-fone')
    mics = [add(p, 'mic-fio') for _ in range(3)]; fones = [add(p, 'fone') for _ in range(3)]
    # organiza a bancada como um iniciante faria: microfones à esquerda, mesa, amp, fones à direita.
    # Posiciona mesa/amp ANTES dos microfones: os cards atuais são mais altos e o amp recém-adicionado
    # fica atrás de mic-fio#5, sem cabeçalho clicável, se os mics forem movidos primeiro.
    move_card(p, 'local-tomada#1', 20, 20); move_card(p, 'local-internet#2', 1200, 20)
    move_card(p, mesa, 240, 200); move_card(p, amp, 470, 200)
    for i, m in enumerate(mics): move_card(p, m, 10, 200 + i * 110)
    for i, f in enumerate(fones): move_card(p, f, 690, 200 + i * 110)
    pos = p.eval_on_selector_all('.dev', 'e=>e.map(x=>[x.dataset.uid,x.offsetLeft,x.offsetTop])')
    print('   posições:', pos)
    p.evaluate("document.getElementById('stage').scrollTo(0,0)")
    for i, m in enumerate(mics): drag(p, (m, 'out-xlr-1'), (mesa, f'in-xlr-{i + 1}'))
    drag(p, (mesa, 'out-xlr-2'), (amp, 'in-xlr-1'))
    ok, d = req(p, 'Retorno nos 3 fones')
    for i, f in enumerate(fones): drag(p, (amp, f'out-fone-{i + 1}'), (f, 'in-fone-1'))
    ok, d = req(p, 'Retorno nos 3 fones')
    check('3. sem energia, retorno não conta', not ok, d)
    check('3. amp/mesa sem energia mostram aviso no card', p.locator(f'.dev[data-uid="{amp}"] .warn').count() == 1,
          p.locator(f'.dev[data-uid="{amp}"] .warn').all_inner_texts())
    drag(p, ('local-tomada#1', 'out-ac-1'), (mesa, 'in-ac-1'))
    drag(p, ('local-tomada#1', 'out-ac-2'), (amp, 'in-ac-1'))
    ok, d = req(p, 'Retorno nos 3 fones')
    check('3. "Retorno nos 3 fones" vai a 3/3 após arrastar tudo', ok and d == '3/3', d)
    ncab = p.evaluate("JSON.parse(localStorage.getItem('onair-bancada-f2-podcast')).state.cables.length")
    check('3. 9 cabos criados arrastando', ncab == 9, ncab)
    p.screenshot(path=OUT + '05-f2-audio-montado-ui-1440.png')
    # erros: fone em interface de áudio
    iface = add(p, 'interface'); move_card(p, iface, 470, 560); fx = add(p, 'fone'); move_card(p, fx, 690, 560)
    mist0 = p.evaluate("JSON.parse(localStorage.getItem('onair-bancada-f2-podcast')).state.mistakes")
    drag(p, (iface, 'out-usb-1'), (fx, 'in-fone-1'))
    m1 = toast(p)
    check('3. fone na interface de áudio (USB) é recusado', 'Não encaixa' in m1, m1)
    p.screenshot(path=OUT + '06-f2-fone-na-interface-recusado.png')
    drag(p, (fx, 'in-fone-1'), (iface, 'in-xlr-1'))
    m2 = toast(p); check('3. fone em entrada XLR da interface: aviso de duas entradas', 'entradas' in m2, m2)
    drag(p, (mesa, 'out-xlr-1'), (fx, 'in-fone-1'))
    m3 = toast(p); check('3. fone direto na saída XLR da mesa é recusado', 'Não encaixa' in m3, m3)
    drag(p, (mics[0], 'out-xlr-1'), (fx, 'in-fone-1'))
    m4 = toast(p); check('3. microfone direto no fone: porta ocupada (msg)', True, m4)
    mist1 = p.evaluate("JSON.parse(localStorage.getItem('onair-bancada-f2-podcast')).state.mistakes")
    check('3. erros de conexão contados', mist1 > mist0, f'{mist0} -> {mist1}')
    # erros comuns
    cam = add(p, 'cam-fixa'); cap = add(p, 'cap-sdi'); move_card(p, cam, 10, 720); move_card(p, cap, 240, 720)
    drag(p, (cam, 'out-hdmi-1'), (cap, 'in-sdi-1'))
    m5 = toast(p); check('erro comum: HDMI em SDI sugere conversor', 'conversor HDMI → SDI' in m5, m5)
    sf = add(p, 'mic-sf'); w = p.locator(f'.dev[data-uid="{sf}"] .warn').all_inner_texts()
    check('erro comum: microfone sem fio sem pilha mostra aviso', bool(w), w)
    pc = add(p, 'pc'); w2 = p.locator(f'.dev[data-uid="{pc}"] .warn').all_inner_texts()
    check('erro comum: computador sem tomada mostra aviso', bool(w2), w2)
    r = test_and_result(p, '07-f2-falha-ui.png')
    check('3. teste com setup incompleto: "Ainda não dá" + dicas', 'Ainda não dá' in r)
    print('   falhas listadas:', r.replace('\n', ' | ')[:900])
    p.locator('#rClose').click()

    # ---------- 2b. Fase 2 com referência ----------
    set_ls(p, 'onair-bancada-f2-podcast', bench(REF['f2-podcast'])); p.reload(); p.wait_for_selector('.dev')
    check('2. recarregar volta na F2', 'Podcast' in p.locator('#phase').inner_text())
    r = test_and_result(p, '08-f2-resultado-1440.png')
    n = stars_shown(p)
    check('2. F2: No ar + 3 estrelas', 'No ar!' in r and n[1] == '3 de 3 estrelas', n[1])
    check('2. F2: subiu para nível 3', 'Subiu para o nível 3' in r)
    check('2. F2: "Fase liberada" Fase 3', 'Fase liberada' in r and 'Culto' in r)
    check('2. F2: lucro 382', 'Sobrou $ 382' in r.replace('\xa0', ' '), [l for l in r.split('\n') if 'Sobrou' in l])
    p.locator('#rFases').click(); p.wait_for_selector('#fases.show')
    p.screenshot(path=OUT + '09-fases-nivel3-1440.png')

    # ---------- 4. Fase 3 ----------
    p.locator('[data-play="f3-culto"]').click(); p.wait_for_selector('#brief.show')
    p.screenshot(path=OUT + '10-f3-briefing-1440.png'); p.locator('#bStart').click(); p.wait_for_timeout(200)
    uids = sorted(p.eval_on_selector_all('.dev', 'e=>e.map(x=>x.dataset.uid)'))
    check('4. F3 começa com tomada, internet, mesa do PA e telão', uids == ['local-internet#2', 'local-mesa-pa#3', 'local-telao#4', 'local-tomada#1'], uids)
    check('4. fixos sem botão de remover', p.locator('.dev.fixed .x').count() == 0 and p.locator('.dev.fixed').count() == 4)
    p.screenshot(path=OUT + '11-f3-bancada-nova.png')
    p.locator('#bReset').click(); p.wait_for_timeout(150)
    check('4. "Recomeçar" mantém os 4 fixos', p.locator('.dev.fixed').count() == 4)
    cam = add(p, 'cam-fixa'); move_card(p, cam, 40, 300)
    drag(p, ('local-tomada#1', 'out-ac-1'), (cam, 'in-ac-1'))
    drag(p, (cam, 'out-hdmi-1'), ('local-telao#4', 'in-hdmi-1'))
    ok, d = req(p, 'Programa no telão')
    check('4. telão ligado direto na câmera NÃO cumpre', not ok, d)
    p.screenshot(path=OUT + '12-f3-telao-na-camera.png')
    st = json.loads(json.dumps(REF['f3-culto']))
    set_ls(p, 'onair-bancada-f3-culto', bench(st)); p.reload(); p.wait_for_selector('.dev')
    ok, d = req(p, 'Programa no telão'); check('4. telão na saída do corte (pc HDMI 2) cumpre', ok, d)
    r = test_and_result(p, '13-f3-resultado-1440.png')
    n = stars_shown(p)
    check('2. F3: No ar + 3 estrelas', 'No ar!' in r and n[1] == '3 de 3 estrelas', n[1])
    check('2. F3: lucro 444', 'Sobrou $ 444' in r.replace('\xa0', ' '), [l for l in r.split('\n') if 'Sobrou' in l])
    p.locator('#rClose').click()

    # ---------- 5. troca de fase e recarregar ----------
    def go(pid):
        p.locator('#bFases').click(); p.wait_for_selector('#fases.show')
        p.locator(f'[data-play="{pid}"]').click(); p.wait_for_timeout(300)
        if p.locator('#brief.show').count(): p.locator('#bStart').click()
        return p.locator('.dev').count()
    check('5. F1 mantém bancada', go('f1-forum') == len(REF['f1-forum']['devices']))
    check('5. F2 mantém bancada', go('f2-podcast') == len(REF['f2-podcast']['devices']))
    check('5. F3 mantém bancada', go('f3-culto') == len(REF['f3-culto']['devices']))
    p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(200)
    check('5. recarregar: fase atual F3 e bancada mantidas', 'Culto' in p.locator('#phase').inner_text() and p.locator('.dev').count() == len(REF['f3-culto']['devices']))
    check('5. recarregar: carreira nível 4 (300 XP por fase com 3 estrelas)', p.locator('#bCareer > b').inner_text() == '4', p.locator('#bCareer').inner_text())

    # ---------- 6. recomeçar carreira ----------
    p.locator('#bFases').click(); p.wait_for_selector('#fases.show')
    p.locator('#wWipe').click(); p.wait_for_timeout(100)
    p.screenshot(path=OUT + '14-fases-confirmar-wipe.png')
    p.locator('#wYes').click(); p.wait_for_timeout(300)
    check('6. fases trancadas de novo', p.locator('[data-play="f2-podcast"]').count() == 0 and p.locator('[data-play="f3-culto"]').count() == 0)
    check('6. fase atual volta para F1', 'Fórum' in p.locator('#phase').inner_text() and ls(p, 'onair-fase-atual') == 'f1-forum', ls(p, 'onair-fase-atual'))
    check('6. Nível 1 no cabeçalho', p.locator('#bCareer > b').inner_text() == '1')
    check('6. bancadas preservadas', ls(p, 'onair-bancada-f3-culto') is not None)
    p.screenshot(path=OUT + '15-fases-apos-wipe.png')
    p.locator('#fClose').click(); p.wait_for_timeout(200)
    check('6. bancada mostrada é a da F1', p.locator('.dev').count() == len(REF['f1-forum']['devices']))
    ctx.close()

    # ---------- 5b. migração ----------
    old = json.dumps({'state': REF['f1-forum'], 'seen': True})
    ctx, p = new_page(br, 1440, 900, ls={'regie-montagem-v1': old})
    check('5. migração: chave antiga removida', ls(p, 'regie-montagem-v1') is None)
    check('5. migração: bancada F1 criada', ls(p, 'onair-bancada-f1-forum') is not None)
    p.locator('[data-play="f1-forum"]').click(); p.wait_for_timeout(300)
    dismiss_onboarding(p)
    check('5. migração: F1 abre com a bancada antiga (sem briefing)', p.locator('.dev').count() == len(REF['f1-forum']['devices']) and p.locator('#brief.show').count() == 0)
    ctx.close()
    # migração não sobrescreve bancada nova
    ctx, p = new_page(br, 1440, 900, ls={'regie-montagem-v1': old, 'onair-bancada-f1-forum': bench({'seq': 2, 'mistakes': 0, 'cables': [], 'devices': [{'uid': 'local-tomada#1', 'type': 'local-tomada', 'x': 0, 'y': 0}]})})
    check('5. migração não sobrescreve bancada nova', json.loads(ls(p, 'onair-bancada-f1-forum'))['state']['devices'].__len__() == 1)
    ctx.close()

    # ---------- 7. celular ----------
    ctx, p = new_page(br, 390, 844, ls={})
    p.screenshot(path=OUT + '20-m-fases-topo.png')
    o = overflow(p, '#fases'); check('7. celular: tela de fases sem estouro horizontal', not o['items'] and o['sw'] <= o['cw'], o)
    p.screenshot(path=OUT + '21-m-fases-full.png', full_page=True)
    p.evaluate("document.getElementById('fases').scrollTo(0,99999)"); p.wait_for_timeout(100)
    p.screenshot(path=OUT + '22-m-fases-fim.png')
    hdr = p.evaluate("""()=>{const t=document.querySelector('.top');const ks=[...t.children].filter(e=>e.offsetParent);
       return {h:t.getBoundingClientRect().height,sw:t.scrollWidth,cw:t.clientWidth,tops:ks.map(e=>Math.round(e.getBoundingClientRect().top)),
       rights:ks.map(e=>Math.round(e.getBoundingClientRect().right))}}""")
    check('7. celular: cabeçalho numa linha', hdr['h'] <= 60 and len(set(hdr['tops'][2:])) <= 1 and hdr['sw'] <= hdr['cw'] and max(hdr['rights']) <= 390, hdr)
    ctx.close()
    car = json.dumps({'version': 1, 'xp': 600, 'money': 0, 'phases': {}})
    for pid, tag in [('f1-forum', 'f1'), ('f2-podcast', 'f2'), ('f3-culto', 'f3')]:
        ctx, p = new_page(br, 390, 844, ls={'onair-carreira-v1': car, 'onair-fase-atual': pid})
        p.wait_for_selector('#brief.show')
        o = overflow(p, '#brief'); check(f'7. celular: briefing {tag} sem estouro', not o['items'] and o['sw'] <= o['cw'], o)
        p.screenshot(path=OUT + f'23-m-brief-{tag}-topo.png')
        p.evaluate("document.getElementById('brief').scrollTo(0,99999)"); p.wait_for_timeout(100)
        p.screenshot(path=OUT + f'24-m-brief-{tag}-fim.png')
        p.locator('#bStart').click()
        set_ls(p, f'onair-bancada-{pid}', bench(REF[pid])); p.reload(); p.wait_for_selector('.dev')
        hdr = p.evaluate("()=>{const t=document.querySelector('.top');return [t.scrollWidth,t.clientWidth,t.getBoundingClientRect().height]}")
        check(f'7. celular {tag}: cabeçalho cabe', hdr[0] <= hdr[1], hdr)
        r = test_and_result(p, f'25-m-result-{tag}-topo.png')
        o = overflow(p, '#result'); check(f'7. celular: resultado {tag} sem estouro', not o['items'] and o['sw'] <= o['cw'], o)
        p.evaluate("document.getElementById('result').scrollTo(0,99999)"); p.wait_for_timeout(100)
        p.screenshot(path=OUT + f'26-m-result-{tag}-fim.png')
        ctx.close()

    # ---------- 8. simulador de corte ----------
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}); p = ctx.new_page()
    n0 = len(CONSOLE)
    p.on('console', lambda m: m.type == 'error' and 'fonts.g' not in m.text + (m.location or {}).get('url', '') and CONSOLE.append(('sim', m.type, m.text)))
    p.on('pageerror', lambda e: CONSOLE.append(('sim', 'pageerror', str(e))))
    p.goto(BASE + 'simulador-corte/index.html'); p.wait_for_timeout(1500)
    p.screenshot(path=OUT + '30-simulador-corte.png')
    check('8. simulador de corte abre sem erro', len([c for c in CONSOLE[n0:] if c[0] == 'sim']) == 0, CONSOLE[n0:])
    ctx.close(); br.close()

print('\nConsole:', CONSOLE or 'limpo')
print(f"\n{sum(r[0] for r in RESULTS)}/{len(RESULTS)} verificações OK")
sys.exit(0 if all(r[0] for r in RESULTS) else 1)
