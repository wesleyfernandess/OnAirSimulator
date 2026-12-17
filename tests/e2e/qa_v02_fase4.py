"""Playtest da Fase 4 "Culto com estrutura completa" com Playwright/Chromium.
Uso: python3 -m http.server 8797 (na raiz) e depois python3 tests/e2e/qa_v02_fase4.py
Screenshots em /tmp/qa-f4/. Imprime um log de verificações (OK/FALHA)."""
import json, os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8797')
BASE = f'http://localhost:{PORT}/'
OUT = '/tmp/qa-f4/'
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
JS_ROOT = Path(ROOT).as_uri()  # file:///... : ESM não aceita 'D:\...' no Windows (e vale no Linux)
PID = 'f4-culto-completo'
BKEY = f'onair-bancada-{PID}'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qa_data import PHASES, money, thousands, xp_for_level, XP_PER_LEVEL, XP_PER_STAR
F4 = PHASES[PID]
LV5 = PHASES['f5-show']['minLevel']
LV = F4['minLevel']                                   # nível que libera a F4
VERBA = thousands(F4['budget'])                       # ex. '5.070'
LUCRO = money(F4['profit'])                           # verba - custo da referência
LV_AFTER = (xp_for_level(LV) + 3 * XP_PER_STAR) // XP_PER_LEVEL + 1  # nível depois das 3 estrelas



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
    # grade de 8 colunas (250 px) e linhas de 330 px: cabe na bancada de 2200 x 1500
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        f"import {{{fn}}} from '{JS_ROOT}/src/data/solutions.js';"
        f"const r={fn}();r.devices.forEach((d,i)=>{{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*340}});"
        "r.seq=r.devices.length;r.mistakes=0;console.log(JSON.stringify(r))"]))


REF4 = ref('referenceF4')
UIDS = {}
for d in REF4['devices']:
    UIDS.setdefault(d['type'], []).append(d['uid'])
PC, NET, ENC = UIDS['pc'][0], UIDS['local-internet'][0], UIDS['pc-encoder'][0]
DPGM, DPROJ = UIDS['dist-hdmi']
TVPGM, TVLET = UIDS['tv-retorno']


def bench(st, seen=True):
    return json.dumps({'state': st, 'seen': seen})


def career(xp):
    return json.dumps({'version': 1, 'xp': xp, 'money': 0, 'phases': {}})


def new_page(browser, w, h, ls=None, wait='.top'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    if ls is not None:
        ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                            + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text and CONSOLE.append((tag, m.type, m.text)))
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
    """Arrasta da porta a até a porta b. Se as duas não cabem na tela juntas, usa toque-toque (selecionar e tocar)."""
    x2, y2 = dot(p, *b); x1, y1 = dot(p, *a)
    bb = p.locator(f'.port[data-uid="{b[0]}"][data-port="{b[1]}"] i').bounding_box()
    vw, vh = p.viewport_size['width'], p.viewport_size['height']
    if bb and 0 <= bb['x'] < vw and 0 <= bb['y'] < vh:
        x2, y2 = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
        p.mouse.move(x1, y1); p.mouse.down(); p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
        p.mouse.move(x2, y2, steps=8); p.mouse.up()
    else:
        p.mouse.click(x1, y1); x2, y2 = dot(p, *b); p.mouse.click(x2, y2)
    p.wait_for_timeout(150)


def toast(p):
    return p.locator('#tMsg').inner_text()


def req(p, label_part):
    li = p.locator('#reqs li', has_text=label_part).first
    return ('ok' in (li.get_attribute('class') or '')), li.locator('.d').inner_text()


def reqs_all(p):
    return p.eval_on_selector_all('#reqs li', 'els=>els.map(e=>[e.classList.contains("ok"),e.children[1].textContent])')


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
    return p.eval_on_selector('#resBody .stars', 'e=>e.getAttribute("aria-label")') if p.locator('#resBody .stars').count() else None


def overflow(p, sel):
    return p.evaluate("""s=>{const vw=innerWidth,out=[];document.querySelectorAll(s+' *').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.right>vw+1||r.left<-1))out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))});
      const m=document.querySelector(s);return {items:out.slice(0,8),sw:m.scrollWidth,cw:m.clientWidth}}""", sel)


