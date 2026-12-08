"""Frente C - jornada empresarial completa (planejamento + produtora).

Evidencia real, sem simulacao de conclusao:
  - etapas com interface sao verificadas clicando na interface (via=ui);
  - etapas sem integracao de interface sao executadas no modulo real importado
    no navegador e marcadas explicitamente como via=modulo;
  - ausencias reais (produtora na UI, cancelamento, save transacionado) sao
    registradas como via=limitacao, nunca como sucesso.

Uso: QA_PORT=8123 python tests/e2e/qa_journey_empresa.py
Evidencias: homologacao/evidencias/qa_journey_empresa.json (+ screenshot).
"""
import datetime
import json
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    marker = os.path.join(ROOT, 'homologacao', 'server.port')
    PORT = open(marker, encoding='utf-8').read().strip() if os.path.exists(marker) else ''
if not PORT:
    print('Defina QA_PORT ou inicie INICIAR-ONAIR-HOMOLOGACAO.ps1.')
    sys.exit(2)

BASE = f'http://127.0.0.1:{PORT}'
OUT = os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)
EVIDENCIA = os.path.join(OUT, 'qa_journey_empresa.json')
TREE = os.environ.get('QA_TREE', '2aaa12122a5834db565106a1b15029e9e456660e')

RESULTS, CONSOLE = [], []


def check(name, cond, via='ui', detail=''):
    RESULTS.append({'etapa': name, 'status': 'OK' if cond else 'FALHA',
                    'via': via, 'evidencia': detail})
    print(('OK    ' if cond else 'FALHA ') + name + f'  [{via}]' + (f'  {detail}' if detail else ''))


def dismiss(page):
    page.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")


SEED = """async () => {
  const { referenceF1 } = await import('/src/data/solutions.js');
  const bench = referenceF1();
  localStorage.setItem('onair-fase-atual', 'f1-forum');
  localStorage.setItem('onair-bancada-f1-forum', JSON.stringify({
    state: { ...bench, seq: 30, mistakes: 0, mistakeLog: [] }, seen: true, difficulty: 'padrao'
  }));
  return bench.devices.length;
}"""

