"""Playtest "câmeras operadas" (cinegrafista ou PTZ com controle), contrato docs/contratos/cameras-operadas.md.
Uso: python3 -m http.server 8812 (na raiz) e depois QA_PORT=8812 python3 tests/e2e/qa_cameras_operadas.py
Screenshots em /tmp/qa-cam/. Imprime um log de verificações (OK/FALHA) e sai com 1 se algo falhar.

Cenários (desktop 1440x900 e celular 390x844), montados pela interface a partir da referência:
  A. F1 sem ninguém operando (PTZ trocada por câmera comum, sem controle): requisito "Câmera móvel" falha,
     carta pede cinegrafista/PTZ com controle e acende o cinegrafista no catálogo (pt, en, es).
  A0. F1 com a PTZ mas sem o controle: carta pede um controle de PTZ.
  B. F1 com 3 câmeras comuns + 1 cinegrafista: No ar e 3 estrelas.
  C. F1 com 3 PTZ + controle ligado por cabos de rede: passa (estrelas conforme o custo).
  D. F1 com uma PTZ sem o cabo do controle: carta aponta essa PTZ e a entrada de controle (pt, en, es).
  E. F6 trocando os cinegrafistas por PTZ + controle: falha com "o cliente não quer PTZ" (pt, en, es).
Expectativas numéricas (verba, custo, estrelas) vêm dos dados via node (qa_data.py e o motor)."""
import json, os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qa_data import PHASES, PRICES, money

PORT = os.environ.get('QA_PORT', '8812')
BASE = f'http://localhost:{PORT}/'
OUT = '/tmp/qa-cam/'
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
JS_ROOT = Path(ROOT).as_uri()  # file:///... : ESM não aceita 'D:\...' no Windows (e vale no Linux)
RESULTS, CONSOLE = [], []
CAREER, LANG_KEY = 'onair-carreira-v1', 'onair-idioma-v1'
F1, F6 = 'f1-forum', 'f6-futsal'

# Textos esperados (strings.js eng.operated*, label L.moving e do requisito 'crew' da F6).
TXT = {
    'pt': {'label': 'Câmera móvel com alguém operando', 'none': 'falta alguém operando as câmeras',
           'ctrl': 'as câmeras PTZ precisam de um controle de PTZ', 'ptz': 'esta câmera PTZ não recebe o cabo de rede do controle',
           'noptz': 'o cliente não quer PTZ', 'f6label': '2 cinegrafistas nas câmeras que seguem a bola'},
    'en': {'label': 'Moving camera with someone operating it', 'none': 'nobody is operating the cameras',
           'ctrl': 'the PTZ cameras need a PTZ controller', 'ptz': 'this PTZ camera does not get the network cable from the PTZ controller',
           'noptz': 'the client does not want PTZ', 'f6label': '2 camera operators on the cameras that follow the ball'},
    'es': {'label': 'Cámara móvil con alguien operándola', 'none': 'falta alguien que opere las cámaras',
           'ctrl': 'las cámaras PTZ necesitan un control de PTZ', 'ptz': 'esta cámara PTZ no recibe el cable de red del control de PTZ',
           'noptz': 'el cliente no quiere PTZ', 'f6label': '2 camarógrafos en las cámaras que siguen la pelota'},
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


def node(js):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js]))


def ref(fn):
    return node(f"import {{{fn}}} from '{JS_ROOT}/src/data/solutions.js';"
                f"const r={fn}();r.devices.forEach((d,i)=>{{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*340}});"
                "r.seq=r.devices.length;r.mistakes=0;r.mistakeLog=[];console.log(JSON.stringify(r))")


