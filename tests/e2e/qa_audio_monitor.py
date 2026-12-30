"""Playtest da monitoracao de audio (fones) nas Fases 2 e 5, com Playwright/Chromium.

Uso: python -m http.server 8797 (na raiz) e depois QA_PORT=8797 python tests/e2e/qa_audio_monitor.py
Os fones sao ligados de verdade pela interface, arrastando das portas Phones da bancada.
Screenshots em %TEMP%/qa-audio-monitor/. Sai com 1 se algo falhar.
"""
import json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright

PORT = os.environ.get('QA_PORT', '8797')
BASE = f'http://localhost:{PORT}/'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'qa-audio-monitor') + os.sep
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')).replace('\\', '/')
ROOT_URL = 'file:///' + ROOT
RESULTS, CONSOLE = [], []
CAREER = 'onair-carreira-v1'
XP_L7 = 1500

def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''), flush=True)

def ref(fn):
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
        f"import {{{fn}}} from '{ROOT_URL}/src/data/solutions.js';"
        f"const r={fn}();r.devices.forEach((d,i)=>{{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*340}});"
        "r.seq=r.devices.length;r.mistakes=0;r.mistakeLog=[];console.log(JSON.stringify(r))"], text=True))

def without(devs, cables, uid):
    return ([d for d in devs if d['uid'] != uid],
            [c for c in cables if uid not in (c['from']['uid'], c['to']['uid'])])

def drop_amp(s):
    amp = next(d for d in s['devices'] if d['type'] == 'amp-fone')
    s['devices'], s['cables'] = without(s['devices'], s['cables'], amp['uid'])
    s['cables'] = [c for c in s['cables'] if c['type'] != 'fone']
    return s

def f5_alt():
    s = drop_amp(ref('referenceF5'))
    return s

def f2_iface():
    s = drop_amp(ref('referenceF2'))
    s['devices'].append({'uid': 'interface#30', 'type': 'interface'})
    s['devices'].append({'uid': 'mic-fio#31', 'type': 'mic-fio'})
    # A tomada da regua que alimentava o amplificador agora alimenta a interface.
    s['cables'].append({'id': 'iface-ac', 'from': {'uid': 'regua#4', 'port': 'out-ac-2'},
                        'to': {'uid': 'interface#30', 'port': 'in-ac-1'}, 'type': 'ac'})
    s['cables'].append({'id': 'iface-usb', 'from': {'uid': 'interface#30', 'port': 'out-usb-1'},
                        'to': {'uid': 'notebook#10', 'port': 'in-usb-2'}, 'type': 'usb'})
    return s

def layout(s):
    for i, d in enumerate(s['devices']):
        d['x'] = 20 + (i % 8) * 250
        d['y'] = 20 + (i // 8) * 340
    return s

REFS = {'f5': layout(ref('referenceF5')), 'f5-alt': layout(f5_alt()), 'f2-iface': layout(f2_iface())}

def bench(st):
    return json.dumps({'state': st, 'seen': True})

def career(xp):
    return json.dumps({'version': 1, 'xp': xp, 'money': 0, 'phases': {}, 'cards': 0})

def new_page(browser, w, h, ls, wait='.dev'):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    ctx.add_init_script("if(!sessionStorage.getItem('qa')){sessionStorage.setItem('qa','1');localStorage.clear();"
                        + ''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text
         and 'fonts.g' not in (m.location or {}).get('url', '') and CONSOLE.append((tag, m.type, m.text, (m.location or {}).get('url', ''))))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE); p.wait_for_selector(wait); p.wait_for_timeout(300)
    if p.locator('#fases.show').count() or p.locator('#brief.show').count():
        p.keyboard.press('Escape'); p.wait_for_timeout(150)
    return ctx, p

def ls_get(p, k):
    v = p.evaluate("k=>localStorage.getItem(k)", k)
    return json.loads(v) if v else None

