"""Playtest das campanhas C1 (e-sports), C2 (aula magna) e C3 (feira de negócios).

Uso: na raiz do projeto, python3 -m http.server 8891 e depois
     QA_PORT=8891 python3 tests/e2e/qa_campaign_c1_c3.py

Verifica cards jogáveis na tela de fases, briefing (título, roteiro, verba),
venue inicial, referência no ar com 3 estrelas e uma dificuldade Profissional.
Screenshots em <raiz>/qa-out-c1c3/. Sai com 1 se houver FALHA.
"""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8891')
BASE = f'http://localhost:{PORT}/'
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')).replace('\\', '/')
JS_ROOT = 'file:///' + ROOT  # ESM no Windows exige file:// para caminhos absolutos
OUT = os.path.abspath(os.path.join(ROOT, 'qa-out-c1c3'))
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []
CAREER = 'onair-carreira-v1'
XP_L7 = 1500  # XP_PER_LEVEL = 250
VIEWPORTS = [(1440, 900), (390, 844)]


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)


def node_js(code):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT))


META = node_js("import {CAMPAIGN_C1_C3} from '" + JS_ROOT + "/src/data/campaign-c1-c3.js';"
               "import {CATALOG} from '" + JS_ROOT + "/src/data/equipment.js';"
               "import {bill} from '" + JS_ROOT + "/src/engine/graph.js';"
               "import {REFERENCES_C1_C3} from '" + JS_ROOT + "/src/data/solutions-c1-c3.js';"
               "console.log(JSON.stringify(CAMPAIGN_C1_C3.map(b=>({id:b.id,title:b.title.pt,"
               "minLevel:b.minLevel,budget:b.budget,venue:b.venue,"
               "cost: bill(CATALOG,REFERENCES_C1_C3[b.id]()).total}))))")
PHASES = {m['id']: m for m in META}
IDS = list(PHASES)


def ref(fn):
    return node_js("import {" + fn + "} from '" + JS_ROOT + "/src/data/solutions-c1-c3.js';"
                   "const r=" + fn + "();"
                   "r.devices.forEach((d,i)=>{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*340});"
                   "r.seq=r.devices.length;r.mistakes=0;r.mistakeLog=[];"
                   "console.log(JSON.stringify(r))")


REFS = {pid: ref('reference' + pid.split('-')[0].upper()) for pid in IDS}


def bench(st, diff=None):
    o = {'state': st, 'seen': True}
    if diff:
        o['difficulty'] = diff
    return json.dumps(o)


def career(xp):
    return json.dumps({'version': 1, 'xp': xp, 'money': 0, 'phases': {}, 'cards': 0})


def new_page(browser, w, h, ls=None, wait='.top'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    if ls is not None:
        ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                            + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text
         and 'fonts.g' not in (m.location or {}).get('url', '') and CONSOLE.append((tag, m.type, m.text)))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE)
    p.wait_for_selector(wait)
    p.wait_for_timeout(300)
    return ctx, p


def overflow(p, sel):
    return p.evaluate("""s=>{const vw=innerWidth,out=[];document.querySelectorAll(s+' *').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.right>vw+1||r.left<-1))out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))});return out.slice(0,8)}""", sel)


def reqs_all(p):
    return p.eval_on_selector_all('#reqs li', 'els=>els.map(e=>[e.classList.contains("ok"),e.children[1].textContent])')


def test_tx(p, shot=None):
    p.locator('#bTest').click()
    p.wait_for_selector('#result.show', timeout=6000)
    p.wait_for_timeout(300)
    if shot:
        p.screenshot(path=OUT + shot)
    return p.locator('#resBody').inner_text().replace('\xa0', ' ')


def nstars(p):
    return p.get_attribute('#resBody .stars', 'aria-label') if p.locator('#resBody .stars').count() else None


