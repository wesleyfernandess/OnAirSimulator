"""QA da FRENTE FORMAÇÃO (P1): slides, quiz, coach guiado, erro não trava,
Modo Livre sem pontuação, house mix, mobile e console limpo.
Uso: python tests/e2e/qa_formacao.py (lê homologacao/server.port) ou QA_PORT=<porta>.
"""
import os, sys
from playwright.sync_api import sync_playwright
from _seed import seed_intro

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


SEARCH = {'cam-fixa': 'lente fixa', 'tripe': 'tripé de vídeo', 'switcher': 'mesa de corte 4'}


def add(pg, item_id):
    pg.fill('#catQ', SEARCH.get(item_id, item_id))
    pg.wait_for_timeout(160)
    pg.click(f'#cat .item[data-add="{item_id}"]')
    pg.wait_for_timeout(220)
    pg.fill('#catQ', '')
    pg.wait_for_timeout(120)


def pair(pg, a, b):
    pg.click(a)
    pg.wait_for_timeout(120)
    pg.click(b)
    pg.wait_for_timeout(180)


def open_phase(pg, phase_id, start=False):
    pg.evaluate("document.getElementById('bFases').click()")
    pg.wait_for_selector('#fases.show')
    pg.wait_for_timeout(200)
    pg.evaluate(f"document.querySelector('[data-play=\"{phase_id}\"]').click()")
    pg.wait_for_timeout(250)
    if start and pg.locator('#brief.show').count():
        pg.evaluate("document.getElementById('bStart').click()")
        pg.wait_for_timeout(180)


