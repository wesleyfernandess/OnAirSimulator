"""QA de aceite da produção jogável (P5).

Preparação (fixture explícita): bancada de referência com redundância e respostas
da visita são gravadas no storage ANTES do aceite, pois a montagem em si já é
testada por cliques reais em qa_carreira_inicial.py / qa_lote1.py.
A partir daí, TODAS as etapas são executadas por cliques nos controles do painel,
sem chamar funções internas nem injetar evidência pronta.
"""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright
from _nav import open_nav

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT') or open(os.path.join(ROOT, 'homologacao', 'server.port'), encoding='utf-8').read().strip()
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
SCRIPT = """import {REFERENCES} from './src/data/solutions.js';
import {technicalVisit} from './src/data/venues.js';
const id='f19-futebol'; const b=REFERENCES[id]();
b.devices=[...b.devices,{uid:'reserva-pilha#1',type:'pilhas',x:12,y:12},
 {uid:'tomada-reserva#1',type:'local-tomada',x:36,y:12},{uid:'modem-reserva#1',type:'modem-4g',x:60,y:12}];
b.cables=[...b.cables,{id:'res-ac',from:{uid:'tomada-reserva#1',port:'out-ac-1'},
 to:{uid:'modem-reserva#1',port:'in-ac-1'},type:'ac'}];
const phase=(await import('./src/data/briefings.js')).ALL_PHASES.find(p=>p.id===id);
const visit=technicalVisit(phase,1); const a=visit.points.map(p=>[p.prompt||p.title,p.correct]);
process.stdout.write(JSON.stringify({bench:b,answers:a}));"""
FIXTURE = json.loads(subprocess.check_output(
    ['node', '--input-type=module', '-e', SCRIPT], cwd=ROOT, encoding='utf-8'))
RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html')
    page.evaluate("localStorage.setItem('onair-fase-atual','f19-futebol')")
    page.evaluate("localStorage.setItem('onair-carreira-v1', JSON.stringify({version:3,xp:100000,money:0,cards:3,phases:{},role:'Diretor técnico'}))")
    page.evaluate("bench => localStorage.setItem('onair-bancada-f19-futebol', JSON.stringify({state:bench,seen:true}))", FIXTURE['bench'])
    page.reload()
    page.wait_for_timeout(400)
    page.evaluate("document.querySelectorAll('.modal.show').forEach(el => el.classList.remove('show'))")

    open_nav(page)
    page.click('#bProducaoJogavel')
    page.wait_for_selector('#onair-producao-jogavel')
    check('painel jogável aparece', page.locator('#onair-producao-jogavel').count() == 1)
    check('demonstração e jogo são botões distintos',
          page.locator('#bProducao').count() == 1 and page.locator('#bProducaoJogavel').count() == 1)

    def click_step(step_id, times=1):
        for _ in range(times):
            sel = f'#onair-producao-jogavel [data-pp-action="{step_id}"]'
            page.wait_for_selector(sel, timeout=15000)
            page.click(sel)
            page.wait_for_timeout(120)

    click_step('briefing')
    selects = page.locator('#onair-producao-jogavel select')
    for i, (prompt, value) in enumerate(FIXTURE['answers']):
        page.get_by_label(prompt, exact=False).select_option(str(value))
    click_step('visita')
    for step_id in ['planejamento', 'selecao', 'equipe', 'materiais', 'transporte',
                    'montagem', 'configuracao', 'ensaio']:
        click_step(step_id)
    click_step('operacao', 3)
    click_step('falhas')
    click_step('encerramento')

    chips = page.locator('#onair-producao-jogavel [data-pp-step]')
    ok = page.locator('#onair-producao-jogavel .pp-chip.ok').count()
    check('17 etapas concluídas por ações do jogador', ok == 17, str(ok))
    check('painel mostra resultado final', 'Produção concluída' in page.inner_text('#onair-producao-jogavel'))
    check('nenhuma evidência marcada como demo',
          page.evaluate("JSON.parse(localStorage.getItem('onair-producao-jogavel-v1')).steps.every(s => !s.evidence || s.evidence.demo === false)"))
    page.screenshot(path=os.path.join(OUT, 'producao-jogavel-qa.png'), full_page=True)
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
