"""Playtest v0.3 (orçamento, estrelas, carreira) com Playwright/Chromium.
Uso: python3 -m http.server 8791 (na raiz) e depois python3 tests/e2e/qa_v03.py
Screenshots em /tmp/qa/. Imprime um log de verificações (OK/FALHA)."""
import json, re, subprocess, sys
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:8791/'
OUT = '/tmp/qa/'
RESULTS = []
CONSOLE = []

def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))

# Solução de referência gerada pelo próprio módulo, com posições em grade.
REF = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import {referenceF1} from '/home/claude/onairsimulator/src/data/solutions.js';"
    "const r=referenceF1();r.devices.forEach((d,i)=>{d.x=20+(i%8)*250;d.y=20+Math.floor(i/8)*330});"
    "console.log(JSON.stringify(r))"]))

def ref_state(mistakes=0, extra=()):
    st = json.loads(json.dumps(REF))
    seq = max(int(d['uid'].split('#')[1]) for d in st['devices'])
    for i, t in enumerate(extra):
        seq += 1
        st['devices'].append({'uid': f'{t}#{seq}', 'type': t, 'x': 20 + i * 250, 'y': 1350})
    st['seq'] = seq; st['mistakes'] = mistakes
    return {'state': st, 'seen': True}

def new_page(browser, w, h, ls=None):
    ctx = browser.new_context(viewport={'width': w, 'height': h})
    if ls is not None:
        ctx.add_init_script(f"if(!sessionStorage.getItem('qa')){{sessionStorage.setItem('qa','1');"
                            f"localStorage.clear();" + ''.join(
            f"localStorage.setItem({json.dumps(k)},{json.dumps(json.dumps(v))});" for k, v in ls.items()) + "}")
    p = ctx.new_page()
    tag = f'{w}x{h}'
    p.on('console', lambda m: m.type in ('error', 'warning') and 'fonts.g' not in m.text and CONSOLE.append((tag, m.type, m.text)))
    p.on('pageerror', lambda e: CONSOLE.append((tag, 'pageerror', str(e))))
    p.on('requestfailed', lambda r: 'fonts.g' not in r.url and CONSOLE.append((tag, 'requestfailed', r.url)))
    p.goto(BASE); p.wait_for_selector('.dev')
    return ctx, p

def dot(p, uid, port):
    loc = p.locator(f'.port[data-uid="{uid}"][data-port="{port}"] i')
    loc.scroll_into_view_if_needed()
    b = loc.bounding_box()
    return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

def drag(p, a, b):
    x1, y1 = dot(p, *a); x2, y2 = dot(p, *b)
    x1, y1 = dot(p, *a)  # re-lê após possível scroll
    p.mouse.move(x1, y1); p.mouse.down(); p.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
    p.mouse.move(x2, y2, steps=8); p.mouse.up(); p.wait_for_timeout(120)

def tap_connect(p, a, b):
    """Modo toque: toca a porta de origem, depois a de destino (pode rolar entre os toques)."""
    x, y = dot(p, *a); p.mouse.click(x, y); p.wait_for_timeout(60)
    x, y = dot(p, *b); p.mouse.click(x, y); p.wait_for_timeout(80)

def panel(p):
    return {'tot': p.inner_text('#tot'), 'req': p.inner_text('#reqCount'),
            'bar': p.eval_on_selector('#reqBar i', 'e=>e.style.width'),
            'cost': p.eval_on_selector('#costBar i', 'e=>e.style.width'),
            'mist': p.inner_text('#mist'), 'profit': p.inner_text('#profit')}

def test_tx(p):
    p.click('#bTest'); p.wait_for_selector('#result.show', timeout=5000); p.wait_for_timeout(300)
    return p.inner_text('#resBody')

def nstars(p):
    return p.get_attribute('#resBody .stars', 'aria-label')

def close_result(p):
    p.click('#rClose'); p.wait_for_timeout(150)

def career_ls(p):
    return json.loads(p.evaluate("localStorage.getItem('onair-carreira-v1')") or 'null')

def overflow_report(p, root):
    """Elementos visíveis cortados ou saindo da tela dentro de root."""
    return p.evaluate("""(root)=>{const W=innerWidth,out=[];
      document.querySelectorAll(root+' *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
        const cs=getComputedStyle(e);
        if(r.right>W+1||r.left<-1)out.push('fora:'+e.tagName+'.'+e.className+' '+Math.round(r.left)+'-'+Math.round(r.right)+' '+(e.textContent||'').trim().slice(0,30));
        if((e.scrollWidth>e.clientWidth+1)&&cs.overflowX!=='visible'&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll')out.push('cortado-h:'+e.tagName+'.'+e.className+' '+(e.textContent||'').trim().slice(0,30));
        if(cs.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth)out.push('reticencias:'+(e.textContent||'').trim().slice(0,30));});
      return out}""", root)