def state(p, pid):
    b = ls_get(p, f'onair-bancada-{pid}')
    return b['state'] if b else None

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
    dot(p, *b); x1, y1 = dot(p, *a)
    pb = p.evaluate(UNCOVERED, f'.port[data-uid="{b[0]}"][data-port="{b[1]}"] i')
    if pb:
        x2, y2 = pb
        p.mouse.move(x1, y1); p.mouse.down(); p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
        p.mouse.move(x2, y2, steps=8); p.mouse.up()
    else:
        p.mouse.click(x1, y1); p.wait_for_timeout(60); x2, y2 = dot(p, *b); p.mouse.click(x2, y2)
    p.wait_for_timeout(200)

def toast(p):
    return p.locator('#tMsg').inner_text()

def remove_cable(p, cid):
    # Clique de verdade num trecho exposto do cabo, como o jogador faria: cabos se cruzam,
    # entao escolhe um ponto do traco onde o proprio cabo e o elemento visivel no topo.
    pt = p.evaluate("""cid=>{const e=document.querySelector(`path[data-cable='${cid}']`);if(!e)return null;
      e.scrollIntoView({block:'center',inline:'center'});
      const L=e.getTotalLength(),m=e.getScreenCTM();
      for(let f=0.05;f<=0.95;f+=0.05){const q=e.getPointAtLength(L*f);
        const x=q.x*m.a+q.y*m.c+m.e,y=q.x*m.b+q.y*m.d+m.f;const hit=document.elementFromPoint(x,y);
        if(hit&&(hit===e||e.contains(hit)))return [x,y];}
      return null}""", cid)
    if not pt: return False
    p.mouse.click(pt[0], pt[1]); p.wait_for_timeout(250)
    return True

def open_phase(p, pid):
    if p.locator('#fases.show').count() == 0:
        p.keyboard.press('Escape'); p.wait_for_timeout(150)
        p.click('#bFases'); p.wait_for_timeout(250)
    p.click(f'[data-play="{pid}"]'); p.wait_for_timeout(400)
    if p.locator('#brief.show').count():
        p.click('#bStart'); p.wait_for_timeout(300)

def add(p, eq):
    # Clica no item do catalogo como o jogador: abre o departamento (ou o chip, no celular) e clica.
    it = p.locator(f'[data-add="{eq}"]')
    if it.evaluate("e=>{const r=e.getBoundingClientRect();return !r.width || !r.height}"):
        dept = it.evaluate("e=>e.closest('.dgrp')?.dataset.dept || e.closest('details')?.dataset.dept || null")
        chip = p.locator(f'[data-chip="{dept}"]')
        if dept and chip.count():
            chip.first.scroll_into_view_if_needed(); chip.first.click(); p.wait_for_timeout(350)
    dept = it.evaluate("e=>e.closest('details')?.dataset.dept || null")
    if dept:
        det = p.locator(f'details[data-dept="{dept}"]')
        if not det.evaluate('d=>d.open'):
            sm = det.locator('summary'); sm.scroll_into_view_if_needed(); sm.click(); p.wait_for_timeout(250)
    it.scroll_into_view_if_needed(); p.wait_for_timeout(120)
    it.click(); p.wait_for_timeout(250)

def mons(p):
    return p.eval_on_selector_all('#mons li', 'els=>els.map(e=>({state:[...e.classList].find(c=>["live","off","nosignal","unplugged"].includes(c)), text:e.innerText.replace(/\\n/g," | ")}))')

def cards(p):
    return p.eval_on_selector_all('.dev', 'els=>els.map(e=>[e.dataset.uid, e.querySelector(".mondot")?.className||"", e.querySelector(".mondot")?.getAttribute("aria-label")||""])')

def reqs_all(p):
    return p.eval_on_selector_all('#reqs li', 'els=>els.map(e=>[e.classList.contains("ok"), e.children[1].textContent, e.querySelector(".d").textContent])')

def req(p, needle):
    # "fone"/"fones" com limite de palavra: "microfones" nao conta.
    for ok, label, detail in reqs_all(p):
        if re.search(rf'\b{needle}s?\b', label, re.I):
            return ok, label, detail
    return None

