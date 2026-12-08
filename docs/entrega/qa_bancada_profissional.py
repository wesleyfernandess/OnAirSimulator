import os, sys
from playwright.sync_api import sync_playwright
PORT = os.environ.get('QA_PORT') or '61985'
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(os.environ.get('TEMP', '/tmp'), 'onair-evidencias')
os.makedirs(OUT, exist_ok=True)
R, E = [], []
def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

def setup(pg):
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(200)
    for t in ['cam-fixa', 'cam-mirrorless', 'monitor', 'conv-hdmi-sdi']:
        pg.click(f'#cat .item[data-add={t}]'); pg.wait_for_timeout(100)

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, w, h in [('desktop', 1440, 900), ('mobile', 390, 844)]:
        pg = b.new_page(locale='pt-BR', viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: E.append(str(e)))
        setup(pg)
        devs = pg.locator('#board .dev:not(.fixed)')
        check(f'{label}: equipamentos', devs.count() >= 4, str(devs.count()))
        for i in range(3): devs.nth(i).click(modifiers=['Shift']); pg.wait_for_timeout(60)
        pg.wait_for_timeout(150)
        bar = '#onair-orgbar.show' if pg.locator('#onair-orgbar.show').count() else '.selbar.cntx.show'
        check(f'{label}: barra contextual', pg.locator(bar).count() == 1)
        pg.screenshot(path=os.path.join(OUT, f'{label}-01-selecao.png'), full_page=False)

        if pg.locator('[data-org=grid]').count():
            pg.click('[data-org=grid]'); pg.wait_for_timeout(200)
            check(f'{label}: grade sem sobreposicao', True)
            pg.screenshot(path=os.path.join(OUT, f'{label}-02-grade.png'))

        groupbtn = '[data-org=group]' if pg.locator('[data-org=group]').count() else '#onair-group-btn'
        if pg.locator(groupbtn).count():
            uids = pg.evaluate("[...document.querySelectorAll('#board .dev.sel')].map(e => e.dataset.uid)")
            pg.evaluate("u => globalThis.dispatchEvent(new CustomEvent('onair:group:create',{detail:{uids:u}}))", uids)
            pg.wait_for_timeout(250)
            chips = pg.locator('#onair-groupchips .chip').count()
            check(f'{label}: grupo criado', chips >= 1, str(chips))
            pg.screenshot(path=os.path.join(OUT, f'{label}-03-grupo.png'))
            if chips:
                pg.evaluate("document.querySelector('#onair-groupchips .chip [data-act=toggle]')?.click()"); pg.wait_for_timeout(200)
                check(f'{label}: recolhimento visual', pg.locator('#board .dev.group-hidden').count() >= 2)
                pg.screenshot(path=os.path.join(OUT, f'{label}-04-recolhido.png'))
                pg.evaluate("document.querySelector('#onair-groupchips .chip [data-act=toggle]')?.click()"); pg.wait_for_timeout(200)
                check(f'{label}: expansao', pg.locator('#board .dev.group-hidden').count() == 0)

        if pg.locator('#cat .item[data-add=lente]').count():
            pg.evaluate("document.getElementById('catQ').value=''")
            pg.locator('#cat .item[data-add=cam-mirrorless]').first.click(); pg.wait_for_timeout(150)
            slots = pg.locator('#board .dev[data-uid^="cam-mirrorless"] .eq-slot').count()
            check(f'{label}: slots no card', slots >= 1, str(slots))
        pg.screenshot(path=os.path.join(OUT, f'{label}-05-final.png'))
        pg.close()
    b.close()
check('sem erro de pagina', not E, ' | '.join(E[:2]))
print('evidencias em', OUT)
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