with sync_playwright() as pw:
    br = pw.chromium.launch()

    # ---------- 1. montagem do zero arrastando (1440x900) ----------
    ctx, p = new_page(br, 1440, 900, ls={})
    check('1. briefing abre na primeira visita', p.is_visible('#brief.show'))
    p.click('#bStart')
    for t in ['cam-fixa', 'cap-sdi', 'pc', 'regua']:
        p.click(f'#cat [data-add="{t}"]'); p.wait_for_timeout(80)
    uids = p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)')
    check('1. uids esperados na bancada', uids == ['local-tomada#1', 'local-internet#2', 'cam-fixa#3', 'cap-sdi#4', 'pc#5', 'regua#6'], str(uids))
    seq = [panel(p)]
    steps = [(('cam-fixa#3', 'out-sdi-1'), ('cap-sdi#4', 'in-sdi-1')),
             (('cap-sdi#4', 'out-pcie-1'), ('pc#5', 'in-pcie-1')),
             (('local-tomada#1', 'out-ac-1'), ('regua#6', 'in-ac-1')),
             (('regua#6', 'out-ac-1'), ('pc#5', 'in-ac-1')),
             (('regua#6', 'out-ac-2'), ('cam-fixa#3', 'in-ac-1'))]
    for a, b in steps:
        n = p.evaluate("JSON.parse(localStorage.getItem('regie-montagem-v1')).state.cables.length")
        drag(p, a, b)
        n2 = p.evaluate("JSON.parse(localStorage.getItem('regie-montagem-v1')).state.cables.length")
        seq.append(panel(p))
        check(f'1. arrasto {a[0]}:{a[1]} -> {b[0]}:{b[1]} cria cabo', n2 == n + 1, f'{n}->{n2}')
    print('   painel por passo:'); [print('   ', s) for s in seq]
    tots = [s['tot'] for s in seq]
    check('1. custo muda a cada cabo ligado', all(tots[i] != tots[i + 1] for i in range(len(tots) - 1)), ' | '.join(tots))
    reqs = [s['req'] for s in seq]
    check('1. contador/barra do checklist mudam em algum ponto da montagem', len(set(reqs)) > 1 or len(set(s['bar'] for s in seq)) > 1, ' | '.join(reqs))
    p.screenshot(path=OUT + 'montagem-do-zero-desktop.png')
    # warns de cards
    warns = p.eval_on_selector_all('.dev .warn', 'els=>els.map(e=>e.closest(".dev").dataset.uid+": "+e.textContent)')
    print('   avisos nos cards:', warns)
    # erro comum: HDMI em SDI
    toast_txt = None
    drag(p, ('cam-fixa#3', 'out-hdmi-1'), ('cap-sdi#4', 'in-sdi-2'))
    toast_txt = p.inner_text('#tMsg')
    check('4. HDMI em SDI recusado com dica de conversor', 'conversor HDMI → SDI' in toast_txt, toast_txt)
    check('4. erro soma 1 em "Erros de conexão"', p.inner_text('#mist') == 'Erros de conexão: 1', p.inner_text('#mist'))
    p.screenshot(path=OUT + 'erro-hdmi-sdi-toast.png')
    # teste incompleto
    body = test_tx(p)
    check('teste incompleto mostra "Ainda não dá para ir ao ar"', 'Ainda não dá' in body)
    print('   resultado incompleto:\n     ' + body.replace('\n', '\n     ')[:1500])
    p.screenshot(path=OUT + 'resultado-incompleto.png')
    close_result(p)
    ctx.close()

    # ---------- solução de referência montada 100% pela interface (modo toque) ----------
    ctx, p = new_page(br, 2600, 1900, ls={})
    p.click('#bStart')
    for d in REF['devices'][2:]:
        p.click(f'#cat [data-add="{d["type"]}"]'); p.wait_for_timeout(30)
    uids = p.eval_on_selector_all('.dev', 'els=>els.map(e=>e.dataset.uid)')
    check('REF-UI. mesmos uids da referência', uids == [d['uid'] for d in REF['devices']])
    ok_all = True
    for c in REF['cables']:
        try:
            tap_connect(p, (c['from']['uid'], c['from']['port']), (c['to']['uid'], c['to']['port']))
        except Exception as e:
            ok_all = False; print('   falhou cabo', c, e)
    ncab = p.evaluate("JSON.parse(localStorage.getItem('regie-montagem-v1')).state.cables.length")
    check('REF-UI. todos os cabos da referência ligados pela interface', ncab == len(REF['cables']), f'{ncab}/{len(REF["cables"])}; {p.inner_text("#mist")}')
    print('   painel REF-UI:', panel(p))
    body = test_tx(p)
    check('REF-UI. "No ar!" com a referência montada à mão', 'No ar!' in body, nstars(p))
    close_result(p); ctx.close()

    # ---------- 2. referência no localStorage: 3 estrelas ----------
    ctx, p = new_page(br, 1440, 900, ls={'regie-montagem-v1': ref_state()})
    pn = panel(p); print('   painel ref:', pn)
    check('2. painel mostra R$ 3.069 de R$ 4.000', 'R$ 3.069' in pn['tot'] and 'R$ 4.000' in pn['tot'], pn['tot'])
    check('2. checklist 12/12 e barra 100%', pn['req'] == '12/12' and pn['bar'] == '100%', pn['req'] + ' ' + pn['bar'])
    body = test_tx(p)
    print('   resultado ref:\n     ' + body.replace('\n', '\n     '))
    check('2. No ar! com 3 estrelas', 'No ar!' in body and nstars(p) == '3 de 3 estrelas', nstars(p))
    check('2. +300 XP e +R$ 931', '+300 XP' in body and '+R$ 931' in body)
    check('2. "Subiu para o nível 2!"', 'Subiu para o nível 2!' in body)
    p.screenshot(path=OUT + 'resultado-3-estrelas.png')
    check('2. botão do cabeçalho virou Nv 2 · R$ 931', 'Nv 2' in p.inner_text('#bCareer') and '931' in p.inner_text('#bCareer'), p.inner_text('#bCareer'))
    close_result(p)
    body = test_tx(p)
    check('2. segundo teste diz "Nada novo"', 'Nada novo' in body and '+300' not in body)
    cr = career_ls(p); print('   carreira:', cr)
    check('2. plays=2, xp=300, money=931', cr['xp'] == 300 and cr['money'] == 931 and cr['phases']['f1-forum']['plays'] == 2)
    close_result(p)

    # ---------- 5. Carreira desktop ----------
    p.click('#bCareer'); p.wait_for_selector('#career.show'); p.wait_for_timeout(200)
    ct = p.inner_text('#careerBody'); print('   carreira modal:\n     ' + ct.replace('\n', '\n     '))
    check('5. Carreira mostra nível 2, XP, caixa', 'Nível 2' in ct and 'XP' in ct and 'R$ 931' in ct)
    check('5. Fase 1 com 3 estrelas', p.get_attribute('#careerBody .phases li:first-child .mini', 'aria-label') == '3 de 3 estrelas')
    check('5. fases 3 e 4 trancadas, fase 2 liberada no nível 2', p.locator('#careerBody li.locked').count() == 2, str(p.locator('#careerBody li.locked').count()))
    p.screenshot(path=OUT + 'carreira-desktop.png')
    p.click('#cWipe'); p.wait_for_timeout(150)
    check('5. Recomeçar pede confirmação no modal', p.is_visible('#cYes') and p.is_visible('#cNo'))
    p.screenshot(path=OUT + 'carreira-confirmar.png')
    p.click('#cNo'); p.wait_for_timeout(100)
    check('5. Cancelar mantém a carreira', career_ls(p)['xp'] == 300)
    p.click('#cWipe'); p.click('#cYes'); p.wait_for_timeout(200)
    cr = career_ls(p); ncab = p.evaluate("JSON.parse(localStorage.getItem('regie-montagem-v1')).state.cables.length")
    check('5. Apagar zera só a carreira', cr['xp'] == 0 and cr['money'] == 0 and cr['phases'] == {} and ncab == len(REF['cables']), f'{cr} cabos={ncab}')
    check('5. cabeçalho volta a Nv 1', 'Nv 1' in p.inner_text('#bCareer'), p.inner_text('#bCareer'))
    p.keyboard.press('Escape'); p.wait_for_timeout(100)
    check('5. Esc fecha Carreira', not p.is_visible('#career.show'))
    # ganha de novo para testar reload
    test_tx(p); close_result(p)

    # ---------- 6. reload ----------
    p.reload(); p.wait_for_selector('.dev'); p.wait_for_timeout(300)
    check('6. reload mantém carreira (Nv 2)', 'Nv 2' in p.inner_text('#bCareer'), p.inner_text('#bCareer'))
    check('6. reload mantém bancada', p.locator('.dev').count() == len(REF['devices']) and p.inner_text('#reqCount') == '12/12')
    check('6. briefing não reabre após reload', not p.is_visible('#brief.show'))

    # ---------- 3a. cinegrafista: 2 estrelas ----------
    p.click('#cat [data-add="cinegrafista"]'); p.wait_for_timeout(100)
    print('   painel +cinegrafista:', panel(p))
    body = test_tx(p)
    print('   resultado +cinegrafista:\n     ' + body.replace('\n', '\n     '))
    check('3. cinegrafista -> 2 estrelas', nstars(p) == '2 de 3 estrelas', nstars(p))
    check('3. motivo: R$ 450 acima da referência', 'R$ 450 acima da referência' in body)
    p.screenshot(path=OUT + 'resultado-2-estrelas.png')
    close_result(p)
    # ---------- 3b. estoura a verba ----------
    p.click('#cat [data-add="tecnico-audio"]'); p.wait_for_timeout(100)
    pn = panel(p); print('   painel estourado:', pn)
    over_bar = p.evaluate("document.getElementById('costBar').classList.contains('over')")
    bar_color = p.eval_on_selector('#costBar i', 'e=>getComputedStyle(e).backgroundColor')
    budget_li = p.locator('#reqs li', has_text='Custo dentro da verba')
    check('3. item "Custo dentro da verba" desmarcado', 'ok' not in (budget_li.get_attribute('class') or ''), budget_li.inner_text())
    check('3. barra de custo vermelha (classe over)', over_bar, bar_color)
    check('3. alerta de prejuízo no painel', 'Prejuízo' in pn['profit'], pn['profit'])
    p.locator('.side').screenshot(path=OUT + 'painel-verba-estourada.png')
    body = test_tx(p)
    print('   resultado estourado:\n     ' + body.replace('\n', '\n     '))
    check('3. estourou -> 1 estrela', nstars(p) == '1 de 3 estrelas', nstars(p))
    check('3. motivo: Estourou a verba em R$ 19', 'Estourou a verba em R$ 19' in body)
    p.screenshot(path=OUT + 'resultado-1-estrela.png')
    close_result(p)
    ctx.close()

    # ---------- 4. erro de conexão tira a 3a estrela ----------
    ctx, p = new_page(br, 1440, 900, ls={'regie-montagem-v1': ref_state()})
    # câmera cam-fixa#7 (col 4,row0) e placa cap-sdi#?; ache uids
    cap = [d['uid'] for d in REF['devices'] if d['type'] == 'cap-sdi'][0]
    cam = [d['uid'] for d in REF['devices'] if d['type'] == 'cam-fixa'][0]
    drag(p, (cam, 'out-hdmi-1'), (cap, 'in-sdi-1'))
    check('4. erro registrado na referência', p.inner_text('#mist') == 'Erros de conexão: 1', p.inner_text('#mist') + ' / ' + p.inner_text('#tMsg'))
    body = test_tx(p)
    check('4. referência + 1 erro -> 2 estrelas', nstars(p) == '2 de 3 estrelas', nstars(p))
    check('4. motivo "1 erro de conexão"', '1 erro de conexão' in body)
    close_result(p)
    p.reload(); p.wait_for_selector('.dev')
    check('4. erros persistem após reload', p.inner_text('#mist') == 'Erros de conexão: 1')
    # Recomeçar zera erros
    p.click('#bReset'); p.wait_for_timeout(150)
    check('4. Recomeçar zera erros', p.inner_text('#mist') == 'Erros de conexão: 0')
    ctx.close()

    # ---------- erros comuns: mic sem pilha, computador sem tomada ----------
    st = ref_state()
    st['state']['cables'] = [c for c in st['state']['cables'] if c['type'] != 'pilha' and not (c['to']['uid'].startswith('pc#') and c['type'] == 'ac')]
    ctx, p = new_page(br, 1440, 900, ls={'regie-montagem-v1': st})
    warns = p.eval_on_selector_all('.dev .warn', 'els=>els.map(e=>e.closest(".dev").dataset.uid+": "+e.textContent)')
    print('   avisos (sem pilha, pc sem tomada):', warns)
    check('erro comum: card do mic sem fio avisa da pilha', any(w.startswith('mic-sf') and 'ilha' in w for w in warns))
    check('erro comum: card do PC avisa da energia', any(w.startswith('pc#') for w in warns))
    body = test_tx(p)
    print('   resultado sem pilha/sem tomada:\n     ' + body.replace('\n', '\n     '))
    p.screenshot(path=OUT + 'resultado-sem-pilha-sem-tomada.png')
    ctx.close()

    # ---------- 7. celular ----------
    car = {'version': 1, 'xp': 300, 'money': 931, 'phases': {'f1-forum': {'bestStars': 3, 'bestProfit': 931, 'plays': 1}}}
    ctx, p = new_page(br, 390, 844, ls={'regie-montagem-v1': ref_state(), 'onair-carreira-v1': car})
    p.wait_for_timeout(300)
    p.screenshot(path=OUT + 'cabecalho-celular.png', clip={'x': 0, 'y': 0, 'width': 390, 'height': 120})
    bt = p.locator('#bTest').bounding_box()
    lh = p.evaluate("parseFloat(getComputedStyle(document.getElementById('bTest')).lineHeight)||20")
    wrapped = p.evaluate("(()=>{const b=document.getElementById('bTest');const r=document.createRange();r.selectNodeContents(b);return r.getClientRects().length})()")
    check('7. "Testar transmissão" numa linha só', wrapped == 1, f'linhas={wrapped} caixa={bt}')
    hdr = overflow_report(p, '.top')
    check('7. cabeçalho sem nada fora da tela', not hdr, '; '.join(hdr[:6]))
    pagew = p.evaluate('document.documentElement.scrollWidth')
    check('7. página sem rolagem horizontal', pagew <= 390, str(pagew))
    p.screenshot(path=OUT + 'celular-pagina.png', full_page=False)
    # resultado no celular (Nada novo)
    body = test_tx(p)
    ov = overflow_report(p, '#result')
    check('7. modal de resultado sem cortes', not ov, '; '.join(ov[:6]))
    p.screenshot(path=OUT + 'resultado-celular.png')
    sh = p.evaluate("(()=>{const s=document.getElementById('resBody').getBoundingClientRect();return [s.top,s.bottom,innerHeight,document.getElementById('result').scrollHeight]})()")
    print('   resultado celular sheet top/bottom/innerH/modalScroll:', sh)
    close_result(p)
    p.click('#bCareer'); p.wait_for_selector('#career.show'); p.wait_for_timeout(200)
    ov = overflow_report(p, '#career')
    check('7. modal Carreira sem cortes', not ov, '; '.join(ov[:6]))
    p.screenshot(path=OUT + 'carreira-celular.png')
    p.click('#cWipe'); p.wait_for_timeout(100)
    ov = overflow_report(p, '#career')
    check('7. confirmação de recomeçar sem cortes', not ov, '; '.join(ov[:6]))
    p.screenshot(path=OUT + 'carreira-confirmar-celular.png')
    p.click('#cNo')
    p.keyboard.press('Escape')
    # arrastar no celular (toque) do zero
    ctx.close()

    # ---------- 1b. celular: montagem do zero por toque ----------
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    p = ctx.new_page()
    p.on('pageerror', lambda e: CONSOLE.append(('390 touch', 'pageerror', str(e))))
    p.goto(BASE); p.wait_for_selector('#brief.show')
    ov = overflow_report(p, '#brief')
    check('7. briefing no celular sem cortes', not ov, '; '.join(ov[:4]))
    p.click('#bStart')
    for t in ['regua', 'pc']:
        p.locator(f'#cat [data-add="{t}"]').tap(); p.wait_for_timeout(100)
    tot0 = p.inner_text('#tot')
    def tapdot(uid, port):
        loc = p.locator(f'.port[data-uid="{uid}"][data-port="{port}"] i'); loc.scroll_into_view_if_needed()
        b = loc.bounding_box(); p.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); p.wait_for_timeout(120)
    tapdot('local-tomada#1', 'out-ac-1'); tapdot('regua#3', 'in-ac-1')
    tapdot('regua#3', 'out-ac-1'); tapdot('pc#4', 'in-ac-1')
    n = p.evaluate("JSON.parse(localStorage.getItem('regie-montagem-v1')).state.cables.length")
    check('7. toque porta-a-porta liga cabos no celular', n == 2, f'cabos={n} tot {tot0}->{p.inner_text("#tot")}')
    p.screenshot(path=OUT + 'celular-toque.png')
    ctx.close()

    # ---------- 8. simulador de corte ----------
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}); p = ctx.new_page()
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)))
    p.on('console', lambda m: m.type == 'error' and 'fonts.g' not in m.text and errs.append(m.text))
    p.goto(BASE + 'simulador-corte/index.html'); p.wait_for_timeout(1500)
    check('8. simulador de corte abre sem erro de JS', not errs, '; '.join(errs[:4]))
    p.screenshot(path=OUT + 'simulador-corte.png')
    ctx.close()
    br.close()

print('\n=== console/rede (fora Google Fonts) ===')
for c in CONSOLE: print(c)
f = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(f)}/{len(RESULTS)} OK')
sys.exit(1 if f else 0)