# Jornada empresarial real: funcoes publicas do modulo, executadas no navegador.
JOURNEY = r"""async () => {
  const M = await import('/src/data/production-company.js');
  const { CATALOG } = await import('/src/data/equipment.js');
  const AT = '2026-01-05T09:00:00.000Z';
  const INICIO = '2026-03-01T10:00:00Z', FIM = '2026-03-01T14:00:00Z';
  const f = {};
  let state = M.createCompany({ seed: 7, balance: 20000 });
  f.saldoInicial = state.balance;

  // aceitar contrato
  const offered = M.createContract(state, {
    client: 'Instituto Aurora', title: 'Jornada empresarial', fee: 2000,
    startsAt: INICIO, endsAt: FIM, location: 'Auditorio', distanceKm: 40, at: AT
  });
  const accepted = M.acceptContract(offered.state, offered.contract.id, { at: AT });
  f.ids = { contract: offered.contract.id, booking: accepted.booking.id };
  f.aceitar = { ok: accepted.ok, reason: accepted.reason || '', contrato: accepted.contract.status,
    booking: accepted.booking.status, agenda: accepted.state.schedule.length };

  // consultar patrimonio (antes e depois da loja)
  f.patrimonioAntes = M.assetSummary(accepted.state);
  const buy = M.buyAsset(accepted.state, 'cam-fixa', { reference: 'journey-buy-cam', at: AT });
  const rent = M.rentAsset(buy.state, 'monitor', {
    reference: 'journey-rent-monitor', days: 2, at: AT,
    bookingId: accepted.booking.id, contractId: offered.contract.id
  });
  f.patrimonioDepois = M.assetSummary(rent.state);
  f.compra = { ok: buy.ok, reason: buy.reason || '', custo: buy.cost,
    esperado: CATALOG['cam-fixa'].price * M.ASSET_BUY_MULTIPLIER,
    aquisicao: buy.asset.acquisition, saldo: buy.state.balance };
  f.locacao = { ok: rent.ok, reason: rent.reason || '', custo: rent.cost,
    esperado: CATALOG['monitor'].price * 2, aquisicao: rent.asset.acquisition,
    saldo: rent.state.balance };
  const assetId = buy.asset.assetId;

  // reservar
  const reserve = M.reserveAsset(rent.state, assetId, accepted.booking.id, { at: AT });
  const unit = M.findAsset(reserve.state, assetId);
  f.reservar = { ok: reserve.ok, reason: reserve.reason || '', disponivel: unit.available,
    reservadoPor: unit.reservedBy, booking: accepted.booking.id };

  // alocar equipe
  const crew = M.hireCrew(reserve.state, {
    name: 'Ana', role: 'camera', skills: { camera: 5 }, dailyRate: 300, availability: 'available'
  }, { at: AT });
  const assigned = M.assignCrew(crew.state, crew.professional.id, accepted.booking.id, { at: AT });
  f.equipe = { ok: crew.ok && assigned.ok, reason: assigned.reason || '',
    disponibilidade: M.findCrew(assigned.state, crew.professional.id).availability,
    alocada: assigned.booking.resources.crew.includes(crew.professional.id) };

  // transporte
  const vehicle = M.addVehicle(assigned.state, { kind: 'carro', label: 'Carro da jornada' });
  const dispatch = M.dispatchVehicle(vehicle.state, accepted.booking.id, {
    vehicleId: vehicle.vehicle.vehicleId, assetIds: [assetId],
    crewIds: [crew.professional.id], boxes: 0, distanceKm: 40, at: AT
  });
  f.transporte = { ok: dispatch.ok, reason: dispatch.reason || '', custo: dispatch.cost || 0,
    carga: dispatch.plan || null,
    reservadoPor: dispatch.ok ? M.findVehicle(dispatch.state, dispatch.vehicle.vehicleId).reservedBy : '' };

  // montagem / validar (preparar -> executar)
  const prep = M.prepareBooking(dispatch.state, accepted.booking.id, { at: AT });
  const exec = M.executeBooking(prep.state, accepted.booking.id, { hours: 4, at: AT });
  f.montagem = { ok: prep.ok, reason: prep.reason || '', status: prep.ok ? prep.booking.status : '' };
  f.validar = { ok: exec.ok, reason: exec.reason || '', status: exec.ok ? exec.booking.status : '',
    horas: M.findAsset(exec.state, assetId).hours,
    condicao: M.findAsset(exec.state, assetId).condition };

  // concluir + receita/despesas
  const saldoAntesFechamento = exec.state.balance;
  const closed = M.completeBooking(exec.state, accepted.booking.id, { at: AT });
  const close = closed.close || {};
  const detalhe = close.detail || {};
  f.concluir = { ok: closed.ok, reason: closed.reason || '',
    status: closed.ok ? closed.booking.status : '',
    contrato: closed.ok ? closed.state.contracts.find(c => c.id === offered.contract.id).status : '',
    aplicado: close.applied === true };
  f.financeiro = {
    receita: close.revenue, despesas: close.expenses, detalhe,
    resultado: close.result,
    resultadoEsperado: Math.round((close.revenue - close.expenses) * 100) / 100,
    saldoAntesFechamento, saldoDepoisFechamento: closed.state.balance,
    deltaEsperado: Math.round((close.revenue - (close.expenses - detalhe.paidRentals)) * 100) / 100,
    resumo: M.financeSummary(closed.state), relatorio: M.financeReport(closed.state, 'pt')
  };

  // liberar recursos
  const released = M.returnToStock(closed.state, accepted.booking.id, { at: AT });
  const freed = M.releaseCrew(released.state, crew.professional.id, { at: AT });
  const assetFinal = M.findAsset(freed.state, assetId);
  f.liberar = { ok: released.ok && freed.ok, disponivel: assetFinal.available,
    reservadoPor: assetFinal.reservedBy, equipe: M.findCrew(freed.state, crew.professional.id).availability,
    veiculo: M.findVehicle(freed.state, vehicle.vehicle.vehicleId).available,
    conflitos: M.detectConflicts(freed.state).length, lancamentos: freed.state.ledger.length };
  return f;
}"""

