import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

def open_phase(pg):
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(200)

def add(pg, typ):
    pg.evaluate(f"document.querySelector('#cat .item[data-add={typ}]').click()"); pg.wait_for_timeout(250)

def bench(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('onair-bancada-f1-forum')).state")

def overlaps(pg):
    return pg.evaluate("""()=>{const b=[...document.querySelectorAll('.dev')].map(e=>[e.dataset.uid,e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight]),o=[];
      for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){const[a,ax,ay,aw,ah]=b[i],[c,cx,cy,cw,ch]=b[j];
        if(ax<cx+cw&&cx<ax+aw&&ay<cy+ch&&cy<ay+ah)o.push(a+' x '+c)}return o}""")

with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. desktop pt: encaixes reais, custo e motor ----------
    pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))
    open_phase(pg)
    add(pg, 'cam-mirrorless')
    cam = pg.locator('#board .dev', has=pg.locator('.eq-slots')).first
    chips = cam.locator('.eq-slot')
    check('câmera mostra lente e suporte', chips.count() == 2, chips.all_inner_texts())
    check('câmera AC-only não mostra energia', cam.locator('.eq-slot[data-slot=power]').count() == 0)
    tot0 = pg.locator('#tot').inner_text()
    cam.locator('.eq-slot[data-slot=lens]').click(); pg.wait_for_timeout(150)
    check('clique abre o seletor (não anexa escondido)', pg.locator('#slotPick.show .slot-opt').count() == 1, pg.locator('#slotPick.show .slot-opt').all_inner_texts())
    check('seletor mostra o preço', '120' in pg.locator('#slotPick .slot-opt').inner_text())
    pg.locator('#slotPick .slot-opt').first.click(); pg.wait_for_timeout(250)
    st = bench(pg)
    lens = [d for d in st['devices'] if d['type'] == 'lente']
    cab = [c for c in st['cables'] if c.get('slot')]
    check('lente vira equipamento real', len(lens) == 1, lens)
    check('lente liga na porta in-lente-1', bool(cab) and cab[0]['from']['uid'] == lens[0]['uid'] and cab[0]['from']['port'] == 'out-lente-1' and cab[0]['to']['port'] == 'in-lente-1', cab)
    check('custo sobe o preço da lente', '340' in pg.locator('#tot').inner_text() and '220' in tot0, f"{tot0} -> {pg.locator('#tot').inner_text()}")
    check('chip fica preenchido', cam.locator('.eq-slot.filled').count() == 1)
    cam.locator('.eq-slot.filled').click(); pg.wait_for_timeout(200)
    check('remover devolve o custo e o equipamento', '220' in pg.locator('#tot').inner_text() and not any(d['type'] == 'lente' for d in bench(pg)['devices']))
    # pilha só onde existe porta de pilha
    add(pg, 'cam-ptz'); add(pg, 'mic-sf')
    ptz = pg.locator('.dev[data-uid^="cam-ptz"]').first
    mic = pg.locator('.dev[data-uid^="mic-sf"]').first
    check('PTZ sem compartimento de pilha', ptz.locator('.eq-slot[data-slot=power]').count() == 0, ptz.locator('.eq-slot').all_inner_texts())
    check('mic sem fio com pilha', mic.locator('.eq-slot[data-slot=power]').count() == 1)
    mic.locator('.eq-slot[data-slot=power]').click(); pg.wait_for_timeout(100)
    pg.locator('#slotPick .slot-opt').first.click(); pg.wait_for_timeout(250)
    check('pilha liga o microfone sem fio', mic.locator('.warn').count() == 0 and any(c['to']['port'] == 'in-pilha-1' for c in bench(pg)['cables']))
    check('sem erro de página', not E, ' | '.join(E[:2]))
    pg.close()

    # ---------- 2. save antigo com sobreposição e acessórios legados ----------
    old = {'state': {'seq': 3, 'mistakes': 0, 'mistakeLog': [], 'cables': [], 'devices': [
        {'uid': 'cam-mirrorless#1', 'type': 'cam-mirrorless', 'x': 24, 'y': 24,
         'accessories': [{'slotId': 'lens', 'type': 'lente', 'uid': 'lente@cam-mirrorless#1'},
                         {'slotId': 'power', 'type': 'pilhas', 'uid': 'pilhas@cam-mirrorless#1'}]},
        {'uid': 'monitor#2', 'type': 'monitor', 'x': 24, 'y': 170}]}, 'seen': True}
    for w, h in ((1440, 900), (390, 844)):
        for lang in ('pt', 'en', 'es'):
            ctx = b.new_context(viewport={'width': w, 'height': h})
            ctx.add_init_script("localStorage.setItem('onair-idioma-v1',%s);localStorage.setItem('onair-bancada-f1-forum',%s);" % (json.dumps(lang), json.dumps(json.dumps(old))))
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(BASE + '/index.html'); pg.wait_for_timeout(500)
            pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
            st = bench(pg)
            check(f'{w}/{lang}: save antigo carrega sem sobreposição', not overlaps(pg), overlaps(pg))
            check(f'{w}/{lang}: acessório válido materializado e inválido descartado',
                  any(d['type'] == 'lente' for d in st['devices']) and not any(d['type'] == 'pilhas' for d in st['devices'])
                  and all('accessories' not in d for d in st['devices']))
            check(f'{w}/{lang}: sem erro de página', not errs, errs[:1])
            ctx.close()

    # ---------- 3. i18n es/en dos textos novos ----------
    for lang, title in (('es', 'Anexar accesorio compatible'), ('en', 'Attach compatible accessory')):
        ctx = b.new_context(viewport={'width': 1440, 'height': 900})
        ctx.add_init_script("localStorage.setItem('onair-idioma-v1',%s);" % json.dumps(lang))
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        open_phase(pg); add(pg, 'cam-mirrorless')
        cam = pg.locator('#board .dev', has=pg.locator('.eq-slots')).first
        check(f'{lang}: título do encaixe traduzido', cam.locator('.eq-slot[data-slot=mount]').get_attribute('title') == title, cam.locator('.eq-slot[data-slot=mount]').get_attribute('title'))
        cam.locator('.eq-slot[data-slot=lens]').click(); pg.wait_for_timeout(100)
        pg.locator('#slotPick .slot-opt').first.click(); pg.wait_for_timeout(200)
        check(f'{lang}: nome do acessório no idioma', ('Zoom lens' if lang == 'en' else 'Lente zoom') in cam.locator('.eq-slot.filled').inner_text(), cam.locator('.eq-slot.filled').inner_text())
        ctx.close()
    b.close()
print(f'\n{sum(R)}/{len(R)} verificações OK')
sys.exit(0 if all(R) else 1)
