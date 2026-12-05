"""QA de navegador das capas de fase.

Carrega as 12 capas do contato sheet num servidor HTTP local, confere que
naturalWidth/naturalHeight são reais, testa o grid em 390 px sem overflow e
exige console limpo. Não depende do servidor de homologação (porta fixa) e não
escreve evidências: o contato sheet é gerado por tools/covers/generate.py.

Uso: python tests/e2e/qa_covers.py
"""
import functools
import http.server
import os
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SHEET = 'homologacao/evidencias/covers-contato.png'

# Mesmas 12 fases representativas de CONTACT_IDS em tools/covers/generate.py.
IDS = [
    'f0-tutorial',
    'b1-gravacao',
    'f1-forum',
    'f3-culto',
    'f5-show',
    'f6-futsal',
    'f9-telejornal',
    'c1-esports',
    'c8-festival-led',
    'c17-casamento-externo',
    'c24-culto-natal',
    'c31-estudio-ptz-remoto',
]

RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def main():
    for phase_id in IDS:
        target = os.path.join(ROOT, 'assets', 'covers', f'{phase_id}.webp')
        if not os.path.isfile(target) or os.path.getsize(target) == 0:
            print(f'Capa ausente ou vazia: {target}')
            return 2
    if not os.path.isfile(os.path.join(ROOT, SHEET)):
        print(f'Contato sheet ausente: {SHEET}')
        return 2

    server = http.server.ThreadingHTTPServer(
        ('127.0.0.1', 0), functools.partial(QuietHandler, directory=ROOT)
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f'http://127.0.0.1:{server.server_address[1]}'

    figures = ''.join(
        f'<figure><img data-id="{phase_id}" '
        f'src="{base}/assets/covers/{phase_id}.webp" alt="Capa {phase_id}">'
        f'<figcaption>{phase_id}</figcaption></figure>'
        for phase_id in IDS
    )
    html = (
        '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<style>'
        '*{box-sizing:border-box}html,body{margin:0;padding:0;max-width:100%}'
        'body{font:14px sans-serif;background:#101215;color:#e9ecf1;padding:10px}'
        '#grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}'
        'figure{margin:0;min-width:0;max-width:100%}'
        'img{display:block;max-width:100%;height:auto}'
        'figure img{width:100%}'
        'figcaption{overflow-wrap:anywhere;font-size:11px}'
        '</style></head><body><main id="grid">' + figures + '</main>'
        f'<img id="sheet" src="{base}/{SHEET}" alt="Contato sheet"></body></html>'
    )

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 900})
            page.on('console', lambda msg: CONSOLE.append(msg.text) if msg.type == 'error' else None)
            page.on('pageerror', lambda err: CONSOLE.append(str(err)))
            page.set_content(html, wait_until='load')
            page.wait_for_function(
                "() => Array.from(document.querySelectorAll('img')).every(i => i.complete)",
                timeout=15000
            )

            loaded = page.evaluate(
                """() => Array.from(document.querySelectorAll('#grid img')).map(i => ({
                     id: i.dataset.id, w: i.naturalWidth, h: i.naturalHeight
                   }))"""
            )
            check('12 capas carregadas', len(loaded) == 12, f'{len(loaded)} imagens')
            check('naturalWidth > 0 em todas',
                  all(item['w'] > 0 for item in loaded),
                  ', '.join(f"{i['id']}={i['w']}" for i in loaded if not i['w'] > 0))
            check('dimensões naturais 1280x720',
                  all(item['w'] == 1280 and item['h'] == 720 for item in loaded),
                  ', '.join(f"{i['id']}={i['w']}x{i['h']}" for i in loaded
                            if i['w'] != 1280 or i['h'] != 720))

            sheet = page.evaluate(
                "() => { const i = document.getElementById('sheet');"
                "return {w: i.naturalWidth, h: i.naturalHeight}; }"
            )
            check('contato sheet carrega no navegador', sheet['w'] > 0 and sheet['h'] > 0,
                  f"{sheet['w']}x{sheet['h']}")

            page.set_viewport_size({'width': 390, 'height': 844})
            page.wait_for_timeout(150)
            mobile = page.evaluate(
                """() => ({
                     viewport: window.innerWidth,
                     scroll: document.documentElement.scrollWidth,
                     body: document.body.scrollWidth,
                     worst: Math.max(...Array.from(document.querySelectorAll('figure'))
                       .map(f => Math.round(f.getBoundingClientRect().right)))
                   })"""
            )
            check('mobile 390 sem overflow horizontal',
                  mobile['viewport'] == 390 and mobile['scroll'] <= 390
                  and mobile['body'] <= 390 and mobile['worst'] <= 390,
                  f"viewport={mobile['viewport']} scroll={mobile['scroll']} "
                  f"body={mobile['body']} right={mobile['worst']}")

            check('console limpo', not CONSOLE, ' | '.join(CONSOLE[:3]))
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    failed = [item for item in RESULTS if not item[0]]
    print(f'\n{len(RESULTS) - len(failed)}/{len(RESULTS)} verificações OK')
    return 1 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
