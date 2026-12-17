import os, sys
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
PORT=os.environ.get('QA_PORT') or open(os.path.join(ROOT,'homologacao','server.port'),encoding='utf-8').read().strip()
BASE=f'http://127.0.0.1:{PORT}'
R,E=[],[]
with sync_playwright() as p:
 b=p.chromium.launch(); pg=b.new_page(locale='pt-BR',viewport={'width':1440,'height':900})
 pg.on('pageerror', lambda e: E.append(str(e)))
 pg.goto(BASE+'/index.html'); pg.wait_for_timeout(400)
 pg.evaluate("document.querySelectorAll('.modal.show').forEach(m=>m.classList.remove('show'))")
 pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(200)
 pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(200)
 for item in ["tripe-estudio","tripe-transmissao","tripe-viagem","tripe-fluido-100"]:
  R.append(pg.locator(f'#cat .item[data-add={item}]').count()>=1); print(('OK    ' if R[-1] else 'FALHA ')+item)
 pg.evaluate("document.querySelector('#cat .item[data-add=tripe-estudio]')?.click()"); pg.wait_for_timeout(150)
 R.append(pg.locator('#board .dev').count()>=1); print(('OK    ' if R[-1] else 'FALHA ')+'adiciona na bancada')
 R.append(not E); print(('OK    ' if R[-1] else 'FALHA ')+'sem erro de pagina')
 b.close()
print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
