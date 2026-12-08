"""QA das fases F8-F10 no jogo real: cards, briefing, montagem pela UI e conclusão.
Uso: QA_PORT=<porta> python tests/e2e/qa_phases_f8_f10.py
"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

def add(pg, typ, tab='equip'):
    if tab == 'team':
        pg.evaluate("document.getElementById('tabTeam')?.click()"); pg.wait_for_timeout(60)
    else:
        pg.evaluate("document.getElementById('tabEquip')?.click()"); pg.wait_for_timeout(60)
    pg.evaluate("(t)=>document.querySelector('#cat .item[data-add='+t+']')?.click()", typ)
    pg.wait_for_timeout(45)

def uid(pg, typ, n=1):
    ids = pg.eval_on_selector_all('#board .dev', 'els=>els.map(e=>e.dataset.uid)')
    hit = [u for u in ids if u.startswith(typ + '#')]
    return hit[n - 1] if len(hit) >= n else None

def connect(pg, au, ap, bu, bp):
    a = f'.port[data-uid="{au}"][data-port="{ap}"]'
    b = f'.port[data-uid="{bu}"][data-port="{bp}"]'
    if not pg.locator(a).count() or not pg.locator(b).count():
        return False
    pg.locator(a).dispatch_event('pointerdown', {'pointerId': 1, 'button': 0, 'clientX': 10, 'clientY': 10})
    pg.locator(a).dispatch_event('pointerup', {'pointerId': 1, 'button': 0, 'clientX': 10, 'clientY': 10})
    pg.locator(b).dispatch_event('pointerdown', {'pointerId': 1, 'button': 0, 'clientX': 20, 'clientY': 20})
    pg.wait_for_timeout(25)
    return True

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: E.append(str(e)))
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:2,xp:12000,money:0,cards:1,phases:{}}))")
    pg.reload(); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'))")
    pg.evaluate("document.getElementById('bFases')?.click()"); pg.wait_for_timeout(200)
    fases = pg.inner_text('#fasesBody') or ''
    check('F8 no card', 'Câmara Municipal' in fases)
    check('F9 no card', 'Telejornal' in fases)
    check('F10 no card', 'Debate eleitoral' in fases)
    for pid in ['f8-camara', 'f9-telejornal', 'f10-debate']:
        check(f'{pid} jogável', pg.locator(f'[data-play={pid}]').count() == 1)
    pg.screenshot(path=os.path.join(ROOT, 'homologacao-evidencias-f8f10-fases.png'), full_page=True)

    # Montagem real da F8 pela interface.
    pg.evaluate("document.querySelector('[data-play=f8-camara]')?.click()"); pg.wait_for_timeout(200)
    check('F8 abre briefing', 'Câmara Municipal' in (pg.inner_text('#brief') or ''))
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(250)
    for t in ['local-internet', 'cam-fixa', 'cam-ptz', 'mesa-som', 'mic-fio', 'mic-fio', 'mic-fio',
              'mic-pulpito', 'pc', 'cap-sdi', 'monitor', 'gravador-sdi', 'regua', 'tripe', 'tripe']:
        add(pg, t)
    add(pg, 'operador', 'team')
    dev = {t: uid(pg, t, 1) for t in ['local-tomada', 'local-internet', 'cam-fixa', 'cam-ptz', 'mesa-som',
           'pc', 'cap-sdi', 'monitor', 'gravador-sdi', 'regua', 'operador']}
    mics = [uid(pg, 'mic-fio', i) for i in (1, 2, 3)]
    check('equipamentos na bancada pela UI', all(dev.values()) and all(mics) and uid(pg, 'tripe', 2))
    tom, reg = dev['local-tomada'], dev['regua']
    links = [
        (tom, 'out-ac-1', reg, 'in-ac-1'),
        (tom, 'out-ac-2', dev['cam-fixa'], 'in-ac-1'),
        (tom, 'out-ac-3', dev['cam-ptz'], 'in-ac-1'),
        (reg, 'out-ac-1', dev['pc'], 'in-ac-1'),
        (reg, 'out-ac-2', dev['mesa-som'], 'in-ac-1'),
        (reg, 'out-ac-3', dev['monitor'], 'in-ac-1'),
        (reg, 'out-ac-4', dev['gravador-sdi'], 'in-ac-1'),
        (dev['cam-fixa'], 'out-sdi-1', dev['cap-sdi'], 'in-sdi-1'),
        (dev['cam-ptz'], 'out-sdi-1', dev['cap-sdi'], 'in-sdi-2'),
        (dev['cap-sdi'], 'out-pcie-1', dev['pc'], 'in-pcie-1'),
        (mics[0], 'out-xlr-1', dev['mesa-som'], 'in-xlr-1'),
        (mics[1], 'out-xlr-1', dev['mesa-som'], 'in-xlr-2'),
        (mics[2], 'out-xlr-1', dev['mesa-som'], 'in-xlr-3'),
        (uid(pg, 'mic-pulpito', 1), 'out-xlr-1', dev['mesa-som'], 'in-xlr-4'),
        (dev['mesa-som'], 'out-usb-1', dev['pc'], 'in-usb-1'),
        (dev['pc'], 'out-hdmi-1', dev['monitor'], 'in-hdmi-1'),
        (dev['pc'], 'out-hdmi-2', dev['gravador-sdi'], 'in-hdmi-1'),
        (dev['pc'], 'out-rj45-1', dev['local-internet'], 'in-rj45-1'),
    ]
    ok_links = sum(1 for a, ap, c, cp in links if connect(pg, a, ap, c, cp))
    check('cabos ligados pela UI', ok_links == len(links), f'{ok_links}/{len(links)}')
    pg.screenshot(path=os.path.join(ROOT, 'homologacao-evidencias-f8f10-montagem.png'), full_page=True)
    pg.evaluate("document.getElementById('bTest')?.click()"); pg.wait_for_timeout(300)
    total = pg.locator('#reqs li').count()
    ok = pg.locator('#reqs li.ok').count()
    check('F8 requisitos aprovados na UI', total > 0 and ok == total, f'{ok}/{total}')
    check('sem erro de pagina', not E, ' | '.join(E[:2]))

    # Mobile: cards e briefing legíveis.
    mob = b.new_context(locale='pt-BR', viewport={'width': 390, 'height': 844}, is_mobile=True)
    mp = mob.new_page()
    mp.goto(BASE + '/index.html'); mp.wait_for_timeout(400)
    mp.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:2,xp:12000,money:0,cards:1,phases:{}}))")
    mp.reload(); mp.wait_for_timeout(500)
    mp.evaluate("document.getElementById('bFases')?.click()"); mp.wait_for_timeout(200)
    check('mobile: fases visíveis', mp.locator('[data-play=f8-camara]').count() == 1)
    mp.screenshot(path=os.path.join(ROOT, 'homologacao-evidencias-f8f10-mobile.png'), full_page=True)
    b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
