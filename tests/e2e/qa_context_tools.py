"""QA das ferramentas contextuais (AGENTE 2).

Uso: python tests/e2e/qa_context_tools.py (lê homologacao/server.port) ou QA_PORT=<porta>.
O módulo é importado de verdade no navegador e montado num host isolado: o QA não
depende de o orquestrador já ter feito a ponte em index.html/extras.js.
Evidências: homologacao/evidencias/context-tools-*.png
"""
import os
import sys
import json
import tempfile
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
RESULTS_DIR = os.environ.get('QA_OUT', os.path.join(tempfile.gettempdir(), 'qa-context-tools'))
os.makedirs(OUT, exist_ok=True)
os.makedirs(RESULTS_DIR, exist_ok=True)
RESULTS, CONSOLE = [], []

EXPECTED = {
    'briefing': ['briefing', 'cronometro'],
    'planejamento': ['planta', 'comparador', 'presets'],
    'montagem': ['inspector', 'monitor', 'checklist'],
    'ensaio': ['ensaio', 'monitor', 'diagnostico'],
    'operacao': ['estacoes', 'replay', 'gc'],
    'falhas': ['monitor', 'diagnostico'],
    'encerramento': ['relatorio', 'avaliacao'],
}


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def finish(browser=None):
    if browser is not None:
        browser.close()
    falhas = [r for r in RESULTS if not r[0]]
    summary = {
        'suite': 'context-tools',
        'pass': len(RESULTS) - len(falhas),
        'fail': len(falhas),
        'checks': [{'ok': ok, 'name': name, 'info': info} for ok, name, info in RESULTS],
        'console': CONSOLE,
        'base': BASE,
    }
    with open(os.path.join(RESULTS_DIR, 'results.json'), 'w', encoding='utf-8') as fh:
        json.dump(summary, fh, ensure_ascii=False, indent=2)
    print(f'\n{summary["pass"]}/{len(RESULTS)} verificações OK; resultados em {RESULTS_DIR}')
    raise SystemExit(1 if falhas else 0)


def tools(page):
    return page.locator('#onair-context-tools .ct-tool').evaluate_all(
        '(els) => els.map((e) => e.dataset.ctTool)')