with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- 1. cards jogáveis na tela de fases ----------
    for w, h in VIEWPORTS:
        tag = f'{w} fases'
        ctx, p = new_page(br, w, h, ls={CAREER: career(XP_L7)})
        cards = p.locator('#fasesBody .fcard')
        n = cards.count()
        check(f'[{tag}] campanha jogável', n >= 10, n)
        txt = [cards.nth(i).inner_text().replace('\n', ' | ') for i in range(n)]
        for i, pid in enumerate(IDS, start=7):
            playable = p.locator(f'[data-play="{pid}"]').count() == 1
            check(f'[{tag}] C{i - 6} ({pid}) com botão Jogar', playable, txt[i] if n > i else '')
        check(f'[{tag}] F8 permanece anunciada e não jogável',
              p.locator('[data-play="f8-camara"]').count() == 0 and 'Câmara' in txt[10], txt[10] if n > 10 else '')
        check(f'[{tag}] tela de fases sem estouro horizontal', not overflow(p, '#fases'), overflow(p, '#fases'))
        p.screenshot(path=OUT + f'01-fases-{w}.png')
        ctx.close()

    # ---------- 2. briefing, venue e referência de cada campanha ----------
    for pid, m in PHASES.items():
        n = IDS.index(pid) + 8
        tag = f'1440 {pid}'
        ctx, p = new_page(br, 1440, 900, ls={CAREER: career(XP_L7)})
        p.locator(f'[data-play="{pid}"]').click()
        p.wait_for_selector('#brief.show')
        p.wait_for_timeout(200)
        btxt = p.locator('#briefBody').inner_text()
        check(f'[{tag}] briefing abre com o título', m['title'] in btxt, btxt[:100])
        check(f'[{tag}] briefing tem roteiro e notas', len(btxt) > 500, len(btxt))
        check(f'[{tag}] briefing sem estouro horizontal', not overflow(p, '#brief'), overflow(p, '#brief'))
        p.screenshot(path=OUT + f'10-{pid}-briefing.png')
        p.locator('#bStart').click()
        p.wait_for_timeout(300)
        uids = p.eval_on_selector_all('.dev', 'e=>e.map(x=>x.dataset.uid)')
        types = sorted(u.split('#')[0] for u in uids)
        check(f'[{tag}] bancada inicial só com a venue', types == sorted(m['venue']), uids)
        check(f'[{tag}] cabeçalho com número da fase', str(pg.locator('#phaseNo').inner_text()).startswith('F'), pg.locator('#phaseNo').inner_text())

        p.evaluate("([k,v])=>localStorage.setItem(k,v)", [f'onair-bancada-{pid}', bench(REFS[pid])])
        p.reload()
        p.wait_for_selector('.dev')
        p.wait_for_timeout(300)
        if p.locator('#fases.show').count() or p.locator('#brief.show').count():
            p.keyboard.press('Escape')
            p.wait_for_timeout(150)
        rq = reqs_all(p)
        check(f'[{tag}] checklist toda verde com a referência', rq and all(o for o, _ in rq), [l for o, l in rq if not o])
        wires = p.locator('#wires path').count()
        check(f'[{tag}] cabos desenhados', wires == len(REFS[pid]['cables']), f'{wires}/{len(REFS[pid]["cables"])}')
        p.screenshot(path=OUT + f'11-{pid}-referencia.png')
        r = test_tx(p, f'12-{pid}-resultado.png')
        profit = m['budget'] - m['cost']
        check(f'[{tag}] No ar! + 3 estrelas', 'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
        check(f'[{tag}] lucro da referência', f'Sobrou $ {profit}' in r, [l for l in r.split('\n') if 'Sobrou' in l])
        ctx.close()

    # ---------- 3. C3 em Profissional: verba menor, referência continua no ar ----------
    pid = 'c3-feira-negocios'
    tag = '1440 C3 Pro'
    ctx, p = new_page(br, 1440, 900, ls={CAREER: career(XP_L7)})
    p.locator(f'[data-play="{pid}"]').click()
    p.wait_for_selector('#brief.show')
    p.locator('#diffSel input[value="profissional"]').check()
    p.wait_for_timeout(150)
    verba = p.locator('#briefVerba').inner_text().replace('\xa0', ' ')
    check(f'[{tag}] verba 3% menor (4460)', '4.460' in verba, verba)
    p.screenshot(path=OUT + '20-c3-briefing-pro.png')
    p.locator('#bStart').click()
    p.wait_for_timeout(200)
    check(f'[{tag}] save guarda difficulty=profissional',
          (json.loads(p.evaluate("k=>localStorage.getItem(k)", f'onair-bancada-{pid}')) or {}).get('difficulty') == 'profissional')
    p.evaluate("([k,v])=>localStorage.setItem(k,v)", [f'onair-bancada-{pid}', bench(REFS[pid], 'profissional')])
    p.reload()
    p.wait_for_selector('.dev')
    p.wait_for_timeout(300)
    if p.locator('#brief.show').count() or p.locator('#fases.show').count():
        p.keyboard.press('Escape')
        p.wait_for_timeout(150)
    r = test_tx(p, '21-c3-pro-resultado.png')
    check(f'[{tag}] referência em Profissional: No ar! 3 estrelas',
          'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
    ctx.close()

    # ---------- 4. briefing no celular ----------
    pid = IDS[0]
    ctx, p = new_page(br, 390, 844, ls={CAREER: career(XP_L7)})
    p.locator(f'[data-play="{pid}"]').click()
    p.wait_for_selector('#brief.show')
    p.wait_for_timeout(200)
    check('[390 C1] briefing sem estouro horizontal', not overflow(p, '#brief'), overflow(p, '#brief'))
    p.screenshot(path=OUT + '30-c1-briefing-390.png')
    ctx.close()

check('console/page sem erros', not CONSOLE, CONSOLE[:8])
fails = [n for ok, n, _ in RESULTS if not ok]
print(f'\nQA C1–C3: {len(RESULTS) - len(fails)}/{len(RESULTS)} verificações OK')
sys.exit(1 if fails else 0)