def port_cls(p, uid, port):
    return p.get_attribute(f'.port[data-uid="{uid}"][data-port="{port}"]', 'class')

def test_tx(p, shot=None):
    p.locator('#bTest').click(); p.wait_for_selector('#result.show', timeout=6000); p.wait_for_timeout(350)
    if shot: p.screenshot(path=OUT + shot)
    return p.locator('#resBody').inner_text().replace('\xa0', ' ')

def nstars(p):
    return p.get_attribute('#resBody .stars', 'aria-label') if p.locator('#resBody .stars').count() else None

def fone_cable(st, uid):
    return next(c for c in st['cables'] if c['type'] == 'fone' and c['to']['uid'] == uid)

with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- 1. Fase 5 sem amplificador: fones direto na mesa e no PC ----------
    ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7), 'onair-fase-atual': 'f5-show',
                                      'onair-bancada-f5-show': bench(REFS['f5-alt'])})
    check('[F5 alt] monitoracao aparece com 2 fones', p.locator('#monBox').is_visible() and len(mons(p)) == 2, mons(p))
    check('[F5 alt] os dois fones comecam desconectados', [m['state'] for m in mons(p)] == ['unplugged', 'unplugged'], mons(p))
    ok, label, detail = req(p, 'fone')
    check('[F5 alt] requisito de fones ainda falha (0/2)', ok is False and detail.startswith('0/'), (ok, label, detail))
    check('[F5 alt] card do fone mostra o ponto unplugged', any('unplugged' in c[1] for c in cards(p)), cards(p))
    p.screenshot(path=OUT + '01-f5-antes.png')

    # Cabo errado: Master PGM (linha XLR) direto no fone.
    n0 = len(state(p, 'f5-show')['cables'])
    drag(p, ('mesa-som#18', 'out-xlr-1'), ('fone#21', 'in-fone-1'))
    t = toast(p)
    n1 = len(state(p, 'f5-show')['cables'])
    check('[F5 alt] XLR de linha no fone e recusado com explicacao', n1 == n0 and 'Phones' in t, f'{n0}->{n1} | {t}')
    check('[F5 alt] fone segue desconectado depois do cabo errado', mons(p)[0]['state'] == 'unplugged', mons(p)[0])
    p.screenshot(path=OUT + '02-f5-cabo-errado.png')
    p.wait_for_timeout(2600)

    # Cabo certo: Phones da mesa -> fone do operador.
    drag(p, ('mesa-som#18', 'out-fone-1'), ('fone#21', 'in-fone-1'))
    m = mons(p)[0]
    check('[F5 alt] fone da mesa fica ao vivo ouvindo a mesa', m['state'] == 'live' and 'Mesa de som' in m['text'], m)
    check('[F5 alt] porta Phones da mesa marcada como mon-live', 'mon-live' in port_cls(p, 'mesa-som#18', 'out-fone-1'), port_cls(p, 'mesa-som#18', 'out-fone-1'))
    check('[F5 alt] entrada do fone marcada como mon-live', 'mon-live' in port_cls(p, 'fone#21', 'in-fone-1'), port_cls(p, 'fone#21', 'in-fone-1'))
    check('[F5 alt] card do fone mostra o ponto live', any('live' in c[1] for c in cards(p)), cards(p))
    check('[F5 alt] tooltip da saida Phones cita P10/P2', 'P10/P2' in (p.get_attribute('.port[data-uid="mesa-som#18"][data-port="out-fone-1"]', 'title') or ''))
    p.screenshot(path=OUT + '03-f5-fone-mesa.png')

    # Fone do coordenador no PC (que recebe a mesa por USB).
    drag(p, ('pc#7', 'out-fone-1'), ('fone#22', 'in-fone-1'))
    m = mons(p)[1]
    check('[F5 alt] fone do PC fica ao vivo ouvindo o PC', m['state'] == 'live' and 'PC' in m['text'], m)
    ok, label, detail = req(p, 'fone')
    check('[F5 alt] requisito de fones fecha 2/2', ok is True and detail == '2/2', (ok, label, detail))
    check('[F5 alt] checklist toda verde', all(o for o, _, _ in reqs_all(p)), [l for o, l, _ in reqs_all(p) if not o])
    p.screenshot(path=OUT + '04-f5-fones-ligados.png')

    r = test_tx(p, '05-f5-resultado.png')
    check('[F5 alt] teste no ar; o encaixe recusado custa a 3a estrela', 'No ar!' in r and nstars(p) == '2 de 3 estrelas' and '1 erro de conexão' in r, nstars(p))
    print('   [F5 alt] resultado:', r.replace('\n', ' | ')[:450])
    p.locator('#rClose').click(); p.wait_for_timeout(200)

    # Teste do botao Testar: os cabos de fone entram na animacao.
    p.locator('#bTest').click(); p.wait_for_timeout(700)
    p.screenshot(path=OUT + '06-f5-teste-animacao.png')
    p.wait_for_selector('#result.show', timeout=6000); p.locator('#rClose').click(); p.wait_for_timeout(150)

    # Desconectar o fone pela interface (clique no cabo).
    st = state(p, 'f5-show')
    cab = fone_cable(st, 'fone#21')
    remove_cable(p, cab['id'])
    check('[F5 alt] desconectar o cabo do fone tira o audio na hora', mons(p)[0]['state'] == 'unplugged', mons(p)[0])
    ok, _, detail = req(p, 'fone')
    check('[F5 alt] requisito volta a falhar (1/2)', ok is False and detail == '1/2', (ok, detail))
    p.screenshot(path=OUT + '07-f5-fone-desconectado.png')

    # Religar e derrubar a energia da mesa.
    drag(p, ('mesa-som#18', 'out-fone-1'), ('fone#21', 'in-fone-1'))
    st = state(p, 'f5-show')
    ac = next(c for c in st['cables'] if c['type'] == 'ac' and c['to']['uid'] == 'mesa-som#18')
    remove_cable(p, ac['id'])
    m = mons(p)[0]
    check('[F5 alt] mesa sem energia deixa o fone sem audio', m['state'] == 'off' and 'sem energia' in m['text'], m)
    check('[F5 alt] card do fone mostra o ponto off', any('off' in c[1] for c in cards(p)), cards(p))
    p.screenshot(path=OUT + '08-f5-mesa-sem-energia.png')
    ctx.close()

    # ---------- 1b. Fase 5 limpa: a alternativa sem amplificador fecha com 3 estrelas ----------
    ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7), 'onair-fase-atual': 'f5-show',
                                      'onair-bancada-f5-show': bench(REFS['f5-alt'])})
    drag(p, ('mesa-som#18', 'out-fone-1'), ('fone#21', 'in-fone-1'))
    drag(p, ('pc#7', 'out-fone-1'), ('fone#22', 'in-fone-1'))
    check('[F5 alt limpa] os 2 fones ao vivo sem amplificador', [m['state'] for m in mons(p)] == ['live', 'live'], mons(p))
    r = test_tx(p, '05b-f5-alternativa-3-estrelas.png')
    check('[F5 alt limpa] No ar! com 3 estrelas', 'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
    print('   [F5 alt limpa] lucro:', [l for l in r.split('\n') if 'Sobrou' in l])
    ctx.close()

    # ---------- 1c. Bancada salva apertada: monitoração não muda a altura do card ----------
    st = {'seq': 2, 'mistakes': 0, 'mistakeLog': [], 'cables': [],
          'devices': [{'uid': 'fone#1', 'type': 'fone', 'x': 24, 'y': 24},
                      {'uid': 'monitor#2', 'type': 'monitor', 'x': 24, 'y': 120}]}  # 96 px abaixo do fone
    ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7), 'onair-fase-atual': 'f5-show',
                                      'onair-bancada-f5-show': bench(st)})
    h = p.evaluate("""() => document.querySelector('.dev[data-uid="fone#1"]').offsetHeight""")
    over = p.evaluate("""() => { const b=[...document.querySelectorAll('.dev')].map(e=>[e.dataset.uid,e.getBoundingClientRect()]);
      return b.flatMap(([u,r],i)=>b.slice(i+1).filter(([,o])=>r.left<o.right&&r.right>o.left&&r.top<o.bottom&&r.bottom>o.top).map(([v])=>u+'/'+v)); }""")
    check('[altura] card do fone não cresce com o status de monitoração', h == 85, h)
    check('[altura] bancada salva a 96 px não sobrepõe', not over, over)
    ctx.close()

    # ---------- 2. Fase 2: mesa, monitor de programa e interface, sem amplificador ----------
    ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7), 'onair-fase-atual': 'f2-podcast',
                                      'onair-bancada-f2-podcast': bench(REFS['f2-iface'])})
    check('[F2 iface] 3 fones aparecem na monitoracao', len(mons(p)) == 3, mons(p))
    drag(p, ('mesa-som#12', 'out-fone-1'), ('fone#17', 'in-fone-1'))
    drag(p, ('monitor#11', 'out-fone-1'), ('fone#18', 'in-fone-1'))
    drag(p, ('interface#30', 'out-fone-1'), ('fone#19', 'in-fone-1'))
    drag(p, ('mic-fio#31', 'out-xlr-1'), ('interface#30', 'in-xlr-1'))
    mm = mons(p)
    check('[F2 iface] mesa, monitor e interface alimentam os 3 fones', [m['state'] for m in mm] == ['live', 'live', 'live'], mm)
    check('[F2 iface] cada fone mostra a sua origem', 'Mesa de som' in mm[0]['text'] and 'Monitor' in mm[1]['text'] and 'Interface' in mm[2]['text'], [m['text'] for m in mm])
    ok, label, detail = req(p, 'fone')
    check('[F2 iface] requisito de fones fecha 3/3', ok is True and detail == '3/3', (ok, label, detail))
    check('[F2 iface] checklist toda verde', all(o for o, _, _ in reqs_all(p)), [l for o, l, _ in reqs_all(p) if not o])
    p.screenshot(path=OUT + '09-f2-mesa-monitor-interface.png')
    r = test_tx(p, '10-f2-resultado.png')
    check('[F2 iface] teste no ar com 3 estrelas', 'No ar!' in r and nstars(p) == '3 de 3 estrelas', nstars(p))
    ctx.close()

    # ---------- 3. Fase 5 com amplificador: dois fones, volumes independentes ----------
    ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7), 'onair-fase-atual': 'f5-show',
                                      'onair-bancada-f5-show': bench(REFS['f5'])})
    mm = mons(p)
    check('[F5 amp] amplificador alimenta os 2 fones', [m['state'] for m in mm] == ['live', 'live'], mm)
    p.screenshot(path=OUT + '11-f5-amplificador.png')
    ctx.close()

    # ---------- 4. i18n: monitoracao em en e es ----------
    for code, title, live in [('en', 'Monitoring', 'Listening to'), ('es', 'Monitoreo', 'Escuchando')]:
        ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7), 'onair-fase-atual': 'f5-show',
                                          'onair-bancada-f5-show': bench(REFS['f5']), 'onair-idioma-v1': code})
        p.select_option('#lang', code); p.wait_for_timeout(400)
        h = p.locator('#monBox h3').inner_text()
        txt = ' '.join(m['text'] for m in mons(p))
        check(f'[i18n {code}] titulo e estado da monitoracao traduzidos', h == title and live in txt, f'{h} | {txt[:120]}')
        p.screenshot(path=OUT + f'12-monitoracao-{code}.png')
        ctx.close()

    # ---------- 5. Celular: painel e cards sem estouro ----------
    ctx, p = new_page(br, 390, 844, {CAREER: career(XP_L7), 'onair-fase-atual': 'f5-show',
                                     'onair-bancada-f5-show': bench(REFS['f5'])})
    check('[390] monitoracao visivel no celular', p.locator('#monBox').is_visible() and len(mons(p)) == 2, mons(p))
    o = p.evaluate("""()=>{const vw=innerWidth,out=[];document.querySelectorAll('#monBox, #monBox *').forEach(e=>{const r=e.getBoundingClientRect();
      if(r.width&&(r.right>vw+1||r.left<-1))out.push((e.className||e.tagName)+':'+Math.round(r.left)+'-'+Math.round(r.right))});return out.slice(0,8)}""")
    check('[390] monitoracao sem estouro horizontal', not o, o)
    p.screenshot(path=OUT + '13-monitoracao-celular.png')
    ctx.close()

    # ---------- 6. Jogo de verdade: bancada vazia, montada na mao pela interface ----------
    ctx, p = new_page(br, 1440, 900, {CAREER: career(XP_L7)})
    open_phase(p, 'f5-show')
    check('[mao] F5 abre na bancada com o catalogo', p.locator('.dev').count() > 0)
    add(p, 'mesa-som'); add(p, 'mic-fio'); add(p, 'fone')
    nfixed = p.locator('.dev.fixed').count()
    check('[mao] 3 equipamentos adicionados clicando no catalogo', p.locator('.dev').count() == 3 + nfixed, p.locator('.dev').count())
    tomada = p.locator('.dev.fixed .port[data-type="ac"][data-dir="out"]').first.get_attribute('data-uid')
    mesa = p.locator('.dev[data-uid^="mesa-som"]').get_attribute('data-uid')
    mic = p.locator('.dev[data-uid^="mic-fio"]').get_attribute('data-uid')
    fone = p.locator('.dev[data-uid^="fone"]').get_attribute('data-uid')
    drag(p, (tomada, 'out-ac-1'), (mesa, 'in-ac-1'))
    drag(p, (mic, 'out-xlr-1'), (mesa, 'in-xlr-1'))
    drag(p, (mesa, 'out-fone-1'), (fone, 'in-fone-1'))
    check('[mao] fone ligado na mao ouve a mesa', 'live' in [m['state'] for m in mons(p)] and 'Mesa de som' in mons(p)[0]['text'], mons(p))
    cab = fone_cable(state(p, 'f5-show'), fone)
    check('[mao] clique de verdade no cabo o desconecta', remove_cable(p, cab['id']) and mons(p)[0]['state'] == 'unplugged', mons(p)[0])
    # Teclado: Enter na porta de origem, Enter na entrada do fone.
    p.locator(f'.port[data-uid="{mesa}"][data-port="out-fone-1"]').focus()
    p.keyboard.press('Enter'); p.wait_for_timeout(150)
    p.locator(f'.port[data-uid="{fone}"][data-port="in-fone-1"]').focus()
    p.keyboard.press('Enter'); p.wait_for_timeout(300)
    check('[mao] so teclado liga o fone na mesa', mons(p)[0]['state'] == 'live', mons(p)[0])
    # Recarregar: a bancada salva continua e o fone continua ao vivo.
    p.reload(); p.wait_for_timeout(600)
    if p.locator('#brief.show').count(): p.click('#bStart'); p.wait_for_timeout(250)
    check('[mao] recarregar mantem a bancada e o fone ao vivo', p.locator('.dev').count() == 3 + nfixed and mons(p)[0]['state'] == 'live', mons(p))
    p.screenshot(path=OUT + '14-mao-bancada.png')
    ctx.close()

    br.close()

print('\n--- console/pageerrors ---')
for c in CONSOLE: print(c)
print(f'\n{sum(1 for ok, _, _ in RESULTS if ok)}/{len(RESULTS)} verificacoes OK')
fails = [n for ok, n, _ in RESULTS if not ok]
if fails:
    print('FALHAS:', *fails, sep='\n  ')
sys.exit(1 if fails or CONSOLE else 0)
