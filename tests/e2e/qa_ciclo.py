"""QA de navegador do ciclo completo do evento (MOD-10).

Uso:
    python tests/e2e/qa_ciclo.py
    QA_PORT=8080 python tests/e2e/qa_ciclo.py

Monta `src/ui/event-cycle.js` diretamente via import dinâmico, como o extras.js
faria na integração. Não altera app.js/index.html e não depende de carreira.
"""
# -*- coding: utf-8 -*-
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    port_file = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.exists(port_file):
        PORT = open(port_file, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'
KEY = 'onair-ciclo-evento-f1-forum'
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def watch(page):
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))


def close_brief(page):
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart').click()")
        page.wait_for_timeout(200)


def mount_cycle(page, phase='f1-forum', seed=7, chapter=None, clear=False):
    if clear:
        page.evaluate("key => localStorage.removeItem(key)", KEY)
    page.evaluate("""async ([phase, seed, chapter]) => {
        const mod = await import('/src/ui/event-cycle.js');
        if (window.__cycle && window.__cycle.destroy) window.__cycle.destroy();
        window.__cycle = mod.mountEventCycle({
            phaseId: phase, storage: localStorage, seed,
            chapter: chapter || undefined,
            getEvidence: (id) => ({
              visita: { ok: true, score: 100, correct: ['energia'], constraints: {} },
              montagem: { devices: [], cables: [], onAir: true, problems: [] },
              ensaio: { ok: true, stable: true, score: 100, failures: [], injected: [] },
              operacao: { ok: true, program: 'cam1', preview: 'cam2', onAir: true, commands: 4 },
              'fechamento-financeiro': { revenue: 100, profit: 20, margin: 0.2, totalExpenses: 80, lines: [] },
              avaliacao: { score: 90, passed: true, runId: 'qa-1', feedback: 'ok' },
            }[id] || null),
        });
    }""", [phase, seed, chapter])
    page.wait_for_timeout(200)