def score(pid, state, mistakes=0):
    """Nota do motor (stars + bill) para a bancada salva, na dificuldade Normal."""
    return node(f"""import {{ BRIEFINGS }} from '{JS_ROOT}/src/data/briefings.js';
import {{ REFERENCES }} from '{JS_ROOT}/src/data/solutions.js';
import {{ CATALOG }} from '{JS_ROOT}/src/data/equipment.js';
import {{ bill, stars, evaluate }} from '{JS_ROOT}/src/engine/graph.js';
const b = BRIEFINGS.find(x => x.id === {json.dumps(pid)}), s = {json.dumps(state)};
const st = stars(CATALOG, s, b, {{ refCost: bill(CATALOG, REFERENCES[b.id]()).total, mistakes: {mistakes} }});
const fails = evaluate(CATALOG, s, b).reqs.filter(r => !r.ok).map(r => r.id);
console.log(JSON.stringify({{ ...st, fails }}));""")


REF1, REF6 = ref('referenceF1'), ref('referenceF6')


def uids(st, typ):
    return [d['uid'] for d in st['devices'] if d['type'] == typ]


def bench(st):
    return json.dumps({'state': st, 'seen': True})


def career(xp=0, cards=3):
    return json.dumps({'version': 1, 'xp': xp, 'money': 0, 'phases': {}, 'cards': cards})


def new_page(browser, w, h, ls, wait='.dev'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                        + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text + str(m.location.get('url', '')) and CONSOLE.append((tag, m.type, m.text)))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE); p.wait_for_selector(wait); p.wait_for_timeout(300)
    return ctx, p


def ls_get(p, k):
    v = p.evaluate("k=>localStorage.getItem(k)", k)
    return json.loads(v) if v else None


def saved(p, pid):
    return ls_get(p, f'onair-bancada-{pid}')['state']


def cat_item(p, typ):
    """Catálogo por departamentos recolhíveis (chips no celular) e aba Equipe: deixa o item visível."""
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


def add(p, typ):
    before = set(p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)'))
    cat_item(p, typ).click(); p.wait_for_timeout(80)
    after = p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)')
    return [u for u in after if u not in before][0]


def remove(p, uid):
    x = p.locator(f'.dev[data-uid="{uid}"] .x')
    x.scroll_into_view_if_needed()
    try:
        x.click(timeout=1500)
    except Exception:
        x.dispatch_event('click')  # painel lateral por cima do botão: o clique delegado da bancada é o mesmo
    p.wait_for_timeout(120)


def dot(p, uid, port):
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
    """Arrasta de a até b quando as duas portas estão visíveis; senão usa toque-toque (as duas valem na UI)."""
    dot(p, *b); x1, y1 = dot(p, *a)
    pb = p.evaluate(UNCOVERED, f'.port[data-uid="{b[0]}"][data-port="{b[1]}"] i')
    if pb:
        x2, y2 = pb
        p.mouse.move(x1, y1); p.mouse.down(); p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
        p.mouse.move(x2, y2, steps=8); p.mouse.up()
    else:
        p.mouse.click(x1, y1); p.wait_for_timeout(60); x2, y2 = dot(p, *b); p.mouse.click(x2, y2)
    p.wait_for_timeout(150)


def free_out(p, pid, uid, prefix):
    """Primeira saída livre (pelo save) do equipamento com id começando por prefix."""
    st = saved(p, pid)
    used = {c['from']['port'] for c in st['cables'] if c['from']['uid'] == uid}
    ports = p.eval_on_selector_all(f'.port[data-uid="{uid}"]', 'els=>els.map(e=>e.dataset.port)')
    return next(x for x in ports if x.startswith(prefix) and x not in used)


def power(p, pid, uid):
    """Liga o equipamento numa saída AC livre de qualquer régua/tomada da bancada."""
    st = saved(p, pid)
    used = {(c['from']['uid'], c['from']['port']) for c in st['cables']}
    for src in [d['uid'] for d in st['devices'] if d['type'] in ('regua', 'local-tomada', 'local-tomada-remota')]:
        ports = p.eval_on_selector_all(f'.port[data-uid="{src}"]', 'els=>els.map(e=>e.dataset.port)')
        for x in ports:
            if x.startswith('out-ac') and (src, x) not in used:
                drag(p, (src, x), (uid, 'in-ac-1')); return
    raise AssertionError('sem tomada livre')


def cable_count(p, pid):
    return len(saved(p, pid)['cables'])


