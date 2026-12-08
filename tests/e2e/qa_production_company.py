"""QA da produtora: import do módulo puro no navegador e cenário completo.

Uso: QA_PORT=8080 python tests/e2e/qa_production_company.py
O server é o estático do próprio repo (python3 -m http.server). A evidência
pode ser redirecionada com QA_EVIDENCE para fora da árvore do PR.
"""
import json, os, re, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PORT = os.environ.get('QA_PORT')
if not PORT:
    f = os.path.join(ROOT, 'homologacao', 'server.port')
    if os.path.isfile(f):
        PORT = open(f, encoding='utf-8').read().strip()
if not PORT:
    print('Defina QA_PORT ou inicie um servidor estático na raiz do repo.')
    sys.exit(2)
BASE = f'http://127.0.0.1:{PORT}'
OUT = os.environ.get('QA_EVIDENCE') or os.path.join(ROOT, 'homologacao', 'evidencias')
os.makedirs(OUT, exist_ok=True)

RESULTS, CONSOLE = [], []


def check(name, cond, info=''):
    RESULTS.append((bool(cond), name, info))
    print(('OK    ' if cond else 'FALHA ') + name + (f'  [{info}]' if info else ''))


SCENARIO = """async () => {
  const pc = await import('/src/data/production-company.js');
  const AT = '2026-08-01T09:00:00.000Z';
  const start = '2026-08-10T10:00:00.000Z', end = '2026-08-10T12:00:00.000Z';
  let s = pc.createCompany({ seed: 1, balance: 20000 });
  const original = s.balance;
  const buy = pc.buyAsset(s, 'cam-fixa', { reference: 'qa-compra', at: AT }); s = buy.state;
  const dup = pc.buyAsset(s, 'cam-fixa', { reference: 'qa-compra', at: AT });
  const rent = pc.rentAsset(s, 'monitor', { reference: 'qa-locacao', days: 2, at: AT }); s = rent.state;
  const offer = pc.createContract(s, { client: 'QA', title: 'Evento QA', fee: 2000, startsAt: start, endsAt: end, at: AT }); s = offer.state;
  const accept = pc.acceptContract(s, offer.contract.id, { resources: { assets: [buy.asset.assetId] }, at: AT }); s = accept.state;
  const clashOffer = pc.createContract(s, { client: 'QA', title: 'Conflito', fee: 1000,
    startsAt: '2026-08-10T11:00:00.000Z', endsAt: '2026-08-10T13:00:00.000Z', at: AT }); s = clashOffer.state;
  const clash = pc.acceptContract(s, clashOffer.contract.id, { resources: { assets: [buy.asset.assetId] }, at: AT });
  const prep = pc.prepareBooking(s, accept.booking.id, { at: AT }); s = prep.state;
  const exec = pc.executeBooking(s, accept.booking.id, { at: AT, hours: 2 }); s = exec.state;
  const closed = pc.completeBooking(s, accept.booking.id, { at: AT }); s = closed.state;
  const repeat = pc.completeBooking(s, accept.booking.id, { at: AT });
  const finance = pc.financeSummary(s);
  const restored = pc.restoreCompany(JSON.parse(JSON.stringify(s)));
  return {
    original, balance: s.balance, cost: buy.cost, rentCost: rent.cost,
    assetOwned: buy.asset.acquisition, assetRented: rent.asset.acquisition,
    duplicateBuy: dup.reason, duplicateClose: repeat.reason, conflict: clash.reason,
    steps: [accept.booking.status, prep.booking.status, exec.booking.status, closed.booking.status],
    revenue: finance.revenue, expenses: finance.expenses, result: finance.result,
    assets: restored.assets.length, ledger: restored.ledger.length,
    label: pc.companyT('label.balance', 'en'), money: pc.companyMoney(finance.balance, 'en'),
    report: pc.financeReport(s, 'es').map((row) => row.label + ': ' + row.value).join(' | '),
  };
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(locale='pt-BR', viewport={'width': 1280, 'height': 800})
    page.on('console', lambda m: CONSOLE.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: CONSOLE.append(str(e)))
    page.goto(f'{BASE}/index.html', wait_until='domcontentloaded')
    page.wait_for_timeout(400)
    data = page.evaluate(SCENARIO)

    check('módulo importado no navegador', bool(data) and 'balance' in data, json.dumps(data)[:120])
    check('compra debitou a diária multiplicada', data['balance'] < data['original'] and data['cost'] == 2400, str(data['cost']))
    check('locação criou unidade locada', data['assetRented'] == 'rent' and data['rentCost'] == 120, str(data['rentCost']))
    check('compra duplicada recusada', data['duplicateBuy'] == 'duplicate-charge', data['duplicateBuy'])
    check('conflito de recurso detectado', data['conflict'] == 'resource-conflict', data['conflict'])
    check('ciclo aceitar/preparar/executar/concluir', data['steps'] == ['planned', 'prepared', 'running', 'done'], str(data['steps']))
    check('fechamento repetido recusado', data['duplicateClose'] == 'duplicate-close', data['duplicateClose'])
    check('receita e resultado financeiros', data['revenue'] == 2000 and data['result'] == data['revenue'] - data['expenses'],
          f"receita={data['revenue']} despesas={data['expenses']} resultado={data['result']}")
    check('save recuperado com patrimônio e lançamentos', data['assets'] == 2 and data['ledger'] > 0,
          f"assets={data['assets']} ledger={data['ledger']}")
    check('texto visível sem $ seguido de dígito', not re.search(r'\$\s*\d', data['label'] + ' ' + data['money'] + ' ' + data['report']),
          data['money'] + ' | ' + data['report'])
    check('sem erro de console/página', not CONSOLE, ' | '.join(CONSOLE[:3]))
    page.screenshot(path=os.path.join(OUT, 'produtora-import.png'), full_page=True)
    browser.close()

falhas = [r for r in RESULTS if not r[0]]
print(f'\n{len(RESULTS) - len(falhas)}/{len(RESULTS)} verificações OK; evidência em {OUT}')
sys.exit(1 if falhas else 0)
