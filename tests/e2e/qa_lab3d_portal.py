"""QA Playwright do portal interativo lab-3d.html (desktop 1440x900 e mobile 390x844)."""
import os, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'docs', 'lab-3d', 'evidencias')
os.makedirs(OUT, exist_ok=True)

with socket.socket() as s:
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]

srv = subprocess.Popen(
    [sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'],
    cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
)
time.sleep(0.5)
base = f'http://127.0.0.1:{port}'
errors = []
checks = []

def check(name, cond, info=''):
    checks.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))

try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        # Desktop 1440x900
        ctx = br.new_context(viewport={'width': 1440, 'height': 900})
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.goto(f'{base}/lab-3d.html')
        pg.wait_for_selector('#studio-host canvas')
        pg.wait_for_timeout(450)
        ov_desk = pg.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check('01 · portal desktop sem overflow horizontal', ov_desk <= 0, f'overflow={ov_desk}')
        pg.screenshot(path=os.path.join(OUT, 'lab3d-portal-desktop.png'))

        # Trocar PGM para CAM 2 e verificar estado sincronizado
        pg.click('[data-lab-action="pgm-cam2"]')
        pg.wait_for_timeout(200)
        stats_cam2 = pg.locator('[data-lab-stats]').text_content()
        check('02 · botão PGM CAM 2 atualiza monitor 3D', 'Câmera B' in stats_cam2, stats_cam2)

        # Cortar Régua B (apaga key light e monitor) e religar
        pg.click('[data-lab-action="toggle-strip2"]')
        pg.wait_for_timeout(200)
        key_off = pg.evaluate("() => window.__LAB3D.studioCtrl.getSnapshot().devices.find(d => d.uid === 'light-key-01').active")
        check('03 · cortar Régua B desliga luz principal no 3D', key_off is False, f'light-key-01.active={key_off}')
        pg.click('[data-lab-action="toggle-strip2"]')
        pg.wait_for_timeout(200)

        # Simular imprevisto, verificar rastreador de sinal e recuperar
        pg.click('[data-lab-action="incident"]')
        pg.wait_for_timeout(200)
        chain_err = pg.locator('[data-lab-chain] .lab-hop.err').count()
        check('03b · simulador de imprevisto sinaliza falha na cadeia de sinal', chain_err >= 1, f'erros={chain_err}')
        pg.click('[data-lab-action="recover"]')
        pg.wait_for_timeout(200)
        chain_ok = pg.locator('[data-lab-chain] .lab-hop.ok').count()
        check('03c · recuperar tudo restaura os 5 elos da cadeia de sinal', chain_ok == 5, f'ok={chain_ok}')

        # Seletor de idioma PT -> EN -> PT
        pg.select_option('[data-lab-lang]', 'en')
        en_lbl = pg.locator('[data-lab-tab="studio"]').text_content()
        pg.select_option('[data-lab-lang]', 'pt')
        check('03d · seletor de idioma traduz interface (PT/EN/ES)', en_lbl == '3D Podcast Studio', en_lbl)

        # Aba Estádio 3D
        pg.click('[data-lab-tab="stadium"]')
        pg.wait_for_selector('#stadium-host [data-st3d="program"]')
        pg.wait_for_timeout(500)
        st_cams = pg.locator('#stadium-host [data-st3d="cam-canvas"]').count()
        check('04 · aba Estádio monta 8 câmeras sob demanda', st_cams == 8, f'câmeras={st_cams}')

        # Aba Kit & Manifesto
        pg.click('[data-lab-tab="kit"]')
        pg.wait_for_timeout(200)
        kit_cards = pg.locator('#kit-host .lab-card').count()
        kit_rows = pg.locator('#kit-host tbody tr').count()
        check('05 · aba Kit & Manifesto lista 4 blueprints e 19 assets', kit_cards == 4 and kit_rows >= 19, f'cards={kit_cards}, rows={kit_rows}')
        ctx.close()

        # Mobile 390x844
        mctx = br.new_context(viewport={'width': 390, 'height': 844})
        mpg = mctx.new_page()
        mpg.on('pageerror', lambda e: errors.append(str(e)))
        mpg.goto(f'{base}/lab-3d.html')
        mpg.wait_for_selector('#studio-host canvas')
        mpg.wait_for_timeout(450)
        ov_mob = mpg.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check('06 · portal mobile 390 px sem overflow horizontal', ov_mob <= 0, f'overflow={ov_mob}')
        mpg.screenshot(path=os.path.join(OUT, 'lab3d-portal-mobile-390.png'))
        mctx.close()

        check('07 · zero erros de console ou página no portal', len(errors) == 0, str(errors))
        br.close()
finally:
    srv.terminate()

passed = sum(1 for ok, _, _ in checks if ok)
print(f'\n{passed}/{len(checks)} verificações OK')
sys.exit(0 if passed == len(checks) else 1)