def click_cable(p, cid):
    """Remove um cabo clicando nele (a UI apaga ao clicar no traço)."""
    path = p.locator(f'#wires path[data-cable="{cid}"]')
    path.dispatch_event('click'); p.wait_for_timeout(150)


def reqs_all(p):
    return p.eval_on_selector_all('#reqs li', 'els=>els.map(e=>[e.classList.contains("ok"),e.children[1].textContent,e.children[2].textContent])')


def req_row(p, label):
    return next((r for r in reqs_all(p) if r[1] == label), None)


def toast(p):
    return p.locator('#tMsg').inner_text()


def test_tx(p, shot=None):
    p.locator('#bTest').scroll_into_view_if_needed(); p.locator('#bTest').click()
    p.wait_for_selector('#result.show', timeout=6000); p.wait_for_timeout(350)
    if shot: p.screenshot(path=OUT + shot)
    return p.locator('#resBody').inner_text().replace('\xa0', ' ')


def close_result(p):
    p.locator('#rClose').click(); p.wait_for_timeout(150)


def nstars(p):
    return p.get_attribute('#resBody .stars', 'aria-label') if p.locator('#resBody .stars').count() else None


def refill_cards(p):
    """Devolve as cartas para 3 (MAX_CARDS) e recarrega: cada cenário gasta uma carta por idioma."""
    p.evaluate("""k=>{const c=JSON.parse(localStorage.getItem(k)||'{}');c.cards=3;localStorage.setItem(k,JSON.stringify(c))}""", CAREER)
    p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(250)


def use_card(p):
    if p.get_attribute('#bCard', 'aria-disabled') == 'true': refill_cards(p)
    p.locator('#bCard').scroll_into_view_if_needed(); p.locator('#bCard').click(); p.wait_for_timeout(600)
    return {'toast': toast(p),
            'dev': p.eval_on_selector_all('.dev.hint', 'els=>els.map(e=>e.dataset.uid)'),
            'port': p.eval_on_selector_all('.port.hint', 'els=>els.map(e=>e.dataset.uid+":"+e.dataset.port)'),
            'cat': p.eval_on_selector_all('#cat .hint[data-add]', 'els=>els.map(e=>e.dataset.add)'),
            'req': p.eval_on_selector_all('#reqs li.hint', 'els=>els.map(e=>e.children[1].textContent)')}


def set_lang(p, code):
    """Troca o idioma pelo seletor do cabeçalho (o mesmo que o jogador usa)."""
    sel = p.locator('#lang')
    if sel.is_visible():
        sel.select_option(code)
    else:  # celular: o seletor pode estar recolhido; o efeito é o mesmo
        p.evaluate("([k,c])=>{localStorage.setItem(k,c)}", [LANG_KEY, code]); p.reload(); p.wait_for_selector('.dev')
    p.wait_for_timeout(250)


def card_in_langs(p, tag, scen, key, expect_dev=None, expect_cat=None, label_key='label', shot=None, avoid_cat=None):
    """Usa uma carta em pt, en e es e confere o texto do aviso e o que acende."""
    for code in ('pt', 'en', 'es'):
        set_lang(p, code)
        if p.locator('.hint').count(): p.wait_for_timeout(4500)  # espera o pulso anterior sumir
        c = use_card(p)
        exp = TXT[code]
        ok_txt = exp[key] in c['toast'] and exp[label_key] in c['toast']
        check(f'[{tag}] {scen} ({code}): carta "{exp[key]}"', ok_txt, c['toast'])
        if expect_dev is not None:
            check(f'[{tag}] {scen} ({code}): carta pulsa {expect_dev}', c['dev'] == [expect_dev], c['dev'])
        if expect_cat is not None:
            check(f'[{tag}] {scen} ({code}): catálogo acende {expect_cat}', expect_cat in c['cat'], c['cat'])
        if avoid_cat is not None:
            check(f'[{tag}] {scen} ({code}): catálogo não acende {avoid_cat}', avoid_cat not in c['cat'], c['cat'])
        if code == 'pt':
            print(f'   [{tag}] {scen} carta pt -> dev {c["dev"]} porta {c["port"]} catálogo {c["cat"]} requisito {c["req"]}')
        if shot: p.screenshot(path=OUT + f'{shot}-{code}.png')
    set_lang(p, 'pt')