def card_text_clip(p):
    """Nomes e portas que estouram o card (texto cortado ou maior que a caixa)."""
    return p.evaluate("""()=>{const bad=[];document.querySelectorAll('.dev').forEach(d=>{const r=d.getBoundingClientRect();
      d.querySelectorAll('.hd b,.port span,.warn').forEach(e=>{const q=e.getBoundingClientRect();
        if(e.scrollWidth>e.clientWidth+1||q.right>r.right+1||q.left<r.left-1)bad.push(d.dataset.uid+': '+e.textContent)})});return bad}""")


def card_overlaps(p):
    return p.evaluate("""()=>{const b=[...document.querySelectorAll('.dev')].map(e=>[e.dataset.uid,e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight]),o=[];
      for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const[a,ax,ay,aw,ah]=b[i],[c,cx,cy,cw,ch]=b[j];
        if(ax<cx+cw&&cx<ax+aw&&ay<cy+ch&&cy<ay+ah)o.push(a+' x '+c)}return o}""")


def name_lines(p, uid):
    return p.evaluate("u=>{const b=document.querySelector(`.dev[data-uid=\"${u}\"] .hd b`);const lh=parseFloat(getComputedStyle(b).lineHeight)||16;return Math.round(b.getBoundingClientRect().height/lh)}", uid)


def without(st, pred):
    s = json.loads(json.dumps(st)); s['cables'] = [c for c in s['cables'] if not pred(c)]; return s


