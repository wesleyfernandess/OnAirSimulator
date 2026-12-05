// Fechamento financeiro do evento (issue #16): transforma o custo real da bancada
// em uma prestação de contas legível. Não move dinheiro: a carreira já recebe o lucro
// em applyResult; esta camada só mostra de onde veio e para onde foi.
import { createFinance, closeEvent } from '../data/finance.js';

const brl = (value) => `$${Number(value || 0).toLocaleString('pt-BR')}`;

export function eventFinance({ fee = 0, cost = 0, budget = null, teamCost = 0, transport = 0, food = 0, internet = 0 } = {}) {
  const equipment = Math.max(0, Number(cost || 0) - Number(teamCost || 0));
  const finance = createFinance({
    eventId: 'fase',
    fee: budget != null ? Number(budget) : Number(fee || 0),
    rentedValue: equipment,
    teamCost,
    transport,
    food,
    internet,
  });
  return closeEvent(finance);
}

export function financeHtml(close) {
  if (!close || !Array.isArray(close.lines)) return '';
  const rows = close.lines
    .filter((line) => line.amount > 0)
    .map((line) => `<li class="${line.kind}"><span>${line.kind === 'revenue' ? '+' : '−'} ${line.label}</span><b>${brl(line.amount)}</b></li>`)
    .join('');
  const margin = (Number(close.margin || 0) * 100).toFixed(1).replace('.', ',');
  return `<div class="fin"><p class="cl">Fechamento da produção</p><ul>${rows}</ul>
    <div class="fin-total"><span>Receita</span><b>${brl(close.revenue)}</b></div>
    <div class="fin-total"><span>Despesas</span><b>${brl(close.totalExpenses)}</b></div>
    <div class="fin-total ${close.profit >= 0 ? 'ok' : 'bad'}"><span>Lucro da produtora</span><b>${brl(close.profit)}</b><span>margem ${margin}%</span></div></div>`;
}
