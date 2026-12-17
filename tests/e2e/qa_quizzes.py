"""QA end-to-end dos quizzes de formação (Playwright, sem dependências extras).

Uso:
  QA_BASE=http://127.0.0.1:8090 python tests/e2e/qa_quizzes.py
Erro em quiz nunca bloqueia o jogo: a checagem abaixo erra de propósito e confirma que
o feedback aparece, o save é próprio e a rodada segue até o fim.
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT_FILE = os.path.join(ROOT, 'homologacao', 'server.port')
if os.environ.get('QA_BASE'):
    BASE = os.environ['QA_BASE'].rstrip('/')
else:
    port = os.environ.get('QA_PORT')
    if not port and os.path.exists(PORT_FILE):
        with open(PORT_FILE, encoding='utf-8') as fh:
            port = fh.read().strip()
    BASE = f'http://127.0.0.1:{port or 8080}'
PAGE = os.environ.get('QA_PAGE', '/index.html')
R = []
E = []


def check(name, ok, info=''):
    R.append(bool(ok))
    print(('OK    ' if ok else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def reset_lang(page, code='pt'):
    page.evaluate("(c) => localStorage.setItem('onair-idioma-v1', c)", code)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_timeout(150)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 900})
    page.on('pageerror', lambda exc: E.append(str(exc)))
    page.goto(BASE + PAGE, wait_until='domcontentloaded')
    page.evaluate("document.querySelectorAll('.modal.show').forEach((m) => m.classList.remove('show'))")
    reset_lang(page, 'pt')

    page.evaluate("import('/src/ui/quiz-ui.js')")
    page.wait_for_timeout(150)
    all_ids = page.evaluate('window.OnAirQuiz.all()')
    check('banco compatível com a main', len(all_ids) == 32 and 'q01' in all_ids, str(len(all_ids)))
    check('sem import de intro.js', page.evaluate(
        "fetch('/src/data/quiz.js').then(r => r.text()).then(t => !/from\\s+['\"]\\.\\/intro\\.js/.test(t))"))

    reg = page.evaluate('window.OnAirQuiz.registration()')
    has_hub = page.evaluate('!!globalThis.onairFormationHub')
    if has_hub:
        check('registrado no hub', page.evaluate("globalThis.onairFormationHub.modules().some(m => m.id === 'quiz')")
              or reg['registered'], str(reg))
    else:
        check('launcher próprio sem hub', page.locator('#bQuiz').count() == 1 and reg['inRegistry'], str(reg))

    check('fase da main abre quiz', page.evaluate("window.OnAirQuiz.open('f1-forum')"))
    page.wait_for_timeout(100)
    questions = page.evaluate('window.OnAirQuiz.questions()')
    check('4 perguntas na etapa', len(questions) == 4, str(len(questions)))
    check('modal abre', page.locator('#onair-quiz.show').count() == 1)

    # Erro de propósito: nunca trava, nunca apaga save, apenas explica.
    correct = page.evaluate("window.OnAirQuiz.correctIndex(window.OnAirQuiz.questions()[0].id)")
    wrong = 1 if correct == 0 else 0
    page.locator('#oqOptions button[data-choice]').nth(wrong).click()
    page.wait_for_timeout(100)
    check('feedback educativo aparece', page.locator('#oqFeedback .oq-feedback.bad').count() == 1)
    check('próxima permanece disponível', page.locator('#oqNext').is_visible())
    saved = page.evaluate("JSON.parse(localStorage.getItem('onair-quiz-v1') || 'null')")
    check('save próprio registra tentativa', bool(saved and saved.get('attempts', 0) >= 1 and saved.get('answers')), str(saved and saved.get('attempts')))
    check('erro não marca competência como dominada', page.evaluate(
        "(() => { const s = JSON.parse(localStorage.getItem('onair-quiz-v1')); return Object.values(s.skills).every(v => v.mastered === false); })()"))

    for _ in range(5):
        if page.locator('.oq-end').count():
            break
        if page.locator('#oqNext').is_visible():
            page.click('#oqNext')
        elif page.locator('#oqSkip').is_visible():
            page.click('#oqSkip')
        page.wait_for_timeout(60)
    check('rodada termina sem travar', page.locator('.oq-end').count() == 1)
    check('continua jogável', page.evaluate("document.body !== null && !document.body.hidden"))

    # IDs inválidos: feedback em vez de exceção.
    check('quiz vazio não lança', page.evaluate("window.OnAirQuiz.open({ ids: [] })") is False)
    check('mensagem de estado vazio', page.locator('#oqEmpty').count() == 1)
    page.evaluate('window.OnAirQuiz.close()')

    # Tradução visível em espanhol.
    reset_lang(page, 'es')
    page.evaluate("import('/src/ui/quiz-ui.js')")
    page.evaluate("window.OnAirQuiz.open('f1-forum')")
    page.wait_for_timeout(100)
    prompt = page.locator('#oqPrompt').inner_text()
    check('perguntatraduzida', '¿Qué equipo' in prompt and 'Qual equipamento' not in prompt, prompt[:50])
    check('save intacto ao trocar idioma', page.evaluate("JSON.parse(localStorage.getItem('onair-quiz-v1')).attempts >= 1"))
    page.evaluate('window.OnAirQuiz.close()')

    page2 = browser.new_page()
    page2.on('pageerror', lambda exc: E.append(str(exc)))
    page2.add_init_script("globalThis.onairFormationHub = { register: (m) => { (globalThis.__hub = globalThis.__hub || []).push(m); } };")
    page2.goto(BASE + PAGE, wait_until='domcontentloaded')
    page2.evaluate("import('/src/ui/quiz-ui.js')")
    page2.wait_for_timeout(100)
    check('hub.register chamado', page2.evaluate('window.OnAirQuiz.registration().registered')
          and page2.evaluate("(globalThis.__hub || []).some(m => m.id === 'quiz') || (globalThis.onairFormationModules || []).some(m => m.id === 'quiz')"))
    check('launcher removido com hub', page2.locator('#bQuiz').count() == 0)
    check('sem erro de página', not E, ' | '.join(E[:2]))

    browser.close()

print(f'\n{sum(R)}/{len(R)} verificações OK')
sys.exit(0 if all(R) else 1)
