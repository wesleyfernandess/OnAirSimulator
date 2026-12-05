# -*- coding: utf-8 -*-
"""QA de navegador da FRENTE GESTÃO (P5): produtora, contratos, agenda,
patrimônio, equipe, logística e eventos simultâneos.

Uso:
    QA_PORT=8080 python tests/e2e/qa_gestao.py
    python tests/e2e/qa_gestao.py   # usa homologacao/server.port

O módulo é montado pelo extras.js; o QA também pode remontá-lo via import
dinâmico para exercitar a API pública (window.__prod). Console limpo é checado.
"""
import json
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

try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except AttributeError:
    pass

RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


def seed(page):
    page.add_init_script("""if (!localStorage.getItem('onair-carreira-v1')) {
      localStorage.setItem('onair-carreira-v1', JSON.stringify({
        version: 2, xp: 3000, money: 5000, cards: 1,
        phases: {'f1-forum': {bestStars: 3, bestProfit: 900, plays: 2}}
      }));
    }
    if (!localStorage.getItem('onair-fase-atual')) localStorage.setItem('onair-fase-atual', 'f1-forum');
    """)
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))


def close_overlays(page):
    if page.locator('#fases.show').count():
        page.evaluate("document.getElementById('fClose')?.click()")
        page.wait_for_timeout(150)
    if page.locator('#brief.show').count():
        page.evaluate("document.getElementById('bStart')?.click()")
        page.wait_for_timeout(150)


def boot(page):
    page.goto(f'{BASE}/index.html')
    page.wait_for_timeout(700)
    close_overlays(page)
    page.evaluate("localStorage.removeItem('onair-produtora-v1')")
    page.reload()
    page.wait_for_timeout(700)
    close_overlays(page)


def mount(page):
    page.evaluate("""async () => {
      const mod = await import('/src/ui/production.js');
      if (window.__prod && window.__prod.destroy) window.__prod.destroy();
      window.__prod = mod.mountProduction({storage: localStorage});
    }""")
    page.wait_for_timeout(150)


def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('onair-produtora-v1'))")


def text(page, selector):
    return page.locator(selector).first.inner_text().strip()