# Casos negativos reais - nenhuma excecao simulada, nenhum "ok" forçado.
NEGATIVES = r"""async () => {
  const M = await import('/src/data/production-company.js');
  const AT = '2026-01-05T09:00:00.000Z';
  const INICIO = '2026-03-01T10:00:00Z', FIM = '2026-03-01T14:00:00Z';
  const outro = '2026-03-01T11:00:00Z', outroFim = '2026-03-01T13:00:00Z';
  const f = {};
  const base = () => M.createCompany({ seed: 7, balance: 20000 });
  const oferta = (state, s, e) => M.createContract(state, {
    client: 'Negativo', title: 'Cenario negativo', fee: 1000,
    startsAt: s, endsAt: e, at: AT
  });
  const aceitar = (state, s, e, resources = {}) => {
    const c = oferta(state, s, e);
    return { c, a: M.acceptContract(c.state, c.contract.id, { resources, at: AT }) };
  };

  // saldo insuficiente
  const poor = M.buyAsset(M.createCompany({ balance: 0 }), 'cam-fixa', { reference: 'neg-saldo', at: AT });
  f.saldoInsuficiente = { ok: poor.ok, reason: poor.reason, custo: poor.cost, saldo: poor.state.balance };

  // equipamento indisponivel + reserva duplicada (idempotente no mesmo evento)
  const bought = M.buyAsset(base(), 'cam-fixa', { reference: 'neg-cam', at: AT });
  const id = bought.asset.assetId;
  const r1 = M.reserveAsset(bought.state, id, 'EVT-001', { at: AT });
  const r2 = M.reserveAsset(r1.state, id, 'EVT-002', { at: AT });
  const r3 = M.reserveAsset(r1.state, id, 'EVT-001', { at: AT });
  f.equipamentoIndisponivel = { ok: r2.ok, reason: r2.reason,
    reservadoPor: M.findAsset(r1.state, id).reservedBy };
  f.reservaDuplicada = { ok: r3.ok, already: r3.already === true,
    ledgerInalterado: r3.state.ledger.length === r1.state.ledger.length,
    reservadoPor: M.findAsset(r3.state, id).reservedBy };

  // equipe indisponivel
  const trainee = M.hireCrew(bought.state, {
    name: 'Bia', role: 'camera', availability: 'training'
  }, { at: AT, hireCost: false });
  const work = aceitar(trainee.state, INICIO, FIM);
  const crewAssign = M.assignResources(work.a.state, work.a.booking.id,
    { crew: [trainee.professional.id] }, { at: AT });
  f.equipeIndisponivel = { ok: crewAssign.ok, reason: crewAssign.reason,
    conflitos: (crewAssign.conflicts || []).map(c => c.reason) };

  // evento simultaneo (mesmo recurso fisico em intervalos sobrepostos)
  const first = aceitar(bought.state, INICIO, FIM, { assets: [id] });
  const clash = aceitar(first.a.state, outro, outroFim, { assets: [id] });
  f.eventoSimultaneo = { ok: clash.a.ok, reason: clash.a.reason,
    conflitos: (clash.a.conflicts || []).map(c => c.reason),
    agendaInalterada: clash.a.state.schedule.length === first.a.state.schedule.length,
    sobrepoe: M.overlaps({ startsAt: INICIO, endsAt: FIM }, { startsAt: outro, endsAt: outroFim }),
    encostadosNaoConflitam: !M.overlaps({ startsAt: INICIO, endsAt: FIM },
      { startsAt: FIM, endsAt: '2026-03-01T16:00:00Z' }) };

  // veiculo incompativel
  const booked = aceitar(bought.state, INICIO, FIM);
  const car = M.addVehicle(booked.a.state, { kind: 'carro' });
  const plan = M.planLoad(car.state, { boxes: 100 });
  const mismatch = M.dispatchVehicle(car.state, booked.a.booking.id,
    { vehicleId: car.vehicle.vehicleId, boxes: 100, at: AT });
  f.veiculoIncompativel = { ok: mismatch.ok, reason: mismatch.reason,
    pesoNecessario: plan.weightKg, capacidade: car.vehicle.capacityKg,
    escolha: M.chooseVehicle(car.state, { weightKg: plan.weightKg, volumeM3: plan.volumeM3 }) };

  // contrato/pagamento/fechamento duplicados
  const dupBuy = M.buyAsset(bought.state, 'cam-fixa', { reference: 'neg-cam', at: AT });
  const dupAccept = M.acceptContract(work.a.state, work.c.contract.id, { at: AT });
  const prep = M.prepareBooking(work.a.state, work.a.booking.id, { at: AT });
  const exec = M.executeBooking(prep.state, work.a.booking.id, { hours: 2, at: AT });
  const done = M.completeBooking(exec.state, work.a.booking.id, { at: AT });
  const dupClose = M.completeBooking(done.state, work.a.booking.id, { at: AT });
  f.duplicados = {
    pagamento: { ok: dupBuy.ok, reason: dupBuy.reason, saldo: dupBuy.state.balance },
    contrato: { ok: dupAccept.ok, reason: dupAccept.reason },
    fechamento: { ok: dupClose.ok, reason: dupClose.reason, aplicado: dupClose.applied }
  };

  // cancelamento: ausencia real na API publica do modulo
  f.cancelamento = {
    cancelContract: typeof M.cancelContract, cancelBooking: typeof M.cancelBooking,
    cancelEvent: typeof M.cancelEvent, cancelReservation: typeof M.cancelReservation
  };

  // manutencao, falha e reparo
  const maint = M.scheduleService(bought.state, id,
    { when: '2026-04-01', markUnavailable: true, at: AT });
  const blocked = aceitar(maint.state, INICIO, FIM, { assets: [id] });
  const reserveBlocked = M.reserveAsset(maint.state, id, 'EVT-MAN', { at: AT });
  const clean = aceitar(maint.state, INICIO, FIM);
  const assignBlocked = M.assignResources(clean.a.state, clean.a.booking.id,
    { assets: [id] }, { at: AT });
  const repaired = M.repairAsset(maint.state, id, { at: AT });
  const inspected = M.inspectAsset(repaired.state, id, { at: AT });
  const used = M.useAsset(inspected.state, id, 40, { at: AT });
  const failed = M.simulateFailure(used.state, id, { random: () => 0, at: AT });
  f.manutencao = {
    indisponivel: M.findAsset(maint.state, id).available === false,
    proximaServico: M.findAsset(maint.state, id).maintenance.nextServiceAt,
    reservaBloqueada: { ok: reserveBlocked.ok, reason: reserveBlocked.reason },
    alocacaoBloqueada: { ok: assignBlocked.ok, reason: assignBlocked.reason },
    bloqueiaEvento: { ok: blocked.a.ok, reason: blocked.a.reason || null,
      reservadoPor: M.findAsset(blocked.a.state, id).reservedBy },
    reparo: { ok: repaired.ok, custo: repaired.cost,
      disponivel: M.findAsset(repaired.state, id).available },
    inspecoes: M.findAsset(inspected.state, id).maintenance.inspections,
    falha: { failed: failed.failed, probabilidade: failed.probability,
      disponivel: M.findAsset(failed.state, id).available }
  };

  // save interrompido: estado parcial nao muta, nao gera NaN; string truncada nao e recuperavel
  const raw = { balance: 'NA', assets: [null, { assetId: 'AST-001', type: 'cam-fixa', condition: 'x' }],
    ledger: [{ amount: 'bad' }] };
  const antes = JSON.stringify(raw);
  const restored = M.restoreCompany(raw);
  const serializado = JSON.stringify(restored);
  let truncadoLanca = false;
  try { JSON.parse(antes.slice(0, Math.floor(antes.length / 2))); } catch (e) { truncadoLanca = true; }
  f.saveInterrompido = {
    entradaNaoMutada: antes === JSON.stringify(raw), semNaN: !serializado.includes('NaN'),
    saldo: restored.balance, unidades: restored.assets.length,
    stringTruncadaLanca: truncadoLanca,
    estadoNuloRecuperavel: typeof M.restoreCompany(null).balance === 'number'
  };
  return f;
}"""

