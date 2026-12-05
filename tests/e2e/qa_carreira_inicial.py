"""QA da carreira inicial: A1 como primeiro contato, instrutor dinâmico, erro, conclusão,
persistência e promoção para Operador de montagem na A8.
Uso: python tests/e2e/qa_carreira_inicial.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def add(pg, term, item_id):
    pg.fill('#catQ', term)
    pg.wait_for_timeout(180)
    pg.click(f'#cat .item[data-add="{item_id}"]')
    pg.wait_for_timeout(220)
    pg.fill('#catQ', '')
    pg.wait_for_timeout(100)


def pair(pg, a, b):
    pg.click(a)
    pg.wait_for_timeout(100)
    pg.click(b)
    pg.wait_for_timeout(140)


def open_phase(pg, phase_id):
    pg.evaluate("document.getElementById('bFases').click()")
    pg.wait_for_selector('#fases.show')
    pg.wait_for_timeout(250)
    pg.evaluate(f"document.querySelector('[data-play=\"{phase_id}\"]').click()")
    pg.wait_for_selector('#brief.show')
    pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('bStart').click()")
    pg.wait_for_timeout(300)


INTRO = ['f0-tutorial', 'f0-02-energia', 'f0-03-imagem', 'f0-04-audio',
         'f0-05-conversor', 'f0-06-captura', 'f0-07-transmissao']

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(700)

    check('tela inicial abre a campanha', page.locator('#fases.show').count() == 1)
    fases = page.inner_text('#fasesBody')
    check('capítulo Assistente de montagem aparece primeiro',
          'Assistente de montagem' in fases and fases.index('Assistente de montagem') < fases.index('Fundamentos'))
    check('A1 aparece como primeira fase', 'Conhecendo a bancada' in fases)
    check('fórum não é mais o primeiro contato', 'Conclua B2' in fases)
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-fases.png'), full_page=True)

    page.evaluate("document.querySelector('[data-play=\"f0-tutorial\"]').click()")
    page.wait_for_selector('#brief.show')
    brief = page.inner_text('#brief')
    check('briefing fala em treinamento guiado', 'Treinamento guiado' in brief)
    check('briefing apresenta o instrutor', 'Passo a passo do primeiro dia' in brief)
    check('briefing explica que a A1 é local', 'não há transmissão nem internet' in brief.lower())
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-briefing.png'), full_page=True)
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(350)

    check('A1 entra na bancada', 'A1' in page.inner_text('#phase'))
    check('dificuldade travada no treinamento', page.eval_on_selector('#bDiff', 'el => el.disabled'))
    check('botão chama conferência, não transmissão', 'Conferir etapa' in page.inner_text('#bTest'))
    check('instrutor contextual aparece', page.is_visible('#coach') and 'Câmera na bancada' in page.inner_text('#coach'))
    check('catálogo destaca o próximo equipamento', page.locator('#cat .coach-pick').count() >= 1)
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-a1-coach.png'), full_page=True)

    add(page, 'lente fixa', 'cam-fixa')
    add(page, 'Tripé de vídeo', 'tripe')
    add(page, 'Monitor 24', 'monitor')

    # Erro de treinamento: saída de energia na saída SDI da câmera. Não pode virar cabo.
    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-1"]', '[data-uid^="cam-fixa#"][data-port="out-sdi-1"]')
    check('conexão errada recebe feedback', page.locator('#toast.err').count() == 1)
    check('erro de treinamento é registrado, sem travar a etapa',
          '1' in page.inner_text('#mist').split(':')[-1])
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-a1-erro.png'))

    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-1"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-2"]', '[data-uid^="monitor#"][data-port="in-ac-1"]')

    check('checklist da A1 fecha em 4/4', page.inner_text('#reqCount').strip() == '4/4')
    check('instrutor confirma bancada pronta', 'bancada pronta' in page.inner_text('#coach').lower())
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(300)
    res = page.inner_text('#resBody')
    check('A1 conclui como etapa', 'Etapa concluída!' in res and 'No ar!' not in res)
    check('A1 não promove ainda', 'Promovido a' not in res)
    check('A2 é liberada', 'A2 · Ligando a câmera' in res)
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-a1-concluida.png'), full_page=True)

    page.evaluate("document.querySelector('#rClose').click()")
    page.wait_for_timeout(200)
    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(250)
    check('A2 tem botão de jogar', page.locator('[data-play="f0-02-energia"]').count() == 1)
    check('A3 ainda está bloqueada', 'Conclua A2' in page.inner_text('#fasesBody'))
    check('fórum continua bloqueado', 'Conclua B2' in page.inner_text('#fasesBody'))

    # Persistência: recarrega e a A1 continua na bancada com o checklist salvo.
    page.evaluate("document.getElementById('fClose').click()")
    page.wait_for_timeout(200)
    page.reload()
    page.wait_for_timeout(700)
    check('A1 retoma depois de recarregar', 'A1' in page.inner_text('#phase'))
    check('checklist salvo volta 4/4', page.inner_text('#reqCount').strip() == '4/4')

    # Para testar a promoção sem repetir as oito montagens, a carreira é semeada com A1–A7.
    career = {'version': 2, 'xp': 0, 'money': 0, 'cards': 1,
              'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in INTRO}}
    page.evaluate("""(c) => {
        localStorage.setItem('onair-carreira-v1', JSON.stringify(c));
        localStorage.setItem('onair-fase-atual', 'f0-08-avaliacao');
    }""", career)
    page.reload()
    page.wait_for_timeout(700)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(300)
    check('A8 carrega como avaliação', 'A8' in page.inner_text('#phase'))
    check('A8 pede transmissão', 'Testar transmissão' in page.inner_text('#bTest'))

    add(page, 'Computador de produção', 'pc')
    add(page, 'lente fixa', 'cam-fixa')
    add(page, 'Captura USB', 'cap-usb')
    add(page, 'Tripé de vídeo', 'tripe')
    add(page, 'Monitor 24', 'monitor')
    add(page, 'Mesa de som 8', 'mesa-som')
    add(page, 'Microfone com fio', 'mic-fio')
    add(page, 'Régua de energia', 'regua')

    pair(page, '[data-uid^="local-tomada#"][data-port="out-ac-1"]', '[data-uid^="regua#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-1"]', '[data-uid^="pc#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-2"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-3"]', '[data-uid^="monitor#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="regua#"][data-port="out-ac-4"]', '[data-uid^="mesa-som#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid^="cap-usb#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="cap-usb#"][data-port="out-usb-1"]', '[data-uid^="pc#"][data-port="in-usb-1"]')
    pair(page, '[data-uid^="pc#"][data-port="out-hdmi-1"]', '[data-uid^="monitor#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="mic-fio#"][data-port="out-xlr-1"]', '[data-uid^="mesa-som#"][data-port="in-xlr-1"]')
    pair(page, '[data-uid^="mesa-som#"][data-port="out-usb-1"]', '[data-uid^="pc#"][data-port="in-usb-2"]')
    pair(page, '[data-uid^="pc#"][data-port="out-rj45-1"]', '[data-uid^="local-internet#"][data-port="in-rj45-1"]')

    check('checklist da A8 fecha em 7/7', page.inner_text('#reqCount').strip() == '7/7')
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(350)
    res = page.inner_text('#resBody')
    check('A8 conclui', 'Etapa concluída!' in res)
    check('promoção para Operador de montagem', 'Promovido a Operador de montagem' in res)
    check('competências do primeiro dia listadas', 'Competências do primeiro dia' in res)
    check('B1 é liberada depois da avaliação', 'B1 · Gravando um podcast' in res)
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-promocao.png'), full_page=True)
    check('cabeçalho atualiza o cargo', page.get_attribute('#bCareer', 'title') == 'Operador de montagem')

    page.evaluate("document.querySelector('#rClose').click()")
    page.wait_for_timeout(200)
    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_selector('#fases.show')
    page.wait_for_timeout(300)
    check('B1 ganha botão de jogar', page.locator('[data-play="b1-gravacao"]').count() == 1)
    check('capítulo Operador de montagem aparece', 'Operador de montagem' in page.inner_text('#fasesBody'))
    check('F1 continua bloqueada até a B2', 'Conclua B2' in page.inner_text('#fasesBody'))
    page.screenshot(path=os.path.join(OUT, 'carreira-inicial-f1-liberada.png'), full_page=True)

    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