def answer_wrong(pg):
    q = pg.evaluate('window.OnAirQuiz.questions()[0]')
    wrong = (q['answer'] + 1) % len(q['options'])
    pg.evaluate(f"document.querySelector('#oqOptions [data-choice=\"{wrong}\"]').click()")
    pg.wait_for_selector('#oqExplain')
    return pg.inner_text('#oqExplain')


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed_intro(page)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(350)

    # 1 · terminologia e mapa de slides
    check('house mix aparece na bancada', 'house mix' in page.inner_text('#zones').lower())
    check('mapa SLIDES tem 12 equipamentos', page.evaluate('window.OnAirSlides.keys().length') == 12)

    open_phase(page, 'f0-tutorial')
    check('briefing A1 abre', page.locator('#brief.show').count() == 1)
    check('briefing mostra guia passo a passo', 'Guia do instrutor' in page.inner_text('#briefBody'))
    check('briefing oferece slides', page.locator('#brief [data-slides]').count() >= 2)

    # 2 · slides: abrem pelo briefing, 3–5 quadros, SVG local e vídeo reservado
    page.evaluate("document.querySelector('#brief [data-slides=\"camera\"]').click()")
    page.wait_for_selector('#onair-slides.show')
    frames = page.evaluate('window.OnAirSlides.frames()')
    check('slides abrem a partir do briefing', page.locator('#onair-slides.show').count() == 1)
    check('slide tem 3 a 5 quadros', 3 <= len(frames) <= 5, f'{len(frames)} quadros')
    check('quadro tem título, texto e desenho', all(f['title'] and f['text'] and f['draw'] for f in frames))
    check('desenho SVG aparece', page.locator('#oslDraw svg').count() == 1)
    check('espaço de vídeo mostra "vídeo em breve"', page.is_visible('#oslVideo') and 'vídeo em breve' in page.inner_text('#oslVideo').lower())
    first_title = page.inner_text('#oslFrameTitle')
    page.evaluate("document.getElementById('oslNext').click()")
    page.wait_for_timeout(120)
    check('navegação de quadros funciona', page.inner_text('#oslFrameTitle') != first_title)
    page.screenshot(path=os.path.join(OUT, 'formacao-slides-desktop.png'), full_page=True)
    page.evaluate("document.getElementById('oslClose').click()")
    page.wait_for_timeout(120)
    check('slides fecham sem travar o briefing', page.locator('#brief.show').count() == 1)

    # 3 · quiz: responde, explica o erro e segue em frente
    page.evaluate("document.getElementById('bStepQuiz').click()")
    page.wait_for_selector('#onair-quiz.show')
    qlist = page.evaluate('window.OnAirQuiz.questions()')
    check('quiz da etapa tem 3 a 5 perguntas', 3 <= len(qlist) <= 5, f'{len(qlist)} perguntas')
    explain = answer_wrong(page)
    check('quiz explica o erro', len(explain.strip()) > 10, explain[:60])
    check('quiz mostra a resposta correta', 'correta' in explain.lower())
    page.evaluate("document.getElementById('oqNext').click()")
    page.wait_for_timeout(150)
    check('erro não trava o quiz', page.evaluate('window.OnAirQuiz.questions()[1].id') != qlist[0]['id'])
    page.evaluate("document.getElementById('oqClose').click()")
    page.wait_for_timeout(120)

    # 4 · briefing guiado real: coach só avança com o motor
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(250)
    add(page, 'cam-fixa')
    check('A1: câmera adicionada', page.locator('[data-uid^="cam-fixa#"]').count() >= 1)

    # 4b · cronômetro: pausa por briefing/carreira, retomada e pausa por aba oculta (#12)
    page.wait_for_timeout(1100)
    t0 = page.evaluate('window.OnAirBench.timer.elapsedMs()')
    check('cronômetro correndo na bancada', page.evaluate('window.OnAirBench.timer.running()') and t0 > 400, f'{t0:.0f} ms')
    page.evaluate("document.getElementById('bCareer').click()")
    page.wait_for_selector('#career.show')
    check('carreira pausa o cronômetro', not page.evaluate('window.OnAirBench.timer.running()')
          and page.evaluate('window.OnAirBench.timer.pausedByModal()'))
    t1 = page.evaluate('window.OnAirBench.timer.elapsedMs()')
    page.wait_for_timeout(1200)
    t2 = page.evaluate('window.OnAirBench.timer.elapsedMs()')
    check('tempo congela com a carreira aberta', abs(t2 - t1) < 80, f'{t1:.0f} -> {t2:.0f} ms')
    page.evaluate("document.getElementById('cClose').click()")
    page.wait_for_timeout(150)
    check('cronômetro retoma ao fechar a carreira', page.evaluate('window.OnAirBench.timer.running()')
          and not page.evaluate('window.OnAirBench.timer.pausedByModal()'))
    t3 = page.evaluate('window.OnAirBench.timer.elapsedMs()')
    page.wait_for_timeout(800)
    check('tempo volta a correr após a carreira', page.evaluate('window.OnAirBench.timer.elapsedMs()') > t3 + 400)
    page.evaluate("document.getElementById('bBrief').click()")
    page.wait_for_selector('#brief.show')
    check('briefing pausa o cronômetro em andamento', not page.evaluate('window.OnAirBench.timer.running()')
          and page.evaluate('window.OnAirBench.timer.pausedByModal()'))
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(150)
    check('cronômetro retoma ao fechar o briefing', page.evaluate('window.OnAirBench.timer.running()')
          and not page.evaluate('window.OnAirBench.timer.pausedByModal()'))
    hidden_before = page.evaluate('window.OnAirBench.timer.hiddenMs()')
    page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))")
    check('aba oculta pausa sem virar pausa por modal', not page.evaluate('window.OnAirBench.timer.running()')
          and not page.evaluate('window.OnAirBench.timer.pausedByModal()'))
    page.wait_for_timeout(600)
    check('pausa por aba oculta é contabilizada', page.evaluate('window.OnAirBench.timer.hiddenMs()') > hidden_before)
    page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))")
    check('aba visível retoma o cronômetro', page.evaluate('window.OnAirBench.timer.running()'))

    add(page, 'tripe')
    check('A1: coach confirma os passos', 'pronta' in page.inner_text('#coach') or 'passo' in page.inner_text('#coach'))
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(150)
    check('A1 concluída no teste', 'Etapa concluída' in page.inner_text('#resBody'))
    check('resultado oferece quiz da etapa', page.locator('#rQuiz').count() == 1)
    page.evaluate("document.getElementById('rQuiz').click()")
    page.wait_for_selector('#onair-quiz.show')
    explain2 = answer_wrong(page)
    check('quiz pós-etapa explica o erro', len(explain2.strip()) > 10)
    check('competências salvas em onair-quiz-v1', page.evaluate("!!localStorage.getItem('onair-quiz-v1')"))
    page.evaluate("document.getElementById('oqClose').click()")
    page.evaluate("document.getElementById('rClose').click()")
    page.wait_for_timeout(180)

    # 5 · coach avança depois da conexão correta (A2)
    open_phase(page, 'f0-02-energia')
    page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(250)
    add(page, 'cam-fixa')
    before = page.inner_text('#coach')
    check('A2: coach no passo da energia', 'passo 2 de 3' in before, before[:70])
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-1"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    after = page.inner_text('#coach')
    check('coach avança após conexão correta', 'passo 3 de 3' in after, after[:70])
    check('nenhuma conexão automática', page.evaluate('window.OnAirBench.state.cables.length') == 1,
          str(page.evaluate('window.OnAirBench.state.cables.length')))

    # 6 · erro não trava: encaixe recusado mantém a bancada utilizável
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid="local-internet#2"][data-port="in-rj45-1"]')
    painel = page.locator('#connPanel')
    check('encaixe errado é recusado com diagnóstico', painel.is_visible() and 'motivo' in painel.inner_text().lower(),
          f"hidden={painel.get_attribute('hidden')} texto={painel.inner_text()[:60]!r}")
    check('banco não recebe o cabo recusado', page.evaluate('window.OnAirBench.state.cables.length') == 1)
    add(page, 'tripe')
    check('erro não trava o coach', 'pronta' in page.inner_text('#coach') or 'passo' in page.inner_text('#coach'))
    page.evaluate("document.getElementById('bFases').click()")
    page.wait_for_timeout(150)
    page.evaluate("document.querySelector('[data-play=\"f1-forum\"]').click()")
    page.wait_for_timeout(250)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
    page.wait_for_timeout(200)

    # 7 · Modo Livre não pontua
    career_before = page.evaluate("localStorage.getItem('onair-carreira-v1')")
    page.evaluate("document.getElementById('bSandbox').click()")
    page.wait_for_selector('#sandbox.show')
    page.evaluate("document.querySelector('#sStart').click()")
    page.wait_for_timeout(300)
    check('Modo Livre sinaliza que não pontua', 'Modo Livre não pontua' in page.inner_text('#sideLead'))
    check('fase mostra o selo Livre', 'livre' in page.inner_text('#phase').lower())
    add(page, 'cam-fixa')
    add(page, 'switcher')
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-1"]', '[data-uid^="cam-fixa#"][data-port="in-ac-1"]')
    pair(page, '[data-uid="local-tomada#1"][data-port="out-ac-2"]', '[data-uid^="switcher#"][data-port="in-ac-1"]')
    pair(page, '[data-uid^="cam-fixa#"][data-port="out-hdmi-1"]', '[data-uid^="switcher#"][data-port="in-hdmi-1"]')
    pair(page, '[data-uid^="switcher#"][data-port="out-rj45-1"]', '[data-uid="local-internet#2"][data-port="in-rj45-1"]')
    page.evaluate("document.getElementById('bTest').click()")
    page.wait_for_selector('#result.show')
    page.wait_for_timeout(200)
    check('teste do Modo Livre é diagnóstico', 'Sinal chegando na internet' in page.inner_text('#resBody'))
    check('Modo Livre não concede XP/dinheiro/cartas', career_before == page.evaluate("localStorage.getItem('onair-carreira-v1')"))
    check('Modo Livre não oferece quiz pontuado', page.locator('#rQuiz, #rCareerQuiz').count() == 0)
    page.screenshot(path=os.path.join(OUT, 'formacao-modo-livre.png'), full_page=True)
    page.evaluate("document.querySelector('#sToCampaign').click()")
    page.wait_for_timeout(200)

    # 8 · inspetor e enciclopédia também abrem slides
    open_phase(page, 'f0-02-energia')
    page.wait_for_timeout(200)
    check('inspetor abre pela bancada', page.locator('.dev[data-uid^="cam-fixa#"] [data-inspect]').count() >= 1)
    page.evaluate("document.querySelector('.dev[data-uid^=\"cam-fixa#\"] [data-inspect]').click()")
    page.wait_for_timeout(200)
    check('inspetor oferece slides', page.locator('#oixSheet [data-slides]').count() == 1)
    page.evaluate("document.getElementById('oixClose').click()")
    page.wait_for_timeout(120)
    page.evaluate("document.getElementById('bEncy').click()")
    page.wait_for_timeout(250)
    check('enciclopédia oferece slides', page.locator('#encyclopedia [data-slides]').count() >= 1)
    page.evaluate("document.getElementById('eClose').click()")

    # 9 · mobile 390 px
    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed_intro(mobile)
    mobile.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    mobile.on('pageerror', lambda e: CONSOLE.append(str(e)))
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(350)
    open_phase(mobile, 'f0-tutorial')
    mobile.evaluate("document.querySelector('#brief [data-slides]').click()")
    mobile.wait_for_selector('#onair-slides.show')
    check('mobile 390: slides abrem', mobile.locator('#onair-slides.show').count() == 1)
    check('mobile 390: quadro cabe na tela', mobile.locator('#oslDraw svg').bounding_box()['width'] <= 390)
    mobile.screenshot(path=os.path.join(OUT, 'formacao-slides-mobile.png'), full_page=True)

    check('console limpo', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