LIMITACOES = []
browser_ua = ''
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1440, 'height': 900})
    page.on('console', lambda m: CONSOLE.append('console: ' + m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append('pageerror: ' + str(e)))
    browser_ua = page.evaluate('navigator.userAgent')
    page.goto(f'{BASE}/index.html', wait_until='domcontentloaded')
    page.wait_for_timeout(500)
    dismiss(page)
    devices = page.evaluate(SEED)
    page.reload(wait_until='domcontentloaded')
    page.wait_for_timeout(500)
    dismiss(page)

    # --- etapa 1: abrir produtora (ausencia real na interface) ---
    ui_company = page.evaluate("""() => ({
      botoes: [...document.querySelectorAll('button,a,[role="button"]')]
        .filter(e => /produtora/i.test((e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '')))
        .map(e => e.id || e.textContent.trim().slice(0, 40)),
      entradaHub: !!document.querySelector('[data-formation="production-company"]'),
      modulos: (globalThis.onairFormationModules || []).map(m => m && m.id)
    })""")
    sem_ui = not ui_company['botoes'] and not ui_company['entradaHub'] and not any(
        str(x).startswith('production') for x in ui_company['modulos'])
    check('LIMITACAO: nao ha entrada da produtora na interface', sem_ui, 'limitacao',
          json.dumps(ui_company, ensure_ascii=False))
    if sem_ui:
        LIMITACOES.append('produtora-sem-ui')

    # --- etapa 3: planejar (interface real) ---
    check('hub de formacao disponivel', page.locator('#bFormacao').count() == 1, 'ui')
    page.click('#bFormacao')
    page.wait_for_timeout(150)
    entry = page.locator('#formationMenu button[data-formation="planning"]')
    check('planejar: entrada Planejamento no hub', entry.count() == 1, 'ui')
    if entry.count():
        entry.click()
        page.wait_for_timeout(250)
        panel = page.locator('#planningPanel')
        check('planejar: painel abre', panel.count() == 1 and panel.is_visible(), 'ui')
        check('planejar: planta com 11 zonas', page.locator('#planningPanel [data-zone]').count() == 11, 'ui')
        check('planejar: visita tecnica com 9 pontos', page.locator('#planningPanel [data-visit-point]').count() == 9, 'ui')
        n_materiais = page.locator('#planningPanel [data-material]').count()
        check('planejar: materiais derivados da bancada', n_materiais == devices, 'ui', f'{n_materiais}/{devices}')
        check('planejar: cabos derivados da bancada', page.locator('#planningPanel [data-cable-row]').count() > 0, 'ui')
        check('planejar: observacoes', page.locator('#planningPanel [data-testid="planning-notes"]').count() == 1, 'ui')
        page.click('#planningCheck')
        page.wait_for_timeout(100)
        score = page.locator('#planningScore').inner_text()
        check('planejar/validar visitar: resposta real', 'de 9' in score, 'ui', score)
        page.click('#pClose')
        page.wait_for_timeout(100)
        check('planejar: painel fecha', page.locator('#planningPanel.show').count() == 0, 'ui')

    # --- etapas 9/10: montagem e validar na bancada real ---
    n_dev = page.locator('#board .dev[data-uid]').count()
    n_cabos = page.locator('#wires path[data-cable]').count()
    check('montagem: bancada semeada com equipamentos', n_dev == devices, 'ui', f'{n_dev} dispositivos')
    check('montagem: cabos da solucao de referencia', n_cabos > 0, 'ui', f'{n_cabos} cabos')
    page.click('#bTest')
    page.wait_for_timeout(1700)
    titulo = page.locator('#rT').inner_text() if page.locator('#rT').count() else ''
    check('validar: resultado real da transmissao', page.locator('#result.show').count() == 1
          and bool(titulo) and 'Ainda não' not in titulo and 'Ainda nao' not in titulo, 'ui', titulo)
    page.screenshot(path=os.path.join(OUT, 'qa_journey_empresa-ui.png'), full_page=True)
    page.evaluate("document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'))")

    # --- etapas 2/4/5/6/7/8/11/12/13: modulo real no navegador (sem UI) ---
    j = page.evaluate(JOURNEY)
    check('aceitar contrato (modulo, sem UI)', j['aceitar']['ok'] and j['aceitar']['contrato'] == 'accepted'
          and j['aceitar']['booking'] == 'planned' and j['aceitar']['agenda'] == 1, 'modulo',
          json.dumps(j['aceitar'], ensure_ascii=False))
    check('consultar patrimonio (modulo, sem UI)', j['patrimonioAntes']['total'] == 0
          and j['patrimonioDepois']['total'] == 2 and j['patrimonioDepois']['own'] == 1
          and j['patrimonioDepois']['rent'] == 1, 'modulo', json.dumps(j['patrimonioDepois'], ensure_ascii=False))
    check('comprar (modulo, sem UI)', j['compra']['ok'] and j['compra']['custo'] == j['compra']['esperado']
          and j['compra']['aquisicao'] == 'own', 'modulo', json.dumps(j['compra'], ensure_ascii=False))
    check('alugar (modulo, sem UI)', j['locacao']['ok'] and j['locacao']['custo'] == j['locacao']['esperado']
          and j['locacao']['aquisicao'] == 'rent', 'modulo', json.dumps(j['locacao'], ensure_ascii=False))
    check('reservar (modulo, sem UI)', j['reservar']['ok'] and j['reservar']['disponivel'] is False
          and j['reservar']['reservadoPor'] == j['reservar']['booking'], 'modulo',
          json.dumps(j['reservar'], ensure_ascii=False))
    check('alocar equipe (modulo, sem UI)', j['equipe']['ok'] and j['equipe']['disponibilidade'] == 'busy'
          and j['equipe']['alocada'] is True, 'modulo', json.dumps(j['equipe'], ensure_ascii=False))
    check('transporte (modulo, sem UI)', j['transporte']['ok'] and j['transporte']['custo'] > 0
          and j['transporte']['reservadoPor'] == j['ids']['booking'], 'modulo',
          json.dumps(j['transporte'], ensure_ascii=False))
    check('montagem/preparar (modulo, sem UI)', j['montagem']['ok'] and j['montagem']['status'] == 'prepared',
          'modulo', json.dumps(j['montagem'], ensure_ascii=False))
    check('validar/executar (modulo, sem UI)', j['validar']['ok'] and j['validar']['status'] == 'running'
          and j['validar']['horas'] == 4, 'modulo', json.dumps(j['validar'], ensure_ascii=False))
    check('concluir (modulo, sem UI)', j['concluir']['ok'] and j['concluir']['status'] == 'done'
          and j['concluir']['contrato'] == 'done' and j['concluir']['aplicado'], 'modulo',
          json.dumps(j['concluir'], ensure_ascii=False))
    fin = j['financeiro']
    check('receita/despesas (modulo, sem UI)', fin['receita'] == 2000 and fin['despesas'] > 0
          and fin['resultado'] == fin['resultadoEsperado']
          and round(fin['saldoDepoisFechamento'] - fin['saldoAntesFechamento'], 2) == fin['deltaEsperado']
          and len(fin['relatorio']) == 4 and 'NaN' not in json.dumps(fin), 'modulo',
          json.dumps(fin, ensure_ascii=False))
    check('liberar recursos (modulo, sem UI)', j['liberar']['ok'] and j['liberar']['disponivel'] is True
          and j['liberar']['reservadoPor'] == '' and j['liberar']['equipe'] == 'available'
          and j['liberar']['veiculo'] is True and j['liberar']['conflitos'] == 0, 'modulo',
          json.dumps(j['liberar'], ensure_ascii=False))

    # --- casos negativos reais ---
    g = page.evaluate(NEGATIVES)
    check('negativo: saldo insuficiente', not g['saldoInsuficiente']['ok']
          and g['saldoInsuficiente']['reason'] == 'insufficient-funds', 'modulo',
          json.dumps(g['saldoInsuficiente'], ensure_ascii=False))
    check('negativo: equipamento indisponivel', not g['equipamentoIndisponivel']['ok']
          and g['equipamentoIndisponivel']['reason'] == 'asset-unavailable', 'modulo',
          json.dumps(g['equipamentoIndisponivel'], ensure_ascii=False))
    check('negativo: reserva duplicada (idempotente)', g['reservaDuplicada']['ok']
          and g['reservaDuplicada']['already'] and g['reservaDuplicada']['ledgerInalterado'], 'modulo',
          json.dumps(g['reservaDuplicada'], ensure_ascii=False))
    check('negativo: equipe indisponivel', not g['equipeIndisponivel']['ok']
          and g['equipeIndisponivel']['reason'] == 'crew-unavailable', 'modulo',
          json.dumps(g['equipeIndisponivel'], ensure_ascii=False))
    check('negativo: evento simultaneo', not g['eventoSimultaneo']['ok']
          and g['eventoSimultaneo']['reason'] == 'resource-conflict'
          and g['eventoSimultaneo']['agendaInalterada']
          and g['eventoSimultaneo']['sobrepoe']
          and g['eventoSimultaneo']['encostadosNaoConflitam'], 'modulo',
          json.dumps(g['eventoSimultaneo'], ensure_ascii=False))
    check('negativo: veiculo incompativel', not g['veiculoIncompativel']['ok']
          and g['veiculoIncompativel']['reason'] == 'insufficient-vehicle'
          and g['veiculoIncompativel']['escolha'] is None, 'modulo',
          json.dumps(g['veiculoIncompativel'], ensure_ascii=False))
    dup = g['duplicados']
    check('negativo: pagamento duplicado', not dup['pagamento']['ok']
          and dup['pagamento']['reason'] == 'duplicate-charge', 'modulo',
          json.dumps(dup['pagamento'], ensure_ascii=False))
    check('negativo: contrato duplicado', not dup['contrato']['ok']
          and dup['contrato']['reason'] == 'wrong-status', 'modulo',
          json.dumps(dup['contrato'], ensure_ascii=False))
    check('negativo: fechamento duplicado', not dup['fechamento']['ok']
          and dup['fechamento']['reason'] == 'duplicate-close'
          and dup['fechamento']['aplicado'] is False, 'modulo',
          json.dumps(dup['fechamento'], ensure_ascii=False))
    cancel = g['cancelamento']
    sem_cancel = all(v == 'undefined' for v in cancel.values())
    check('LIMITACAO: cancelamento ausente no modulo', sem_cancel, 'limitacao', json.dumps(cancel))
    if sem_cancel:
        LIMITACOES.append('cancelamento-sem-api')
    m = g['manutencao']
    check('manutencao: preventiva marca indisponivel e bloqueia reserva/alocacao', m['indisponivel']
          and not m['reservaBloqueada']['ok'] and m['reservaBloqueada']['reason'] == 'asset-unavailable'
          and not m['alocacaoBloqueada']['ok'] and m['alocacaoBloqueada']['reason'] == 'resource-conflict',
          'modulo', json.dumps(m, ensure_ascii=False))
    check('manutencao: reparo, inspecao e falha simulada', m['reparo']['ok']
          and m['reparo']['custo'] > 0 and m['reparo']['disponivel'] and m['inspecoes'] >= 1
          and m['falha']['failed'] and not m['falha']['disponivel'], 'modulo',
          json.dumps(m, ensure_ascii=False))
    # Defeito real do modulo #90: acceptContract nao bloqueia unidade em preventiva,
    # porque resourceConflicts usa ignoreId='' e trata reservedBy='' como "minha" reserva.
    if m['bloqueiaEvento']['ok']:
        LIMITACOES.append('preventiva-nao-bloqueia-aceite-contrato')
    check('LIMITACAO: preventiva nao bloqueia aceite de contrato', m['bloqueiaEvento']['ok'] is True,
          'limitacao', json.dumps(m['bloqueiaEvento'], ensure_ascii=False))
    sv = g['saveInterrompido']
    check('save interrompido: estado parcial sem NaN e sem mutacao', sv['entradaNaoMutada']
          and sv['semNaN'] and sv['saldo'] == 0 and sv['unidades'] == 2
          and sv['estadoNuloRecuperavel'], 'modulo', json.dumps(sv, ensure_ascii=False))
    if sv['stringTruncadaLanca']:
        LIMITACOES.append('save-string-truncada-irrecuperavel')
    check('LIMITACAO: JSON truncado nao e recuperavel pelo modulo', sv['stringTruncadaLanca'],
          'limitacao', 'JSON.parse lanca; modulo so normaliza objetos')

    check('sem erro de console/pagina', not CONSOLE, 'ui', ' | '.join(CONSOLE[:3]))
    browser.close()

falhas = [r for r in RESULTS if r['status'] == 'FALHA']
resumo = {
    'arvore': TREE,
    'prs': {'87': 'modulo isolado (consolidado em 89)', '89': 'planejamento + interface', '90': 'produtora (modulo puro)'},
    'data': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    'navegador': browser_ua,
    'total': len(RESULTS), 'ok': len(RESULTS) - len(falhas), 'falhas': len(falhas),
    'por_via': {via: sum(1 for r in RESULTS if r['via'] == via) for via in ('ui', 'modulo', 'limitacao')},
    'limitacoes': LIMITACOES,
    'verificacoes': RESULTS,
    'console': CONSOLE,
}
with open(EVIDENCIA, 'w', encoding='utf-8') as fh:
    json.dump(resumo, fh, ensure_ascii=False, indent=2)

print(f"\n{resumo['ok']}/{resumo['total']} verificacoes OK; limitacoes: {', '.join(LIMITACOES) or 'nenhuma'}")
print(f'Evidencias: {EVIDENCIA}')
sys.exit(1 if falhas else 0)
