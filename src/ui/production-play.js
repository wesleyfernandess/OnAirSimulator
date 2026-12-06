// Painel jogável da produção: cada etapa é uma ação explícita do jogador.
// A demonstração automática permanece em production-flow.js.
import {
  PLAY_STORAGE_KEY, createProductionSession, currentStep, playSummary, skipOptional,
  chooseContract, visitVenue, planProduction, selectAssets, assignTeam, prepareMaterials,
  dispatchTransport, assemble, configure, rehearse, operate, handleFault, closeProduction,
} from '../data/production-session.js';
import { technicalVisit } from '../data/venues.js';

const STEP_HINT = {
  briefing: 'Escolha o contrato e leia o briefing da produção.',
  visita: 'Responda à visita técnica: o local determina energia, distância e rede.',
  planejamento: 'Use a bancada que você montou para validar o plano e o orçamento.',
  selecao: 'Confirme os equipamentos selecionados para a produção.',
  equipe: 'Contrate a equipe mínima para operar e montar.',
  materiais: 'Confira os materiais antes de sair para o local.',
  transporte: 'Reserve o veículo e calcule o custo de deslocamento.',
  montagem: 'Valide a montagem real: sinal, energia e requisitos da fase.',
  configuracao: 'Configure as estações de operação a partir da bancada montada.',
  ensaio: 'Ensaie com os equipamentos reais e corrija o que falhar.',
  operacao: 'Operate a partida: preview, corte e grafismo na mesma sessão.',
  falhas: 'Injete uma falha de streaming e recupere a transmissão.',
  encerramento: 'Encerre a produção e devolva os recursos.',
  desmontagem: 'Registre a devolução do patrimônio.',
  conferencia: 'Confira técnico e financeiro antes do fechamento.',
  'fechamento-financeiro': 'Feche receita, despesas, lucro e margem.',
  avaliacao: 'Receba competências e a avaliação final.',
};