with sync_playwright() as pw:
    br = pw.chromium.launch()
    P1 = PHASES[F1]
    PTZ1 = uids(REF1, 'cam-ptz')[0]
    CTRL1 = uids(REF1, 'controlador-ptz')[0]
    CAP1 = uids(REF1, 'cap-sdi')[0]
    CAMS1 = uids(REF1, 'cam-fixa')
    print(f"F1: verba {money(P1['budget'])}, referência {money(P1['refCost'])}, 3ª estrela até "
          f"{money(int(P1['refCost'] * P1['efficiency']))} (× {P1['efficiency']}), {P1['nreq']} requisitos")

    for w, h in [(1440, 900), (390, 844)]:
        tag = f'{w}'
        # ---------- A0. F1: a PTZ sem o controle -> pede controle ----------
        ctx, p = new_page(br, w, h, {f'onair-bancada-{F1}': bench(REF1), 'onair-fase-atual': F1, CAREER: career(cards=3)})
        row = req_row(p, TXT['pt']['label'])
        check(f'[{tag}] F1 referência: requisito "{TXT["pt"]["label"]}" verde', row and row[0], row)
        remove(p, CTRL1)
        row = req_row(p, TXT['pt']['label'])
        check(f'[{tag}] A0. sem controle de PTZ: requisito falha 0/1', row and not row[0] and row[2] == '0/1', row)
        c = use_card(p)
        check(f'[{tag}] A0. carta pede um controle de PTZ', TXT['pt']['ctrl'] in c['toast'], c['toast'])
        check(f'[{tag}] A0. catálogo acende o controle de PTZ', 'controlador-ptz' in c['cat'], c['cat'])
        p.screenshot(path=OUT + f'A0-f1-ptz-sem-controle-{w}.png')
        p.wait_for_timeout(4500)

        # ---------- A. F1 sem ninguém operando: PTZ vira câmera comum ----------
        remove(p, PTZ1)
        cam = add(p, 'cam-fixa'); power(p, F1, cam)
        drag(p, (cam, 'out-sdi-1'), (CAP1, 'in-sdi-3'))
        row = req_row(p, TXT['pt']['label'])
        fails = [r[1] for r in reqs_all(p) if not r[0]]
        check(f'[{tag}] A. 3 câmeras comuns sem cinegrafista: só "Câmera móvel" falha', fails == [TXT['pt']['label']], fails)
        r = test_tx(p, f'A-f1-sem-operador-resultado-{w}.png')
        check(f'[{tag}] A. resultado "Ainda não dá" com o requisito e a dica', 'Ainda não dá' in r and TXT['pt']['label'] in r and 'púlpito' in r,
              r.replace('\n', ' | ')[:400])
        print(f'   [{tag}] A. resultado:', r.replace('\n', ' | ')[:700])
        close_result(p)
        card_in_langs(p, tag, 'A. sem ninguém operando', 'none', expect_cat='cinegrafista', shot=f'A-f1-carta-sem-operador-{w}')

        # ---------- B. + 1 cinegrafista -> 3 estrelas ----------
        p.wait_for_timeout(4500)
        add(p, 'cinegrafista')
        row = req_row(p, TXT['pt']['label'])
        check(f'[{tag}] B. com cinegrafista: requisito verde 1/1', row and row[0], row)
        st = saved(p, F1); sc = score(F1, st, st.get('mistakes', 0))
        r = test_tx(p, f'B-f1-cinegrafista-resultado-{w}.png')
        print(f'   [{tag}] B. custo {money(sc["cost"])} (motor: {sc["stars"]} estrelas, lucro {money(sc["profit"])})')
        check(f'[{tag}] B. 3 câmeras comuns + cinegrafista: No ar + 3 estrelas', 'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
        check(f'[{tag}] B. lucro {money(sc["profit"])}', f'Sobrou {money(sc["profit"])}' in r, [l for l in r.split('\n') if 'Sobrou' in l])
        close_result(p)
        ctx.close()

        # ---------- C. 3 PTZ + controle ligado por cabos de rede ----------
        ctx, p = new_page(br, w, h, {f'onair-bancada-{F1}': bench(REF1), 'onair-fase-atual': F1, CAREER: career(cards=3)})
        st = saved(p, F1)
        new_ptz = []
        for cu in CAMS1:
            sdi_in = next(c['to']['port'] for c in st['cables'] if c['from']['uid'] == cu and c['type'] == 'sdi')
            remove(p, cu)
            z = add(p, 'cam-ptz'); power(p, F1, z)
            drag(p, (z, 'out-sdi-1'), (CAP1, sdi_in))
            new_ptz.append(z)
        for z in new_ptz:
            drag(p, (CTRL1, free_out(p, F1, CTRL1, 'out-rj45-ctrl')), (z, 'in-rj45-ctrl'))
        st = saved(p, F1)
        ctrl_links = [c for c in st['cables'] if c['from']['uid'] == CTRL1 and c['type'] == 'rj45']
        check(f'[{tag}] C. controle ligado nas 3 PTZ por cabo de rede', len(ctrl_links) == 3, len(ctrl_links))
        fails = [r[1] for r in reqs_all(p) if not r[0]]
        check(f'[{tag}] C. 3 PTZ + controle: checklist toda verde', not fails, fails)
        sc = score(F1, st, st.get('mistakes', 0))
        r = test_tx(p, f'C-f1-3ptz-resultado-{w}.png')
        exp = f'{sc["stars"]} de 3 estrelas'
        print(f'   [{tag}] C. custo {money(sc["cost"])} (referência {money(P1["refCost"])}, motor: {sc["stars"]} estrelas)')
        check(f'[{tag}] C. 3 PTZ + controle: No ar ({exp}, conforme o custo)', 'No ar!' in r and nstars(p) == exp, nstars(p))
        close_result(p)
        p.screenshot(path=OUT + f'C-f1-3ptz-bancada-{w}.png')

        # ---------- D. uma PTZ sem o cabo do controle -> carta aponta a PTZ ----------
        loose = new_ptz[1]
        cid = next(c['id'] for c in saved(p, F1)['cables'] if c['to']['uid'] == loose and c['to']['port'] == 'in-rj45-ctrl')
        click_cable(p, cid)
        row = req_row(p, TXT['pt']['label'])
        check(f'[{tag}] D. PTZ sem cabo do controle: ainda passa (moving 1, outras 2 controladas)', row and row[0], row)
        print(f'   [{tag}] D. observação: com moving=1 basta 1 PTZ controlada; para a carta apontar a PTZ, todas ficam sem cabo')
        for z in new_ptz + [PTZ1]:
            cs = [c['id'] for c in saved(p, F1)['cables'] if c['to']['uid'] == z and c['to']['port'] == 'in-rj45-ctrl']
            for x in cs: click_cable(p, x)
        row = req_row(p, TXT['pt']['label'])
        check(f'[{tag}] D. nenhuma PTZ com cabo do controle: requisito falha', row and not row[0], row)
        first_ptz = next(d['uid'] for d in saved(p, F1)['devices'] if d['type'] == 'cam-ptz')
        card_in_langs(p, tag, 'D. PTZ sem cabo do controle', 'ptz', expect_dev=first_ptz, shot=f'D-f1-carta-ptz-sem-cabo-{w}')
        ctx.close()

        # ---------- E. F6: cinegrafistas trocados por PTZ + controle -> "cliente não quer PTZ" ----------
        st6 = json.loads(json.dumps(REF6))
        ctx, p = new_page(br, w, h, {f'onair-bancada-{F6}': bench(st6), 'onair-fase-atual': F6, CAREER: career(xp=1500, cards=3)})
        row = req_row(p, TXT['pt']['f6label'])
        check(f'[{tag}] E. F6 referência: requisito dos cinegrafistas verde', row and row[0], row)
        for u in uids(REF6, 'cinegrafista'): remove(p, u)
        cap6 = uids(REF6, 'cap-sdi')[0]
        geral, acomp = uids(REF6, 'cam-fixa')[:2]
        ctrl = add(p, 'controlador-ptz'); power(p, F6, ctrl)
        for cu in (geral, acomp):
            cur = saved(p, F6)
            sdi_in = next(c['to']['port'] for c in cur['cables'] if c['from']['uid'] == cu and c['type'] == 'sdi')
            ac_src = next((c['from']['uid'], c['from']['port']) for c in cur['cables'] if c['to']['uid'] == cu and c['type'] == 'ac')
            remove(p, cu)
            z = add(p, 'cam-ptz')
            drag(p, ac_src, (z, 'in-ac-1'))
            drag(p, (z, 'out-sdi-1'), (cap6, sdi_in))
            drag(p, (ctrl, free_out(p, F6, ctrl, 'out-rj45-ctrl')), (z, 'in-rj45-ctrl'))
        fails = [r[1] for r in reqs_all(p) if not r[0]]
        row = req_row(p, TXT['pt']['f6label'])
        print(f'   [{tag}] E. requisitos falhando:', fails, 'linha:', row)
        check(f'[{tag}] E. PTZ com controle no futsal: requisito dos cinegrafistas falha 0/2', row and not row[0] and row[2] == '0/2', row)
        r = test_tx(p, f'E-f6-ptz-resultado-{w}.png')
        check(f'[{tag}] E. resultado "Ainda não dá" com a dica que lembra o que a liga disse sobre PTZ',
              'Ainda não dá' in r and TXT['pt']['f6label'] in r and 'PTZ' in r, r.replace('\n', ' | ')[:500])
        close_result(p)
        card_in_langs(p, tag, 'E. F6 com PTZ', 'noptz', expect_cat='cinegrafista', label_key='f6label', shot=f'E-f6-carta-noptz-{w}', avoid_cat='operador-ptz')
        ctx.close()

        # ---------- F. "Operador de PTZ" sem nenhuma PTZ não pode contar como câmera operada ----------
        ctx, p = new_page(br, w, h, {f'onair-bancada-{F6}': bench(json.loads(json.dumps(REF6))), 'onair-fase-atual': F6, CAREER: career(xp=1500, cards=3)})
        for u in uids(REF6, 'cinegrafista'): remove(p, u)
        add(p, 'operador-ptz'); add(p, 'operador-ptz')
        row = req_row(p, TXT['pt']['f6label'])
        check(f'[{tag}] F. F6 (liga não quer PTZ): 2 "Operador de PTZ" e nenhuma PTZ não cumprem "{TXT["pt"]["f6label"]}"', row and not row[0], row)
        p.screenshot(path=OUT + f'F-f6-operador-ptz-sem-ptz-{w}.png')
        ctx.close()
        ctx, p = new_page(br, w, h, {f'onair-bancada-{F1}': bench(REF1), 'onair-fase-atual': F1, CAREER: career(cards=3)})
        remove(p, CTRL1); remove(p, PTZ1)
        cam = add(p, 'cam-fixa'); power(p, F1, cam); drag(p, (cam, 'out-sdi-1'), (CAP1, 'in-sdi-3'))
        add(p, 'operador-ptz')
        row = req_row(p, TXT['pt']['label'])
        check(f'[{tag}] F. F1: 3 câmeras comuns + "Operador de PTZ" (sem PTZ) não cumprem "{TXT["pt"]["label"]}"', row and not row[0], row)
        ctx.close()

    br.close()

print('\nConsole/erros de rede (fora o Google Fonts):')
for c in CONSOLE: print('  ', c)
check('console sem erros além do Google Fonts', not CONSOLE, len(CONSOLE))
fails = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(fails)}/{len(RESULTS)} OK')
sys.exit(1 if fails else 0)
