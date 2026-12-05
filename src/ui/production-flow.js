// Painel da produção integrada: demonstra o fluxo completo sem acoplar ao app.js.
import { createProductionFlow, runProductionDemo, productionOverview } from '../data/production-flow.js';

const PANEL_ID = 'onair-integrated-production';

export function mountIntegratedProduction({ doc = globalThis.document, win = globalThis.window, host = null, seed = 1, sport = 'futebol' } = {}) {
  if (!doc?.createElement) return { root: null, run: () => null, destroy: () => {} };
  const root = host || doc.createElement('section');
  root.id = PANEL_ID;
  const styleId = 'onair-integrated-production-style';
  if (!doc.getElementById(styleId)) {
    const style = doc.createElement('style');
    style.id = styleId;
    style.textContent = `
      #${PANEL_ID}{font-family:Barlow,system-ui,sans-serif;color:#e8eef6;background:#111820;border:1px solid #2c333c;border-radius:12px;padding:14px;margin:10px 0}
      #${PANEL_ID} h3{margin:0 0 6px;font-size:19px;color:#ffb21e}
      #${PANEL_ID} .pf-status{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
      #${PANEL_ID} .pf-step{border:1px solid #2c333c;border-radius:7px;padding:4px 7px;font-size:12px;background:#18212b}
      #${PANEL_ID} .pf-step.ok{border-color:#2c6b45;color:#7ee787}
      #${PANEL_ID} .pf-step.fail{border-color:#6b2c2c;color:#ff8a80}
      #${PANEL_ID} .pf-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}
      #${PANEL_ID} .pf-card{background:#18212b;border:1px solid #2c333c;border-radius:8px;padding:8px}
      #${PANEL_ID} .pf-card b{display:block;color:#ffb21e;font-size:18px}
      #${PANEL_ID} button{min-height:40px;padding:0 12px;border-radius:8px;border:1px solid #ffb21e;background:#2a2213;color:#ffb21e;font-weight:700}
      @media(max-width:520px){#${PANEL_ID} .pf-card{font-size:12px}}
    `;
    doc.head.appendChild(style);
  }

  let result = null;
  let flow = null;
  const content = doc.createElement('div');

  function render() {
    content.innerHTML = '';
    const title = doc.createElement('h3');
    title.textContent = 'Produção integrada · futebol/futsal';
    content.appendChild(title);
    const lead = doc.createElement('p');
    lead.textContent = 'Contrato → visita → patrimônio/equipe → transporte → montagem → ensaio → partida → corte/GC/áudio/streaming → replay → falhas → fechamento e avaliação. Nenhuma integração externa real é declarada aqui.';
    lead.style.fontSize = '13px';
    content.appendChild(lead);
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = result ? 'Executar novamente' : 'Executar demonstração';
    button.onclick = () => run();
    content.appendChild(button);

    if (!result) return;
    const overview = productionOverview(result);
    const status = doc.createElement('div');
    status.className = 'pf-status';
    status.setAttribute('role', 'status');
    for (const step of result.cycle.steps) {
      const chip = doc.createElement('span');
      chip.className = `pf-step ${step.status === 'complete' ? 'ok' : 'fail'}`;
      chip.textContent = `${step.id}: ${step.status}`;
      status.appendChild(chip);
    }
    content.appendChild(status);
    const summary = doc.createElement('div');
    summary.className = 'pf-summary';
    const cards = [
      ['Resultado', overview.ok ? 'OK' : `${result.failures.length} falha(s)`],
      ['Progresso', `${Math.round((overview.progress || 0) * 100)}%`],
      ['Estrelas', String(overview.technical.stars)],
      ['Fontes', String(overview.technical.sources)],
      ['Lucro', `$${Number(overview.profit || 0).toLocaleString('pt-BR')}`],
      ['Competência', overview.competency || '—'],
    ];
    for (const [label, value] of cards) {
      const card = doc.createElement('div');
      card.className = 'pf-card';
      card.textContent = label;
      const b = doc.createElement('b');
      b.textContent = value;
      card.appendChild(b);
      summary.appendChild(card);
    }
    content.appendChild(summary);
    if (result.failures.length) {
      const ul = doc.createElement('ul');
      for (const f of result.failures) {
        const li = doc.createElement('li');
        li.textContent = `${f.step}: ${f.reason}`;
        ul.appendChild(li);
      }
      content.appendChild(ul);
    }
  }

  function run() {
    flow = createProductionFlow({ seed, sport });
    result = runProductionDemo(flow);
    render();
    return result;
  }

  root.appendChild(content);
  render();
  return {
    root,
    run,
    result: () => result,
    destroy: () => root.remove(),
    contract: flow?.version ?? null,
  };
}

export default mountIntegratedProduction;