export function mountProductionPlay({
  doc = globalThis.document, win = globalThis.window, host = null,
  storage = null, sport = 'futebol', seed = 1, getBench = null,
} = {}) {
  if (!doc?.createElement) return { root: null, act: () => null, destroy: () => {} };
  const store = storage === undefined ? (() => { try { return win.localStorage; } catch { return null; } })() : storage;
  const root = host || doc.createElement('section');
  root.id = 'onair-producao-jogavel';
  if (!doc.getElementById('onair-producao-jogavel-style')) {
    const style = doc.createElement('style');
    style.id = 'onair-producao-jogavel-style';
    style.textContent = `
      #onair-producao-jogavel{font-family:Barlow,system-ui,sans-serif;color:#e8eef6;background:#111820;border:1px solid #2c333c;border-radius:12px;padding:14px;margin:10px 0}
      #onair-producao-jogavel h3{margin:0;color:#ffb21e;font-size:20px}
      #onair-producao-jogavel .pp-progress{height:8px;border-radius:6px;background:#222c36;margin:10px 0;overflow:hidden}
      #onair-producao-jogavel .pp-progress i{display:block;height:100%;background:#ffb21e;transition:width .2s}
      #onair-producao-jogavel .pp-current{border:1px solid #ffb21e55;border-radius:9px;background:#18212b;padding:10px;margin:8px 0}
      #onair-producao-jogavel .pp-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
      #onair-producao-jogavel button{min-height:44px;padding:0 12px;border-radius:8px;border:1px solid #ffb21e;background:#2a2213;color:#ffb21e;font-weight:700}
      #onair-producao-jogavel button.secondary{border-color:#47505c;background:#1c2632;color:#e6edf3}
      #onair-producao-jogavel .pp-list{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}
      #onair-producao-jogavel .pp-chip{border:1px solid #2c333c;border-radius:6px;padding:3px 7px;font-size:12px;background:#151b22}
      #onair-producao-jogavel .pp-chip.ok{border-color:#2c6b45;color:#7ee787}
      #onair-producao-jogavel .pp-chip.skipped{border-color:#6b5a2c;color:#e3c46b}
      #onair-producao-jogavel .pp-log{font-size:13px;color:#b9c4d1}
      #onair-producao-jogavel select,#onair-producao-jogavel input{min-height:44px;background:#0c1218;color:#e8eef6;border:1px solid #47505c;border-radius:7px;padding:4px 8px}
      @media(max-width:520px){#onair-producao-jogavel{padding:10px}.pp-actions button{flex:1 1 45%}}
    `;
    doc.head.appendChild(style);
  }

  // Persistência compacta: catálogo (420 itens), fase e ponte de partida não
  // podem ser serializados a cada mount — isso causava +11 MB de heap em 20
  // aberturas (G03). Guardamos apenas progresso e respostas; o runtime é
  // reconstruído sob demanda.
  const compact = (s) => ({
    version: 1, sport: s.sport, seed: s.seed, phaseId: s.phaseId,
    visitAnswers: s.visitAnswers || {}, transportCost: s.transportCost || 0,
    failures: s.failures, finance: s.finance, assessment: s.assessment,
    steps: s.steps.filter((step) => step.status !== 'pending')
      .map((step) => ({ id: step.id, status: step.status,
        evidence: step.evidence ? {
          stepId: step.evidence.stepId, source: step.evidence.source,
          label: step.evidence.label, at: step.evidence.at, demo: step.evidence.demo === false ? false : true,
        } : null })),
  });
  const restore = (raw, base) => {
    if (!raw || raw.version !== 1 || raw.phaseId !== base.phaseId) return base;
    base.visitAnswers = raw.visitAnswers || {};
    base.transportCost = raw.transportCost || 0;
    base.failures = raw.failures || [];
    base.finance = raw.finance || null;
    base.assessment = raw.assessment || null;
    for (const saved of raw.steps || []) {
      const step = base.steps.find((s) => s.id === saved.id);
      if (step) { step.status = saved.status; step.evidence = saved.evidence || null; }
    }
    return base;
  };
  const load = () => {
    let raw = null;
    try { raw = JSON.parse(store?.getItem(PLAY_STORAGE_KEY) || 'null'); } catch {}
    return restore(raw, createProductionSession({ sport, seed }));
  };
  let session = load();
  let notice = null;

  const save = () => { try { store?.setItem(PLAY_STORAGE_KEY, JSON.stringify(compact(session))); } catch {} };
  const act = (fn, args = []) => {
    const result = fn(session, ...args);
    notice = result?.ok
      ? `${result.stepId || 'ação'} concluído: ${result.evidence?.label || 'evidência registrada'}`
      : `Não foi possível avançar: ${result?.reason || 'falha'}`;
    if (result?.ok || result?.needMore) save();
    render();
    return result;
  };

  function bench() {
    if (typeof getBench === 'function') return getBench();
    try {
      const id = store?.getItem('onair-fase-atual') || session.phaseId;
      return JSON.parse(store?.getItem(`onair-bancada-${id}`) || 'null')?.state || null;
    } catch { return null; }
  }

  function visitFields() {
    const holder = doc.createElement('div');
    const visit = technicalVisit(session.phase, session.seed);
    for (const point of visit.points) {
      const label = doc.createElement('label');
      label.style.cssText = 'display:flex;flex-direction:column;gap:3px;margin:6px 0';
      const title = doc.createElement('span');
      title.textContent = point.prompt || point.title;
      const select = doc.createElement('select');
      select.setAttribute('aria-label', point.prompt || point.title);
      const empty = doc.createElement('option');
      empty.value = '';
      empty.textContent = 'Selecione…';
      select.appendChild(empty);
      for (const opt of point.options || []) {
        const el = doc.createElement('option');
        el.value = String(opt.id ?? opt.label);
        el.textContent = String(opt.label ?? opt.id);
        select.appendChild(el);
      }
      select.value = String(session.visitAnswers?.[point.id] ?? '');
      select.onchange = () => { session.visitAnswers[point.id] = select.value; save(); };
      label.append(title, select);
      holder.appendChild(label);
    }
    return holder;
  }

  function render() {
    root.replaceChildren();
    const title = doc.createElement('h3');
    title.textContent = 'Produção jogável · futebol/futsal';
    root.appendChild(title);
    const lead = doc.createElement('p');
    lead.textContent = 'Você executa cada etapa. A evidência vem da bancada, do ensaio e das estações — não de texto digitado.';
    lead.style.cssText = 'font-size:13px;color:#aeb9c7';
    root.appendChild(lead);
    const summary = playSummary(session);
    const bar = doc.createElement('div');
    bar.className = 'pp-progress';
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuenow', String(Math.round(summary.progress * 100)));
    const fill = doc.createElement('i');
    fill.style.width = `${Math.round(summary.progress * 100)}%`;
    bar.appendChild(fill);
    root.appendChild(bar);

    if (notice) {
      const p = doc.createElement('p');
      p.className = 'pp-log';
      p.setAttribute('role', 'status');
      p.textContent = notice;
      root.appendChild(p);
    }

    const step = currentStep(session);
    const actions = doc.createElement('div');
    actions.className = 'pp-actions';
    if (step) {
      const card = doc.createElement('div');
      card.className = 'pp-current';
      const h = doc.createElement('b');
      h.textContent = `${summary.done + 1}/17 · ${step.label}`;
      card.appendChild(h);
      const hint = doc.createElement('p');
      hint.textContent = STEP_HINT[step.id] || '';
      hint.style.cssText = 'font-size:13px;color:#b9c4d1';
      card.appendChild(hint);
      if (step.id === 'visita') card.appendChild(visitFields());
      const button = (label, fn, args, secondary = false) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.dataset.ppAction = step.id;
        if (secondary) b.className = 'secondary';
        b.onclick = () => act(fn, args);
        return b;
      };
      const map = {
        briefing: [button('Escolher contrato', chooseContract)],
        visita: [button('Entregar respostas', visitVenue, [session.visitAnswers])],
        planejamento: [button('Usar bancada montada', planProduction, [bench()])],
        selecao: [button('Confirmar equipamentos', selectAssets, [bench()])],
        equipe: [button('Contratar equipe', assignTeam)],
        materiais: [button('Conferir materiais', prepareMaterials)],
        transporte: [button('Reservar transporte', dispatchTransport)],
        montagem: [button('Validar montagem', assemble, [bench()])],
        configuracao: [button('Configurar estações', configure)],
        ensaio: [button('Ensaio de estabilidade', rehearse)],
        operacao: [button('Preview', operate, ['preview:set']), button('Cortar', operate, ['cut']), button('Configurar streaming', operate, ['stream:config'])],
        falhas: [button('Falha + recuperação', handleFault)],
        encerramento: [button('Encerrar e avaliar', closeProduction)],
      };
      for (const b of map[step.id] || []) actions.appendChild(b);
      if (step.optional) {
        const skip = button('Pular etapa opcional', skipOptional, [step.id], true);
        actions.appendChild(skip);
      }
      card.appendChild(actions);
      root.appendChild(card);
    } else {
      const done = doc.createElement('p');
      done.textContent = `Produção concluída: ${summary.done}/17 etapas · ${summary.failures} falha(s) · lucro $${Number(summary.profit || 0).toLocaleString('pt-BR')} · competência ${summary.competency || '—'}.`;
      root.appendChild(done);
    }

    const list = doc.createElement('div');
    list.className = 'pp-list';
    for (const item of session.steps) {
      const chip = doc.createElement('span');
      chip.className = `pp-chip ${item.status === 'complete' ? 'ok' : item.status === 'skipped' ? 'skipped' : ''}`;
      chip.dataset.ppStep = item.id;
      chip.textContent = `${item.id}: ${item.status}`;
      list.appendChild(chip);
    }
    root.appendChild(list);
  }

  render();
  return {
    root,
    act,
    result: () => playSummary(session),
    session: () => session,
    reset: () => { try { store?.removeItem(PLAY_STORAGE_KEY); } catch {} session = createProductionSession({ sport, seed }); render(); },
    destroy: () => root.remove(),
  };
}

export default mountProductionPlay;