def text(page, selector):
    return page.locator(selector).first.inner_text().strip()


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    watch(page)
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(700)
    close_brief(page)
    mount_cycle(page, clear=True)

    steps = page.locator('#eventCycle .ec-step')
    check('painel do ciclo aparece', page.locator('#eventCycle').count() == 1)
    check('ciclo lista as 17 etapas', steps.count() == 17, str(steps.count()))
    labels = page.locator('#eventCycle .ec-info b').all_inner_texts()
    check('ordem começa em briefing e termina em avaliação',
          'Briefing' in labels[0] and 'Avaliação' in labels[-1], labels[0] + ' ... ' + labels[-1])
    check('progresso começa em 0%',
          page.locator('#eventCycle [role="progressbar"]').get_attribute('aria-valuenow') == '0')
    check('só a primeira etapa está pronta para avanço',
          page.locator('#eventCycle [data-ec-advance]:not([disabled])').count() == 1
          and page.locator('#eventCycle [data-ec-advance="briefing"]').is_enabled())
    check('cada etapa tem campo de evidência',
          page.locator('#eventCycle [data-ec-evidence]').count() == 17)
    check('etapas dependentes começam bloqueadas para avanço',
          not page.locator('#eventCycle [data-ec-advance="montagem"]').is_enabled())

    # Avanço sem evidência: não muda o ciclo e explica o motivo.
    page.click('#eventCycle [data-ec-advance="briefing"]')
    page.wait_for_timeout(150)
    state = page.evaluate('window.__cycle.summary()')
    check('avanço sem evidência não altera o ciclo', state['completed'] == 0 and state['skipped'] == 0)
    check('avanço sem evidência mostra aviso', 'evidência' in text(page, '#eventCycle .ec-notice').lower())

    page.fill('#eventCycle [data-ec-evidence="briefing"]', 'briefing aprovado pelo cliente')
    page.click('#eventCycle [data-ec-advance="briefing"]')
    page.wait_for_timeout(200)
    state = page.evaluate('window.__cycle.summary()')
    check('avanço com evidência conclui a etapa', state['completed'] == 1 and state['progress'] > 0,
          str(state['progress']))
    check('progresso da barra acompanha o resumo',
          int(page.locator('#eventCycle [role="progressbar"]').get_attribute('aria-valuenow')) == round(state['progress'] * 100))
    check('evidência aparece na linha da etapa',
          'briefing aprovado' in text(page, '#eventCycle [data-step="briefing"]'))
    check('etapa seguinte é desbloqueada',
          page.locator('#eventCycle [data-ec-advance="visita"]').is_enabled())

    saved = page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}'))")
    check('ciclo é persistido na chave da fase',
          bool(saved) and saved['version'] == 1 and saved['phaseId'] == 'f1-forum')
    saved_step = next(item for item in saved['cycle']['steps'] if item['id'] == 'briefing')
    check('evidência persistida com autor', saved_step['status'] == 'complete' and saved_step['completedBy'] == 'manual',
          str(saved_step['completedBy']))

    # Reload: retoma o mesmo ciclo, sem sortear outro e sem duplicar a conclusão.
    page.reload()
    page.wait_for_timeout(700)
    close_brief(page)
    mount_cycle(page)
    resumed = page.evaluate('window.__cycle.summary()')
    check('reload retoma o progresso', resumed['completed'] == 1 and resumed['total'] == 17,
          f"{resumed['completed']}/{resumed['total']}")
    check('reload não duplica a evidência', resumed['evidenceCount'] == 1)

    # Etapa opcional pode ser pulada pelo botão.
    page.click('#eventCycle [data-ec-skip="visita"]')
    page.wait_for_timeout(150)
    state = page.evaluate('window.__cycle.summary()')
    check('botão pula etapa opcional', state['skipped'] == 1 and state['completed'] == 1)
    check('etapa pulada aparece como tal',
          page.locator('#eventCycle [data-step="visita"]').get_attribute('data-ec-status') == 'skipped')

    # Dependência: tentar avançar direto para a montagem não altera nada.
    before = page.evaluate('JSON.stringify(window.__cycle.state())')
    blocked = page.evaluate("window.__cycle.advance('montagem', 'fora de ordem')")
    after = page.evaluate('JSON.stringify(window.__cycle.state())')
    check('avanço fora de ordem é recusado', blocked is False and before == after)
    check('aviso de dependência aparece', 'anteriores' in text(page, '#eventCycle .ec-notice').lower())

    # Capítulo: um ciclo novo no primeiro capítulo trava a montagem e depois destrava.
    locked = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    watch(locked)
    locked.goto(f'{BASE}/index.html')
    locked.wait_for_timeout(700)
    close_brief(locked)
    mount_cycle(locked, chapter='Assistente de montagem', clear=True)
    check('capítulo inicial bloqueia a montagem',
          locked.locator('#eventCycle [data-step="montagem"]').get_attribute('data-ec-status') == 'locked'
          and not locked.locator('#eventCycle [data-ec-advance="montagem"]').is_enabled())
    unlocked_chapter = locked.evaluate("window.__cycle.setChapter('Fundamentos')")
    locked.wait_for_timeout(150)
    check('desbloqueio por capítulo muda o status da etapa', unlocked_chapter == 'Fundamentos'
          and locked.locator('#eventCycle [data-step="montagem"]').get_attribute('data-ec-status') == 'pending')

    # Fecha o ciclo inteiro pela API do painel (obrigatórias com evidência, opcionais puladas).
    final = page.evaluate("""() => {
        const ids = ['briefing','visita','planejamento','selecao','equipe','materiais','transporte',
                     'montagem','configuracao','ensaio','operacao','falhas','encerramento',
                     'desmontagem','conferencia','fechamento-financeiro','avaliacao'];
        for (const id of ids) {
            const step = window.__cycle.state().steps.find(s => s.id === id);
            if (step.status === 'complete' || step.status === 'skipped') continue;
            if (step.optional) window.__cycle.skip(id, 'QA: opcional');
            else window.__cycle.advance(id, 'QA: ' + id);
        }
        return window.__cycle.summary();
    }""")
    check('ciclo completo fecha com 100%', final['complete'] is True and final['progress'] == 1,
          str(final['progress']))
    check('todas as etapas têm evidência',
          final['evidenceCount'] == 17 and final['pending'] == 0 and final['locked'] == 0)

    # Mobile 390 px.
    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    watch(mobile)
    mobile.goto(f'{BASE}/index.html')
    mobile.wait_for_timeout(700)
    close_brief(mobile)
    mount_cycle(mobile, clear=True)
    box = mobile.locator('#eventCycle').bounding_box()
    overflow = mobile.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    check('painel cabe em 390 px', bool(box) and box['x'] >= 0 and box['x'] + box['width'] <= 390.5, str(box))
    check('mobile não cria overflow horizontal', overflow <= 0, f'{overflow}px')
    check('campos de evidência não vazam no mobile', mobile.evaluate("""() => {
        const panel = document.getElementById('eventCycle').getBoundingClientRect();
        return [...document.querySelectorAll('#eventCycle .ec-evidence')].every(node => {
            const r = node.getBoundingClientRect();
            return r.left >= panel.left - 1 && r.right <= panel.right + 1;
        });
    }"""))

    page.evaluate('window.__cycle.destroy()')
    locked.evaluate('window.__cycle.destroy()')
    mobile.evaluate('window.__cycle.destroy()')
    page.wait_for_timeout(150)
    check('destroy remove os painéis', page.locator('#eventCycle').count() == 0
          and locked.locator('#eventCycle').count() == 0 and mobile.locator('#eventCycle').count() == 0)
    check('console limpo nos cenários do ciclo', not CONSOLE, ' | '.join(CONSOLE[:4]))
    browser.close()

falhas = [result for result in RESULTS if not result[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
