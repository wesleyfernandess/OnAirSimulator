import os, sys
from playwright.sync_api import sync_playwright

# Servidor de homologação: suba `python -m http.server 8080` na raiz do repo
# (ou aponte QA_BASE/QA_PORT para outro endereço). Não depende de homologacao/server.port.
BASE = os.environ.get('QA_BASE') or f"http://127.0.0.1:{os.environ.get('QA_PORT', '8080')}"
R, E = [], []

def check(n, c, i=''):
    R.append(bool(c)); print(('OK    ' if c else 'FALHA ') + n + (f'  [{i}]' if i else ''))

def timer_text(pg):
    return pg.inner_text('#assemblyTimer').strip()

def timer_seconds(pg):
    clock = timer_text(pg).split()[-1]
    parts = [int(x) for x in clock.split(':')]
    return sum(v * 60 ** (len(parts) - 1 - i) for i, v in enumerate(parts))

def timer_box(pg):
    return pg.locator('#assemblyTimer').bounding_box()

def set_lang(pg, code):
    pg.evaluate(
        "code => { const s = document.getElementById('lang'); s.value = code;"
        " s.dispatchEvent(new Event('change', { bubbles: true })); }", code)
    pg.wait_for_timeout(700)

def open_phase(pg, phase='f1-forum'):
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")
    pg.evaluate("id => document.querySelector(`[data-play=${id}]`)?.click()", phase); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(300)

