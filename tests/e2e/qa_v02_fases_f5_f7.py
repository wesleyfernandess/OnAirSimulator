"""Playtest das Fases 5 (show), 6 (futsal com replay) e 7 (webinar) com Playwright/Chromium.
Uso: python3 -m http.server 8799 (na raiz) e depois QA_PORT=8799 python3 tests/e2e/qa_v02_fases_f5_f7.py
Screenshots em /tmp/qa-f5f7/. Imprime um log de verificações (OK/FALHA) e sai com 1 se algo falhar."""
import json, os, subprocess, sys
# Console Windows (cp1252) nao imprime caracteres como setas usados nos logs de verificacao.
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')
from pathlib import Path
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8799')
BASE = f'http://localhost:{PORT}/'
OUT = '/tmp/qa-f5f7/'
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
# Node ESM exige file:// URL para caminhos absolutos no Windows (ERR_UNSUPPORTED_ESM_URL_SCHEME).
ROOT_URI = Path(ROOT).as_uri()
# A árvore combinada publica mais fases que F1–F8: a contagem esperada vem dos dados, não de literal.
PHASES_DATA = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    f"import {{BRIEFINGS}} from '{ROOT_URI}/src/data/briefings.js';"
    "console.log(JSON.stringify(BRIEFINGS.map(b=>({id:b.id,minLevel:b.minLevel??1}))))"],
    text=True, encoding='utf-8'))
N_CARDS = len(PHASES_DATA)
F8 = next((b for b in PHASES_DATA if b['id'] == 'f8-camara'), None)
F8_IDX = PHASES_DATA.index(F8) if F8 else -1
F8_ID = F8['id'] if F8 else ''
RESULTS, CONSOLE = [], []
CAREER = 'onair-carreira-v1'
XP_L4, XP_L7 = 750, 1500  # XP_PER_LEVEL = 250

PHASES = {
    'f5-show': dict(fn='referenceF5', lucro='$ 644', title='Show com câmeras longe',
                    venue=['local-tomada', 'local-tomada-palco', 'local-internet', 'local-mesa-pa']),
    'f6-futsal': dict(fn='referenceF6', lucro='$ 714', title='Final de futsal',
                      venue=['local-tomada', 'local-tomada-remota', 'local-internet']),
    'f7-webinar': dict(fn='referenceF7', lucro='$ 217', title='Webinar corporativo',
                       venue=['local-tomada', 'local-internet']),
}
VIEWPORTS = [(1440, 900), (1366, 768), (390, 844)]


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


def ref(fn):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        f"import {{{fn}}} from '{ROOT_URI}/src/data/solutions.js';"
        f"const r={fn}();r.devices.forEach((d,i)=>{{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*340}});"
        "r.seq=r.devices.length;r.mistakes=0;r.mistakeLog=[];console.log(JSON.stringify(r))"]))


REFS = {pid: ref(v['fn']) for pid, v in PHASES.items()}


def uids_of(st, typ):
    return [d['uid'] for d in st['devices'] if d['type'] == typ]


def bench(st, diff=None, seen=True):
    o = {'state': st, 'seen': seen}
    if diff: o['difficulty'] = diff
    return json.dumps(o)


def without(st, pred):
    s = json.loads(json.dumps(st)); s['cables'] = [c for c in s['cables'] if not pred(c)]; return s


def career(xp, cards=0):
    return json.dumps({'version': 1, 'xp': xp, 'money': 0, 'phases': {}, 'cards': cards})


def new_page(browser, w, h, ls=None, wait='.top'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    if ls is not None:
        ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                            + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    # "Failed to load resource" não traz a URL no texto: filtra o Google Fonts pela location da mensagem.
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text
         and 'fonts.g' not in (m.location or {}).get('url', '') and CONSOLE.append((tag, m.type, m.text, (m.location or {}).get('url', ''))))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE); p.wait_for_selector(wait); p.wait_for_timeout(300)
    return ctx, p


def ls_get(p, k):
    v = p.evaluate("k=>localStorage.getItem(k)", k)
    return json.loads(v) if v else None