def tab(page, name):
    page.click(f'[data-prod-tab="{name}"]')
    page.wait_for_timeout(120)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    seed(page)
    boot(page)
    mount(page)

    check('botão Produtora é injetado no cabeçalho', page.locator('#prodOpen').count() == 1
          and 'Produtora' in text(page, '#prodOpen'))
    check('modal começa fechado', page.locator('#productionModal.show').count() == 0)
    page.click('#prodOpen')
    page.wait_for_timeout(180)
    check('botão abre a produtora', page.locator('#productionModal.show').count() == 1)
    check('cinco áreas navegáveis', page.locator('[data-prod-tab]').count() == 5)
    check('aba Contratos selecionada por default',
          page.locator('[data-prod-tab="contracts"]').get_attribute('aria-selected') == 'true')

    # ---------------------------------------------------------------- contratos
    page.fill('#prodSeed', '2026')
    page.click('#prodGenContract')
    page.wait_for_timeout(200)
    card = text(page, '#prodPanel-contracts .prod-card')
    check('contrato gerado mostra solução viável', 'Solução viável' in card, card[:110])
    check('contrato traz cliente, local, verba e requisitos',
          all(term in card for term in ['Verba', 'Requisitos', 'km', 'transmissão']), card[:140])
    page.click('[data-prod-action="accept-contract"]')
    page.wait_for_timeout(180)
    saved = state(page)
    check('contrato aceito é persistido', len(saved.get('contracts', [])) == 1
          and saved['contracts'][0]['status'] == 'accepted')
    page.locator('#prodPanel-contracts [data-prod-action="book-contract"]').first.click()
    page.wait_for_timeout(180)
    check('agendar leva para a aba Agenda', page.locator('[data-prod-tab="schedule"]').get_attribute('aria-selected') == 'true')
    check('evento agendado aparece na agenda', len(state(page).get('schedule', [])) == 1)
    check('agenda mostra status do evento', 'Concluído' in text(page, '#prodPanel-schedule')
          or 'Futuro' in text(page, '#prodPanel-schedule') or 'Preparação' in text(page, '#prodPanel-schedule'))

    # -------------------------------------------------------------- patrimônio
    tab(page, 'assets')
    page.select_option('#prodAssetType', 'cam-fixa')
    page.click('#prodBuyAsset')
    page.wait_for_timeout(200)
    after_buy = state(page)
    owned = [a for a in after_buy['assets'] if a['acquisition'] == 'own']
    check('compra cria unidade física própria', len(owned) == 1
          and owned[0]['assetId'].startswith('AST-') and owned[0]['condition'] == 100)
    check('compra lança despesa no razão', any(line['kind'] == 'purchase' for line in after_buy['ledger']))
    page.select_option('#prodAssetType', 'cam-fixa')
    page.click('#prodRentAsset')
    page.wait_for_timeout(200)
    rented = [a for a in state(page)['assets'] if a['acquisition'] == 'rent']
    check('locação cria unidade distinta da compra', len(rented) == 1
          and rented[0]['assetId'] != owned[0]['assetId'])
    check('unidade locada tem custo/diária registrados', rented[0]['dailyPrice'] == 300
          and any(line['kind'] == 'rent' for line in state(page)['ledger']),
          str((rented[0]['dailyPrice'], [line['kind'] for line in state(page)['ledger']])))

    asset_id = owned[0]['assetId']
    page.click(f'[data-prod-action="inspect"][data-id="{asset_id}"]')
    page.wait_for_timeout(180)
    inspected = [a for a in state(page)['assets'] if a['assetId'] == asset_id][0]
    check('inspeção registra data e histórico', bool(inspected['maintenance']['lastInspectionAt'])
          and any(entry['action'] == 'inspeção' for entry in inspected['maintenance']['log']))
    page.click(f'[data-prod-action="wear"][data-id="{asset_id}"]')
    page.wait_for_timeout(180)
    worn = [a for a in state(page)['assets'] if a['assetId'] == asset_id][0]
    check('registro de uso desgasta a unidade', worn['hours'] == 8 and worn['condition'] == 98,
          f"{worn['hours']} h / {worn['condition']}%")
    check('tela mostra probabilidade de falha por condição', 'risco de falha' in text(page, '#prodPanel-assets'))

    # Falha determinística: condição baixa força a roleta; depois reparo devolve a unidade.
    page.evaluate("""(id) => {
      const s = JSON.parse(localStorage.getItem('onair-produtora-v1'));
      const a = s.assets.find(x => x.assetId === id);
      a.condition = 0; a.hours = 4000; a.available = true;
      localStorage.setItem('onair-produtora-v1', JSON.stringify(s));
    }""", asset_id)
    page.reload()
    page.wait_for_timeout(700)
    close_overlays(page)
    mount(page)
    page.click('#prodOpen')
    tab(page, 'assets')
    page.evaluate("window.__origRandom = Math.random; Math.random = () => 0")
    page.click(f'[data-prod-action="fail"][data-id="{asset_id}"]')
    page.wait_for_timeout(200)
    page.evaluate("Math.random = window.__origRandom")
    failed = [a for a in state(page)['assets'] if a['assetId'] == asset_id][0]
    check('falha relacionada à condição deixa unidade indisponível', failed['available'] is False
          and failed['maintenance']['failures'] == 1)
    page.click(f'[data-prod-action="repair"][data-id="{asset_id}"]')
    page.wait_for_timeout(200)
    repaired = [a for a in state(page)['assets'] if a['assetId'] == asset_id][0]
    check('reparo restaura disponibilidade e condição', repaired['available'] is True
          and repaired['condition'] >= 95 and repaired['maintenance']['repairs'] == 1)

    # ------------------------------------------------------------------ equipe
    tab(page, 'crew')
    page.click('#prodGenerateCrew')
    page.wait_for_timeout(180)
    check('pool fictício de profissionais aparece', page.locator('#prodPanel-crew [data-prod-action="hire"]').count() > 0)
    page.click('#prodPanel-crew [data-prod-action="hire"]')
    page.wait_for_timeout(180)
    hired = state(page)['crew']
    check('contratação cria profissional individual', len(hired) == 1
          and all(k in hired[0] for k in ['role', 'specialty', 'skills', 'experience', 'dailyRate', 'availability', 'history', 'reliability']))
    before_skill = hired[0]['skills']['camera']
    page.click('#prodPanel-crew [data-prod-action="train"]')
    page.wait_for_timeout(180)
    trained = state(page)['crew'][0]
    check('treino aumenta competência, confiabilidade e histórico',
          trained['skills']['camera'] > before_skill
          and trained['reliability'] > hired[0]['reliability']
          and len(trained['training']) == 1,
          f"câmera {before_skill}->{trained['skills']['camera']}")
    check('avaliação da equipe não é uma nota só',
          all(term in text(page, '#prodPanel-crew') for term in ['competências', 'experiência', 'confiabilidade']))
    page.click('#prodPanel-crew [data-prod-action="promote"]')
    page.wait_for_timeout(180)
    promoted = state(page)['crew'][0]
    check('promoção segue critérios de nível/experiência', promoted['level'] in ('junior', 'mid', 'senior', 'lead')
          and any(e['role'] == 'promoção' for e in promoted['history']) or promoted['level'] == 'junior')

    # --------------------------------------------------------------- logística
    tab(page, 'logistics')
    page.click('#prodCreateVehicle')
    page.wait_for_timeout(180)
    vehicles = state(page)['vehicles']
    check('veículo é cadastrado com capacidade e consumo', len(vehicles) == 1
          and vehicles[0]['capacityKg'] > 0 and vehicles[0]['consumption'] > 0)
    page.click('#prodLoad')
    page.wait_for_timeout(200)
    loaded = state(page)
    loaded_asset = [a for a in loaded['assets'] if a['assetId'] == asset_id][0]
    check('carregamento tira equipamento do estoque', loaded_asset['location'].startswith('veiculo:')
          and loaded_asset['available'] is False)
    check('veículo fica indisponível durante a viagem', loaded['vehicles'][0]['available'] is False)
    page.click('#prodCheck')
    page.wait_for_timeout(180)
    check('conferência de materiais é exibida', 'Conferência' in text(page, '#prodNote'), text(page, '#prodNote')[:80])
    page.click(f'[data-prod-action="return"][data-id="{vehicles[0]["vehicleId"]}"]')
    page.wait_for_timeout(200)
    returned = state(page)
    returned_asset = [a for a in returned['assets'] if a['assetId'] == asset_id][0]
    check('retorno devolve equipamento ao estoque', returned_asset['location'] == 'estoque'
          and returned_asset['available'] is True and returned['vehicles'][0]['available'] is True)

    # ------------------------------------------- conflito de agenda e simultâneo
    page.evaluate("""(id) => {
      const s = JSON.parse(localStorage.getItem('onair-produtora-v1'));
      s.schedule = [
        {id:'EVT-T1', title:'Evento A', startsAt:'2026-02-01T10:00:00.000Z', endsAt:'2026-02-01T12:00:00.000Z',
         kind:'live', location:'A', status:'planned', resources:{assets:[id],crew:[],vehicles:[]}},
        {id:'EVT-T2', title:'Evento B', startsAt:'2026-02-01T11:00:00.000Z', endsAt:'2026-02-01T13:00:00.000Z',
         kind:'live', location:'B', status:'planned', resources:{assets:[id],crew:[],vehicles:[]}}
      ];
      localStorage.setItem('onair-produtora-v1', JSON.stringify(s));
    }""", asset_id)
    page.reload()
    page.wait_for_timeout(700)
    close_overlays(page)
    mount(page)
    page.click('#prodOpen')
    tab(page, 'schedule')
    page.wait_for_timeout(150)
    check('conflito de recurso físico aparece na agenda', 'Conflito de agenda' in text(page, '#prodPanel-schedule'))
    conflicts = page.evaluate("""async () => {
      const mod = await import('/src/data/contracts.js');
      const s = JSON.parse(localStorage.getItem('onair-produtora-v1'));
      return mod.detectConflicts(s);
    }""")
    check('motor detecta o mesmo equipamento em dois eventos', len(conflicts) >= 1
          and conflicts[0]['resourceId'] == asset_id, str(conflicts[:1]))

    page.click('#prodChallenge')
    page.wait_for_timeout(180)
    check('desafio simultâneo cria dois eventos', 'desafio' in text(page, '#prodPanel-schedule').lower(),
          text(page, '#prodPanel-schedule')[:300].replace('\n', ' | '))
    page.select_option('#prodExtraRental', 'yes')
    page.click('#prodAllocate')
    page.wait_for_timeout(180)
    allocation = page.evaluate("window.__prod.view().allocation")
    check('distribuição aponta faltas e locações extras', allocation is not None
          and len(allocation['shortfalls']) > 0 and allocation['totalCost'] > 0,
          str(allocation and allocation['totalCost']))
    page.click('[data-prod-action="apply-allocation"]')
    page.wait_for_timeout(220)
    latest = state(page)['schedule'][-2:]
    first_assets = set(latest[0]['resources']['assets'])
    second_assets = set(latest[1]['resources']['assets'])
    check('aplicar distribuição resolve o simultâneo sem compartilhar unidades',
          len(latest) == 2 and not (first_assets & second_assets),
          f'{len(first_assets)} × {len(second_assets)}')

    # ------------------------------------------------------ desktop/mobile/API
    page.evaluate('window.__prod.close()')
    page.wait_for_timeout(120)
    page.evaluate('window.__prod.destroy()')
    page.wait_for_timeout(120)
    check('destroy remove modal e botão', page.locator('#productionModal').count() == 0
          and page.locator('#prodOpen').count() == 0)

    mobile = browser.new_page(locale='pt-BR', viewport={'width': 390, 'height': 844})
    seed(mobile)
    boot(mobile)
    mount(mobile)
    mobile.click('#prodOpen')
    mobile.wait_for_timeout(180)
    sheet = mobile.locator('#productionModal .prod-sheet').bounding_box()
    overflow = mobile.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    check('produtora cabe em 390 px', bool(sheet) and sheet['x'] >= 0 and sheet['x'] + sheet['width'] <= 390.5,
          str(sheet))
    check('mobile não cria overflow horizontal', overflow <= 0, f'{overflow}px')
    check('abas continuam acessíveis no mobile', mobile.locator('[data-prod-tab]').count() == 5)
    api = mobile.evaluate("""async () => {
      const mod = await import('/src/data/contracts.js');
      return {
        state: typeof window.__prod.state === 'function' && Array.isArray(window.__prod.state().assets),
        viable: mod.validateContract(mod.generateContract(7)).ok,
      };
    }""")
    check('API pública expõe estado e contrato viável', api['state'] and api['viable'], str(api))

    check('console limpo em todos os cenários', not CONSOLE, ' | '.join(CONSOLE[:4]))
    browser.close()

falhas = [result for result in RESULTS if not result[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK')
sys.exit(1 if falhas else 0)
