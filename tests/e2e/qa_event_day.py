"""QA Playwright do dia do evento (issue #17) pela interface real.

INTERAÇÃO REAL:
  - servidor HTTP próprio em 127.0.0.1:8878 servindo o repositório (encerrado no fim);
  - app aberto no Chromium, Fase 1 jogada pela UI: responder mensagens, recarregar,
    trocar de idioma (pt/en) e responder no layout de celular (390 px);
  - erros de página observados pelo Playwright.

INJEÇÃO (estado controlado, marcado nos checks):
  - save antigo (sem o campo `event`) gravado no localStorage;
  - setup de referência da Fase 1 + dia respondido gravados no localStorage para
    provar a satisfação no resultado do teste.

Nada é alterado no repositório: as capturas vão para qa_evidencias/.
"""

import functools
import http.server
import os
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'qa_evidencias')
PORT = 8878
os.makedirs(OUT, exist_ok=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


handler = functools.partial(Handler, directory=ROOT)
socketserver.TCPServer.allow_reuse_address = True
server = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{PORT}'

R, E = [], []
before_desktop = after_desktop = before_mobile = after_mobile = None


def check(kind, name, condition, detail=''):
    R.append(bool(condition))
    print(('OK    ' if condition else 'FALHA ') + f'[{kind}] ' + name + (f'  [{detail}]' if detail else ''))


def shot(page, name):
    path = os.path.join(OUT, name)
    page.screenshot(path=path, full_page=False)
    return path


def sat(page):
    bars = page.locator('#evBars .edbar .bar')
    return [int(bars.nth(i).get_attribute('aria-valuenow')) for i in range(bars.count())]


def progress(page):
    return page.locator('#evProg').inner_text()


def current_message(page):
    return page.locator('#evMsg').inner_text()


def answer(page, index=0):
    page.locator('#evOpts .evopt').nth(index).click()


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
        page.on('pageerror', lambda error: E.append(str(error)))

        # --- Fase 1 pela UI (desktop 1440x900) ---
        page.goto(BASE + '/index.html')
        page.click('[data-play="f1-forum"]')
        page.click('#bStart')
        page.locator('#evday').scroll_into_view_if_needed()

        check('REAL', 'painel do dia aparece na Fase 1', page.locator('#evday').is_visible())
        check('REAL', 'título traduzido (pt)', page.locator('#evday .edhd b').inner_text() == 'Dia do evento')
        check('REAL', 'começa em 0 de 6', progress(page) == '0 de 6', progress(page))
        check('REAL', 'satisfação inicial 50/50', sat(page) == [50, 50], str(sat(page)))
        first_pt = current_message(page)
        check('REAL', 'primeira mensagem do banco', 'almoço' in first_pt.lower(), first_pt[:60])
        before_desktop = shot(page, 'event-day-desktop-antes.png')

        answer(page)  # 12h, como combinado
        check('REAL', 'resposta sobe a satisfação da equipe', sat(page) == [50, 56], str(sat(page)))
        check('REAL', 'avança para 1 de 6', progress(page) == '1 de 6', progress(page))
        check('REAL', 'mostra a consequência da última decisão', 'almoçou' in page.locator('#evLast').inner_text(), page.locator('#evLast').inner_text()[:70])

        answer(page)  # 14h, no horário
        check('REAL', 'segunda resposta sobe a satisfação do cliente', sat(page) == [56, 57], str(sat(page)))
        check('REAL', 'avança para 2 de 6', progress(page) == '2 de 6', progress(page))

        # --- reload mantém (save da bancada) ---
        page.reload()
        page.locator('#evday').scroll_into_view_if_needed()
        check('REAL', 'reload mantém satisfação', sat(page) == [56, 57], str(sat(page)))
        check('REAL', 'reload mantém progresso', progress(page) == '2 de 6', progress(page))
        check('REAL', 'reload mantém a mensagem atual', 'TV de retorno' in current_message(page), current_message(page)[:60])
        after_desktop = shot(page, 'event-day-desktop-depois.png')

        # --- idioma (en) traduz o painel e os dados ---
        page.select_option('#lang', 'en')
        english = page.evaluate("""async () => {
          const { EVENT_MESSAGES } = await import('/src/data/eventos.js');
          return EVENT_MESSAGES[2].message.en;
        }""")
        check('REAL', 'en: título do painel', page.locator('#evday .edhd b').inner_text() == 'Event day')
        check('REAL', 'en: progresso', progress(page) == '2 of 6', progress(page))
        check('REAL', 'en: mensagem do banco traduzida', current_message(page) == english, current_message(page)[:60])
        page.select_option('#lang', 'pt')
        check('REAL', 'volta ao pt sem perder o estado', progress(page) == '2 de 6' and sat(page) == [56, 57])

        # --- celular (390 px) ---
        page.set_viewport_size({'width': 390, 'height': 844})
        page.reload()
        page.locator('#evday').scroll_into_view_if_needed()
        check('REAL', '390 px: painel presente', page.locator('#evday').is_visible())
        check('REAL', '390 px: estado mantido no reload', sat(page) == [56, 57] and progress(page) == '2 de 6', f'{sat(page)} {progress(page)}')
        before_mobile = shot(page, 'event-day-mobile-antes.png')
        answer(page)  # atender a TV no prazo
        check('REAL', '390 px: resposta atualiza a satisfação', sat(page) == [64, 54], str(sat(page)))
        page.reload()
        page.locator('#evday').scroll_into_view_if_needed()
        check('REAL', '390 px: reload mantém a resposta nova', sat(page) == [64, 54] and progress(page) == '3 de 6', f'{sat(page)} {progress(page)}')
        after_mobile = shot(page, 'event-day-mobile-depois.png')

        # --- compatibilidade: save antigo sem o campo do dia ---
        page.evaluate("""() => {
          const key = 'onair-bancada-f1-forum';
          const raw = JSON.parse(localStorage.getItem(key));
          delete raw.state.event;
          localStorage.setItem(key, JSON.stringify(raw));
        }""")
        page.reload()
        page.locator('#evday').scroll_into_view_if_needed()
        check('INJEÇÃO', 'save antigo abre o dia do zero', sat(page) == [50, 50] and progress(page) == '0 de 6', f'{sat(page)} {progress(page)}')

        # --- satisfação no resultado do teste (setup de referência injetado) ---
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.evaluate("""async () => {
          const { REFERENCES } = await import('/src/data/solutions.js');
          const day = await import('/src/engine/event-day.js');
          const { EVENT_MESSAGES } = await import('/src/data/eventos.js');
          const ref = REFERENCES['f1-forum']();
          let event = day.createEventDayState();
          for (const m of EVENT_MESSAGES) event = day.answerMessage(event, m.options[0].id, EVENT_MESSAGES).state;
          const state = { ...ref, seq: ref.devices.length, mistakes: 0, mistakeLog: [], event };
          localStorage.setItem('onair-bancada-f1-forum', JSON.stringify({ state, seen: true, difficulty: 'normal' }));
          localStorage.setItem('onair-fase-atual', 'f1-forum');
        }""")
        page.reload()
        page.click('#bTest')
        page.wait_for_selector('#result.show', timeout=20000)
        day_text = page.locator('#result .rday').inner_text()
        expected = page.evaluate("""async () => {
          const { EVENT_MESSAGES } = await import('/src/data/eventos.js');
          const day = await import('/src/engine/event-day.js');
          let event = day.createEventDayState();
          for (const m of EVENT_MESSAGES) event = day.answerMessage(event, m.options[0].id, EVENT_MESSAGES).state;
          return day.satisfactionOf(event, EVENT_MESSAGES);
        }""")
        check('INJEÇÃO', 'resultado mostra a satisfação do dia', 'Dia do evento' in day_text and str(expected['client']) in day_text and str(expected['crew']) in day_text, day_text)
        check('INJEÇÃO', 'resultado mostra o XP ganho pela satisfação', 'XP' in day_text, day_text)
        shot(page, 'event-day-resultado.png')

        check('REAL', 'sem erro de página no navegador', not E, '; '.join(E[:3]))
        browser.close()
finally:
    server.shutdown()
    server.server_close()

print(f'\n{sum(R)}/{len(R)} checks OK')
print('Capturas: ' + ', '.join(os.path.basename(x) for x in [before_desktop, after_desktop, before_mobile, after_mobile] if x))
raise SystemExit(0 if all(R) else 1)