UNCOVERED = """s=>{const i=document.querySelector(s),r=i.getBoundingClientRect();
  if(r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)return null;
  const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e&&i.closest('.port').contains(e)?[r.x+r.width/2,r.y+r.height/2]:null}"""


def dot(p, uid, port):
    sel = f'.port[data-uid="{uid}"][data-port="{port}"] i'
    p.locator(sel).scroll_into_view_if_needed()
    if not p.evaluate(UNCOVERED, sel):
        p.evaluate("s=>document.querySelector(s).scrollIntoView({block:'center',inline:'center'})", sel)
        p.wait_for_timeout(80)
    b = p.locator(sel).bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2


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


def reqs_all(p):
    return p.eval_on_selector_all('#reqs li', 'els=>els.map(e=>[e.classList.contains("ok"),e.children[1].textContent])')


def test_tx(p, shot=None):
    p.locator('#bTest').click(); p.wait_for_selector('#result.show', timeout=6000); p.wait_for_timeout(350)
    if shot: p.screenshot(path=OUT + shot)
    return p.locator('#resBody').inner_text().replace('\xa0', ' ')


def nstars(p):
    return p.get_attribute('#resBody .stars', 'aria-label') if p.locator('#resBody .stars').count() else None


def overflow(p, sel):
    return p.evaluate("""s=>{const vw=innerWidth,out=[];document.querySelectorAll(s+' *').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.right>vw+1||r.left<-1))out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))});return out.slice(0,8)}""", sel)


def card_text_clip(p):
    return p.evaluate("""()=>{const bad=[];document.querySelectorAll('.dev').forEach(d=>{const r=d.getBoundingClientRect();
      d.querySelectorAll('.hd b,.port span,.warn').forEach(e=>{const q=e.getBoundingClientRect();
        if(e.scrollWidth>e.clientWidth+1||q.right>r.right+1||q.left<r.left-1)bad.push(d.dataset.uid+': '+e.textContent)})});return bad}""")


def fixed_visibility(p):
    return p.evaluate("""()=>{const s=document.getElementById('stage').getBoundingClientRect();return [...document.querySelectorAll('.dev.fixed')].map(e=>{const r=e.getBoundingClientRect();
        const cx=r.left+Math.min(r.width,60)/2, cy=r.top+20, top=document.elementFromPoint(cx,cy);
        return [e.dataset.uid, r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1, !!top&&e.contains(top)]})}""")


def fases_screen(p, tag, expect_open):
    cards = p.locator('#fasesBody .fcard'); n = cards.count()
    txt = [cards.nth(i).inner_text().replace('\n', ' | ') for i in range(n)]
    check(f'[{tag}] tela de fases com {N_CARDS} cards (dados de BRIEFINGS)', n == N_CARDS, n)
    for i, pid in enumerate(PHASES, start=4):
        playable = p.locator(f'[data-play="{pid}"]').count() == 1
        if expect_open:
            check(f'[{tag}] F{i + 1} liberada (botão Jogar)', playable, txt[i] if n > i else '')
        else:
            check(f'[{tag}] F{i + 1} trancada ("Libera no nível {i + 1}")', not playable and n > i and f'Libera no nível {i + 1}' in txt[i], txt[i] if n > i else '')
    if F8 and n > F8_IDX:
        check(f'[{tag}] F8 Câmara Municipal anunciada', 'Câmara' in txt[F8_IDX] and f"Libera no nível {F8['minLevel']}" in txt[F8_IDX] and p.locator(f'[data-play="{F8_ID}"]').count() == 0, txt[F8_IDX])
    o = overflow(p, '#fases'); check(f'[{tag}] tela de fases sem estouro horizontal', not o, o)
    # rola até o fim e confere o rodapé (Recomeçar carreira) dentro da janela
    sc = p.evaluate("()=>{const s=document.querySelector('#fases .sheet'),b=document.getElementById('fasesBody');const e=[s,b].find(x=>x.scrollHeight>x.clientHeight+1);return e?[e.id||e.className,e.scrollHeight,e.clientHeight]:null}")
    p.evaluate("()=>{document.querySelectorAll('#fases .sheet, #fasesBody, #fases').forEach(e=>e.scrollTo(0,99999))}"); p.wait_for_timeout(150)
    foot = p.evaluate("()=>{const f=document.querySelector('#fases .cr-foot');if(!f)return null;const r=f.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),innerHeight]}")
    check(f'[{tag}] rodapé da tela de fases visível depois de rolar', foot and foot[0] >= 0 and foot[1] <= foot[2] + 1, f'foot={foot} rolagem={sc}')
    last = p.evaluate("()=>{const c=[...document.querySelectorAll('#fasesBody .fcard')].pop().getBoundingClientRect();return [Math.round(c.top),Math.round(c.bottom),innerHeight]}")
    check(f'[{tag}] último card alcançável (dentro da janela após rolar)', last[1] <= last[2] + 1 or sc is not None, last)
    return txt