import re as _re, pathlib as _pl
_b = (_pl.Path(__file__).resolve().parents[2] / 'src/data/briefings.js').read_text()
NCARDS = len(set(_re.findall(r"id: '(f\d+-[a-z0-9-]+)'", _b)))  # fases jogáveis + em breve
with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- 1. tela de fases com nível 3: F4 trancada ----------
    ctx, p = new_page(br, 1440, 900, ls={'onair-carreira-v1': career(xp_for_level(LV - 1))})
    cards = p.locator('#fasesBody .fcard')
    check(f'1. nível 3: tela de fases com {NCARDS} cards', cards.count() == NCARDS, cards.count())
    t4 = cards.nth(3).inner_text().replace('\n', ' | ')
    check(f'1. nível {LV - 1}: F4 trancada ("Libera no nível {LV}")', f'Libera no nível {LV}' in t4 and p.locator(f'[data-play="{PID}"]').count() == 0, t4)
    p.screenshot(path=OUT + '01-fases-nivel3-1440.png')
    ctx.close()

    # ---------- 2. nível da F4: F4 liberada, F5 ainda trancada ----------
    ctx, p = new_page(br, 1440, 900, ls={'onair-carreira-v1': career(xp_for_level(LV))})
    cards = p.locator('#fasesBody .fcard'); n = cards.count()
    txt = [cards.nth(i).inner_text().replace('\n', ' | ') for i in range(n)]
    check(f'2. nível {LV}: {NCARDS} cards (fases + em breve)', n == NCARDS, n)
    check('2. F4 liberada com botão Jogar', p.locator(f'[data-play="{PID}"]').count() == 1, txt[3] if n > 3 else '')
    check(f'2. card F4 mostra verba {VERBA}', VERBA in (txt[3] if n > 3 else ''), txt[3] if n > 3 else '')
    check(f'2. Fase 5 "Libera no nível {LV5}" (nível {LV} ainda não tem)', n > 4 and 'Show' in txt[4] and f'nível {LV5}' in txt[4], txt[4] if n > 4 else '')
    p.screenshot(path=OUT + '02-fases-nivel4-1440.png')
    p.screenshot(path=OUT + '02b-fases-nivel4-1440-full.png', full_page=True)

    # ---------- 3. briefing e bancada nova ----------
    p.locator(f'[data-play="{PID}"]').click(); p.wait_for_selector('#brief.show')
    btxt = p.locator('#briefBody').inner_text()
    check(f'3. briefing F4 abre com verba {VERBA} e nota do encoder', VERBA in btxt and 'encoder' in btxt)
    p.screenshot(path=OUT + '03-f4-briefing-1440.png')
    p.evaluate("document.querySelector('#brief .sheet').scrollTo(0,99999)"); p.wait_for_timeout(100)
    p.screenshot(path=OUT + '03b-f4-briefing-fim-1440.png')
    p.locator('#bStart').click(); p.wait_for_timeout(250)
    uids = sorted(p.eval_on_selector_all('.dev', 'e=>e.map(x=>x.dataset.uid)'))
    check('3. bancada nova: tomada, tomadas do palco, internet e telão', uids == sorted(['local-tomada#1', 'local-tomada-palco#2', 'local-internet#3', 'local-telao#4']), uids)
    vis = p.evaluate("""()=>{const s=document.getElementById('stage').getBoundingClientRect();return [...document.querySelectorAll('.dev.fixed')].map(e=>{const r=e.getBoundingClientRect();
        return [e.dataset.uid, r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1]})}""")
    check('3. os 4 fixos visíveis sem rolar', all(v for _, v in vis), vis)
    check('3. cabeçalho mostra F4', 'Culto com estrutura completa' in p.locator('#phase').inner_text())
    p.screenshot(path=OUT + '04-f4-bancada-nova-1440.png')
    nreq = p.locator('#reqs li').count(); check(f"3. checklist com {F4['nreq']} itens", nreq == F4['nreq'], nreq)

    # ---------- 4. erros comuns montando pela interface ----------
    cam = add(p, 'cam-fixa'); cap = add(p, 'cap-sdi')
    drag(p, (cam, 'out-hdmi-1'), (cap, 'in-sdi-1'))
    m = toast(p); check('4. HDMI em SDI: sugere conversor', 'conversor HDMI → SDI' in m, m)
    pc = add(p, 'pc'); enc = add(p, 'pc-encoder')
    drag(p, (pc, 'out-hdmi-2'), (enc, 'in-usb-1'))
    m = toast(p); check('4. HDMI do corte no USB do encoder: recusado', 'Não encaixa' in m, m)
    p.screenshot(path=OUT + '05-f4-hdmi-no-encoder.png')
    print('   msg HDMI→USB do encoder:', m)
    w = p.locator(f'.dev[data-uid="{pc}"] .warn').all_inner_texts(); check('4. computador sem tomada: aviso no card', bool(w), w)
    sf = add(p, 'mic-sf'); w = p.locator(f'.dev[data-uid="{sf}"] .warn').all_inner_texts(); check('4. microfone sem fio sem pilha: aviso', bool(w), w)
    tv = add(p, 'tv-retorno'); w = p.locator(f'.dev[data-uid="{tv}"] .warn').all_inner_texts(); check('4. TV de retorno sem tomada: aviso', bool(w), w)
    drag(p, ('local-tomada-palco#2', 'out-ac-1'), (tv, 'in-ac-1'))
    check('4. TV na tomada do palco: aviso some', p.locator(f'.dev[data-uid="{tv}"] .warn').count() == 0)
    p.screenshot(path=OUT + '06-f4-erros-comuns.png')
    r = test_and_result(p, '07-f4-falha-incompleto.png')
    check('4. setup incompleto: "Ainda não dá"', 'Ainda não dá' in r)
    p.locator('#rClose').click()

    # ---------- 5. referência: 3 estrelas, checklist verde, lucro = verba - custo da referência ----------
    set_ls(p, BKEY, bench(REF4)); p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(300)
    nd = p.locator('.dev').count(); check('5. referência carregada', nd == len(REF4['devices']), nd)
    rq = reqs_all(p); check('5. checklist toda verde', all(o for o, _ in rq), [l for o, l in rq if not o])
    nw = p.locator('#wires path').count(); check('5. todos os cabos desenhados', nw == len(REF4['cables']), f'{nw}/{len(REF4["cables"])}')
    check('5. bancada: sem cards sobrepostos', not card_overlaps(p), card_overlaps(p)[:6])
    clip = card_text_clip(p); check('5. bancada: nomes/portas sem vazar do card', not clip, clip[:8])
    for t in ('pc-encoder', 'dist-hdmi', 'pc-projecao', 'tv-retorno', 'tripe-mic', 'local-tomada-palco'):
        print(f'   linhas do nome {t}:', name_lines(p, UIDS[t][0]))
    p.screenshot(path=OUT + '08-f4-referencia-bancada-1440.png')
    p.evaluate("document.getElementById('stage').scrollTo(9999,9999)"); p.wait_for_timeout(150)
    p.screenshot(path=OUT + '08b-f4-referencia-bancada-fim-1440.png')
    p.evaluate("document.getElementById('stage').scrollTo(0,0)")
    p.screenshot(path=OUT + '08c-f4-bancada-inteira-1440.png', full_page=False, clip=None)
    # bancada inteira: screenshot do elemento board
    p.locator('#board').screenshot(path=OUT + '08d-f4-board-inteiro.png')
    r = test_and_result(p, '09-f4-resultado-1440.png'); r = r.replace('\xa0', ' ')
    check('5. No ar + 3 estrelas', 'No ar!' in r and stars_shown(p) == '3 de 3 estrelas', stars_shown(p))
    check(f'5. lucro {LUCRO}', f'Sobrou {LUCRO}' in r, [l for l in r.split('\n') if 'Sobrou' in l])
    check(f'5. subiu para o nível {LV_AFTER}', f'Subiu para o nível {LV_AFTER}' in r, r.replace('\n', ' | ')[:300])
    print('   resultado:', r.replace('\n', ' | ')[:600])
    p.locator('#rClose').click()

    # ---------- 6. casos didáticos ----------
    # 6a. TV de letras ligada no corte (sai do distribuidor do programa)
    st = without(REF4, lambda c: c['to']['uid'] == TVLET and c['type'] == 'hdmi')
    set_ls(p, BKEY, bench(st)); p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(200)
    drag(p, (DPGM, 'out-hdmi-3'), (TVLET, 'in-hdmi-1'))
    ok, d = req(p, 'TV de retorno com as letras'); check('6a. TV de letras no corte: requisito "TV com as letras" falha', not ok, d)
    ok2, _ = req(p, 'TV de retorno com o programa'); check('6a. ... e "TV com o programa" segue ok', ok2)
    fails = [l for o, l in reqs_all(p) if not o]; check('6a. só esse requisito falha', fails == ['TV de retorno com as letras'], fails)
    r = test_and_result(p, '10-f4-tv-letras-no-corte.png')
    check('6a. resultado: "Ainda não dá" + dica da TV de letras', 'Ainda não dá' in r and 'TV de retorno com as letras' in r and 'distribua' in r, r.replace('\n', ' | ')[:500])
    p.locator('#rClose').click()

    # 6b. corte ligado direto na internet
    st = without(REF4, lambda c: c['to']['uid'] == NET)
    set_ls(p, BKEY, bench(st)); p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(200)
    drag(p, (PC, 'out-rj45-1'), (NET, 'in-rj45-1'))
    nc = json.loads(ls(p, BKEY))['state']['cables']; check('6b. cabo de rede do corte na internet criado pela UI', any(c['from']['uid'] == PC and c['to']['uid'] == NET for c in nc))
    ok, d = req(p, 'pelo encoder'); check('6b. corte direto na internet: requisito do encoder falha', not ok, d)
    fails = [l for o, l in reqs_all(p) if not o]; check('6b. só esse requisito falha', fails == ['Programa indo para a internet pelo encoder'], fails)
    w = p.locator(f'.dev[data-uid="{ENC}"] .warn').all_inner_texts(); print('   aviso no card do encoder solto:', w)
    r = test_and_result(p, '11-f4-corte-direto-internet.png')
    check('6b. resultado: "Ainda não dá" + dica do encoder', 'Ainda não dá' in r and 'encoder' in r, r.replace('\n', ' | ')[:500])
    p.locator('#rClose').click()

    # 6c. telão no corte (comum na F3) deve falhar "Letras no telão"
    st = without(REF4, lambda c: c['to']['uid'] == 'local-telao#4')
    set_ls(p, BKEY, bench(st)); p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(200)
    drag(p, (DPGM, 'out-hdmi-3'), ('local-telao#4', 'in-hdmi-1'))
    ok, d = req(p, 'Letras no telão'); check('6c. telão com o programa: "Letras no telão" falha', not ok, d)

    # 6d. câmera na tomada da house mix (puxando 25 m): passa ou não?
    st = json.loads(json.dumps(REF4)); cam1 = UIDS['cam-fixa'][0]
    for c in st['cables']:
        if c['to']['uid'] == cam1 and c['type'] == 'ac': c['from'] = {'uid': 'local-tomada#1', 'port': 'out-ac-3'}
    set_ls(p, BKEY, bench(st)); p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(200)
    fails = [l for o, l in reqs_all(p) if not o]
    print('   6d. câmera ligada na tomada da house mix -> requisitos falhando:', fails or 'nenhum (passa)')
    ctx.close()

    # ---------- 7. celular 390x844 ----------
    ctx, p = new_page(br, 390, 844, ls={'onair-carreira-v1': career(xp_for_level(LV))})
    cards = p.locator('#fasesBody .fcard'); check(f'7. celular: {NCARDS} cards na tela de fases', cards.count() == NCARDS, cards.count())
    o = overflow(p, '#fases'); check('7. celular: tela de fases sem estouro horizontal', not o['items'] and o['sw'] <= o['cw'], o)
    p.screenshot(path=OUT + '20-m-fases-topo.png')
    p.screenshot(path=OUT + '21-m-fases-full.png', full_page=True)
    p.locator(f'[data-play="{PID}"]').scroll_into_view_if_needed(); p.screenshot(path=OUT + '22-m-fases-f4.png')
    p.evaluate("document.querySelector('#fases .sheet').scrollTo(0,99999)"); p.wait_for_timeout(100)
    p.screenshot(path=OUT + '23-m-fases-fim.png')
    p.locator(f'[data-play="{PID}"]').click(); p.wait_for_selector('#brief.show')
    o = overflow(p, '#brief'); check('7. celular: briefing F4 sem estouro', not o['items'] and o['sw'] <= o['cw'], o)
    p.screenshot(path=OUT + '24-m-brief-topo.png')
    p.evaluate("document.querySelector('#brief .sheet').scrollTo(0,99999)"); p.wait_for_timeout(100)
    p.screenshot(path=OUT + '25-m-brief-fim.png')
    p.locator('#bStart').click(); p.wait_for_timeout(250)
    fb = p.evaluate("()=>{const b=document.getElementById('bFases');return {txt:b.innerText.trim(),aria:b.getAttribute('aria-label'),w:b.getBoundingClientRect().width}}")
    check('7. celular: botão Fases mostra "F4"', fb['txt'] == 'F4', fb)
    check('7. celular: aria-label do botão Fases cita a fase', 'Culto com estrutura completa' in (fb['aria'] or ''), fb['aria'])
    hdr = p.evaluate("()=>{const t=document.querySelector('.top');return [t.scrollWidth,t.clientWidth,t.getBoundingClientRect().height]}")
    check('7. celular: cabeçalho cabe numa linha', hdr[0] <= hdr[1] and hdr[2] <= 60, hdr)
    p.screenshot(path=OUT + '26-m-bancada-nova.png')
    vis = p.evaluate("""()=>{const s=document.getElementById('stage').getBoundingClientRect();return [...document.querySelectorAll('.dev.fixed')].map(e=>{const r=e.getBoundingClientRect();
        return [e.dataset.uid, Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), Math.round(s.right), Math.round(s.bottom)]})}""")
    print('   celular: posição dos fixos (l,t,r,b, stage r,b):', vis)
    set_ls(p, BKEY, bench(REF4)); p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(300)
    clip = card_text_clip(p); check('7. celular: nomes/portas sem vazar do card', not clip, clip[:8])
    p.screenshot(path=OUT + '27-m-bancada-referencia.png')
    r = test_and_result(p, '28-m-resultado-topo.png').replace('\xa0', ' ')
    check(f'7. celular: No ar + 3 estrelas + lucro {LUCRO}', 'No ar!' in r and stars_shown(p) == '3 de 3 estrelas' and f'Sobrou {LUCRO}' in r, stars_shown(p))
    o = overflow(p, '#result'); check('7. celular: resultado sem estouro', not o['items'] and o['sw'] <= o['cw'], o)
    p.evaluate("document.querySelector('#result .sheet').scrollTo(0,99999)"); p.wait_for_timeout(100)
    p.screenshot(path=OUT + '29-m-resultado-fim.png')
    p.locator('#rClose').click()
    # checklist no celular
    if p.locator('#tSide').is_visible():
        p.locator('#tSide').click(); p.wait_for_timeout(300); p.screenshot(path=OUT + '30-m-checklist.png')
    ctx.close()
    br.close()

print('\nConsole:', CONSOLE or 'limpo')
ok = sum(r[0] for r in RESULTS)
print(f"\n{ok}/{len(RESULTS)} verificações OK")
sys.exit(0 if ok == len(RESULTS) else 1)