def goto_stage(page, stage):
    page.locator(f'#onair-context-tools .ct-step[data-stage="{stage}"]').click()
    page.wait_for_timeout(80)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(500)

    # 1) Montagem real do módulo no navegador, com host de QA e onAction espiado.
    contract = page.evaluate("""async () => {
        document.querySelectorAll('#onair-context-tools').forEach((n) => n.remove());
        const mod = await import('/src/ui/context-tools.js');
        const host = document.createElement('div');
        host.id = 'qa-ctx-host';
        host.style.cssText = 'max-width:960px;margin:12px auto;padding:0 12px';
        document.body.insertBefore(host, document.body.firstChild);
        window.__ctxActions = [];
        window.__ctxApi = mod.mountContextTools({
          doc: document, win: window, host,
          phaseId: 'f1-forum', stepId: 'briefing',
          bench: { devices: [], cables: [] },
          onAction: (toolId, payload) => {
            window.__ctxActions.push({ toolId, payload });
            return 'delegado:' + toolId;
          }
        });
        return mod.CONTEXT_TOOLS_CONTRACT;
    }""")
    page.wait_for_timeout(150)
    # A jornada inicial abre a tela de fases; o QA isola o painel sem alterar o jogo.
    page.evaluate("document.querySelectorAll('.modal.show').forEach((n) => n.classList.remove('show'))")
    page.wait_for_timeout(100)
    check('módulo importado e montado com contrato público', contract == 'onair.context.tools/1', str(contract))
    check('painel presente com rótulo "Ferramentas desta etapa"',
          page.locator('#onair-context-tools .ct-title').inner_text() == 'Ferramentas desta etapa')
    check('painel é região acessível',
          page.locator('#onair-context-tools').get_attribute('role') == 'region'
          and bool(page.locator('#onair-context-tools').get_attribute('aria-label')))

    # 2) Nada no menu principal.
    outside = page.evaluate("""() => ({
        inMenu: document.querySelectorAll('.catlinks .ct-tool, .catlinks #onair-context-tools').length,
        legacy: document.querySelectorAll('.catlinks .ct-step').length,
    })""")
    check('nenhuma ferramenta context aparece no menu principal',
          outside['inMenu'] == 0 and outside['legacy'] == 0, str(outside))

    # 3) Etapa inicial: briefing e cronômetro.
    check('briefing mostra exatamente briefing e cronômetro',
          tools(page) == ['briefing', 'cronometro'], str(tools(page)))
    check('no máximo 3 botões de ferramenta visíveis', page.locator('#onair-context-tools .ct-tool').count() <= 3)

    # 4) Troca de etapa por clique, mapeando todas as sete etapas.
    for stage, expected in EXPECTED.items():
        goto_stage(page, stage)
        actual = tools(page)
        check(f'clique em {stage} mostra {expected}', actual == expected, str(actual))
        check(f'{stage}: no máximo 3 ferramentas e rótulo da etapa',
              len(actual) <= 3 and page.locator('#onair-context-tools .ct-stage').inner_text().lower().startswith(stage[:4]))

    # 5) Operação tem 4 ferramentas no mapa; a 4ª aparece pelo paginador.
    goto_stage(page, 'operacao')
    pager = page.locator('#onair-context-tools .ct-pager')
    check('operação oferece paginador para a 4ª ferramenta', pager.is_visible(), pager.inner_text())
    pager.click()
    page.wait_for_timeout(80)
    check('paginador revela Direção sem exibir mais de 3 ferramentas',
          tools(page) == ['direcao'] and page.locator('#onair-context-tools .ct-tool').count() <= 3,
          str(tools(page)))

    # 6) Delegação observável: clicar em ferramenta chama onAction com payload.
    goto_stage(page, 'montagem')
    page.locator('#onair-context-tools .ct-tool[data-ct-tool="inspector"]').click()
    page.wait_for_timeout(80)
    actions = page.evaluate('window.__ctxActions')
    check('clique delega via onAction(toolId, payload)',
          len(actions) == 1 and actions[0]['toolId'] == 'inspector', str(actions)[:200])
    payload = actions[0]['payload'] if actions else {}
    check('payload traz etapa, fase e referência da bancada',
          payload.get('stage') == 'montagem' and payload.get('phaseId') == 'f1-forum'
          and 'bench' in payload and payload.get('tool', {}).get('module') == 'src/ui/inspector.js',
          str(payload)[:200])
    check('status acessível anuncia a delegação',
          'Inspector' in page.locator('#onair-context-tools .ct-status').inner_text())

    # 7) Persistência leve: só a etapa atual.
    saved = page.evaluate("JSON.parse(localStorage.getItem('onair-ferramentas-contexto-v1'))")
    check('persistência guarda apenas etapa/fase, sem bancada',
          isinstance(saved, dict)
          and any(k in saved for k in ('stage', 'stepId'))
          and not any(k in saved for k in ('bench', 'devices', 'cables')),
          str(saved))

    # 8) Acessibilidade e compactness.
    sizes = page.locator('#onair-context-tools .ct-tool').evaluate_all(
        '(els) => els.map((e) => e.getBoundingClientRect().height)')
    check('botões de ferramenta têm ao menos 44px de altura', sizes and min(sizes) >= 44, str(sizes))
    meta = page.locator('#onair-context-tools .ct-tool').evaluate_all(
        '(els) => els.map((e) => [e.type, !!e.getAttribute("aria-label")])')
    check('botões são type=button e têm aria-label', bool(meta) and all(t == 'button' and label for t, label in meta))
    css = page.evaluate("fetch('/src/ui/context-tools.css').then((r) => r.text())")
    check('CSS usa tokens, foco visível e alvo de 44px',
          'var(--control-h' in css and ':focus-visible' in css and 'var(--ct-focus)' in css)

    page.screenshot(path=os.path.join(OUT, 'context-tools-desktop.png'), full_page=True)

    # 9) Mobile 390: sem estouro horizontal e alvos de toque preservados.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_timeout(200)
    mobile = page.evaluate("""() => {
      const host = document.getElementById('qa-ctx-host');
      const panel = document.getElementById('onair-context-tools');
      const btn = panel.querySelector('.ct-tool');
      return {
        overflow: host.scrollWidth - host.clientWidth,
        width: Math.round(panel.getBoundingClientRect().width),
        height: btn.getBoundingClientRect().height,
        count: panel.querySelectorAll('.ct-tool').length,
      };
    }""")
    check('mobile 390 sem estouro horizontal no painel', mobile['overflow'] <= 1, str(mobile))
    check('mobile 390 mantém largura útil e alvo de 44px',
          mobile['width'] <= 390 and mobile['height'] >= 44 and mobile['count'] <= 3, str(mobile))
    page.screenshot(path=os.path.join(OUT, 'context-tools-mobile-390.png'), full_page=True)

    check('console e página sem erros', not CONSOLE, ' | '.join(CONSOLE[:3]))
    finish(browser)

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; screenshots em {OUT}')
raise SystemExit(1 if falhas else 0)