with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- 1. nível 4: F5–F7 trancadas ----------
    ctx, p = new_page(br, 1440, 900, ls={CAREER: career(XP_L4)})
    fases_screen(p, '1440 nv4', expect_open=False)
    p.evaluate("()=>document.querySelectorAll('#fases .sheet, #fasesBody').forEach(e=>e.scrollTo(0,0))")
    p.screenshot(path=OUT + '01-fases-nivel4-1440.png')
    ctx.close()

    # ---------- 2. nível 7: tela de fases em cada tamanho ----------
    for w, h in VIEWPORTS:
        tag = f'{w} nv7'
        ctx, p = new_page(br, w, h, ls={CAREER: career(XP_L7)})
        fases_screen(p, tag, expect_open=True)
        p.screenshot(path=OUT + f'02-fases-nivel7-{w}x{h}-fim.png')
        p.evaluate("()=>document.querySelectorAll('#fases .sheet, #fasesBody').forEach(e=>e.scrollTo(0,0))"); p.wait_for_timeout(100)
        p.screenshot(path=OUT + f'02-fases-nivel7-{w}x{h}-topo.png')
        ctx.close()

    # ---------- 3. cada fase: briefing, fixos, referência -> 3 estrelas e lucro ----------
    for w, h in VIEWPORTS:
        for n, (pid, meta) in enumerate(PHASES.items(), start=5):
            tag = f'{w} F{n}'
            ctx, p = new_page(br, w, h, ls={CAREER: career(XP_L7)})
            p.locator(f'[data-play="{pid}"]').click(); p.wait_for_selector('#brief.show'); p.wait_for_timeout(200)
            btxt = p.locator('#briefBody').inner_text()
            check(f'[{tag}] briefing abre com título', meta['title'] in btxt, btxt[:80])
            o = overflow(p, '#brief'); check(f'[{tag}] briefing sem estouro horizontal', not o, o)
            if w == 1440 or w == 390:
                p.screenshot(path=OUT + f'10-{pid}-briefing-{w}.png')
            p.locator('#bStart').click(); p.wait_for_timeout(300)
            uids = p.eval_on_selector_all('.dev', 'e=>e.map(x=>x.dataset.uid)')
            types = sorted(u.split('#')[0] for u in uids)
            check(f'[{tag}] bancada nova só com os fixos da venue', types == sorted(meta['venue']), uids)
            vis = fixed_visibility(p)
            if w >= 1366:
                check(f'[{tag}] fixos visíveis e descobertos sem rolar', all(v and c for _, v, c in vis), vis)
            else:
                print(f'   [{tag}] fixos no celular (dentro da bancada, descoberto):', vis)
            names = p.eval_on_selector_all('.dev.fixed .hd b', 'e=>e.map(x=>x.textContent)')
            print(f'   [{tag}] nomes dos fixos:', names)
            p.screenshot(path=OUT + f'11-{pid}-bancada-nova-{w}x{h}.png')

            # referência injetada
            p.evaluate("([k,v])=>localStorage.setItem(k,v)", [f'onair-bancada-{pid}', bench(REFS[pid])])
            p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(300)
            if p.locator('#fases.show').count() or p.locator('#brief.show').count():
                print(f'   [{tag}] modal aberto após reload, fechando')
                p.keyboard.press('Escape'); p.wait_for_timeout(150)
            check(f'[{tag}] cabeçalho mostra F{n}', f'F{n}' in p.locator('#phaseNo').inner_text(), p.locator('#phaseNo').inner_text())
            rq = reqs_all(p); check(f'[{tag}] checklist toda verde', rq and all(o for o, _ in rq), [l for o, l in rq if not o])
            nw = p.locator('#wires path').count(); check(f'[{tag}] cabos desenhados', nw == len(REFS[pid]['cables']), f'{nw}/{len(REFS[pid]["cables"])}')
            clip = card_text_clip(p); check(f'[{tag}] nomes/portas sem vazar do card', not clip, clip[:6])
            p.screenshot(path=OUT + f'12-{pid}-referencia-{w}x{h}.png')
            r = test_tx(p, f'13-{pid}-resultado-{w}x{h}.png')
            check(f'[{tag}] No ar! + 3 estrelas', 'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
            check(f'[{tag}] lucro {meta["lucro"]} (Normal)', f'Sobrou {meta["lucro"]}' in r, [l for l in r.split('\n') if 'Sobrou' in l or 'lucro' in l.lower()][:3])
            o = overflow(p, '#result'); check(f'[{tag}] resultado sem estouro', not o, o)
            ctx.close()

    # ---------- 4. F6: câmera do gol só chega pelo replay ----------
    REF6 = REFS['f6-futsal']
    cap6 = uids_of(REF6, 'cap-sdi')[0]
    gol = next(c['from']['uid'] for c in REF6['cables'] if c['to']['uid'] == cap6 and c['to']['port'] == 'in-sdi-3')
    st6 = without(REF6, lambda c: c['from']['uid'] == gol and c['to']['uid'] == cap6)
    for w, h in [(1440, 900), (390, 844)]:
        tag = f'{w} F6 replay'
        ctx, p = new_page(br, w, h, ls={CAREER: career(XP_L7, cards=2), 'onair-fase-atual': 'f6-futsal',
                                         'onair-bancada-f6-futsal': bench(st6)}, wait='.dev')
        fails = [l for o, l in reqs_all(p) if not o]
        check(f'[{tag}] só "ao vivo direto no corte" falha', len(fails) == 1 and 'ao vivo direto no corte' in fails[0], fails)
        p.screenshot(path=OUT + f'20-f6-gol-so-pelo-replay-{w}.png')
        r = test_tx(p, f'21-f6-gol-so-pelo-replay-resultado-{w}.png')
        check(f'[{tag}] resultado "Ainda não dá" com o requisito e a dica', 'Ainda não dá' in r and 'ao vivo direto no corte' in r and 'replay rodando' in r, r.replace('\n', ' | ')[:500])
        print(f'   [{tag}] resultado:', r.replace('\n', ' | ')[:700])
        p.locator('#rClose').click(); p.wait_for_timeout(150)
        p.locator('#bCard').scroll_into_view_if_needed(); p.locator('#bCard').click(); p.wait_for_timeout(600)
        hinted = p.eval_on_selector_all('.dev.hint', 'els=>els.map(e=>e.dataset.uid)')
        hport = p.eval_on_selector_all('.port.hint', 'els=>els.map(e=>e.dataset.uid+":"+e.dataset.port)')
        hreq = p.eval_on_selector_all('#reqs li.hint', 'els=>els.map(e=>e.textContent.trim().slice(0,70))')
        t = toast(p)
        check(f'[{tag}] carta de ajuda aponta a câmera do gol', hinted == [gol], f'{hinted} porta={hport} req={hreq}')
        print(f'   [{tag}] carta: porta {hport}, requisito {hreq}, toast: {t}')
        p.screenshot(path=OUT + f'22-f6-carta-gol-{w}.png')
        if w == 1440:
            # conserta pela interface: SDI da câmera do gol na entrada 3 da placa
            p.wait_for_timeout(4500)
            drag(p, (gol, 'out-sdi-1'), (cap6, 'in-sdi-3'))
            fails = [l for o, l in reqs_all(p) if not o]
            check(f'[{tag}] ligar o SDI do gol na placa pela UI deixa tudo verde', not fails, fails)
            r = test_tx(p); check(f'[{tag}] depois do conserto: 3 estrelas', nstars(p) == '3 de 3 estrelas', nstars(p))
        ctx.close()

    # Variante do Eddy: câmera do gol SDI -> replay -> placa (sem conversor, sem cabo direto)
    conv = uids_of(REF6, 'conv-hdmi-sdi')[0]; rep = uids_of(REF6, 'servidor-replay')[0]
    st6b = json.loads(json.dumps(REF6))
    st6b['cables'] = [c for c in st6b['cables'] if not (c['from']['uid'] == gol and c['to']['uid'] == cap6)
                      and c['to']['uid'] != conv and c['from']['uid'] != conv]
    st6b['devices'] = [d for d in st6b['devices'] if d['uid'] != conv]
    st6b['cables'].append({'from': {'uid': gol, 'port': 'out-sdi-1'}, 'to': {'uid': rep, 'port': 'in-sdi-1'}, 'type': 'sdi'})
    ctx, p = new_page(br, 1440, 900, ls={CAREER: career(XP_L7), 'onair-fase-atual': 'f6-futsal', 'onair-bancada-f6-futsal': bench(st6b)}, wait='.dev')
    fails = [l for o, l in reqs_all(p) if not o]
    check('[1440 F6 Eddy] gol SDI -> replay -> placa: só "ao vivo" falha', len(fails) == 1 and 'ao vivo' in fails[0], fails)
    ctx.close()

    # ---------- 5. F7 em Profissional: sem dicas ----------
    REF7 = REFS['f7-webinar']
    sw = uids_of(REF7, 'switcher')[0]; nb = uids_of(REF7, 'notebook')[0]
    st7 = without(REF7, lambda c: c['from']['uid'] == nb and c['to']['uid'] == sw)
    for w, h in [(1440, 900), (390, 844)]:
        tag = f'{w} F7 Pro'
        ctx, p = new_page(br, w, h, ls={CAREER: career(XP_L7), 'onair-fase-atual': 'f7-webinar', 'onair-bancada-f7-webinar': bench(st7)}, wait='.dev')
        # escolhe Profissional pela interface (Briefing > Dificuldade)
        p.locator('#bBrief').click(); p.wait_for_selector('#brief.show'); p.wait_for_timeout(150)
        p.locator('#diffSel input[value="profissional"]').check(); p.wait_for_timeout(150)
        verba = p.locator('#briefVerba').inner_text().replace('\xa0', ' ')
        check(f'[{tag}] verba Profissional $ 1.700 (1750 × 0,97 → 10)', '1.700' in verba, verba)
        p.screenshot(path=OUT + f'30-f7-briefing-profissional-{w}.png')
        p.locator('#bStart').click(); p.wait_for_timeout(200)
        check(f'[{tag}] save guarda difficulty=profissional', (ls_get(p, 'onair-bancada-f7-webinar') or {}).get('difficulty') == 'profissional')
        r = test_tx(p, f'31-f7-profissional-falha-{w}.png')
        hints = p.eval_on_selector_all('#resBody .fails li span', 'e=>e.map(x=>x.textContent)')
        check(f'[{tag}] falha sem textos de dica', 'Ainda não dá' in r and not hints, hints)
        check(f'[{tag}] aviso "sem dicas no teste"', p.locator('#resBody .nohint').count() == 1, r[-200:])
        check(f'[{tag}] dica do notebook não aparece', 'Onde ela entra no corte' not in r)
        p.locator('#rClose').click(); p.wait_for_timeout(100)
        # referência em Profissional: lucro 1700 - custo
        p.evaluate("([k,v])=>localStorage.setItem(k,v)", ['onair-bancada-f7-webinar', bench(REF7, 'profissional')])
        p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(250)
        r = test_tx(p, f'32-f7-profissional-referencia-{w}.png')
        print(f'   [{tag}] referência em Profissional:', nstars(p), [l for l in r.split('\n') if 'Sobrou' in l or 'Verba' in l or 'Custo' in l][:4])
        check(f'[{tag}] referência em Profissional: No ar! 3 estrelas', 'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
        ctx.close()

    # ---------- 6. erros comuns pela interface (desktop) ----------
    # F5: câmera de cinema sem lente; F7: HDMI da câmera no XLR da mesa; headset sem cabo
    REF5 = REFS['f5-show']
    cine = uids_of(REF5, 'cam-cinema')[0]
    st5 = without(REF5, lambda c: c['to']['uid'] == cine and c['type'] == 'lente')
    ctx, p = new_page(br, 1440, 900, ls={CAREER: career(XP_L7, cards=1), 'onair-fase-atual': 'f5-show', 'onair-bancada-f5-show': bench(st5)}, wait='.dev')
    w5 = p.locator(f'.dev[data-uid="{cine}"] .warn').all_inner_texts()
    check('[1440 F5] câmera de cinema sem lente: aviso no card', bool(w5), w5)
    fails = [l for o, l in reqs_all(p) if not o]; print('   [F5 sem lente] requisitos falhando:', fails)
    p.locator('#bCard').click(); p.wait_for_timeout(500)
    check('[1440 F5] carta aponta a câmera de cinema', p.eval_on_selector_all('.dev.hint', 'e=>e.map(x=>x.dataset.uid)') == [cine], toast(p))
    print('   [F5] toast carta:', toast(p))
    p.screenshot(path=OUT + '40-f5-cinema-sem-lente.png')
    lente = uids_of(REF5, 'lente')[0]
    p.wait_for_timeout(4500)
    drag(p, (lente, 'out-lente-1'), (cine, 'in-lente-1'))
    check('[1440 F5] lente ligada pela UI: tudo verde', all(o for o, _ in reqs_all(p)), [l for o, l in reqs_all(p) if not o])
    # erro comum: HDMI de uma câmera no SDI da placa
    cam5 = uids_of(REF5, 'cam-fixa')[0]
    tv5 = uids_of(REF5, 'tv-retorno')[0]
    drag(p, (cam5, 'out-hdmi-1'), (tv5, 'in-ac-1'))
    m = toast(p); print('   [F5] HDMI da câmera na tomada da TV:', m)
    check('[1440 F5] encaixe errado recusado com mensagem', 'encaixa' in m.lower() or 'não' in m.lower(), m)
    ctx.close()

    ctx, p = new_page(br, 1440, 900, ls={CAREER: career(XP_L7), 'onair-fase-atual': 'f7-webinar',
                                         'onair-bancada-f7-webinar': bench(without(REF7, lambda c: c['type'] == 'xlr'))}, wait='.dev')
    cam7 = uids_of(REF7, 'cam-fixa')[0]; mic7 = uids_of(REF7, 'mic-headset')[0]
    drag(p, (cam7, 'out-hdmi-1'), (sw, 'in-xlr-1'))
    m = toast(p); print('   [F7] HDMI da câmera no XLR da mesa:', m)
    check('[1440 F7] HDMI em XLR recusado', 'encaixa' in m.lower() or 'não' in m.lower(), m)
    fails = [l for o, l in reqs_all(p) if not o]
    check('[1440 F7] headset solto: falha "headset"', any('headset' in f for f in fails), fails)
    drag(p, (mic7, 'out-xlr-1'), (sw, 'in-xlr-1'))
    check('[1440 F7] headset ligado pela UI: tudo verde', all(o for o, _ in reqs_all(p)))
    r = test_tx(p); print('   [F7] com 1 erro de conexão:', nstars(p))
    check('[1440 F7] 1 encaixe recusado: no ar, sem 3ª estrela', 'No ar!' in r and nstars(p) == '2 de 3 estrelas', nstars(p))
    ctx.close()

    br.close()

print('\nConsole/erros de rede (fora o Google Fonts):')
for c in CONSOLE: print('  ', c)
check('console sem erros além do Google Fonts', not CONSOLE, len(CONSOLE))
fails = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(fails)}/{len(RESULTS)} OK')
sys.exit(1 if fails else 0)