def add_item(pg, item='cam-fixa'):
    pg.locator(f'#cat .item[data-add={item}]').first.click()

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    pg.on('pageerror', lambda e: E.append(str(e)))

    # Carreira alta para destravar a Fase 2 na troca de fase (save v3 normalizado pelo app).
    pg.goto(BASE + '/index.html'); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({ version: 3, xp: 2000, money: 0, cards: 1, phases: {} }))")
    open_phase(pg)

    # 1. Layout: cronômetro no cabeçalho, dentro da tela, sem empurrar a página.
    box = timer_box(pg)
    header = pg.evaluate("document.querySelector('header.top').getBoundingClientRect().bottom")
    check('cronometro no topo (header) e dentro da tela',
          box is not None and box['y'] >= 0 and box['y'] + box['height'] <= 900 and box['y'] + box['height'] <= header + 1,
          str(box))
    check('cronometro comeca em 00:00', timer_seconds(pg) == 0, timer_text(pg))

    # 2. Inicia ao montar e persiste ao recarregar.
    add_item(pg); pg.wait_for_timeout(1600)
    started = timer_seconds(pg)
    check('cronometro inicia ao montar', started >= 1, timer_text(pg))

    pg.wait_for_timeout(1200)
    pg.reload(); pg.wait_for_timeout(700)
    reloaded = timer_seconds(pg)
    check('recarregar mantem o tempo andado', reloaded >= started and reloaded > 0, f'{started}s -> {reloaded}s')

    add_item(pg); pg.wait_for_timeout(1600)
    resumed = timer_seconds(pg)
    check('montar depois do reload retoma de onde parou', resumed > reloaded, f'{reloaded}s -> {resumed}s')

    # 3. Teste reprovado não grava recorde; editar retoma a contagem.
    pg.evaluate("document.getElementById('bTest')?.click()"); pg.wait_for_timeout(1900)
    stopped = timer_seconds(pg); pg.wait_for_timeout(700)
    check('cronometro para no teste', stopped == timer_seconds(pg), timer_text(pg))
    saved = pg.evaluate("localStorage.getItem('onair-montagem-record-v1')")
    check('teste reprovado nao grava recorde', saved in (None, '{}'), saved)
    pg.evaluate("document.getElementById('rClose')?.click()"); pg.wait_for_timeout(200)
    add_item(pg); pg.wait_for_timeout(1600)
    check('editar depois do teste nao zera', timer_seconds(pg) > stopped, f'{stopped}s -> {timer_seconds(pg)}s')

    # 4. Resultado aprovado (solução de referência do próprio app) grava o recorde uma vez.
    pg.evaluate("""(async () => {
      const mod = await import('./src/data/solutions.js');
      const ref = mod.referenceF1();
      const devices = ref.devices.map((d, i) => ({ ...d, x: 24 + (i % 4) * 230, y: 24 + Math.floor(i / 4) * 150 }));
      const state = { seq: devices.length, mistakes: 0, mistakeLog: [], cables: ref.cables, devices };
      localStorage.setItem('onair-bancada-f1-forum', JSON.stringify({ state, seen: true, difficulty: 'normal' }));
    })()""")
    pg.reload(); pg.wait_for_timeout(700)
    before_success = timer_seconds(pg)
    pg.evaluate("document.getElementById('bTest')?.click()"); pg.wait_for_timeout(2200)
    shown = pg.evaluate("document.getElementById('result').classList.contains('show')")
    record = pg.evaluate("JSON.parse(localStorage.getItem('onair-montagem-record-v1') || '{}')")
    best = ((record.get('phases') or {}).get('f1-forum') or {}).get('bestMs')
    check('resultado aprovado abre a tela de resultado', shown)
    check('resultado aprovado grava o recorde da fase', isinstance(best, (int, float)) and best > 0, f'bestMs={best} (tempo {before_success}s)')
    frozen = timer_seconds(pg); pg.wait_for_timeout(700)
    check('cronometro encerrado depois do resultado', frozen == timer_seconds(pg), timer_text(pg))

    # 5. Recomeçar zera o cronômetro e mantém o recorde.
    pg.evaluate("document.getElementById('rClose')?.click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bReset')?.click()"); pg.wait_for_timeout(400)
    check('recomecar zera o cronometro', timer_seconds(pg) == 0, timer_text(pg))
    kept = pg.evaluate("JSON.parse(localStorage.getItem('onair-montagem-record-v1') || '{}')")
    check('recomecar nao apaga o recorde', ((kept.get('phases') or {}).get('f1-forum') or {}).get('bestMs') == best)

    # 6. Troca de fase: cada fase tem o próprio tempo.
    add_item(pg); pg.wait_for_timeout(1700)
    f1_time = timer_seconds(pg)
    check('nova montagem depois do recomecar inicia do zero', f1_time >= 1, timer_text(pg))
    pg.evaluate("document.getElementById('bFases')?.click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-play=f2-podcast]')?.click()"); pg.wait_for_timeout(500)
    pg.evaluate("document.getElementById('bStart')?.click()"); pg.wait_for_timeout(300)
    check('trocar de fase troca o cronometro', timer_seconds(pg) == 0 and pg.evaluate("document.getElementById('phase').textContent").strip() != '', timer_text(pg))
    pg.evaluate("document.getElementById('bFases')?.click()"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-play=f1-forum]')?.click()"); pg.wait_for_timeout(500)
    check('voltar para a fase restaura o tempo dela', timer_seconds(pg) >= f1_time, f'{f1_time}s -> {timer_seconds(pg)}s')

    # 7. Idiomas no desktop: rótulo traduzido sem quebrar o layout.
    labels = {}
    for code in ('en', 'es', 'pt'):
        set_lang(pg, code)
        labels[code] = pg.inner_text('#assemblyTimer .lbl').strip()
    check('rotulo do cronometro em pt/en/es', labels == {'en': 'Assembly', 'es': 'Montaje', 'pt': 'Montagem'}, str(labels))
    check('sem estouro horizontal no desktop', pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))

    # 8. Celular (390 px): visível, rótulo escondido, sem quebra em pt/en/es.
    mob = b.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    mob.on('pageerror', lambda e: E.append(str(e)))
    mob.goto(BASE + '/index.html'); mob.wait_for_timeout(600)
    mbox = timer_box(mob)
    check('cronometro visivel no celular', mbox is not None and mbox['y'] >= 0 and mbox['x'] >= 0 and mbox['x'] + mbox['width'] <= 390 and mbox['y'] + mbox['height'] <= 844, str(mbox))
    mob_ok, mob_i = True, []
    for code in ('pt', 'en', 'es'):
        set_lang(mob, code)
        hidden = mob.evaluate("getComputedStyle(document.querySelector('#assemblyTimer .lbl')).display === 'none'")
        no_overflow = mob.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        aria = mob.get_attribute('#assemblyTimer', 'aria-label') or ''
        mob_ok = mob_ok and hidden and no_overflow and any(w in aria for w in ('Montagem', 'Assembly', 'Montaje'))
        mob_i.append(f'{code}: lbl-hidden={hidden} overflow={not no_overflow} aria={aria!r}')
    check('celular sem quebra em pt/en/es', mob_ok, ' | '.join(mob_i))

    check('sem erro de pagina', not E, ' | '.join(E[:2]))
    b.close()

print(f'\n{sum(R)}/{len(R)} verificacoes OK')
sys.exit(0 if all(R) else 1)
